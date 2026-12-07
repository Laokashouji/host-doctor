import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { cronToHuman } from "../cron-human.mjs";

const execFileAsync = promisify(execFile);

async function runQuiet(cmd, args, { timeout = 15000, env } = {}) {
  try {
    const { stdout } = await execFileAsync(cmd, args, {
      timeout,
      maxBuffer: 4 * 1024 * 1024,
      env: { ...process.env, NODE_NO_WARNINGS: "1", ...(env || {}) },
    });
    return { ok: true, stdout };
  } catch (err) {
    return { ok: false, stdout: String(err.stdout || ""), stderr: String(err.stderr || err.message) };
  }
}

function formatShortTime(isoOrDate) {
  if (!isoOrDate) return "—";
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return String(isoOrDate);
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function parseCrontab(raw) {
  const items = [];
  let blockLabel = "";
  let idx = 0;

  for (const rawLine of String(raw || "").split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;
    const blockStart = line.match(/^#\s*>>>\s*(.+?)\s*>>>$/);
    if (blockStart) {
      blockLabel = blockStart[1].trim();
      continue;
    }
    if (/^#\s*<<<\s*.+?\s*<<<$/.test(line)) {
      blockLabel = "";
      continue;
    }
    if (line.startsWith("#")) continue;
    if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(line)) continue;

    let expr = "";
    let cmd = "";
    if (line.startsWith("@")) {
      const m = line.match(/^(@\S+)\s+(.+)$/);
      if (!m) continue;
      expr = m[1];
      cmd = m[2];
    } else {
      const parts = line.split(/\s+/);
      if (parts.length < 6) continue;
      expr = parts.slice(0, 5).join(" ");
      cmd = parts.slice(5).join(" ");
    }

    idx += 1;
    const slotMatch = cmd.match(/--slot\s+(\S+)/);
    const scriptMatch = cmd.match(/([A-Za-z0-9_.-]+\.(?:sh|py|mjs|js))/);
    const baseName = blockLabel
      ? slotMatch
        ? `${blockLabel} (${slotMatch[1]})`
        : blockLabel
      : scriptMatch
        ? scriptMatch[1]
        : cmd.slice(0, 42);

    items.push({
      id: `cron-${idx}`,
      name: baseName,
      source: "cron",
      sourceLabel: "Cron",
      schedule: expr,
      cadenceHuman: cronToHuman(expr),
      status: "ok",
      lastRun: "由 cron 调度",
      nextRun: "按周期触发",
      summary: cmd.length > 96 ? `${cmd.slice(0, 93)}...` : cmd,
    });
  }
  return items;
}

async function collectCronSource() {
  const res = await runQuiet("crontab", ["-l"], { timeout: 5000 });
  if (!res.ok) return [];
  return parseCrontab(res.stdout);
}

async function collectSystemdTimersSource() {
  if (process.platform !== "linux") return [];
  const res = await runQuiet("systemctl", ["--user", "list-timers", "--all", "--no-pager", "--no-legend"], { timeout: 8000 });
  if (!res.ok) return [];

  const unitNames = [];
  const rowMeta = new Map();
  for (const rawLine of res.stdout.split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;
    const m = line.match(/(\S+\.timer)\s+(\S+\.service)$/);
    if (!m) continue;
    const timerUnit = m[1];
    const svcUnit = m[2];
    unitNames.push(timerUnit, svcUnit);
    rowMeta.set(timerUnit, { timerUnit, svcUnit, raw: line });
  }
  if (unitNames.length === 0) return [];

  const showRes = await runQuiet(
    "systemctl",
    [
      "--user",
      "show",
      ...unitNames,
      "--property=Id,Description,ActiveState,Result,LastTriggerUSec,NextElapseUSecRealtime,ExecMainStatus,ExecMainExitTimestamp",
    ],
    8000
  );
  const propsMap = new Map();
  for (const block of showRes.stdout.split(/\n\n+/)) {
    const props = {};
    for (const line of block.split("\n")) {
      const idx = line.indexOf("=");
      if (idx === -1) continue;
      props[line.slice(0, idx)] = line.slice(idx + 1);
    }
    if (props.Id) propsMap.set(props.Id, props);
  }

  const items = [];
  for (const { timerUnit, svcUnit } of rowMeta.values()) {
    const tp = propsMap.get(timerUnit) || {};
    const sp = propsMap.get(svcUnit) || {};
    const svcResult = sp.Result || "success";
    const active = tp.ActiveState === "active";
    const failed = sp.ActiveState === "failed" || (svcResult !== "success" && svcResult !== "");
    const status = !active ? "paused" : failed ? "error" : "ok";

    items.push({
      id: `systemd-${timerUnit}`,
      name: tp.Description || timerUnit,
      source: "systemd",
      sourceLabel: "Systemd",
      schedule: timerUnit,
      cadenceHuman: tp.NextElapseUSecRealtime ? `下次 ${formatShortTime(tp.NextElapseUSecRealtime)}` : timerUnit,
      status,
      lastRun: tp.LastTriggerUSec && tp.LastTriggerUSec !== "n/a" ? formatShortTime(tp.LastTriggerUSec) : "—",
      nextRun: tp.NextElapseUSecRealtime && tp.NextElapseUSecRealtime !== "n/a" ? formatShortTime(tp.NextElapseUSecRealtime) : "—",
      summary: failed
        ? `${svcUnit} 失败 (${svcResult}, exit=${sp.ExecMainStatus || "?"})`
        : `${svcUnit} · ${svcResult || "就绪"}`,
    });
  }
  return items;
}

async function collectLaunchdSource() {
  if (process.platform !== "darwin") return [];
  const laDir = path.join(os.homedir(), "Library", "LaunchAgents");
  if (!fs.existsSync(laDir)) return [];
  const items = [];
  for (const file of fs.readdirSync(laDir).filter((f) => f.endsWith(".plist"))) {
    const full = path.join(laDir, file);
    const content = fs.readFileSync(full, "utf8");
    if (!content.includes("StartCalendarInterval") && !content.includes("StartInterval")) continue;
    const label = file.replace(/\.plist$/, "");
    items.push({
      id: `launchd-${label}`,
      name: label,
      source: "launchd",
      sourceLabel: "Launchd",
      schedule: "launchd",
      cadenceHuman: content.includes("StartInterval") ? "固定间隔" : "日历定时",
      status: "ok",
      lastRun: "由 launchd 调度",
      nextRun: "按周期触发",
      summary: full,
    });
  }
  return items;
}

async function isBinaryPresent(bin) {
  const res = await runQuiet("sh", ["-c", `command -v ${bin}`], { timeout: 3000 });
  return res.ok && res.stdout.trim().length > 0;
}

function formatCliError(raw) {
  const text = String(raw || "").trim();
  if (!text) return "命令执行失败";
  try {
    const start = text.indexOf("{");
    if (start >= 0) {
      const parsed = JSON.parse(text.slice(start));
      const msg = parsed?.error?.message || parsed?.message || parsed?.error;
      if (typeof msg === "string" && msg.trim()) {
        return msg.trim().replace(/\s+/g, " ").slice(0, 220);
      }
    }
  } catch {}
  return text.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 2).join(" | ").slice(0, 220);
}

