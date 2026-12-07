import http from "node:http";
import https from "node:https";
import net from "node:net";
import { stripDoctorCookie } from "./auth.mjs";

function normalizePrefix(prefix, id) {
  let p = String(prefix || `/apps/${id}/`).trim();
  if (!p.startsWith("/")) p = `/${p}`;
  if (!p.endsWith("/")) p = `${p}/`;
  return p;
}

function buildForwardHeaders(req, upstreamUrl, { keepHost = true } = {}) {
  const headers = { ...req.headers };
  const cleanedCookie = stripDoctorCookie(headers.cookie);
  if (cleanedCookie) headers.cookie = cleanedCookie;
  else delete headers.cookie;

  if (!keepHost) {
    headers.host = upstreamUrl.host;
  }
  headers["x-forwarded-for"] = req.socket?.remoteAddress || "127.0.0.1";
  headers["x-forwarded-proto"] = req.socket?.encrypted ? "https" : "http";
  if (req.headers.host) headers["x-forwarded-host"] = req.headers.host;
  return headers;
}

export function forwardHttpRequest(req, res, upstreamBase, { stripPrefix = "" } = {}) {
  let upstreamUrl;
  try {
    upstreamUrl = new URL(upstreamBase);
  } catch {
    res.writeHead(502, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(`Invalid upstream URL: ${upstreamBase}`);
    return;
  }

  let targetPath = req.url || "/";
  if (stripPrefix) {
    const baseNoSlash = stripPrefix.endsWith("/") ? stripPrefix.slice(0, -1) : stripPrefix;
    if (targetPath === baseNoSlash || targetPath.startsWith(`${baseNoSlash}?`)) {
      targetPath = `/${targetPath.slice(baseNoSlash.length)}`;
    } else if (targetPath.startsWith(stripPrefix)) {
      targetPath = `/${targetPath.slice(stripPrefix.length)}`;
    }
  }

  const basePath = upstreamUrl.pathname === "/" ? "" : upstreamUrl.pathname.replace(/\/$/, "");
  const fullPath = `${basePath}${targetPath.startsWith("/") ? targetPath : `/${targetPath}`}`;
  const isHttps = upstreamUrl.protocol === "https:";
  const client = isHttps ? https : http;
  const headers = buildForwardHeaders(req, upstreamUrl, { keepHost: true });

  const proxyReq = client.request(
    {
      protocol: upstreamUrl.protocol,
      hostname: upstreamUrl.hostname,
      port: upstreamUrl.port || (isHttps ? 443 : 80),
      method: req.method,
      path: fullPath,
      headers,
      rejectUnauthorized: false,
    },
    (proxyRes) => {
      const resHeaders = { ...proxyRes.headers };
      // Rewrite root-relative redirects when mounted under a sub-path.
      if (stripPrefix && resHeaders.location && String(resHeaders.location).startsWith("/")) {
        const baseNoSlash = stripPrefix.endsWith("/") ? stripPrefix.slice(0, -1) : stripPrefix;
        if (!String(resHeaders.location).startsWith(`${baseNoSlash}/`)) {
          resHeaders.location = `${baseNoSlash}${resHeaders.location}`;
        }
      }
      res.writeHead(proxyRes.statusCode || 502, resHeaders);
      proxyRes.pipe(res);
    }
  );

  proxyReq.on("error", (err) => {
    if (!res.headersSent) {
      res.writeHead(502, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: false, error: `Upstream unreachable (${upstreamBase}): ${err.message}` }));
    } else {
      res.end();
    }
  });

  req.pipe(proxyReq);
}

export function forwardUpgradeRequest(req, socket, head, upstreamBase, { stripPrefix = "" } = {}) {
  let upstreamUrl;
  try {
    upstreamUrl = new URL(upstreamBase);
  } catch {
    socket.destroy();
    return;
  }

  let targetPath = req.url || "/";
  if (stripPrefix && targetPath.startsWith(stripPrefix)) {
    targetPath = `/${targetPath.slice(stripPrefix.length)}`;
  }

  const port = Number(upstreamUrl.port) || (upstreamUrl.protocol === "https:" ? 443 : 80);
  const upstreamSocket = net.connect(port, upstreamUrl.hostname, () => {
    const headers = buildForwardHeaders(req, upstreamUrl, { keepHost: true });
    let raw = `${req.method} ${targetPath} HTTP/${req.httpVersion}\r\n`;
    for (const [k, v] of Object.entries(headers)) {
      if (v === undefined) continue;
      if (Array.isArray(v)) {
        for (const item of v) raw += `${k}: ${item}\r\n`;
      } else {
        raw += `${k}: ${v}\r\n`;
      }
    }
    raw += "\r\n";
    upstreamSocket.write(raw);
    if (head && head.length) upstreamSocket.write(head);
    upstreamSocket.pipe(socket);
    socket.pipe(upstreamSocket);
  });

  upstreamSocket.on("error", () => socket.destroy());
  socket.on("error", () => upstreamSocket.destroy());
}

