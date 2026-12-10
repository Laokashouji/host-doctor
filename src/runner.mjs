import { execFile, spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { appendAudit, listReports, saveReport } from "./config.mjs";
import { recordInboxNotification } from "./inbox.mjs";
import { ensureDir, getPaths, writeFileAtomic } from "./paths.mjs";
import { listAllPluginDescriptors, runCustomScriptPlugin } from "./plugins/index.mjs";

const execFileAsync = promisify(execFile);

function nowCSTParts() {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const [date, time] = fmt.format(now).split(" ");
  return { date, time };
}

function loadHashes(paths) {
  if (!fs.existsSync(paths.hashesFile)) return {};
  try {
    return JSON.parse(fs.readFileSync(paths.hashesFile, "utf8"));
  } catch {
    return {};
  }
}

function saveHashes(hashes, paths) {
  writeFileAtomic(paths.hashesFile, `${JSON.stringify(hashes, null, 2)}\n`);
}

export async function runScriptChecks({ config, routes, paths = getPaths() }) {
  const started = Date.now();
  const descriptors = listAllPluginDescriptors({ config, paths });
  const results = [];

  await Promise.all(
    descriptors.map(async (desc) => {
      if (!desc.enabled) {
        results.push({
          pluginId: desc.id,
          name: desc.name,
          description: desc.description,
          layer: desc.layer,
          kind: desc.checkKind,
          enabled: false,
          status: "disabled",
          summary: "已停用",
          issues: [],
          data: {},
        });
        return;
      }

      if (desc.checkKind === "ai") {
        // AI plugins don't burn tokens on interactive page refresh; surface latest cached report finding if available.
        const latest = listReports(paths)[0];
        const prev = (latest?.aiFindings || []).find((f) => f.pluginId === desc.id || f.plugin === desc.name);
        results.push({
          pluginId: desc.id,
          name: desc.name,
          description: desc.description,
          layer: desc.layer,
          kind: "ai",
          enabled: true,
          status: prev?.status || "ok",
          summary: prev?.text || "按计划由 AI 批跑执行（可点手动复查）",
          issues: [],
          data: { lastReportDate: latest?.date || null },
          checkedAt: latest?.generatedAt || null,
        });
        return;
      }

      try {
        const res = desc.builtin
          ? await desc.impl.check({ config, routes, paths })
          : await runCustomScriptPlugin(desc.manifest);
        if (res === null) return; // Optional auto-detected plugin not applicable on this host
        results.push({
          ...res,
          description: desc.description,
          layer: desc.layer,
          tab: res.tab || desc.tab || null,
          actions: desc.manifest?.actions || [],
          enabled: true,
        });
      } catch (err) {
        results.push({
          pluginId: desc.id,
          name: desc.name,
          description: desc.description,
          layer: desc.layer,
          kind: "script",
          enabled: true,
          status: "error",
          summary: `执行异常: ${err.message}`,
          issues: [{ severity: "error", category: desc.name, title: `${desc.name} 执行异常`, detail: err.message }],
          data: {},
          checkedAt: new Date().toISOString(),
        });
      }
    })
  );

  // Keep stable display order matching descriptor order
  const order = new Map(descriptors.map((d, i) => [d.id, i]));
  results.sort((a, b) => (order.get(a.pluginId) ?? 999) - (order.get(b.pluginId) ?? 999));

  const issues = [];
  const quotas = [];
  const auth = [];
  let disks = [];
  for (const r of results) {
    if (!r.enabled) continue;
    for (const iss of r.issues || []) {
      issues.push({
        pluginId: r.pluginId,
        pluginName: r.name,
        severity: iss.severity === "error" ? "error" : "warn",
        category: iss.category || r.name,
        title: iss.title || "",
        detail: iss.detail || "",
      });
    }
    if (r.pluginId === "host-metrics" && Array.isArray(r.data?.disks)) {
      disks = r.data.disks.map((d) => ({ mount: d.mount, used_pct: d.usedPct, avail: d.avail, total: d.total }));
    }
    if (Array.isArray(r.data?.quotas)) quotas.push(...r.data.quotas);
    if (Array.isArray(r.data?.auth)) auth.push(...r.data.auth);
  }

  const overallStatus = issues.some((i) => i.severity === "error")
    ? "error"
    : issues.length > 0
      ? "warn"
      : "ok";

  return {
    checkedAt: new Date().toISOString(),
    durationMs: Date.now() - started,
    status: overallStatus,
    plugins: results,
    issues,
    quotas,
    auth,
    disks,
  };
}

async function runPreCollect(aiPlugin) {
  const cmd = Array.isArray(aiPlugin.manifest?.check?.preCollect) ? aiPlugin.manifest.check.preCollect : [];
  if (cmd.length === 0) return { ran: false, output: "", hash: null };
  try {
    const { stdout } = await execFileAsync(cmd[0], cmd.slice(1), {
      timeout: (aiPlugin.manifest?.check?.timeoutSec || 30) * 1000,
      maxBuffer: 4 * 1024 * 1024,
      env: { ...process.env, NODE_NO_WARNINGS: "1", ...(aiPlugin.manifest?.check?.env || {}) },
    });
    const hash = crypto.createHash("sha256").update(stdout).digest("hex");
    return { ran: true, output: stdout.slice(0, 12000), hash };
  } catch (err) {
    return { ran: true, output: `preCollect failed: ${err.message}`, hash: null, error: err.message };
  }
}

function extractJsonObject(raw) {
  const trimmed = String(raw || "").trim();
  if (!trimmed) throw new Error("AI runner output is empty");
  try {
    return JSON.parse(trimmed);
  } catch {}
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) {
    try {
      return JSON.parse(fenced[1].trim());
    } catch {}
  }
  const first = trimmed.indexOf("{");
  const last = trimmed.lastIndexOf("}");
  if (first !== -1 && last > first) {
    return JSON.parse(trimmed.slice(first, last + 1));
  }
  throw new Error("Could not extract JSON object from AI runner output");
}

