import { execFile } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import os from "node:os";
import { promisify } from "node:util";
import {
  buildClearCookieHeader,
  buildSetCookieHeader,
  createAuthGuard,
  loadOrCreateAuthKey,
  renderLoginHtml,
} from "./auth.mjs";
import {
  appendAudit,
  listReports,
  loadConfig,
  loadRoutes,
  readAuditLog,
  readTailLines,
  saveConfig,
  saveRoutes,
} from "./config.mjs";
import { expandHome, getPaths } from "./paths.mjs";
import { isForkSyncInstalled } from "./plugins/forksync.mjs";
import { listAllPluginDescriptors } from "./plugins/index.mjs";
import { archiveService, controlService, listTrash, restoreService } from "./plugins/services.mjs";
import { createProxyManager, forwardHttpRequest, forwardUpgradeRequest } from "./proxy.mjs";
import { runCheckup, runScriptChecks } from "./runner.mjs";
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
  let lastSnapshot = null;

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
      })
      .catch((err) => {
        job.status = "failed";
        job.error = err.message;
        job.finishedAt = new Date().toISOString();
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
      if (method === "GET" && pathname === "/api/overview") {
        config = loadConfig(paths);
        await refreshRoutes();
        const forceRefresh = url.searchParams.get("refresh") === "1" || !lastSnapshot;
        if (forceRefresh) {
          lastSnapshot = await runScriptChecks({ config, routes, paths });
        }
        const pub = buildPublicBaseUrl(config, bindHost, port, useTls);
        return sendJson(res, 200, {
          ok: true,
          host: {
            name: config.hostName,
            bind: bindHost,
            port,
            publicHost: pub.host,
            origin: pub.origin,
            authEnabled: authGuard.enabled,
            aiConfigured: Array.isArray(config.aiRunner?.command) && config.aiRunner.command.length > 0,
            notifierCount: (config.notifiers || []).filter((n) => n.enabled !== false).length,
          },
          snapshot: lastSnapshot,
          routes: enrichRoutes(routes),
          reports: listReports(paths).slice(0, 15),
          audit: readAuditLog(20, paths),
          jobs: Array.from(jobs.values()).reverse().slice(0, 10),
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
          try {
            const { stdout } = await execFileAsync("systemctl", ["--user", "status", fileParam, "--no-pager", "-n", "40"], { timeout: 6000 });
            content = stdout;
          } catch (err) {
            content = String(err.stdout || err.stderr || err.message);
          }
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
    return {
      bindHost,
      port: actualPort,
      origin: pub.origin,
      authEnabled: authGuard.enabled,
      loginUrl: authGuard.enabled ? `${pub.origin}/?k=${authInfo.key}` : `${pub.origin}/`,
    };
  }

  async function close() {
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
