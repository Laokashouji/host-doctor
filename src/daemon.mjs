import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadConfig } from "./config.mjs";
import { ensureDir, getPaths, writeFileAtomic } from "./paths.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BIN_PATH = path.resolve(__dirname, "..", "bin", "host-doctor.mjs");

function cronToSystemdOnCalendar(expr) {
  const parts = String(expr || "10 9 * * *")
    .trim()
    .split(/\s+/);
  if (parts.length !== 5) return "*-*-* 09:10:00";
  const [min, hour, dom, mon, dow] = parts;
  const pad = (v) => (/^\d+$/.test(v) ? v.padStart(2, "0") : v);
  const datePart = `*-${pad(mon)}-${pad(dom)}`;
  const timePart = `${pad(hour)}:${pad(min)}:00`;
  if (dow !== "*") {
    const map = { 0: "Sun", 1: "Mon", 2: "Tue", 3: "Wed", 4: "Thu", 5: "Fri", 6: "Sat", 7: "Sun" };
    const dowStr = dow
      .split(",")
      .map((seg) =>
        seg
          .split("-")
          .map((d) => map[d] || d)
          .join("..")
      )
      .join(",");
    return `${dowStr} ${datePart} ${timePart}`;
  }
  return `${datePart} ${timePart}`;
}

function buildPathEnv() {
  const home = os.homedir();
  const candidates = [
    path.dirname(process.execPath),
    path.join(home, ".local/bin"),
    path.join(home, ".local/share/pnpm/bin"),
    "/opt/homebrew/bin",
    "/usr/local/bin",
    "/usr/bin",
    "/bin",
  ];
  const existing = String(process.env.PATH || "")
    .split(":")
    .filter(Boolean);
  return Array.from(new Set([...candidates, ...existing])).join(":");
}

