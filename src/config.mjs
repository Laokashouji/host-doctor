import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { ensureDir, expandHome, getPaths, writeFileAtomic } from "./paths.mjs";
import { parseYaml, stringifyYaml } from "./yaml.mjs";

export const DEFAULT_CONFIG = {
  hostName: "",
  server: {
    bind: "127.0.0.1",
    port: 4700,
    publicHost: "",
    tlsCert: "",
    tlsKey: "",
  },
  auth: {
    requireOnLoopback: false,
  },
  plugins: {
    disabled: [],
  },
  services: {
    protected: ["host-doctor.service"],
    ignoredExposedPorts: [],
    notes: {},
  },
  schedules: {
    disabledSources: [],
    paseo: { enabled: "auto", webBaseUrl: "" },
    aliases: {},
    pinned: [],
    order: [],
    history: {},
    sources: [],
  },
  gitWatch: {
    repos: [],
  },
  forksync: {
    enabled: "auto",
    uiUrl: "http://127.0.0.1:4789",
    mountPath: "/apps/forksync/",
  },
  aiRunner: {
    command: [],
    timeoutSec: 600,
    env: {},
  },
  aiFixer: {
    mode: "",
    command: [],
    timeoutSec: 300,
    env: {},
    label: "",
    paseo: {
      provider: "",
      model: "",
      thinking: "",
      permission: "safe-fix",
      mode: "",
      workspaceId: "",
      cwd: "",
      openMode: "desktop",
      webOrigin: "",
      serverId: "",
    },
    cli: {
      tool: "codex",
      permission: "safe-fix",
      model: "",
      cwd: "",
      timeoutSec: 300,
    },
    custom: {
      command: "",
      timeoutSec: 300,
    },
    copy: {
      withContext: true,
    },
  },
  inbox: {
    forwardPolicy: "warn-and-error",
    forwarders: [],
    syncCommands: [],
    maxItems: 200,
  },
  notifiers: [],
  checkup: {
    schedule: "10 9 * * *",
    timezone: "Asia/Shanghai",
  },
};

