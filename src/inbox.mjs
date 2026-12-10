import { execFile, spawn } from "node:child_process";
import { promisify } from "node:util";
import { appendAudit, loadInbox, saveInbox, upsertInboxItem } from "./config.mjs";
import { getPaths } from "./paths.mjs";

const execFileAsync = promisify(execFile);

export function shouldForwardInbox({ level, policy = "warn-and-error", forceForward = false, skipForward = false }) {
  if (skipForward) return false;
  if (forceForward) return true;
  const p = String(policy || "warn-and-error").toLowerCase();
  if (p === "none") return false;
  if (p === "all") return true;
  if (p === "error-only") return level === "error";
  return level === "warn" || level === "error";
}

export async function dispatchInboxForwarders({ forwarders, item }) {
  const results = [];
  for (const f of forwarders || []) {
    if (!f || f.enabled === false) continue;
    if (f.type === "command" && Array.isArray(f.command) && f.command.length > 0) {
      try {
        const out = await new Promise((resolve, reject) => {
          const child = spawn(f.command[0], f.command.slice(1), {
            env: { ...process.env, NODE_NO_WARNINGS: "1", ...(f.env || {}) },
            stdio: ["pipe", "pipe", "pipe"],
          });
          let stdout = "";
          let stderr = "";
          const timer = setTimeout(() => {
            try {
              child.kill("SIGTERM");
            } catch {}
            reject(new Error("forwarder timed out"));
          }, (Number(f.timeoutSec) || 45) * 1000);
          child.stdout.on("data", (d) => (stdout += d.toString("utf8")));
          child.stderr.on("data", (d) => (stderr += d.toString("utf8")));
          child.on("error", (err) => {
            clearTimeout(timer);
            reject(err);
          });
          child.on("close", (code) => {
            clearTimeout(timer);
            if (code !== 0) reject(new Error((stderr || stdout).trim() || `exit ${code}`));
            else resolve(stdout.trim());
          });
          child.stdin.write(JSON.stringify(item));
          child.stdin.end();
        });
        results.push({ name: f.name || f.command[0], ok: true, output: out.slice(0, 300) });
      } catch (err) {
        results.push({ name: f.name || f.command[0], ok: false, error: err.message });
      }
    } else if (f.type === "webhook" && f.url) {
      try {
        const resp = await fetch(f.url, {
          method: "POST",
          headers: { "Content-Type": "application/json", ...(f.headers || {}) },
          body: JSON.stringify(item),
        });
        results.push({ name: f.name || f.url, ok: resp.ok, status: resp.status });
      } catch (err) {
        results.push({ name: f.name || f.url, ok: false, error: err.message });
      }
    }
  }
  return results;
}

export async function recordInboxNotification({
  config,
  paths = getPaths(),
  source = "system",
  sourceLabel = "",
  taskId = "",
  level = "info",
  title = "",
  body = "",
  url = "",
  dedupeKey = "",
  createdAt = "",
  read = false,
  forceForward = false,
  skipForward = false,
}) {
  const normLevel = ["info", "warn", "error"].includes(level) ? level : "info";
  const inboxCfg = config?.inbox || {};
  const maxItems = Number(inboxCfg.maxItems) || 200;

  const { item, isNew } = upsertInboxItem(
    {
      source,
      sourceLabel: sourceLabel || source,
      taskId,
      level: normLevel,
      title: String(title || "系统通知").trim(),
      body: String(body || "").trim(),
      url: String(url || "").trim(),
      dedupeKey: String(dedupeKey || "").trim(),
      createdAt: createdAt || new Date().toISOString(),
      read,
    },
    { maxItems },
    paths
  );

  let forwarded = false;
  let forwardResults = [];
  const shouldFwd =
    isNew &&
    shouldForwardInbox({
      level: normLevel,
      policy: inboxCfg.forwardPolicy || "warn-and-error",
      forceForward,
      skipForward,
    });

  if (shouldFwd && Array.isArray(inboxCfg.forwarders) && inboxCfg.forwarders.length > 0) {
    forwardResults = await dispatchInboxForwarders({ forwarders: inboxCfg.forwarders, item });
    forwarded = forwardResults.some((r) => r.ok);
    if (forwarded) {
      const all = loadInbox(maxItems, paths);
      const found = all.find((x) => x.id === item.id);
      if (found) {
        found.forwarded = true;
        saveInbox(all, paths);
      }
      item.forwarded = true;
    }
  }

  if (isNew) {
    appendAudit(
      {
        actor: "inbox",
        action: forwarded ? "notify-forwarded" : "notify-archived",
        target: `${item.source}:${item.title.slice(0, 60)}`,
        level: item.level,
      },
      paths
    );
  }

  return { item, isNew, forwarded, forwardResults };
}

export async function syncInboxFeeds({ config, paths = getPaths() }) {
  const cmds = Array.isArray(config?.inbox?.syncCommands) ? config.inbox.syncCommands : [];
  let added = 0;
  const errors = [];

  for (const sc of cmds) {
    if (!sc || sc.enabled === false) continue;
    const cmd = Array.isArray(sc.command) ? sc.command : [];
    if (cmd.length === 0) continue;
    try {
      const { stdout } = await execFileAsync(cmd[0], cmd.slice(1), {
        timeout: (Number(sc.timeoutSec) || 25) * 1000,
        maxBuffer: 4 * 1024 * 1024,
        env: { ...process.env, NODE_NO_WARNINGS: "1", ...(sc.env || {}) },
      });
      const raw = stdout.trim();
      const start = raw.search(/[\[{]/);
      const parsed = JSON.parse(start >= 0 ? raw.slice(start) : raw);
      const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.items) ? parsed.items : [];
      for (const entry of list) {
        if (!entry || !entry.title) continue;
        const res = await recordInboxNotification({
          config,
          paths,
          source: entry.source || sc.id || "sync",
          sourceLabel: entry.sourceLabel || sc.label || sc.id || "外部任务",
          taskId: entry.taskId || "",
          level: entry.level || "info",
          title: entry.title,
          body: entry.body || "",
          url: entry.url || "",
          dedupeKey: entry.dedupeKey || "",
          createdAt: entry.createdAt || "",
          read: Boolean(entry.read),
          // Passive backfill never spams external forwarders unless explicitly requested
          skipForward: entry.allowForward !== true,
        });
        if (res.isNew) added += 1;
      }
    } catch (err) {
      errors.push({ id: sc.id || cmd[0], error: String(err.stderr || err.message || err).trim().slice(0, 200) });
    }
  }

  return { added, errors };
}
