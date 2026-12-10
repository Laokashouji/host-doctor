import fs from "node:fs";
import { loadOrCreateAuthKey } from "./auth.mjs";
import { listReports, loadConfig, loadRoutes, saveConfig, saveReport, saveRoutes } from "./config.mjs";
import { daemonStatus, installDaemon, uninstallDaemon } from "./daemon.mjs";
import { recordInboxNotification, syncInboxFeeds } from "./inbox.mjs";
import { ensureDir, getPaths } from "./paths.mjs";
import { runCheckup, runScriptChecks } from "./runner.mjs";
import { createDoctorServer, detectLanIp } from "./server.mjs";

function parseArgs(argv) {
  const positionals = [];
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg.startsWith("--")) {
      const eq = arg.indexOf("=");
      if (eq !== -1) {
        flags[arg.slice(2, eq)] = arg.slice(eq + 1);
      } else {
        const key = arg.slice(2);
        const next = argv[i + 1];
        if (next !== undefined && !next.startsWith("--")) {
          flags[key] = next;
          i += 1;
        } else {
          flags[key] = true;
        }
      }
    } else {
      positionals.push(arg);
    }
  }
  return { positionals, flags };
}

function printHelp() {
  console.log(`host-doctor — 本机统一体检控制台与内网认证反向代理网关

用法:
  host-doctor serve [--bind 127.0.0.1] [--port 4700] [--tls-cert ...] [--tls-key ...]
  host-doctor login-url [--host <ip>]             打印一次性登录链接（不含密码泄露到历史）
  host-doctor check [--json]                      运行全部 0-Token 脚本检查
  host-doctor run-checkup [--no-ai] [--notify] [--plugin <id>] [--json]
                                                  运行完整综合体检（0-Token 采集 + AI 合并批跑 + 存档与通知）
  host-doctor report list                         查看已存档的历史体检报告
  host-doctor report push                         从 stdin 推入一份标准体检 JSON 存档
  host-doctor notify --title "..." [--source ...] [--level info|warn|error] [--body "..."]
                                                  写入统一收件箱，并按降噪策略决定是否转发飞书/Webhook
  host-doctor inbox sync                          同步已配置的外部任务产出到统一收件箱
  host-doctor proxy ls                            列出已配置的代理与直连路由
  host-doctor proxy add <port> [--name ...] [--mode port|path] [--ttl 120]
  host-doctor proxy rm <id>
  host-doctor daemon install [--no-timer]         安装并启动后台服务（Linux systemd / macOS launchd）
  host-doctor daemon uninstall                    卸载后台服务
  host-doctor daemon status                       查看后台服务与定时体检状态
  host-doctor init                                初始化 ~/.config/host-doctor/ 默认配置
`);
}

