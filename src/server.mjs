import { execFile } from "node:child_process";
import { EventEmitter } from "node:events";
import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import {
  describeAiFixer,
  executeAiFix,
  extractConciseSummary,
  fetchPaseoFixOutcome,
  normalizeAiFixerConfig,
  probeLocalAiEnvironment,
  probePaseoModels,
  splitShellArgs,
  testAiFixerChannel,
  watchPaseoFixSession,
} from "./ai-fixer.mjs";
import {
  buildClearCookieHeader,
  buildSetCookieHeader,
  createAuthGuard,
  loadOrCreateAuthKey,
  renderLoginHtml,
} from "./auth.mjs";
import {
  appendAudit,
  appendFixSession,
  deleteInboxItem,
  listReports,
  loadConfig,
  loadFixSessions,
  loadInbox,
  loadRoutes,
  markInboxRead,
  readAuditLog,
  readTailLines,
  saveConfig,
  saveRoutes,
  updateFixSession,
} from "./config.mjs";
import { cronToHuman } from "./cron-human.mjs";
import { dispatchInboxForwarders, recordInboxNotification, syncInboxFeeds } from "./inbox.mjs";
import { expandHome, getPaths } from "./paths.mjs";
import { isForkSyncInstalled } from "./plugins/forksync.mjs";
import { listAllPluginDescriptors } from "./plugins/index.mjs";
import { archiveService, controlService, listTrash, restoreService } from "./plugins/services.mjs";
import { createProxyManager, forwardHttpRequest, forwardUpgradeRequest } from "./proxy.mjs";
import { runCheckup, runScriptChecks } from "./runner.mjs";
import { readTaskHistory } from "./schedule-history.mjs";
import { renderConsoleHtml } from "./ui-html.mjs";

const execFileAsync = promisify(execFile);

function sendJson(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(data));
}

