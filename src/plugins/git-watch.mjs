import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { expandHome } from "../paths.mjs";

const execFileAsync = promisify(execFile);

async function gitQuiet(repoPath, args) {
  try {
    const { stdout } = await execFileAsync("git", ["-C", repoPath, ...args], { timeout: 6000 });
    return { ok: true, stdout: stdout.trim() };
  } catch (err) {
    return { ok: false, stdout: "", stderr: String(err.stderr || err.message) };
  }
}

export const gitWatchPlugin = {
  id: "git-watch",
  name: "仓库漂移监控",
  description: "检查配置的本地 Git 仓库是否有未提交改动、未跟踪文件或落后远端",
  layer: "builtin-optional",
  checkKind: "script",

  async check({ config }) {
    const started = Date.now();
    const configured = config.gitWatch?.repos || [];
    if (configured.length === 0) return null;

    const repos = [];
    const issues = [];
    let status = "ok";

    for (const entry of configured) {
      const rawPath = typeof entry === "string" ? entry : entry.path;
      const repoPath = expandHome(rawPath);
      const name = (typeof entry === "object" && entry.name) || path.basename(repoPath);
      if (!repoPath || !fs.existsSync(repoPath)) {
        status = "warn";
        repos.push({ name, path: repoPath, status: "warn", dirtyCount: 0, branch: "—", summary: "目录不存在" });
        issues.push({ severity: "warn", category: "仓库漂移", title: `${name} 目录不存在`, detail: repoPath });
        continue;
      }

      const [stRes, brRes, abRes] = await Promise.all([
        gitQuiet(repoPath, ["status", "--porcelain"]),
        gitQuiet(repoPath, ["rev-parse", "--abbrev-ref", "HEAD"]),
        gitQuiet(repoPath, ["rev-list", "--left-right", "--count", "HEAD...@{upstream}"]),
      ]);

      const dirtyLines = stRes.ok && stRes.stdout ? stRes.stdout.split("\n").filter(Boolean) : [];
      const branch = brRes.ok ? brRes.stdout : "HEAD";
      let ahead = 0;
      let behind = 0;
      if (abRes.ok && abRes.stdout) {
        const [a, b] = abRes.stdout.split(/\s+/).map(Number);
        if (Number.isFinite(a)) ahead = a;
        if (Number.isFinite(b)) behind = b;
      }

      const notes = [];
      if (dirtyLines.length > 0) notes.push(`${dirtyLines.length} 处未提交改动`);
      if (ahead > 0) notes.push(`领先远端 ${ahead}`);
      if (behind > 0) notes.push(`落后远端 ${behind}`);

      const repoStatus = dirtyLines.length > 0 || behind > 0 ? "warn" : "ok";
      if (repoStatus === "warn") {
        if (status === "ok") status = "warn";
        issues.push({
          severity: "warn",
          category: "仓库漂移",
          title: `${name} (${branch}) ${notes.join(" · ")}`,
          detail: dirtyLines.slice(0, 5).join(", ") || repoPath,
        });
      }

      repos.push({
        name,
        path: repoPath,
        branch,
        dirtyCount: dirtyLines.length,
        ahead,
        behind,
        status: repoStatus,
        summary: notes.length > 0 ? notes.join(" · ") : "干净且与远端同步",
      });
    }

    const dirtyRepos = repos.filter((r) => r.status !== "ok").length;
    return {
      pluginId: this.id,
      name: this.name,
      kind: "script",
      status,
      summary: dirtyRepos === 0 ? `${repos.length} 个监控仓库均干净` : `${dirtyRepos}/${repos.length} 个仓库存在未提交或漂移`,
      issues,
      data: { repos },
      checkedAt: new Date().toISOString(),
      durationMs: Date.now() - started,
    };
  },
};
