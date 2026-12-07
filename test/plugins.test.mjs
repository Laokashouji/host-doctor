import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { cronToHuman } from "../src/cron-human.mjs";
import { loadConfig } from "../src/config.mjs";
import { getPaths } from "../src/paths.mjs";
import { describeGitChanges } from "../src/plugins/git-watch.mjs";
import { formatShortTime, parseCrontab, schedulesPlugin } from "../src/plugins/schedules.mjs";
import { parseSsListening } from "../src/plugins/services.mjs";

test("cronToHuman translates common cron and Paseo cadence strings", () => {
  assert.equal(cronToHuman("10 9 * * *"), "每天 09:10");
  assert.equal(cronToHuman("30 9 * * 1-5"), "工作日 09:30");
  assert.equal(cronToHuman("0 9 6 1,3,5,7,9,11 *"), "单月 6 日 09:00");
  assert.equal(cronToHuman("*/15 * * * *"), "每 15 分钟");
  assert.equal(cronToHuman("cron:35 9 * * 1 (Asia/Shanghai)"), "每周一 09:35");
});

test("parseCrontab collapses multi-slot blocks, applies aliases, and preserves wall-clock CST times", () => {
  const sample = `
40 6 * * * /bin/bash /data/canteen-menu/cron-daily.sh
# >>> demo-release >>>
PATH=/usr/bin
30 9 * * 1-5 python3 /tmp/sched.py tick --slot 09:30
0 16 * * 1-5 python3 /tmp/sched.py tick --slot 16:00
55 9 * * 6,0 python3 /tmp/sched.py tick --slot 09:55
# <<< demo-release <<<
`;
  const items = parseCrontab(sample, { "demo-release": "发版节点调度" });
  assert.equal(items.length, 2);
  assert.equal(items[0].name, "canteen-menu / cron-daily.sh");
  assert.equal(items[0].cadenceHuman, "每天 06:40");
  assert.equal(items[1].name, "发版节点调度");
  assert.match(items[1].cadenceHuman, /工作日 2 次/);
  assert.match(items[1].cadenceHuman, /周末 1 次/);

  // Wall-clock CST timestamps must NOT shift by +14h as US Central Time
  assert.equal(formatShortTime("Tue 2026-12-08 08:30:00 CST"), "12-08 08:30");
});

test("describeGitChanges produces natural Chinese summary instead of raw git porcelain codes", () => {
  const numstat = new Map([["sync.sh", { add: 5, del: 2 }]]);
  const res = describeGitChanges({
    statusLines: [" M sync.sh"],
    numstatMap: numstat,
    branch: "master",
    ahead: 0,
    behind: 0,
  });
  assert.equal(res.titleSuffix, "有 1 个文件变动尚未提交");
  assert.match(res.detail, /已修改 sync\.sh（新增 5 行、删除 2 行）/);
  assert.ok(!res.detail.includes("M sync.sh"));
});

test("parseSsListening detects wildcard exposed vs loopback listeners", () => {
  const sample = `
State  Recv-Q Send-Q Local Address:Port Peer Address:Port Process
LISTEN 0 511 127.0.0.1:4789 0.0.0.0:* users:(("node",pid=101,fd=20))
LISTEN 0 5   0.0.0.0:56467  0.0.0.0:* users:(("python3",pid=202,fd=3))
`;
  const list = parseSsListening(sample);
  assert.equal(list.length, 2);
  assert.equal(list[0].isLoopback, true);
  assert.equal(list[0].port, 4789);
  assert.equal(list[1].isWildcard, true);
  assert.equal(list[1].pid, 202);
});

test("schedulesPlugin merges external command source into unified schedule list", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "host-doctor-sched-"));
  const paths = getPaths({ configDir: path.join(root, "cfg"), stateDir: path.join(root, "state") });
  const scriptPath = path.join(root, "mock-source.mjs");
  fs.writeFileSync(
    scriptPath,
    `console.log(JSON.stringify([
      { id: "m1", name: "Daily Alarm Digest", schedule: "30 9 * * *", status: "ok", summary: "ok" },
      { id: "m2", name: "Broken Task", schedule: "0 8 * * *", status: "error", summary: "timeout 504" }
    ]));\n`
  );

  try {
    const config = loadConfig(paths);
    config.schedules.disabledSources = ["cron", "systemd", "launchd", "paseo"];
    config.schedules.sources = [
      { id: "custom-mew", label: "Custom Platform", command: [process.execPath, scriptPath] },
    ];
    const res = await schedulesPlugin.check({ config, paths });
    assert.equal(res.status, "error");
    assert.equal(res.data.items.length, 2);
    assert.equal(res.data.items[0].cadenceHuman, "每天 09:30");
    assert.equal(res.issues.length, 1);
    assert.match(res.issues[0].title, /Broken Task/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
