import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

async function runQuiet(cmd, args, timeout = 12000) {
  try {
    const { stdout } = await execFileAsync(cmd, args, {
      timeout,
      env: { ...process.env, NODE_NO_WARNINGS: "1" },
    });
    return { ok: true, stdout };
  } catch (err) {
    return { ok: false, stdout: String(err.stdout || ""), stderr: String(err.stderr || err.message) };
  }
}

export async function isForkSyncInstalled() {
  const res = await runQuiet("sh", ["-c", "command -v forksync"], 3000);
  return res.ok && res.stdout.trim().length > 0;
}

export const forksyncPlugin = {
  id: "forksync",
  name: "ForkSync",
  description: "上游仓库自动同步、AI 解冲突与发版管理（内嵌 Web 控制台）",
  layer: "builtin-optional",
  checkKind: "script",

  async check({ config }) {
    const started = Date.now();
    const setting = config.forksync?.enabled ?? "auto";
    if (setting === false) return null;

    const installed = await isForkSyncInstalled();
    if (!installed && setting === "auto") return null;

    if (!installed) {
      return {
        pluginId: this.id,
        name: this.name,
        kind: "script",
        status: "warn",
        summary: "未检测到 forksync 命令",
        issues: [{ severity: "warn", category: "ForkSync", title: "forksync 未安装", detail: "请确认 forksync 已加入 PATH。" }],
        data: { installed: false, sessions: [] },
        checkedAt: new Date().toISOString(),
        durationMs: Date.now() - started,
      };
    }

    const [statusRes, doctorRes] = await Promise.all([
      runQuiet("forksync", ["status", "--json"], 10000),
      runQuiet("forksync", ["doctor", "--json"], 10000),
    ]);

    let sessions = [];
    try {
      const parsed = JSON.parse(statusRes.stdout || "{}");
      sessions = Array.isArray(parsed) ? parsed : Array.isArray(parsed.sessions) ? parsed.sessions : [];
    } catch {}

    let doctorOk = true;
    let reposCount = 0;
    try {
      const d = JSON.parse(doctorRes.stdout || "{}");
      doctorOk = d.ok !== false;
      if (Array.isArray(d.checks)) {
        reposCount = d.checks.filter((c) => String(c.name || "").startsWith("repo:")).length;
      }
    } catch {}

    const issues = [];
    let status = "ok";
    if (sessions.length > 0) {
      status = "warn";
      issues.push({
        severity: "warn",
        category: "ForkSync",
        title: `${sessions.length} 个挂起的同步交接会话待处理`,
        detail: sessions.map((s) => `${s.repoName || s.id} (${s.reason || s.status || "pending"})`).join("；"),
      });
    }
    if (!doctorOk) {
      status = "warn";
      issues.push({ severity: "warn", category: "ForkSync", title: "forksync doctor 存在异常检查项", detail: "请在 ForkSync 控制台查看详情。" });
    }

    return {
      pluginId: this.id,
      name: this.name,
      kind: "script",
      status,
      summary: `${reposCount || "多"} 个托管仓库 · ${sessions.length} 个挂起会话${doctorOk ? "" : " · 环境告警"}`,
      issues,
      data: {
        installed: true,
        doctorOk,
        reposCount,
        sessions,
        uiUrl: config.forksync?.uiUrl || "http://127.0.0.1:4789",
        mountPath: config.forksync?.mountPath || "/apps/forksync/",
      },
      checkedAt: new Date().toISOString(),
      durationMs: Date.now() - started,
    };
  },
};
