import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { expandHome } from "../paths.mjs";

const execFileAsync = promisify(execFile);

async function gitQuiet(repoPath, args) {
  try {
    const { stdout } = await execFileAsync("git", ["-C", repoPath, ...args], { timeout: 6000 });
    return { ok: true, stdout: stdout.trimEnd() };
  } catch (err) {
    return { ok: false, stdout: "", stderr: String(err.stderr || err.message) };
  }
}

export function describeGitChanges({ statusLines, numstatMap, branch, ahead, behind }) {
  const modified = [];
  const added = [];
  const deleted = [];
  const untracked = [];

  for (const raw of statusLines) {
    if (!raw || raw.length < 3) continue;
    const code = raw.slice(0, 2);
    const file = raw.slice(3).trim().replace(/^"(.*)"$/, "$1");
    if (code === "??") untracked.push(file);
    else if (code.includes("D")) deleted.push(file);
    else if (code.includes("A")) added.push(file);
    else modified.push(file);
  }

  const fmtFile = (file) => {
    const stat = numstatMap?.get(file);
    if (stat && (stat.add > 0 || stat.del > 0)) {
      const parts = [];
      if (stat.add > 0) parts.push(`新增 ${stat.add} 行`);
      if (stat.del > 0) parts.push(`删除 ${stat.del} 行`);
      return `${file}（${parts.join("、")}）`;
    }
    return file;
  };

  const fmtGroup = (verb, list) => {
    if (list.length === 0) return "";
    if (list.length <= 2) return `${verb} ${list.map(fmtFile).join("、")}`;
    return `${verb} ${list.slice(0, 2).map((f) => f).join("、")} 等 ${list.length} 个文件`;
  };

  const segments = [
    fmtGroup("已修改", modified),
    fmtGroup("新增暂存", added),
    fmtGroup("已删除", deleted),
    fmtGroup("存在未跟踪文件", untracked),
  ].filter(Boolean);

  if (behind > 0) segments.push(`落后远端 ${behind} 个提交`);
  if (ahead > 0) segments.push(`有 ${ahead} 个本地提交尚未推送`);

  const detail = segments.length > 0
    ? `${segments.join("；")}（当前位于 ${branch} 分支，尚未提交）`
    : `位于 ${branch} 分支，工作区干净且与远端同步`;

  const totalDirty = statusLines.length;
  let titleSuffix = "";
  if (totalDirty > 0 && behind > 0) titleSuffix = `有 ${totalDirty} 个文件未提交，且落后远端 ${behind} 个提交`;
  else if (totalDirty > 0) titleSuffix = `有 ${totalDirty} 个文件变动尚未提交`;
  else if (behind > 0) titleSuffix = `落后远端 ${behind} 个提交`;
  else if (ahead > 0) titleSuffix = `有 ${ahead} 个提交待推送`;

  return { detail, titleSuffix };
}

async function readNumstatMap(repoPath) {
  const map = new Map();
  const [unstaged, staged] = await Promise.all([
    gitQuiet(repoPath, ["diff", "--numstat"]),
    gitQuiet(repoPath, ["diff", "--cached", "--numstat"]),
  ]);
  for (const res of [unstaged, staged]) {
    if (!res.ok || !res.stdout) continue;
    for (const line of res.stdout.split("\n")) {
      const m = line.match(/^(\d+|-)\t(\d+|-)\t(.+)$/);
      if (!m) continue;
      const add = m[1] === "-" ? 0 : Number(m[1]);
      const del = m[2] === "-" ? 0 : Number(m[2]);
      const file = m[3].trim();
      const prev = map.get(file) || { add: 0, del: 0 };
      map.set(file, { add: prev.add + add, del: prev.del + del });
    }
  }
  return map;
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
        repos.push({ name, path: repoPath, status: "warn", dirtyCount: 0, branch: "—", summary: "本地仓库目录不存在" });
        issues.push({ severity: "warn", category: "仓库漂移", title: `${name} 目录不存在`, detail: `配置路径 ${repoPath} 未找到` });
        continue;
      }

      const [stRes, brRes, abRes, numstatMap] = await Promise.all([
        gitQuiet(repoPath, ["status", "--porcelain"]),
        gitQuiet(repoPath, ["rev-parse", "--abbrev-ref", "HEAD"]),
        gitQuiet(repoPath, ["rev-list", "--left-right", "--count", "HEAD...@{upstream}"]),
        readNumstatMap(repoPath),
      ]);

      const dirtyLines = stRes.ok && stRes.stdout ? stRes.stdout.split("\n").filter(Boolean) : [];
      const branch = brRes.ok ? brRes.stdout.trim() : "HEAD";
      let ahead = 0;
      let behind = 0;
      if (abRes.ok && abRes.stdout) {
        const [a, b] = abRes.stdout.trim().split(/\s+/).map(Number);
        if (Number.isFinite(a)) ahead = a;
        if (Number.isFinite(b)) behind = b;
      }

      const { detail, titleSuffix } = describeGitChanges({
        statusLines: dirtyLines,
        numstatMap,
        branch,
        ahead,
        behind,
      });

      const repoStatus = dirtyLines.length > 0 || behind > 0 ? "warn" : "ok";
      if (repoStatus === "warn") {
        if (status === "ok") status = "warn";
        issues.push({
          severity: "warn",
          category: "仓库漂移",
          title: `${name} ${titleSuffix}`,
          detail,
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
        summary: titleSuffix || "工作区干净且与远端同步",
        detail,
      });
    }

    const dirtyRepos = repos.filter((r) => r.status !== "ok").length;
    return {
      pluginId: this.id,
      name: this.name,
      kind: "script",
      status,
      summary: dirtyRepos === 0 ? `${repos.length} 个监控仓库均干净` : `${dirtyRepos}/${repos.length} 个仓库有未提交或漂移`,
      issues,
      data: { repos },
      checkedAt: new Date().toISOString(),
      durationMs: Date.now() - started,
    };
  },
};
