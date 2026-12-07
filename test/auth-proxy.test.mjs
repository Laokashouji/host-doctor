import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { saveConfig, saveRoutes } from "../src/config.mjs";
import { getPaths } from "../src/paths.mjs";
import { createDoctorServer } from "../src/server.mjs";

function mkTempDirs() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "host-doctor-auth-test-"));
  return {
    root,
    paths: getPaths({ configDir: path.join(root, "cfg"), stateDir: path.join(root, "state") }),
  };
}

test("auth gate (?k= cookie login) + sub-path proxy cookie stripping + dedicated port TTL proxy", async () => {
  const { root, paths } = mkTempDirs();

  // Start a mock upstream app that echoes its received URL, host, and cookie header
  let lastUpstreamHeaders = null;
  const upstream = http.createServer((req, res) => {
    lastUpstreamHeaders = req.headers;
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ path: req.url, cookie: req.headers.cookie || null, host: req.headers.host }));
  });
  await new Promise((r) => upstream.listen(0, "127.0.0.1", r));
  const upPort = upstream.address().port;

  // Allocate a free ephemeral port for dedicated port proxy
  const probe = http.createServer();
  await new Promise((r) => probe.listen(0, "127.0.0.1", r));
  const dedicatedPort = probe.address().port;
  await new Promise((r) => probe.close(r));

  saveConfig(
    {
      server: { bind: "127.0.0.1", port: 0 },
      auth: { requireOnLoopback: true },
      plugins: { disabled: ["forksync", "git-watch"] },
    },
    paths
  );
  saveRoutes(
    [
      {
        id: "demo",
        name: "Demo Path App",
        mode: "path",
        upstream: `http://127.0.0.1:${upPort}`,
        pathPrefix: "/apps/demo/",
        enabled: true,
        embed: true,
      },
      {
        id: "demo-port",
        name: "Demo Port App",
        mode: "port",
        upstream: `http://127.0.0.1:${upPort}`,
        publicPort: dedicatedPort,
        enabled: true,
        expiresAt: new Date(Date.now() + 60000).toISOString(),
      },
    ],
    paths
  );

  const doctor = await createDoctorServer({
    configDir: paths.configDir,
    stateDir: paths.stateDir,
    bind: "127.0.0.1",
    port: 0,
    requireOnLoopback: true,
  });

  try {
    const info = await doctor.listen();
    const base = `http://127.0.0.1:${info.port}`;

    // 1. Unauthenticated request returns 401
    const unauth = await fetch(`${base}/api/overview`);
    assert.equal(unauth.status, 401);

    // 2. Wrong ?k= returns 401
    const badLogin = await fetch(`${base}/?k=wrong-secret-value`, { redirect: "manual" });
    assert.equal(badLogin.status, 401);

    // 3. Valid ?k= returns 302 with HttpOnly cookie and strips ?k=
    const loginRes = await fetch(`${base}/?k=${doctor.authKey}`, { redirect: "manual" });
    assert.equal(loginRes.status, 302);
    assert.equal(loginRes.headers.get("location"), "/");
    const setCookie = loginRes.headers.get("set-cookie") || "";
    assert.match(setCookie, /host_doctor_session=/);
    assert.match(setCookie, /HttpOnly/i);
    const cookiePair = setCookie.split(";")[0];

    // 4. Authenticated GET / returns 200 HTML
    const home = await fetch(`${base}/`, { headers: { Cookie: cookiePair } });
    assert.equal(home.status, 200);
    const html = await home.text();
    assert.match(html, /host-doctor/);

    // 5. Sub-path proxy strips prefix AND strips host_doctor_session cookie before forwarding
    const proxied = await fetch(`${base}/apps/demo/api/ping?x=1`, {
      headers: { Cookie: `${cookiePair}; other_app=keepme` },
    });
    assert.equal(proxied.status, 200);
    const echoed = await proxied.json();
    assert.equal(echoed.path, "/api/ping?x=1");
    assert.equal(echoed.cookie, "other_app=keepme");
    assert.ok(!String(lastUpstreamHeaders.cookie || "").includes("host_doctor_session"));

    // 6. Dedicated port proxy rejects unauthenticated, accepts same host_doctor_session cookie!
    const portUnauth = await fetch(`http://127.0.0.1:${dedicatedPort}/hello`);
    assert.equal(portUnauth.status, 401);

    const portOk = await fetch(`http://127.0.0.1:${dedicatedPort}/hello`, {
      headers: { Cookie: cookiePair },
    });
    assert.equal(portOk.status, 200);
    const portEcho = await portOk.json();
    assert.equal(portEcho.path, "/hello");
    assert.equal(portEcho.cookie, null);
  } finally {
    await doctor.close();
    await new Promise((r) => upstream.close(r));
    fs.rmSync(root, { recursive: true, force: true });
  }
});