async function collectPaseoSource(config) {
  const setting = config.schedules?.paseo?.enabled ?? "auto";
  if (setting === false) return { available: false, items: [] };
  const exists = await isBinaryPresent("paseo");
  if (!exists) return { available: false, items: [] };

  const res = await runQuiet("paseo", ["schedule", "ls", "--json"], { timeout: 12000 });
  if (!res.ok) {
    return {
      available: true,
      error: `paseo schedule ls 失败: ${formatCliError(res.stderr || res.stdout)}`,
      items: [],
    };
  }

  let parsed = [];
  try {
    const raw = res.stdout.trim();
    const start = raw.indexOf("[");
    parsed = JSON.parse(start >= 0 ? raw.slice(start) : raw);
  } catch (err) {
    return { available: true, error: `paseo schedule JSON 解析失败: ${err.message}`, items: [] };
  }

  const items = (Array.isArray(parsed) ? parsed : []).map((s) => {
    const st = String(s.status || "").toLowerCase();
    const status =
      st === "active"
        ? "ok"
        : st === "paused"
          ? "paused"
          : st === "completed"
            ? "paused"
            : st === "failed" || st === "error"
              ? "error"
              : "ok";
    return {
      id: `paseo-${s.id}`,
      name: s.name || s.id,
      source: "paseo",
      sourceLabel: "Paseo",
      schedule: s.cadence || "",
      cadenceHuman: st === "paused" ? "已暂停" : st === "completed" ? "已完成 (一次性)" : cronToHuman(s.cadence || ""),
      status,
      lastRun: formatShortTime(s.lastRunAt),
      nextRun: formatShortTime(s.nextRunAt),
      summary: `${s.target || "agent"} · 状态 ${st || "unknown"}`,
    };
  });
  return { available: true, items };
}

