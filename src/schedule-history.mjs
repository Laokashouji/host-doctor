import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { listReports, loadInbox, readTailLines } from "./config.mjs";
import { expandHome, getPaths } from "./paths.mjs";

const execFileAsync = promisify(execFile);

function formatShortTime(raw) {
  if (!raw || raw === "n/a") return "—";
  const s = String(raw).trim();
  const wallMatch = s.match(/(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2})/);
  if (wallMatch && !/\dT\d/.test(s)) {
    return `${wallMatch[2]}-${wallMatch[3]} ${wallMatch[4]}:${wallMatch[5]}`;
  }
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function getForkSyncStateDir() {
  return path.join(process.env.XDG_STATE_HOME || path.join(os.homedir(), ".local", "state"), "forksync");
}

function parseForkSyncLine(repoName, line, releaseUrlByTag) {
  const m = line.match(/^(\d{4}-\d{2}-\d{2}T\S+)\s+\[([^\]]+)\]\s+(.*)$/);
  if (!m) return null;
  const isoTime = m[1];
  const event = m[2];
  const rest = m[3];

  // Skip raw CLI table dump from [escalated]; [conflict]/[verify-failed]/[published] carry clean context.
  if (event === "escalated" || event === "needs-ai-publish") return null;

  const verMatch = rest.match(/([0-9]+\.[0-9]+\.[0-9A-Za-z.-]+)->([0-9]+\.[0-9]+\.[0-9A-Za-z.-]+)/);
  const verStr = verMatch ? `${verMatch[1]} → ${verMatch[2]}` : "";
  const tagMatch = rest.match(/\btag=([^\s]+)/);
  const tag = tagMatch && tagMatch[1] !== "-" ? tagMatch[1] : "";
  const noteMatch = rest.match(/\bnote=(.+)$/);
  const note = noteMatch ? noteMatch[1].trim() : "";

  if (event === "published") {
    const modeMatch = rest.match(/\bmode=(\S+)/);
    const modeZh = modeMatch?.[1] === "clean" ? "无冲突自动同步" : "AI 解冲突同步";
    return {
      time: formatShortTime(isoTime),
      isoTime,
      status: "ok",
      title: `${repoName}${verStr ? ` · ${verStr}` : ""}${tag ? ` (${tag})` : ""}`,
      detail: note || modeZh,
      url: (tag && releaseUrlByTag.get(`${repoName}:${tag}`)) || "",
    };
  }
  if (event === "no-change") {
    const baseMatch = rest.match(/\bbase=([^\s]+)/);
    return {
      time: formatShortTime(isoTime),
      isoTime,
      status: "ok",
      title: `${repoName}${baseMatch ? ` (${baseMatch[1]})` : ""} · 无上游更新`,
      detail: "与上游保持一致，跳过同步。",
      url: "",
    };
  }
  if (event === "conflict" || event === "verify-failed" || event === "failed") {
    const filesMatch = rest.match(/\bfiles=\(([^)]+)\)/);
    const fileCount = filesMatch ? filesMatch[1].trim().split(/\s+/).filter(Boolean).length : 0;
    const stepMatch = rest.match(/\bstep=(\S+)/);
    const eventLabel = event === "conflict" ? "遇到合并冲突，已转交 AI" : event === "verify-failed" ? `验证失败 (${stepMatch?.[1] || "check"})` : "同步失败";
    return {
      time: formatShortTime(isoTime),
      isoTime,
      status: event === "failed" ? "error" : "warn",
      title: `${repoName}${verStr ? ` · ${verStr}` : ""} · ${eventLabel}`,
      detail: fileCount ? `涉及 ${fileCount} 个冲突文件` : rest.slice(0, 180),
      url: "",
    };
  }
  return null;
}

