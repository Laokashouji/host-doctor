import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export function expandHome(p) {
  if (!p) return p;
  if (p === "~") return os.homedir();
  if (p.startsWith("~/")) return path.join(os.homedir(), p.slice(2));
  return p;
}

export function getPaths(overrides = {}) {
  const home = os.homedir();
  const configDir = expandHome(
    overrides.configDir ||
      process.env.HOST_DOCTOR_CONFIG_DIR ||
      path.join(process.env.XDG_CONFIG_HOME || path.join(home, ".config"), "host-doctor")
  );
  const stateDir = expandHome(
    overrides.stateDir ||
      process.env.HOST_DOCTOR_STATE_DIR ||
      path.join(process.env.XDG_STATE_HOME || path.join(home, ".local", "state"), "host-doctor")
  );
  return {
    configDir,
    stateDir,
    configFile: path.join(configDir, "config.yaml"),
    routesFile: path.join(configDir, "routes.yaml"),
    servicesMetaFile: path.join(configDir, "services-meta.yaml"),
    pluginsDir: path.join(configDir, "plugins.d"),
    authKeyFile: path.join(configDir, "auth.key"),
    reportsDir: path.join(stateDir, "reports"),
    hashesFile: path.join(stateDir, "precollect-hashes.json"),
    fixSessionsFile: path.join(stateDir, "fix-sessions.json"),
    inboxFile: path.join(stateDir, "inbox.json"),
    trashDir: path.join(stateDir, "trash"),
    auditLogFile: path.join(stateDir, "audit.log"),
    serviceLogFile: path.join(stateDir, "service.log"),
    checkupLogFile: path.join(stateDir, "checkup.log"),
  };
}

export function ensureDir(dirPath, mode) {
  fs.mkdirSync(dirPath, { recursive: true, ...(mode ? { mode } : {}) });
}

export function writeFileAtomic(filePath, content, { mode } = {}) {
  ensureDir(path.dirname(filePath));
  const tmp = `${filePath}.tmp.${process.pid}.${Date.now()}`;
  fs.writeFileSync(tmp, content, { encoding: "utf8", ...(mode ? { mode } : {}) });
  if (mode !== undefined) {
    try {
      fs.chmodSync(tmp, mode);
    } catch {}
  }
  fs.renameSync(tmp, filePath);
}
