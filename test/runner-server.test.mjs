import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { buildCliFixCommand, buildPaseoAgentUrl, extractConciseSummary, normalizeAiFixerConfig, resolvePaseoModeFlag } from "../src/ai-fixer.mjs";
import { listReports, loadConfig, saveConfig } from "../src/config.mjs";
import { recordInboxNotification } from "../src/inbox.mjs";
import { getPaths } from "../src/paths.mjs";
import { buildBatchedAiPrompt, deduplicateIssues, dispatchAiFix, dispatchNotifiers, runCheckup } from "../src/runner.mjs";
import { readForkSyncHistory } from "../src/schedule-history.mjs";
import { createDoctorServer } from "../src/server.mjs";

test("runCheckup executes 0-token script plugins + batched single-session AI check + skipIfUnchanged + notifier", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "host-doctor-runner-"));
  const paths = getPaths({ configDir: path.join(root, "cfg"), stateDir: path.join(root, "state") });
  fs.mkdirSync(paths.pluginsDir, { recursive: true });

  // 1. Custom 0-token script plugin
  const scriptCheck = path.join(root, "custom-script.mjs");
  fs.writeFileSync(
    scriptCheck,
    `console.log(JSON.stringify({
      status: "ok",
      summary: "All tokens valid",
      quotas: [{ name: "acct-a", remaining_pct: 90, reset: "12-10" }],
      auth: [{ name: "demo-cli", status: "ok", ttl: "10d" }],
      issues: []
    }));\n`
  );
  fs.writeFileSync(
    path.join(paths.pluginsDir, "custom-auth.yaml"),
    `id: custom-auth
name: Custom Auth
description: Mock auth check
check:
  kind: script
  command: ["${process.execPath}", "${scriptCheck}"]
`
  );

  // 2. Custom AI semantic plugin with preCollect + skipIfUnchanged
  const preScript = path.join(root, "pre.mjs");
  fs.writeFileSync(preScript, `console.log("stable-snapshot-v1");\n`);
  fs.writeFileSync(
    path.join(paths.pluginsDir, "ai-audit.yaml"),
    `id: ai-audit
name: AI Config Audit
description: Check semantic drift
check:
  kind: ai
  prompt: Inspect config drift
  preCollect: ["${process.execPath}", "${preScript}"]
  skipIfUnchanged: true
`
  );

  // 3. Mock AI runner that counts invocations & returns valid JSON
  const aiCallsFile = path.join(root, "ai-calls.txt");
  const mockAi = path.join(root, "mock-ai.mjs");
  fs.writeFileSync(
    mockAi,
    `import fs from "node:fs";
fs.appendFileSync("${aiCallsFile}", "call\\n");
const out = {
  headline: "All systems healthy after batched AI review",
  aiFindings: [{ pluginId: "ai-audit", plugin: "AI Config Audit", status: "ok", text: "No drift detected." }],
  issues: [],
  suggestions: []
};
fs.writeFileSync(process.env.HOST_DOCTOR_OUTPUT_FILE, JSON.stringify(out));
`
  );

  // 4. Mock notifier capturing stdin JSON
  const notifyFile = path.join(root, "notify-out.json");
  const mockNotify = path.join(root, "mock-notify.mjs");
  fs.writeFileSync(
    mockNotify,
    `import fs from "node:fs";
const raw = fs.readFileSync(0, "utf8");
fs.writeFileSync("${notifyFile}", raw);
console.log("NOTIFIED_OK");
`
  );

  saveConfig(
    {
      hostName: "test-host",
      plugins: { disabled: ["services", "schedules", "forksync", "git-watch"] },
      aiRunner: { command: [process.execPath, mockAi], timeoutSec: 30 },
      notifiers: [{ name: "mock-hook", type: "command", command: [process.execPath, mockNotify] }],
    },
    paths
  );

  try {
    const config = loadConfig(paths);
    // Run #1: should invoke AI runner once and notify
    const first = await runCheckup({ config, routes: [], paths, includeAi: true, notify: true });
    assert.equal(first.report.headline, "All systems healthy after batched AI review");
    assert.equal(first.report.quotas.length, 1);
    assert.equal(first.report.auth.length, 1);
    assert.equal(first.report.aiFindings.length, 1);
    assert.equal(first.report.notifications[0].ok, true);
    assert.equal(fs.readFileSync(aiCallsFile, "utf8").trim().split("\n").length, 1);
    assert.ok(fs.existsSync(notifyFile));
    assert.equal(listReports(paths).length, 1);

    // Run #2: preCollect output unchanged -> should skip AI runner (0 tokens!)
    const second = await runCheckup({ config, routes: [], paths, includeAi: true, notify: false });
    assert.equal(fs.readFileSync(aiCallsFile, "utf8").trim().split("\n").length, 1);
    assert.equal(second.report.aiFindings[0].skipped, true);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("buildBatchedAiPrompt includes compact managed services and schedules detail for AI audits", () => {
  const prompt = buildBatchedAiPrompt({
    hostName: "demo-host",
    snapshot: {
      status: "ok",
      disks: [],
      quotas: [],
      auth: [],
      issues: [],
      plugins: [
        {
          pluginId: "services",
          name: "服务与端口",
          kind: "script",
          enabled: true,
          status: "ok",
          summary: "2 个运行中",
          data: {
            services: [
              { id: "magpie.service", kind: "systemd", status: "running", listen: "0.0.0.0:3430", exposure: "lan-auth", protected: true },
              { id: "pid-999", kind: "process", status: "running", listen: "127.0.0.1:45123", exposure: "local", protected: false },
            ],
          },
        },
        {
          pluginId: "schedules",
          name: "定时任务",
          kind: "script",
          enabled: true,
          status: "ok",
          summary: "共 2 个任务 · 1 个已暂停 · 1 个已完成",
          data: {
            items: [
              { name: "Legacy Sync", sourceLabel: "Paseo", status: "paused", cadenceHuman: "已暂停", lastRun: "11-20 07:44" },
              { name: "One-off Notice", sourceLabel: "Paseo", status: "completed", cadenceHuman: "已完成", lastRun: "11-30 09:30" },
            ],
          },
        },
      ],
    },
    aiTasks: [{ id: "audit", name: "Audit", prompt: "Check duplicates" }],
  });

  assert.match(prompt, /magpie\.service/);
  assert.doesNotMatch(prompt, /pid-999/); // noisy local loopback process omitted
  assert.match(prompt, /Legacy Sync/);
  assert.match(prompt, /"status": "completed"/);
  assert.match(prompt, /"status": "paused"/);
});

test("deduplicateIssues removes duplicate 0-token and AI issues sharing the same subject", () => {
  const res = deduplicateIssues([
    { severity: "warn", category: "订阅配额", title: "agy-cli（demo）登录态需刷新", detail: "from 0-token" },
    { severity: "warn", category: "订阅配额", title: "agy-cli（demo）授权需刷新", detail: "from AI duplicate" },
    { severity: "error", category: "定时任务", title: "daily-job 失败", detail: "exit 1" },
  ]);
  assert.equal(res.length, 2);
  assert.equal(res[0].detail, "from 0-token");
  assert.equal(res[1].title, "daily-job 失败");
});

test("dispatchAiFix and POST /api/ai/fix launch configured fixer and persist fixSessions", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "host-doctor-fix-"));
  const paths = getPaths({ configDir: path.join(root, "cfg"), stateDir: path.join(root, "state") });
  const mockFixer = path.join(root, "mock-fixer.mjs");
  const seenFile = path.join(root, "seen.json");
  fs.writeFileSync(
    mockFixer,
    `import fs from "node:fs";
const prompt = fs.readFileSync(process.env.HOST_DOCTOR_PROMPT_FILE, "utf8");
fs.writeFileSync("${seenFile}", JSON.stringify({
  title: process.env.HOST_DOCTOR_FIX_TITLE,
  target: process.env.HOST_DOCTOR_FIX_TARGET,
  prompt,
}));
const res = {
  sessionId: "sess-123",
  url: "http://127.0.0.1:6767/h/local/agent/sess-123",
  title: process.env.HOST_DOCTOR_FIX_TITLE,
  status: "running",
  message: "started"
};
fs.writeFileSync(process.env.HOST_DOCTOR_OUTPUT_FILE, JSON.stringify(res));
`
  );

  saveConfig(
    {
      hostName: "fix-host",
      server: { bind: "127.0.0.1", port: 0 },
      plugins: { disabled: ["services", "schedules", "forksync", "git-watch"] },
      aiFixer: {
        label: "Mock Gemini",
        command: [process.execPath, mockFixer],
        timeoutSec: 20,
      },
    },
    paths
  );

  const direct = await dispatchAiFix({
    aiFixer: { command: [process.execPath, mockFixer], timeoutSec: 20 },
    title: "排查 CLI 登录态",
    target: "CLI",
    prompt: "检查登录态并修复",
    paths,
  });
  assert.equal(direct.sessionId, "sess-123");
  assert.equal(direct.url, "http://127.0.0.1:6767/h/local/agent/sess-123");

  const srv = await createDoctorServer({ configDir: paths.configDir, stateDir: paths.stateDir, bind: "127.0.0.1", port: 0 });
  const info = await srv.listen();
  try {
    const postRes = await fetch(`${info.origin}/api/ai/fix`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        itemKey: "issue:cli:demo",
        title: "排查：demo 登录失效",
        target: "CLI 登录态",
        prompt: "请排查 demo CLI 登录态",
      }),
    });
    assert.equal(postRes.status, 200);
    const body = await postRes.json();
    assert.equal(body.ok, true);
    assert.equal(body.session.id, "sess-123");
    assert.equal(body.session.url, "http://127.0.0.1:6767/h/local/agent/sess-123");

    const seen = JSON.parse(fs.readFileSync(seenFile, "utf8"));
    assert.equal(seen.title, "排查：demo 登录失效");
    assert.match(seen.prompt, /demo CLI 登录态/);

    const ovRes = await fetch(`${info.origin}/api/overview`);
    const ov = await ovRes.json();
    assert.equal(ov.host.aiFixerConfigured, true);
    assert.equal(ov.host.aiFixerLabel, "Mock Gemini");
    assert.equal(ov.fixSessions.length, 1);
    assert.equal(ov.fixSessions[0].itemKey, "issue:cli:demo");
  } finally {
    await srv.close();
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("inbox noise-reduction policy archives info silently, forwards warn/error once, and respects onlyOnIssue", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "host-doctor-inbox-"));
  const paths = getPaths({ configDir: path.join(root, "cfg"), stateDir: path.join(root, "state") });
  const fwdLog = path.join(root, "fwd.log");
  const mockFwd = path.join(root, "mock-fwd.mjs");
  fs.writeFileSync(
    mockFwd,
    `import fs from "node:fs";
const raw = fs.readFileSync(0, "utf8");
fs.appendFileSync("${fwdLog}", raw + "\\n");
console.log("FWD_OK");
`
  );

  saveConfig(
    {
      hostName: "inbox-host",
      server: { bind: "127.0.0.1", port: 0 },
      plugins: { disabled: ["services", "forksync", "git-watch"] },
      schedules: {
        disabledSources: ["cron", "systemd", "launchd", "paseo"],
        history: {
          "demo-task": { type: "jsonl", file: path.join(root, "demo.jsonl") },
        },
      },
      inbox: {
        forwardPolicy: "warn-and-error",
        forwarders: [{ name: "mock-chat", type: "command", command: [process.execPath, mockFwd], timeoutSec: 15 }],
      },
    },
    paths
  );
  fs.writeFileSync(
    path.join(root, "demo.jsonl"),
    JSON.stringify({ time: "2026-12-08T08:00:00+08:00", status: "ok", title: "同步 2 个技能", detail: "skill-a, skill-b" }) + "\n"
  );

  try {
    const config = loadConfig(paths);
    // 1. Info notification -> archived ONLY, NOT forwarded
    const rInfo = await recordInboxNotification({
      config,
      paths,
      source: "forksync",
      sourceLabel: "ForkSync",
      level: "info",
      title: "repo-a 已同步 1.0 -> 1.1",
      body: "无冲突自动合入",
      dedupeKey: "fs:repo-a:1.1",
    });
    assert.equal(rInfo.isNew, true);
    assert.equal(rInfo.forwarded, false);
    assert.equal(fs.existsSync(fwdLog), false);

    // 2. Warn notification -> archived AND forwarded
    const rWarn = await recordInboxNotification({
      config,
      paths,
      source: "forksync",
      sourceLabel: "ForkSync",
      level: "warn",
      title: "repo-b 合并冲突",
      body: "需要人工确认",
      dedupeKey: "fs:repo-b:conflict",
    });
    assert.equal(rWarn.isNew, true);
    assert.equal(rWarn.forwarded, true);
    assert.equal(fs.readFileSync(fwdLog, "utf8").trim().split("\n").length, 1);

    // 3. Duplicate dedupeKey -> NOT forwarded a second time
    const rDup = await recordInboxNotification({
      config,
      paths,
      source: "forksync",
      level: "warn",
      title: "repo-b 合并冲突",
      dedupeKey: "fs:repo-b:conflict",
    });
    assert.equal(rDup.isNew, false);
    assert.equal(rDup.forwarded, false);
    assert.equal(fs.readFileSync(fwdLog, "utf8").trim().split("\n").length, 1);

    // 4. dispatchNotifiers respects onlyOnIssue
    const skippedRes = await dispatchNotifiers({
      notifiers: [{ name: "n1", type: "command", onlyOnIssue: true, command: [process.execPath, mockFwd] }],
      report: { status: "ok" },
    });
    assert.equal(skippedRes[0].skipped, true);

    // 5. Server endpoints: /api/schedules/history, /api/schedules/order, /api/inbox/read
    const srv = await createDoctorServer({ configDir: paths.configDir, stateDir: paths.stateDir, bind: "127.0.0.1", port: 0 });
    const info = await srv.listen();
    try {
      const hRes = await fetch(`${info.origin}/api/schedules/history?id=demo-task`);
      const hJson = await hRes.json();
      assert.equal(hJson.ok, true);
      assert.equal(hJson.items.length, 1);
      assert.equal(hJson.items[0].title, "同步 2 个技能");

      const oRes = await fetch(`${info.origin}/api/schedules/order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pinned: ["demo-task"], order: ["demo-task"] }),
      });
      assert.equal((await oRes.json()).ok, true);

      const readRes = await fetch(`${info.origin}/api/inbox/read`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ all: true }),
      });
      const readJson = await readRes.json();
      assert.equal(readJson.unreadInboxCount, 0);
    } finally {
      await srv.close();
    }

    // 6. ForkSync sync.log parser test
    const fsDir = path.join(root, "forksync");
    fs.mkdirSync(path.join(fsDir, "repos", "demo-fork"), { recursive: true });
    fs.writeFileSync(
      path.join(fsDir, "repos", "demo-fork", "sync.log"),
      `2026-12-08T00:40:22.085Z [published] mode=ai event=synced_ai 0.1.0->0.2.0 head=abc1234 tag=fork-v0.2.1 note=同步上游 0.2.0 并保留本地特性。\n`
    );
    const fsHist = readForkSyncHistory(10, fsDir);
    assert.equal(fsHist.length, 1);
    assert.match(fsHist[0].title, /demo-fork · 0\.1\.0 → 0\.2\.0/);
    assert.match(fsHist[0].detail, /保留本地特性/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("settings API reads/writes multi-channel aiFixer + forwardPolicy and tests channels cleanly", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "host-doctor-settings-"));
  const paths = getPaths({ configDir: path.join(root, "cfg"), stateDir: path.join(root, "state") });
  saveConfig(
    {
      hostName: "settings-host",
      server: { bind: "127.0.0.1", port: 0 },
      plugins: { disabled: ["services", "schedules", "forksync", "git-watch"] },
    },
    paths
  );

  // Unit-check helpers
  assert.equal(resolvePaseoModeFlag("antigravity", "safe-fix"), "full-access");
  assert.equal(resolvePaseoModeFlag("antigravity", "readonly"), "plan");
  assert.equal(resolvePaseoModeFlag("claude", "safe-fix"), "auto");
  assert.match(buildCliFixCommand({ tool: "codex", permission: "readonly" }).preview, /codex exec -s read-only/);
  assert.match(buildCliFixCommand({ tool: "claude", permission: "safe-fix", model: "claude-sonnet-4-6" }).preview, /acceptEdits --model claude-sonnet-4-6/);
  assert.equal(normalizeAiFixerConfig({ aiFixer: { command: ["/tmp/demo.sh"] } }).mode, "custom");
  assert.equal(
    buildPaseoAgentUrl({ openMode: "desktop", serverId: "srv_1", agentId: "ag_2" }),
    "paseo://h/srv_1/agent/ag_2"
  );
  assert.equal(
    buildPaseoAgentUrl({ openMode: "web", webOrigin: "https://app.paseo.sh", serverId: "srv_1", agentId: "ag_2" }),
    "https://app.paseo.sh/h/srv_1/agent/ag_2"
  );
  assert.equal(
    extractConciseSummary("### 已完成 **[forksync](file:///tmp/a)** 修复\n- 细节 1"),
    "已完成 forksync 修复"
  );
  assert.equal(
    extractConciseSummary("已完成以下处理：\n- 重启 demo.service 并通过验证"),
    "已完成以下处理： 重启 demo.service 并通过验证"
  );

  const srv = await createDoctorServer({ configDir: paths.configDir, stateDir: paths.stateDir, bind: "127.0.0.1", port: 0 });
  const info = await srv.listen();
  try {
    const getRes = await fetch(`${info.origin}/api/settings`);
    assert.equal(getRes.status, 200);
    const initial = await getRes.json();
    assert.equal(initial.aiFixer.mode, "copy");

    const postRes = await fetch(`${info.origin}/api/settings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        aiFixer: {
          mode: "cli",
          cli: { tool: "codex", permission: "readonly", model: "", timeoutSec: 180 },
        },
        inbox: { forwardPolicy: "error-only" },
      }),
    });
    assert.equal(postRes.status, 200);
    const saved = await postRes.json();
    assert.equal(saved.aiFixer.mode, "cli");
    assert.equal(saved.aiFixerMeta.shortTag, "CLI");
    assert.equal(saved.forwardPolicy, "error-only");

    // Verify persisted in config.yaml and reflected on /api/overview
    const ov = await fetch(`${info.origin}/api/overview`).then((r) => r.json());
    assert.equal(ov.host.aiFixerMode, "cli");
    assert.equal(ov.host.aiFixerShortTag, "CLI");
    assert.equal(ov.host.inboxForwardPolicy, "error-only");

    // Test copy channel test endpoint
    const testCopy = await fetch(`${info.origin}/api/settings/test`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ aiFixer: { mode: "copy" } }),
    }).then((r) => r.json());
    assert.equal(testCopy.ok, true);
  } finally {
    await srv.close();
    fs.rmSync(root, { recursive: true, force: true });
  }
});