async function collectExternalSource(src) {
  const cmd = Array.isArray(src.command) ? src.command : [];
  if (cmd.length === 0) return { error: `外部任务源 ${src.id} 未配置 command`, items: [] };
  const res = await runQuiet(cmd[0], cmd.slice(1), {
    timeout: (src.timeoutSec || 25) * 1000,
    env: src.env || {},
  });
  if (!res.ok) {
    return { error: `${src.label || src.id} 查询失败: ${(res.stderr || res.stdout).trim().slice(0, 180)}`, items: [] };
  }
  try {
    const parsed = JSON.parse(res.stdout.trim());
    const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.items) ? parsed.items : [];
    const items = list.map((item, idx) => ({
      id: `${src.id}-${item.id || idx + 1}`,
      name: String(item.name || item.id || `任务 ${idx + 1}`),
      source: src.id,
      sourceLabel: src.label || src.id,
      schedule: String(item.schedule || ""),
      cadenceHuman: String(item.cadenceHuman || cronToHuman(item.schedule || "")),
      status: ["ok", "warn", "error", "paused"].includes(item.status) ? item.status : "ok",
      lastRun: item.lastRun || formatShortTime(item.lastRunAt),
      nextRun: item.nextRun || formatShortTime(item.nextRunAt),
      summary: String(item.summary || ""),
      url: item.url ? String(item.url) : "",
    }));
    return { items };
  } catch (err) {
    return { error: `${src.label || src.id} 输出不是有效 JSON: ${err.message}`, items: [] };
  }
}

export const schedulesPlugin = {
  id: "schedules",
  name: "定时任务",
  description: "统一巡检 Cron、Systemd/Launchd、Paseo 及任意外部命令任务源",
  layer: "builtin",
  checkKind: "script",

  async check({ config }) {
    const started = Date.now();
    const disabledSources = new Set(config.schedules?.disabledSources || []);
    const sourcesMeta = [];
    const allItems = [];
    const issues = [];
    let status = "ok";

    // Built-in sources
    const sysSource = process.platform === "darwin" ? { id: "launchd", label: "Launchd" } : { id: "systemd", label: "Systemd" };
    const builtinDefs = [
      { id: "cron", label: "Cron", builtin: true, run: collectCronSource },
      {
        id: sysSource.id,
        label: sysSource.label,
        builtin: true,
        run: process.platform === "darwin" ? collectLaunchdSource : collectSystemdTimersSource,
      },
    ];

    for (const def of builtinDefs) {
      const enabled = !disabledSources.has(def.id);
      if (enabled) {
        const items = await def.run();
        allItems.push(...items);
        sourcesMeta.push({ id: def.id, label: def.label, builtin: true, enabled: true, count: items.length });
      } else {
        sourcesMeta.push({ id: def.id, label: def.label, builtin: true, enabled: false, count: 0 });
      }
    }

    // Built-in opt-in/auto source: Paseo
    const paseoDisabled = disabledSources.has("paseo") || config.schedules?.paseo?.enabled === false;
    if (paseoDisabled) {
      sourcesMeta.push({ id: "paseo", label: "Paseo", builtin: true, enabled: false, count: 0 });
    } else {
      const pRes = await collectPaseoSource(config);
      if (pRes.available) {
        allItems.push(...pRes.items);
        sourcesMeta.push({ id: "paseo", label: "Paseo", builtin: true, enabled: true, count: pRes.items.length, error: pRes.error || null });
        if (pRes.error) {
          status = "warn";
          issues.push({ severity: "warn", category: "定时任务", title: "Paseo 定时任务读取失败", detail: pRes.error });
        }
      }
    }

    // Custom external command sources (e.g. Mew, CI, internal schedulers)
    for (const src of config.schedules?.sources || []) {
      if (!src || !src.id) continue;
      const enabled = src.enabled !== false && !disabledSources.has(src.id);
      if (!enabled) {
        sourcesMeta.push({ id: src.id, label: src.label || src.id, builtin: false, enabled: false, count: 0 });
        continue;
      }
      const extRes = await collectExternalSource(src);
      allItems.push(...extRes.items);
      sourcesMeta.push({
        id: src.id,
        label: src.label || src.id,
        builtin: false,
        enabled: true,
        count: extRes.items.length,
        error: extRes.error || null,
      });
      if (extRes.error) {
        if (status === "ok") status = "warn";
        issues.push({ severity: "warn", category: "定时任务", title: `${src.label || src.id} 任务源异常`, detail: extRes.error });
      }
    }

    // Check failed tasks across all sources
    const erroredTasks = allItems.filter((t) => t.status === "error");
    for (const t of erroredTasks) {
      status = "error";
      issues.push({
        severity: "error",
        category: `定时任务 · ${t.sourceLabel}`,
        title: `${t.name} 上次执行失败`,
        detail: t.summary || `上次运行 ${t.lastRun}`,
      });
    }

    const pausedCount = allItems.filter((t) => t.status === "paused").length;
    const summaryParts = [`共 ${allItems.length} 个任务 (${sourcesMeta.filter((s) => s.enabled).length} 个数据源)`];
    if (erroredTasks.length) summaryParts.push(`${erroredTasks.length} 个失败`);
    if (pausedCount) summaryParts.push(`${pausedCount} 个暂停/已完成`);

    return {
      pluginId: this.id,
      name: this.name,
      kind: "script",
      status,
      summary: summaryParts.join(" · "),
      issues,
      data: {
        sources: sourcesMeta,
        items: allItems,
      },
      checkedAt: new Date().toISOString(),
      durationMs: Date.now() - started,
    };
  },
};
