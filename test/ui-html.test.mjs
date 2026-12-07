import assert from "node:assert/strict";
import test from "node:test";
import vm from "node:vm";
import { renderConsoleHtml } from "../src/ui-html.mjs";

test("console HTML inline script has valid JS syntax and buildAiPrompt outputs actionable Markdown", () => {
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
        kind: "异常",
        header: "[异常 · 仓库漂移] work-agent-config 1 处未提交改动",
        details: ["来源插件：git-watch", "详情：M sync.sh"],
      },
      {
        kind: "服务",
        header: "[服务 · systemd · running] demo.service",
        details: ["监听：127.0.0.1:8803 (local)", "说明：测试服务"],
      },
    ],
    "确认无用就归档清理",
    { name: "demo-host", publicHost: "10.0.0.2" }
  );

  assert.match(prompt, /宿主机 `demo-host`，10\.0\.0\.2/);
  assert.match(prompt, /选中的 2 项内容/);
  assert.match(prompt, /补充要求：确认无用就归档清理/);
  assert.match(prompt, /1\. \[异常 · 仓库漂移\] work-agent-config/);
  assert.match(prompt, /2\. \[服务 · systemd · running\] demo\.service/);
  assert.match(prompt, /host-doctor check --json/);
  assert.ok(prompt.includes("\n\n1. "), "newlines should be real line breaks, not literal backslash-n");

  // Ensure modal boxes do not swallow click bubbling & no iframe embedding
  assert.ok(!html.includes('onclick="event.stopPropagation()"'), "modal-box must not swallow delegated clicks");
  assert.ok(!html.includes("<iframe"), "console should use native plugin tabs or new-tab links, not iframes");

  // Validate natural-language AI request prompt builder
  const reqFnMatch = scriptSrc.match(/function buildNaturalAiRequestPrompt\([\s\S]*?\n\}/);
  assert.ok(reqFnMatch, "buildNaturalAiRequestPrompt should exist");
  vm.runInContext(reqFnMatch[0], ctx);
  const reqPrompt = ctx.buildNaturalAiRequestPrompt("把本机 5173 端口暴露给 MacBook 用 2 小时", { name: "demo-host", publicHost: "10.0.0.2", port: 4700 });
  assert.match(reqPrompt, /5173 端口暴露给 MacBook/);
  assert.match(reqPrompt, /routes\.yaml/);
});