export function buildBatchedAiPrompt({ hostName, snapshot, aiTasks }) {
  const svcPlugin = snapshot.plugins.find((p) => p.pluginId === "services");
  const schedPlugin = snapshot.plugins.find((p) => p.pluginId === "schedules");
  const fsPlugin = snapshot.plugins.find((p) => p.pluginId === "forksync");

  const compactServices = (svcPlugin?.data?.services || [])
    .filter((s) => s.kind !== "process" || s.exposure !== "local")
    .slice(0, 30)
    .map((s) => ({
      name: s.id || s.name,
      kind: s.kind,
      status: s.status,
      listen: s.listen,
      exposure: s.exposure,
      protected: Boolean(s.protected),
    }));

  const compactSchedules = (schedPlugin?.data?.items || [])
    .slice(0, 50)
    .map((t) => ({
      name: t.name,
      source: t.sourceLabel || t.source,
      status: t.status,
      cadence: t.cadenceHuman,
      lastRun: t.lastRun,
    }));

  const compactFacts = {
    host: hostName,
    status: snapshot.status,
    disks: snapshot.disks,
    quotas: snapshot.quotas,
    auth: snapshot.auth,
    issues: snapshot.issues,
    plugins: snapshot.plugins
      .filter((p) => p.enabled && p.kind === "script")
      .map((p) => ({ id: p.pluginId, name: p.name, status: p.status, summary: p.summary })),
    ...(compactServices.length ? { services: compactServices } : {}),
    ...(compactSchedules.length ? { schedules: compactSchedules } : {}),
    ...(fsPlugin?.data?.repos?.length
      ? {
          forksyncRepos: fsPlugin.data.repos.map((r) => ({
            name: r.name,
            version: r.version,
            status: r.lastSync?.status || "unknown",
          })),
        }
      : {}),
  };

  const taskBlocks = aiTasks
    .map((t, idx) => {
      const pre = t.preCollectOutput ? `\n前置采集事实：\n\`\`\`\n${t.preCollectOutput}\n\`\`\`` : "";
      return `### 任务 ${idx + 1}: ${t.name} (pluginId: "${t.id}")\n${t.prompt}${pre}`;
    })
    .join("\n\n");

  return `你正在执行 host-doctor 的标准化只读主机体检批跑。

## 严格边界
- 全程只读：禁止修改配置、重启服务、删除文件、Git 提交或推送。
- 脱敏要求：严禁输出完整邮箱域名（账号仅保留 @ 前缀），严禁泄露任何 Token、密钥或密码。
- 只报问题、不赘述正常项：没有异常或建议时对应数组留空 []；不要在 issues 里重复复述上方 0-Token 事实中已经列出的异常，只补充 AI 语义检查新发现的问题。

## 已通过 0-Token 脚本采集到的本机客观事实
\`\`\`json
${JSON.stringify(compactFacts, null, 2)}
\`\`\`

## 本次需要你完成的 AI 语义检查项
${taskBlocks}

## 输出要求
请只输出一段合法 JSON（不要附加解释文字），字段如下：
{
  "headline": "一句话总结论（结合客观事实与你的语义判断）",
  "aiFindings": [
    { "pluginId": "...", "plugin": "...", "status": "ok | warn | error", "text": "一句简洁结论" }
  ],
  "issues": [
    { "severity": "warn | error", "category": "分类", "title": "短标题", "detail": "一句话说明与排查线索" }
  ],
  "suggestions": ["体检清单或运维优化建议（无则留空数组）"]
}`;
}

