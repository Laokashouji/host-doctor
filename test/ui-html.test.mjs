import assert from "node:assert/strict";
import test from "node:test";
import vm from "node:vm";
import { renderConsoleHtml } from "../src/ui-html.mjs";

test("console HTML inline script has valid JS syntax, minimal layout, and actionable buildAiPrompt", () => {
  const html = renderConsoleHtml({ authEnabled: true });
  const match = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(match, "inline script block should exist");
  const scriptSrc = match[1];

  // Validate syntax cleanly (catches broken template escapes)
  assert.doesNotThrow(() => new Function(scriptSrc));

  // Extract buildAiPrompt and run it in an isolated VM context
  const fnMatch = scriptSrc.match(/function buildAiPrompt\([\s\S]*?\n\}/);
  assert.ok(fnMatch, "buildAiPrompt function should exist");
  const ctx = vm.createContext({});
  vm.runInContext(fnMatch[0], ctx);

  const prompt = ctx.buildAiPrompt(
    [
      {
        header: "[异常 · 仓库漂移] work-agent-config 1 处未提交改动",
        details: ["来源插件：git-watch", "详情：M sync.sh"],
      },
      {
        header: "[服务 · systemd · error] demo.service",
        details: ["监听：127.0.0.1:8803 (local)", "说明：测试服务"],
      },
    ],
    "先核实再修复",
    { name: "demo-host", publicHost: "10.0.0.2" }
  );

  assert.match(prompt, /宿主机 `demo-host`，10\.0\.0\.2/);
  assert.match(prompt, /发现的 2 项问题/);
  assert.match(prompt, /补充要求：先核实再修复/);
  assert.match(prompt, /1\. \[异常 · 仓库漂移\] work-agent-config/);
  assert.match(prompt, /2\. \[服务 · systemd · error\] demo\.service/);
  assert.match(prompt, /host-doctor check --json/);
  assert.ok(prompt.includes("\n\n1. "), "newlines should be real line breaks, not literal backslash-n");

  // Regression guards: no stopPropagation swallowing, no iframes, no decorative ring gauges, real /api/ai/fix + history + inbox dispatch
  assert.ok(!html.includes('onclick="event.stopPropagation()"'), "modal-box must not swallow delegated clicks");
  assert.ok(!html.includes("<iframe"), "console should not embed iframes");
  assert.ok(!html.includes("gauge-svg"), "minimal console should not render decorative SVG ring gauges");
  assert.ok(scriptSrc.includes('"/api/ai/fix"'), "UI should call /api/ai/fix for one-click AI troubleshooting");
  assert.ok(scriptSrc.includes('"/api/schedules/history?id="'), "UI should fetch per-task execution history");
  assert.ok(scriptSrc.includes('"/api/schedules/order"'), "UI should persist schedule pin/order changes");
  assert.ok(scriptSrc.includes('"/api/inbox/read"'), "UI should support inbox read state");
  assert.ok(scriptSrc.includes('"/api/settings"'), "UI should integrate Settings configuration endpoints");
  assert.ok(scriptSrc.includes('"/api/events"'), "UI should subscribe to SSE events for background fixes");
  assert.ok(scriptSrc.includes('"/api/ai/fix/sync"'), "UI should support syncing Paseo fix summaries");
  assert.ok(html.includes("展开结果"), "UI should allow expanding recent fix session results");
  assert.ok(html.includes("执行时间流"), "Automations view should include chronological execution timeline");
  assert.ok(!/(让\s*Gemini|交给\s*Gemini|问\s*Gemini)/.test(html), "UI must not hardcode specific AI model labels on troubleshoot buttons");
});