export function installDaemon({ paths = getPaths(), includeCheckupTimer = true } = {}) {
  const config = loadConfig(paths);
  ensureDir(paths.configDir);
  ensureDir(paths.stateDir);
  const nodeBin = process.execPath;
  const pathEnv = buildPathEnv();

  if (process.platform === "linux") {
    const unitDir = path.join(os.homedir(), ".config", "systemd", "user");
    ensureDir(unitDir);

    const serviceUnit = `[Unit]
Description=host-doctor web console and LAN auth reverse-proxy gateway
After=network-online.target

[Service]
Type=simple
Environment=NODE_NO_WARNINGS=1
Environment=TZ=${config.checkup?.timezone || "Asia/Shanghai"}
Environment=PATH=${pathEnv}
ExecStart=${nodeBin} ${BIN_PATH} serve
Restart=on-failure
RestartSec=3
StandardOutput=append:${paths.serviceLogFile}
StandardError=append:${paths.serviceLogFile}

[Install]
WantedBy=default.target
`;
    const serviceFile = path.join(unitDir, "host-doctor.service");
    writeFileAtomic(serviceFile, serviceUnit);

    const installed = [serviceFile];

    if (includeCheckupTimer) {
      const checkupService = `[Unit]
Description=host-doctor scheduled checkup (0-token scripts + batched AI checks)
After=network-online.target

[Service]
Type=oneshot
Environment=NODE_NO_WARNINGS=1
Environment=TZ=${config.checkup?.timezone || "Asia/Shanghai"}
Environment=PATH=${pathEnv}
ExecStart=${nodeBin} ${BIN_PATH} run-checkup --notify
StandardOutput=append:${paths.checkupLogFile}
StandardError=append:${paths.checkupLogFile}
`;
      const onCal = cronToSystemdOnCalendar(config.checkup?.schedule || "10 9 * * *");
      const checkupTimer = `[Unit]
Description=Daily timer for host-doctor checkup

[Timer]
OnCalendar=${onCal}
Persistent=true
AccuracySec=1min

[Install]
WantedBy=timers.target
`;
      const csFile = path.join(unitDir, "host-doctor-checkup.service");
      const ctFile = path.join(unitDir, "host-doctor-checkup.timer");
      writeFileAtomic(csFile, checkupService);
      writeFileAtomic(ctFile, checkupTimer);
      installed.push(csFile, ctFile);
    }

    execFileSync("systemctl", ["--user", "daemon-reload"], { stdio: "inherit" });
    execFileSync("systemctl", ["--user", "enable", "--now", "host-doctor.service"], { stdio: "inherit" });
    if (includeCheckupTimer) {
      execFileSync("systemctl", ["--user", "enable", "--now", "host-doctor-checkup.timer"], { stdio: "inherit" });
    }
    return { platform: "linux", installed };
  }

  if (process.platform === "darwin") {
    const laDir = path.join(os.homedir(), "Library", "LaunchAgents");
    ensureDir(laDir);
    const label = "io.github.laokashouji.host-doctor";
    const plistPath = path.join(laDir, `${label}.plist`);
    const plist = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>${label}</string>
  <key>ProgramArguments</key>
  <array>
    <string>${nodeBin}</string>
    <string>${BIN_PATH}</string>
    <string>serve</string>
  </array>
  <key>EnvironmentVariables</key>
  <dict>
    <key>NODE_NO_WARNINGS</key><string>1</string>
    <key>PATH</key><string>${pathEnv}</string>
  </dict>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>StandardOutPath</key><string>${paths.serviceLogFile}</string>
  <key>StandardErrorPath</key><string>${paths.serviceLogFile}</string>
</dict>
</plist>
`;
    writeFileAtomic(plistPath, plist);
    const uid = typeof process.getuid === "function" ? process.getuid() : 501;
    try {
      execFileSync("launchctl", ["bootout", `gui/${uid}/${label}`], { stdio: "ignore" });
    } catch {}
    execFileSync("launchctl", ["bootstrap", `gui/${uid}`, plistPath], { stdio: "inherit" });
    return { platform: "darwin", installed: [plistPath] };
  }

  throw new Error(`Unsupported platform for daemon install: ${process.platform}`);
}

export function uninstallDaemon() {
  if (process.platform === "linux") {
    const unitDir = path.join(os.homedir(), ".config", "systemd", "user");
    for (const unit of ["host-doctor-checkup.timer", "host-doctor.service"]) {
      try {
        execFileSync("systemctl", ["--user", "disable", "--now", unit], { stdio: "ignore" });
      } catch {}
    }
    for (const file of ["host-doctor.service", "host-doctor-checkup.service", "host-doctor-checkup.timer"]) {
      const full = path.join(unitDir, file);
      if (fs.existsSync(full)) fs.unlinkSync(full);
    }
    try {
      execFileSync("systemctl", ["--user", "daemon-reload"], { stdio: "ignore" });
    } catch {}
    return { ok: true, platform: "linux" };
  }
  if (process.platform === "darwin") {
    const label = "io.github.laokashouji.host-doctor";
    const plistPath = path.join(os.homedir(), "Library", "LaunchAgents", `${label}.plist`);
    const uid = typeof process.getuid === "function" ? process.getuid() : 501;
    try {
      execFileSync("launchctl", ["bootout", `gui/${uid}/${label}`], { stdio: "ignore" });
    } catch {}
    if (fs.existsSync(plistPath)) fs.unlinkSync(plistPath);
    return { ok: true, platform: "darwin" };
  }
  return { ok: false, platform: process.platform };
}

export function daemonStatus() {
  if (process.platform === "linux") {
    const check = (unit) => {
      try {
        return execFileSync("systemctl", ["--user", "is-active", unit], { encoding: "utf8" }).trim();
      } catch (err) {
        return (err.stdout || "inactive").toString().trim() || "inactive";
      }
    };
    return {
      platform: "linux",
      service: check("host-doctor.service"),
      checkupTimer: check("host-doctor-checkup.timer"),
    };
  }
  return { platform: process.platform, service: "unknown" };
}
