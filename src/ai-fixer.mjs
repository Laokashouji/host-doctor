import { execFile, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { ensureDir, expandHome, getPaths } from "./paths.mjs";

const execFileAsync = promisify(execFile);

export const CLI_TOOL_PRESETS = [
  { id: "codex", bin: "codex", label: "Codex CLI" },
  { id: "claude", bin: "claude", label: "Claude Code" },
  { id: "agy", bin: "agy", label: "Antigravity CLI" },
  { id: "gemini", bin: "gemini", label: "Gemini CLI" },
];

function cleanEnv(extra = {}) {
  const noProxy = [process.env.NO_PROXY, "localhost", "127.0.0.1", "::1"].filter(Boolean).join(",");
  return {
    ...process.env,
    NODE_NO_WARNINGS: "1",
    NO_PROXY: noProxy,
    no_proxy: noProxy,
    ...(extra || {}),
  };
}

async function runQuiet(cmd, args, { timeout = 4000, env } = {}) {
  try {
    const { stdout, stderr } = await execFileAsync(cmd, args, {
      timeout,
      maxBuffer: 2 * 1024 * 1024,
      env: cleanEnv(env),
    });
    return { ok: true, stdout: String(stdout || ""), stderr: String(stderr || "") };
  } catch (err) {
    return {
      ok: false,
      stdout: String(err.stdout || ""),
      stderr: String(err.stderr || err.message || ""),
    };
  }
}

function parseJsonLoose(raw) {
  const s = String(raw || "").trim();
  if (!s) return null;
  try {
    return JSON.parse(s);
  } catch {}
  const firstArr = s.indexOf("[");
  const firstObj = s.indexOf("{");
  const start =
    firstArr >= 0 && (firstObj === -1 || firstArr < firstObj) ? firstArr : firstObj;
  if (start === -1) return null;
  const end = s[start] === "[" ? s.lastIndexOf("]") : s.lastIndexOf("}");
  if (end <= start) return null;
  try {
    return JSON.parse(s.slice(start, end + 1));
  } catch {
    return null;
  }
}

export function splitShellArgs(input) {
  if (Array.isArray(input)) return input.map((x) => String(x)).filter(Boolean);
  const s = String(input || "").trim();
  if (!s) return [];
  const args = [];
  let cur = "";
  let quote = "";
  for (let i = 0; i < s.length; i += 1) {
    const ch = s[i];
    if (quote) {
      if (ch === "\\" && quote === '"' && i + 1 < s.length) {
        cur += s[++i];
      } else if (ch === quote) {
        quote = "";
      } else {
        cur += ch;
      }
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (/\s/.test(ch)) {
      if (cur) {
        args.push(cur);
        cur = "";
      }
    } else {
      cur += ch;
    }
  }
  if (cur) args.push(cur);
  return args;
}

function extractOriginAndServerId(webBaseUrl) {
  const raw = String(webBaseUrl || "").trim();
  if (!raw) return { origin: "", serverId: "", openMode: "" };
  try {
    const u = new URL(raw);
    if (u.protocol === "paseo:" && u.hostname === "h") {
      const seg = u.pathname.split("/").filter(Boolean)[0] || "";
      return { origin: "", serverId: decodeURIComponent(seg), openMode: "desktop" };
    }
    const m = u.pathname.match(/\/h\/([^/]+)/);
    return { origin: u.origin, serverId: m ? decodeURIComponent(m[1]) : "", openMode: "" };
  } catch {
    return { origin: "", serverId: "", openMode: "" };
  }
}

export function buildPaseoAgentUrl({ openMode = "desktop", webOrigin = "", serverId = "", agentId = "" }) {
  const sid = String(serverId || "").trim();
  const aid = String(agentId || "").trim();
  if (openMode === "web") {
    const base = String(webOrigin || "https://app.paseo.sh").trim().replace(/\/$/, "");
    if (sid && aid) return `${base}/h/${encodeURIComponent(sid)}/agent/${encodeURIComponent(aid)}`;
    return `${base}/`;
  }
  // Official Paseo Desktop deep-link format: paseo://h/<serverId>/agent/<agentId>
  if (sid && aid) {
    return `paseo://h/${encodeURIComponent(sid)}/agent/${encodeURIComponent(aid)}`;
  }
  const fallback = String(webOrigin || "https://app.paseo.sh").trim().replace(/\/$/, "");
  return `${fallback}/`;
}

export function normalizeAiFixerConfig(config = {}) {
  const raw = config?.aiFixer || {};
  const legacyCmd = Array.isArray(raw.command) ? raw.command.filter(Boolean) : [];
  const inferredMode =
    ["paseo", "cli", "custom", "copy"].includes(raw.mode)
      ? raw.mode
      : legacyCmd.length > 0
        ? "custom"
        : "copy";

  const fromSched = extractOriginAndServerId(config?.schedules?.paseo?.webBaseUrl);
  const paseoRaw = raw.paseo || {};
  const cliRaw = raw.cli || {};
  const customRaw = raw.custom || {};
  const copyRaw = raw.copy || {};

  const customCmdStr =
    typeof customRaw.command === "string" && customRaw.command.trim()
      ? customRaw.command.trim()
      : Array.isArray(customRaw.command) && customRaw.command.length
        ? customRaw.command.join(" ")
        : legacyCmd.join(" ");

  return {
    mode: inferredMode,
    label: String(raw.label || ""),
    timeoutSec: Number(raw.timeoutSec) || 300,
    env: raw.env && typeof raw.env === "object" ? raw.env : {},
    command: legacyCmd,
    paseo: {
      provider: String(paseoRaw.provider || ""),
      model: String(paseoRaw.model || ""),
      thinking: String(paseoRaw.thinking || ""),
      permission: ["safe-fix", "readonly", "ask"].includes(paseoRaw.permission) ? paseoRaw.permission : "safe-fix",
      mode: String(paseoRaw.mode || ""),
      workspaceId: String(paseoRaw.workspaceId || ""),
      cwd: String(paseoRaw.cwd || ""),
      openMode: paseoRaw.openMode === "web" ? "web" : "desktop",
      webOrigin: String(paseoRaw.webOrigin || fromSched.origin || ""),
      serverId: String(paseoRaw.serverId || fromSched.serverId || ""),
    },
    cli: {
      tool: CLI_TOOL_PRESETS.some((p) => p.id === cliRaw.tool) ? cliRaw.tool : "codex",
      permission: cliRaw.permission === "readonly" ? "readonly" : "safe-fix",
      model: String(cliRaw.model || ""),
      cwd: String(cliRaw.cwd || ""),
      timeoutSec: Number(cliRaw.timeoutSec || raw.timeoutSec) || 300,
    },
    custom: {
      command: customCmdStr,
      timeoutSec: Number(customRaw.timeoutSec || raw.timeoutSec) || 300,
    },
    copy: {
      withContext: copyRaw.withContext !== false,
    },
  };
}

export function describeAiFixer(aiFixerNorm) {
  const cfg = aiFixerNorm || {};
  if (cfg.mode === "paseo") {
    const prov = cfg.paseo?.provider || "默认 Provider";
    const model = cfg.paseo?.model ? ` / ${cfg.paseo.model}` : "";
    return {
      shortTag: "Paseo",
      summary: `Paseo · ${prov}${model}`,
      configured: true,
    };
  }
  if (cfg.mode === "cli") {
    const preset = CLI_TOOL_PRESETS.find((p) => p.id === cfg.cli?.tool) || CLI_TOOL_PRESETS[0];
    const model = cfg.cli?.model ? ` (${cfg.cli.model})` : "";
    return {
      shortTag: "CLI",
      summary: `本机 CLI · ${preset.label}${model}`,
      configured: true,
    };
  }
  if (cfg.mode === "custom") {
    const parts = splitShellArgs(cfg.custom?.command || cfg.command);
    const base = parts[0] ? path.basename(parts[0]) : "";
    return {
      shortTag: "自定义",
      summary: cfg.label || (base ? `自定义脚本 · ${base}` : "自定义脚本（未填写路径）"),
      configured: parts.length > 0,
    };
  }
  return {
    shortTag: "复制",
    summary: "仅复制排查指令",
    configured: false,
  };
}

export function resolvePaseoModeFlag(provider, permission, explicitMode = "") {
  if (explicitMode && explicitMode.trim()) return explicitMode.trim();
  const prov = String(provider || "").toLowerCase();
  if (prov.startsWith("antigravity")) {
    if (permission === "readonly") return "plan";
    if (permission === "ask") return "default";
    return "full-access";
  }
  if (prov.startsWith("codex")) {
    if (permission === "readonly") return "default";
    if (permission === "ask") return "auto-review";
    return "full-access";
  }
  if (prov.startsWith("claude")) {
    if (permission === "readonly") return "plan";
    if (permission === "ask") return "default";
    return "auto";
  }
  if (prov === "opencode") {
    return permission === "readonly" ? "plan" : "build";
  }
  if (permission === "readonly") return "plan";
  return "";
}

export function buildCliFixCommand(cliCfg, { outputFile = "$OUTPUT_FILE" } = {}) {
  const tool = cliCfg?.tool || "codex";
  const readonly = cliCfg?.permission === "readonly";
  const model = String(cliCfg?.model || "").trim();

  if (tool === "codex") {
    const args = [
      "exec",
      "-s",
      readonly ? "read-only" : "workspace-write",
      "--skip-git-repo-check",
      "--ephemeral",
      "-o",
      outputFile,
    ];
    if (model) args.push("-m", model);
    return { bin: "codex", args, preview: `codex ${args.join(" ")}` };
  }
  if (tool === "claude") {
    const args = ["-p", "--permission-mode", readonly ? "plan" : "acceptEdits"];
    if (model) args.push("--model", model);
    return { bin: "claude", args, preview: `claude ${args.join(" ")}` };
  }
  if (tool === "agy") {
    const args = ["-p", "--mode", readonly ? "plan" : "accept-edits"];
    if (model) args.push("--model", model);
    return { bin: "agy", args, preview: `agy ${args.join(" ")}` };
  }
  if (tool === "gemini") {
    const args = ["-p", ""];
    if (!readonly) args.push("--yolo");
    if (model) args.push("-m", model);
    return { bin: "gemini", args, preview: `gemini ${args.filter(Boolean).join(" ")}` };
  }
  return { bin: tool, args: [], preview: tool };
}

function parseVersionLine(raw) {
  const first = String(raw || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => l && !l.startsWith("(node:") && !l.startsWith("(Use `node"));
  if (!first) return "";
  const m = first.match(/\d+\.\d+\.\d+[A-Za-z0-9._-]*/);
  return m ? m[0] : first.slice(0, 28);
}

export async function probePaseoModels(provider) {
  if (!provider) return [];
  const res = await runQuiet("paseo", ["provider", "models", provider, "--json"], { timeout: 6000 });
  if (!res.ok) return [];
  const parsed = parseJsonLoose(res.stdout);
  if (!Array.isArray(parsed)) return [];
  return parsed
    .filter((m) => m && (m.id || m.model))
    .map((m) => ({
      id: String(m.id || m.model),
      label: String(m.model || m.id),
      defaultThinking: String(m.defaultThinkingOptionId || ""),
    }));
}

export async function probeLocalAiEnvironment({ config = {} } = {}) {
  const norm = normalizeAiFixerConfig(config);

  const [paseoWhich, cliResults] = await Promise.all([
    runQuiet("sh", ["-c", "command -v paseo"], { timeout: 2500 }),
    Promise.all(
      CLI_TOOL_PRESETS.map(async (preset) => {
        const w = await runQuiet("sh", ["-c", `command -v ${preset.bin}`], { timeout: 2500 });
        const binPath = w.ok ? w.stdout.trim() : "";
        let version = "";
        if (binPath) {
          const v = await runQuiet(preset.bin, ["--version"], { timeout: 3000 });
          version = parseVersionLine(v.stdout || v.stderr);
        }
        return {
          id: preset.id,
          bin: preset.bin,
          label: preset.label,
          installed: Boolean(binPath),
          path: binPath,
          version: version || (binPath ? "已安装" : "未安装"),
        };
      })
    ),
  ]);

  const paseoInstalled = paseoWhich.ok && paseoWhich.stdout.trim().length > 0;
  const paseo = {
    installed: paseoInstalled,
    online: false,
    serverId: norm.paseo.serverId || "",
    listen: "",
    version: "",
    providers: [],
    workspaces: [],
    modelsByProvider: {},
  };

  if (paseoInstalled) {
    const [statusRes, provRes, wsRes] = await Promise.all([
      runQuiet("paseo", ["status", "--json"], { timeout: 4500 }),
      runQuiet("paseo", ["provider", "ls", "--json"], { timeout: 4500 }),
      runQuiet("paseo", ["workspace", "ls", "--json"], { timeout: 4500 }),
    ]);

    const statusObj = parseJsonLoose(statusRes.stdout);
    if (statusObj && typeof statusObj === "object") {
      paseo.online = statusObj.localDaemon === "running";
      if (statusObj.serverId) paseo.serverId = String(statusObj.serverId);
      if (statusObj.listen) paseo.listen = String(statusObj.listen);
      if (statusObj.daemonVersion) paseo.version = String(statusObj.daemonVersion);
    }

    const provList = parseJsonLoose(provRes.stdout);
    if (Array.isArray(provList)) {
      paseo.providers = provList
        .filter((p) => p && p.provider)
        .map((p) => ({
          id: String(p.provider),
          label: String(p.label || p.provider),
          available: String(p.status || "").toLowerCase() === "available" && String(p.enabled || "").toLowerCase() !== "disabled",
          defaultMode: String(p.defaultMode || ""),
        }));
    }

    const wsList = parseJsonLoose(wsRes.stdout);
    if (Array.isArray(wsList)) {
      paseo.workspaces = wsList
        .filter((w) => w && w.workspaceId && !w.background)
        .slice(0, 30)
        .map((w) => ({
          id: String(w.workspaceId),
          name: String(w.name || w.project || w.workspaceId),
          project: String(w.project || ""),
          cwd: String(w.cwd || ""),
        }));
    }

    const targetProv =
      norm.paseo.provider ||
      paseo.providers.find((p) => p.available)?.id ||
      "";
    if (targetProv && paseo.online) {
      paseo.modelsByProvider[targetProv] = await probePaseoModels(targetProv);
    }
  }

  return {
    probedAt: new Date().toISOString(),
    paseo,
    clis: cliResults,
  };
}

export async function testAiFixerChannel({ draft, config = {} }) {
  const started = Date.now();
  const merged = normalizeAiFixerConfig({ ...config, aiFixer: draft || config.aiFixer });

  if (merged.mode === "copy") {
    return { ok: true, mode: "copy", message: "仅复制指令模式就绪（无需外部依赖）", durationMs: Date.now() - started };
  }

  if (merged.mode === "paseo") {
    const w = await runQuiet("sh", ["-c", "command -v paseo"], { timeout: 2500 });
    if (!w.ok || !w.stdout.trim()) {
      return { ok: false, mode: "paseo", message: "未在 PATH 中检测到 paseo 命令" };
    }
    const statusRes = await runQuiet("paseo", ["status", "--json"], { timeout: 4500 });
    const st = parseJsonLoose(statusRes.stdout);
    if (!st || st.localDaemon !== "running") {
      return { ok: false, mode: "paseo", message: "Paseo Daemon 未运行，请先启动 paseo 服务" };
    }
    const provRes = await runQuiet("paseo", ["provider", "ls", "--json"], { timeout: 4500 });
    const provs = parseJsonLoose(provRes.stdout) || [];
    if (merged.paseo.provider) {
      const hit = provs.find((p) => p.provider === merged.paseo.provider);
      if (!hit) {
        return { ok: false, mode: "paseo", message: `未找到 Provider：${merged.paseo.provider}` };
      }
      if (String(hit.status || "").toLowerCase() !== "available") {
        return { ok: false, mode: "paseo", message: `Provider ${merged.paseo.provider} 当前不可用（${hit.status}）` };
      }
    }
    const elapsed = Date.now() - started;
    const label = merged.paseo.provider
      ? `${merged.paseo.provider}${merged.paseo.model ? ` / ${merged.paseo.model}` : ""}`
      : "默认 Provider";
    return { ok: true, mode: "paseo", message: `Paseo 在线，${label} 可用（${elapsed}ms）`, durationMs: elapsed };
  }

  if (merged.mode === "cli") {
    const preset = CLI_TOOL_PRESETS.find((p) => p.id === merged.cli.tool) || CLI_TOOL_PRESETS[0];
    const w = await runQuiet("sh", ["-c", `command -v ${preset.bin}`], { timeout: 2500 });
    if (!w.ok || !w.stdout.trim()) {
      return { ok: false, mode: "cli", message: `未在 PATH 中找到 ${preset.bin} 命令` };
    }
    const v = await runQuiet(preset.bin, ["--version"], { timeout: 3000 });
    const ver = parseVersionLine(v.stdout || v.stderr);
    const cwd = merged.cli.cwd ? expandHome(merged.cli.cwd) : os.homedir();
    if (cwd && !fs.existsSync(cwd)) {
      return { ok: false, mode: "cli", message: `工作目录不存在：${cwd}` };
    }
    return {
      ok: true,
      mode: "cli",
      message: `${preset.label}${ver ? ` v${ver}` : ""} 可执行，工作目录正常`,
      durationMs: Date.now() - started,
    };
  }

  if (merged.mode === "custom") {
    const parts = splitShellArgs(merged.custom.command || merged.command);
    if (parts.length === 0) {
      return { ok: false, mode: "custom", message: "请先填写脚本或命令路径" };
    }
    const bin = expandHome(parts[0]);
    if (bin.includes("/") || bin.startsWith(".")) {
      if (!fs.existsSync(bin)) {
        return { ok: false, mode: "custom", message: `脚本不存在：${bin}` };
      }
      try {
        fs.accessSync(bin, fs.constants.X_OK);
      } catch {
        return { ok: false, mode: "custom", message: `脚本缺少可执行权限：${bin}` };
      }
      return { ok: true, mode: "custom", message: `脚本存在且具备可执行权限：${path.basename(bin)}`, durationMs: Date.now() - started };
    }
    const w = await runQuiet("sh", ["-c", `command -v ${bin}`], { timeout: 2500 });
    if (!w.ok || !w.stdout.trim()) {
      return { ok: false, mode: "custom", message: `命令不在 PATH 中：${bin}` };
    }
    return { ok: true, mode: "custom", message: `命令可用：${w.stdout.trim()}`, durationMs: Date.now() - started };
  }

  return { ok: false, mode: merged.mode, message: "未知的排查模式" };
}

async function runPaseoDispatch({ norm, config, title, prompt, publicHost }) {
  const p = norm.paseo;
  const args = ["run", "--no-wait", "--json", "--title", title || "host-doctor 问题排查"];
  if (p.workspaceId) args.push("--workspace", p.workspaceId);
  if (p.cwd) args.push("--cwd", expandHome(p.cwd));
  if (p.provider) args.push("--provider", p.provider);
  if (p.model) args.push("--model", p.model);
  if (p.thinking) args.push("--thinking", p.thinking);
  const modeFlag = resolvePaseoModeFlag(p.provider, p.permission, p.mode);
  if (modeFlag) args.push("--mode", modeFlag);
  args.push(prompt);

  const res = await runQuiet("paseo", args, {
    timeout: Math.max(15000, Math.min(90000, (Number(norm.timeoutSec) || 45) * 1000)),
    env: norm.env,
  });
  if (!res.ok) {
    throw new Error(`Paseo 启动失败: ${(res.stderr || res.stdout).trim().slice(0, 280)}`);
  }
  const parsed = parseJsonLoose(res.stdout);
  const agentId = String(parsed?.agentId || parsed?.id || "");
  if (!agentId) {
    throw new Error(`Paseo 返回缺少 agentId: ${res.stdout.trim().slice(0, 200)}`);
  }

  let serverId = p.serverId;
  if (!serverId) {
    const stRes = await runQuiet("paseo", ["status", "--json"], { timeout: 3000 });
    const st = parseJsonLoose(stRes.stdout);
    if (st?.serverId) serverId = String(st.serverId);
  }
  const url = buildPaseoAgentUrl({
    openMode: p.openMode || "desktop",
    webOrigin: p.webOrigin,
    serverId,
    agentId,
  });

  return {
    sessionId: agentId,
    url,
    title: String(parsed?.title || title || "问题排查"),
    status: "running",
    mode: "paseo",
    channel: describeAiFixer(norm).summary,
    message: p.openMode === "web" ? "已在 Paseo 中拉起排查会话" : "已在 Paseo 中拉起排查会话（点击打开 Paseo 客户端）",
  };
}

function runCommandWithPrompt({ cmd, prompt, title, target, timeoutSec, env, cwd, paths }) {
  ensureDir(paths.stateDir);
  const runId = `${Date.now()}-${process.pid}-${Math.random().toString(16).slice(2, 6)}`;
  const promptFile = path.join(os.tmpdir(), `host-doctor-fix-prompt-${runId}.md`);
  const outputFile = path.join(os.tmpdir(), `host-doctor-fix-output-${runId}.txt`);
  fs.writeFileSync(promptFile, prompt, "utf8");

  const resolvedCmd = cmd.map((arg, idx) => {
    if (idx === 0) return expandHome(arg);
    if (arg === "$OUTPUT_FILE") return outputFile;
    if (arg === "$PROMPT_FILE") return promptFile;
    return arg;
  });

  return new Promise((resolve, reject) => {
    const child = spawn(resolvedCmd[0], resolvedCmd.slice(1), {
      cwd: cwd ? expandHome(cwd) : undefined,
      env: cleanEnv({
        ...(env || {}),
        HOST_DOCTOR_PROMPT_FILE: promptFile,
        HOST_DOCTOR_OUTPUT_FILE: outputFile,
        HOST_DOCTOR_FIX_TITLE: String(title || "host-doctor 问题排查"),
        HOST_DOCTOR_FIX_TARGET: String(target || ""),
      }),
      stdio: ["pipe", "pipe", "pipe"],
    });
    let out = "";
    let err = "";
    const timeoutMs = (Number(timeoutSec) || 300) * 1000;
    const timer = setTimeout(() => {
      try {
        child.kill("SIGTERM");
      } catch {}
      cleanup();
      reject(new Error(`排查执行超时（${Math.round(timeoutMs / 1000)}s）`));
    }, timeoutMs);

    function cleanup() {
      try {
        fs.unlinkSync(promptFile);
      } catch {}
      try {
        fs.unlinkSync(outputFile);
      } catch {}
    }

    child.stdout.on("data", (d) => {
      out += d.toString("utf8");
    });
    child.stderr.on("data", (d) => {
      err += d.toString("utf8");
    });
    child.on("error", (e) => {
      clearTimeout(timer);
      cleanup();
      reject(e);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      let fileOut = "";
      try {
        if (fs.existsSync(outputFile) && fs.statSync(outputFile).size > 0) {
          fileOut = fs.readFileSync(outputFile, "utf8");
        }
      } catch {}
      cleanup();
      if (code !== 0) {
        reject(new Error(`退出码 ${code}: ${(err || out || fileOut).trim().slice(0, 400)}`));
        return;
      }
      resolve({ raw: (fileOut || out || "").trim(), stderr: err.trim() });
    });
    child.stdin.write(prompt);
    child.stdin.end();
  });
}

export async function executeAiFix({ config, title = "", prompt = "", target = "", publicHost = "", paths = getPaths() }) {
  const norm = normalizeAiFixerConfig(config);
  const cleanPrompt = String(prompt || "").trim();
  if (!cleanPrompt) throw new Error("缺少排查说明（prompt）");

  if (norm.mode === "copy") {
    return {
      sessionId: `copy-${Date.now()}`,
      url: "",
      title: title || "排查指令",
      status: "done",
      mode: "copy",
      channel: describeAiFixer(norm).summary,
      message: "当前配置为仅复制指令模式",
      output: cleanPrompt,
    };
  }

  if (norm.mode === "paseo") {
    return runPaseoDispatch({ norm, config, title, prompt: cleanPrompt, publicHost });
  }

  if (norm.mode === "cli") {
    const spec = buildCliFixCommand(norm.cli, { outputFile: "$OUTPUT_FILE" });
    const res = await runCommandWithPrompt({
      cmd: [spec.bin, ...spec.args],
      prompt: cleanPrompt,
      title,
      target,
      timeoutSec: norm.cli.timeoutSec || norm.timeoutSec || 300,
      env: norm.env,
      cwd: norm.cli.cwd || os.homedir(),
      paths,
    });
    return {
      sessionId: `cli-${Date.now()}`,
      url: "",
      title: title || "本机 CLI 排查",
      status: "done",
      mode: "cli",
      channel: describeAiFixer(norm).summary,
      summary: extractConciseSummary(res.raw) || "本机 CLI 排查完成",
      message: extractConciseSummary(res.raw) || "本机 CLI 排查完成",
      output: res.raw.slice(0, 12000),
    };
  }

  // Custom script / legacy command mode
  const cmd = splitShellArgs(norm.custom.command || norm.command);
  if (cmd.length === 0) {
    throw new Error("未配置排查命令，请先在「设置」中配置 AI 排查通道");
  }
  const res = await runCommandWithPrompt({
    cmd,
    prompt: cleanPrompt,
    title,
    target,
    timeoutSec: norm.custom.timeoutSec || norm.timeoutSec || 300,
    env: norm.env,
    paths,
  });
  const parsed = parseJsonLoose(res.raw);
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
    const outText = String(parsed.output || parsed.detail || "");
    const sumText = String(parsed.summary || parsed.message || extractConciseSummary(outText) || "");
    return {
      sessionId: String(parsed.sessionId || parsed.agentId || parsed.id || `custom-${Date.now()}`),
      url: String(parsed.url || ""),
      title: String(parsed.title || title || "自定义排查"),
      status: String(parsed.status || (parsed.url ? "running" : "done")),
      mode: parsed.url ? "paseo" : "custom",
      channel: describeAiFixer(norm).summary,
      summary: sumText,
      message: String(parsed.message || parsed.summary || ""),
      output: outText,
    };
  }
  const summary = extractConciseSummary(res.raw) || "执行完成";
  return {
    sessionId: `custom-${Date.now()}`,
    url: "",
    title: title || "自定义排查",
    status: "done",
    mode: "custom",
    channel: describeAiFixer(norm).summary,
    summary,
    message: summary,
    output: res.raw.slice(0, 12000),
  };
}

export function extractConciseSummary(raw, maxLen = 110) {
  const text = String(raw || "").replace(/\r\n/g, "\n").trim();
  if (!text) return "";
  const lines = text
    .split("\n")
    .map((l) =>
      l
        .trim()
        .replace(/^#+\s*/, "")
        .replace(/^[-*•>]\s*/, "")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/\*\*([^*]+)\*\*/g, "$1")
        .replace(/`([^`]+)`/g, "$1")
        .replace(/\s+/g, " ")
        .trim()
    )
    .filter((l) => l && !/^[-_=]{3,}$/.test(l) && !/^```/.test(l));

  let picked = lines[0] || "";
  if (!picked) return "";
  if (/[:：]$/.test(picked) && lines[1]) {
    picked = `${picked} ${lines[1]}`;
  }
  return picked.length > maxLen ? `${picked.slice(0, maxLen - 1)}…` : picked;
}