async function readBody(req, maxBytes = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error("Request body too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

async function parseJsonBody(req) {
  const raw = await readBody(req);
  if (!raw.trim()) return {};
  return JSON.parse(raw);
}

function buildPublicBaseUrl(config, bindHost, port, useTls) {
  const proto = useTls ? "https" : "http";
  const host =
    config.server?.publicHost ||
    (bindHost === "0.0.0.0" || bindHost === "::" ? detectLanIp() || "127.0.0.1" : bindHost);
  return { proto, host, origin: `${proto}://${host}:${port}` };
}

export function detectLanIp() {
  const ifaces = os.networkInterfaces();
  for (const list of Object.values(ifaces)) {
    for (const info of list || []) {
      if (info.family === "IPv4" && !info.internal) return info.address;
    }
  }
  return "";
}

async function buildEffectiveRoutes({ config, paths }) {
  const saved = loadRoutes(paths);
  const byId = new Map(saved.map((r) => [r.id, r]));

  // Auto-expose ForkSync under /apps/forksync/ when installed and enabled (unless already configured).
  const disabledSet = new Set(config.plugins?.disabled || []);
  const fsEnabled = !disabledSet.has("forksync") && config.forksync?.enabled !== false;
  if (fsEnabled && !byId.has("forksync") && (await isForkSyncInstalled())) {
    saved.unshift({
      id: "forksync",
      name: "ForkSync 控制台",
      mode: "path",
      upstream: config.forksync?.uiUrl || "http://127.0.0.1:4789",
      pathPrefix: config.forksync?.mountPath || "/apps/forksync/",
      enabled: true,
      embed: true,
      expiresAt: null,
      note: "自动发现的 ForkSync 内嵌控制台",
      builtin: true,
    });
  }

  // Also include UI routes declared by custom plugins.d/*.yaml
  const descriptors = listAllPluginDescriptors({ config, paths });
  for (const d of descriptors) {
    if (!d.enabled || d.builtin || !d.manifest?.ui) continue;
    if (byId.has(d.id)) continue;
    const ui = d.manifest.ui;
    saved.push({
      id: d.id,
      name: d.name,
      mode: ui.mode || "path",
      upstream: ui.upstream || "",
      url: ui.url || "",
      pathPrefix: ui.pathPrefix || `/apps/${d.id}/`,
      publicPort: ui.publicPort ? Number(ui.publicPort) : null,
      enabled: true,
      embed: ui.embed !== false && (ui.mode || "path") === "path",
      expiresAt: null,
      note: d.description || "插件挂载页面",
      builtin: false,
    });
  }

  return saved;
}

export async function createDoctorServer(options = {}) {
  const paths = getPaths(options);
  let config = loadConfig(paths);
  const bindHost = options.bind || config.server.bind || "127.0.0.1";
  const port = Number(options.port ?? config.server.port ?? 4700);
  const tlsCert = options.tlsCert || config.server.tlsCert || "";
  const tlsKey = options.tlsKey || config.server.tlsKey || "";
  const useTls = Boolean(tlsCert && tlsKey);

  const authInfo = loadOrCreateAuthKey(paths, options.authKey || process.env.HOST_DOCTOR_KEY);
  const authGuard = createAuthGuard({
    bindHost,
    requireOnLoopback: Boolean(options.requireOnLoopback ?? config.auth?.requireOnLoopback),
    key: authInfo.key,
  });

  const jobs = new Map(); // id -> { id, label, status, startedAt, finishedAt, output, error }
  const events = new EventEmitter();
  events.setMaxListeners(50);
  const sseClients = new Set();
  const fixWatchers = new Map(); // sessionId -> { stop() }
  let closed = false;
  let lastSnapshot = null;

  function broadcastEvent(type, payload) {
    const frame = `event: ${type}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const res of sseClients) {
      try {
        res.write(frame);
      } catch {
        sseClients.delete(res);
      }
    }
    events.emit(type, payload);
  }

  async function finalizeFixSession(sessionId, patch) {
    if (closed) return null;
    fixWatchers.delete(sessionId);
    const summary = patch.summary || extractConciseSummary(patch.output || patch.message || "");
    const upd = updateFixSession(
      sessionId,
      {
        ...patch,
        ...(summary ? { summary } : {}),
        finishedAt: new Date().toISOString(),
      },
      paths
    );
    let snapshotRefreshed = false;
    try {
      const curConfig = loadConfig(paths);
      const curRoutes = await refreshRoutes();
      lastSnapshot = await runScriptChecks({ config: curConfig, routes: curRoutes, paths });
      snapshotRefreshed = true;
    } catch {}
    broadcastEvent("fix", {
      session: upd.session,
      fixSessions: upd.fixSessions,
      snapshotRefreshed,
    });
    return upd.session;
  }

  function attachPaseoWatcher(sessionId) {
    if (closed || !sessionId || fixWatchers.has(sessionId) || options.watchFixSessions === false) return;
    const handle = watchPaseoFixSession({
      sessionId,
      timeoutSec: 1800,
      onComplete: async (outcome) => {
        await finalizeFixSession(sessionId, {
          status: outcome.status || "done",
          summary: outcome.summary || "",
          message: outcome.message || outcome.summary || "排查已完成",
          output: outcome.output || "",
        });
      },
    });
    fixWatchers.set(sessionId, handle);
  }

  async function reconcileRunningPaseoSessions() {
    if (closed || options.watchFixSessions === false) return;
    const sessions = loadFixSessions(20, paths);
    const pending = sessions.filter(
      (s) => s && s.id && s.status === "running" && (s.mode === "paseo" || String(s.url || "").startsWith("paseo://"))
    );
    for (const s of pending) {
      if (closed) return;
      try {
        const outcome = await fetchPaseoFixOutcome(s.id);
        if (!outcome) continue;
        if (outcome.status === "running") {
          attachPaseoWatcher(s.id);
        } else {
          await finalizeFixSession(s.id, {
            status: outcome.status,
            summary: outcome.summary || "",
            message: outcome.message || outcome.summary || "排查已完成",
            output: outcome.output || "",
          });
        }
      } catch {}
    }
  }

  let routes = await buildEffectiveRoutes({ config, paths });
  const proxyManager = createProxyManager({
    bindHost,
    authGuard,
    onExpired: (expiredIds) => {
      const persisted = loadRoutes(paths);
      let changed = false;
      for (const r of persisted) {
        if (expiredIds.includes(r.id) && r.enabled) {
          r.enabled = false;
          changed = true;
          appendAudit({ actor: "ttl", action: "expire-proxy", target: r.id, publicPort: r.publicPort }, paths);
        }
      }
      if (changed) saveRoutes(persisted, paths);
      buildEffectiveRoutes({ config: loadConfig(paths), paths }).then((next) => {
        routes = next;
        proxyManager.sync(routes);
      });
    },
  });
  proxyManager.sync(routes);

  async function refreshRoutes() {
    config = loadConfig(paths);
    routes = await buildEffectiveRoutes({ config, paths });
    proxyManager.sync(routes);
    return routes;
  }

  function enrichRoutes(routeList) {
    const pub = buildPublicBaseUrl(config, bindHost, port, useTls);
    return routeList.map((r) => {
      let publicUrl = r.url || "";
      if (r.mode === "path") {
        const prefix = r.pathPrefix?.startsWith("/") ? r.pathPrefix : `/apps/${r.id}/`;
        publicUrl = `${pub.origin}${prefix.endsWith("/") ? prefix : `${prefix}/`}`;
      } else if (r.mode === "port" && r.publicPort) {
        publicUrl = `${pub.proto}://${pub.host}:${r.publicPort}/`;
      }
      const rt = r.mode === "port" ? proxyManager.getRuntimeStatus(r.id) : null;
      return { ...r, publicUrl, runtime: rt };
    });
  }

  function startAsyncJob(label, fn) {
    const id = `job-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;
    const job = { id, label, status: "running", startedAt: new Date().toISOString(), finishedAt: null, result: null, error: null };
    jobs.set(id, job);
    // Keep only latest 20 jobs in memory
    if (jobs.size > 20) {
      const oldest = jobs.keys().next().value;
      jobs.delete(oldest);
    }
    Promise.resolve()
      .then(fn)
      .then((res) => {
        job.status = "done";
        job.result = res;
        job.finishedAt = new Date().toISOString();
        broadcastEvent("job", { job });
      })
      .catch((err) => {
        job.status = "failed";
        job.error = err.message;
        job.finishedAt = new Date().toISOString();
        broadcastEvent("job", { job });
      });
    return job;
  }

  async function handleRequest(req, res) {
    const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    const pathname = url.pathname;
    const method = (req.method || "GET").toUpperCase();

    // 1. Login / logout endpoints
    if (pathname === "/_doctor/login" && method === "POST") {
      try {
        const raw = await readBody(req, 8192);
        const ct = String(req.headers["content-type"] || "");
        let candidate = "";
        if (ct.includes("application/json")) {
          candidate = String(JSON.parse(raw || "{}").key || "");
        } else {
          candidate = new URLSearchParams(raw).get("key") || "";
        }
        if (!authGuard.verifyKey(candidate)) {
          if (ct.includes("application/json")) return sendJson(res, 401, { ok: false, error: "invalid_key" });
          res.writeHead(401, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
          res.end(renderLoginHtml({ error: "密钥不正确，请重试。" }));
          return;
        }
        const cookie = buildSetCookieHeader(authGuard.sessionToken, { secure: useTls });
        if (ct.includes("application/json")) {
          res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Set-Cookie": cookie });
          res.end(JSON.stringify({ ok: true }));
        } else {
          res.writeHead(302, { "Set-Cookie": cookie, Location: "/" });
          res.end();
        }
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err.message });
      }
      return;
    }

    if (pathname === "/_doctor/logout" && method === "POST") {
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Set-Cookie": buildClearCookieHeader() });
      res.end(JSON.stringify({ ok: true }));
      return;
    }

    // 2. Query-string one-click login (?k=...)
    if (authGuard.handleQueryKeyLogin(req, res, url, { secure: useTls })) return;

    // 3. Enforce auth for everything else
    if (!authGuard.isAuthenticated(req)) {
      authGuard.sendUnauthorized(req, res);
      return;
    }

    // 4. Sub-path reverse proxy dispatch (/apps/<id>/...)
    const matchedPath = proxyManager.findPathRoute(pathname);
    if (matchedPath) {
      if (matchedPath.needsTrailingSlash) {
        res.writeHead(302, { Location: `${matchedPath.prefix}${url.search}` });
        res.end();
        return;
      }
      forwardHttpRequest(req, res, matchedPath.route.upstream, { stripPrefix: matchedPath.prefix });
      return;
    }

    // 5. Console HTML
    if (method === "GET" && (pathname === "/" || pathname === "/index.html")) {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
      res.end(renderConsoleHtml({ authEnabled: authGuard.enabled }));
      return;
    }

    // 6. REST API
    try {
      if (method === "GET" && pathname === "/api/events") {
        res.writeHead(200, {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
          Connection: "keep-alive",
          "X-Accel-Buffering": "no",
        });
        res.write("event: ready\ndata: {}\n\n");
        sseClients.add(res);
        const keepalive = setInterval(() => {
          try {
            res.write(": ping\n\n");
          } catch {}
        }, 25000);
        req.on("close", () => {
          clearInterval(keepalive);
          sseClients.delete(res);
        });
        return;
      }

      if (method === "GET" && pathname === "/api/overview") {
        config = loadConfig(paths);
        await refreshRoutes();
        const forceRefresh = url.searchParams.get("refresh") === "1" || !lastSnapshot;
        if (forceRefresh) {
          lastSnapshot = await runScriptChecks({ config, routes, paths });
        }
        const pub = buildPublicBaseUrl(config, bindHost, port, useTls);
        const inboxItems = loadInbox(60, paths);
        const aiFixerNorm = normalizeAiFixerConfig(config);
        const aiFixerMeta = describeAiFixer(aiFixerNorm);
        const aiRunnerCmd = Array.isArray(config.aiRunner?.command) ? config.aiRunner.command : [];
        return sendJson(res, 200, {
          ok: true,
          host: {
            name: config.hostName,
            bind: bindHost,
            port,
            publicHost: pub.host,
            origin: pub.origin,
            authEnabled: authGuard.enabled,
            aiConfigured: aiRunnerCmd.length > 0,
            aiRunnerSummary: aiRunnerCmd.length > 0 ? path.basename(aiRunnerCmd[0]) : "未配置",
            aiFixerConfigured: aiFixerMeta.configured,
            aiFixerMode: aiFixerNorm.mode,
            aiFixerShortTag: aiFixerMeta.shortTag,
            aiFixerLabel: aiFixerMeta.summary,
            inboxForwardPolicy: String(config.inbox?.forwardPolicy || "warn-and-error"),
            inboxForwarders: (config.inbox?.forwarders || [])
              .filter((f) => f && f.enabled !== false)
              .map((f) => ({ name: String(f.name || f.type || "forwarder"), type: String(f.type || "command") })),
            inboxHasSync: Array.isArray(config.inbox?.syncCommands) && config.inbox.syncCommands.length > 0,
            notifierCount: (config.notifiers || []).filter((n) => n.enabled !== false).length,
            checkupSchedule: cronToHuman(config.checkup?.schedule || "10 9 * * *"),
            checkupTimezone: String(config.checkup?.timezone || "Asia/Shanghai"),
            configFile: paths.configFile,
          },
          snapshot: lastSnapshot,
          routes: enrichRoutes(routes),
          reports: listReports(paths).slice(0, 15),
          fixSessions: loadFixSessions(20, paths),
          inbox: inboxItems,
          unreadInboxCount: inboxItems.filter((x) => !x.read).length,
          schedulesMeta: {
            pinned: config.schedules?.pinned || [],
            order: config.schedules?.order || [],
          },
          audit: readAuditLog(20, paths),
          jobs: Array.from(jobs.values()).reverse().slice(0, 10),
        });
      }

      if (method === "GET" && pathname === "/api/settings") {
        const cur = loadConfig(paths);
        const aiFixer = normalizeAiFixerConfig(cur);
        const aiRunnerCmd = Array.isArray(cur.aiRunner?.command) ? cur.aiRunner.command : [];
        return sendJson(res, 200, {
          ok: true,
          aiFixer,
          aiFixerMeta: describeAiFixer(aiFixer),
          inbox: {
            forwardPolicy: String(cur.inbox?.forwardPolicy || "warn-and-error"),
            forwarders: (cur.inbox?.forwarders || []).map((f) => ({
              name: String(f.name || f.type || "forwarder"),
              type: String(f.type || "command"),
              enabled: f.enabled !== false,
            })),
          },
          checkup: {
            schedule: String(cur.checkup?.schedule || "10 9 * * *"),
            scheduleHuman: cronToHuman(cur.checkup?.schedule || "10 9 * * *"),
            timezone: String(cur.checkup?.timezone || "Asia/Shanghai"),
            aiRunnerSummary: aiRunnerCmd.length > 0 ? path.basename(aiRunnerCmd[0]) : "未配置",
          },
          configFile: paths.configFile,
        });
      }

      if (method === "POST" && pathname === "/api/settings") {
        const body = await parseJsonBody(req);
        const cur = loadConfig(paths);
        if (body.aiFixer && typeof body.aiFixer === "object") {
          const prev = normalizeAiFixerConfig(cur);
          const nextFixer = normalizeAiFixerConfig({
            ...cur,
            aiFixer: {
              ...prev,
              ...body.aiFixer,
              paseo: { ...prev.paseo, ...(body.aiFixer.paseo || {}) },
              cli: { ...prev.cli, ...(body.aiFixer.cli || {}) },
              custom: { ...prev.custom, ...(body.aiFixer.custom || {}) },
              copy: { ...prev.copy, ...(body.aiFixer.copy || {}) },
            },
          });
          // Keep legacy command synced when mode === "custom"
          if (nextFixer.mode === "custom") {
            nextFixer.command = splitShellArgs(nextFixer.custom.command);
          }
          cur.aiFixer = nextFixer;
        }
        if (body.inbox && typeof body.inbox === "object" && body.inbox.forwardPolicy) {
          const pol = String(body.inbox.forwardPolicy);
          if (["warn-and-error", "error-only", "none", "all"].includes(pol)) {
            cur.inbox.forwardPolicy = pol;
          }
        }
        saveConfig(cur, paths);
        config = cur;
        const norm = normalizeAiFixerConfig(cur);
        const meta = describeAiFixer(norm);
        appendAudit(
          { actor: "web", action: "update-settings", aiFixerMode: norm.mode, forwardPolicy: cur.inbox.forwardPolicy },
          paths
        );
        return sendJson(res, 200, {
          ok: true,
          aiFixer: norm,
          aiFixerMeta: meta,
          forwardPolicy: cur.inbox.forwardPolicy,
        });
      }

      if (method === "GET" && pathname === "/api/settings/probe") {
        const cur = loadConfig(paths);
        const probe = await probeLocalAiEnvironment({ config: cur });
        return sendJson(res, 200, { ok: true, probe });
      }

      if (method === "GET" && pathname === "/api/settings/paseo-models") {
        const provider = String(url.searchParams.get("provider") || "").trim();
        const models = await probePaseoModels(provider);
        return sendJson(res, 200, { ok: true, provider, models });
      }

      if (method === "POST" && pathname === "/api/settings/test") {
        const body = await parseJsonBody(req);
        const cur = loadConfig(paths);
        const resTest = await testAiFixerChannel({ draft: body.aiFixer, config: cur });
        return sendJson(res, 200, resTest);
      }

      if (method === "POST" && pathname === "/api/inbox/test-forward") {
        const cur = loadConfig(paths);
        const forwarders = (cur.inbox?.forwarders || []).filter((f) => f && f.enabled !== false);
        if (forwarders.length === 0) {
          return sendJson(res, 400, { ok: false, error: "尚未配置可用的通知转发通道（inbox.forwarders）" });
        }
        const results = await dispatchInboxForwarders({
          forwarders,
          item: {
            id: `test-${Date.now()}`,
            source: "host-doctor",
            sourceLabel: "host-doctor 设置测试",
            level: "warn",
            title: `${cur.hostName} 通知转发连通性测试`,
            body: "这是一条来自 host-doctor 设置页的测试通知，说明当前外部通知转发通道工作正常。",
            createdAt: new Date().toISOString(),
          },
        });
        const anyOk = results.some((r) => r.ok);
        return sendJson(res, anyOk ? 200 : 500, { ok: anyOk, results });
      }

      if (method === "GET" && pathname === "/api/schedules/history") {
        const taskId = String(url.searchParams.get("id") || "").trim();
        const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit") || 20)));
        if (!taskId) return sendJson(res, 400, { ok: false, error: "missing task id" });
        const curConfig = loadConfig(paths);
        if (!lastSnapshot) {
          lastSnapshot = await runScriptChecks({ config: curConfig, routes, paths });
        }
        const schedItems = lastSnapshot.plugins.find((p) => p.pluginId === "schedules")?.data?.items || [];
        const task = schedItems.find((t) => t.id === taskId) || { id: taskId, name: taskId, source: taskId.split("-")[0] };
        const items = await readTaskHistory({ task, config: curConfig, paths, limit });
        return sendJson(res, 200, { ok: true, id: taskId, name: task.name, items });
      }

      if (method === "POST" && pathname === "/api/schedules/order") {
        const body = await parseJsonBody(req);
        const cur = loadConfig(paths);
        if (Array.isArray(body.pinned)) {
          cur.schedules.pinned = body.pinned.map((x) => String(x)).filter(Boolean);
        }
        if (Array.isArray(body.order)) {
          cur.schedules.order = body.order.map((x) => String(x)).filter(Boolean);
        }
        saveConfig(cur, paths);
        appendAudit({ actor: "web", action: "update-schedule-order", pinned: cur.schedules.pinned.length, order: cur.schedules.order.length }, paths);
        lastSnapshot = await runScriptChecks({ config: cur, routes, paths });
        return sendJson(res, 200, { ok: true, pinned: cur.schedules.pinned, order: cur.schedules.order });
      }

      if (method === "POST" && pathname === "/api/inbox") {
        const body = await parseJsonBody(req);
        const curConfig = loadConfig(paths);
        const resNotif = await recordInboxNotification({
          config: curConfig,
          paths,
          source: String(body.source || "external"),
          sourceLabel: String(body.sourceLabel || body.source || "外部通知"),
          taskId: String(body.taskId || ""),
          level: String(body.level || "info"),
          title: String(body.title || ""),
          body: String(body.body || ""),
          url: String(body.url || ""),
          dedupeKey: String(body.dedupeKey || ""),
          createdAt: String(body.createdAt || ""),
          forceForward: Boolean(body.forceForward),
          skipForward: Boolean(body.skipForward),
        });
        return sendJson(res, 200, { ok: true, ...resNotif });
      }

      if (method === "POST" && pathname === "/api/inbox/read") {
        const body = await parseJsonBody(req);
        const items = markInboxRead({ id: String(body.id || ""), all: Boolean(body.all) }, paths);
        return sendJson(res, 200, { ok: true, inbox: items.slice(0, 60), unreadInboxCount: items.filter((x) => !x.read).length });
      }

      if (method === "POST" && pathname === "/api/inbox/delete") {
        const body = await parseJsonBody(req);
        const items = deleteInboxItem({ id: String(body.id || ""), clearRead: Boolean(body.clearRead) }, paths);
        return sendJson(res, 200, { ok: true, inbox: items.slice(0, 60), unreadInboxCount: items.filter((x) => !x.read).length });
      }

      if (method === "POST" && pathname === "/api/inbox/sync") {
        const curConfig = loadConfig(paths);
        const syncRes = await syncInboxFeeds({ config: curConfig, paths });
        const items = loadInbox(60, paths);
        return sendJson(res, 200, {
          ok: true,
          ...syncRes,
          inbox: items,
          unreadInboxCount: items.filter((x) => !x.read).length,
        });
      }

      if (method === "POST" && pathname === "/api/ai/fix") {
        const body = await parseJsonBody(req);
        const curConfig = loadConfig(paths);
        const title = String(body.title || "host-doctor 问题排查").trim().slice(0, 120);
        const prompt = String(body.prompt || "").trim();
        const itemKey = String(body.itemKey || "").trim();
        const target = String(body.target || "").trim();
        if (!prompt) return sendJson(res, 400, { ok: false, error: "缺少排查说明" });

        const pub = buildPublicBaseUrl(curConfig, bindHost, port, useTls);
        const norm = normalizeAiFixerConfig(curConfig);
        const meta = describeAiFixer(norm);

        // Local CLI runs asynchronously so the UI never blocks; completion triggers re-check + SSE push.
        if (norm.mode === "cli") {
          const sessionId = `cli-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;
          const initialSession = {
            id: sessionId,
            itemKey,
            title,
            url: "",
            mode: "cli",
            channel: meta.summary,
            status: "running",
            summary: `正在通过 ${meta.summary} 后台排查…`,
            message: `正在通过 ${meta.summary} 后台排查…`,
            output: "",
            createdAt: new Date().toISOString(),
          };
          appendFixSession(initialSession, paths);
          appendAudit({ actor: "web", action: "ai-fix", mode: "cli", target: title, sessionId }, paths);

          executeAiFix({ config: curConfig, title, prompt, target, publicHost: pub.host, paths })
            .then((resExec) =>
              finalizeFixSession(sessionId, {
                status: "done",
                summary: resExec.summary || extractConciseSummary(resExec.output || resExec.message) || "排查完成",
                message: resExec.message || "排查完成",
                output: resExec.output || "",
              })
            )
            .catch((err) =>
              finalizeFixSession(sessionId, {
                status: "failed",
                summary: extractConciseSummary(err.message) || "排查执行失败",
                message: err.message || "排查执行失败",
                output: err.message || "",
              })
            );

          return sendJson(res, 200, { ok: true, session: initialSession, fixSessions: loadFixSessions(20, paths) });
        }

        const result = await executeAiFix({
          config: curConfig,
          title,
          prompt,
          target,
          publicHost: pub.host,
          paths,
        });
        const isPaseoSession = norm.mode === "paseo" || String(result.url || "").startsWith("paseo://");
        const session = {
          id: result.sessionId || `fix-${Date.now()}`,
          itemKey,
          title: result.title || title,
          url: result.url || "",
          mode: isPaseoSession ? "paseo" : result.mode || norm.mode,
          channel: result.channel || meta.summary,
          status: result.status || "started",
          summary:
            result.summary ||
            (isPaseoSession ? "排查进行中，完成后将自动汇总结果并刷新状态…" : extractConciseSummary(result.output || result.message)),
          message: result.message || "",
          output: result.output || "",
          createdAt: new Date().toISOString(),
        };
        if (norm.mode !== "copy") {
          appendFixSession(session, paths);
        }
        appendAudit(
          { actor: "web", action: "ai-fix", mode: norm.mode, target: title, sessionId: session.id, url: session.url || undefined },
          paths
        );

        let snapshotRefreshed = false;
        if (isPaseoSession && session.status === "running") {
          attachPaseoWatcher(session.id);
        } else if (norm.mode === "custom" && session.status === "done") {
          try {
            const curRoutes = await refreshRoutes();
            lastSnapshot = await runScriptChecks({ config: curConfig, routes: curRoutes, paths });
            snapshotRefreshed = true;
          } catch {}
        }

        return sendJson(res, 200, {
          ok: true,
          session,
          fixSessions: loadFixSessions(20, paths),
          snapshotRefreshed,
        });
      }

      if (method === "POST" && pathname === "/api/ai/fix/sync") {
        const body = await parseJsonBody(req);
        const sessionId = String(body.id || "").trim();
        if (!sessionId) return sendJson(res, 400, { ok: false, error: "missing session id" });
        const outcome = await fetchPaseoFixOutcome(sessionId);
        if (!outcome) return sendJson(res, 404, { ok: false, error: "未获取到该 Paseo 会话的状态或日志" });
        if (outcome.status === "running") {
          const upd = updateFixSession(
            sessionId,
            { status: "running", summary: outcome.summary || "排查进行中…", output: outcome.output || "" },
            paths
          );
          attachPaseoWatcher(sessionId);
          return sendJson(res, 200, { ok: true, session: upd.session, fixSessions: upd.fixSessions, snapshotRefreshed: false });
        }
        const session = await finalizeFixSession(sessionId, {
          status: outcome.status,
          summary: outcome.summary || "",
          message: outcome.message || outcome.summary || "排查已完成",
          output: outcome.output || "",
        });
        return sendJson(res, 200, {
          ok: true,
          session,
          fixSessions: loadFixSessions(20, paths),
          snapshotRefreshed: true,
        });
      }

      if (method === "GET" && pathname === "/api/jobs") {
        return sendJson(res, 200, { ok: true, jobs: Array.from(jobs.values()).reverse().slice(0, 10) });
      }

      if (method === "POST" && pathname === "/api/checkup/run") {
        const body = await parseJsonBody(req);
        const includeAi = body.includeAi !== false;
        const notify = Boolean(body.notify);
        const onlyAiPluginId = body.pluginId ? String(body.pluginId) : null;
        const job = startAsyncJob(onlyAiPluginId ? `AI 复查: ${onlyAiPluginId}` : "综合体检批跑", async () => {
          const curConfig = loadConfig(paths);
          const curRoutes = await refreshRoutes();
          const out = await runCheckup({
            config: curConfig,
            routes: curRoutes,
            paths,
            includeAi,
            onlyAiPluginId,
            notify,
          });
          lastSnapshot = await runScriptChecks({ config: curConfig, routes: curRoutes, paths });
          return { reportId: out.saved.id, status: out.report.status, headline: out.report.headline };
        });
        return sendJson(res, 202, { ok: true, job });
      }

      if (method === "POST" && pathname === "/api/plugins/toggle") {
        const body = await parseJsonBody(req);
        const id = String(body.id || "").trim();
        if (!id) return sendJson(res, 400, { ok: false, error: "missing plugin id" });
        const cur = loadConfig(paths);
        const disabled = new Set(cur.plugins.disabled || []);
        if (body.enabled) disabled.delete(id);
        else disabled.add(id);
        cur.plugins.disabled = Array.from(disabled);
        saveConfig(cur, paths);
        appendAudit({ actor: "web", action: body.enabled ? "enable-plugin" : "disable-plugin", target: id }, paths);
        await refreshRoutes();
        lastSnapshot = await runScriptChecks({ config: cur, routes, paths });
        return sendJson(res, 200, { ok: true, id, enabled: Boolean(body.enabled) });
      }

      if (method === "POST" && pathname === "/api/schedules/source-toggle") {
        const body = await parseJsonBody(req);
        const id = String(body.id || "").trim();
        if (!id) return sendJson(res, 400, { ok: false, error: "missing source id" });
        const cur = loadConfig(paths);
        const disabled = new Set(cur.schedules.disabledSources || []);
        if (body.enabled) disabled.delete(id);
        else disabled.add(id);
        cur.schedules.disabledSources = Array.from(disabled);
        saveConfig(cur, paths);
        appendAudit({ actor: "web", action: body.enabled ? "enable-schedule-source" : "disable-schedule-source", target: id }, paths);
        lastSnapshot = await runScriptChecks({ config: cur, routes, paths });
        return sendJson(res, 200, { ok: true, id, enabled: Boolean(body.enabled) });
      }

      if (method === "POST" && pathname === "/api/services/control") {
        const body = await parseJsonBody(req);
        const cur = loadConfig(paths);
        const result = await controlService({ id: String(body.id || ""), action: String(body.action || ""), config: cur, paths });
        lastSnapshot = await runScriptChecks({ config: cur, routes, paths });
        return sendJson(res, 200, result);
      }

      if (method === "POST" && pathname === "/api/services/archive") {
        const body = await parseJsonBody(req);
        const cur = loadConfig(paths);
        const result = await archiveService({ id: String(body.id || ""), config: cur, paths });
        lastSnapshot = await runScriptChecks({ config: cur, routes, paths });
        return sendJson(res, 200, result);
      }

      if (method === "POST" && pathname === "/api/services/restore") {
        const body = await parseJsonBody(req);
        const cur = loadConfig(paths);
        const result = await restoreService({ trashId: String(body.trashId || ""), paths });
        lastSnapshot = await runScriptChecks({ config: cur, routes, paths });
        return sendJson(res, 200, result);
      }

      if (method === "GET" && pathname === "/api/services/trash") {
        return sendJson(res, 200, { ok: true, trash: listTrash(paths) });
      }

      if (method === "POST" && pathname === "/api/routes/add") {
        const body = await parseJsonBody(req);
        const mode = ["path", "port", "direct"].includes(body.mode) ? body.mode : "port";
        const name = String(body.name || "本地服务").trim();
        const localPort = Number(body.localPort || 0);
        const rawUpstream = String(body.upstream || (localPort ? `http://127.0.0.1:${localPort}` : "")).trim();
        const rawUrl = String(body.url || "").trim();
        if (mode !== "direct" && !rawUpstream) return sendJson(res, 400, { ok: false, error: "需要指定 localPort 或 upstream" });
        if (mode === "direct" && !rawUrl) return sendJson(res, 400, { ok: false, error: "直连书签需要指定 url" });

        const slug =
          String(body.id || "")
            .trim()
            .replace(/[^a-zA-Z0-9_-]/g, "") ||
          name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "") ||
          `app-${localPort || Date.now().toString().slice(-4)}`;

        const persisted = loadRoutes(paths);
        let id = slug;
        let suffix = 2;
        while (persisted.some((r) => r.id === id)) {
          id = `${slug}-${suffix++}`;
        }

        let publicPort = body.publicPort ? Number(body.publicPort) : null;
        if (mode === "port" && !publicPort) {
          const used = new Set(persisted.map((r) => Number(r.publicPort)).filter(Boolean));
          used.add(port);
          let candidate = 14000 + ((localPort || 3000) % 900);
          while (used.has(candidate)) candidate += 1;
          publicPort = candidate;
        }

        const ttlMinutes = Number(body.ttlMinutes || 0);
        const expiresAt = ttlMinutes > 0 ? new Date(Date.now() + ttlMinutes * 60 * 1000).toISOString() : null;

        const newRoute = {
          id,
          name,
          mode,
          upstream: mode === "direct" ? "" : rawUpstream,
          url: mode === "direct" ? rawUrl : "",
          pathPrefix: mode === "path" ? `/apps/${id}/` : undefined,
          publicPort: mode === "port" ? publicPort : null,
          enabled: true,
          embed: mode === "path" && body.embed !== false,
          expiresAt,
          note: String(body.note || (ttlMinutes > 0 ? `临时暴露（${ttlMinutes} 分钟后自动关闭）` : "")),
        };
        persisted.unshift(newRoute);
        saveRoutes(persisted, paths);
        appendAudit({ actor: "web", action: "add-route", target: id, mode, publicPort, expiresAt }, paths);
        await refreshRoutes();
        return sendJson(res, 200, { ok: true, route: enrichRoutes(routes).find((r) => r.id === id) });
      }

      if (method === "POST" && pathname === "/api/routes/toggle") {
        const body = await parseJsonBody(req);
        const id = String(body.id || "").trim();
        const persisted = loadRoutes(paths);
        const target = persisted.find((r) => r.id === id);
        if (!target) {
          // Persist an auto-discovered route before toggling
          const auto = routes.find((r) => r.id === id);
          if (!auto) return sendJson(res, 404, { ok: false, error: `路由不存在: ${id}` });
          persisted.unshift({ ...auto, enabled: Boolean(body.enabled), builtin: undefined });
        } else {
          target.enabled = Boolean(body.enabled);
          if (target.enabled && target.expiresAt && Date.parse(target.expiresAt) <= Date.now()) {
            target.expiresAt = null;
          }
        }
        saveRoutes(persisted, paths);
        appendAudit({ actor: "web", action: body.enabled ? "enable-route" : "disable-route", target: id }, paths);
        await refreshRoutes();
        return sendJson(res, 200, { ok: true, routes: enrichRoutes(routes) });
      }

      if (method === "POST" && pathname === "/api/routes/delete") {
        const body = await parseJsonBody(req);
        const id = String(body.id || "").trim();
        const persisted = loadRoutes(paths);
        const next = persisted.filter((r) => r.id !== id);
        saveRoutes(next, paths);
        appendAudit({ actor: "web", action: "delete-route", target: id }, paths);
        await refreshRoutes();
        return sendJson(res, 200, { ok: true, routes: enrichRoutes(routes) });
      }

      if (method === "GET" && pathname === "/api/logs") {
        const kind = url.searchParams.get("kind") || "service";
        const fileParam = url.searchParams.get("path") || "";
        let content = "";
        if (kind === "service") {
          content = readTailLines(paths.serviceLogFile, 200) || "暂无服务日志。";
        } else if (kind === "checkup") {
          content = readTailLines(paths.checkupLogFile, 200) || "暂无定时体检日志。";
        } else if (kind === "file" && fileParam) {
          content = readTailLines(expandHome(fileParam), 200) || `未找到日志文件: ${fileParam}`;
        } else if (kind === "unit" && fileParam && process.platform === "linux") {
          const parts = [];
          try {
            const { stdout } = await execFileAsync("systemctl", ["--user", "status", fileParam, "--no-pager", "-n", "25"], { timeout: 6000 });
            if (stdout.trim()) parts.push(stdout.trim());
          } catch (err) {
            const raw = String(err.stdout || err.stderr || err.message || "").trim();
            if (raw) parts.push(raw);
          }
          try {
            const { stdout } = await execFileAsync("journalctl", ["--user", "-u", fileParam, "-n", "40", "--no-pager"], { timeout: 6000 });
            if (stdout.trim() && !stdout.includes("-- No entries --")) {
              parts.push("=== 最近日志 (journalctl) ===\n" + stdout.trim());
            }
          } catch {}
          content = parts.join("\n\n") || `未找到单元 ${fileParam} 的状态或日志。`;
        }
        return sendJson(res, 200, { ok: true, content });
      }

      if (method === "POST" && pathname === "/api/forksync/action") {
        const body = await parseJsonBody(req);
        const op = body.op === "run" ? "run" : "check";
        const repoPath = body.repoPath ? String(body.repoPath) : "";
        const args = repoPath
          ? [op, "--repo", repoPath, ...(op === "run" ? ["--escalate"] : ["--dry-run"])]
          : ["run-all", ...(op === "run" ? ["--escalate"] : ["--dry-run"])];
        const label = `ForkSync ${op === "run" ? "同步" : "试运行检查"}${body.repoName ? `: ${body.repoName}` : " (全部)"}`;
        const job = startAsyncJob(label, async () => {
          const { stdout, stderr } = await execFileAsync("forksync", args, {
            timeout: 180000,
            maxBuffer: 4 * 1024 * 1024,
            env: { ...process.env, NODE_NO_WARNINGS: "1" },
          });
          const curCfg = loadConfig(paths);
          const curRoutes = await refreshRoutes();
          lastSnapshot = await runScriptChecks({ config: curCfg, routes: curRoutes, paths });
          appendAudit({ actor: "web", action: `forksync-${op}`, target: body.repoName || "all" }, paths);
          return { output: (stdout || stderr || "OK").trim().slice(-3000) };
        });
        return sendJson(res, 202, { ok: true, job });
      }

      if (method === "POST" && pathname === "/api/actions/run") {
        const body = await parseJsonBody(req);
        const pluginId = String(body.pluginId || "");
        const actionId = String(body.actionId || "");
        const desc = listAllPluginDescriptors({ config: loadConfig(paths), paths }).find((d) => d.id === pluginId);
        const action = desc?.manifest?.actions?.find((a) => a.id === actionId);
        if (!action || !Array.isArray(action.command) || action.command.length === 0) {
          return sendJson(res, 404, { ok: false, error: `未找到插件动作: ${pluginId}/${actionId}` });
        }
        const job = startAsyncJob(`${desc.name}: ${action.label || action.id}`, async () => {
          const { stdout, stderr } = await execFileAsync(action.command[0], action.command.slice(1), {
            timeout: (action.timeoutSec || 120) * 1000,
            maxBuffer: 4 * 1024 * 1024,
            env: { ...process.env, NODE_NO_WARNINGS: "1", ...(action.env || {}) },
          });
          appendAudit({ actor: "web", action: `plugin-action:${pluginId}/${actionId}` }, paths);
          return { output: (stdout || stderr || "OK").trim().slice(-4000) };
        });
        return sendJson(res, 202, { ok: true, job });
      }

      return sendJson(res, 404, { ok: false, error: "not_found" });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  const server = useTls
    ? https.createServer({ cert: fs.readFileSync(expandHome(tlsCert)), key: fs.readFileSync(expandHome(tlsKey)) }, handleRequest)
    : http.createServer(handleRequest);

  server.on("upgrade", (req, socket, head) => {
    if (!authGuard.isAuthenticated(req)) {
      socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
      socket.destroy();
      return;
    }
    const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    const matched = proxyManager.findPathRoute(url.pathname);
    if (!matched) {
      socket.destroy();
      return;
    }
    forwardUpgradeRequest(req, socket, head, matched.route.upstream, { stripPrefix: matched.prefix });
  });

  async function listen() {
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(port, bindHost, () => {
        server.off("error", reject);
        resolve();
      });
    });
    const addr = server.address();
    const actualPort = typeof addr === "object" && addr ? addr.port : port;
    const pub = buildPublicBaseUrl(config, bindHost, actualPort, useTls);
    void reconcileRunningPaseoSessions();
    return {
      bindHost,
      port: actualPort,
      origin: pub.origin,
      authEnabled: authGuard.enabled,
      loginUrl: authGuard.enabled ? `${pub.origin}/?k=${authInfo.key}` : `${pub.origin}/`,
    };
  }

  async function close() {
    closed = true;
    for (const w of fixWatchers.values()) {
      try {
        w.stop();
      } catch {}
    }
    fixWatchers.clear();
    for (const res of sseClients) {
      try {
        res.end();
      } catch {}
    }
    sseClients.clear();
    proxyManager.closeAll();
    await new Promise((resolve) => server.close(() => resolve()));
  }

  return {
    server,
    listen,
    close,
    authGuard,
    authKey: authInfo.key,
    proxyManager,
  };
}