export function readForkSyncHistory(limit = 25, stateDir = getForkSyncStateDir()) {
  const reposDir = path.join(stateDir, "repos");
  if (!fs.existsSync(reposDir)) return [];

  const releaseUrlByTag = new Map();
  const events = [];

  for (const repoName of fs.readdirSync(reposDir)) {
    const repoPath = path.join(reposDir, repoName);
    try {
      if (!fs.statSync(repoPath).isDirectory()) continue;
    } catch {
      continue;
    }
    const statusPath = path.join(repoPath, "last-status.json");
    if (fs.existsSync(statusPath)) {
      try {
        const st = JSON.parse(fs.readFileSync(statusPath, "utf8"));
        if (st.tag && (st.releaseUrl || st.prUrl)) {
          releaseUrlByTag.set(`${repoName}:${st.tag}`, st.releaseUrl || st.prUrl);
        }
      } catch {}
    }

    const logPath = path.join(repoPath, "sync.log");
    if (!fs.existsSync(logPath)) continue;
    const lines = fs.readFileSync(logPath, "utf8").split(/\r?\n/).filter(Boolean);
    for (const line of lines.slice(-120)) {
      const parsed = parseForkSyncLine(repoName, line, releaseUrlByTag);
      if (parsed) events.push(parsed);
    }
  }

  events.sort((a, b) => Date.parse(b.isoTime || 0) - Date.parse(a.isoTime || 0));
  return events.slice(0, limit);
}

export function readForkSyncLatestSummary(stateDir = getForkSyncStateDir()) {
  const reposDir = path.join(stateDir, "repos");
  if (!fs.existsSync(reposDir)) return "";
  const parts = [];
  for (const repoName of fs.readdirSync(reposDir).sort()) {
    const statusPath = path.join(reposDir, repoName, "last-status.json");
    if (!fs.existsSync(statusPath)) continue;
    try {
      const st = JSON.parse(fs.readFileSync(statusPath, "utf8"));
      const ver = st.baseVersion && st.targetVersion ? `${st.baseVersion}→${st.targetVersion}` : st.targetVersion || "";
      const note = st.note ? String(st.note).slice(0, 48) : st.status || "";
      parts.push(`${repoName}${ver ? ` ${ver}` : ""}${note ? `（${note}${String(st.note || "").length > 48 ? "…" : ""}）` : ""}`);
    } catch {}
  }
  return parts.join("；");
}

function readJsonlHistory(filePath, limit = 25) {
  const resolved = expandHome(filePath);
  if (!resolved || !fs.existsSync(resolved)) return [];
  const lines = fs
    .readFileSync(resolved, "utf8")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const items = [];
  for (const line of lines.slice(-limit).reverse()) {
    try {
      const obj = JSON.parse(line);
      const rawStatus = String(obj.status || "").toLowerCase();
      const status =
        obj.needs_attention === true || rawStatus === "error" || rawStatus === "failed"
          ? "error"
          : rawStatus === "warn" || rawStatus === "warning"
            ? "warn"
            : "ok";
      const timeRaw = obj.time || obj.finishedAt || obj.startedAt || obj.timestamp || "";
      const title =
        obj.title ||
        obj.summary ||
        (obj.repo
          ? `${obj.repo} · ${obj.status || "ok"}${obj.disk_before?.used_percent != null ? `（磁盘 ${obj.disk_before.used_percent}%）` : ""}`
          : "执行记录");
      const detail =
        obj.detail ||
        (Array.isArray(obj.changes) && obj.changes.length ? obj.changes.join("\n") : "") ||
        (obj.deleted_files != null ? `清理 ${obj.deleted_files} 个文件，释放 ${obj.released_bytes || 0} B` : "");
      items.push({
        time: formatShortTime(timeRaw),
        isoTime: timeRaw,
        status,
        title: String(title),
        detail: String(detail || ""),
        url: String(obj.url || ""),
      });
    } catch {
      items.push({ time: "—", isoTime: "", status: "ok", title: line.slice(0, 120), detail: "", url: "" });
    }
  }
  return items;
}

function readBlockLogHistory(filePath, separator = "^===== ", limit = 20) {
  const resolved = expandHome(filePath);
  if (!resolved || !fs.existsSync(resolved)) return [];
  const text = fs.readFileSync(resolved, "utf8");
  const re = new RegExp(separator, "m");
  const lines = text.split(/\r?\n/);
  const blocks = [];
  let cur = null;

  for (const line of lines) {
    if (re.test(line)) {
      if (cur) blocks.push(cur);
      cur = { header: line.trim(), lines: [] };
    } else if (cur) {
      // Skip noisy Chromium SSL handshake stderr lines when present
      if (/ERROR:net\/socket\/ssl_client_socket_impl/.test(line)) continue;
      if (line.trim()) cur.lines.push(line);
    }
  }
  if (cur) blocks.push(cur);

  return blocks
    .slice(-limit)
    .reverse()
    .map((b) => {
      const tsMatch = b.header.match(/(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}(?::\d{2})?)/);
      const body = b.lines.join("\n").trim();
      const failed = /exit=[1-9]|失败|ERROR|Traceback/i.test(body) && !/exit=0（不影响/.test(body);
      const highlight =
        b.lines.find((l) => /✅|完成|失败|抓取|更新|同步|exit=/.test(l)) ||
        b.lines[0] ||
        b.header;
      return {
        time: tsMatch ? formatShortTime(tsMatch[1]) : "—",
        isoTime: tsMatch ? tsMatch[1] : "",
        status: failed ? "error" : "ok",
        title: highlight.trim().slice(0, 120),
        detail: body.slice(0, 1500),
        url: "",
      };
    });
}