async function invokeAiRunner({ aiRunner, prompt, paths }) {
  const cmd = Array.isArray(aiRunner?.command) ? aiRunner.command : [];
  if (cmd.length === 0) {
    throw new Error("未配置 aiRunner.command，跳过 AI 语义批跑");
  }
  ensureDir(paths.stateDir);
  const runId = `${Date.now()}-${process.pid}`;
  const promptFile = path.join(os.tmpdir(), `host-doctor-prompt-${runId}.md`);
  const outputFile = path.join(os.tmpdir(), `host-doctor-output-${runId}.json`);
  fs.writeFileSync(promptFile, prompt, "utf8");

  try {
    const env = {
      ...process.env,
      NODE_NO_WARNINGS: "1",
      ...(aiRunner.env || {}),
      HOST_DOCTOR_PROMPT_FILE: promptFile,
      HOST_DOCTOR_OUTPUT_FILE: outputFile,
    };

    const stdout = await new Promise((resolve, reject) => {
      const child = spawn(cmd[0], cmd.slice(1), { env, stdio: ["pipe", "pipe", "pipe"] });
      let out = "";
      let err = "";
      const timer = setTimeout(() => {
        try {
          child.kill("SIGTERM");
        } catch {}
        reject(new Error(`AI runner timed out after ${aiRunner.timeoutSec || 600}s`));
      }, (aiRunner.timeoutSec || 600) * 1000);

      child.stdout.on("data", (d) => {
        out += d.toString("utf8");
      });
      child.stderr.on("data", (d) => {
        err += d.toString("utf8");
      });
      child.on("error", (e) => {
        clearTimeout(timer);
        reject(e);
      });
      child.on("close", (code) => {
        clearTimeout(timer);
        if (code !== 0) {
          reject(new Error(`AI runner exited ${code}: ${(err || out).trim().slice(0, 300)}`));
          return;
        }
        resolve(out);
      });
      child.stdin.write(prompt);
      child.stdin.end();
    });

    const rawResult = fs.existsSync(outputFile) && fs.statSync(outputFile).size > 0
      ? fs.readFileSync(outputFile, "utf8")
      : stdout;
    return extractJsonObject(rawResult);
  } finally {
    try {
      fs.unlinkSync(promptFile);
    } catch {}
    try {
      fs.unlinkSync(outputFile);
    } catch {}
  }
}

