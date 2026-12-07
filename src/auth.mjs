import crypto from "node:crypto";
import fs from "node:fs";
import { ensureDir, getPaths, writeFileAtomic } from "./paths.mjs";

export const COOKIE_NAME = "host_doctor_session";
const COOKIE_MAX_AGE = 400 * 24 * 3600; // 400 days (same lifetime as Magpie)

export function isLoopbackBind(bindHost) {
  const h = String(bindHost || "127.0.0.1").trim().toLowerCase();
  return h === "127.0.0.1" || h === "::1" || h === "localhost";
}

export function loadOrCreateAuthKey(paths = getPaths(), envKey = process.env.HOST_DOCTOR_KEY) {
  if (envKey && envKey.trim().length >= 16) {
    return { key: envKey.trim(), source: "env" };
  }
  if (fs.existsSync(paths.authKeyFile)) {
    const existing = fs.readFileSync(paths.authKeyFile, "utf8").trim();
    if (existing.length >= 16) {
      return { key: existing, source: paths.authKeyFile };
    }
  }
  ensureDir(paths.configDir);
  const generated = crypto.randomBytes(24).toString("base64url");
  writeFileAtomic(paths.authKeyFile, `${generated}\n`, { mode: 0o600 });
  return { key: generated, source: paths.authKeyFile, created: true };
}

export function deriveSessionToken(key) {
  return crypto.createHmac("sha256", key).update("host-doctor:session:v1").digest("base64url");
}

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a || ""), "utf8");
  const bufB = Buffer.from(String(b || ""), "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  for (const part of String(cookieHeader).split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = v;
  }
  return out;
}

export function stripDoctorCookie(cookieHeader) {
  if (!cookieHeader) return undefined;
  const kept = String(cookieHeader)
    .split(";")
    .map((p) => p.trim())
    .filter((p) => p && !p.startsWith(`${COOKIE_NAME}=`));
  return kept.length > 0 ? kept.join("; ") : undefined;
}

export function buildSetCookieHeader(token, { secure = false } = {}) {
  const parts = [
    `${COOKIE_NAME}=${token}`,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/",
    `Max-Age=${COOKIE_MAX_AGE}`,
  ];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

export function buildClearCookieHeader() {
  return `${COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`;
}

export function createAuthGuard({ bindHost, requireOnLoopback = false, key }) {
  const enabled = !isLoopbackBind(bindHost) || Boolean(requireOnLoopback);
  const sessionToken = key ? deriveSessionToken(key) : "";

  function verifyKey(candidate) {
    if (!enabled) return true;
    return Boolean(key && candidate && safeEqual(String(candidate).trim(), key));
  }

  function isAuthenticated(req) {
    if (!enabled) return true;
    const authHeader = String(req.headers.authorization || "");
    if (authHeader.startsWith("Bearer ")) {
      const token = authHeader.slice(7).trim();
      if (verifyKey(token) || safeEqual(token, sessionToken)) return true;
    }
    const cookies = parseCookies(req.headers.cookie);
    if (cookies[COOKIE_NAME] && safeEqual(cookies[COOKIE_NAME], sessionToken)) {
      return true;
    }
    return false;
  }

  function handleQueryKeyLogin(req, res, url, { secure = false } = {}) {
    if (!enabled) return false;
    const k = url.searchParams.get("k");
    if (!k) return false;
    if (!verifyKey(k)) {
      res.writeHead(401, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
      res.end(renderLoginHtml({ error: "密钥不正确，请重试。" }));
      return true;
    }
    url.searchParams.delete("k");
    const dest = `${url.pathname || "/"}${url.search}`;
    res.writeHead(302, {
      "Set-Cookie": buildSetCookieHeader(sessionToken, { secure }),
      Location: dest,
      "Cache-Control": "no-store",
    });
    res.end();
    return true;
  }

  function sendUnauthorized(req, res) {
    const accept = String(req.headers.accept || "");
    const wantsHtml = accept.includes("text/html") && !String(req.url || "").startsWith("/api/");
    if (wantsHtml) {
      res.writeHead(401, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
      res.end(renderLoginHtml({}));
      return;
    }
    res.writeHead(401, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
    res.end(JSON.stringify({ ok: false, error: "unauthorized", hint: "Sign in via /?k=<key> or Authorization: Bearer <key>" }));
  }

  return {
    enabled,
    sessionToken,
    verifyKey,
    isAuthenticated,
    handleQueryKeyLogin,
    sendUnauthorized,
  };
}

export function renderLoginHtml({ error = "" } = {}) {
  const errBlock = error
    ? `<div style="margin-bottom:12px;padding:8px 10px;border-radius:8px;background:#fee2e2;color:#b91c1c;font-size:13px">${error}</div>`
    : "";
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>host-doctor · 登录</title>
<style>
  body { margin:0; min-height:100vh; display:grid; place-items:center; background:#f4f6f9; color:#0f172a;
    font:14px/1.55 -apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC",sans-serif; }
  .box { width:min(92vw,380px); background:#fff; border:1px solid #e2e8f0; border-radius:14px;
    padding:24px; box-shadow:0 10px 30px rgba(15,23,42,0.08); }
  h1 { margin:0 0 6px; font-size:18px; }
  p { margin:0 0 16px; color:#64748b; font-size:13px; }
  input { width:100%; box-sizing:border-box; padding:9px 11px; border:1px solid #cbd5e1;
    border-radius:8px; font-size:14px; margin-bottom:12px; font-family:ui-monospace,monospace; }
  button { width:100%; padding:9px 14px; border:none; border-radius:8px; background:#2563eb;
    color:#fff; font-size:14px; font-weight:600; cursor:pointer; }
  button:hover { background:#1d4ed8; }
</style>
</head>
<body>
  <div class="box">
    <h1>host-doctor</h1>
    <p>请输入宿主机访问密钥（或直接打开 <code>host-doctor login-url</code> 生成的一次性登录链接）。</p>
    ${errBlock}
    <form method="POST" action="/_doctor/login">
      <input type="password" name="key" placeholder="输入访问密钥" autocomplete="current-password" autofocus required />
      <button type="submit">登录并记住本浏览器</button>
    </form>
  </div>
</body>
</html>`;
}
