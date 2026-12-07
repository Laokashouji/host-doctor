// Zero-dependency single-file HTML/CSS/JS console for host-doctor (Variant B: Top Single-Row Tabs + Centered Bento).

export function renderConsoleHtml({ authEnabled = false } = {}) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>host-doctor · 宿主机总控台</title>
<style>
  :root {
    --bg: #f4f6f9;
    --surface: #ffffff;
    --surface-2: #f8fafc;
    --surface-3: #eef2f7;
    --border: #e2e8f0;
    --border-strong: #cbd5e1;
    --text: #0f172a;
    --text-2: #334155;
    --muted: #64748b;
    --primary: #2563eb;
    --primary-hover: #1d4ed8;
    --primary-soft: rgba(37, 99, 235, 0.1);
    --green: #15803d;
    --green-bg: #dcfce7;
    --amber: #b45309;
    --amber-bg: #fef3c7;
    --red: #b91c1c;
    --red-bg: #fee2e2;
    --blue: #1d4ed8;
    --blue-bg: #dbeafe;
    --purple: #6d28d9;
    --purple-bg: #ede9fe;
    --gray: #475569;
    --gray-bg: #e2e8f0;
    --code-bg: #0f172a;
    --code-fg: #e2e8f0;
    --radius: 12px;
    --shadow: 0 1px 2px rgba(15, 23, 42, 0.05);
    --shadow-lg: 0 18px 40px rgba(15, 23, 42, 0.16);
  }
  [data-theme="dark"] {
    --bg: #0b1120;
    --surface: #111827;
    --surface-2: #182234;
    --surface-3: #1e293b;
    --border: #243045;
    --border-strong: #334155;
    --text: #f1f5f9;
    --text-2: #cbd5e1;
    --muted: #94a3b8;
    --primary: #3b82f6;
    --primary-hover: #60a5fa;
    --primary-soft: rgba(59, 130, 246, 0.18);
    --green: #4ade80;
    --green-bg: rgba(34, 197, 94, 0.16);
    --amber: #fbbf24;
    --amber-bg: rgba(245, 158, 11, 0.16);
    --red: #f87171;
    --red-bg: rgba(239, 68, 68, 0.18);
    --blue: #60a5fa;
    --blue-bg: rgba(59, 130, 246, 0.18);
    --purple: #c4b5fd;
    --purple-bg: rgba(139, 92, 246, 0.22);
    --gray: #cbd5e1;
    --gray-bg: rgba(148, 163, 184, 0.18);
    --code-bg: #020617;
    --code-fg: #e2e8f0;
    --shadow: 0 1px 3px rgba(0, 0, 0, 0.35);
    --shadow-lg: 0 22px 48px rgba(0, 0, 0, 0.55);
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: var(--bg);
    color: var(--text);
    font: 14px/1.55 -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", "PingFang SC", "Hiragino Sans GB", sans-serif;
  }
  code, pre, .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
  a { color: var(--primary); text-decoration: none; }
  a:hover { text-decoration: underline; }

  .wrap { max-width: 1240px; margin: 0 auto; padding: 18px 20px 44px; }
  header {
    display: flex; align-items: center; justify-content: space-between;
    gap: 14px; flex-wrap: wrap; margin-bottom: 14px;
  }
  .brand { display: flex; align-items: center; gap: 12px; }
  .logo {
    width: 36px; height: 36px; border-radius: 10px;
    background: linear-gradient(135deg, #0f766e, #2563eb);
    color: #fff; font-weight: 800; font-size: 16px; display: grid; place-items: center; flex-shrink: 0;
  }
  .brand h1 { margin: 0; font-size: 18.5px; font-weight: 750; line-height: 1.2; }
  .brand p { margin: 0; font-size: 12px; color: var(--muted); }
  .toolbar { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }

  button, .btn {
    border: 1px solid var(--border-strong); background: var(--surface); color: var(--text);
    padding: 6px 12px; border-radius: 8px; font-size: 13px; font-weight: 500;
    cursor: pointer; display: inline-flex; align-items: center; gap: 6px; font-family: inherit;
    transition: background 0.12s, border-color 0.12s, opacity 0.12s; text-decoration: none;
  }
  button:hover:not(:disabled), .btn:hover { background: var(--surface-2); border-color: var(--primary); text-decoration: none; }
  button:disabled { opacity: 0.48; cursor: not-allowed; }
  button.primary { background: var(--primary); color: #fff; border-color: var(--primary); }
  button.primary:hover:not(:disabled) { background: var(--primary-hover); }
  button.ghost { background: transparent; border-color: transparent; color: var(--muted); }
  button.ghost:hover:not(:disabled) { background: var(--surface-3); color: var(--text); border-color: transparent; }
  button.danger { color: var(--red); border-color: rgba(185, 28, 28, 0.35); }
  button.danger:hover:not(:disabled) { background: var(--red-bg); border-color: var(--red); }
  button.sm, .btn.sm { padding: 4px 10px; font-size: 12px; border-radius: 6px; }
  button.xs, .btn.xs { padding: 2px 8px; font-size: 11.5px; border-radius: 6px; }

  input[type="text"], input[type="number"], select {
    background: var(--surface); color: var(--text); border: 1px solid var(--border-strong);
    border-radius: 8px; padding: 7px 10px; font-size: 13px; font-family: inherit; outline: none;
  }
  input:focus, select:focus { border-color: var(--primary); box-shadow: 0 0 0 3px var(--primary-soft); }

  .tabs {
    display: flex; gap: 4px; border-bottom: 1px solid var(--border);
    margin-bottom: 18px; overflow-x: auto;
  }
  .tab {
    border: none; border-bottom: 2.5px solid transparent; background: transparent;
    color: var(--muted); padding: 10px 15px; border-radius: 0; font-size: 14px; font-weight: 600;
    white-space: nowrap;
  }
  .tab:hover { color: var(--text); background: transparent; border-color: transparent; }
  .tab.active { color: var(--primary); border-bottom-color: var(--primary); }

  .tag {
    display: inline-flex; align-items: center; gap: 5px;
    font-size: 11.5px; font-weight: 600; padding: 2px 8px; border-radius: 999px; line-height: 1.5; white-space: nowrap;
  }
  .tag.green { background: var(--green-bg); color: var(--green); }
  .tag.amber { background: var(--amber-bg); color: var(--amber); }
  .tag.red { background: var(--red-bg); color: var(--red); }
  .tag.blue { background: var(--blue-bg); color: var(--blue); }
  .tag.purple { background: var(--purple-bg); color: var(--purple); }
  .tag.gray { background: var(--gray-bg); color: var(--gray); }

  .dot { width: 7px; height: 7px; border-radius: 50%; display: inline-block; flex-shrink: 0; }
  .dot.green { background: #22c55e; }
  .dot.amber { background: #f59e0b; }
  .dot.red { background: #ef4444; }
  .dot.gray { background: #94a3b8; }

  .toggle {
    position: relative; width: 34px; height: 19px; border-radius: 999px;
    background: var(--border-strong); border: none; padding: 0; flex-shrink: 0;
    cursor: pointer; transition: background 0.15s;
  }
  .toggle::after {
    content: ""; position: absolute; top: 2px; left: 2px;
    width: 15px; height: 15px; border-radius: 50%; background: #fff;
    transition: transform 0.15s; box-shadow: 0 1px 2px rgba(0,0,0,0.2);
  }
  .toggle.on { background: var(--primary); }
  .toggle.on::after { transform: translateX(15px); }

  .kpi-row { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-bottom: 16px; }
  @media (max-width: 780px) { .kpi-row { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  .kpi { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 14px 16px; box-shadow: var(--shadow); }
  .kpi-val { font-size: 24px; font-weight: 750; margin-top: 4px; letter-spacing: -0.02em; }

  .bento { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); gap: 16px; align-items: start; }
  @media (max-width: 900px) { .bento { grid-template-columns: 1fr; } }

  .card {
    background: var(--surface); border: 1px solid var(--border);
    border-radius: var(--radius); padding: 16px 18px; box-shadow: var(--shadow);
  }
  .card-title { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 12px; }
  .card-title h3 { margin: 0; font-size: 15px; font-weight: 650; }
  .muted { color: var(--muted); }
  .small { font-size: 12px; }

  .pills { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .pill {
    padding: 4px 11px; border-radius: 999px; font-size: 12.5px; font-weight: 500;
    border: 1px solid var(--border); background: var(--surface); color: var(--muted);
  }
  .pill.active { background: var(--primary-soft); color: var(--primary); border-color: var(--primary); font-weight: 600; }

  .table-wrap { overflow-x: auto; }
  table.data { width: 100%; border-collapse: collapse; font-size: 13px; }
  table.data th {
    text-align: left; font-size: 11.5px; font-weight: 600; color: var(--muted);
    padding: 8px 10px; border-bottom: 1px solid var(--border); white-space: nowrap;
  }
  table.data td { padding: 10px 10px; border-bottom: 1px solid var(--border); vertical-align: middle; }
  table.data tr:last-child td { border-bottom: none; }
  table.data tr:hover td { background: var(--surface-2); }
  table.data tr.risk-row td { background: rgba(245, 158, 11, 0.06); }
  table.data tr.err-row td { background: rgba(239, 68, 68, 0.06); }

  .bar-track { height: 7px; border-radius: 999px; background: var(--surface-3); overflow: hidden; }
  .bar-fill { height: 100%; border-radius: 999px; transition: width 0.25s; }
  .bar-fill.green { background: #22c55e; }
  .bar-fill.amber { background: #f59e0b; }
  .bar-fill.red { background: #ef4444; }
  .bar-fill.blue { background: var(--primary); }

  .subnav {
    display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
    padding: 8px 10px; background: var(--surface); border: 1px solid var(--border);
    border-radius: 10px; margin-bottom: 14px;
  }
  .subpill { border: none; background: transparent; color: var(--muted); padding: 6px 12px; border-radius: 7px; font-weight: 600; }
  .subpill.active { background: var(--primary); color: #fff; }

  .embed-shell {
    border: 1px solid var(--border); border-radius: var(--radius); overflow: hidden;
    background: var(--surface); box-shadow: var(--shadow);
  }
  .embed-bar {
    display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
    padding: 8px 14px; background: var(--surface-2); border-bottom: 1px solid var(--border); font-size: 12px;
  }
  .embed-iframe { width: 100%; height: calc(100vh - 250px); min-height: 620px; border: 0; display: block; background: var(--bg); }

  .report-split { display: grid; grid-template-columns: 260px minmax(0, 1fr); gap: 14px; align-items: start; }
  @media (max-width: 820px) { .report-split { grid-template-columns: 1fr; } }
  .report-item {
    width: 100%; text-align: left; background: var(--surface); border: 1px solid var(--border);
    border-radius: 9px; padding: 10px 12px; display: flex; flex-direction: column; gap: 4px;
  }
  .report-item.active { border-color: var(--primary); background: var(--primary-soft); }

  .job-bar {
    margin-bottom: 14px; padding: 10px 14px; border-radius: 10px;
    background: var(--blue-bg); color: var(--blue); border: 1px solid rgba(37, 99, 235, 0.25);
    display: flex; align-items: center; justify-content: space-between; gap: 10px; font-size: 13px;
  }

  .modal-backdrop {
    position: fixed; inset: 0; background: rgba(15, 23, 42, 0.5);
    z-index: 120; display: grid; place-items: center; padding: 16px;
  }
  .modal-box {
    width: min(94vw, 620px); max-height: 84vh; overflow-y: auto;
    background: var(--surface); border: 1px solid var(--border);
    border-radius: 14px; box-shadow: var(--shadow-lg); padding: 18px 20px;
  }
  .log-box {
    background: var(--code-bg); color: var(--code-fg);
    padding: 12px 14px; border-radius: 9px; font-size: 12px; line-height: 1.6;
    overflow-x: auto; white-space: pre-wrap; margin: 10px 0 0; max-height: 60vh;
  }
  .toast {
    position: fixed; top: 16px; right: 16px; z-index: 220;
    background: #0f172a; color: #f8fafc; padding: 10px 14px; border-radius: 10px;
    font-size: 13px; box-shadow: var(--shadow-lg); border: 1px solid rgba(148,163,184,0.3); max-width: 400px;
  }
  .sel-cb {
    width: 15px; height: 15px; accent-color: var(--primary); cursor: pointer; flex-shrink: 0; margin: 2px 0 0;
  }
  .sel-row { transition: background 0.12s; }
  .sel-row.selected, table.data tr.selected td { background: var(--primary-soft) !important; }
  .sel-dock {
    position: fixed; bottom: 18px; left: 50%; transform: translateX(-50%); z-index: 110;
    display: flex; align-items: center; gap: 10px; flex-wrap: wrap; justify-content: center;
    padding: 9px 14px; border-radius: 999px;
    background: #0f172a; color: #f8fafc;
    border: 1px solid rgba(148, 163, 184, 0.35); box-shadow: var(--shadow-lg);
    max-width: min(94vw, 720px);
  }
  .sel-dock button {
    background: rgba(255,255,255,0.1); color: #f8fafc; border-color: rgba(255,255,255,0.2);
  }
  .sel-dock button:hover { background: rgba(255,255,255,0.2); border-color: rgba(255,255,255,0.4); }
  .sel-dock button.primary { background: #2563eb; border-color: #2563eb; color: #fff; }
  .sel-dock button.primary:hover { background: #1d4ed8; }
  textarea.prompt-box {
    width: 100%; min-height: 240px; resize: vertical;
    background: var(--code-bg); color: var(--code-fg);
    border: 1px solid var(--border-strong); border-radius: 9px;
    padding: 12px; font: 12.5px/1.6 ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  }
  .sel-chip {
    display: inline-flex; align-items: center; gap: 6px; padding: 3px 9px;
    border-radius: 999px; background: var(--surface-2); border: 1px solid var(--border);
    font-size: 12px; max-width: 100%;
  }
  .sel-chip button { padding: 0 3px; border: none; background: transparent; font-size: 12px; color: var(--muted); }
  .sel-chip button:hover { color: var(--red); background: transparent; }
  body.has-selection { padding-bottom: 84px; }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div class="brand">
      <div class="logo">D</div>
      <div>
        <h1 id="hdr-title">host-doctor</h1>
        <p id="hdr-sub">正在加载宿主机状态...</p>
      </div>
    </div>
    <div class="toolbar">
      <button class="sm" id="btn-refresh">刷新检查</button>
      <button class="sm primary" id="btn-new-proxy">+ 暴露端口</button>
      <button class="sm" id="btn-sys-log">系统日志</button>
      <button class="sm" id="btn-theme">🌙</button>
      ${authEnabled ? `<button class="sm ghost" id="btn-logout">退出</button>` : ""}
    </div>
  </header>

  <nav class="tabs" id="main-tabs"></nav>
  <div id="job-banner"></div>
  <main id="view"></main>
</div>

<div id="selection-dock"></div>
<div id="modal-root"></div>
<div id="toast-root"></div>

<script>
const state = {
  tab: localStorage.getItem("hd_tab") || "overview",
  pluginSub: "",
  serviceFilter: "all",
  scheduleFilter: "all",
  selectedReportId: null,
  theme: localStorage.getItem("hd_theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"),
  data: null,
  loading: false,
  modal: null,
  toast: null,
  selected: new Map(),
  aiCustomNote: "",
};

const itemCatalog = new Map();
let toastTimer = null;
let jobPollTimer = null;

function esc(s) {
  return String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

function showToast(msg) {
  state.toast = msg;
  document.getElementById("toast-root").innerHTML = msg ? '<div class="toast">' + esc(msg) + '</div>' : "";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { state.toast = null; document.getElementById("toast-root").innerHTML = ""; }, 3200);
}

// Works over both HTTPS/localhost AND plain LAN HTTP (where navigator.clipboard is unavailable).
async function copyTextSafe(text) {
  const str = String(text ?? "");
  if (window.isSecureContext && navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(str);
      return true;
    } catch {}
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = str;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-9999px";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return Boolean(ok);
  } catch {
    return false;
  }
}

function regItem(key, item) {
  itemCatalog.set(key, { key, ...item });
  if (state.selected.has(key)) state.selected.set(key, { key, ...item });
  return key;
}

function renderCb(key) {
  const checked = state.selected.has(key) ? " checked" : "";
  return '<input type="checkbox" class="sel-cb" data-sel-key="' + esc(key) + '"' + checked + ' title="勾选后可复制给 AI 处理" />';
}

function buildAiPrompt(items, customNote, host) {
  const hostName = host?.name || "devbox";
  const hostIp = host?.publicHost ? "，" + host.publicHost : "";
  const lines = [];
  lines.push("请帮我排查并处理以下从 host-doctor（宿主机 \`" + hostName + "\`" + hostIp + "）选中的 " + items.length + " 项内容：");
  if (customNote && customNote.trim()) {
    lines.push("补充要求：" + customNote.trim());
  }
  lines.push("");
  items.forEach((item, idx) => {
    lines.push((idx + 1) + ". " + item.header);
    for (const d of (item.details || [])) {
      if (d) lines.push("   - " + d);
    }
    lines.push("");
  });
  lines.push("处理要求：");
  lines.push("- 先核实每项当前真实状态与根因再动手；涉及停服、删除或不可逆变更前先说明影响，废弃 systemd 服务优先用 host-doctor 移入回收站。");
  lines.push("- 可运行 \`host-doctor check --json\` 自查最新实时状态；配置位于 \`~/.config/host-doctor/\`，状态与报告位于 \`~/.local/state/host-doctor/\`。");
  return lines.join("\\n");
}

function renderSelectionDock() {
  const dock = document.getElementById("selection-dock");
  const count = state.selected.size;
  document.body.classList.toggle("has-selection", count > 0);
  if (count === 0) {
    dock.innerHTML = "";
    return;
  }
  const countsByKind = {};
  for (const item of state.selected.values()) {
    countsByKind[item.kind] = (countsByKind[item.kind] || 0) + 1;
  }
  const breakdown = Object.entries(countsByKind).map(([k, n]) => n + " " + k).join(" · ");
  dock.innerHTML =
    '<span style="font-weight:650;font-size:13px">已选 ' + count + ' 项</span>' +
    '<span style="font-size:12px;color:#94a3b8">' + esc(breakdown) + '</span>' +
    '<button class="sm primary" data-act="copy-ai-selected">📋 复制给 AI</button>' +
    '<button class="sm" data-act="open-ai-preview">预览 / 加说明</button>' +
    '<button class="sm" data-act="clear-selection">清空</button>';
}

async function api(url, opts = {}) {
  const headers = { ...(opts.headers || {}) };
  if (opts.body && !headers["Content-Type"]) headers["Content-Type"] = "application/json";
  const res = await fetch(url, { ...opts, headers });
  if (res.status === 401) {
    location.reload();
    throw new Error("未登录");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) throw new Error(data.error || ("HTTP " + res.status));
  return data;
}

function statusTag(st) {
  const map = {
    ok: ["green", "正常"], online: ["green", "在线"], running: ["green", "运行中"],
    warn: ["amber", "需关注"], paused: ["gray", "已暂停"], disabled: ["gray", "已停用"],
    stopped: ["gray", "已停止"], error: ["red", "异常"],
  };
  const [c, l] = map[st] || ["gray", st || "未知"];
  const dotC = c === "green" ? "green" : c === "amber" ? "amber" : c === "red" ? "red" : "gray";
  return '<span class="tag ' + c + '"><span class="dot ' + dotC + '"></span>' + esc(l) + '</span>';
}

function fmtTtl(route) {
  if (!route.enabled) return "已关闭";
  if (route.mode === "direct") return "直连书签";
  if (!route.expiresAt) return "常驻";
  const diffMin = Math.round((Date.parse(route.expiresAt) - Date.now()) / 60000);
  if (diffMin <= 0) return "已过期";
  if (diffMin < 60) return "剩 " + diffMin + " 分钟";
  const h = Math.floor(diffMin / 60);
  const m = diffMin % 60;
  return "剩 " + h + " 小时" + (m ? " " + m + " 分" : "");
}

function fmtIsoShort(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso);
  const p = (n) => String(n).padStart(2, "0");
  return p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds());
}

function findPlugin(id) {
  return (state.data?.snapshot?.plugins || []).find((p) => p.pluginId === id);
}

async function loadOverview(refresh = false) {
  state.loading = true;
  try {
    state.data = await api("/api/overview" + (refresh ? "?refresh=1" : ""));
    if (!state.selectedReportId && state.data.reports?.length) {
      state.selectedReportId = state.data.reports[0].id;
    }
    const embedRoutes = (state.data.routes || []).filter((r) => r.enabled && r.mode === "path" && r.embed);
    if (!state.pluginSub) {
      state.pluginSub = embedRoutes[0]?.id || "__manage__";
    }
    syncJobPolling();
    render();
  } catch (err) {
    showToast("加载失败: " + err.message);
  } finally {
    state.loading = false;
  }
}

function syncJobPolling() {
  const hasRunning = (state.data?.jobs || []).some((j) => j.status === "running");
  if (hasRunning && !jobPollTimer) {
    jobPollTimer = setInterval(async () => {
      try {
        const res = await api("/api/jobs");
        state.data.jobs = res.jobs;
        const stillRunning = res.jobs.some((j) => j.status === "running");
        if (!stillRunning) {
          clearInterval(jobPollTimer);
          jobPollTimer = null;
          await loadOverview(false);
          showToast("后台任务已完成");
        } else {
          renderJobBanner();
        }
      } catch {}
    }, 2000);
  } else if (!hasRunning && jobPollTimer) {
    clearInterval(jobPollTimer);
    jobPollTimer = null;
  }
}

function renderJobBanner() {
  const running = (state.data?.jobs || []).filter((j) => j.status === "running");
  const el = document.getElementById("job-banner");
  if (running.length === 0) { el.innerHTML = ""; return; }
  el.innerHTML = running.map((j) =>
    '<div class="job-bar"><span>⏳ 正在执行：<strong>' + esc(j.label) + '</strong>（开始于 ' + esc(fmtIsoShort(j.startedAt)) + '）</span><span class="small">完成后自动刷新</span></div>'
  ).join("");
}

function renderTabs() {
  const snap = state.data?.snapshot;
  const issueCount = (snap?.issues || []).length;
  const overall = snap?.status || "ok";
  const badge = issueCount ? ' <span class="tag ' + (overall === "error" ? "red" : "amber") + '" style="margin-left:4px">' + issueCount + '</span>' : "";
  const tabs = [
    ["overview", "总览" + badge],
    ["reports", "体检报告"],
    ["services", "服务与端口"],
    ["schedules", "定时任务"],
    ["proxies", "内网代理"],
    ["plugins", "工具插件"],
  ];
  document.getElementById("main-tabs").innerHTML = tabs
    .map(([k, label]) => '<button class="tab ' + (state.tab === k ? "active" : "") + '" data-act="tab" data-val="' + k + '">' + label + "</button>")
    .join("");
}

function renderOverview() {
  const snap = state.data.snapshot;
  const issues = snap.issues || [];
  const svcs = findPlugin("services")?.data?.services || [];
  const scheds = findPlugin("schedules")?.data?.items || [];
  const metrics = findPlugin("host-metrics")?.data || {};
  const routes = state.data.routes || [];
  const latestReport = (state.data.reports || [])[0];

  const runningSvcs = svcs.filter((s) => s.status === "running").length;
  const exposedSvcs = svcs.filter((s) => s.exposure === "exposed-risk").length;
  const activeRoutes = routes.filter((r) => r.enabled).length;
  const peakDisk = (metrics.disks || []).reduce((a, b) => (!a || b.usedPct > a.usedPct ? b : a), null);

  return \`
    <div class="kpi-row">
      <div class="kpi">
        <div class="small muted">全机需关注</div>
        <div class="kpi-val" style="color:\${snap.status === "error" ? "var(--red)" : snap.status === "warn" ? "var(--amber)" : "var(--green)"}">\${issues.length} 项</div>
        <div class="small muted">\${issues.length === 0 ? "全部健康，可直接关闭" : "详见下方异常卡片"}</div>
      </div>
      <div class="kpi">
        <div class="small muted">运行中服务 / 代理</div>
        <div class="kpi-val">\${runningSvcs} / \${activeRoutes}</div>
        <div class="small muted">\${exposedSvcs ? exposedSvcs + " 个 0.0.0.0 临时暴露" : "无裸露风险进程"}</div>
      </div>
      <div class="kpi">
        <div class="small muted">统一任务中心</div>
        <div class="kpi-val">\${scheds.length} 项</div>
        <div class="small muted">\${(findPlugin("schedules")?.data?.sources || []).filter(s => s.enabled).map(s => s.label).join(" · ") || "—"}</div>
      </div>
      <div class="kpi">
        <div class="small muted">磁盘最高水位</div>
        <div class="kpi-val">\${peakDisk ? peakDisk.usedPct + "%" : "—"}</div>
        <div class="small muted">\${peakDisk ? esc(peakDisk.mount) + " (剩 " + esc(peakDisk.avail) + ")" : ""} · 内存 \${metrics.memUsedPct ?? "—"}%</div>
      </div>
    </div>

    <div class="bento">
      <div style="display:flex;flex-direction:column;gap:14px">
        <div class="card">
          <div class="card-title">
            <div style="display:flex;align-items:center;gap:8px">
              <h3>异常与待办</h3>
              \${issues.length ? '<button class="xs ghost" data-act="select-group" data-group="overview-issues">全选异常</button>' : ""}
            </div>
            \${statusTag(snap.status)}
          </div>
          \${issues.length === 0
            ? '<div style="padding:10px 0;color:var(--green);font-weight:600">✓ 当前无异常项，0-Token 巡检全部通过。</div>'
            : issues.map((iss, idx) => {
                const key = regItem("issue:" + iss.pluginId + ":" + idx + ":" + iss.title, {
                  kind: "异常",
                  group: "overview-issues",
                  header: "[异常 · " + (iss.category || iss.pluginName) + "] " + iss.title,
                  details: [
                    "严重级别：" + iss.severity,
                    "来源插件：" + iss.pluginName + " (" + iss.pluginId + ")",
                    iss.detail ? "详情：" + iss.detail : "",
                  ].filter(Boolean),
                });
                const selCls = state.selected.has(key) ? " selected" : "";
                return \`
              <div class="sel-row\${selCls}" style="padding:10px 6px;margin:0 -6px;border-radius:8px;border-top:1px solid var(--border);display:flex;justify-content:space-between;gap:10px;align-items:flex-start">
                <div style="display:flex;gap:9px;align-items:flex-start;min-width:0">
                  \${renderCb(key)}
                  <div style="min-width:0">
                    <div style="display:flex;gap:6px;align-items:center;margin-bottom:3px">
                      \${statusTag(iss.severity)}
                      <span class="small muted">\${esc(iss.category)}</span>
                    </div>
                    <div style="font-weight:600;font-size:13.5px">\${esc(iss.title)}</div>
                    \${iss.detail ? '<div class="small muted">' + esc(iss.detail) + '</div>' : ""}
                  </div>
                </div>
                <button class="xs" data-act="tab" data-val="\${iss.pluginId === "services" ? "services" : iss.pluginId === "schedules" ? "schedules" : "plugins"}">去处理</button>
              </div>\`;
              }).join("")
          }
        </div>

        <div class="card">
          <div class="card-title">
            <h3>统一任务快览</h3>
            <button class="ghost sm" data-act="tab" data-val="schedules">全部 \${scheds.length} 项 →</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px">
            \${scheds.slice(0, 6).map((t) => \`
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:13px">
                <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
                  <strong>\${esc(t.name)}</strong> <span class="small muted">(\${esc(t.sourceLabel)})</span>
                </span>
                <span style="display:inline-flex;align-items:center;gap:8px;flex-shrink:0">
                  <span class="small muted">\${esc(t.cadenceHuman)}</span>
                  \${statusTag(t.status)}
                </span>
              </div>\`).join("") || '<div class="muted small">暂无已启用的定时任务</div>'}
          </div>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:14px">
        <div class="card">
          <div class="card-title">
            <h3>工具入口与内网代理</h3>
            <button class="xs primary" data-act="open-new-proxy">+ 暴露端口</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px">
            \${routes.filter(r => r.enabled).map((r) => \`
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--border);border-radius:9px;background:var(--surface-2)">
                <div style="min-width:0">
                  <div style="font-weight:600;font-size:13px">\${esc(r.name)} <span class="small muted">· \${esc(fmtTtl(r))}</span></div>
                  <div class="mono small muted" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">\${esc(r.publicUrl)}</div>
                </div>
                <div style="display:flex;gap:5px;flex-shrink:0">
                  \${r.mode === "path" && r.embed
                    ? '<button class="xs primary" data-act="open-embed" data-val="' + esc(r.id) + '">页内打开</button>'
                    : '<a class="btn xs" href="' + esc(r.publicUrl) + '" target="_blank" rel="noopener">打开 ↗</a>'
                  }
                </div>
              </div>\`).join("") || '<div class="muted small">暂无已启用的代理或直连入口</div>'}
          </div>
        </div>

        <div class="card">
          <div class="card-title">
            <h3>最新综合体检报告</h3>
            <button class="ghost sm" data-act="tab" data-val="reports">历史记录 →</button>
          </div>
          \${latestReport ? \`
            <div class="small muted" style="margin-bottom:8px">\${esc(latestReport.date)} \${esc(latestReport.time || "")} · \${esc(latestReport.headline || "")}</div>
            \${(latestReport.aiFindings || []).map((f) => \`
              <div style="font-size:13px;padding:6px 0;border-top:1px solid var(--border)">
                \${statusTag(f.status)} <strong style="margin-left:4px">\${esc(f.plugin || f.pluginId)}</strong>：\${esc(f.text)}
              </div>\`).join("") || '<div class="small muted">本次为纯 0-Token 存档，尚无 AI 语义条目。</div>'}
          \` : '<div class="small muted">暂无历史体检存档。可在「体检报告」点「立即运行综合体检」。</div>'}
        </div>
      </div>
    </div>
  \`;
}

function renderReports() {
  const reports = state.data.reports || [];
  const current = reports.find((r) => r.id === state.selectedReportId) || reports[0];
  return \`
    <div class="report-split">
      <div class="card" style="padding:12px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;padding:0 4px">
          <strong style="font-size:13.5px">历史体检记录</strong>
          <button class="xs primary" data-act="run-checkup">立即批跑</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px">
          \${reports.map((r) => \`
            <button class="report-item \${current && r.id === current.id ? "active" : ""}" data-act="select-report" data-id="\${esc(r.id)}">
              <div style="display:flex;justify-content:space-between;align-items:center;width:100%">
                <strong>\${esc(r.id)}</strong>
                \${statusTag(r.status)}
              </div>
              <div class="small muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;width:100%">\${esc(r.headline || "—")}</div>
            </button>\`).join("") || '<div class="small muted" style="padding:12px 4px">暂无历史报告</div>'}
        </div>
      </div>

      <div class="card">
        \${!current ? '<div class="muted" style="padding:20px 0">点击左侧「立即批跑」生成第一份体检报告。</div>' : \`
          <div class="card-title">
            <div>
              <h3>\${esc(current.date)} \${esc(current.time || "")} · 综合体检报告</h3>
              <div class="small muted">0-Token 采集 \${current.scriptDurationMs ? (current.scriptDurationMs/1000).toFixed(1) + "s" : "—"} · AI 语义批跑 \${current.aiDurationMs ? (current.aiDurationMs/1000).toFixed(1) + "s" : "未运行"}</div>
            </div>
            <div style="display:flex;gap:8px;align-items:center">
              <button class="xs" data-act="open-log" data-kind="checkup" data-title="定时体检运行日志">运行日志</button>
              \${statusTag(current.status)}
            </div>
          </div>
          <p style="margin:0 0 14px;font-weight:600">\${esc(current.headline || "")}</p>

          \${(current.quotas?.length || current.auth?.length) ? \`
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;margin-bottom:14px">
              \${current.quotas?.length ? \`
                <div style="padding:12px;border:1px solid var(--border);border-radius:10px;background:var(--surface-2)">
                  <div class="small muted" style="margin-bottom:8px;font-weight:600">订阅配额余量</div>
                  \${current.quotas.map((q) => {
                    const pct = Number(q.remaining_pct);
                    const hasPct = Number.isFinite(pct);
                    return \`
                      <div style="margin-bottom:8px">
                        <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:3px">
                          <span class="mono">\${esc(q.name)}</span>
                          <strong>\${hasPct ? pct + "%" : esc(q.note || "未知")}</strong>
                        </div>
                        \${hasPct ? '<div class="bar-track"><div class="bar-fill ' + (pct >= 50 ? "green" : pct >= 20 ? "amber" : "red") + '" style="width:' + pct + '%"></div></div>' : ""}
                      </div>\`;
                  }).join("")}
                </div>\` : ""}
              \${current.auth?.length ? \`
                <div style="padding:12px;border:1px solid var(--border);border-radius:10px;background:var(--surface-2)">
                  <div class="small muted" style="margin-bottom:8px;font-weight:600">CLI 登录态</div>
                  <div style="display:flex;flex-direction:column;gap:7px">
                    \${current.auth.map((a) => \`
                      <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px">
                        <span><strong>\${esc(a.name)}</strong> \${a.ttl ? '<span class="muted">· ' + esc(a.ttl) + '</span>' : ""}</span>
                        \${statusTag(a.status)}
                      </div>\`).join("")}
                  </div>
                </div>\` : ""}
            </div>\` : ""}

          \${current.aiFindings?.length ? \`
            <div style="padding:12px 14px;border:1px solid var(--border);border-radius:10px;background:var(--surface-2);margin-bottom:14px">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
                <span class="small muted" style="font-weight:600">AI 语义检查结论</span>
                <button class="xs ghost" data-act="select-group" data-group="report-ai">全选</button>
              </div>
              \${current.aiFindings.map((f, idx) => {
                const key = regItem("rep-ai:" + current.id + ":" + idx, {
                  kind: "AI结论",
                  group: "report-ai",
                  header: "[AI体检 · " + (f.plugin || f.pluginId) + " · " + f.status + "] " + f.text,
                  details: ["报告日期：" + current.date + (current.time ? " " + current.time : "")],
                });
                const selCls = state.selected.has(key) ? " selected" : "";
                return \`
                <div class="sel-row\${selCls}" style="display:flex;gap:9px;align-items:flex-start;padding:7px 6px;margin:0 -6px;border-radius:7px;border-top:1px solid var(--border);font-size:13px">
                  \${renderCb(key)}
                  \${statusTag(f.status)}
                  <div><strong>\${esc(f.plugin || f.pluginId)}</strong>：\${esc(f.text)}</div>
                </div>\`;
              }).join("")}
            </div>\` : ""}

          \${current.issues?.length ? \`
            <div style="padding:12px 14px;border:1px solid var(--border);border-radius:10px;background:var(--surface-2);margin-bottom:14px">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
                <span class="small muted" style="font-weight:600">记录到的异常与需关注 (\${current.issues.length})</span>
                <button class="xs ghost" data-act="select-group" data-group="report-issues">全选</button>
              </div>
              \${current.issues.map((i, idx) => {
                const key = regItem("rep-iss:" + current.id + ":" + idx, {
                  kind: "报告异常",
                  group: "report-issues",
                  header: "[报告异常 · " + (i.category || "体检") + "] " + i.title,
                  details: [
                    "报告日期：" + current.date,
                    i.detail ? "详情：" + i.detail : "",
                  ].filter(Boolean),
                });
                const selCls = state.selected.has(key) ? " selected" : "";
                return \`
                <div class="sel-row\${selCls}" style="display:flex;gap:9px;align-items:flex-start;padding:7px 6px;margin:0 -6px;border-radius:7px;border-top:1px solid var(--border);font-size:13px">
                  \${renderCb(key)}
                  \${statusTag(i.severity)}
                  <div><strong>\${esc(i.category ? i.category + " · " : "")}\${esc(i.title)}</strong>\${i.detail ? "：" + esc(i.detail) : ""}</div>
                </div>\`;
              }).join("")}
            </div>\` : ""}

          \${current.suggestions?.length ? \`
            <div style="padding:12px 14px;border:1px solid var(--border);border-radius:10px;background:var(--surface-2)">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                <span class="small muted" style="font-weight:600">优化与清单建议</span>
                <button class="xs ghost" data-act="select-group" data-group="report-sugs">全选</button>
              </div>
              <div style="display:flex;flex-direction:column;gap:4px">
                \${current.suggestions.map((s, idx) => {
                  const key = regItem("rep-sug:" + current.id + ":" + idx, {
                    kind: "建议",
                    group: "report-sugs",
                    header: "[体检建议 · " + current.date + "] " + s,
                    details: [],
                  });
                  const selCls = state.selected.has(key) ? " selected" : "";
                  return '<div class="sel-row' + selCls + '" style="display:flex;gap:9px;align-items:flex-start;padding:5px 6px;margin:0 -6px;border-radius:7px;font-size:13px">' + renderCb(key) + '<span>' + esc(s) + '</span></div>';
                }).join("")}
              </div>
            </div>\` : ""}
        \`}
      </div>
    </div>
  \`;
}

function renderServices() {
  const svcData = findPlugin("services")?.data || { services: [], trash: [] };
  const services = svcData.services || [];
  const trash = svcData.trash || [];
  const visible = services.filter((s) => {
    if (state.serviceFilter === "risk") return s.exposure === "exposed-risk" || s.status === "disabled" || s.status === "error" || s.kind === "backup-file";
    if (state.serviceFilter === "protected") return s.protected;
    return true;
  });

  const exposureTag = (exp) => {
    if (exp === "exposed-risk") return '<span class="tag red">0.0.0.0 裸露风险</span>';
    if (exp === "lan-auth") return '<span class="tag blue">内网 · 已鉴权</span>';
    if (exp === "proxied") return '<span class="tag purple">经 Doctor 代理</span>';
    if (exp === "lan-open") return '<span class="tag amber">内网监听</span>';
    if (exp === "local") return '<span class="tag gray">仅本机 127.0.0.1</span>';
    return '<span class="tag gray">无监听</span>';
  };

  return \`
    <div class="card">
      <div class="card-title">
        <div>
          <h3>本机服务与监听端口</h3>
          <div class="muted small">保护名单隐藏停机按钮；清理废弃服务先移入本地回收站，可随时一键还原</div>
        </div>
        <div class="pills">
          <button class="pill \${state.serviceFilter === "all" ? "active" : ""}" data-act="svc-filter" data-val="all">全部 (\${services.length})</button>
          <button class="pill \${state.serviceFilter === "risk" ? "active" : ""}" data-act="svc-filter" data-val="risk">需关注/残留</button>
          <button class="pill \${state.serviceFilter === "protected" ? "active" : ""}" data-act="svc-filter" data-val="protected">核心保护</button>
          <button class="pill \${state.serviceFilter === "trash" ? "active" : ""}" data-act="svc-filter" data-val="trash">回收站 (\${trash.length})</button>
        </div>
      </div>

      \${state.serviceFilter === "trash" ? \`
        <div class="table-wrap">
          <table class="data">
            <thead><tr><th>已归档单元</th><th>归档时间</th><th>原始路径</th><th style="text-align:right">操作</th></tr></thead>
            <tbody>
              \${trash.map((t) => \`
                <tr>
                  <td class="mono" style="font-weight:600">\${esc(t.id)}</td>
                  <td class="small muted">\${esc(t.archivedAt)}</td>
                  <td class="mono small muted">\${esc((t.moved || []).map(m => m.originalPath).join(", "))}</td>
                  <td style="text-align:right"><button class="sm" data-act="restore-svc" data-id="\${esc(t.trashId)}">一键还原</button></td>
                </tr>\`).join("") || '<tr><td colspan="4" class="muted" style="text-align:center;padding:24px">回收站为空</td></tr>'}
            </tbody>
          </table>
        </div>
      \` : \`
        <div class="table-wrap">
          <table class="data">
            <thead>
              <tr><th style="width:28px"><input type="checkbox" class="sel-cb" data-select-all="services-list" title="全选当前列表" /></th><th>服务 / 进程</th><th>状态</th><th>监听地址</th><th>暴露方式</th><th>说明</th><th style="text-align:right">操作</th></tr>
            </thead>
            <tbody>
              \${visible.map((s) => {
                const key = regItem("svc:" + s.id, {
                  kind: "服务",
                  group: "services-list",
                  header: "[服务 · " + s.kind + " · " + s.status + "] " + s.name,
                  details: [
                    "监听：" + s.listen + " (" + s.exposure + ")",
                    "运行状态：" + s.uptime + (s.protected ? " · 核心保护" : ""),
                    s.filePath ? "单元文件：" + s.filePath : "",
                    s.pid ? "PID：" + s.pid : "",
                    s.note ? "说明：" + s.note : "",
                  ].filter(Boolean),
                });
                const cls = [
                  s.status === "error" ? "err-row" : s.exposure === "exposed-risk" ? "risk-row" : "",
                  state.selected.has(key) ? "selected" : "",
                ].filter(Boolean).join(" ");
                return \`
                <tr class="\${cls}">
                  <td>\${renderCb(key)}</td>
                  <td>
                    <div style="font-weight:600" class="mono">\${esc(s.name)}</div>
                    <div class="small muted">\${esc(s.kind)} · \${esc(s.uptime)}</div>
                  </td>
                  <td>\${statusTag(s.status)}</td>
                  <td class="mono small">\${esc(s.listen)}</td>
                  <td>\${exposureTag(s.exposure)}</td>
                  <td class="small muted">\${esc(s.note)}</td>
                  <td style="text-align:right;white-space:nowrap">
                    \${s.protected
                      ? '<span class="tag blue">核心保护</span>'
                      : \`
                        \${s.kind === "systemd" ? '<button class="xs" data-act="open-log" data-kind="unit" data-path="' + esc(s.id) + '" data-title="' + esc(s.id) + '">状态</button>' : ""}
                        \${s.status === "running"
                          ? '<button class="xs danger" data-act="ctrl-svc" data-id="' + esc(s.id) + '" data-op="stop">停止</button>'
                          : (s.kind === "systemd" ? '<button class="xs" data-act="ctrl-svc" data-id="' + esc(s.id) + '" data-op="start">启动</button>' : "")}
                        \${s.exposure === "local" && s.ports?.length
                          ? '<button class="xs" data-act="quick-proxy" data-port="' + s.ports[0] + '" data-name="' + esc(s.name) + '">暴露给 Mac</button>'
                          : ""}
                        \${(s.kind === "systemd" || s.kind === "socket" || s.kind === "backup-file") && s.status !== "running"
                          ? '<button class="xs" data-act="archive-svc" data-id="' + esc(s.id) + '">移入回收站</button>'
                          : ""}
                      \`}
                  </td>
                </tr>\`;
              }).join("") || '<tr><td colspan="7" class="muted" style="text-align:center;padding:24px">无匹配服务</td></tr>'}
            </tbody>
          </table>
        </div>
      \`}
    </div>
  \`;
}

function renderSchedules() {
  const schedData = findPlugin("schedules")?.data || { sources: [], items: [] };
  const sources = schedData.sources || [];
  const items = (schedData.items || []).filter((t) => state.scheduleFilter === "all" || t.source === state.scheduleFilter);

  const srcColor = (s) => ({ cron: "gray", systemd: "blue", launchd: "blue", paseo: "purple", mew: "amber" }[s] || "blue");
  return \`
    <div class="card" style="margin-bottom:14px">
      <div class="card-title" style="margin-bottom:8px">
        <div>
          <h3>统一任务数据源</h3>
          <div class="muted small">系统默认自带 Cron / Systemd，按需接入 Paseo 或任意外部命令源（如 Mew）</div>
        </div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px">
        \${sources.map((src) => \`
          <div style="display:inline-flex;align-items:center;gap:8px;padding:6px 12px;border:1px solid var(--border);border-radius:9px;background:var(--surface-2)">
            <span style="font-weight:600;font-size:13px">\${esc(src.label)}</span>
            <span class="small muted">\${src.builtin ? "内置" : "扩展源"} · \${src.count}</span>
            <button class="toggle \${src.enabled ? "on" : ""}" data-act="toggle-sched-src" data-id="\${esc(src.id)}" data-enabled="\${!src.enabled}"></button>
          </div>\`).join("")}
      </div>
    </div>

    <div class="card">
      <div class="card-title">
        <h3>全部定时任务 (\${items.length})</h3>
        <div class="pills">
          <button class="pill \${state.scheduleFilter === "all" ? "active" : ""}" data-act="sched-filter" data-val="all">全部来源</button>
          \${sources.filter(s => s.enabled).map((s) =>
            '<button class="pill ' + (state.scheduleFilter === s.id ? "active" : "") + '" data-act="sched-filter" data-val="' + esc(s.id) + '">' + esc(s.label) + '</button>'
          ).join("")}
        </div>
      </div>
      <div class="table-wrap">
        <table class="data">
          <thead><tr><th style="width:28px"><input type="checkbox" class="sel-cb" data-select-all="schedules-list" title="全选当前列表" /></th><th>任务名称</th><th>来源</th><th>执行周期</th><th>状态</th><th>上次 / 下次</th><th>摘要</th><th style="text-align:right">入口</th></tr></thead>
          <tbody>
            \${items.map((t) => {
              const key = regItem("sched:" + t.id, {
                kind: "定时任务",
                group: "schedules-list",
                header: "[定时任务 · " + t.sourceLabel + " · " + t.status + "] " + t.name,
                details: [
                  "标识：" + t.id,
                  "周期：" + t.cadenceHuman + (t.schedule ? " (" + t.schedule + ")" : ""),
                  "上次 / 下次：" + t.lastRun + " / " + t.nextRun,
                  t.summary ? "摘要：" + t.summary : "",
                  t.url ? "链接：" + t.url : "",
                ].filter(Boolean),
              });
              const cls = [t.status === "error" ? "err-row" : "", state.selected.has(key) ? "selected" : ""].filter(Boolean).join(" ");
              return \`
              <tr class="\${cls}">
                <td>\${renderCb(key)}</td>
                <td style="font-weight:600">\${esc(t.name)}</td>
                <td><span class="tag \${srcColor(t.source)}">\${esc(t.sourceLabel)}</span></td>
                <td class="small">\${esc(t.cadenceHuman)}</td>
                <td>\${statusTag(t.status)}</td>
                <td class="small muted">上次 \${esc(t.lastRun)}<br>下次 \${esc(t.nextRun)}</td>
                <td class="small muted" style="max-width:340px;word-break:break-word">\${esc(t.summary)}</td>
                <td style="text-align:right;white-space:nowrap">
                  \${t.url ? '<a class="btn xs" href="' + esc(t.url) + '" target="_blank" rel="noopener">详情 ↗</a>' : '<span class="small muted">—</span>'}
                </td>
              </tr>\`;
            }).join("") || '<tr><td colspan="8" class="muted" style="text-align:center;padding:24px">当前无定时任务</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>
  \`;
}

function renderProxies() {
  const routes = state.data.routes || [];
  const modeTag = (m) => m === "path" ? '<span class="tag blue">子路径 · 单端口</span>' : m === "port" ? '<span class="tag purple">独立代理端口</span>' : '<span class="tag gray">直连书签</span>';
  return \`
    <div class="card">
      <div class="card-title">
        <div>
          <h3>内网代理与本地服务入口</h3>
          <div class="muted small">同一宿主机 IP 下共享 Doctor 登录态；第三方写死根路径的前端可选「独立代理端口」免改代码</div>
        </div>
        <button class="primary sm" data-act="open-new-proxy">+ 暴露本地端口</button>
      </div>
      <div class="table-wrap">
        <table class="data">
          <thead><tr><th style="width:28px"><input type="checkbox" class="sel-cb" data-select-all="routes-list" title="全选当前列表" /></th><th>名称</th><th>模式</th><th>访问地址</th><th>本地目标</th><th>有效期</th><th>启用</th><th style="text-align:right">操作</th></tr></thead>
          <tbody>
            \${routes.map((r) => {
              const key = regItem("route:" + r.id, {
                kind: "代理",
                group: "routes-list",
                header: "[内网代理 · " + r.mode + "] " + r.name + " (" + r.id + ")",
                details: [
                  "访问地址：" + r.publicUrl,
                  "目标：" + (r.upstream || r.url || "—"),
                  "状态：" + (r.enabled ? "已启用" : "已关闭") + " · " + fmtTtl(r),
                  r.runtime?.error ? "监听错误：" + r.runtime.error : "",
                  r.note ? "说明：" + r.note : "",
                ].filter(Boolean),
              });
              return \`
              <tr class="\${state.selected.has(key) ? "selected" : ""}">
                <td>\${renderCb(key)}</td>
                <td>
                  <div style="font-weight:600">\${esc(r.name)}</div>
                  \${r.note ? '<div class="small muted">' + esc(r.note) + '</div>' : ""}
                  \${r.runtime?.error ? '<div class="small" style="color:var(--red)">监听错误: ' + esc(r.runtime.error) + '</div>' : ""}
                </td>
                <td>\${modeTag(r.mode)}</td>
                <td class="mono small"><a href="\${esc(r.publicUrl)}" target="_blank" rel="noopener">\${esc(r.publicUrl)}</a></td>
                <td class="mono small muted">\${esc(r.upstream || r.url || "—")}</td>
                <td class="small">\${esc(fmtTtl(r))}</td>
                <td><button class="toggle \${r.enabled ? "on" : ""}" data-act="toggle-route" data-id="\${esc(r.id)}" data-enabled="\${!r.enabled}"></button></td>
                <td style="text-align:right;white-space:nowrap">
                  <button class="xs" data-act="copy-text" data-text="\${esc(r.publicUrl)}">复制</button>
                  \${!r.builtin ? '<button class="xs danger" data-act="delete-route" data-id="' + esc(r.id) + '">移除</button>' : ""}
                </td>
              </tr>\`;
            }).join("") || '<tr><td colspan="8" class="muted" style="text-align:center;padding:24px">暂无路由，点右上角「+ 暴露本地端口」即可添加</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>
  \`;
}

function renderPlugins() {
  const routes = state.data.routes || [];
  const embedRoutes = routes.filter((r) => r.enabled && r.mode === "path" && r.embed);
  const directRoutes = routes.filter((r) => r.enabled && r.mode === "direct");
  const plugins = state.data.snapshot.plugins || [];
  const activeEmbed = embedRoutes.find((r) => r.id === state.pluginSub);

  return \`
    <div class="subnav">
      \${embedRoutes.map((r) =>
        '<button class="subpill ' + (state.pluginSub === r.id ? "active" : "") + '" data-act="plugin-sub" data-val="' + esc(r.id) + '">' + esc(r.name) + '</button>'
      ).join("")}
      <button class="subpill \${state.pluginSub === "__manage__" || !activeEmbed ? "active" : ""}" data-act="plugin-sub" data-val="__manage__">全部插件开关 (\${plugins.length})</button>
      \${directRoutes.length ? '<span style="margin-left:auto" class="small muted">直达：</span>' + directRoutes.map((d) =>
        '<a class="btn xs" href="' + esc(d.publicUrl) + '" target="_blank" rel="noopener">' + esc(d.name) + ' ↗</a>'
      ).join("") : ""}
    </div>

    \${activeEmbed ? \`
      <div class="embed-shell">
        <div class="embed-bar">
          <span class="mono muted">\${esc(activeEmbed.publicUrl)} → \${esc(activeEmbed.upstream)}</span>
          <a class="btn xs" href="\${esc(activeEmbed.publicUrl)}" target="_blank" rel="noopener">新标签打开 ↗</a>
        </div>
        <iframe class="embed-iframe" src="\${esc(activeEmbed.pathPrefix || ('/apps/' + activeEmbed.id + '/'))}" title="\${esc(activeEmbed.name)}"></iframe>
      </div>
    \` : \`
      <div class="card" style="margin-bottom:14px">
        <div class="card-title">
          <div>
            <h3>全部插件</h3>
            <div class="muted small">网页可随时启停与手动复查；新增复杂检查脚本或 AI 插件直接放在 ~/.config/host-doctor/plugins.d/</div>
          </div>
          <button class="sm primary" data-act="run-checkup">运行一次综合批跑</button>
        </div>
        <div class="table-wrap">
          <table class="data">
            <thead><tr><th style="width:28px"><input type="checkbox" class="sel-cb" data-select-all="plugins-list" title="全选当前列表" /></th><th>插件</th><th>层级</th><th>模式</th><th>状态</th><th>最新摘要</th><th>启用</th><th style="text-align:right">操作</th></tr></thead>
            <tbody>
              \${plugins.map((p) => {
                const key = regItem("plugin:" + p.pluginId, {
                  kind: "插件",
                  group: "plugins-list",
                  header: "[插件 · " + (p.kind === "ai" ? "AI语义" : "0-Token") + " · " + p.status + "] " + p.name + " (" + p.pluginId + ")",
                  details: [
                    "摘要：" + p.summary,
                    p.description ? "说明：" + p.description : "",
                  ].filter(Boolean),
                });
                return \`
                <tr class="\${state.selected.has(key) ? "selected" : ""}" style="opacity:\${p.enabled ? 1 : 0.55}">
                  <td>\${renderCb(key)}</td>
                  <td>
                    <div style="font-weight:600">\${esc(p.name)}</div>
                    <div class="small muted">\${esc(p.description || "")}</div>
                  </td>
                  <td><span class="tag gray">\${esc(p.layer || "local")}</span></td>
                  <td>\${p.kind === "ai" ? '<span class="tag purple">AI 语义</span>' : '<span class="tag blue">0-Token 脚本</span>'}</td>
                  <td>\${statusTag(p.status)}</td>
                  <td class="small muted">\${esc(p.summary)}</td>
                  <td><button class="toggle \${p.enabled ? "on" : ""}" data-act="toggle-plugin" data-id="\${esc(p.pluginId)}" data-enabled="\${!p.enabled}"></button></td>
                  <td style="text-align:right;white-space:nowrap">
                    \${p.kind === "ai"
                      ? '<button class="xs" data-act="run-ai-one" data-id="' + esc(p.pluginId) + '">手动 AI 复查</button>'
                      : '<button class="xs" data-act="refresh">刷新</button>'}
                  </td>
                </tr>\`;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-title"><h3>最近操作流水</h3></div>
        <div style="display:flex;flex-direction:column;gap:6px">
          \${(state.data.audit || []).slice(0, 12).map((a) =>
            '<div class="small" style="display:flex;gap:10px"><span class="mono muted">' + esc(a.time?.slice(0, 19).replace("T", " ")) + '</span><span class="tag gray">' + esc(a.actor || "sys") + '</span><span>' + esc(a.action) + (a.target ? ' · <code>' + esc(a.target) + '</code>' : '') + '</span></div>'
          ).join("") || '<div class="small muted">暂无操作记录</div>'}
        </div>
      </div>
    \`}
  \`;
}

function renderModal() {
  const root = document.getElementById("modal-root");
  if (!state.modal) { root.innerHTML = ""; return; }
  if (state.modal.type === "new-proxy") {
    root.innerHTML = \`
      <div class="modal-backdrop" data-act="close-modal">
        <div class="modal-box" onclick="event.stopPropagation()">
          <div class="card-title">
            <h3>暴露本地服务 / 新增直连入口</h3>
            <button class="ghost sm" data-act="close-modal">✕</button>
          </div>
          <form id="proxy-form" style="display:flex;flex-direction:column;gap:12px">
            <label style="display:flex;flex-direction:column;gap:4px">
              <span class="small muted">显示名称</span>
              <input type="text" name="name" value="\${esc(state.modal.name || "本地服务预览")}" required />
            </label>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
              <label style="display:flex;flex-direction:column;gap:4px">
                <span class="small muted">模式</span>
                <select name="mode" id="pf-mode">
                  <option value="port">独立代理端口（推荐，免改根路径）</option>
                  <option value="path">子路径（/apps/...，适合相对路径）</option>
                  <option value="direct">直连书签（自带登录服务）</option>
                </select>
              </label>
              <label style="display:flex;flex-direction:column;gap:4px">
                <span class="small muted">本机端口 (或直连 URL)</span>
                <input type="text" name="target" value="\${esc(state.modal.port || "3000")}" placeholder="3000 或 http://10.x.x.x:3430" required />
              </label>
            </div>
            <label style="display:flex;flex-direction:column;gap:4px">
              <span class="small muted">自动过期时间（仅代理模式生效）</span>
              <select name="ttlMinutes">
                <option value="120">2 小时后自动关闭（推荐）</option>
                <option value="480">8 小时后自动关闭</option>
                <option value="0">常驻不过期</option>
              </select>
            </label>
            <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px">
              <button type="button" data-act="close-modal">取消</button>
              <button type="submit" class="primary">立即生效</button>
            </div>
          </form>
        </div>
      </div>\`;
  } else if (state.modal.type === "log") {
    root.innerHTML = \`
      <div class="modal-backdrop" data-act="close-modal">
        <div class="modal-box" style="width:min(94vw,760px)" onclick="event.stopPropagation()">
          <div class="card-title">
            <h3>\${esc(state.modal.title || "日志")}</h3>
            <button class="ghost sm" data-act="close-modal">✕</button>
          </div>
          <pre class="log-box">\${esc(state.modal.content || "加载中...")}</pre>
        </div>
      </div>\`;
  } else if (state.modal.type === "ai-preview") {
    const items = Array.from(state.selected.values());
    const promptText = buildAiPrompt(items, state.aiCustomNote, state.data?.host);
    const presets = ["逐项核实根因并直接修复", "确认无用就归档或停用清理", "先只读排查分析，暂不改动"];
    root.innerHTML = \`
      <div class="modal-backdrop" data-act="close-modal">
        <div class="modal-box" style="width:min(94vw,760px)" onclick="event.stopPropagation()">
          <div class="card-title">
            <div>
              <h3>复制给 AI 处理（已选 \${items.length} 项）</h3>
              <div class="small muted">可直接粘贴发给任意编码 Agent，包含宿主机定位与结构化明细</div>
            </div>
            <button class="ghost sm" data-act="close-modal">✕</button>
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">
            \${items.map((it) =>
              '<span class="sel-chip"><span>' + esc(it.header.slice(0, 48)) + (it.header.length > 48 ? "…" : "") + '</span><button type="button" data-act="remove-sel" data-key="' + esc(it.key) + '" title="移除">✕</button></span>'
            ).join("")}
          </div>

          <div style="margin-bottom:10px">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:5px">
              <span class="small muted">附加指令（可选）</span>
              <div class="pills">
                \${presets.map((p) => '<button type="button" class="xs" data-act="ai-note-preset" data-val="' + esc(p) + '">' + esc(p) + '</button>').join("")}
              </div>
            </div>
            <input type="text" id="ai-custom-note" style="width:100%" value="\${esc(state.aiCustomNote)}" placeholder="例如：帮我确认哪些服务已经废弃并安全归档" />
          </div>

          <textarea id="ai-prompt-textarea" class="prompt-box">\${esc(promptText)}</textarea>

          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:12px;flex-wrap:wrap">
            <button type="button" class="sm danger" data-act="clear-selection">清空已选</button>
            <div style="display:flex;gap:8px">
              <button type="button" data-act="close-modal">关闭</button>
              <button type="button" class="primary" data-act="copy-ai-from-modal">📋 复制全部文本</button>
            </div>
          </div>
        </div>
      </div>\`;
  }
}

function render() {
  document.documentElement.dataset.theme = state.theme;
  document.getElementById("btn-theme").textContent = state.theme === "dark" ? "☀️" : "🌙";
  if (!state.data) return;

  itemCatalog.clear();
  const h = state.data.host;
  document.getElementById("hdr-title").textContent = "host-doctor · " + h.name;
  document.getElementById("hdr-sub").textContent = h.publicHost + ":" + h.port + " · 上次 0-Token 刷新 " + fmtIsoShort(state.data.snapshot.checkedAt);

  renderTabs();
  renderJobBanner();

  const view = document.getElementById("view");
  if (state.tab === "overview") view.innerHTML = renderOverview();
  else if (state.tab === "reports") view.innerHTML = renderReports();
  else if (state.tab === "services") view.innerHTML = renderServices();
  else if (state.tab === "schedules") view.innerHTML = renderSchedules();
  else if (state.tab === "proxies") view.innerHTML = renderProxies();
  else if (state.tab === "plugins") view.innerHTML = renderPlugins();

  // Sync select-all header checkboxes
  document.querySelectorAll("[data-select-all]").forEach((cb) => {
    const grp = cb.dataset.selectAll;
    const grpItems = Array.from(itemCatalog.values()).filter((it) => it.group === grp);
    cb.checked = grpItems.length > 0 && grpItems.every((it) => state.selected.has(it.key));
  });

  renderSelectionDock();
  renderModal();
}

document.getElementById("btn-refresh").onclick = () => loadOverview(true).then(() => showToast("✓ 0-Token 检查已刷新"));
document.getElementById("btn-new-proxy").onclick = () => { state.modal = { type: "new-proxy" }; renderModal(); };
document.getElementById("btn-theme").onclick = () => {
  state.theme = state.theme === "dark" ? "light" : "dark";
  localStorage.setItem("hd_theme", state.theme);
  render();
};
document.getElementById("btn-sys-log").onclick = async () => {
  state.modal = { type: "log", title: "host-doctor 服务日志", content: "加载中..." };
  renderModal();
  const res = await api("/api/logs?kind=service");
  state.modal.content = res.content;
  renderModal();
};
const logoutBtn = document.getElementById("btn-logout");
if (logoutBtn) logoutBtn.onclick = async () => { await api("/_doctor/logout", { method: "POST" }); location.reload(); };

document.addEventListener("click", async (ev) => {
  const btn = ev.target.closest("[data-act]");
  if (!btn) return;
  const act = btn.dataset.act;
  try {
    if (act === "tab") {
      state.tab = btn.dataset.val;
      localStorage.setItem("hd_tab", state.tab);
      render();
    } else if (act === "open-embed") {
      state.tab = "plugins";
      state.pluginSub = btn.dataset.val;
      render();
    } else if (act === "plugin-sub") {
      state.pluginSub = btn.dataset.val;
      render();
    } else if (act === "svc-filter") {
      state.serviceFilter = btn.dataset.val;
      render();
    } else if (act === "sched-filter") {
      state.scheduleFilter = btn.dataset.val;
      render();
    } else if (act === "select-report") {
      state.selectedReportId = btn.dataset.id;
      render();
    } else if (act === "close-modal") {
      state.modal = null;
      renderModal();
    } else if (act === "open-new-proxy") {
      state.modal = { type: "new-proxy" };
      renderModal();
    } else if (act === "quick-proxy") {
      state.modal = { type: "new-proxy", port: btn.dataset.port, name: btn.dataset.name };
      renderModal();
    } else if (act === "refresh") {
      await loadOverview(true);
      showToast("✓ 检查已刷新");
    } else if (act === "run-checkup") {
      await api("/api/checkup/run", { method: "POST", body: JSON.stringify({ includeAi: true, notify: false }) });
      showToast("⏳ 已在后台启动综合体检批跑");
      await loadOverview(false);
    } else if (act === "run-ai-one") {
      await api("/api/checkup/run", { method: "POST", body: JSON.stringify({ includeAi: true, pluginId: btn.dataset.id, notify: false }) });
      showToast("⏳ 已启动单项 AI 复查");
      await loadOverview(false);
    } else if (act === "toggle-plugin") {
      await api("/api/plugins/toggle", { method: "POST", body: JSON.stringify({ id: btn.dataset.id, enabled: btn.dataset.enabled === "true" }) });
      await loadOverview(false);
      showToast("已更新插件开关");
    } else if (act === "toggle-sched-src") {
      await api("/api/schedules/source-toggle", { method: "POST", body: JSON.stringify({ id: btn.dataset.id, enabled: btn.dataset.enabled === "true" }) });
      await loadOverview(false);
      showToast("已更新定时任务源");
    } else if (act === "ctrl-svc") {
      if (btn.dataset.op === "stop" && !confirm("确认停止 " + btn.dataset.id + " ?")) return;
      await api("/api/services/control", { method: "POST", body: JSON.stringify({ id: btn.dataset.id, action: btn.dataset.op }) });
      await loadOverview(false);
      showToast("已执行 " + btn.dataset.op + " · " + btn.dataset.id);
    } else if (act === "archive-svc") {
      if (!confirm("将 " + btn.dataset.id + " 停用并移入回收站？（可随时还原）")) return;
      await api("/api/services/archive", { method: "POST", body: JSON.stringify({ id: btn.dataset.id }) });
      await loadOverview(false);
      showToast("已移入回收站");
    } else if (act === "restore-svc") {
      await api("/api/services/restore", { method: "POST", body: JSON.stringify({ trashId: btn.dataset.id }) });
      await loadOverview(false);
      showToast("已从回收站还原");
    } else if (act === "toggle-route") {
      await api("/api/routes/toggle", { method: "POST", body: JSON.stringify({ id: btn.dataset.id, enabled: btn.dataset.enabled === "true" }) });
      await loadOverview(false);
      showToast("代理路由状态已更新");
    } else if (act === "delete-route") {
      await api("/api/routes/delete", { method: "POST", body: JSON.stringify({ id: btn.dataset.id }) });
      await loadOverview(false);
      showToast("已移除代理路由");
    } else if (act === "open-log") {
      state.modal = { type: "log", title: btn.dataset.title || "日志", content: "加载中..." };
      renderModal();
      const q = new URLSearchParams({ kind: btn.dataset.kind || "service", path: btn.dataset.path || "" });
      const res = await api("/api/logs?" + q.toString());
      state.modal.content = res.content;
      renderModal();
    } else if (act === "copy-text") {
      const ok = await copyTextSafe(btn.dataset.text || "");
      showToast(ok ? "已复制: " + btn.dataset.text : "复制失败，请手动复制");
    } else if (act === "copy-ai-selected") {
      const items = Array.from(state.selected.values());
      if (items.length === 0) return;
      const text = buildAiPrompt(items, state.aiCustomNote, state.data?.host);
      const ok = await copyTextSafe(text);
      if (ok) {
        showToast("✓ 已复制 " + items.length + " 项为 AI 处理指令，可直接粘贴发给 AI");
      } else {
        state.modal = { type: "ai-preview" };
        renderModal();
        const ta = document.getElementById("ai-prompt-textarea");
        if (ta) { ta.focus(); ta.select(); }
        showToast("当前浏览器拦截自动剪贴板，已为你选中文本，按 ⌘C 复制");
      }
    } else if (act === "open-ai-preview") {
      if (state.selected.size === 0) return;
      state.modal = { type: "ai-preview" };
      renderModal();
    } else if (act === "copy-ai-from-modal") {
      const ta = document.getElementById("ai-prompt-textarea");
      const text = ta ? ta.value : buildAiPrompt(Array.from(state.selected.values()), state.aiCustomNote, state.data?.host);
      const ok = await copyTextSafe(text);
      if (ok) {
        state.modal = null;
        renderModal();
        showToast("✓ 已复制给 AI，可直接粘贴发送");
      } else if (ta) {
        ta.focus();
        ta.select();
        showToast("已全选文本，请按 ⌘C / Ctrl+C 复制");
      }
    } else if (act === "clear-selection") {
      state.selected.clear();
      if (state.modal?.type === "ai-preview") state.modal = null;
      render();
    } else if (act === "remove-sel") {
      state.selected.delete(btn.dataset.key);
      if (state.selected.size === 0 && state.modal?.type === "ai-preview") state.modal = null;
      render();
    } else if (act === "ai-note-preset") {
      state.aiCustomNote = btn.dataset.val || "";
      renderModal();
    } else if (act === "select-group") {
      const grp = btn.dataset.group;
      const grpItems = Array.from(itemCatalog.values()).filter((it) => it.group === grp);
      const allSelected = grpItems.length > 0 && grpItems.every((it) => state.selected.has(it.key));
      for (const it of grpItems) {
        if (allSelected) state.selected.delete(it.key);
        else state.selected.set(it.key, it);
      }
      render();
    }
  } catch (err) {
    showToast("操作失败: " + err.message);
  }
});

document.addEventListener("change", (ev) => {
  const selKey = ev.target?.dataset?.selKey;
  if (selKey) {
    if (ev.target.checked) {
      const item = itemCatalog.get(selKey);
      if (item) state.selected.set(selKey, item);
    } else {
      state.selected.delete(selKey);
    }
    render();
    return;
  }
  const selAllGrp = ev.target?.dataset?.selectAll;
  if (selAllGrp) {
    const grpItems = Array.from(itemCatalog.values()).filter((it) => it.group === selAllGrp);
    for (const it of grpItems) {
      if (ev.target.checked) state.selected.set(it.key, it);
      else state.selected.delete(it.key);
    }
    render();
  }
});

document.addEventListener("input", (ev) => {
  if (ev.target?.id === "ai-custom-note") {
    state.aiCustomNote = ev.target.value;
    const ta = document.getElementById("ai-prompt-textarea");
    if (ta) ta.value = buildAiPrompt(Array.from(state.selected.values()), state.aiCustomNote, state.data?.host);
  }
});

document.addEventListener("submit", async (ev) => {
  if (ev.target.id !== "proxy-form") return;
  ev.preventDefault();
  const fd = new FormData(ev.target);
  const mode = String(fd.get("mode") || "port");
  const name = String(fd.get("name") || "").trim();
  const target = String(fd.get("target") || "").trim();
  const ttlMinutes = Number(fd.get("ttlMinutes") || 0);
  const payload = { name, mode, ttlMinutes };
  if (mode === "direct") {
    payload.url = target.startsWith("http") ? target : ("http://" + target);
  } else if (/^\\d+$/.test(target)) {
    payload.localPort = Number(target);
  } else {
    payload.upstream = target.startsWith("http") ? target : ("http://" + target);
  }
  try {
    const res = await api("/api/routes/add", { method: "POST", body: JSON.stringify(payload) });
    state.modal = null;
    await loadOverview(false);
    showToast("✓ 已生效: " + (res.route?.publicUrl || name));
  } catch (err) {
    showToast("创建失败: " + err.message);
  }
});

loadOverview(false);
</script>
</body>
</html>`;
}