export function deduplicateIssues(issues) {
  const out = [];
  const seenExact = new Set();
  const seenSubject = new Set();
  for (const iss of issues || []) {
    if (!iss || !iss.title) continue;
    const cat = String(iss.category || "").trim().toLowerCase();
    const title = String(iss.title || "").trim();
    const exactKey = `${cat}|${title.toLowerCase().replace(/\s+/g, " ")}`;
    if (seenExact.has(exactKey)) continue;

    // 同一分类下，若标题含相同主体标识（如 "agy-cli（user）"），避免 0-Token 与 AI 重复报两条
    const subjectMatch = title.match(/^([A-Za-z0-9._-]+(?:[（(][^）)]+[）)])?)/);
    const subjectKey = subjectMatch && subjectMatch[1].length >= 4 ? `${cat}|${subjectMatch[1].toLowerCase()}` : "";
    if (subjectKey && seenSubject.has(subjectKey)) continue;

    seenExact.add(exactKey);
    if (subjectKey) seenSubject.add(subjectKey);
    out.push(iss);
  }
  return out;
}

export async function dispatchAiFix({ aiFixer, title = "", prompt = "", target = "", paths = getPaths() }) {
  const cmd = Array.isArray(aiFixer?.command) ? aiFixer.command : [];
  if (cmd.length === 0) {
    throw new Error("未配置 aiFixer.command，无法自动拉起 AI 会话");
  }
  const cleanPrompt = String(prompt || "").trim();
  if (!cleanPrompt) {
    throw new Error("缺少排查说明（prompt）");
  }

  ensureDir(paths.stateDir);
  const runId = `${Date.now()}-${process.pid}-${Math.random().toString(16).slice(2, 6)}`;
  const promptFile = path.join(os.tmpdir(), `host-doctor-fix-prompt-${runId}.md`);
  const outputFile = path.join(os.tmpdir(), `host-doctor-fix-output-${runId}.json`);
  fs.writeFileSync(promptFile, cleanPrompt, "utf8");

  try {
    const env = {
      ...process.env,
      NODE_NO_WARNINGS: "1",
      ...(aiFixer.env || {}),
      HOST_DOCTOR_PROMPT_FILE: promptFile,
      HOST_DOCTOR_OUTPUT_FILE: outputFile,
      HOST_DOCTOR_FIX_TITLE: String(title || "host-doctor 问题排查"),
      HOST_DOCTOR_FIX_TARGET: String(target || ""),
    };

    const stdout = await new Promise((resolve, reject) => {
      const child = spawn(cmd[0], cmd.slice(1), { env, stdio: ["pipe", "pipe", "pipe"] });
      let out = "";
      let err = "";
      const timeoutMs = (Number(aiFixer.timeoutSec) || 60) * 1000;
      const timer = setTimeout(() => {
        try {
          child.kill("SIGTERM");
        } catch {}
        reject(new Error(`AI 派发超时（${Math.round(timeoutMs / 1000)}s）`));
      }, timeoutMs);

      child.stdout.on("data", (d) => {
        out += d.toString("utf8");
      });
      child.stderr.on("data", (d) => {
        err += d.toString("utf8");
      });
      child.on("error", (e) => {
        clearTimeout(timer);
        reject(e);
      });
      child.on("close", (code) => {
        clearTimeout(timer);
        if (code !== 0) {
          reject(new Error(`AI 派发命令退出码 ${code}: ${(err || out).trim().slice(0, 300)}`));
          return;
        }
        resolve(out);
      });
      child.stdin.write(cleanPrompt);
      child.stdin.end();
    });

    const rawResult =
      fs.existsSync(outputFile) && fs.statSync(outputFile).size > 0
        ? fs.readFileSync(outputFile, "utf8")
        : stdout;

    let parsed = null;
    try {
      parsed = extractJsonObject(rawResult);
    } catch {
      parsed = { message: String(rawResult || "").trim() };
    }

    return {
      sessionId: String(parsed.sessionId || parsed.agentId || parsed.id || ""),
      url: String(parsed.url || ""),
      title: String(parsed.title || title || "AI 排查任务"),
      status: String(parsed.status || "started"),
      message: String(parsed.message || parsed.summary || ""),
    };
  } finally {
    try {
      fs.unlinkSync(promptFile);
    } catch {}
    try {
      fs.unlinkSync(outputFile);
    } catch {}
  }
}

