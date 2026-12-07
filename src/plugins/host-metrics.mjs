import { execFile } from "node:child_process";
import os from "node:os";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0B";
  const units = ["B", "K", "M", "G", "T"];
  let val = bytes;
  let idx = 0;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx += 1;
  }
  return `${val >= 10 || idx === 0 ? val.toFixed(0) : val.toFixed(1)}${units[idx]}`;
}

function formatUptime(sec) {
  const days = Math.floor(sec / 86400);
  const hours = Math.floor((sec % 86400) / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  if (days > 0) return `${days} 天 ${hours} 小时`;
  if (hours > 0) return `${hours} 小时 ${mins} 分`;
  return `${mins} 分钟`;
}

async function readDisks() {
  try {
    const args = process.platform === "darwin" ? ["-h"] : ["-hP", "-x", "tmpfs", "-x", "devtmpfs", "-x", "squashfs", "-x", "overlay"];
    const { stdout } = await execFileAsync("df", args, { timeout: 5000 });
    const lines = stdout.trim().split("\n").slice(1);
    const seen = new Set();
    const disks = [];
    for (const line of lines) {
      const parts = line.trim().split(/\s+/);
      if (parts.length < 6) continue;
      const fsName = parts[0];
      const total = parts[1];
      const used = parts[2];
      const avail = parts[3];
      const pctRaw = parts[4];
      const mount = parts.slice(5).join(" ");
      if (!mount.startsWith("/")) continue;
      if (mount.startsWith("/boot") || mount.startsWith("/run") || mount.startsWith("/sys") || mount.startsWith("/proc") || mount.startsWith("/dev") || mount.startsWith("/System/Volumes/")) {
        continue;
      }
      if (fsName === "none" || fsName === "udev" || fsName === "shm") continue;
      if (seen.has(mount)) continue;
      seen.add(mount);
      const usedPct = Number(String(pctRaw).replace("%", ""));
      if (!Number.isFinite(usedPct)) continue;
      disks.push({ mount, usedPct, avail, total, used });
    }
    disks.sort((a, b) => (a.mount === "/" ? -1 : b.mount === "/" ? 1 : b.usedPct - a.usedPct));
    return disks;
  } catch {
    return [];
  }
}

export const hostMetricsPlugin = {
  id: "host-metrics",
  name: "主机资源",
  description: "CPU 负载、内存、磁盘挂载点水位与运行时长",
  layer: "builtin",
  checkKind: "script",

  async check() {
    const started = Date.now();
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const usedMem = Math.max(0, totalMem - freeMem);
    const memUsedPct = totalMem > 0 ? Math.round((usedMem / totalMem) * 100) : 0;
    const cpuCores = os.cpus()?.length || 1;
    const load1 = Number((os.loadavg()[0] || 0).toFixed(2));
    const disks = await readDisks();

    const issues = [];
    let status = "ok";
    for (const d of disks) {
      if (d.usedPct >= 90) {
        status = "error";
        issues.push({
          severity: "error",
          category: "磁盘",
          title: `磁盘 ${d.mount} 已用 ${d.usedPct}%`,
          detail: `仅剩 ${d.avail}（总计 ${d.total}），请尽快清理。`,
        });
      } else if (d.usedPct >= 80) {
        if (status === "ok") status = "warn";
        issues.push({
          severity: "warn",
          category: "磁盘",
          title: `磁盘 ${d.mount} 水位偏高 (${d.usedPct}%)`,
          detail: `剩余 ${d.avail}（总计 ${d.total}）。`,
        });
      }
    }
    if (memUsedPct >= 92) {
      if (status === "ok") status = "warn";
      issues.push({
        severity: "warn",
        category: "内存",
        title: `内存占用偏高 (${memUsedPct}%)`,
        detail: `已用 ${formatBytes(usedMem)} / ${formatBytes(totalMem)}。`,
      });
    }

    const peakDisk = disks.reduce((best, cur) => (!best || cur.usedPct > best.usedPct ? cur : best), null);
    const summary = peakDisk
      ? `磁盘最高 ${peakDisk.usedPct}% (${peakDisk.mount}) · 内存 ${memUsedPct}% · 负载 ${load1}/${cpuCores}核`
      : `内存 ${memUsedPct}% · 负载 ${load1}/${cpuCores}核`;

    return {
      pluginId: this.id,
      name: this.name,
      kind: "script",
      status,
      summary,
      issues,
      data: {
        hostname: os.hostname(),
        platform: `${os.type()} ${os.release()}`,
        uptimeSec: Math.round(os.uptime()),
        uptimeHuman: formatUptime(os.uptime()),
        cpuCores,
        load1,
        memUsedPct,
        memUsed: formatBytes(usedMem),
        memTotal: formatBytes(totalMem),
        disks,
      },
      checkedAt: new Date().toISOString(),
      durationMs: Date.now() - started,
    };
  },
};
