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

async function fetchForkSyncUiOverview(uiUrl) {
  if (!uiUrl) return null;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3500);
    const res = await fetch(`${uiUrl.replace(/\/$/, "")}/api/overview`, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export const forksyncPlugin = {
  id: "forksync",
  name: "ForkSync",
  description: "上游仓库自动同步、AI 解冲突与发版管理（原生顶栏标签页）",
  layer: "builtin-optional",
  checkKind: "script",
  tab: { id: "forksync", label: "ForkSync", kind: "forksync" },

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
        tab: this.tab,
        status: "warn",
        summary: "未检测到 forksync 命令",
        issues: [{ severity: "warn", category: "ForkSync", title: "forksync 未安装", detail: "请确认 forksync 已加入 PATH。" }],
        data: { installed: false, repos: [], sessions: [] },
        checkedAt: new Date().toISOString(),
        durationMs: Date.now() - started,
      };
    }

    const uiUrl = config.forksync?.uiUrl || "http://127.0.0.1:4789";
    const mountPath = config.forksync?.mountPath || "/apps/forksync/";

    // Prefer live forksync-ui overview API (rich repo list + versions + last sync note); fall back to CLI.
    const uiOverview = await fetchForkSyncUiOverview(uiUrl);

    let sessions = [];
    let repos = [];
    let doctorOk = true;
    let jobs = [];

    if (uiOverview && Array.isArray(uiOverview.repos)) {
      repos = uiOverview.repos;
      sessions = Array.isArray(uiOverview.sessions) ? uiOverview.sessions : [];
      doctorOk = uiOverview.doctor?.ok !== false;
      jobs = Array.isArray(uiOverview.jobs) ? uiOverview.jobs : [];
    } else {
      const [statusRes, doctorRes] = await Promise.all([
        runQuiet("forksync", ["status", "--json"], 10000),
        runQuiet("forksync", ["doctor", "--json"], 10000),
      ]);
      try {
        const parsed = JSON.parse(statusRes.stdout || "{}");
        sessions = Array.isArray(parsed) ? parsed : Array.isArray(parsed.sessions) ? parsed.sessions : [];
      } catch {}
      try {
        const d = JSON.parse(doctorRes.stdout || "{}");
        doctorOk = d.ok !== false;
      } catch {}
    }

    const issues = [];
    let status = "ok";
    if (sessions.length > 0) {
      status = "warn";
      issues.push({
        severity: "warn",
        category: "ForkSync",
        title: `${sessions.length} 个挂起的同步交接会话待处理`,
        detail: sessions.map((s) => `${s.repoName || s.id}（${s.reason || s.status || "待处理"}）`).join("；"),
      });
    }
    if (!doctorOk) {
      status = "warn";
      issues.push({ severity: "warn", category: "ForkSync", title: "forksync 环境检查存在异常", detail: "请切换到 ForkSync 标签页查看详情。" });
    }

    return {
      pluginId: this.id,
      name: this.name,
      kind: "script",
      tab: this.tab,
      status,
      summary: `${repos.length || "多"} 个托管仓库 · ${sessions.length} 个挂起会话${doctorOk ? "" : " · 环境告警"}`,
      issues,
      data: {
        installed: true,
        uiReachable: Boolean(uiOverview),
        doctorOk,
        reposCount: repos.length,
        repos,
        sessions,
        jobs,
        uiUrl,
        mountPath,
      },
      checkedAt: new Date().toISOString(),
      durationMs: Date.now() - started,
    };
  },
};