export async function dispatchNotifiers({ notifiers, report }) {
  const results = [];
  for (const n of notifiers || []) {
    if (!n || n.enabled === false) continue;
    if (n.onlyOnIssue && report?.status === "ok") {
      results.push({ name: n.name || n.url || n.command?.[0] || "notifier", ok: true, skipped: true, reason: "status_ok" });
      continue;
    }
    if (n.type === "command" && Array.isArray(n.command) && n.command.length > 0) {
      try {
        const res = await new Promise((resolve, reject) => {
          const child = spawn(n.command[0], n.command.slice(1), {
            env: { ...process.env, ...(n.env || {}) },
            stdio: ["pipe", "pipe", "pipe"],
          });
          let out = "";
          let err = "";
          const timer = setTimeout(() => {
            try {
              child.kill("SIGTERM");
            } catch {}
            reject(new Error("notifier timed out"));
          }, (n.timeoutSec || 60) * 1000);
          child.stdout.on("data", (d) => (out += d.toString("utf8")));
          child.stderr.on("data", (d) => (err += d.toString("utf8")));
          child.on("error", (e) => {
            clearTimeout(timer);
            reject(e);
          });
          child.on("close", (code) => {
            clearTimeout(timer);
            if (code !== 0) reject(new Error((err || out).trim() || `exit ${code}`));
            else resolve(out.trim());
          });
          child.stdin.write(JSON.stringify(report));
          child.stdin.end();
        });
        results.push({ name: n.name || n.command[0], ok: true, output: res.slice(0, 300) });
      } catch (err) {
        results.push({ name: n.name || n.command[0], ok: false, error: err.message });
      }
    } else if (n.type === "webhook" && n.url) {
      try {
        const resp = await fetch(n.url, {
          method: "POST",
          headers: { "Content-Type": "application/json", ...(n.headers || {}) },
          body: JSON.stringify(report),
        });
        results.push({ name: n.name || n.url, ok: resp.ok, status: resp.status });
      } catch (err) {
        results.push({ name: n.name || n.url, ok: false, error: err.message });
      }
    }
  }
  return results;
}

