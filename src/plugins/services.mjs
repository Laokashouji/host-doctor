import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { appendAudit } from "../config.mjs";
import { ensureDir, getPaths, writeFileAtomic } from "../paths.mjs";

const execFileAsync = promisify(execFile);

async function runQuiet(cmd, args, timeout = 8000) {
  try {
    const { stdout } = await execFileAsync(cmd, args, { timeout, maxBuffer: 4 * 1024 * 1024 });
    return { ok: true, stdout };
  } catch (err) {
    return { ok: false, stdout: String(err.stdout || ""), stderr: String(err.stderr || err.message) };
  }
}

export function parseSsListening(stdout) {
  const listeners = [];
  for (const line of String(stdout || "").split("\n")) {
    if (!line.startsWith("LISTEN")) continue;
    const cols = line.trim().split(/\s+/);
    if (cols.length < 5) continue;
    const localAddr = cols[3];
    const lastColon = localAddr.lastIndexOf(":");
    if (lastColon === -1) continue;
    const bind = localAddr.slice(0, lastColon).replace(/^\[|\]$/g, "");
    const port = Number(localAddr.slice(lastColon + 1));
    if (!Number.isFinite(port)) continue;

    const procMatch = line.match(/users:\(\("([^"]+)",pid=(\d+)/);
    const procName = procMatch ? procMatch[1] : "";
    const pid = procMatch ? Number(procMatch[2]) : null;
    const normalizedBind = bind.split("%")[0].toLowerCase();
    const isWildcard =
      normalizedBind === "0.0.0.0" ||
      normalizedBind === "*" ||
      normalizedBind === "::" ||
      normalizedBind === "::ffff:0.0.0.0" ||
      normalizedBind === "";
    const isLoopback =
      normalizedBind === "::1" ||
      /^127(?:\.\d{1,3}){3}$/.test(normalizedBind) ||
      /^::ffff:127(?:\.\d{1,3}){3}$/.test(normalizedBind);
    listeners.push({ bind: isWildcard ? "0.0.0.0" : bind, port, listen: `${bind}:${port}`, pid, procName, isWildcard, isLoopback });
  }
  return listeners;
}

async function inspectProcesses(pids) {
  const unique = Array.from(new Set(pids.filter((p) => Number.isFinite(p) && p > 0)));
  const info = new Map();
  if (unique.length === 0) return info;
  const res = await runQuiet("ps", ["-o", "pid=,etime=,comm=,args=", "-p", unique.join(",")], 5000);
  if (!res.ok) return info;
  for (const rawLine of res.stdout.split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;
    const m = line.match(/^(\d+)\s+(\S+)\s+(\S+)\s+(.*)$/);
    if (!m) continue;
    const pid = Number(m[1]);
    // Redact obvious credential flags in displayed command line
    const args = m[4].replace(/(--?(?:token|secret|password|key)[= ])(\S+)/gi, "$1<redacted>");
    info.set(pid, { pid, etime: m[2], comm: m[3], args });
  }
  return info;
}

async function listLinuxSystemdServices(config, routes) {
  const unitDir = path.join(os.homedir(), ".config", "systemd", "user");
  const protectedSet = new Set(config.services?.protected || ["host-doctor.service"]);
  const ignoredPorts = new Set((config.services?.ignoredExposedPorts || []).map(Number));
  const notes = config.services?.notes || {};

  // 1. Collect listening sockets
  const ssRes = await runQuiet("ss", ["-tlnp"], 5000);
  const listeners = parseSsListening(ssRes.stdout);
  const pidMap = await inspectProcesses(listeners.map((l) => l.pid));

  // 2. Discover local user unit files (*.service, *.socket, *.bak*)
  const unitFiles = new Map();
  if (fs.existsSync(unitDir)) {
    for (const entry of fs.readdirSync(unitDir)) {
      const full = path.join(unitDir, entry);
      let stat;
      try {
        stat = fs.lstatSync(full);
      } catch {
        continue;
      }
      if (stat.isDirectory()) continue;
      if (/\.(service|socket)$/.test(entry)) {
        unitFiles.set(entry, { name: entry, filePath: full, isBackup: false });
      } else if (/\.service\.bak/.test(entry)) {
        unitFiles.set(entry, { name: entry, filePath: full, isBackup: true });
      }
    }
  }

  // 3. Query systemd state for all user unit files
  const regularUnits = Array.from(unitFiles.values())
    .filter((u) => !u.isBackup)
    .map((u) => u.name);

  const unitProps = new Map();
  if (regularUnits.length > 0) {
    const showRes = await runQuiet(
      "systemctl",
      ["--user", "show", ...regularUnits, "--property=Id,ActiveState,SubState,UnitFileState,MainPID,Description,Result,Type,TriggeredBy"],
      8000
    );
    for (const block of showRes.stdout.split(/\n\n+/)) {
      const props = {};
      for (const line of block.split("\n")) {
        const idx = line.indexOf("=");
        if (idx === -1) continue;
        props[line.slice(0, idx)] = line.slice(idx + 1);
      }
      if (props.Id) unitProps.set(props.Id, props);
    }
  }

  // Build map from proxied/bookmarked ports for labeling
  const proxiedPorts = new Set();
  const directPorts = new Set();
  for (const r of routes || []) {
    if (!r.enabled) continue;
    try {
      const u = new URL(r.mode === "direct" ? r.url : r.upstream);
      const p = Number(u.port);
      if (p) {
        if (r.mode === "direct") directPorts.add(p);
        else proxiedPorts.add(p);
      }
    } catch {}
  }

  const matchedListenerKeys = new Set();
  const services = [];

  for (const u of unitFiles.values()) {
    if (u.isBackup) {
      services.push({
        id: u.name,
        name: u.name,
        kind: "backup-file",
        status: "disabled",
        unitFileState: "backup",
        listen: "—",
        ports: [],
        exposure: "none",
        pid: null,
        uptime: "备份残留文件",
        protected: false,
        filePath: u.filePath,
        note: notes[u.name] || "历史备份文件，可安全移入回收站",
      });
      continue;
    }

    const props = unitProps.get(u.name) || {};
    const activeState = props.ActiveState || "inactive";
    const subState = props.SubState || "";
    const unitFileState = props.UnitFileState || "disabled";
    const mainPid = Number(props.MainPID || 0) || null;
    const triggeredBy = String(props.TriggeredBy || "").trim();
    const triggeredByTimer = /\.timer(?:\s|$)/.test(triggeredBy);
    const isProtected = protectedSet.has(u.name) || u.name === "host-doctor.service";

    // Match listening sockets owned by MainPID (or systemd cgroup fallback)
    const unitListeners = [];
    if (mainPid) {
      for (const l of listeners) {
        if (l.pid === mainPid) {
          unitListeners.push(l);
          matchedListenerKeys.add(`${l.listen}:${l.pid}`);
        }
      }
    }
    const listenStr = unitListeners.length > 0 ? Array.from(new Set(unitListeners.map((l) => l.listen))).join(", ") : "—";
    const ports = Array.from(new Set(unitListeners.map((l) => l.port)));

    let exposure = "none";
    if (unitListeners.length > 0) {
      if (ports.some((p) => proxiedPorts.has(p))) exposure = "proxied";
      else if (unitListeners.some((l) => !l.isLoopback)) {
        exposure = isProtected || ports.some((p) => directPorts.has(p)) || ports.some((p) => ignoredPorts.has(p))
          ? "lan-auth"
          : "lan-open";
      } else {
        exposure = "local";
      }
    }

    const status =
      activeState === "active"
        ? "running"
        : activeState === "failed"
          ? "error"
          : unitFileState === "disabled" || unitFileState === "static"
            ? "disabled"
            : "stopped";

    const proc = mainPid ? pidMap.get(mainPid) : null;
    services.push({
      id: u.name,
      name: u.name,
      kind: u.name.endsWith(".socket") ? "socket" : "systemd",
      status,
      activeState,
      subState,
      unitFileState,
      ...(triggeredBy ? { triggeredBy } : {}),
      ...(triggeredByTimer ? { triggeredByTimer: true } : {}),
      listen: listenStr,
      ports,
      exposure,
      pid: mainPid,
      uptime: proc?.etime ? `运行 ${proc.etime}` : activeState === "active" ? "运行中" : unitFileState,
      protected: isProtected,
      filePath: u.filePath,
      note: notes[u.name] || props.Description || "",
    });
  }

  // 4. Add non-systemd listening processes
  const groupedProcs = new Map();
  for (const l of listeners) {
    if (!l.pid) continue;
    const key = `${l.listen}:${l.pid}`;
    if (matchedListenerKeys.has(key)) continue;
    if (!groupedProcs.has(l.pid)) {
      groupedProcs.set(l.pid, { pid: l.pid, procName: l.procName, listeners: [] });
    }
    groupedProcs.get(l.pid).listeners.push(l);
  }

  for (const entry of groupedProcs.values()) {
    const proc = pidMap.get(entry.pid);
    const args = proc?.args || entry.procName || `pid:${entry.pid}`;
    // Skip internal short-lived or IDE ephemeral sockets unless wildcard exposed or explicitly interesting
    const ports = Array.from(new Set(entry.listeners.map((l) => l.port)));
    const hasWildcard = entry.listeners.some((l) => l.isWildcard);
    const hasNonLoopback = entry.listeners.some((l) => !l.isLoopback);
    const ignored = ports.every((p) => ignoredPorts.has(p));

    let exposure = "local";
    if (hasNonLoopback) {
      if (ports.some((p) => directPorts.has(p)) || ignored) exposure = "lan-auth";
      else if (hasWildcard) exposure = "exposed-risk";
      else exposure = "lan-open";
    } else if (ports.some((p) => proxiedPorts.has(p))) {
      exposure = "proxied";
    }

    const shortTitle =
      args.length > 68 ? `${args.slice(0, 65)}...` : args;

    services.push({
      id: `pid-${entry.pid}`,
      name: shortTitle,
      kind: "process",
      status: "running",
      listen: Array.from(new Set(entry.listeners.map((l) => l.listen))).join(", "),
      ports,
      exposure,
      pid: entry.pid,
      uptime: proc?.etime ? `运行 ${proc.etime}` : "运行中",
      protected: false,
      note: exposure === "exposed-risk" ? "非 systemd 托管且对外监听 0.0.0.0，建议确认或关停" : `进程 PID ${entry.pid} (${entry.procName || "unknown"})`,
    });
  }

  // Sort: exposed-risk & failed first, then protected, then running, then disabled/backup
  const rank = (s) => {
    if (s.status === "error") return 0;
    if (s.exposure === "exposed-risk") return 1;
    if (s.protected) return 2;
    if (s.status === "running") return 3;
    return 4;
  };
  services.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
  return services;
}

async function listMacServices(config) {
  const laDir = path.join(os.homedir(), "Library", "LaunchAgents");
  const protectedSet = new Set(config.services?.protected || []);
  const services = [];
  if (fs.existsSync(laDir)) {
    for (const file of fs.readdirSync(laDir).filter((f) => f.endsWith(".plist"))) {
      const label = file.replace(/\.plist$/, "");
      services.push({
        id: label,
        name: label,
        kind: "launchd",
        status: "running",
        listen: "—",
        ports: [],
        exposure: "none",
        pid: null,
        uptime: "LaunchAgent",
        protected: protectedSet.has(label) || label.includes("host-doctor"),
        filePath: path.join(laDir, file),
        note: config.services?.notes?.[label] || "",
      });
    }
  }
  return services;
}

export function listTrash(paths = getPaths()) {
  if (!fs.existsSync(paths.trashDir)) return [];
  const items = [];
  for (const dir of fs.readdirSync(paths.trashDir).sort().reverse()) {
    const manifestPath = path.join(paths.trashDir, dir, "manifest.json");
    if (!fs.existsSync(manifestPath)) continue;
    try {
      const m = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
      items.push({ trashId: dir, ...m });
    } catch {}
  }
  return items;
}

export async function controlService({ id, action, config, paths = getPaths() }) {
  const protectedSet = new Set(config.services?.protected || ["host-doctor.service"]);
  if (protectedSet.has(id) || id === "host-doctor.service") {
    throw new Error(`服务 ${id} 在核心保护名单中，禁止经网页执行 ${action}`);
  }

  if (id.startsWith("pid-")) {
    const pid = Number(id.slice(4));
    if (!Number.isFinite(pid) || pid <= 1 || pid === process.pid) {
      throw new Error(`无效进程 ID: ${id}`);
    }
    if (action !== "stop") throw new Error(`普通进程仅支持 stop 操作`);
    process.kill(pid, "SIGTERM");
    appendAudit({ actor: "web", action: "stop-process", target: id, pid }, paths);
    return { ok: true, id, action };
  }

  if (process.platform !== "linux") {
    throw new Error("当前平台暂仅支持 Linux systemd 服务启停");
  }

  const allowedUnit = /^[A-Za-z0-9_.@-]+\.(service|socket)$/;
  if (!allowedUnit.test(id)) {
    throw new Error(`非法服务名: ${id}`);
  }
  if (!["start", "stop", "restart"].includes(action)) {
    throw new Error(`不支持的操作: ${action}`);
  }
  await execFileAsync("systemctl", ["--user", action, id], { timeout: 15000 });
  appendAudit({ actor: "web", action: `service-${action}`, target: id }, paths);
  return { ok: true, id, action };
}

export async function archiveService({ id, config, paths = getPaths() }) {
  const protectedSet = new Set(config.services?.protected || ["host-doctor.service"]);
  if (protectedSet.has(id) || id === "host-doctor.service") {
    throw new Error(`服务 ${id} 在核心保护名单中，禁止归档清理`);
  }
  if (process.platform !== "linux") {
    throw new Error("归档清理当前支持 Linux systemd 用户单元");
  }
  if (id.includes("/") || id.includes("..")) {
    throw new Error(`非法文件名: ${id}`);
  }
  const unitDir = path.join(os.homedir(), ".config", "systemd", "user");
  const mainFile = path.join(unitDir, id);
  if (!fs.existsSync(mainFile)) {
    throw new Error(`未找到单元文件: ${mainFile}`);
  }

  const isBackup = /\.bak/.test(id);
  if (!isBackup) {
    await runQuiet("systemctl", ["--user", "disable", "--now", id], 10000);
  }

  const trashId = `${new Date().toISOString().replace(/[:.]/g, "-")}-${id}`;
  const destDir = path.join(paths.trashDir, trashId);
  ensureDir(destDir);

  const moved = [];
  const moveEntry = (srcPath) => {
    if (!fs.existsSync(srcPath)) return;
    const base = path.basename(srcPath);
    const dst = path.join(destDir, base);
    fs.renameSync(srcPath, dst);
    moved.push({ originalPath: srcPath, trashName: base });
  };

  moveEntry(mainFile);
  const dropInDir = path.join(unitDir, `${id}.d`);
  if (fs.existsSync(dropInDir)) moveEntry(dropInDir);

  writeFileAtomic(
    path.join(destDir, "manifest.json"),
    `${JSON.stringify({ id, archivedAt: new Date().toISOString(), moved }, null, 2)}\n`
  );
  if (!isBackup) {
    await runQuiet("systemctl", ["--user", "daemon-reload"], 8000);
  }
  appendAudit({ actor: "web", action: "archive-service", target: id, trashId }, paths);
  return { ok: true, id, trashId, moved };
}

export async function restoreService({ trashId, paths = getPaths() }) {
  if (!trashId || trashId.includes("/") || trashId.includes("..")) {
    throw new Error("非法回收站条目 ID");
  }
  const srcDir = path.join(paths.trashDir, trashId);
  const manifestPath = path.join(srcDir, "manifest.json");
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`回收站条目不存在: ${trashId}`);
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  for (const item of manifest.moved || []) {
    const src = path.join(srcDir, item.trashName);
    if (!fs.existsSync(src)) continue;
    ensureDir(path.dirname(item.originalPath));
    fs.renameSync(src, item.originalPath);
  }
  fs.rmSync(srcDir, { recursive: true, force: true });
  if (process.platform === "linux") {
    await runQuiet("systemctl", ["--user", "daemon-reload"], 8000);
  }
  appendAudit({ actor: "web", action: "restore-service", target: manifest.id, trashId }, paths);
  return { ok: true, id: manifest.id, trashId };
}

