import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { listReports, loadConfig, saveConfig } from "../src/config.mjs";
import { getPaths } from "../src/paths.mjs";
import { runCheckup } from "../src/runner.mjs";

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