function deepMerge(base, patch) {
  if (!patch || typeof patch !== "object" || Array.isArray(patch)) return base;
  const out = { ...base };
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined) continue;
    if (v && typeof v === "object" && !Array.isArray(v) && base[k] && typeof base[k] === "object" && !Array.isArray(base[k])) {
      out[k] = deepMerge(base[k], v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

function readYamlSafe(filePath, fallback) {
  if (!fs.existsSync(filePath)) return fallback;
  const raw = fs.readFileSync(filePath, "utf8").trim();
  if (!raw) return fallback;
  const parsed = parseYaml(raw);
  return parsed ?? fallback;
}

export function loadConfig(paths = getPaths()) {
  const raw = readYamlSafe(paths.configFile, {});
  const merged = deepMerge(DEFAULT_CONFIG, raw);
  if (!merged.hostName) merged.hostName = os.hostname();
  if (!Array.isArray(merged.plugins.disabled)) merged.plugins.disabled = [];
  if (!Array.isArray(merged.services.protected)) merged.services.protected = [];
  if (!merged.services.protected.includes("host-doctor.service")) {
    merged.services.protected.push("host-doctor.service");
  }
  if (!Array.isArray(merged.services.ignoredExposedPorts)) merged.services.ignoredExposedPorts = [];
  if (!merged.services.notes || typeof merged.services.notes !== "object") merged.services.notes = {};
  if (!Array.isArray(merged.schedules.disabledSources)) merged.schedules.disabledSources = [];
  if (!Array.isArray(merged.schedules.pinned)) merged.schedules.pinned = [];
  if (!Array.isArray(merged.schedules.order)) merged.schedules.order = [];
  if (!merged.schedules.history || typeof merged.schedules.history !== "object") merged.schedules.history = {};
  if (!Array.isArray(merged.schedules.sources)) merged.schedules.sources = [];
  if (!Array.isArray(merged.inbox.forwarders)) merged.inbox.forwarders = [];
  if (!Array.isArray(merged.inbox.syncCommands)) merged.inbox.syncCommands = [];
  if (!Array.isArray(merged.gitWatch.repos)) merged.gitWatch.repos = [];
  if (!Array.isArray(merged.notifiers)) merged.notifiers = [];
  return merged;
}

export function saveConfig(config, paths = getPaths()) {
  const text = `${stringifyYaml(config)}\n`;
  writeFileAtomic(paths.configFile, text);
}

export function loadRoutes(paths = getPaths()) {
  const raw = readYamlSafe(paths.routesFile, { routes: [] });
  const list = Array.isArray(raw) ? raw : Array.isArray(raw?.routes) ? raw.routes : [];
  return list
    .filter((r) => r && typeof r === "object" && r.id)
    .map((r) => ({
      id: String(r.id),
      name: String(r.name || r.id),
      mode: r.mode === "port" || r.mode === "direct" ? r.mode : "path",
      upstream: String(r.upstream || ""),
      url: String(r.url || ""),
      pathPrefix: r.pathPrefix ? String(r.pathPrefix) : `/apps/${r.id}/`,
      publicPort: r.publicPort ? Number(r.publicPort) : null,
      enabled: r.enabled !== false,
      embed: Boolean(r.embed),
      expiresAt: r.expiresAt ? String(r.expiresAt) : null,
      note: String(r.note || ""),
      builtin: Boolean(r.builtin),
    }));
}

export function saveRoutes(routes, paths = getPaths()) {
  const clean = routes.map((r) => {
    const out = {
      id: r.id,
      name: r.name,
      mode: r.mode,
      enabled: r.enabled !== false,
    };
    if (r.upstream) out.upstream = r.upstream;
    if (r.url) out.url = r.url;
    if (r.mode === "path" && r.pathPrefix) out.pathPrefix = r.pathPrefix;
    if (r.mode === "port" && r.publicPort) out.publicPort = Number(r.publicPort);
    if (r.embed) out.embed = true;
    if (r.expiresAt) out.expiresAt = r.expiresAt;
    if (r.note) out.note = r.note;
    return out;
  });
  writeFileAtomic(paths.routesFile, `${stringifyYaml({ routes: clean })}\n`);
}

export function loadCustomPlugins(paths = getPaths()) {
  if (!fs.existsSync(paths.pluginsDir)) return [];
  const files = fs
    .readdirSync(paths.pluginsDir)
    .filter((f) => /\.(ya?ml|json)$/i.test(f) && !f.startsWith("."))
    .sort();

  const plugins = [];
  for (const file of files) {
    const full = path.join(paths.pluginsDir, file);
    try {
      const parsed = readYamlSafe(full, null);
      if (!parsed || typeof parsed !== "object") continue;
      const id = String(parsed.id || path.basename(file).replace(/\.(ya?ml|json)$/i, ""));
      plugins.push({
        ...parsed,
        id,
        name: String(parsed.name || id),
        description: String(parsed.description || ""),
        layer: parsed.check?.kind === "ai" ? "local-ai" : "local",
        sourceFile: full,
      });
    } catch (err) {
      plugins.push({
        id: path.basename(file).replace(/\.(ya?ml|json)$/i, ""),
        name: file,
        description: `配置解析失败: ${err.message}`,
        layer: "local",
        sourceFile: full,
        parseError: err.message,
      });
    }
  }
  return plugins;
}

export function appendAudit(entry, paths = getPaths()) {
  ensureDir(paths.stateDir);
  const record = {
    time: new Date().toISOString(),
    ...entry,
  };
  fs.appendFileSync(paths.auditLogFile, `${JSON.stringify(record)}\n`, "utf8");
}

export function readAuditLog(limit = 40, paths = getPaths()) {
  if (!fs.existsSync(paths.auditLogFile)) return [];
  const lines = fs
    .readFileSync(paths.auditLogFile, "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  return lines
    .slice(-limit)
    .reverse()
    .map((line) => {
      try {
        return JSON.parse(line);
      } catch {
        return { time: "", action: line };
      }
    });
}

export function listReports(paths = getPaths()) {
  if (!fs.existsSync(paths.reportsDir)) return [];
  const files = fs
    .readdirSync(paths.reportsDir)
    .filter((f) => /^\d{4}-\d{2}-\d{2}(?:-[^/]+)?\.json$/.test(f))
    .sort()
    .reverse();

  const out = [];
  for (const file of files.slice(0, 60)) {
    try {
      const data = JSON.parse(fs.readFileSync(path.join(paths.reportsDir, file), "utf8"));
      out.push({ id: file.replace(/\.json$/, ""), file, ...data });
    } catch {}
  }
  return out;
}

export function saveReport(report, paths = getPaths()) {
  ensureDir(paths.reportsDir);
  const dateStr = report.date || new Date().toISOString().slice(0, 10);
  const id = String(report.id || dateStr).replace(/[^A-Za-z0-9_.-]/g, "-");
  const filePath = path.join(paths.reportsDir, `${id}.json`);
  const payload = `${JSON.stringify({ ...report, id, date: dateStr }, null, 2)}\n`;
  writeFileAtomic(filePath, payload);
  writeFileAtomic(path.join(paths.reportsDir, "latest.json"), payload);
  return { id, filePath };
}

export function readTailLines(filePath, maxLines = 200) {
  const resolved = expandHome(filePath);
  if (!resolved || !fs.existsSync(resolved)) return null;
  const raw = fs.readFileSync(resolved, "utf8");
  const lines = raw.split(/\r?\n/);
  return lines.slice(-maxLines).join("\n");
}

export function loadFixSessions(limit = 30, paths = getPaths()) {
  if (!fs.existsSync(paths.fixSessionsFile)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(paths.fixSessionsFile, "utf8"));
    return (Array.isArray(parsed) ? parsed : []).slice(0, limit);
  } catch {
    return [];
  }
}

export function appendFixSession(session, paths = getPaths()) {
  const existing = loadFixSessions(50, paths).filter((s) => s && s.id !== session.id);
  const next = [session, ...existing].slice(0, 30);
  writeFileAtomic(paths.fixSessionsFile, `${JSON.stringify(next, null, 2)}\n`);
  return next;
}

export function updateFixSession(id, patch, paths = getPaths()) {
  const existing = loadFixSessions(50, paths);
  let updated = null;
  const next = existing.map((s) => {
    if (s && s.id === id) {
      updated = { ...s, ...patch, updatedAt: new Date().toISOString() };
      return updated;
    }
    return s;
  });
  if (updated) {
    writeFileAtomic(paths.fixSessionsFile, `${JSON.stringify(next.slice(0, 30), null, 2)}\n`);
  }
  return { session: updated, fixSessions: next.slice(0, 30) };
}

export function loadInbox(limit = 60, paths = getPaths()) {
  if (!fs.existsSync(paths.inboxFile)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(paths.inboxFile, "utf8"));
    return (Array.isArray(parsed) ? parsed : []).slice(0, limit);
  } catch {
    return [];
  }
}

export function saveInbox(items, paths = getPaths()) {
  writeFileAtomic(paths.inboxFile, `${JSON.stringify(items, null, 2)}\n`);
}

export function upsertInboxItem(entry, { maxItems = 200 } = {}, paths = getPaths()) {
  const existing = loadInbox(maxItems + 50, paths);
  const dedupeKey = String(entry.dedupeKey || "").trim();
  if (dedupeKey) {
    const idx = existing.findIndex((x) => x && x.dedupeKey === dedupeKey);
    if (idx >= 0) {
      const prev = existing[idx];
      const merged = {
        ...prev,
        ...entry,
        id: prev.id,
        read: prev.read,
        forwarded: prev.forwarded || Boolean(entry.forwarded),
        createdAt: prev.createdAt || entry.createdAt,
      };
      existing[idx] = merged;
      saveInbox(existing.slice(0, maxItems), paths);
      return { item: merged, isNew: false };
    }
  }
  const item = {
    id: entry.id || `msg-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    source: String(entry.source || "system"),
    sourceLabel: String(entry.sourceLabel || entry.source || "系统"),
    taskId: String(entry.taskId || ""),
    level: ["info", "warn", "error"].includes(entry.level) ? entry.level : "info",
    title: String(entry.title || "通知"),
    body: String(entry.body || ""),
    url: String(entry.url || ""),
    dedupeKey,
    read: Boolean(entry.read),
    forwarded: Boolean(entry.forwarded),
    createdAt: entry.createdAt || new Date().toISOString(),
  };
  const next = [item, ...existing]
    .sort((a, b) => Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0))
    .slice(0, maxItems);
  saveInbox(next, paths);
  return { item, isNew: true };
}

export function markInboxRead({ id = "", all = false } = {}, paths = getPaths()) {
  const existing = loadInbox(300, paths);
  let changed = false;
  for (const item of existing) {
    if (!item) continue;
    if (all || item.id === id) {
      if (!item.read) {
        item.read = true;
        changed = true;
      }
    }
  }
  if (changed) saveInbox(existing, paths);
  return existing;
}

export function deleteInboxItem({ id = "", clearRead = false } = {}, paths = getPaths()) {
  const existing = loadInbox(300, paths);
  const next = clearRead ? existing.filter((x) => x && !x.read) : existing.filter((x) => x && x.id !== id);
  saveInbox(next, paths);
  return next;
}