export function collectServiceIssues({ services, protectedNames = [], systemdSchedulesEnabled = true }) {
  const issues = [];
  let status = "ok";
  const failed = services.filter((s) => s.status === "error");
  const exposed = services.filter((s) => s.exposure === "exposed-risk");
  const byId = new Map(services.map((s) => [s.id, s]));

  // Alert whenever any protected core service is down or missing (reuses protected list, zero extra config).
  for (const pName of protectedNames) {
    const svc = byId.get(pName);
    if (svc && svc.status !== "running") {
      status = "error";
      issues.push({
        severity: "error",
        category: "核心服务",
        title: `核心保护服务 ${pName} 未运行（当前：${svc.status}）`,
        detail: svc.note || "该服务位于核心保护名单中，请尽快排查并恢复。",
      });
    }
  }

  let ownFailedCount = 0;
  let timerFailedCount = 0;
  for (const s of failed) {
    if (protectedNames.includes(s.id)) continue; // Already reported above as core service down
    // Timer-triggered oneshot failures are owned by schedules plugin (with exit code, result & trigger time)
    if (systemdSchedulesEnabled && s.triggeredByTimer) {
      timerFailedCount += 1;
      continue;
    }
    ownFailedCount += 1;
    status = "error";
    issues.push({
      severity: "error",
      category: "服务",
      title: `用户服务 ${s.name} 处于失败状态`,
      detail: s.note || "请查看服务日志排查失败原因。",
    });
  }
  if (exposed.length > 0) {
    if (status === "ok") status = "warn";
    const portList = exposed.flatMap((s) => s.ports).join(" / ");
    issues.push({
      severity: "warn",
      category: "端口暴露",
      title: `${exposed.length} 个非托管进程直接监听 0.0.0.0（端口 ${portList}）`,
      detail: exposed.map((s) => `${s.listen} (${s.name})`).join("；"),
    });
  }

  return { status, issues, ownFailedCount, timerFailedCount, exposedCount: exposed.length };
}