function readSchedulerJsonObjects(filePath, limit = 20) {
  const resolved = expandHome(filePath);
  if (!resolved || !fs.existsSync(resolved)) return [];
  const text = fs.readFileSync(resolved, "utf8");
  // Extract consecutive JSON objects (either pretty-printed or single-line)
  const objs = [];
  let depth = 0;
  let start = -1;
  let inStr = false;
  let escaped = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inStr) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') {
      inStr = true;
    } else if (ch === "{") {
      if (depth === 0) start = i;
      depth += 1;
    } else if (ch === "}") {
      depth -= 1;
      if (depth === 0 && start >= 0) {
        try {
          objs.push(JSON.parse(text.slice(start, i + 1)));
        } catch {}
        start = -1;
      }
    }
  }
  return objs
    .slice(-limit)
    .reverse()
    .map((o) => {
      const time = [o.date, o.slot].filter(Boolean).join(" ") || formatShortTime(o.time || o.timestamp);
      const status = o.status === "error" || o.status === "failed" ? "error" : "ok";
      const executed = Array.isArray(o.results) ? o.results : [];
      const title =
        o.status === "noop"
          ? `无到期节点（${o.reason || "noop"}）`
          : executed.length
            ? executed.map((r) => `${r.slot?.version || ""} ${r.slot?.step || r.status || ""}`.trim()).join("；")
            : `${o.status || "已执行"}${o.reason ? ` · ${o.reason}` : ""}`;
      return {
        time: time || "—",
        isoTime: o.date || "",
        status,
        title,
        detail: executed.length ? JSON.stringify(executed, null, 2).slice(0, 1200) : "",
        url: "",
      };
    });
}

function findHistorySpec(task, config) {
  const map = config?.schedules?.history || {};
  return map[task.id] || map[task.name] || map[task.source] || null;
}

export function readTaskLatestBrief({ task, config, paths = getPaths() }) {
  try {
    if (task.id?.includes("forksync")) {
      return readForkSyncLatestSummary() || task.summary || "";
    }
    if (task.id?.includes("host-doctor-checkup")) {
      const latest = listReports(paths)[0];
      return latest?.headline || task.summary || "";
    }
    const spec = findHistorySpec(task, config);
    if (spec?.type === "jsonl" && spec.file) {
      const first = readJsonlHistory(spec.file, 1)[0];
      if (first?.title) return first.title;
    }
    if (spec?.type === "block-log" && spec.file) {
      const first = readBlockLogHistory(spec.file, spec.separator || "^===== ", 1)[0];
      if (first?.title) return first.title;
    }
    if (spec?.type === "json-stream" && spec.file) {
      const first = readSchedulerJsonObjects(spec.file, 1)[0];
      if (first?.title) return first.title;
    }
    // Fallback to latest archived Inbox entry for this task (covers Paseo/Mew/CLI tasks in O(1) without subprocess)
    if (task.id) {
      const inbox = loadInbox(100, paths);
      const hit = inbox.find((m) => m && m.taskId === task.id && m.title);
      if (hit) return hit.title;
    }
  } catch {}
  return "";
}