export async function fetchPaseoFixOutcome(agentId) {
  const id = String(agentId || "").trim();
  if (!id) return null;

  const [inspectRes, logsRes] = await Promise.all([
    runQuiet("paseo", ["inspect", id, "--json"], { timeout: 6000 }),
    runQuiet("paseo", ["logs", id, "--filter", "text", "--tail", "15", "--json"], { timeout: 6000 }),
  ]);

  const info = parseJsonLoose(inspectRes.stdout);
  if (!info || typeof info !== "object") {
    return null;
  }

  const rawStatus = String(info.Status || info.status || "").toLowerCase();
  const isArchived = Boolean(info.Archived || info.archived);
  const stillRunning = !isArchived && (rawStatus === "running" || rawStatus === "initializing");

  const logsObj = parseJsonLoose(logsRes.stdout);
  const items = Array.isArray(logsObj?.items) ? logsObj.items : Array.isArray(logsObj) ? logsObj : [];

  let lastReply = "";
  for (let i = items.length - 1; i >= 0; i -= 1) {
    const it = items[i];
    if (it && it.type === "assistant_message" && typeof it.text === "string" && it.text.trim()) {
      lastReply = it.text.trim();
      break;
    }
  }

  if (stillRunning) {
    return {
      status: "running",
      summary: lastReply ? extractConciseSummary(lastReply) : "排查进行中…",
      output: lastReply.slice(0, 12000),
      updatedAt: String(info.UpdatedAt || ""),
    };
  }

  const failed = rawStatus === "error" || rawStatus === "failed";
  const output = lastReply.slice(0, 12000);
  const summary =
    extractConciseSummary(output) ||
    (failed ? "Paseo 会话执行异常，请打开会话查看详情" : "Paseo 会话已完成排查");

  return {
    status: failed ? "failed" : "done",
    summary,
    output,
    message: summary,
    updatedAt: String(info.UpdatedAt || ""),
  };
}