export const servicesPlugin = {
  id: "services",
  name: "服务与端口",
  description: "systemd/launchd 服务、监听端口、裸露风险识别与回收站清理",
  layer: "builtin",
  checkKind: "script",

  async check({ config, routes, paths }) {
    const started = Date.now();
    const services =
      process.platform === "linux"
        ? await listLinuxSystemdServices(config, routes)
        : await listMacServices(config);
    const trash = listTrash(paths);

    const backups = services.filter((s) => s.kind === "backup-file");
    const protectedNames = Array.isArray(config.services?.protected) ? config.services.protected : [];
    const systemdSchedulesEnabled =
      process.platform === "linux" && !(config.schedules?.disabledSources || []).includes("systemd");
    const { status, issues, ownFailedCount, timerFailedCount, exposedCount } = collectServiceIssues({
      services,
      protectedNames,
      systemdSchedulesEnabled,
    });

    const runningCount = services.filter((s) => s.status === "running").length;
    const summaryParts = [`${runningCount} 个运行中`];
    if (ownFailedCount) summaryParts.push(`${ownFailedCount} 个失败`);
    if (timerFailedCount) summaryParts.push(`${timerFailedCount} 个定时单元失败（见定时任务）`);
    if (exposedCount) summaryParts.push(`${exposedCount} 个 0.0.0.0 临时暴露`);
    if (backups.length) summaryParts.push(`${backups.length} 个备份残留`);

    return {
      pluginId: this.id,
      name: this.name,
      kind: "script",
      status,
      summary: summaryParts.join(" · "),
      issues,
      data: { services, trash },
      checkedAt: new Date().toISOString(),
      durationMs: Date.now() - started,
    };
  },
};