export async function readTaskHistory({ task, config, paths = getPaths(), limit = 20 }) {
  const spec = findHistorySpec(task, config);

  if (spec) {
    if (spec.type === "command" && Array.isArray(spec.command) && spec.command.length > 0) {
      const rawId = task.rawId || String(task.id || "").replace(new RegExp(`^${task.source}-`), "");
      const { stdout } = await execFileAsync(spec.command[0], spec.command.slice(1), {
        timeout: (Number(spec.timeoutSec) || 20) * 1000,
        maxBuffer: 4 * 1024 * 1024,
        env: {
          ...process.env,
          NODE_NO_WARNINGS: "1",
          ...(spec.env || {}),
          HOST_DOCTOR_TASK_ID: String(task.id || ""),
          HOST_DOCTOR_RAW_ID: String(rawId),
          HOST_DOCTOR_TASK_NAME: String(task.name || ""),
          HOST_DOCTOR_HISTORY_LIMIT: String(limit),
        },
      });
      const raw = stdout.trim();
      const start = raw.search(/[\[{]/);
      const parsed = JSON.parse(start >= 0 ? raw.slice(start) : raw);
      const arr = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.items) ? parsed.items : [];
      return arr.slice(0, limit).map((it) => ({
        time: it.time || formatShortTime(it.isoTime || it.startedAt || it.endedAt),
        isoTime: it.isoTime || it.startedAt || it.endedAt || "",
        status: ["ok", "warn", "error"].includes(it.status) ? it.status : "ok",
        title: String(it.title || "执行记录"),
        detail: String(it.detail || ""),
        url: String(it.url || ""),
      }));
    }
    if (spec.type === "jsonl" && spec.file) {
      return readJsonlHistory(spec.file, limit);
    }
    if (spec.type === "block-log" && spec.file) {
      return readBlockLogHistory(spec.file, spec.separator || "^===== ", limit);
    }
    if (spec.type === "json-stream" && spec.file) {
      return readSchedulerJsonObjects(spec.file, limit);
    }
    if (spec.type === "file" && spec.file) {
      const tail = readTailLines(spec.file, 120);
      return tail ? [{ time: "最近日志", isoTime: "", status: "ok", title: spec.file, detail: tail, url: "" }] : [];
    }
  }

  // Builtin zero-config history handlers
  if (task.id?.includes("forksync")) {
    return readForkSyncHistory(limit);
  }
  if (task.id?.includes("host-doctor-checkup")) {
    return listReports(paths)
      .slice(0, limit)
      .map((r) => ({
        time: `${r.date}${r.time ? ` ${r.time}` : ""}`,
        isoTime: r.generatedAt || r.date,
        status: r.status === "error" ? "error" : r.status === "warn" ? "warn" : "ok",
        title: r.headline || "综合体检",
        detail: [
          ...(r.issues || []).map((i) => `[${i.severity}] ${i.title}${i.detail ? `：${i.detail}` : ""}`),
          ...(r.aiFindings || []).map((f) => `[AI · ${f.status}] ${f.plugin || f.pluginId}：${f.text}`),
          ...(r.suggestions || []).map((s) => `建议：${s}`),
        ].join("\n"),
        url: "",
      }));
  }
  if (task.source === "paseo") {
    const rawId = task.rawId || String(task.id || "").replace(/^paseo-/, "");
    const { stdout } = await execFileAsync("paseo", ["schedule", "logs", rawId, "--json"], {
      timeout: 15000,
      maxBuffer: 4 * 1024 * 1024,
      env: { ...process.env, NODE_NO_WARNINGS: "1" },
    });
    const raw = stdout.trim();
    const start = raw.indexOf("[");
    const logs = start >= 0 ? JSON.parse(raw.slice(start)) : [];
    const webBase = String(config?.schedules?.paseo?.webBaseUrl || "").replace(/\/$/, "");
    return (Array.isArray(logs) ? logs : [])
      .slice()
      .reverse()
      .slice(0, limit)
      .map((entry) => {
        const st = String(entry.status || "").toLowerCase();
        const status = st === "failed" || st === "error" ? "error" : st === "succeeded" || st === "ok" ? "ok" : "warn";
        const cleanOut = String(entry.output || entry.error || "")
          .replace(/^[\s-]+/, "")
          .trim();
        const firstLine = cleanOut.split(/\r?\n/).find((l) => l.trim()) || (status === "ok" ? "执行完成" : "执行失败");
        return {
          time: formatShortTime(entry.startedAt || entry.finishedAt),
          isoTime: entry.startedAt || entry.finishedAt || "",
          status,
          title: firstLine.slice(0, 120),
          detail: cleanOut.slice(0, 2000),
          url: webBase && entry.agentId ? `${webBase}/agent/${encodeURIComponent(entry.agentId)}` : "",
        };
      });
  }
  if (task.logKind === "file" && task.logPath) {
    const jsonObjs = readSchedulerJsonObjects(task.logPath, limit);
    if (jsonObjs.length > 0) return jsonObjs;
    const tail = readTailLines(task.logPath, 120);
    return tail ? [{ time: "最近日志", isoTime: "", status: "ok", title: task.logPath, detail: tail, url: "" }] : [];
  }
  return [];
}