export function watchPaseoFixSession({ sessionId, timeoutSec = 1800, onComplete }) {
  const id = String(sessionId || "").trim();
  if (!id) return { stop() {} };

  let stopped = false;
  let settled = false;
  const child = spawn("paseo", ["wait", id, "--timeout", String(timeoutSec), "--json"], {
    env: cleanEnv(),
    stdio: ["ignore", "pipe", "pipe"],
  });

  const finish = async (fallbackErr) => {
    if (stopped || settled) return;
    settled = true;
    try {
      const outcome = await fetchPaseoFixOutcome(id);
      if (stopped) return;
      if (outcome && outcome.status !== "running") {
        await onComplete?.(outcome);
      } else if (fallbackErr) {
        await onComplete?.({
          status: "done",
          summary: outcome?.summary || "Paseo 等待结束，可打开会话查看详情",
          output: outcome?.output || "",
          message: outcome?.summary || fallbackErr,
        });
      }
    } catch {}
  };

  child.on("error", (err) => {
    void finish(err?.message || "paseo wait failed");
  });
  child.on("close", (code) => {
    void finish(code === 0 ? "" : `paseo wait exited ${code}`);
  });

  return {
    stop() {
      stopped = true;
      try {
        child.kill("SIGTERM");
      } catch {}
    },
  };
}