export async function runCli(argv = process.argv.slice(2)) {
  const { positionals, flags } = parseArgs(argv);
  const cmd = positionals[0];
  const sub = positionals[1];
  const paths = getPaths();

  if (!cmd || cmd === "help" || flags.help || flags.h) {
    printHelp();
    return 0;
  }

  if (cmd === "init") {
    ensureDir(paths.configDir);
    ensureDir(paths.pluginsDir);
    ensureDir(paths.stateDir);
    const config = loadConfig(paths);
    if (!fs.existsSync(paths.configFile)) saveConfig(config, paths);
    if (!fs.existsSync(paths.routesFile)) saveRoutes([], paths);
    const keyInfo = loadOrCreateAuthKey(paths);
    console.log(`已初始化配置目录: ${paths.configDir}`);
    console.log(`- 配置文件: ${paths.configFile}`);
    console.log(`- 代理路由: ${paths.routesFile}`);
    console.log(`- 插件目录: ${paths.pluginsDir}`);
    console.log(`- 访问密钥: ${keyInfo.source} (已就绪，运行 host-doctor login-url 获取登录链接)`);
    return 0;
  }

  if (cmd === "login-url") {
    const config = loadConfig(paths);
    const bind = config.server?.bind || "127.0.0.1";
    const port = Number(config.server?.port || 4700);
    const host =
      String(flags.host || config.server?.publicHost || (bind === "0.0.0.0" ? detectLanIp() || "127.0.0.1" : bind));
    const proto = config.server?.tlsCert && config.server?.tlsKey ? "https" : "http";
    const { key } = loadOrCreateAuthKey(paths);
    const needAuth = (bind !== "127.0.0.1" && bind !== "::1" && bind !== "localhost") || Boolean(config.auth?.requireOnLoopback);
    console.log(needAuth ? `${proto}://${host}:${port}/?k=${key}` : `${proto}://${host}:${port}/`);
    return 0;
  }

  if (cmd === "serve") {
    const srv = await createDoctorServer({
      bind: flags.bind ? String(flags.bind) : undefined,
      port: flags.port ? Number(flags.port) : undefined,
      tlsCert: flags["tls-cert"] ? String(flags["tls-cert"]) : undefined,
      tlsKey: flags["tls-key"] ? String(flags["tls-key"]) : undefined,
    });
    const info = await srv.listen();
    console.log(`host-doctor listening on ${info.bindHost}:${info.port} (auth=${info.authEnabled ? "key+cookie" : "loopback-open"})`);
    console.log(`URL: ${info.origin}/`);
    if (info.authEnabled) {
      console.log(`Run "host-doctor login-url" to print the one-click sign-in link.`);
    }
    const shutdown = async () => {
      await srv.close();
      process.exit(0);
    };
    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
    return 0;
  }

  if (cmd === "check") {
    const config = loadConfig(paths);
    const routes = loadRoutes(paths);
    const snapshot = await runScriptChecks({ config, routes, paths });
    if (flags.json) {
      console.log(JSON.stringify(snapshot, null, 2));
    } else {
      console.log(`[${snapshot.status.toUpperCase()}] ${config.hostName} (${snapshot.durationMs}ms, 0 tokens)`);
      for (const p of snapshot.plugins) {
        if (!p.enabled) continue;
        console.log(`  - [${p.status}] ${p.name}: ${p.summary}`);
      }
      if (snapshot.issues.length > 0) {
        console.log("\n需关注项:");
        for (const i of snapshot.issues) {
          console.log(`  * [${i.severity}] ${i.category} · ${i.title}${i.detail ? ` — ${i.detail}` : ""}`);
        }
      }
    }
    return snapshot.status === "error" ? 1 : 0;
  }

  if (cmd === "run-checkup") {
    const config = loadConfig(paths);
    const routes = loadRoutes(paths);
    const { report, saved } = await runCheckup({
      config,
      routes,
      paths,
      includeAi: !flags["no-ai"],
      onlyAiPluginId: flags.plugin ? String(flags.plugin) : null,
      notify: Boolean(flags.notify),
    });
    if (flags.json) {
      console.log(JSON.stringify({ report, saved }, null, 2));
    } else {
      console.log(`[${report.status.toUpperCase()}] ${report.date} ${report.time} · ${report.headline}`);
      console.log(`存档: ${saved.filePath} (脚本 ${report.scriptDurationMs}ms, AI ${report.aiDurationMs}ms)`);
      if (Array.isArray(report.notifications)) {
        for (const n of report.notifications) {
          console.log(`通知 [${n.name}]: ${n.ok ? "OK" : `FAIL (${n.error || n.status})`}`);
        }
      }
    }
    return 0;
  }

  if (cmd === "report") {
    if (sub === "list") {
      const list = listReports(paths);
      if (flags.json) {
        console.log(JSON.stringify(list, null, 2));
      } else if (list.length === 0) {
        console.log("暂无历史报告。");
      } else {
        for (const r of list) {
          console.log(`${r.id}  [${r.status || "ok"}]  ${r.headline || ""}`);
        }
      }
      return 0;
    }
    if (sub === "push") {
      const raw = fs.readFileSync(0, "utf8").trim();
      const parsed = JSON.parse(raw);
      const saved = saveReport(parsed, paths);
      console.log(JSON.stringify({ ok: true, ...saved }));
      return 0;
    }
  }

  if (cmd === "notify") {
    const config = loadConfig(paths);
    let payload = {};
    if (flags["stdin-json"]) {
      const raw = fs.readFileSync(0, "utf8").trim();
      payload = raw ? JSON.parse(raw) : {};
    }
    const bodyText =
      flags.body !== undefined
        ? String(flags.body)
        : flags["body-file"]
          ? fs.readFileSync(String(flags["body-file"]), "utf8")
          : String(payload.body || "");
    const title = String(flags.title || payload.title || "").trim();
    if (!title) {
      console.error("缺少通知标题：请使用 --title \"...\" 或 --stdin-json");
      return 1;
    }
    const out = await recordInboxNotification({
      config,
      paths,
      source: String(flags.source || payload.source || "cli"),
      sourceLabel: String(flags["source-label"] || payload.sourceLabel || flags.source || payload.source || "任务通知"),
      taskId: String(flags["task-id"] || payload.taskId || ""),
      level: String(flags.level || payload.level || "info"),
      title,
      body: bodyText,
      url: String(flags.url || payload.url || ""),
      dedupeKey: String(flags["dedupe-key"] || payload.dedupeKey || ""),
      createdAt: String(flags.time || payload.createdAt || ""),
      forceForward: Boolean(flags["force-forward"] || payload.forceForward),
      skipForward: Boolean(flags["skip-forward"] || payload.skipForward),
    });
    if (flags.json) {
      console.log(JSON.stringify({ ok: true, ...out }, null, 2));
    } else {
      console.log(`[${out.item.level.toUpperCase()}] ${out.item.title} (${out.forwarded ? "已存档并转发" : "已收口至收件箱"})`);
    }
    return 0;
  }

  if (cmd === "inbox" && sub === "sync") {
    const config = loadConfig(paths);
    const out = await syncInboxFeeds({ config, paths });
    console.log(JSON.stringify({ ok: true, ...out }, null, 2));
    return 0;
  }

  if (cmd === "proxy") {
    if (sub === "ls") {
      const routes = loadRoutes(paths);
      if (flags.json) console.log(JSON.stringify(routes, null, 2));
      else if (routes.length === 0) console.log("暂无已保存的自定义路由。");
      else {
        for (const r of routes) {
          console.log(`${r.id}  [${r.mode}]  enabled=${r.enabled}  ${r.upstream || r.url}${r.expiresAt ? `  expires=${r.expiresAt}` : ""}`);
        }
      }
      return 0;
    }
    if (sub === "add") {
      const localPort = Number(positionals[2]);
      if (!Number.isFinite(localPort) || localPort <= 0) {
        console.error("请提供本地端口号，例如: host-doctor proxy add 3000 --ttl 120");
        return 1;
      }
      const routes = loadRoutes(paths);
      const mode = flags.mode === "path" ? "path" : "port";
      const name = String(flags.name || `本地端口 ${localPort}`);
      const id = String(flags.id || `port-${localPort}`);
      const ttlMin = Number(flags.ttl ?? 120);
      const expiresAt = ttlMin > 0 ? new Date(Date.now() + ttlMin * 60 * 1000).toISOString() : null;
      const publicPort = mode === "port" ? Number(flags["public-port"] || 14000 + (localPort % 900)) : null;
      routes.unshift({
        id,
        name,
        mode,
        upstream: `http://127.0.0.1:${localPort}`,
        pathPrefix: mode === "path" ? `/apps/${id}/` : undefined,
        publicPort,
        enabled: true,
        embed: mode === "path",
        expiresAt,
        note: ttlMin > 0 ? `CLI 临时暴露 (${ttlMin} 分钟)` : "CLI 添加",
      });
      saveRoutes(routes, paths);
      console.log(`已添加路由 ${id} (${mode}) -> 127.0.0.1:${localPort}${publicPort ? ` (公开端口 ${publicPort})` : ""}`);
      return 0;
    }
    if (sub === "rm") {
      const id = positionals[2];
      const routes = loadRoutes(paths).filter((r) => r.id !== id);
      saveRoutes(routes, paths);
      console.log(`已移除路由: ${id}`);
      return 0;
    }
  }

  if (cmd === "daemon") {
    if (sub === "install") {
      const out = installDaemon({ paths, includeCheckupTimer: !flags["no-timer"] });
      console.log(`已安装并启动后台服务 (${out.platform}):`);
      for (const f of out.installed) console.log(`  - ${f}`);
      return 0;
    }
    if (sub === "uninstall") {
      uninstallDaemon();
      console.log("已停止并卸载 host-doctor 后台服务。");
      return 0;
    }
    if (sub === "status") {
      console.log(JSON.stringify(daemonStatus(), null, 2));
      return 0;
    }
  }

  console.error(`未知命令: ${argv.join(" ")}`);
  printHelp();
  return 1;
}
