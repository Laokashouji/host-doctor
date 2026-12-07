import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { loadCustomPlugins } from "../config.mjs";
import { forksyncPlugin } from "./forksync.mjs";
import { gitWatchPlugin } from "./git-watch.mjs";
import { hostMetricsPlugin } from "./host-metrics.mjs";
import { schedulesPlugin } from "./schedules.mjs";
import { servicesPlugin } from "./services.mjs";

const execFileAsync = promisify(execFile);

export const BUILTIN_PLUGINS = [
  hostMetricsPlugin,
  servicesPlugin,
  schedulesPlugin,
  forksyncPlugin,
  gitWatchPlugin,
];

export async function runCustomScriptPlugin(plugin) {
  const started = Date.now();
  if (plugin.parseError) {
    return {
      pluginId: plugin.id,
      name: plugin.name,
      kind: "script",
      status: "error",
      summary: `插件配置解析失败: ${plugin.parseError}`,
      issues: [{ severity: "error", category: plugin.name, title: "插件 YAML 解析失败", detail: plugin.parseError }],
      data: {},
      checkedAt: new Date().toISOString(),
      durationMs: Date.now() - started,
    };
  }
  const cmd = Array.isArray(plugin.check?.command) ? plugin.check.command : [];
  if (cmd.length === 0) {
    return {
      pluginId: plugin.id,
      name: plugin.name,
      kind: "script",
      status: "ok",
      summary: "仅挂载页面/快捷动作（无检查脚本）",
      issues: [],
      data: {},
      checkedAt: new Date().toISOString(),
      durationMs: Date.now() - started,
    };
  }

  try {
    const { stdout } = await execFileAsync(cmd[0], cmd.slice(1), {
      timeout: (plugin.check?.timeoutSec || 30) * 1000,
      maxBuffer: 4 * 1024 * 1024,
      env: { ...process.env, NODE_NO_WARNINGS: "1", ...(plugin.check?.env || {}) },
    });
    const parsed = JSON.parse(stdout.trim());
    const status = ["ok", "warn", "error"].includes(parsed.status) ? parsed.status : "ok";
    const issues = Array.isArray(parsed.issues) ? parsed.issues : [];
    return {
      pluginId: plugin.id,
      name: plugin.name,
      kind: "script",
      status,
      summary: String(parsed.summary || (status === "ok" ? "正常" : "需关注")),
      issues,
      data: parsed.data && typeof parsed.data === "object" ? parsed.data : parsed,
      checkedAt: new Date().toISOString(),
      durationMs: Date.now() - started,
    };
  } catch (err) {
    const msg = String(err.stderr || err.message || err).trim().slice(0, 220);
    return {
      pluginId: plugin.id,
      name: plugin.name,
      kind: "script",
      status: "error",
      summary: `检查脚本执行失败: ${msg}`,
      issues: [{ severity: "error", category: plugin.name, title: `${plugin.name} 脚本失败`, detail: msg }],
      data: {},
      checkedAt: new Date().toISOString(),
      durationMs: Date.now() - started,
    };
  }
}

export function listAllPluginDescriptors({ config, paths }) {
  const disabledSet = new Set(config.plugins?.disabled || []);
  const custom = loadCustomPlugins(paths);
  const customIds = new Set(custom.map((c) => c.id));

  const descriptors = [];
  for (const bp of BUILTIN_PLUGINS) {
    if (customIds.has(bp.id)) continue; // Local override wins
    descriptors.push({
      id: bp.id,
      name: bp.name,
      description: bp.description,
      layer: bp.layer,
      checkKind: bp.checkKind,
      tab: bp.tab || null,
      enabled: !disabledSet.has(bp.id),
      builtin: true,
      impl: bp,
    });
  }
  for (const cp of custom) {
    const checkKind = cp.check?.kind === "ai" ? "ai" : "script";
    descriptors.push({
      id: cp.id,
      name: cp.name,
      description: cp.description,
      layer: checkKind === "ai" ? "local-ai" : "local",
      checkKind,
      tab: cp.tab && cp.tab.label ? { id: cp.id, label: String(cp.tab.label), kind: cp.tab.kind || "cards" } : null,
      enabled: cp.enabled !== false && !disabledSet.has(cp.id),
      builtin: false,
      manifest: cp,
    });
  }
  return descriptors;
}