export async function runCheckup({
  config,
  routes,
  paths = getPaths(),
  includeAi = true,
  onlyAiPluginId = null,
  notify = false,
}) {
  const { date, time } = nowCSTParts();
  const snapshot = await runScriptChecks({ config, routes, paths });
  const descriptors = listAllPluginDescriptors({ config, paths });
  const aiPlugins = descriptors.filter(
    (d) => d.enabled && d.checkKind === "ai" && (!onlyAiPluginId || d.id === onlyAiPluginId)
  );

  const hashes = loadHashes(paths);
  const latestPrev = listReports(paths)[0];
  const aiTasksToRun = [];
  const reusedFindings = [];

  if (includeAi && aiPlugins.length > 0) {
    for (const ap of aiPlugins) {
      const pre = await runPreCollect(ap);
      const skipEnabled = Boolean(ap.manifest?.check?.skipIfUnchanged) && !onlyAiPluginId;
      if (skipEnabled && pre.hash && hashes[ap.id] === pre.hash) {
        const prev = (latestPrev?.aiFindings || []).find((f) => f.pluginId === ap.id);
        reusedFindings.push({
          pluginId: ap.id,
          plugin: ap.name,
          status: prev?.status || "ok",
          text: `${prev?.text || "与上次一致"}（前置事实无变化，已跳过 AI）`,
          skipped: true,
        });
        continue;
      }
      aiTasksToRun.push({
        id: ap.id,
        name: ap.name,
        prompt: String(ap.manifest?.check?.prompt || ap.description || ""),
        preCollectOutput: pre.output,
        newHash: pre.hash,
      });
    }
  }

  let aiFindings = [...reusedFindings];
  let aiIssues = [];
  let suggestions = [];
  let aiHeadline = "";
  let aiDurationMs = 0;
  let aiError = null;

  if (includeAi && aiTasksToRun.length > 0 && Array.isArray(config.aiRunner?.command) && config.aiRunner.command.length > 0) {
    const aiStart = Date.now();
    try {
      const prompt = buildBatchedAiPrompt({ hostName: config.hostName, snapshot, aiTasks: aiTasksToRun });
      const aiRes = await invokeAiRunner({ aiRunner: config.aiRunner, prompt, paths });
      aiDurationMs = Date.now() - aiStart;
      if (Array.isArray(aiRes.aiFindings)) {
        aiFindings = [...reusedFindings, ...aiRes.aiFindings];
      }
      if (Array.isArray(aiRes.issues)) {
        aiIssues = aiRes.issues;
      }
      if (Array.isArray(aiRes.suggestions)) {
        suggestions = aiRes.suggestions.filter(Boolean);
      }
      if (aiRes.headline) aiHeadline = String(aiRes.headline);

      for (const t of aiTasksToRun) {
        if (t.newHash) hashes[t.id] = t.newHash;
      }
      saveHashes(hashes, paths);
    } catch (err) {
      aiDurationMs = Date.now() - aiStart;
      aiError = err.message;
      aiIssues.push({
        severity: "warn",
        category: "AI 体检",
        title: "AI 语义批跑未完成",
        detail: err.message,
      });
    }
  }

  const allIssues = deduplicateIssues([...snapshot.issues, ...aiIssues]);
  const status = allIssues.some((i) => i.severity === "error")
    ? "error"
    : allIssues.length > 0 || suggestions.length > 0
      ? "warn"
      : "ok";

  const headline =
    aiHeadline ||
    (status === "ok"
      ? "今日体检全部正常"
      : allIssues.length > 0
        ? `发现 ${allIssues.length} 项需关注`
        : `有 ${suggestions.length} 条优化建议`);

  const report = {
    id: onlyAiPluginId ? `${date}-${onlyAiPluginId}` : date,
    date,
    time,
    generatedAt: new Date().toISOString(),
    host: config.hostName,
    status,
    headline,
    scriptDurationMs: snapshot.durationMs,
    aiDurationMs,
    aiTaskCount: aiTasksToRun.length,
    aiError,
    quotas: snapshot.quotas,
    auth: snapshot.auth,
    disks: snapshot.disks,
    issues: allIssues,
    suggestions,
    aiFindings,
    plugins: snapshot.plugins.map((p) => ({
      pluginId: p.pluginId,
      name: p.name,
      kind: p.kind,
      status: p.status,
      summary: p.summary,
    })),
  };

  if (notify) {
    report.notifications = await dispatchNotifiers({ notifiers: config.notifiers, report });
  }

  const saved = saveReport(report, paths);

  // Always archive checkup result into host-doctor Inbox (no duplicate external forwarding)
  try {
    const bodyLines = [
      ...(report.issues || []).map((i) => `· [${i.severity}] ${i.title}${i.detail ? `：${i.detail}` : ""}`),
      ...(report.aiFindings || [])
        .filter((f) => f.status !== "ok")
        .map((f) => `· [AI] ${f.plugin || f.pluginId}：${f.text}`),
      ...(report.suggestions || []).map((s) => `· 建议：${s}`),
    ];
    await recordInboxNotification({
      config,
      paths,
      source: "checkup",
      sourceLabel: "每日综合体检",
      taskId: "systemd-host-doctor-checkup.timer",
      level: report.status === "error" ? "error" : report.status === "warn" ? "warn" : "info",
      title: `${report.date} 体检：${report.headline}`,
      body: bodyLines.join("\n") || "全部检查项均正常。",
      dedupeKey: `checkup:${saved.id}:${report.time || ""}`,
      skipForward: true,
    });
  } catch {}
  appendAudit(
    {
      actor: notify ? "timer" : "manual",
      action: onlyAiPluginId ? `ai-check:${onlyAiPluginId}` : "run-checkup",
      status: report.status,
      reportId: saved.id,
      issueCount: allIssues.length,
    },
    paths
  );

  return { report, saved };
}
