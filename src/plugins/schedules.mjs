import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import {
  computeCronNextRuns,
  cronToHuman,
  formatDayRelativeLabel,
  formatRelativeEta,
  getTzParts,
  parseTimestampToMs,
} from "../cron-human.mjs";
import { readTaskLatestBrief } from "../schedule-history.mjs";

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

export function formatShortTime(raw) {
  if (!raw || raw === "n/a") return "—";
  const s = String(raw).trim();
  // systemd outputs wall-clock strings like "Tue 2026-12-08 08:30:00 CST".
  // JS Date misparses "CST" as US Central Time (UTC-6), so extract wall-clock date/time directly!
  const wallMatch = s.match(/(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2})/);
  if (wallMatch && !/\dT\d/.test(s)) {
    return `${wallMatch[2]}-${wallMatch[3]} ${wallMatch[4]}:${wallMatch[5]}`;
  }
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function resolveAlias(aliases, ...candidates) {
  if (!aliases || typeof aliases !== "object") return "";
  for (const key of candidates) {
    if (key && aliases[key]) return String(aliases[key]);
  }
  return "";
}

function inferReadableCronName(cmd, blockLabel) {
  if (blockLabel) return blockLabel;
  // Extract script path and include parent folder when filename is generic (e.g. cron-daily.sh)
  const pathMatch = cmd.match(/(\/[^\s"']+\.(?:sh|py|mjs|js))/);
  if (pathMatch) {
    const full = pathMatch[1];
    const base = path.basename(full);
    const parent = path.basename(path.dirname(full));
    if (parent && parent !== "scripts" && parent !== "bin" && parent !== "tmp") {
      return `${parent} / ${base}`;
    }
    return base;
  }
  return cmd.slice(0, 48);
}

function extractCronLogFile(cmd) {
  const m = String(cmd || "").match(/>>?\s*(?:"([^"]+)"|'([^']+)'|(\S+))/);
  const candidate = m ? m[1] || m[2] || m[3] || "" : "";
  if (!candidate || candidate === "/dev/null" || candidate.startsWith("&")) return "";
  return candidate;
}

function readLogLastRunInfo(logPath) {
  if (!logPath) return { display: "", iso: "" };
  try {
    const resolved = logPath.startsWith("~/") ? path.join(os.homedir(), logPath.slice(2)) : logPath;
    const st = fs.statSync(resolved);
    if (!st.isFile()) return { display: "", iso: "" };
    const iso = st.mtime.toISOString();
    return { display: formatShortTime(iso), iso };
  } catch {
    return { display: "", iso: "" };
  }
}

export function parseCrontab(raw, aliases = {}) {
  const entries = [];
  let blockLabel = "";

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

    entries.push({ expr, cmd, blockLabel });
  }

  // Group multi-slot entries that belong to the same # >>> block >>> so they render as ONE clean row
  const grouped = new Map();
  const items = [];
  let idx = 0;

  for (const e of entries) {
    if (e.blockLabel) {
      if (!grouped.has(e.blockLabel)) grouped.set(e.blockLabel, []);
      grouped.get(e.blockLabel).push(e);
      continue;
    }
    idx += 1;
    const inferred = inferReadableCronName(e.cmd, "");
    const scriptBase = (e.cmd.match(/([A-Za-z0-9_.-]+\.(?:sh|py|mjs|js))/) || [])[1] || "";
    const name = resolveAlias(aliases, inferred, scriptBase) || inferred;
    const logPath = extractCronLogFile(e.cmd);
    const logInfo = readLogLastRunInfo(logPath);
    items.push({
      id: `cron-${idx}`,
      name,
      source: "cron",
      sourceLabel: "Cron",
      schedule: e.expr,
      cadenceHuman: cronToHuman(e.expr),
      status: "ok",
      lastRun: logInfo.display || "由 cron 调度",
      lastRunAt: logInfo.iso || "",
      nextRun: "按周期触发",
      summary: e.cmd.length > 96 ? `${e.cmd.slice(0, 93)}...` : e.cmd,
      ...(logPath ? { logKind: "file", logPath } : {}),
    });
  }

  for (const [block, list] of grouped.entries()) {
    idx += 1;
    const name = resolveAlias(aliases, block) || block;
    const logPath = list.map((x) => extractCronLogFile(x.cmd)).find(Boolean) || "";
    const logInfo = readLogLastRunInfo(logPath);
    if (list.length === 1) {
      items.push({
        id: `cron-${idx}`,
        name,
        source: "cron",
        sourceLabel: "Cron",
        schedule: list[0].expr,
        cadenceHuman: cronToHuman(list[0].expr),
        status: "ok",
        lastRun: logInfo.display || "由 cron 调度",
        lastRunAt: logInfo.iso || "",
        nextRun: "按周期触发",
        summary: list[0].cmd.length > 96 ? `${list[0].cmd.slice(0, 93)}...` : list[0].cmd,
        ...(logPath ? { logKind: "file", logPath } : {}),
      });
    } else {
      const humans = list.map((x) => cronToHuman(x.expr));
      const weekdaySlots = humans.filter((h) => h.startsWith("工作日 ")).map((h) => h.replace("工作日 ", ""));
      const weekendSlots = humans.filter((h) => h.startsWith("周末 ")).map((h) => h.replace("周末 ", ""));
      const parts = [];
      if (weekdaySlots.length) {
        parts.push(`工作日 ${weekdaySlots.length} 次（${weekdaySlots[0]}–${weekdaySlots[weekdaySlots.length - 1]}）`);
      }
      if (weekendSlots.length) {
        parts.push(`周末 ${weekendSlots.length} 次（${weekendSlots.join(" / ")}）`);
      }
      const cadenceHuman = parts.length > 0 ? parts.join(" · ") : `共 ${list.length} 个时段`;
      items.push({
        id: `cron-${idx}`,
        name,
        source: "cron",
        sourceLabel: "Cron",
        schedule: list.map((x) => x.expr).join("; "),
        cadenceHuman,
        status: "ok",
        lastRun: logInfo.display || "由 cron 调度",
        lastRunAt: logInfo.iso || "",
        nextRun: "按时段触发",
        summary: `合并 ${list.length} 个定时触发点：${humans.slice(0, 4).join("、")}${humans.length > 4 ? " 等" : ""}`,
        ...(logPath ? { logKind: "file", logPath } : {}),
      });
    }
  }

  return items;
}

async function collectCronSource(aliases) {
  const res = await runQuiet("crontab", ["-l"], { timeout: 5000 });
  if (!res.ok) return [];
  return parseCrontab(res.stdout, aliases);
}

async function collectSystemdTimersSource(aliases) {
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
    const nextStr = formatShortTime(tp.NextElapseUSecRealtime);
    const lastStr = formatShortTime(tp.LastTriggerUSec);
    const nextMs = parseTimestampToMs(tp.NextElapseUSecRealtime);
    const lastMs = parseTimestampToMs(tp.LastTriggerUSec);
    const isSystemNoise = timerUnit.includes("launchpadlib") || timerUnit.includes("updater");

    items.push({
      id: `systemd-${timerUnit}`,
      name: resolveAlias(aliases, timerUnit, svcUnit, tp.Description) || tp.Description || timerUnit,
      source: "systemd",
      sourceLabel: "Systemd",
      schedule: timerUnit,
      cadenceHuman: nextStr !== "—" ? `下次 ${nextStr}` : timerUnit,
      status,
      lastRun: lastStr,
      lastRunAt: lastMs ? new Date(lastMs).toISOString() : "",
      nextRun: nextStr,
      nextRunAt: nextMs ? new Date(nextMs).toISOString() : "",
      systemNoise: isSystemNoise,
      logKind: "unit",
      logPath: svcUnit,
      summary: failed
        ? `${svcUnit} 执行失败（${svcResult}，退出码 ${sp.ExecMainStatus || "?"}${lastStr && lastStr !== "—" ? `，触发于 ${lastStr}` : ""}）`
        : `${svcUnit} · ${svcResult === "success" ? "上次正常" : svcResult || "就绪"}`,
    });
  }
  return items;
}

async function collectLaunchdSource(aliases) {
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
      name: resolveAlias(aliases, label) || label,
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
            ? "completed"
            : st === "failed" || st === "error"
              ? "error"
              : "ok";
    const statusZh = { active: "运行中", paused: "已暂停", completed: "已完成", failed: "失败", error: "异常" }[st] || st;
    return {
      id: `paseo-${s.id}`,
      rawId: String(s.id || ""),
      name: s.name || s.id,
      source: "paseo",
      sourceLabel: "Paseo",
      schedule: s.cadence || "",
      cadenceHuman: st === "paused" ? "已暂停" : st === "completed" ? "已完成（一次性）" : cronToHuman(s.cadence || ""),
      status,
      lastRun: formatShortTime(s.lastRunAt),
      lastRunAt: s.lastRunAt ? String(s.lastRunAt) : "",
      nextRun: formatShortTime(s.nextRunAt),
      nextRunAt: s.nextRunAt ? String(s.nextRunAt) : "",
      summary: `${s.target || "agent"} · ${statusZh}`,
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
    return { error: `${src.label || src.id} 查询失败: ${formatCliError(res.stderr || res.stdout)}`, items: [] };
  }
  try {
    const parsed = JSON.parse(res.stdout.trim());
    const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.items) ? parsed.items : [];
    const items = list.map((item, idx) => ({
      id: `${src.id}-${item.id || idx + 1}`,
      rawId: String(item.rawId || item.id || ""),
      name: String(item.name || item.id || `任务 ${idx + 1}`),
      source: src.id,
      sourceLabel: src.label || src.id,
      schedule: String(item.schedule || ""),
      cadenceHuman: String(item.cadenceHuman || cronToHuman(item.schedule || "")),
      status: ["ok", "warn", "error", "paused", "completed"].includes(item.status) ? item.status : "ok",
      lastRun: item.lastRun || formatShortTime(item.lastRunAt),
      lastRunAt: item.lastRunAt ? String(item.lastRunAt) : "",
      nextRun: item.nextRun || formatShortTime(item.nextRunAt),
      nextRunAt: item.nextRunAt ? String(item.nextRunAt) : "",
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

  async check({ config, paths }) {
    const started = Date.now();
    const disabledSources = new Set(config.schedules?.disabledSources || []);
    const aliases = config.schedules?.aliases || {};
    const pinnedSet = new Set(config.schedules?.pinned || []);
    const orderList = Array.isArray(config.schedules?.order) ? config.schedules.order : [];
    const orderIndex = new Map(orderList.map((id, i) => [id, i]));
    const historyMap = config.schedules?.history || {};
    const sourcesMeta = [];
    const allItems = [];
    const issues = [];
    let status = "ok";

    const sysSource = process.platform === "darwin" ? { id: "launchd", label: "Launchd" } : { id: "systemd", label: "Systemd" };
    const builtinDefs = [
      { id: "cron", label: "Cron", builtin: true, run: () => collectCronSource(aliases) },
      {
        id: sysSource.id,
        label: sysSource.label,
        builtin: true,
        run: () => (process.platform === "darwin" ? collectLaunchdSource(aliases) : collectSystemdTimersSource(aliases)),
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

    // Enrich with pinned/order metadata, history capability, next-run computation, and timeline data
    const now = new Date();
    const nowMs = now.getTime();
    const timezone = config.checkup?.timezone || "Asia/Shanghai";
    const nowParts = getTzParts(nowMs, timezone);

    const enriched = allItems.map((t, origIdx) => {
      const brief = readTaskLatestBrief({ task: t, config, paths });
      const hasHistory = Boolean(
        historyMap[t.id] ||
          historyMap[t.name] ||
          historyMap[t.source] ||
          t.id?.includes("forksync") ||
          t.id?.includes("host-doctor-checkup") ||
          t.source === "paseo" ||
          (t.logKind === "file" && t.logPath)
      );

      const isPausedOrDone = t.status === "paused" || t.status === "completed";
      const eventDriven =
        !isPausedOrDone &&
        !t.schedule &&
        (/事件|webhook/i.test(String(t.cadenceHuman || "")) || /事件|webhook/i.test(String(t.nextRun || "")));

      // Compute upcoming timestamps
      let upcomingRuns = [];
      if (!isPausedOrDone && !eventDriven) {
        const computed = computeCronNextRuns(t.schedule, { now, timezone, count: 6, horizonDays: 8 });
        if (computed.length > 0) {
          upcomingRuns = computed;
        }
        const existingNextMs = parseTimestampToMs(t.nextRunAt, timezone);
        if (existingNextMs && existingNextMs > nowMs - 30000) {
          const existingIso = new Date(existingNextMs).toISOString();
          if (!upcomingRuns.some((u) => Math.abs(Date.parse(u) - existingNextMs) < 90000)) {
            upcomingRuns.unshift(existingIso);
            upcomingRuns.sort((a, b) => Date.parse(a) - Date.parse(b));
          }
        }
      }

      const firstNextIso = upcomingRuns[0] || "";
      const firstNextMs = firstNextIso ? Date.parse(firstNextIso) : null;
      let nextRunDisplay = t.nextRun;
      let nextIn = "";
      if (firstNextMs && Number.isFinite(firstNextMs)) {
        const dayLbl = formatDayRelativeLabel(firstNextMs, nowMs, timezone);
        const tp = getTzParts(firstNextMs, timezone);
        nextRunDisplay = tp ? `${dayLbl} ${tp.clock}` : t.nextRun;
        nextIn = formatRelativeEta(firstNextMs, nowMs);
      }

      const lastMs = parseTimestampToMs(t.lastRunAt, timezone);
      let lastRunDisplay = t.lastRun;
      if (lastMs && Number.isFinite(lastMs)) {
        const dayLbl = formatDayRelativeLabel(lastMs, nowMs, timezone);
        const lp = getTzParts(lastMs, timezone);
        if (lp && (dayLbl === "今天" || dayLbl === "昨天")) {
          lastRunDisplay = `${dayLbl} ${lp.clock}`;
        }
      }

      return {
        ...t,
        lastRun: lastRunDisplay,
        lastRunAt: lastMs ? new Date(lastMs).toISOString() : t.lastRunAt || "",
        nextRun: nextRunDisplay,
        nextRunAt: firstNextIso || t.nextRunAt || "",
        nextIn,
        upcomingRuns: upcomingRuns.slice(0, 6),
        eventDriven,
        pinned: pinnedSet.has(t.id),
        sortOrder: orderIndex.has(t.id) ? orderIndex.get(t.id) : 10000 + origIdx,
        hasHistory,
        lastSummary: brief || t.lastSummary || "",
      };
    });

    enriched.sort((a, b) => {
      const sev = (x) => (x.status === "error" ? 0 : x.status === "warn" ? 1 : 2);
      const sd = sev(a) - sev(b);
      if (sd !== 0) return sd;
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return a.sortOrder - b.sortOrder;
    });

    // Build chronological Execution Timeline (pastToday -> now -> upcomingToday -> upcomingLater + eventDriven)
    const timelineTasks = enriched.filter((t) => t.status !== "paused" && t.status !== "completed" && !t.systemNoise);
    const pastToday = [];
    const upcomingToday = [];
    const upcomingLater = [];
    const eventDrivenList = [];

    for (const t of timelineTasks) {
      if (t.eventDriven) {
        eventDrivenList.push({
          id: `ev-${t.id}`,
          taskId: t.id,
          lastRun: t.lastRun,
          brief: t.lastSummary || t.summary || "",
        });
        continue;
      }

      const lastMs = parseTimestampToMs(t.lastRunAt, timezone);
      if (lastMs && lastMs <= nowMs + 60000) {
        const lp = getTzParts(lastMs, timezone);
        if (lp && nowParts && lp.dateKey === nowParts.dateKey) {
          pastToday.push({
            id: `past-${t.id}`,
            taskId: t.id,
            atIso: new Date(lastMs).toISOString(),
            atMs: lastMs,
            clock: lp.clock,
            dayLabel: "今天",
            status: t.status,
            brief: t.lastSummary || t.summary || "",
          });
        }
      }

      let addedLaterForTask = false;
      for (let i = 0; i < (t.upcomingRuns || []).length; i += 1) {
        const iso = t.upcomingRuns[i];
        const ms = Date.parse(iso);
        if (!Number.isFinite(ms) || ms <= nowMs) continue;
        const up = getTzParts(ms, timezone);
        if (!up || !nowParts) continue;
        const dayLabel = formatDayRelativeLabel(ms, nowMs, timezone);
        const eta = formatRelativeEta(ms, nowMs);
        if (up.dateKey === nowParts.dateKey) {
          upcomingToday.push({
            id: `up-today-${t.id}-${i}`,
            taskId: t.id,
            atIso: iso,
            atMs: ms,
            clock: up.clock,
            dayLabel: "今天",
            eta,
            brief: `${t.cadenceHuman || t.schedule} · ${t.status === "error" ? "上次异常" : "按计划执行"}`,
          });
        } else if (!addedLaterForTask) {
          addedLaterForTask = true;
          upcomingLater.push({
            id: `up-later-${t.id}`,
            taskId: t.id,
            atIso: iso,
            atMs: ms,
            clock: up.clock,
            dayLabel,
            eta,
            brief: `${t.cadenceHuman || t.schedule}${t.status === "error" ? " · 上次异常" : ""}`,
          });
        }
      }
    }

    pastToday.sort((a, b) => a.atMs - b.atMs);
    upcomingToday.sort((a, b) => a.atMs - b.atMs);
    upcomingLater.sort((a, b) => a.atMs - b.atMs);

    if (upcomingToday.length > 0) {
      upcomingToday[0].isNext = true;
    } else if (upcomingLater.length > 0) {
      upcomingLater[0].isNext = true;
    }

    const timeline = {
      nowIso: now.toISOString(),
      nowClock: nowParts?.clock || "",
      todayLabel: nowParts ? `${nowParts.md} ${nowParts.weekdayZh}` : "",
      timezone,
      pastToday: pastToday.map(({ atMs, ...rest }) => rest),
      upcomingToday: upcomingToday.map(({ atMs, ...rest }) => rest),
      upcomingLater: upcomingLater.map(({ atMs, ...rest }) => rest),
      eventDriven: eventDrivenList,
    };

    const pausedCount = enriched.filter((t) => t.status === "paused").length;
    const completedCount = enriched.filter((t) => t.status === "completed").length;
    const summaryParts = [`共 ${enriched.length} 个任务 (${sourcesMeta.filter((s) => s.enabled).length} 个数据源)`];
    if (erroredTasks.length) summaryParts.push(`${erroredTasks.length} 个失败`);
    if (pausedCount) summaryParts.push(`${pausedCount} 个已暂停`);
    if (completedCount) summaryParts.push(`${completedCount} 个已完成`);

    return {
      pluginId: this.id,
      name: this.name,
      kind: "script",
      status,
      summary: summaryParts.join(" · "),
      issues,
      data: {
        sources: sourcesMeta,
        items: enriched,
        timeline,
      },
      checkedAt: new Date().toISOString(),
      durationMs: Date.now() - started,
    };
  },
};