export function createProxyManager({ bindHost, authGuard, onExpired }) {
  const portServers = new Map(); // id -> { port, upstream, server }
  let currentRoutes = [];
  let expiryTimer = null;

  function isRouteExpired(route) {
    if (!route.expiresAt) return false;
    const ts = Date.parse(route.expiresAt);
    return Number.isFinite(ts) && ts <= Date.now();
  }

  function findPathRoute(pathname) {
    for (const r of currentRoutes) {
      if (!r.enabled || r.mode !== "path" || !r.upstream || isRouteExpired(r)) continue;
      const prefix = normalizePrefix(r.pathPrefix, r.id);
      const baseNoSlash = prefix.slice(0, -1);
      if (pathname === baseNoSlash || pathname.startsWith(prefix)) {
        return { route: r, prefix, needsTrailingSlash: pathname === baseNoSlash };
      }
    }
    return null;
  }

  function stopPortServer(id) {
    const entry = portServers.get(id);
    if (!entry) return;
    portServers.delete(id);
    try {
      entry.server.close();
      entry.server.closeAllConnections?.();
    } catch {}
  }

  function startPortServer(route) {
    const server = http.createServer((req, res) => {
      const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
      if (authGuard.handleQueryKeyLogin(req, res, url)) return;
      if (!authGuard.isAuthenticated(req)) {
        authGuard.sendUnauthorized(req, res);
        return;
      }
      forwardHttpRequest(req, res, route.upstream);
    });

    server.on("upgrade", (req, socket, head) => {
      if (!authGuard.isAuthenticated(req)) {
        socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
        socket.destroy();
        return;
      }
      forwardUpgradeRequest(req, socket, head, route.upstream);
    });

    const entry = { port: route.publicPort, upstream: route.upstream, server, error: null, listening: false };
    portServers.set(route.id, entry);

    server.on("error", (err) => {
      entry.error = err.message;
      entry.listening = false;
    });
    server.listen(route.publicPort, bindHost, () => {
      entry.listening = true;
      entry.error = null;
    });
  }

  function sync(routes) {
    currentRoutes = routes.map((r) => ({ ...r }));
    const wantedIds = new Set();

    for (const route of currentRoutes) {
      if (route.enabled && route.mode === "port" && route.publicPort && route.upstream && !isRouteExpired(route)) {
        wantedIds.add(route.id);
        const existing = portServers.get(route.id);
        if (!existing || existing.port !== route.publicPort || existing.upstream !== route.upstream) {
          stopPortServer(route.id);
          startPortServer(route);
        }
      }
    }

    for (const id of Array.from(portServers.keys())) {
      if (!wantedIds.has(id)) stopPortServer(id);
    }

    scheduleNextExpiry();
  }

  function scheduleNextExpiry() {
    if (expiryTimer) {
      clearTimeout(expiryTimer);
      expiryTimer = null;
    }
    const now = Date.now();
    let soonest = Infinity;
    for (const r of currentRoutes) {
      if (!r.enabled || !r.expiresAt) continue;
      const ts = Date.parse(r.expiresAt);
      if (Number.isFinite(ts)) soonest = Math.min(soonest, Math.max(0, ts - now));
    }
    if (!Number.isFinite(soonest)) return;
    // Cap timer delay to avoid 32-bit setTimeout overflow (~24.8 days)
    const delay = Math.min(soonest + 50, 2147483647);
    expiryTimer = setTimeout(() => {
      const expiredIds = currentRoutes
        .filter((r) => r.enabled && isRouteExpired(r))
        .map((r) => r.id);
      if (expiredIds.length > 0 && typeof onExpired === "function") {
        onExpired(expiredIds);
      } else {
        scheduleNextExpiry();
      }
    }, delay);
    expiryTimer.unref?.();
  }

  function getRuntimeStatus(id) {
    const entry = portServers.get(id);
    if (!entry) return null;
    return { listening: entry.listening, port: entry.port, error: entry.error };
  }

  function closeAll() {
    if (expiryTimer) clearTimeout(expiryTimer);
    expiryTimer = null;
    for (const id of Array.from(portServers.keys())) stopPortServer(id);
  }

  return {
    sync,
    findPathRoute,
    getRuntimeStatus,
    closeAll,
  };
}
