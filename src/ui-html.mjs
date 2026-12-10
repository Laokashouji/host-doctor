const CONSOLE_CSS = String.raw`
  :root {
    color-scheme: light;
    --canvas: #f6f7f9;
    --rail: #f3f4f6;
    --surface: #ffffff;
    --surface-hover: #f8f9fb;
    --surface-active: #eef2ff;
    --surface-recessed: #f4f5f7;
    --border: rgba(15, 23, 42, 0.08);
    --border-strong: rgba(15, 23, 42, 0.14);
    --ink: #111827;
    --ink-2: #4b5563;
    --ink-3: #8a94a6;
    --accent: #1d4ed8;
    --accent-hover: #1e40af;
    --accent-soft: rgba(29, 78, 216, 0.08);
    --accent-border: rgba(29, 78, 216, 0.28);
    --btn-dark: #18181b;
    --btn-dark-hover: #27272a;
    --btn-dark-fg: #ffffff;
    --ok: #15803d;
    --ok-dot: #16a34a;
    --ok-bg: #ecfdf3;
    --ok-tint: rgba(22, 163, 74, 0.045);
    --ok-border: rgba(22, 163, 74, 0.2);
    --warn: #b45309;
    --warn-dot: #d97706;
    --warn-bg: #fffbeb;
    --warn-tint: rgba(217, 119, 6, 0.05);
    --warn-border: rgba(217, 119, 6, 0.24);
    --err: #b91c1c;
    --err-dot: #dc2626;
    --err-bg: #fef2f2;
    --err-tint: rgba(220, 38, 38, 0.045);
    --err-border: rgba(220, 38, 38, 0.22);
    --shadow-sm: 0 1px 2px rgba(15, 23, 42, 0.045);
    --shadow-md: 0 10px 28px rgba(15, 23, 42, 0.12), 0 1px 3px rgba(15, 23, 42, 0.06);
    --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
    --radius-sm: 6px;
    --radius-md: 10px;
    --radius-lg: 12px;
  }

  [data-theme="dark"] {
    color-scheme: dark;
    --canvas: #0c0e12;
    --rail: #101216;
    --surface: #15181e;
    --surface-hover: #1a1e26;
    --surface-active: rgba(96, 165, 250, 0.12);
    --surface-recessed: #111419;
    --border: rgba(255, 255, 255, 0.075);
    --border-strong: rgba(255, 255, 255, 0.14);
    --ink: #f3f4f6;
    --ink-2: #a1a8b5;
    --ink-3: #6b7280;
    --accent: #60a5fa;
    --accent-hover: #93c5fd;
    --accent-soft: rgba(96, 165, 250, 0.12);
    --accent-border: rgba(96, 165, 250, 0.32);
    --btn-dark: #f3f4f6;
    --btn-dark-hover: #e5e7eb;
    --btn-dark-fg: #0c0e12;
    --ok: #4ade80;
    --ok-dot: #22c55e;
    --ok-bg: rgba(34, 197, 94, 0.12);
    --ok-tint: rgba(34, 197, 94, 0.07);
    --ok-border: rgba(34, 197, 94, 0.24);
    --warn: #fbbf24;
    --warn-dot: #f59e0b;
    --warn-bg: rgba(245, 158, 11, 0.12);
    --warn-tint: rgba(245, 158, 11, 0.07);
    --warn-border: rgba(245, 158, 11, 0.26);
    --err: #f87171;
    --err-dot: #ef4444;
    --err-bg: rgba(239, 68, 68, 0.14);
    --err-tint: rgba(239, 68, 68, 0.08);
    --err-border: rgba(239, 68, 68, 0.28);
    --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.3);
    --shadow-md: 0 14px 36px rgba(0, 0, 0, 0.55);
  }

  * { box-sizing: border-box; }
  html, body { height: 100%; margin: 0; }
  body {
    background: var(--canvas);
    color: var(--ink);
    font: 13.5px/1.5 -apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "PingFang SC", "Hiragino Sans GB", sans-serif;
    -webkit-font-smoothing: antialiased;
    overflow: hidden;
  }
  code, pre, .mono {
    font-family: "SF Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-variant-numeric: tabular-nums;
  }
  .num { font-variant-numeric: tabular-nums; }
  h1, h2, h3 { text-wrap: balance; }
  a { color: var(--accent); text-decoration: none; }
  a:hover { text-decoration: underline; }
  button, a { touch-action: manipulation; }

  .viewport-shell {
    height: 100vh;
    width: 100%;
    display: flex;
    background: var(--canvas);
  }

  /* Left Navigation Rail */
  aside.rail {
    width: 228px;
    flex-shrink: 0;
    background: var(--rail);
    border-right: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    padding: 14px 10px 12px;
    user-select: none;
  }
  .host-head {
    padding: 6px 10px 12px;
    margin-bottom: 6px;
    border-bottom: 1px solid var(--border);
  }
  .host-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .host-name {
    font-size: 14px;
    font-weight: 650;
    letter-spacing: -0.015em;
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .host-sub { font-size: 11.5px; color: var(--ink-3); margin-top: 2px; padding-left: 15px; }

  .nav-group { display: flex; flex-direction: column; gap: 2px; margin-bottom: 12px; }
  .nav-section-label { font-size: 11px; font-weight: 600; color: var(--ink-3); padding: 6px 10px 4px; }

  .nav-btn {
    width: 100%;
    border: none;
    background: transparent;
    color: var(--ink-2);
    padding: 7px 10px;
    border-radius: 7px;
    font: 500 13px/1.35 inherit;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    cursor: pointer;
    text-align: left;
    transition: background 120ms ease, color 120ms ease, transform 120ms var(--ease-out);
  }
  .nav-btn:hover { background: rgba(128, 128, 128, 0.08); color: var(--ink); }
  .nav-btn:active { transform: scale(0.985); }
  .nav-btn:focus-visible { outline: 2px solid var(--accent); outline-offset: -1px; }
  .nav-btn.active {
    background: var(--surface);
    color: var(--ink);
    font-weight: 600;
    box-shadow: var(--shadow-sm), inset 0 0 0 1px var(--border);
  }
  .nav-btn-left { display: flex; align-items: center; gap: 9px; min-width: 0; }
  .nav-btn svg { width: 15px; height: 15px; flex-shrink: 0; color: var(--ink-3); }
  .nav-btn.active svg { color: var(--ink); }

  .nav-badge {
    font-size: 11px;
    font-weight: 600;
    padding: 1px 6px;
    border-radius: 999px;
    line-height: 1.45;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .nav-badge.muted { color: var(--ink-3); background: transparent; padding: 0 2px; font-weight: 500; }
  .nav-badge.accent { color: var(--accent); background: var(--accent-soft); }
  .nav-badge.warn { color: var(--warn); background: var(--warn-bg); }
  .nav-badge.err { color: var(--err); background: var(--err-bg); }

  .shortcut-link {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 5.5px 10px;
    border-radius: 6px;
    color: var(--ink-2);
    font-size: 12.5px;
    text-decoration: none;
    transition: background 120ms ease, color 120ms ease;
  }
  .shortcut-link:hover { background: rgba(128, 128, 128, 0.08); color: var(--ink); text-decoration: none; }
  .shortcut-link span:first-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .shortcut-ext { font-size: 11px; color: var(--ink-3); opacity: 0; transition: opacity 120ms ease; }
  .shortcut-link:hover .shortcut-ext { opacity: 1; }

  .rail-footer {
    margin-top: auto;
    padding-top: 10px;
    border-top: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .pulse-box {
    width: 100%;
    text-align: left;
    padding: 9px 10px;
    border-radius: 8px;
    background: var(--surface);
    border: 1px solid var(--border);
    cursor: pointer;
    font: inherit;
    color: inherit;
    transition: border-color 140ms ease;
  }
  .pulse-box:hover { border-color: var(--border-strong); }
  .pulse-box:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
  .pulse-row { display: flex; align-items: center; justify-content: space-between; font-size: 11.5px; color: var(--ink-2); margin-bottom: 7px; }
  .pulse-list { display: flex; flex-direction: column; gap: 5px; }
  .mini-line { display: flex; align-items: center; gap: 8px; font-size: 11px; color: var(--ink-3); }
  .mini-line .lbl { width: 28px; flex-shrink: 0; }
  .mini-track { flex: 1; height: 3px; border-radius: 99px; background: var(--surface-recessed); overflow: hidden; }
  .mini-fill { height: 100%; border-radius: 99px; background: var(--ink-3); }
  .mini-fill.warn { background: var(--warn-dot); }
  .mini-fill.err { background: var(--err-dot); }
  .mini-line .val { width: 34px; text-align: right; color: var(--ink-2); font-weight: 550; }

  .rail-actions { display: flex; gap: 5px; }
  .rail-act-btn {
    flex: 1;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--ink-2);
    border-radius: 6px;
    padding: 5.5px 6px;
    font: 500 11.5px/1.3 inherit;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    cursor: pointer;
    transition: background 120ms ease, color 120ms ease, transform 140ms var(--ease-out);
  }
  .rail-act-btn:hover { background: var(--surface-hover); color: var(--ink); }
  .rail-act-btn:active { transform: scale(0.97); }
  .rail-act-btn svg { width: 13px; height: 13px; }
  .rail-act-btn.icon-only { flex: 0 0 auto; padding: 5.5px 8px; }

  /* Main Workspace */
  main.workspace {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    background: var(--surface);
    position: relative;
  }
  .top-bar {
    height: 52px;
    flex-shrink: 0;
    padding: 0 24px;
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    background: var(--surface);
  }
  .top-title-wrap { display: flex; align-items: baseline; gap: 10px; min-width: 0; }
  .top-title { margin: 0; font-size: 15.5px; font-weight: 650; letter-spacing: -0.015em; white-space: nowrap; }
  .top-sub { font-size: 12px; color: var(--ink-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .top-actions { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }

  /* Buttons */
  .btn {
    border: 1px solid var(--border-strong);
    background: var(--surface);
    color: var(--ink);
    padding: 5.5px 11px;
    border-radius: 7px;
    font: 500 12.5px/1.3 inherit;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
    white-space: nowrap;
    text-decoration: none;
    box-shadow: var(--shadow-sm);
    transition: background 120ms ease, border-color 120ms ease, color 120ms ease, transform 140ms var(--ease-out), opacity 140ms ease;
  }
  .btn:hover:not(:disabled) { background: var(--surface-hover); border-color: rgba(128,128,128,0.28); text-decoration: none; }
  .btn:active:not(:disabled) { transform: scale(0.97); }
  .btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
  .btn:disabled { opacity: 0.55; cursor: not-allowed; }
  .btn svg { width: 13.5px; height: 13.5px; flex-shrink: 0; }
  .btn.primary { background: var(--btn-dark); color: var(--btn-dark-fg); border-color: transparent; }
  .btn.primary:hover:not(:disabled) { background: var(--btn-dark-hover); border-color: transparent; }
  .btn.accent { background: var(--accent); color: #fff; border-color: transparent; }
  .btn.accent:hover:not(:disabled) { background: var(--accent-hover); border-color: transparent; }
  .btn.soft-ai { background: var(--surface); color: var(--ink); border-color: var(--border-strong); }
  .btn.soft-ai svg { color: var(--accent); }
  .btn.soft-ai:hover:not(:disabled) { background: var(--accent-soft); border-color: var(--accent-border); color: var(--accent); }
  .btn.ghost { border-color: transparent; background: transparent; color: var(--ink-2); box-shadow: none; }
  .btn.ghost:hover:not(:disabled) { background: var(--surface-recessed); color: var(--ink); border-color: transparent; }
  .btn.danger { color: var(--err); border-color: var(--err-border); background: var(--err-bg); box-shadow: none; }
  .btn.sm { padding: 4.5px 9.5px; font-size: 12px; border-radius: 6px; }
  .btn.xs { padding: 2.5px 7.5px; font-size: 11.5px; border-radius: 5px; gap: 4px; }
  .btn.xs svg { width: 12px; height: 12px; }

  .inline-link-btn {
    border: none;
    background: none;
    padding: 0;
    font: inherit;
    color: var(--accent);
    cursor: pointer;
  }
  .inline-link-btn:hover { text-decoration: underline; }

  /* Dots & Tags */
  .dot { width: 7px; height: 7px; border-radius: 50%; display: inline-block; flex-shrink: 0; }
  .dot.ok { background: var(--ok-dot); }
  .dot.warn { background: var(--warn-dot); }
  .dot.err { background: var(--err-dot); }
  .dot.info { background: var(--accent); }
  .dot.muted { background: var(--ink-3); opacity: 0.45; }

  .tag {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 2px 7px;
    border-radius: 5px;
    font-size: 11.5px;
    font-weight: 550;
    line-height: 1.4;
    white-space: nowrap;
  }
  .tag.neutral { color: var(--ink-2); background: var(--surface-recessed); }
  .tag.ok { color: var(--ok); background: var(--ok-bg); }
  .tag.warn { color: var(--warn); background: var(--warn-bg); }
  .tag.err { color: var(--err); background: var(--err-bg); }
  .tag.accent { color: var(--accent); background: var(--accent-soft); }

  /* Segmented Control */
  .seg { display: inline-flex; padding: 2px; border-radius: 7px; background: var(--surface-recessed); gap: 2px; }
  .seg button {
    border: none;
    background: transparent;
    color: var(--ink-2);
    padding: 4px 10px;
    border-radius: 5px;
    font: 500 12px/1.3 inherit;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    transition: background 120ms ease, color 120ms ease;
    white-space: nowrap;
  }
  .seg button svg { width: 13px; height: 13px; }
  .seg button:hover { color: var(--ink); }
  .seg button:focus-visible { outline: 2px solid var(--accent); outline-offset: -1px; }
  .seg button.active { background: var(--surface); color: var(--ink); font-weight: 600; box-shadow: var(--shadow-sm); }

  /* Split Body */
  .split-body { flex: 1; min-height: 0; display: flex; overflow: hidden; }
  .pane-main { flex: 1; min-width: 0; overflow-y: auto; overscroll-behavior: contain; padding-bottom: 36px; }
  .pane-side {
    width: 436px;
    flex-shrink: 0;
    border-left: 1px solid var(--border);
    background: var(--canvas);
    overflow-y: auto;
    overscroll-behavior: contain;
    display: flex;
    flex-direction: column;
  }
  .pane-side.is-today { width: 344px; background: var(--canvas); }
  .pane-side.is-host { width: 368px; background: var(--canvas); padding-bottom: 36px; }

  /* Today */
  .today-content, .env-page, .settings-page {
    padding: 22px 26px 28px;
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 22px;
  }
  .verdict-banner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    flex-wrap: wrap;
    padding: 15px 18px;
    border-radius: var(--radius-lg);
    background: var(--surface);
    border: 1px solid var(--border);
  }
  .verdict-banner.has-err { border-color: var(--err-border); background: var(--err-tint); }
  .verdict-banner.has-warn { border-color: var(--warn-border); background: var(--warn-tint); }
  .verdict-banner.is-ok { border-color: var(--ok-border); background: var(--ok-tint); }
  .verdict-title { font-size: 15.5px; font-weight: 650; letter-spacing: -0.015em; display: flex; align-items: center; gap: 9px; }
  .verdict-sub { font-size: 12.5px; color: var(--ink-2); margin-top: 3px; padding-left: 18px; }

  .sec-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 10px; }
  .sec-head h3 { margin: 0; font-size: 12.5px; font-weight: 650; color: var(--ink-2); display: flex; align-items: center; gap: 7px; }

  .card-list { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-md); overflow: hidden; }
  .issue-row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 14px;
    padding: 13px 16px;
    border-bottom: 1px solid var(--border);
    transition: background 120ms ease;
  }
  .issue-row:last-child { border-bottom: none; }
  .issue-row:hover { background: var(--surface-hover); }
  .issue-row.sev-err { box-shadow: inset 3px 0 0 var(--err-dot); }
  .issue-row.sev-warn { box-shadow: inset 3px 0 0 var(--warn-dot); }
  .issue-main { min-width: 0; flex: 1; }
  .issue-title-line { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .issue-title { font-size: 13.5px; font-weight: 600; }
  .issue-desc { font-size: 12.5px; color: var(--ink-2); margin-top: 4px; line-height: 1.5; white-space: pre-wrap; word-break: break-word; }
  .issue-meta { font-size: 11.5px; color: var(--ink-3); margin-top: 5px; display: flex; gap: 10px; }
  .issue-actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; padding-top: 1px; }

  .session-wrap { border-bottom: 1px solid var(--border); }
  .session-wrap:last-child { border-bottom: none; }
  .session-row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    padding: 11px 15px;
    font-size: 12.5px;
    transition: background 110ms ease;
  }
  .session-row.is-expandable { cursor: pointer; }
  .session-row.is-expandable:hover { background: var(--surface-hover); }
  .session-main { min-width: 0; flex: 1; }
  .session-head-line { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .session-title { font-size: 13px; font-weight: 560; color: var(--ink); }
  .session-summary {
    font-size: 12px;
    color: var(--ink-2);
    margin-top: 3px;
    padding-left: 16px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .session-actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
  .session-output-wrap {
    background: var(--surface-recessed);
    border-top: 1px solid var(--border);
  }
  .session-output {
    padding: 12px 16px 12px 31px;
    font-size: 12.5px;
    color: var(--ink-2);
    white-space: pre-wrap;
    word-break: break-word;
    max-height: 320px;
    overflow-y: auto;
    line-height: 1.65;
  }
  .session-output-foot {
    padding: 7px 16px 9px 31px;
    border-top: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 11.5px;
    color: var(--ink-3);
  }
  .pulse-ring { width: 8px; height: 8px; border-radius: 50%; background: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); flex-shrink: 0; }
  .pulse-ring.ok { background: var(--ok-dot); box-shadow: 0 0 0 3px var(--ok-bg); }
  .pulse-ring.err { background: var(--err-dot); box-shadow: 0 0 0 3px var(--err-bg); }

  .pin-row {
    width: 100%;
    border: none;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: left;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    padding: 11px 15px;
    border-bottom: 1px solid var(--border);
    cursor: pointer;
    transition: background 110ms ease;
  }
  .pin-row:last-child { border-bottom: none; }
  .pin-row:hover { background: var(--surface-hover); }
  .pin-brief { font-size: 12px; color: var(--ink-2); margin-top: 2px; padding-left: 15px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

  .side-block { padding: 18px 20px; border-bottom: 1px solid var(--border); }
  .side-block:last-child { border-bottom: none; }
  .mini-env-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 6.5px 0; font-size: 12.5px; }
  .mini-inbox-item {
    width: 100%;
    border: none;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: left;
    padding: 8px 10px;
    margin: 0 -10px;
    border-radius: 7px;
    cursor: pointer;
    display: block;
    transition: background 110ms ease;
  }
  .mini-inbox-item:hover { background: var(--surface); }

  /* Automations Toolbar & Execution Timeline */
  .list-toolbar {
    padding: 10px 18px;
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
    background: var(--surface);
    position: sticky;
    top: 0;
    z-index: 6;
  }
  .toolbar-left { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .search-input {
    border: 1px solid var(--border);
    background: var(--surface-recessed);
    color: var(--ink);
    border-radius: 7px;
    padding: 5px 10px;
    font: 400 12.5px/1.3 inherit;
    width: 196px;
    outline: none;
    transition: border-color 120ms ease, background 120ms ease;
  }
  .search-input:focus { border-color: var(--accent); background: var(--surface); }
  .filter-chip {
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--ink-2);
    border-radius: 6px;
    padding: 4px 9px;
    font: 500 12px/1.3 inherit;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    transition: background 120ms ease, color 120ms ease, border-color 120ms ease;
  }
  .filter-chip svg { width: 12px; height: 12px; }
  .filter-chip:hover { color: var(--ink); border-color: var(--border-strong); }
  .filter-chip.on { background: var(--accent-soft); border-color: var(--accent-border); color: var(--accent); font-weight: 600; }

  .sched-summary-strip {
    padding: 9px 18px;
    background: var(--canvas);
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    font-size: 12px;
    color: var(--ink-2);
  }
  .sched-summary-left { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
  .sched-stat { display: inline-flex; align-items: center; gap: 5px; }
  .sched-stat strong { color: var(--ink); font-weight: 600; }

  .sched-band-head {
    padding: 12px 18px 6px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 11.5px;
    font-weight: 650;
    color: var(--ink-3);
  }
  .sched-flow { padding: 0 12px 6px; }
  .sched-row {
    display: grid;
    grid-template-columns: 74px 22px minmax(0, 1fr);
    align-items: stretch;
    border-radius: 8px;
    cursor: pointer;
    position: relative;
    transition: background 100ms ease;
  }
  .sched-row:hover { background: var(--surface-hover); }
  .sched-row.selected { background: var(--surface-active); }

  .sched-time-col {
    padding: 10px 8px 10px 4px;
    text-align: right;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    justify-content: flex-start;
    line-height: 1.3;
  }
  .sched-clock { font-size: 12.5px; font-weight: 600; color: var(--ink); }
  .sched-row.is-upcoming .sched-clock { color: var(--ink-2); font-weight: 550; }
  .sched-row.is-next .sched-clock { color: var(--accent); font-weight: 650; }
  .sched-day-tag { font-size: 10.5px; color: var(--ink-3); margin-top: 2px; }

  .sched-axis-col { position: relative; display: flex; justify-content: center; }
  .sched-axis-line { position: absolute; top: 0; bottom: 0; width: 1.5px; background: var(--border-strong); }
  .sched-row.is-upcoming .sched-axis-line { background: none; border-left: 1.5px dashed var(--border-strong); }
  .sched-row.is-first-in-band .sched-axis-line { top: 15px; }
  .sched-row.is-last-in-band .sched-axis-line { bottom: calc(100% - 15px); }
  .sched-row.is-first-in-band.is-last-in-band .sched-axis-line { display: none; }

  .sched-node {
    position: relative;
    z-index: 2;
    margin-top: 13px;
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: var(--ok-dot);
    box-shadow: 0 0 0 3px var(--surface);
    flex-shrink: 0;
  }
  .sched-row:hover .sched-node { box-shadow: 0 0 0 3px var(--surface-hover); }
  .sched-row.selected .sched-node { box-shadow: 0 0 0 3px var(--surface-active); }
  .sched-node.warn { background: var(--warn-dot); }
  .sched-node.err { background: var(--err-dot); }
  .sched-node.upcoming { background: var(--surface); border: 1.8px solid var(--ink-3); }
  .sched-row.is-next .sched-node.upcoming { border-color: var(--accent); background: var(--surface); box-shadow: 0 0 0 3px var(--accent-soft); }

  .sched-body-col { padding: 9px 12px 10px 8px; min-width: 0; border-bottom: 1px solid var(--border); }
  .sched-row.is-last-in-band .sched-body-col { border-bottom-color: transparent; }
  .sched-top-line { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .sched-title-group { display: flex; align-items: center; gap: 6px; min-width: 0; }
  .sched-name { font-size: 13.5px; font-weight: 560; color: var(--ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .sched-row.is-upcoming .sched-name { font-weight: 520; }
  .sched-pin-mark { color: var(--accent); display: inline-flex; align-items: center; flex-shrink: 0; }
  .sched-pin-mark svg { width: 12px; height: 12px; }
  .sched-right-meta { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
  .sched-brief { font-size: 12px; color: var(--ink-2); margin-top: 3px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .sched-row.is-upcoming .sched-brief { color: var(--ink-3); }

  .now-marker {
    display: grid;
    grid-template-columns: 74px 22px minmax(0, 1fr);
    align-items: center;
    padding: 7px 12px;
    margin: 2px 0;
  }
  .now-pill {
    justify-self: end;
    margin-right: 8px;
    padding: 2px 7px;
    border-radius: 999px;
    background: var(--accent);
    color: #fff;
    font-size: 11px;
    font-weight: 650;
    line-height: 1.4;
    white-space: nowrap;
  }
  .now-dot-wrap { display: flex; justify-content: center; align-items: center; }
  .now-dot { width: 9px; height: 9px; border-radius: 50%; background: var(--accent); box-shadow: 0 0 0 3.5px var(--accent-soft); }
  .now-line-wrap { display: flex; align-items: center; gap: 10px; padding-left: 8px; padding-right: 12px; }
  .now-rule { flex: 1; height: 1.5px; background: var(--accent); opacity: 0.55; border-radius: 99px; }
  .now-hint { font-size: 11.5px; font-weight: 550; color: var(--accent); white-space: nowrap; }

  .event-band {
    margin: 10px 18px 18px;
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    background: var(--canvas);
    overflow: hidden;
  }
  .event-band-head {
    padding: 8px 13px;
    font-size: 11.5px;
    font-weight: 600;
    color: var(--ink-3);
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .event-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 9px 13px;
    border-bottom: 1px solid var(--border);
    background: var(--surface);
    cursor: pointer;
    transition: background 100ms ease;
  }
  .event-row:last-child { border-bottom: none; }
  .event-row:hover { background: var(--surface-hover); }
  .event-row.selected { background: var(--surface-active); box-shadow: inset 2.5px 0 0 var(--accent); }

  /* Task List Mode */
  .group-divider {
    padding: 7px 18px;
    font-size: 11px;
    font-weight: 600;
    color: var(--ink-3);
    background: var(--canvas);
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .task-item {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 11px 16px 11px 10px;
    border-bottom: 1px solid var(--border);
    cursor: pointer;
    position: relative;
    background: var(--surface);
    transition: background 100ms ease;
  }
  .task-item:hover { background: var(--surface-hover); }
  .task-item.selected { background: var(--surface-active); box-shadow: inset 2.5px 0 0 var(--accent); }
  .task-item.is-err { box-shadow: inset 2.5px 0 0 var(--err-dot); }
  .task-item.is-warn { box-shadow: inset 2.5px 0 0 var(--warn-dot); }
  .task-item.dragging { opacity: 0.45; }
  .task-item.drop-above::before { content: ""; position: absolute; left: 10px; right: 10px; top: -1px; height: 2px; background: var(--accent); border-radius: 2px; }

  .drag-grip {
    width: 16px;
    height: 20px;
    display: grid;
    place-items: center;
    color: var(--ink-3);
    opacity: 0.25;
    cursor: grab;
    flex-shrink: 0;
    margin-top: 1px;
    transition: opacity 120ms ease;
  }
  @media (hover: hover) and (pointer: fine) {
    .task-item:hover .drag-grip, .task-item.selected .drag-grip { opacity: 0.85; }
  }
  .drag-grip:active { cursor: grabbing; }

  .task-body { min-width: 0; flex: 1; }
  .task-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .task-name-wrap { display: flex; align-items: center; gap: 7px; min-width: 0; }
  .task-name { font-size: 13.5px; font-weight: 560; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .task-time { font-size: 11.5px; color: var(--ink-3); flex-shrink: 0; }
  .task-summary { font-size: 12px; color: var(--ink-2); margin-top: 3px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .task-foot { display: flex; align-items: center; gap: 8px; margin-top: 5px; font-size: 11.5px; color: var(--ink-3); flex-wrap: wrap; }
  .pin-toggle {
    border: none;
    background: transparent;
    color: var(--ink-3);
    padding: 3px;
    border-radius: 5px;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    opacity: 0;
    transition: opacity 110ms ease, color 110ms ease, background 110ms ease;
  }
  .pin-toggle svg { width: 13px; height: 13px; display: block; }
  .task-item:hover .pin-toggle, .pin-toggle.pinned, .pin-toggle:focus-visible { opacity: 1; }
  .pin-toggle.pinned { color: var(--accent); }
  .pin-toggle:hover { background: var(--surface-recessed); color: var(--ink); }

  /* Right Inspector Pane */
  .inspector-head { padding: 16px 20px 14px; border-bottom: 1px solid var(--border); background: var(--surface); }
  .inspector-title-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
  .inspector-title { margin: 0; font-size: 15px; font-weight: 650; letter-spacing: -0.015em; }
  .inspector-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 7px; font-size: 12px; color: var(--ink-2); }
  .inspector-next-banner {
    margin-top: 10px;
    padding: 7px 10px;
    border-radius: 7px;
    background: var(--surface-recessed);
    border: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 12px;
    color: var(--ink-2);
    flex-wrap: wrap;
  }
  .inspector-actions { display: flex; align-items: center; gap: 8px; margin-top: 12px; flex-wrap: wrap; }

  .timeline-wrap { padding: 16px 20px 36px; flex: 1; }
  .timeline-heading { font-size: 11.5px; font-weight: 600; color: var(--ink-3); margin-bottom: 14px; display: flex; align-items: center; justify-content: space-between; }
  .tl-item { position: relative; padding: 0 0 16px 20px; }
  .tl-item::before { content: ""; position: absolute; left: 3px; top: 10px; bottom: 0; width: 1px; background: var(--border-strong); }
  .tl-item:last-child::before { display: none; }
  .tl-item:last-child { padding-bottom: 4px; }
  .tl-dot { position: absolute; left: 0; top: 5px; width: 7px; height: 7px; border-radius: 50%; background: var(--ok-dot); box-shadow: 0 0 0 3px var(--canvas); }
  .tl-dot.warn { background: var(--warn-dot); }
  .tl-dot.err { background: var(--err-dot); }

  .tl-card { background: var(--surface); border: 1px solid var(--border); border-radius: 9px; padding: 11px 13px; transition: border-color 120ms ease; }
  .tl-card:hover { border-color: var(--border-strong); }
  .tl-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; margin-bottom: 5px; }
  .tl-title { font-size: 13px; font-weight: 600; line-height: 1.4; text-wrap: pretty; word-break: break-word; }
  .tl-time { font-size: 11px; color: var(--ink-3); flex-shrink: 0; padding-top: 2px; }
  .tl-detail { font-size: 12.5px; color: var(--ink-2); line-height: 1.55; white-space: pre-wrap; word-break: break-word; }
  .tl-foot { margin-top: 8px; display: flex; align-items: center; justify-content: space-between; gap: 8px; }

  /* Split Inbox */
  .inbox-list-pane {
    width: 388px;
    flex-shrink: 0;
    border-right: 1px solid var(--border);
    overflow-y: auto;
    overscroll-behavior: contain;
    background: var(--surface);
    padding-bottom: 36px;
  }
  .inbox-policy-bar {
    padding: 8px 16px;
    font-size: 11.5px;
    color: var(--ink-2);
    background: var(--canvas);
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 7px;
  }
  .msg-row { padding: 12px 16px; border-bottom: 1px solid var(--border); cursor: pointer; transition: background 100ms ease; }
  .msg-row:hover { background: var(--surface-hover); }
  .msg-row.selected { background: var(--surface-active); box-shadow: inset 2.5px 0 0 var(--accent); }
  .msg-row.is-read .msg-title { font-weight: 480; color: var(--ink-2); }
  .msg-title { font-size: 13px; font-weight: 600; margin-top: 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .msg-snippet { font-size: 12px; color: var(--ink-3); margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

  .inbox-reader { flex: 1; min-width: 0; overflow-y: auto; overscroll-behavior: contain; background: var(--canvas); padding: 26px 30px 48px; }
  .reader-sheet { max-width: 680px; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 22px 24px; box-shadow: var(--shadow-sm); }
  .reader-title { margin: 12px 0 0; font-size: 17px; font-weight: 650; letter-spacing: -0.015em; line-height: 1.38; }
  .reader-body { margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--border); font-size: 13.5px; line-height: 1.72; color: var(--ink-2); white-space: pre-wrap; word-break: break-word; }
  .reader-foot { margin-top: 20px; padding-top: 14px; border-top: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }

  /* Host & Forms */
  .kv-row { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 10.5px 15px; border-bottom: 1px solid var(--border); transition: background 110ms ease; }
  .kv-row:last-child { border-bottom: none; }
  .kv-row:hover { background: var(--surface-hover); }
  .kv-row.is-bad { background: var(--warn-tint); }
  .kv-hover-act { opacity: 0.45; transition: opacity 120ms ease; }
  .kv-row:hover .kv-hover-act, .kv-row:focus-within .kv-hover-act { opacity: 1; }
  .meter-bar { width: 96px; height: 4px; border-radius: 99px; background: var(--surface-recessed); overflow: hidden; }
  .meter-bar > span { display: block; height: 100%; border-radius: 99px; background: var(--ink-2); }
  .meter-bar > span.warn { background: var(--warn-dot); }
  .meter-bar > span.err { background: var(--err-dot); }

  .port-form { display: flex; flex-direction: column; gap: 8px; padding: 12px 14px; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-md); }
  .port-form-row { display: flex; gap: 6px; }
  .port-form input, .port-form select, .field-input, .field-select {
    border: 1px solid var(--border-strong);
    background: var(--surface-recessed);
    color: var(--ink);
    border-radius: 7px;
    padding: 6.5px 10px;
    font: 400 12.5px/1.35 inherit;
    outline: none;
    min-width: 0;
    transition: border-color 120ms ease, background 120ms ease;
  }
  .port-form select, .field-select {
    appearance: none;
    padding-right: 28px;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%238a94a6' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 9px center;
  }
  .port-form input:focus, .port-form select:focus, .field-input:focus, .field-select:focus { border-color: var(--accent); background-color: var(--surface); }

  /* Settings */
  .channel-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
  .channel-card {
    text-align: left;
    border: 1px solid var(--border);
    background: var(--surface);
    border-radius: var(--radius-md);
    padding: 12px 13px;
    cursor: pointer;
    font: inherit;
    color: inherit;
    display: flex;
    flex-direction: column;
    gap: 5px;
    transition: border-color 120ms ease, background 120ms ease, box-shadow 120ms ease;
  }
  .channel-card:hover { border-color: var(--border-strong); background: var(--surface-hover); }
  .channel-card.active { border-color: var(--accent); background: var(--surface-active); box-shadow: inset 0 0 0 1px var(--accent-border); }
  .channel-card-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
  .channel-card-title { font-size: 13px; font-weight: 620; color: var(--ink); }
  .channel-card-desc { font-size: 11.5px; color: var(--ink-2); line-height: 1.45; }
  .radio-dot { width: 14px; height: 14px; border-radius: 50%; border: 1.5px solid var(--border-strong); display: grid; place-items: center; flex-shrink: 0; background: var(--surface); }
  .channel-card.active .radio-dot { border-color: var(--accent); }
  .channel-card.active .radio-dot::after { content: ""; width: 6px; height: 6px; border-radius: 50%; background: var(--accent); }

  .config-panel { margin-top: 10px; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-md); overflow: hidden; }
  .config-panel-body { padding: 16px 18px; display: flex; flex-direction: column; gap: 14px; }
  .form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
  .form-field { display: flex; flex-direction: column; gap: 5px; }
  .form-field.full { grid-column: 1 / -1; }
  .form-label { font-size: 12px; font-weight: 560; color: var(--ink-2); display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .form-hint { font-size: 11.5px; color: var(--ink-3); font-weight: 450; }
  .cli-presets { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .preset-pill {
    border: 1px solid var(--border-strong);
    background: var(--surface);
    color: var(--ink-2);
    border-radius: 7px;
    padding: 5px 10px;
    font: 500 12px/1.3 inherit;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    transition: border-color 120ms ease, background 120ms ease, color 120ms ease;
  }
  .preset-pill:hover:not(:disabled) { color: var(--ink); background: var(--surface-hover); }
  .preset-pill.active { border-color: var(--accent); background: var(--accent-soft); color: var(--accent); font-weight: 600; }
  .preset-pill:disabled { opacity: 0.45; cursor: not-allowed; }
  .cmd-preview { padding: 10px 12px; border-radius: 7px; background: var(--surface-recessed); border: 1px solid var(--border); font-size: 12px; color: var(--ink-2); line-height: 1.55; word-break: break-all; }
  .config-panel-foot { padding: 11px 18px; border-top: 1px solid var(--border); background: var(--canvas); display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }

  .policy-option { display: flex; align-items: flex-start; gap: 10px; padding: 11px 15px; border-bottom: 1px solid var(--border); cursor: pointer; transition: background 110ms ease; }
  .policy-option:last-child { border-bottom: none; }
  .policy-option:hover { background: var(--surface-hover); }
  .policy-option.active { background: var(--surface-active); }
  .policy-option input[type="radio"] { margin-top: 3px; accent-color: var(--accent); }

  .preview-summary-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 14px 15px; display: flex; flex-direction: column; gap: 10px; }
  .preview-kv { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; font-size: 12px; }
  .preview-kv .k { color: var(--ink-3); flex-shrink: 0; }
  .preview-kv .v { color: var(--ink); font-weight: 550; text-align: right; word-break: break-word; }

  /* Log Sheet Overlay */
  .sheet-backdrop {
    position: fixed;
    inset: 0;
    z-index: 220;
    background: rgba(15, 23, 42, 0.42);
    display: flex;
    justify-content: flex-end;
  }
  .sheet-panel {
    width: min(720px, 92vw);
    height: 100%;
    background: var(--surface);
    border-left: 1px solid var(--border-strong);
    display: flex;
    flex-direction: column;
    box-shadow: var(--shadow-md);
  }
  .sheet-head {
    padding: 14px 18px;
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }
  .sheet-body {
    flex: 1;
    overflow: auto;
    padding: 16px 18px;
    background: var(--canvas);
  }
  .sheet-pre {
    margin: 0;
    font-size: 12px;
    line-height: 1.55;
    white-space: pre-wrap;
    word-break: break-word;
    color: var(--ink-2);
  }

  .toast {
    position: fixed;
    top: 16px;
    right: 20px;
    z-index: 260;
    background: var(--btn-dark);
    color: var(--btn-dark-fg);
    padding: 9px 14px;
    border-radius: 8px;
    font-size: 12.5px;
    box-shadow: var(--shadow-md);
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .toast.is-err { background: var(--err); color: #fff; }

  @media (max-width: 1120px) {
    .pane-side { width: 340px; }
    .pane-side.is-today, .pane-side.is-host { display: none; }
    .inbox-list-pane { width: 310px; }
    .channel-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  @media (max-width: 780px) {
    aside.rail { width: 186px; }
    .pane-side { width: 290px; }
  }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; }
  }
`;

const CONSOLE_JS = String.raw`
const AUTH_ENABLED = __AUTH_ENABLED__;

const ICONS = {
  today: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v4l2.5 2.5"/></svg>',
  tasks: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M4 12h16M4 18h10"/><circle cx="19" cy="18" r="2"/></svg>',
  inbox: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>',
  host: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><line x1="7" y1="7.5" x2="7.01" y2="7.5"/><line x1="7" y1="16.5" x2="7.01" y2="16.5"/></svg>',
  settings: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  timeline: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="6" y1="3" x2="6" y2="21"/><circle cx="6" cy="7" r="2"/><circle cx="6" cy="17" r="2"/><line x1="12" y1="7" x2="20" y2="7"/><line x1="12" y1="17" x2="20" y2="17"/></svg>',
  list: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/></svg>',
  spark: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.3L19 10.2l-5.1 1.9L12 17.5l-1.9-5.4L5 10.2l5.1-1.9L12 3z"/></svg>',
  refresh: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>',
  pin: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16h14v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6a1 1 0 0 1 1-1h.5V3h-9v2H8a1 1 0 0 1 1 1z"/></svg>',
  grip: '<svg aria-hidden="true" width="12" height="14" viewBox="0 0 12 14" fill="currentColor"><circle cx="3.5" cy="3" r="1.1"/><circle cx="8.5" cy="3" r="1.1"/><circle cx="3.5" cy="7" r="1.1"/><circle cx="8.5" cy="7" r="1.1"/><circle cx="3.5" cy="11" r="1.1"/><circle cx="8.5" cy="11" r="1.1"/></svg>',
  ext: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
  shield: '<svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
  sun: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>',
  moon: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
  logout: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
  check: '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
  copy: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
};

const fixCatalog = new Map();

function loadStoredTheme() {
  try {
    const v = localStorage.getItem("hd-theme");
    return v === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

const qs = new URLSearchParams(location.search);
const validViews = ["today", "tasks", "inbox", "host", "settings"];

const state = {
  view: validViews.includes(qs.get("view")) ? qs.get("view") : "today",
  theme: qs.get("theme") === "dark" ? "dark" : qs.get("theme") === "light" ? "light" : loadStoredTheme(),
  loading: true,
  refreshing: false,
  data: null,
  trash: null,
  taskMode: qs.get("taskMode") === "list" ? "list" : "timeline",
  onlyPinned: false,
  taskSource: "all",
  taskSearch: "",
  showPaused: false,
  selectedTaskId: "",
  selectedUpcomingId: "",
  historyCache: new Map(),
  historyLoading: new Set(),
  inboxFilter: "all",
  selectedMsgId: "",
  svcTab: "running",
  settingsData: null,
  settingsDraft: null,
  settingsDirty: false,
  probeData: null,
  probeLoading: false,
  modelsLoading: false,
  testStatus: null,
  testOk: true,
  dispatchingKeys: new Set(),
  expandedSessionId: null,
  checkupRunning: false,
  logSheet: null,
  dragId: null,
};

function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

let toastTimer = null;
function toast(msg, isErr = false) {
  const root = document.getElementById("toast-root");
  if (!root) return;
  root.innerHTML = msg
    ? '<div class="toast' + (isErr ? " is-err" : "") + '">' + ICONS.check + "<span>" + esc(msg) + "</span></div>"
    : "";
  clearTimeout(toastTimer);
  if (msg) {
    toastTimer = setTimeout(() => { root.innerHTML = ""; }, isErr ? 4200 : 2800);
  }
}

async function copyTextSafe(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "0";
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

function fmtIsoShort(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso);
  const p = (n) => String(n).padStart(2, "0");
  return p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
}

function fmtIsoClock(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso);
  const p = (n) => String(n).padStart(2, "0");
  return p(d.getHours()) + ":" + p(d.getMinutes());
}

function fmtTtl(route) {
  if (!route.enabled) return "已关闭";
  if (route.mode === "direct") return "直连";
  if (!route.expiresAt) return "常驻";
  const diffMin = Math.round((Date.parse(route.expiresAt) - Date.now()) / 60000);
  if (diffMin <= 0) return "已过期";
  if (diffMin < 60) return "剩 " + diffMin + " 分钟";
  const h = Math.floor(diffMin / 60);
  const m = diffMin % 60;
  return "剩 " + h + " 小时" + (m ? " " + m + " 分" : "");
}

function findPlugin(id) {
  return (state.data?.snapshot?.plugins || []).find((p) => p.pluginId === id);
}

function buildAiPrompt(items, customNote, host) {
  const hostName = host?.name || "devbox";
  const hostIp = host?.publicHost ? "，" + host.publicHost : "";
  const bt = "\x60";
  const lines = [];
  lines.push("请帮我排查并处理以下从 host-doctor（宿主机 " + bt + hostName + bt + hostIp + "）发现的 " + items.length + " 项问题：");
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
  lines.push("- 先核实每项当前真实状态、日志与根因再动手。");
  lines.push("- 允许直接执行安全、可逆的修复（如修复配置、重启非核心异常服务、将废弃单元移入 host-doctor 回收站等），完成后运行 " + bt + "host-doctor check --json" + bt + " 验证恢复正常。");
  lines.push("- 涉及重启核心保护服务、删除业务数据或需要人工交互重登授权（如 CLI 重新登录/扫码）前，先停下说明原因和步骤等我确认。");
  return lines.join("\n");
}

function regFix(key, entry) {
  fixCatalog.set(key, { key, ...entry });
  return key;
}

function latestSessionFor(itemKey) {
  const sessions = state.data?.fixSessions || [];
  return sessions.find((s) => s.itemKey === itemKey) || null;
}

function linkAttrs(url) {
  const s = String(url || "");
  if (/^https?:\/\//i.test(s)) return 'href="' + esc(s) + '" target="_blank" rel="noopener"';
  return 'href="' + esc(s) + '"';
}

function renderAiButton(itemKey, label = "排查", variant = "soft-ai", size = "sm") {
  const mode = state.data?.host?.aiFixerMode || "copy";
  if (state.dispatchingKeys.has(itemKey)) {
    return '<button type="button" class="btn ' + size + '" disabled>排查中…</button>';
  }
  const existing = latestSessionFor(itemKey);
  if (existing && existing.status === "running") {
    if (existing.url) {
      return '<a class="btn ' + size + ' accent" ' + linkAttrs(existing.url) + ">打开会话 " + ICONS.ext + "</a>";
    }
    return '<button type="button" class="btn ' + size + '" disabled>排查中…</button>';
  }
  const icon = mode === "copy" ? ICONS.copy : ICONS.spark;
  return '<button type="button" class="btn ' + size + " " + variant + '" data-act="ai-fix" data-key="' + esc(itemKey) + '">' + icon + "<span>" + esc(label) + "</span></button>";
}

function collectUnifiedAnomalies() {
  const snap = state.data?.snapshot || {};
  const latestReport = (state.data?.reports || [])[0];
  const out = [];
  const seen = new Set();

  const pushUnique = (item) => {
    const normTitle = String(item.title || "").trim().toLowerCase();
    if (!normTitle) return;
    const cat = String(item.category || "").trim().toLowerCase();
    const subjectMatch = normTitle.match(/^([a-z0-9._-]+(?:[（(][^）)]+[）)])?)/);
    const subjectKey = subjectMatch && subjectMatch[1].length >= 4 ? cat + "|" + subjectMatch[1] : "";
    const exactKey = cat + "|" + normTitle;
    if (seen.has(exactKey) || (subjectKey && seen.has(subjectKey))) return;
    seen.add(exactKey);
    if (subjectKey) seen.add(subjectKey);
    out.push(item);
  };

  for (const iss of (snap.issues || [])) {
    pushUnique({
      key: "issue:" + (iss.pluginId || "sys") + ":" + iss.title,
      severity: iss.severity === "error" ? "error" : "warn",
      category: iss.category || iss.pluginName || "异常",
      title: iss.title,
      detail: iss.detail || "",
      pluginId: iss.pluginId || "",
      source: "实时检查",
    });
  }

  for (const f of (latestReport?.aiFindings || [])) {
    if (f.status === "ok") continue;
    pushUnique({
      key: "ai:" + (f.pluginId || f.plugin || "check"),
      severity: f.status === "error" ? "error" : "warn",
      category: "AI 巡检",
      title: f.plugin || f.pluginId || "AI 检查异常",
      detail: f.text || "",
      pluginId: f.pluginId || "",
      source: "体检 " + (latestReport?.date || ""),
    });
  }

  out.sort((a, b) => (a.severity === "error" ? 0 : 1) - (b.severity === "error" ? 0 : 1));
  return out;
}

function collectEnvItems() {
  const snap = state.data?.snapshot || {};
  const items = [];
  for (const q of (snap.quotas || [])) {
    const st = q.status === "error" ? "err" : q.status === "warn" ? "warn" : "ok";
    items.push({
      id: "quota-" + (q.name || items.length),
      name: q.name || "订阅配额",
      group: "配额",
      status: st,
      val: q.summary || q.remaining || (st === "ok" ? "正常" : "需关注"),
      detail: q.detail || "",
    });
  }
  for (const a of (snap.auth || [])) {
    const st = a.status === "error" ? "err" : a.status === "warn" ? "warn" : "ok";
    items.push({
      id: "auth-" + (a.name || items.length),
      name: a.name || "CLI 登录态",
      group: "CLI 登录态",
      status: st,
      val: a.summary || a.detail || (st === "ok" ? "已登录" : "需刷新"),
      detail: st === "ok" ? "" : (a.detail || ""),
    });
  }
  for (const p of (snap.plugins || [])) {
    if (!p.enabled) continue;
    if (p.kind === "ai") {
      const st = p.status === "error" ? "err" : p.status === "warn" ? "warn" : "ok";
      items.push({
        id: "aiplugin-" + p.pluginId,
        name: p.name,
        group: "语义巡检",
        status: st,
        val: st === "ok" ? "正常" : "需关注",
        detail: p.summary || "",
      });
    } else if (p.pluginId === "git-watch") {
      for (const r of (p.data?.repos || [])) {
        const st = r.status === "error" ? "err" : r.status === "warn" ? "warn" : "ok";
        items.push({
          id: "git-" + (r.name || items.length),
          name: (r.name || "Git 仓库") + " 仓库",
          group: "Git 监控",
          status: st,
          val: st === "ok" ? "工作区干净" : (r.dirtyCount ? r.dirtyCount + " 处未提交" : "需关注"),
          detail: st === "ok" ? "" : (r.summary || ""),
        });
      }
    }
  }
  items.sort((a, b) => {
    const r = (s) => (s === "err" ? 0 : s === "warn" ? 1 : 2);
    return r(a.status) - r(b.status);
  });
  return items;
}

function attachIssueHints(anomaly) {
  const svcs = findPlugin("services")?.data?.services || [];
  const scheds = findPlugin("schedules")?.data?.items || [];
  const hints = {};
  if (anomaly.pluginId === "services") {
    const matched = svcs.find((s) => anomaly.title.includes(s.id) || anomaly.title.includes(s.name));
    if (matched) {
      hints.serviceId = matched.id;
      hints.canRestart = !matched.protected && matched.kind === "systemd";
    }
  } else if (anomaly.pluginId === "schedules") {
    const matched = scheds.find((t) => anomaly.title.includes(t.name));
    if (matched) {
      hints.taskId = matched.id;
    }
  }
  return hints;
}

function syncUrl() {
  try {
    const u = new URL(location.href);
    u.searchParams.set("view", state.view);
    if (state.view === "tasks") u.searchParams.set("taskMode", state.taskMode);
    else u.searchParams.delete("taskMode");
    history.replaceState(null, "", u.toString());
  } catch {}
}

function renderRail(anomalies, envItems) {
  const host = state.data?.host || {};
  const metrics = findPlugin("host-metrics")?.data || {};
  const disks = metrics.disks || [];
  const peakDisk = disks.reduce((b, c) => (!b || c.usedPct > b.usedPct ? c : b), null);
  const schedItems = findPlugin("schedules")?.data?.items || [];
  const activeTasks = schedItems.filter((t) => t.status !== "paused" && t.status !== "completed" && !t.systemNoise).length;
  const unread = state.data?.unreadInboxCount || 0;
  const envWarn = envItems.some((e) => e.status !== "ok");
  const routes = (state.data?.routes || []).filter((r) => r.enabled && r.publicUrl).slice(0, 5);

  const hasErr = anomalies.some((a) => a.severity === "error");
  const statusDot = hasErr ? "err" : anomalies.length ? "warn" : "ok";
  const statusText = anomalies.length ? anomalies.length + " 项需处理" : "运行正常";

  const diskPct = peakDisk ? peakDisk.usedPct : 0;
  const memPct = metrics.memUsedPct || 0;
  const loadPct = metrics.cpuCores ? Math.min(100, Math.round(((metrics.load1 || 0) / metrics.cpuCores) * 100)) : 0;
  const diskCls = diskPct >= 90 ? "err" : diskPct >= 80 ? "warn" : "";
  const memCls = memPct >= 92 ? "warn" : "";

  document.getElementById("rail").innerHTML =
    '<div class="host-head">' +
      '<div class="host-row">' +
        '<div class="host-name"><span class="dot ' + statusDot + '"></span>' + esc(host.name || "host-doctor") + "</div>" +
        '<span class="tag ' + (statusDot === "ok" ? "ok" : statusDot === "err" ? "err" : "warn") + '">' + statusText + "</span>" +
      "</div>" +
      '<div class="host-sub mono">' + esc((host.publicHost || host.bind || "127.0.0.1") + ":" + (host.port || 4700)) + "</div>" +
    "</div>" +

    '<div class="nav-group">' +
      '<button type="button" class="nav-btn ' + (state.view === "today" ? "active" : "") + '" data-act="nav" data-val="today">' +
        '<span class="nav-btn-left">' + ICONS.today + "<span>今日聚焦</span></span>" +
        (anomalies.length
          ? '<span class="nav-badge ' + (hasErr ? "err" : "warn") + '">' + anomalies.length + "</span>"
          : '<span class="nav-badge muted">正常</span>') +
      "</button>" +
      '<button type="button" class="nav-btn ' + (state.view === "tasks" ? "active" : "") + '" data-act="nav" data-val="tasks">' +
        '<span class="nav-btn-left">' + ICONS.tasks + "<span>自动化任务</span></span>" +
        '<span class="nav-badge muted">' + activeTasks + "</span>" +
      "</button>" +
      '<button type="button" class="nav-btn ' + (state.view === "inbox" ? "active" : "") + '" data-act="nav" data-val="inbox">' +
        '<span class="nav-btn-left">' + ICONS.inbox + "<span>通知收件箱</span></span>" +
        (unread ? '<span class="nav-badge accent">' + unread + "</span>" : "") +
      "</button>" +
      '<button type="button" class="nav-btn ' + (state.view === "host" ? "active" : "") + '" data-act="nav" data-val="host">' +
        '<span class="nav-btn-left">' + ICONS.host + "<span>环境与宿主机</span></span>" +
        (envWarn ? '<span class="dot warn"></span>' : "") +
      "</button>" +
      '<button type="button" class="nav-btn ' + (state.view === "settings" ? "active" : "") + '" data-act="nav" data-val="settings">' +
        '<span class="nav-btn-left">' + ICONS.settings + "<span>设置</span></span>" +
        '<span class="nav-badge muted">' + esc(host.aiFixerShortTag || "复制") + "</span>" +
      "</button>" +
    "</div>" +

    (routes.length
      ? '<div class="nav-section-label">快捷入口</div><div class="nav-group">' +
        routes.map((r) =>
          '<a class="shortcut-link" href="' + esc(r.publicUrl) + '" target="_blank" rel="noopener">' +
            "<span>" + esc(r.name) + '</span><span class="shortcut-ext" aria-hidden="true">↗</span>' +
          "</a>"
        ).join("") +
        "</div>"
      : "") +

    '<div class="rail-footer">' +
      '<button type="button" class="pulse-box" data-act="nav" data-val="host" aria-label="查看硬件与服务明细">' +
        '<div class="pulse-row">' +
          '<span style="font-weight:550">宿主机脉搏</span>' +
          '<span class="num" style="color:var(--ink-3)">' + esc(metrics.uptimeHuman || "在线") + "</span>" +
        "</div>" +
        '<div class="pulse-list">' +
          '<div class="mini-line"><span class="lbl">磁盘</span><div class="mini-track"><div class="mini-fill ' + diskCls + '" style="width:' + diskPct + '%"></div></div><span class="val num">' + diskPct + "%</span></div>" +
          '<div class="mini-line"><span class="lbl">内存</span><div class="mini-track"><div class="mini-fill ' + memCls + '" style="width:' + memPct + '%"></div></div><span class="val num">' + memPct + "%</span></div>" +
          '<div class="mini-line"><span class="lbl">负载</span><div class="mini-track"><div class="mini-fill" style="width:' + loadPct + '%"></div></div><span class="val num">' + esc(metrics.load1 ?? "—") + "</span></div>" +
        "</div>" +
      "</button>" +
      '<div class="rail-actions">' +
        '<button type="button" class="rail-act-btn" data-act="refresh" ' + (state.refreshing ? "disabled" : "") + ">" + ICONS.refresh + "<span>" + (state.refreshing ? "刷新中" : "刷新") + "</span></button>" +
        '<button type="button" class="rail-act-btn" data-act="toggle-theme">' + (state.theme === "dark" ? ICONS.sun : ICONS.moon) + "<span>" + (state.theme === "dark" ? "浅色" : "深色") + "</span></button>" +
        (AUTH_ENABLED ? '<button type="button" class="rail-act-btn icon-only" data-act="logout" title="退出登录" aria-label="退出登录">' + ICONS.logout + "</button>" : "") +
      "</div>" +
    "</div>";
}

function renderToday(anomalies, envItems) {
  const host = state.data?.host || {};
  const snap = state.data?.snapshot || {};
  const hasErr = anomalies.some((a) => a.severity === "error");
  const bannerCls = hasErr ? "has-err" : anomalies.length ? "has-warn" : "is-ok";
  const dotCls = hasErr ? "err" : anomalies.length ? "warn" : "ok";
  const schedItems = findPlugin("schedules")?.data?.items || [];
  const pinnedTasks = schedItems.filter((t) => t.pinned && t.status !== "paused");
  const sessions = (state.data?.fixSessions || []).slice(0, 5);
  const inbox = state.data?.inbox || [];
  const unreadInbox = inbox.filter((m) => !m.read).slice(0, 4);
  const previewInbox = unreadInbox.length ? unreadInbox : inbox.slice(0, 3);
  const svcs = findPlugin("services")?.data?.services || [];
  const runningProtected = svcs.filter((s) => s.protected && s.status === "running").length;
  const okTasksCount = schedItems.filter((t) => t.status === "ok" && !t.systemNoise).length;

  const allKey = anomalies.length > 1
    ? regFix("fix-all", {
        title: "排查全部 " + anomalies.length + " 项异常",
        items: anomalies.map((a) => ({
          header: "[" + a.category + " · " + a.severity + "] " + a.title,
          details: [a.detail ? "详情：" + a.detail : "", a.source ? "来源：" + a.source : ""].filter(Boolean),
        })),
      })
    : "";

  return (
    '<div class="top-bar">' +
      '<div class="top-title-wrap">' +
        '<h1 class="top-title">今日聚焦</h1>' +
        '<span class="top-sub">上次巡检 ' + esc(fmtIsoClock(snap.checkedAt)) + " · 0-Token 检查已就绪</span>" +
      "</div>" +
      '<div class="top-actions">' +
        '<button type="button" class="btn sm" data-act="run-checkup" ' + (state.checkupRunning ? "disabled" : "") + ">" + (state.checkupRunning ? "全面体检中…" : "运行全面体检") + "</button>" +
      "</div>" +
    "</div>" +

    '<div class="split-body">' +
      '<div class="pane-main"><div class="today-content">' +
        '<div class="verdict-banner ' + bannerCls + '">' +
          "<div>" +
            '<div class="verdict-title">' +
              '<span class="dot ' + dotCls + '" style="width:9px;height:9px"></span>' +
              "<span>" + (anomalies.length ? anomalies.length + " 项需要关注或排查" : "一切运行正常") + "</span>" +
            "</div>" +
            '<div class="verdict-sub">' +
              (anomalies.length
                ? "其余 " + okTasksCount + " 项自动化任务与 " + runningProtected + " 个核心保护服务均正常运行。"
                : "全部自动化任务、环境与 CLI 登录态、核心保护服务及磁盘水位均正常，无需介入。") +
            "</div>" +
          "</div>" +
          (allKey ? renderAiButton(allKey, "全部排查", "primary", "sm") : "") +
        "</div>" +

        (anomalies.length
          ? "<div>" +
              '<div class="sec-head">' +
                '<h3>待处理异常 <span class="tag ' + (hasErr ? "err" : "warn") + '">' + anomalies.length + "</span></h3>" +
                '<span style="font-size:11.5px;color:var(--ink-3)">当前通道：' + esc(host.aiFixerLabel || "仅复制排查指令") + ' · <button type="button" class="inline-link-btn" data-act="nav" data-val="settings">切换</button></span>' +
              "</div>" +
              '<div class="card-list">' +
                anomalies.map((a) => {
                  const hints = attachIssueHints(a);
                  const fk = regFix(a.key, {
                    title: a.title,
                    target: a.category,
                    items: [{
                      header: "[" + a.category + " · " + a.severity + "] " + a.title,
                      details: [a.detail ? "详情：" + a.detail : "", a.source ? "来源：" + a.source : ""].filter(Boolean),
                    }],
                  });
                  return (
                    '<div class="issue-row sev-' + (a.severity === "error" ? "err" : "warn") + '">' +
                      '<div class="issue-main">' +
                        '<div class="issue-title-line">' +
                          '<span class="tag ' + (a.severity === "error" ? "err" : "warn") + '">' + esc(a.category) + "</span>" +
                          '<span class="issue-title">' + esc(a.title) + "</span>" +
                        "</div>" +
                        (a.detail ? '<div class="issue-desc">' + esc(a.detail) + "</div>" : "") +
                        '<div class="issue-meta"><span>来源：' + esc(a.source) + "</span></div>" +
                      "</div>" +
                      '<div class="issue-actions">' +
                        (hints.taskId ? '<button type="button" class="btn sm ghost" data-act="jump-task" data-id="' + esc(hints.taskId) + '">看历史</button>' : "") +
                        (hints.canRestart ? '<button type="button" class="btn sm ghost" data-act="svc-ctrl" data-id="' + esc(hints.serviceId) + '" data-op="restart">重启</button>' : "") +
                        renderAiButton(fk, "排查", anomalies.length === 1 ? "primary" : "soft-ai", "sm") +
                      "</div>" +
                    "</div>"
                  );
                }).join("") +
              "</div>" +
            "</div>"
          : "") +

        (sessions.length
          ? "<div>" +
              '<div class="sec-head">' +
                "<h3>最近排查记录</h3>" +
                '<span style="font-size:11.5px;color:var(--ink-3)">点击条目展开排查结论 · 完成后自动刷新状态</span>' +
              "</div>" +
              '<div class="card-list">' +
                sessions.map((s) => {
                  const ringCls = s.status === "failed" ? "err" : s.status === "done" ? "ok" : "";
                  const statusTagCls = s.status === "failed" ? "err" : s.status === "done" ? "ok" : "accent";
                  const statusLabel = s.status === "failed" ? "失败" : s.status === "done" ? "已完成" : "排查中";
                  const summaryLine = s.summary || s.message || (s.status === "running" ? "排查进行中，完成后自动汇总结果并刷新状态…" : "已完成排查");
                  const detailText = s.output || s.summary || s.message || "";
                  const hasDetail = Boolean(detailText);
                  const expanded = state.expandedSessionId === s.id;
                  const isPaseo = s.mode === "paseo" || String(s.url || "").startsWith("paseo://");
                  return (
                    '<div class="session-wrap">' +
                      '<div class="session-row ' + (hasDetail ? "is-expandable" : "") + '" ' + (hasDetail ? 'data-act="toggle-session-out" data-id="' + esc(s.id) + '"' : "") + ">" +
                        '<div class="session-main">' +
                          '<div class="session-head-line">' +
                            '<span class="pulse-ring ' + ringCls + '"></span>' +
                            '<span class="session-title">' + esc(s.title) + "</span>" +
                            '<span class="tag ' + statusTagCls + '">' + statusLabel + "</span>" +
                            (s.channel ? '<span class="tag neutral">' + esc(s.channel) + "</span>" : "") +
                            '<span class="num" style="color:var(--ink-3);font-size:11.5px">' + esc(fmtIsoShort(s.finishedAt || s.createdAt)) + "</span>" +
                          "</div>" +
                          '<div class="session-summary">' + esc(summaryLine) + "</div>" +
                        "</div>" +
                        '<div class="session-actions">' +
                          (hasDetail
                            ? '<button type="button" class="btn xs ghost" data-act="toggle-session-out" data-id="' + esc(s.id) + '">' + (expanded ? "收起" : "展开结果") + "</button>"
                            : "") +
                          (s.url
                            ? '<a class="btn xs ghost" ' + linkAttrs(s.url) + ">打开会话 " + ICONS.ext + "</a>"
                            : "") +
                        "</div>" +
                      "</div>" +
                      (expanded && hasDetail
                        ? '<div class="session-output-wrap">' +
                            '<div class="session-output">' + esc(detailText) + "</div>" +
                            '<div class="session-output-foot">' +
                              "<span>" + (s.finishedAt ? "完成于 " + esc(fmtIsoShort(s.finishedAt)) : "启动于 " + esc(fmtIsoShort(s.createdAt))) + "</span>" +
                              '<div style="display:flex;align-items:center;gap:6px">' +
                                (isPaseo ? '<button type="button" class="btn xs ghost" data-act="sync-fix-session" data-id="' + esc(s.id) + '">刷新结论</button>' : "") +
                                '<button type="button" class="btn xs ghost" data-act="copy-fix-output" data-id="' + esc(s.id) + '">复制结论</button>' +
                              "</div>" +
                            "</div>" +
                          "</div>"
                        : "") +
                    "</div>"
                  );
                }).join("") +
              "</div>" +
            "</div>"
          : "") +

        "<div>" +
          '<div class="sec-head">' +
            "<h3>置顶自动化近况</h3>" +
            '<button type="button" class="btn sm ghost" data-act="nav" data-val="tasks">查看时间流</button>' +
          "</div>" +
          '<div class="card-list">' +
            (pinnedTasks.length
              ? pinnedTasks.map((t) => {
                  const stCls = t.status === "error" ? "err" : t.status === "warn" ? "warn" : "ok";
                  return (
                    '<button type="button" class="pin-row" data-act="jump-task" data-id="' + esc(t.id) + '">' +
                      '<div style="min-width:0;flex:1">' +
                        '<div style="display:flex;align-items:center;gap:8px">' +
                          '<span class="dot ' + stCls + '"></span>' +
                          '<span style="font-weight:560;font-size:13.5px">' + esc(t.name) + "</span>" +
                          '<span class="tag neutral">' + esc(t.sourceLabel || t.source) + "</span>" +
                        "</div>" +
                        '<div class="pin-brief">' + esc(t.lastSummary || t.summary || t.cadenceHuman) + "</div>" +
                      "</div>" +
                      '<div style="text-align:right;flex-shrink:0">' +
                        '<div class="num" style="font-size:11.5px;color:var(--ink-2)">' + esc(t.lastRun || "—") + "</div>" +
                        (t.nextRun && t.nextRun !== "—" ? '<div class="num" style="font-size:11px;color:var(--ink-3)">下次 ' + esc(t.nextRun) + "</div>" : "") +
                      "</div>" +
                    "</button>"
                  );
                }).join("")
              : '<div style="padding:18px 16px;font-size:12.5px;color:var(--ink-3)">暂未置顶任务，前往「自动化任务」可将关注的自动化置顶到此处。</div>') +
          "</div>" +
        "</div>" +
      "</div></div>" +

      '<aside class="pane-side is-today">' +
        '<div class="side-block">' +
          '<div class="sec-head">' +
            "<h3>最新通知收件箱</h3>" +
            '<button type="button" class="btn sm ghost" data-act="nav" data-val="inbox">全部</button>' +
          "</div>" +
          (previewInbox.length
            ? previewInbox.map((m) =>
                '<button type="button" class="mini-inbox-item" data-act="jump-msg" data-id="' + esc(m.id) + '">' +
                  '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:11.5px;color:var(--ink-3)">' +
                    '<span style="display:flex;align-items:center;gap:6px;min-width:0">' +
                      '<span class="dot ' + (m.level === "error" ? "err" : m.level === "warn" ? "warn" : m.read ? "muted" : "info") + '"></span>' +
                      '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(m.sourceLabel || m.source) + "</span>" +
                    "</span>" +
                    '<span class="num" style="flex-shrink:0">' + esc(fmtIsoClock(m.createdAt)) + "</span>" +
                  "</div>" +
                  '<div style="font-size:12.5px;font-weight:' + (m.read ? "480" : "580") + ';margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(m.title) + "</div>" +
                "</button>"
              ).join("")
            : '<div style="font-size:12.5px;color:var(--ink-3);padding:6px 0">暂无通知记录</div>') +
        "</div>" +

        '<div class="side-block">' +
          '<div class="sec-head">' +
            "<h3>环境与 CLI 登录态</h3>" +
            '<button type="button" class="btn sm ghost" data-act="nav" data-val="host">明细</button>' +
          "</div>" +
          (envItems.length
            ? envItems.slice(0, 7).map((e) => {
                const fk = e.status !== "ok"
                  ? regFix("env-" + e.id, {
                      title: "排查 " + e.name,
                      target: e.group,
                      items: [{ header: "[" + e.group + "] " + e.name, details: [e.val, e.detail].filter(Boolean) }],
                    })
                  : "";
                return (
                  '<div class="mini-env-row">' +
                    '<span style="display:flex;align-items:center;gap:7px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
                      '<span class="dot ' + (e.status === "ok" ? "ok" : e.status === "err" ? "err" : "warn") + '"></span>' +
                      "<span>" + esc(e.name) + "</span>" +
                    "</span>" +
                    (e.status === "ok"
                      ? '<span style="font-size:11.5px;color:var(--ink-3);flex-shrink:0;max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(e.val) + "</span>"
                      : '<button type="button" class="btn xs" style="color:var(--warn);border-color:var(--warn-border);background:var(--warn-bg);box-shadow:none" data-act="ai-fix" data-key="' + esc(fk) + '">排查</button>') +
                  "</div>"
                );
              }).join("")
            : '<div style="font-size:12.5px;color:var(--ink-3);padding:6px 0">未配置环境监控插件</div>') +
        "</div>" +
      "</aside>" +
    "</div>"
  );
}

function getAllTasks() {
  return findPlugin("schedules")?.data?.items || [];
}

function getTaskById(id) {
  return getAllTasks().find((t) => t.id === id) || null;
}

function taskMatchesFilter(t) {
  if (!t) return false;
  if (!state.showPaused && (t.status === "paused" || t.status === "completed")) return false;
  if (state.onlyPinned && !t.pinned) return false;
  if (state.taskSource !== "all" && t.source !== state.taskSource) return false;
  const q = state.taskSearch.trim().toLowerCase();
  if (q) {
    const hay = (t.name + " " + (t.lastSummary || "") + " " + (t.summary || "") + " " + (t.cadenceHuman || "")).toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}

function renderSchedPastRow(entry, idx, arr) {
  const t = getTaskById(entry.taskId);
  if (!t) return "";
  const stCls = entry.status === "error" ? "err" : entry.status === "warn" ? "warn" : "";
  const sel = state.selectedTaskId === t.id && !state.selectedUpcomingId;
  const cls = [
    "sched-row",
    sel ? "selected" : "",
    idx === 0 ? "is-first-in-band" : "",
    idx === arr.length - 1 ? "is-last-in-band" : "",
  ].filter(Boolean).join(" ");

  const fk = entry.status !== "ok"
    ? regFix("tl-" + t.id, {
        title: "排查任务：" + t.name,
        target: t.id,
        items: [{ header: "[定时任务 · " + (t.sourceLabel || t.source) + "] " + t.name, details: [entry.brief, "执行时间：" + entry.clock].filter(Boolean) }],
      })
    : "";

  return (
    '<div class="' + cls + '" data-act="select-timeline-task" data-id="' + esc(t.id) + '" data-upcoming="">' +
      '<div class="sched-time-col">' +
        '<span class="sched-clock mono">' + esc(entry.clock) + "</span>" +
        '<span class="sched-day-tag">' + esc(entry.dayLabel || "今天") + "</span>" +
      "</div>" +
      '<div class="sched-axis-col">' +
        '<span class="sched-axis-line"></span>' +
        '<span class="sched-node ' + stCls + '"></span>' +
      "</div>" +
      '<div class="sched-body-col">' +
        '<div class="sched-top-line">' +
          '<div class="sched-title-group">' +
            '<span class="sched-name">' + esc(t.name) + "</span>" +
            (t.pinned ? '<span class="sched-pin-mark" title="已置顶">' + ICONS.pin + "</span>" : "") +
            '<span class="tag neutral">' + esc(t.sourceLabel || t.source) + "</span>" +
          "</div>" +
          '<div class="sched-right-meta">' +
            (entry.status === "error"
              ? '<span class="tag err">异常</span>' + renderAiButton(fk, "排查", "soft-ai", "xs")
              : entry.status === "warn"
                ? '<span class="tag warn">需关注</span>' + renderAiButton(fk, "排查", "soft-ai", "xs")
                : '<span class="tag ok" style="font-weight:500">已执行</span>') +
          "</div>" +
        "</div>" +
        '<div class="sched-brief">' + esc(entry.brief || t.cadenceHuman) + "</div>" +
      "</div>" +
    "</div>"
  );
}

function renderSchedUpcomingRow(entry, idx, arr) {
  const t = getTaskById(entry.taskId);
  if (!t) return "";
  const sel = state.selectedTaskId === t.id && state.selectedUpcomingId === entry.id;
  const cls = [
    "sched-row is-upcoming",
    entry.isNext ? "is-next" : "",
    sel ? "selected" : "",
    idx === 0 ? "is-first-in-band" : "",
    idx === arr.length - 1 ? "is-last-in-band" : "",
  ].filter(Boolean).join(" ");

  return (
    '<div class="' + cls + '" data-act="select-timeline-task" data-id="' + esc(t.id) + '" data-upcoming="' + esc(entry.id) + '">' +
      '<div class="sched-time-col">' +
        '<span class="sched-clock mono">' + esc(entry.clock) + "</span>" +
        '<span class="sched-day-tag">' + esc(entry.dayLabel || "") + "</span>" +
      "</div>" +
      '<div class="sched-axis-col">' +
        '<span class="sched-axis-line"></span>' +
        '<span class="sched-node upcoming"></span>' +
      "</div>" +
      '<div class="sched-body-col">' +
        '<div class="sched-top-line">' +
          '<div class="sched-title-group">' +
            '<span class="sched-name">' + esc(t.name) + "</span>" +
            (t.pinned ? '<span class="sched-pin-mark" title="已置顶">' + ICONS.pin + "</span>" : "") +
            '<span class="tag neutral">' + esc(t.sourceLabel || t.source) + "</span>" +
          "</div>" +
          '<div class="sched-right-meta">' +
            '<span class="tag ' + (entry.isNext ? "accent" : "neutral") + ' num">' + esc(entry.eta) + "</span>" +
          "</div>" +
        "</div>" +
        '<div class="sched-brief">' + esc(entry.brief || t.cadenceHuman) + "</div>" +
      "</div>" +
    "</div>"
  );
}

function renderTasksTimelineBody() {
  const schedData = findPlugin("schedules")?.data || {};
  const tl = schedData.timeline || { pastToday: [], upcomingToday: [], upcomingLater: [], eventDriven: [] };
  const past = (tl.pastToday || []).filter((e) => taskMatchesFilter(getTaskById(e.taskId)));
  const upToday = (tl.upcomingToday || []).filter((e) => taskMatchesFilter(getTaskById(e.taskId)));
  const upLater = (tl.upcomingLater || []).filter((e) => taskMatchesFilter(getTaskById(e.taskId)));
  const eventItems = (tl.eventDriven || []).filter((e) => taskMatchesFilter(getTaskById(e.taskId)));

  const pastIssues = past.filter((e) => e.status === "error" || e.status === "warn").length;
  const nextEntry = upToday[0] || upLater[0] || null;
  const nextTask = nextEntry ? getTaskById(nextEntry.taskId) : null;

  return (
    '<div class="sched-summary-strip">' +
      '<div class="sched-summary-left">' +
        '<span class="sched-stat"><strong>' + esc(tl.todayLabel || "今天") + "</strong></span>" +
        '<span class="sched-stat"><span class="dot ok"></span>已执行 <strong class="num">' + past.length + "</strong>" + (pastIssues ? '（<span style="color:var(--err)">' + pastIssues + " 异常/关注</span>）" : "") + "</span>" +
        '<span class="sched-stat"><span class="dot info"></span>待执行 <strong class="num">' + upToday.length + "</strong></span>" +
        '<span class="sched-stat">后续 <strong class="num">' + upLater.length + "</strong></span>" +
      "</div>" +
      (nextEntry && nextTask ? '<span class="num" style="color:var(--accent);font-weight:550">下一项 · ' + esc(nextEntry.eta) + " " + esc(nextTask.name) + "</span>" : "") +
    "</div>" +

    (past.length
      ? '<div class="sched-band-head"><span>已执行 · 今天 (' + past.length + ')</span><span style="font-weight:450">实心圆点表示已完成，按执行先后排列</span></div>' +
        '<div class="sched-flow">' + past.map((e, i) => renderSchedPastRow(e, i, past)).join("") + "</div>"
      : '<div style="padding:14px 18px 4px;font-size:12px;color:var(--ink-3)">今日此刻之前暂无已触发的匹配任务。</div>') +

    '<div class="now-marker">' +
      '<span class="now-pill mono">现在 ' + esc(tl.nowClock || fmtIsoClock(new Date().toISOString())) + "</span>" +
      '<span class="now-dot-wrap"><span class="now-dot"></span></span>' +
      '<div class="now-line-wrap">' +
        '<span class="now-rule"></span>' +
        '<span class="now-hint">' + (nextEntry ? "距离下一项 " + esc(nextEntry.eta) : "近期排期已全部执行") + "</span>" +
      "</div>" +
    "</div>" +

    (upToday.length
      ? '<div class="sched-band-head"><span>即将执行 · 今天剩余 (' + upToday.length + ')</span><span style="font-weight:450">空心环表示待执行计划</span></div>' +
        '<div class="sched-flow">' + upToday.map((e, i) => renderSchedUpcomingRow(e, i, upToday)).join("") + "</div>"
      : "") +

    (upLater.length
      ? '<div class="sched-band-head"><span>即将执行 · 明日及近期 (' + upLater.length + ')</span><span style="font-weight:450">按计划时间先后排列</span></div>' +
        '<div class="sched-flow">' + upLater.map((e, i) => renderSchedUpcomingRow(e, i, upLater)).join("") + "</div>"
      : "") +

    (eventItems.length
      ? '<div class="event-band">' +
          '<div class="event-band-head"><span>事件触发 · 无固定时刻 (' + eventItems.length + ')</span><span style="font-weight:450">按 Webhook / 告警事件即时运行</span></div>' +
          eventItems.map((e) => {
            const t = getTaskById(e.taskId);
            if (!t) return "";
            return (
              '<div class="event-row ' + (state.selectedTaskId === t.id ? "selected" : "") + '" data-act="select-timeline-task" data-id="' + esc(t.id) + '" data-upcoming="">' +
                '<div style="min-width:0;flex:1">' +
                  '<div style="display:flex;align-items:center;gap:7px">' +
                    '<span class="dot ' + (t.status === "error" ? "err" : "ok") + '"></span>' +
                    '<span style="font-weight:560;font-size:13px">' + esc(t.name) + "</span>" +
                    '<span class="tag neutral">' + esc(t.sourceLabel || t.source) + " · 事件</span>" +
                  "</div>" +
                  '<div style="font-size:12px;color:var(--ink-2);margin-top:2px;padding-left:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(e.brief || t.summary) + "</div>" +
                "</div>" +
                '<span class="num" style="font-size:11.5px;color:var(--ink-3);flex-shrink:0">最近 ' + esc(e.lastRun || "—") + "</span>" +
              "</div>"
            );
          }).join("") +
        "</div>"
      : "") +

    (!past.length && !upToday.length && !upLater.length && !eventItems.length
      ? '<div style="padding:36px 20px;color:var(--ink-3);font-size:13px">当前筛选下没有匹配的自动化任务。</div>'
      : "")
  );
}

function renderTaskRow(t) {
  const sel = state.selectedTaskId === t.id;
  const rowCls = [
    "task-item",
    sel ? "selected" : "",
    t.status === "error" ? "is-err" : t.status === "warn" ? "is-warn" : "",
  ].filter(Boolean).join(" ");
  const dotCls = t.status === "error" ? "err" : t.status === "warn" ? "warn" : t.status === "ok" ? "ok" : "muted";

  return (
    '<div class="' + rowCls + '" draggable="true" data-task-row="' + esc(t.id) + '" data-act="select-task" data-id="' + esc(t.id) + '">' +
      '<div class="drag-grip" title="拖拽调整顺序">' + ICONS.grip + "</div>" +
      '<div class="task-body">' +
        '<div class="task-top">' +
          '<div class="task-name-wrap">' +
            '<span class="dot ' + dotCls + '"></span>' +
            '<span class="task-name">' + esc(t.name) + "</span>" +
          "</div>" +
          '<div style="display:flex;align-items:center;gap:6px">' +
            '<button type="button" class="pin-toggle ' + (t.pinned ? "pinned" : "") + '" data-act="toggle-pin" data-id="' + esc(t.id) + '" aria-label="' + (t.pinned ? "取消置顶" : "置顶此任务") + '" title="' + (t.pinned ? "取消置顶" : "置顶此任务") + '">' + ICONS.pin + "</button>" +
            '<span class="task-time num">' + esc(t.lastRun || "—") + "</span>" +
          "</div>" +
        "</div>" +
        '<div class="task-summary">' + esc(t.lastSummary || t.summary || t.cadenceHuman) + "</div>" +
        '<div class="task-foot">' +
          '<span class="tag neutral">' + esc(t.sourceLabel || t.source) + "</span>" +
          "<span>" + esc(t.cadenceHuman || t.schedule) + "</span>" +
          (t.nextRun && t.nextRun !== "—" && t.status !== "paused" ? '<span class="num">下次 ' + esc(t.nextRun) + "</span>" : "") +
          (t.status === "error" ? '<span class="tag err">异常</span>' : t.status === "warn" ? '<span class="tag warn">需关注</span>' : t.status === "paused" ? '<span class="tag neutral">已暂停</span>' : "") +
        "</div>" +
      "</div>" +
    "</div>"
  );
}

function renderTaskInspector(selected) {
  if (!selected) {
    return '<div style="padding:28px 20px;color:var(--ink-3);font-size:13px">选择左侧任意任务查看执行历史。</div>';
  }
  const stTag = selected.status === "error" ? "err" : selected.status === "warn" ? "warn" : selected.status === "ok" ? "ok" : "neutral";
  const stText = selected.status === "error" ? "最近异常" : selected.status === "warn" ? "需关注" : selected.status === "ok" ? "最近正常" : selected.status === "paused" ? "已暂停" : "已完成";

  const fk = regFix("task-" + selected.id, {
    title: "排查任务：" + selected.name,
    target: selected.id,
    items: [{
      header: "[定时任务 · " + (selected.sourceLabel || selected.source) + "] " + selected.name,
      details: [
        "状态：" + stText,
        "周期：" + (selected.cadenceHuman || selected.schedule),
        "上次执行：" + (selected.lastRun || "—"),
        selected.lastSummary ? "最近摘要：" + selected.lastSummary : "",
      ].filter(Boolean),
    }],
  });

  const histLoading = state.historyLoading.has(selected.id);
  const history = state.historyCache.get(selected.id);

  return (
    '<div class="inspector-head">' +
      '<div class="inspector-title-row">' +
        '<h2 class="inspector-title">' + esc(selected.name) + "</h2>" +
        '<button type="button" class="btn sm ghost" data-act="toggle-pin" data-id="' + esc(selected.id) + '">' + ICONS.pin + "<span>" + (selected.pinned ? "已置顶" : "置顶") + "</span></button>" +
      "</div>" +
      '<div class="inspector-meta">' +
        '<span class="tag ' + stTag + '">' + stText + "</span>" +
        '<span class="tag neutral">' + esc(selected.sourceLabel || selected.source) + "</span>" +
        "<span>" + esc(selected.cadenceHuman || selected.schedule) + "</span>" +
      "</div>" +
      (selected.status !== "paused"
        ? '<div class="inspector-next-banner">' +
            '<span>上次 <strong class="num" style="color:var(--ink)">' + esc(selected.lastRun || "—") + "</strong></span>" +
            '<span>下次 <strong class="num" style="color:var(--ink)">' + esc(selected.nextRun || "—") + "</strong>" + (selected.nextIn ? "（" + esc(selected.nextIn) + "）" : "") + "</span>" +
          "</div>"
        : "") +
      '<div class="inspector-actions">' +
        renderAiButton(fk, "排查", selected.status === "error" || selected.status === "warn" ? "primary" : "soft-ai", "sm") +
        '<button type="button" class="btn sm ghost" data-act="reload-history" data-id="' + esc(selected.id) + '">刷新历史</button>' +
        (selected.logKind && selected.logPath ? '<button type="button" class="btn sm ghost" data-act="open-log" data-kind="' + esc(selected.logKind) + '" data-path="' + esc(selected.logPath) + '" data-title="' + esc(selected.name) + '">看原始日志</button>' : "") +
        (selected.url ? '<a class="btn sm ghost" href="' + esc(selected.url) + '" target="_blank" rel="noopener">原平台 ' + ICONS.ext + "</a>" : "") +
      "</div>" +
    "</div>" +

    '<div class="timeline-wrap">' +
      '<div class="timeline-heading">' +
        "<span>历次执行记录与具体改动" + (Array.isArray(history) ? " (" + history.length + ")" : "") + "</span>" +
        '<span style="font-weight:450">按时间倒序</span>' +
      "</div>" +
      (histLoading
        ? '<div style="color:var(--ink-3);font-size:12.5px;padding:8px 0">正在读取执行历史…</div>'
        : Array.isArray(history) && history.length
          ? history.map((h, i) => {
              const hKey = regFix("hist-" + selected.id + "-" + i, {
                title: selected.name + " (" + (h.time || "") + ")",
                target: selected.id,
                items: [{
                  header: "[" + selected.name + " · " + (h.time || "") + "] " + (h.title || "执行记录"),
                  details: [h.detail ? String(h.detail).slice(0, 600) : ""].filter(Boolean),
                }],
              });
              return (
                '<div class="tl-item">' +
                  '<span class="tl-dot ' + (h.status === "error" ? "err" : h.status === "warn" ? "warn" : "") + '"></span>' +
                  '<div class="tl-card">' +
                    '<div class="tl-top">' +
                      '<span class="tl-title">' + esc(h.title || "执行记录") + "</span>" +
                      '<span class="tl-time num">' + esc(h.time || "—") + "</span>" +
                    "</div>" +
                    (h.detail ? '<div class="tl-detail">' + esc(h.detail) + "</div>" : "") +
                    '<div class="tl-foot">' +
                      (h.url ? '<a ' + linkAttrs(h.url) + ' style="font-size:12px">查看详情 ↗</a>' : "<span></span>") +
                      renderAiButton(hKey, "排查", "ghost", "xs") +
                    "</div>" +
                  "</div>" +
                "</div>"
              );
            }).join("")
          : '<div style="color:var(--ink-3);font-size:12.5px">暂无可解析的历史执行记录。' + (selected.logKind && selected.logPath ? "可点击上方「看原始日志」查看底层输出。" : "") + "</div>") +
    "</div>"
  );
}

function renderTasks() {
  const schedData = findPlugin("schedules")?.data || {};
  const all = getAllTasks();
  const sources = (schedData.sources || []).filter((s) => s.enabled);
  const filtered = all.filter((t) => !t.systemNoise && taskMatchesFilter(t));
  const pinned = filtered.filter((t) => t.pinned);
  const others = filtered.filter((t) => !t.pinned);

  if (!state.selectedTaskId || !getTaskById(state.selectedTaskId)) {
    const first = filtered[0] || all[0];
    if (first) state.selectedTaskId = first.id;
  }
  const selected = getTaskById(state.selectedTaskId);
  if (selected && !state.historyCache.has(selected.id) && !state.historyLoading.has(selected.id)) {
    loadTaskHistory(selected.id);
  }

  return (
    '<div class="top-bar">' +
      '<div class="top-title-wrap">' +
        '<h1 class="top-title">自动化任务</h1>' +
        '<span class="top-sub">' + (state.taskMode === "timeline" ? "按先后顺序查看今日已执行与即将执行的任务，点击任意节点直看详情" : "拖拽调整关注顺序或置顶，右侧直看历次执行详情") + "</span>" +
      "</div>" +
      '<div class="top-actions">' +
        '<div class="seg" role="tablist" aria-label="任务视图切换">' +
          '<button type="button" class="' + (state.taskMode === "timeline" ? "active" : "") + '" data-act="task-mode" data-val="timeline">' + ICONS.timeline + "<span>执行时间流</span></button>" +
          '<button type="button" class="' + (state.taskMode === "list" ? "active" : "") + '" data-act="task-mode" data-val="list">' + ICONS.list + "<span>列表与排序</span></button>" +
        "</div>" +
        (state.taskMode === "list"
          ? '<button type="button" class="btn sm ghost" data-act="toggle-paused">' + (state.showPaused ? "隐藏已暂停" : "含已暂停") + "</button>"
          : "") +
      "</div>" +
    "</div>" +

    '<div class="split-body">' +
      '<div class="pane-main">' +
        '<div class="list-toolbar">' +
          '<div class="toolbar-left">' +
            '<div class="seg">' +
              '<button type="button" class="' + (state.taskSource === "all" ? "active" : "") + '" data-act="task-src" data-val="all">全部</button>' +
              sources.map((s) =>
                '<button type="button" class="' + (state.taskSource === s.id ? "active" : "") + '" data-act="task-src" data-val="' + esc(s.id) + '">' + esc(s.label || s.id) + "</button>"
              ).join("") +
            "</div>" +
            '<button type="button" class="filter-chip ' + (state.onlyPinned ? "on" : "") + '" data-act="toggle-only-pinned">' + ICONS.pin + "<span>仅看置顶</span></button>" +
          "</div>" +
          '<input class="search-input" id="task-search" name="taskSearch" autocomplete="off" type="text" aria-label="筛选自动化任务" value="' + esc(state.taskSearch) + '" placeholder="筛选任务名称或同步内容…" />' +
        "</div>" +

        (state.taskMode === "timeline"
          ? renderTasksTimelineBody()
          : (pinned.length
              ? '<div class="group-divider"><span>已置顶 (' + pinned.length + ')</span><span>悬停手柄拖拽可调整顺序</span></div>' + pinned.map(renderTaskRow).join("")
              : "") +
            (others.length
              ? '<div class="group-divider"><span>其他自动化 (' + others.length + ")</span></div>" + others.map(renderTaskRow).join("")
              : "") +
            (filtered.length === 0 ? '<div style="padding:32px 20px;color:var(--ink-3);font-size:13px">没有匹配的自动化任务。</div>' : "")) +
      "</div>" +

      '<aside class="pane-side">' + renderTaskInspector(selected) + "</aside>" +
    "</div>"
  );
}

function renderInbox() {
  const host = state.data?.host || {};
  const all = state.data?.inbox || [];
  const filtered = all.filter((m) => {
    if (state.inboxFilter === "unread") return !m.read;
    if (state.inboxFilter === "alerts") return m.level === "warn" || m.level === "error";
    return true;
  });
  const selected = filtered.find((m) => m.id === state.selectedMsgId) || filtered[0] || null;
  if (selected) state.selectedMsgId = selected.id;
  const unread = state.data?.unreadInboxCount || 0;

  const pol = host.inboxForwardPolicy || "warn-and-error";
  const policyText = pol === "error-only"
    ? "降噪分流：仅严重失败转发外部通知"
    : pol === "none"
      ? "降噪分流：全部站内收口，不推送外部通知"
      : "降噪分流：例行收口于此，仅异常与告警转发外部通知";

  const msgFixKey = selected
    ? regFix("msg-" + selected.id, {
        title: "排查通知：" + selected.title,
        target: selected.sourceLabel || selected.source,
        items: [{
          header: "[" + (selected.sourceLabel || selected.source) + " · " + selected.level + "] " + selected.title,
          details: [selected.body ? selected.body.slice(0, 800) : ""].filter(Boolean),
        }],
      })
    : "";

  return (
    '<div class="top-bar">' +
      '<div class="top-title-wrap">' +
        '<h1 class="top-title">通知收件箱</h1>' +
        '<span class="top-sub">' + (unread ? unread + " 条未读" : "全部已读") + " · 例行通知收口于此，减少打扰</span>" +
      "</div>" +
      '<div class="top-actions">' +
        '<div class="seg">' +
          '<button type="button" class="' + (state.inboxFilter === "all" ? "active" : "") + '" data-act="inbox-filter" data-val="all">全部</button>' +
          '<button type="button" class="' + (state.inboxFilter === "unread" ? "active" : "") + '" data-act="inbox-filter" data-val="unread">未读</button>' +
          '<button type="button" class="' + (state.inboxFilter === "alerts" ? "active" : "") + '" data-act="inbox-filter" data-val="alerts">仅告警</button>' +
        "</div>" +
        (host.inboxHasSync ? '<button type="button" class="btn sm" data-act="inbox-sync">拉取同步</button>' : "") +
        '<button type="button" class="btn sm ghost" data-act="inbox-read-all" ' + (unread === 0 ? "disabled" : "") + ">全部已读</button>" +
      "</div>" +
    "</div>" +

    '<div class="split-body">' +
      '<div class="inbox-list-pane">' +
        '<div class="inbox-policy-bar">' +
          '<span style="display:flex;align-items:center;gap:7px;min-width:0"><span class="dot ok"></span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + policyText + "</span></span>" +
          '<button type="button" class="inline-link-btn" style="font-size:11.5px;flex-shrink:0" data-act="nav" data-val="settings">调整</button>' +
        "</div>" +
        (filtered.length
          ? filtered.map((m) =>
              '<div class="msg-row ' + (m.read ? "is-read" : "") + " " + (selected && selected.id === m.id ? "selected" : "") + '" data-act="select-msg" data-id="' + esc(m.id) + '">' +
                '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px">' +
                  '<div style="display:flex;align-items:center;gap:7px;min-width:0">' +
                    '<span class="dot ' + (m.level === "error" ? "err" : m.level === "warn" ? "warn" : m.read ? "muted" : "info") + '"></span>' +
                    '<span style="font-size:11.5px;color:var(--ink-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(m.sourceLabel || m.source) + "</span>" +
                  "</div>" +
                  '<div style="display:flex;align-items:center;gap:6px;flex-shrink:0">' +
                    (m.forwarded ? '<span class="tag warn" style="font-size:10.5px;padding:1px 5px">已转发</span>' : "") +
                    '<span class="num" style="font-size:11.5px;color:var(--ink-3)">' + esc(fmtIsoShort(m.createdAt)) + "</span>" +
                  "</div>" +
                "</div>" +
                '<div class="msg-title">' + esc(m.title) + "</div>" +
                '<div class="msg-snippet">' + esc((m.body || "").replace(/\s+/g, " ")) + "</div>" +
              "</div>"
            ).join("")
          : '<div style="padding:32px 18px;color:var(--ink-3);font-size:13px">当前筛选下没有通知。</div>') +
      "</div>" +

      '<div class="inbox-reader">' +
        (selected
          ? '<div class="reader-sheet">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">' +
                '<div style="display:flex;align-items:center;gap:8px">' +
                  '<span class="tag ' + (selected.level === "error" ? "err" : selected.level === "warn" ? "warn" : "neutral") + '">' + esc(selected.sourceLabel || selected.source) + "</span>" +
                  '<span class="num" style="font-size:12px;color:var(--ink-3)">' + esc(fmtIsoShort(selected.createdAt)) + "</span>" +
                "</div>" +
                '<span class="tag ' + (selected.forwarded ? "warn" : "ok") + '">' + (selected.forwarded ? "已自动转发外部通知" : "仅站内归档 · 未打扰") + "</span>" +
              "</div>" +
              '<h2 class="reader-title">' + esc(selected.title) + "</h2>" +
              '<div class="reader-body">' + esc(selected.body || "（无正文详情）") + "</div>" +
              '<div class="reader-foot">' +
                '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
                  renderAiButton(msgFixKey, "排查", selected.level === "info" ? "soft-ai" : "primary", "sm") +
                  (selected.taskId ? '<button type="button" class="btn sm" data-act="jump-task" data-id="' + esc(selected.taskId) + '">查看任务历史</button>' : "") +
                  (selected.url ? '<a class="btn sm ghost" href="' + esc(selected.url) + '" target="_blank" rel="noopener">原链接 ' + ICONS.ext + "</a>" : "") +
                "</div>" +
                '<button type="button" class="btn sm ghost" data-act="del-msg" data-id="' + esc(selected.id) + '">移除</button>' +
              "</div>" +
            "</div>"
          : '<div style="color:var(--ink-3);font-size:13px">选择左侧任意通知查看正文。</div>') +
      "</div>" +
    "</div>"
  );
}

function renderHost(envItems) {
  const host = state.data?.host || {};
  const metrics = findPlugin("host-metrics")?.data || {};
  const disks = metrics.disks || [];
  const allSvcs = findPlugin("services")?.data?.services || [];
  const runningSvcs = allSvcs.filter((s) => s.status === "running" || s.status === "error");
  const residualSvcs = allSvcs.filter((s) => s.status !== "running" && s.status !== "error");
  const trashList = state.trash || [];
  const routes = state.data?.routes || [];

  if (state.svcTab === "trash" && state.trash === null) {
    loadTrash();
  }

  return (
    '<div class="top-bar">' +
      '<div class="top-title-wrap">' +
        '<h1 class="top-title">环境与宿主机</h1>' +
        '<span class="top-sub">CLI 登录态、本机服务、硬件水位与内网临时端口</span>' +
      "</div>" +
    "</div>" +

    '<div class="split-body">' +
      '<div class="pane-main"><div class="env-page">' +
        "<div>" +
          '<div class="sec-head">' +
            "<h3>环境与登录态</h3>" +
            '<span style="font-size:12px;color:var(--ink-3)">异常项自动置顶 · 通道：' + esc(host.aiFixerLabel || "仅复制指令") + "</span>" +
          "</div>" +
          '<div class="card-list">' +
            (envItems.length
              ? envItems.map((e) => {
                  const fk = e.status !== "ok"
                    ? regFix("host-env-" + e.id, {
                        title: "排查：" + e.name,
                        target: e.group,
                        items: [{ header: "[" + e.group + "] " + e.name, details: [e.val, e.detail].filter(Boolean) }],
                      })
                    : "";
                  return (
                    '<div class="kv-row ' + (e.status !== "ok" ? "is-bad" : "") + '">' +
                      '<div style="display:flex;align-items:center;gap:9px;min-width:0">' +
                        '<span class="dot ' + (e.status === "ok" ? "ok" : e.status === "err" ? "err" : "warn") + '"></span>' +
                        '<div style="min-width:0">' +
                          '<div style="font-weight:550;font-size:13px">' + esc(e.name) + ' <span class="tag neutral" style="margin-left:6px">' + esc(e.group) + "</span></div>" +
                          (e.detail ? '<div style="font-size:12px;color:var(--ink-2);margin-top:2px">' + esc(e.detail) + "</div>" : "") +
                        "</div>" +
                      "</div>" +
                      '<div style="display:flex;align-items:center;gap:10px;flex-shrink:0">' +
                        '<span class="tag ' + (e.status === "ok" ? "ok" : e.status === "err" ? "err" : "warn") + '">' + esc(e.val) + "</span>" +
                        (fk ? renderAiButton(fk, "排查", "soft-ai", "sm") : "") +
                      "</div>" +
                    "</div>"
                  );
                }).join("")
              : '<div style="padding:18px 16px;font-size:12.5px;color:var(--ink-3)">未配置环境或登录态检查插件。</div>') +
          "</div>" +
        "</div>" +

        "<div>" +
          '<div class="sec-head">' +
            "<h3>本机服务与残留清理</h3>" +
            '<div class="seg">' +
              '<button type="button" class="' + (state.svcTab === "running" ? "active" : "") + '" data-act="svc-tab" data-val="running">运行中 (' + runningSvcs.length + ")</button>" +
              '<button type="button" class="' + (state.svcTab === "residual" ? "active" : "") + '" data-act="svc-tab" data-val="residual">停用/残留 (' + residualSvcs.length + ")</button>" +
              '<button type="button" class="' + (state.svcTab === "trash" ? "active" : "") + '" data-act="svc-tab" data-val="trash">回收站' + (state.trash ? " (" + trashList.length + ")" : "") + "</button>" +
            "</div>" +
          "</div>" +
          '<div class="card-list">' +
            (state.svcTab === "trash"
              ? (trashList.length
                  ? trashList.map((tr) =>
                      '<div class="kv-row">' +
                        "<div>" +
                          '<span class="mono" style="font-weight:550">' + esc(tr.id || tr.trashId) + "</span>" +
                          '<span class="num" style="font-size:12px;color:var(--ink-3);margin-left:10px">归档于 ' + esc(fmtIsoShort(tr.archivedAt)) + "</span>" +
                        "</div>" +
                        '<button type="button" class="btn sm" data-act="svc-restore" data-id="' + esc(tr.trashId) + '">还原</button>' +
                      "</div>"
                    ).join("")
                  : '<div style="padding:18px 16px;font-size:12.5px;color:var(--ink-3)">回收站为空。</div>')
              : ((state.svcTab === "running" ? runningSvcs : residualSvcs).length
                  ? (state.svcTab === "running" ? runningSvcs : residualSvcs).map((s) => {
                      const fk = regFix("svc-" + s.id, {
                        title: "排查服务：" + s.name,
                        target: s.id,
                        items: [{ header: "[服务 · " + s.kind + " · " + s.status + "] " + s.name, details: ["监听：" + (s.listen || "—"), s.note || ""].filter(Boolean) }],
                      });
                      const isRes = state.svcTab === "residual";
                      return (
                        '<div class="kv-row ' + (s.status === "error" || s.exposure === "exposed-risk" ? "is-bad" : "") + '">' +
                          '<div style="min-width:0">' +
                            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
                              '<span class="dot ' + (s.status === "running" ? "ok" : s.status === "error" ? "err" : "muted") + '"></span>' +
                              '<span class="mono" style="font-weight:550;font-size:13px">' + esc(s.name) + "</span>" +
                              (s.protected ? '<span class="tag accent" style="gap:3px">' + ICONS.shield + "核心保护</span>" : "") +
                              (s.exposure === "exposed-risk" ? '<span class="tag warn">公网/全网卡监听</span>' : "") +
                            "</div>" +
                            '<div style="font-size:12px;color:var(--ink-3);margin-top:2px;padding-left:15px">' +
                              '<span class="mono">' + esc(s.listen || "无监听") + "</span>" + (s.note ? " · " + esc(s.note) : "") +
                            "</div>" +
                          "</div>" +
                          '<div class="kv-hover-act" style="display:flex;align-items:center;gap:6px;flex-shrink:0">' +
                            (!s.protected && s.kind === "systemd" && !isRes ? '<button type="button" class="btn xs ghost" data-act="svc-ctrl" data-id="' + esc(s.id) + '" data-op="restart">重启</button>' : "") +
                            (!s.protected && isRes && s.kind === "systemd" ? '<button type="button" class="btn xs" data-act="svc-archive" data-id="' + esc(s.id) + '">移入回收站</button>' : "") +
                            (s.kind === "systemd" ? '<button type="button" class="btn xs ghost" data-act="open-log" data-kind="unit" data-path="' + esc(s.id) + '" data-title="' + esc(s.name) + '">日志</button>' : "") +
                            renderAiButton(fk, "排查", "ghost", "xs") +
                          "</div>" +
                        "</div>"
                      );
                    }).join("")
                  : '<div style="padding:18px 16px;font-size:12.5px;color:var(--ink-3)">暂无对应服务记录。</div>')) +
          "</div>" +
        "</div>" +
      "</div></div>" +

      '<aside class="pane-side is-host">' +
        '<div class="side-block">' +
          '<div class="sec-head">' +
            "<h3>硬件资源</h3>" +
            '<span class="num" style="font-size:11.5px;color:var(--ink-3)">' + esc(metrics.uptimeHuman || "") + "</span>" +
          "</div>" +
          '<div class="card-list">' +
            disks.slice(0, 4).map((d) => {
              const cls = d.usedPct >= 90 ? "err" : d.usedPct >= 80 ? "warn" : "";
              return (
                '<div class="kv-row">' +
                  '<div><div class="mono" style="font-weight:550;font-size:12.5px">' + esc(d.mount) + '</div><div class="num" style="font-size:11.5px;color:var(--ink-3)">剩 ' + esc(d.avail) + " / " + esc(d.total) + "</div></div>" +
                  '<div style="display:flex;align-items:center;gap:8px"><div class="meter-bar"><span class="' + cls + '" style="width:' + d.usedPct + '%"></span></div><span class="mono" style="width:34px;text-align:right;font-size:12px">' + d.usedPct + "%</span></div>" +
                "</div>"
              );
            }).join("") +
            '<div class="kv-row">' +
              '<div><div style="font-weight:550;font-size:12.5px">内存</div><div class="num" style="font-size:11.5px;color:var(--ink-3)">' + esc((metrics.memUsed || "—") + " / " + (metrics.memTotal || "—")) + "</div></div>" +
              '<div style="display:flex;align-items:center;gap:8px"><div class="meter-bar"><span class="' + ((metrics.memUsedPct || 0) >= 92 ? "warn" : "") + '" style="width:' + (metrics.memUsedPct || 0) + '%"></span></div><span class="mono" style="width:34px;text-align:right;font-size:12px">' + (metrics.memUsedPct || 0) + "%</span></div>" +
            "</div>" +
            '<div class="kv-row">' +
              '<div><div style="font-weight:550;font-size:12.5px">CPU 负载</div><div class="num" style="font-size:11.5px;color:var(--ink-3)">' + esc((metrics.cpuCores || "—") + " 核") + "</div></div>" +
              '<span class="mono" style="font-size:12px;color:var(--ink-2)">' + esc(metrics.load1 ?? "—") + "</span>" +
            "</div>" +
          "</div>" +
        "</div>" +

        '<div class="side-block">' +
          '<div class="sec-head"><h3>临时暴露本机端口</h3></div>' +
          '<form class="port-form" id="add-port-form">' +
            '<div class="port-form-row">' +
              '<input type="number" name="localPort" aria-label="本机端口号" autocomplete="off" placeholder="端口，如 5173…" style="width:136px" required />' +
              '<input type="text" name="name" aria-label="备注名" autocomplete="off" placeholder="备注（可选）…" style="flex:1" />' +
            "</div>" +
            '<div class="port-form-row">' +
              '<select name="ttlMinutes" aria-label="过期时长" style="flex:1"><option value="120">2 小时后自动关闭</option><option value="480">8 小时后关闭</option><option value="0">常驻</option></select>' +
              '<button type="submit" class="btn sm primary">生成入口</button>' +
            "</div>" +
          "</form>" +
        "</div>" +

        '<div class="side-block">' +
          '<div class="sec-head"><h3>已挂载入口 (' + routes.length + ")</h3></div>" +
          '<div class="card-list">' +
            routes.map((r) =>
              '<div class="kv-row" style="padding:8.5px 12px">' +
                '<div style="min-width:0">' +
                  (r.enabled && r.publicUrl
                    ? '<a href="' + esc(r.publicUrl) + '" target="_blank" rel="noopener" style="font-size:12.5px;font-weight:550;color:var(--ink)">' + esc(r.name) + " ↗</a>"
                    : '<span style="font-size:12.5px;color:var(--ink-3)">' + esc(r.name) + "</span>") +
                "</div>" +
                '<div style="display:flex;align-items:center;gap:5px;flex-shrink:0">' +
                  '<span class="tag ' + (r.enabled ? "neutral" : "warn") + '">' + esc(fmtTtl(r)) + "</span>" +
                  '<button type="button" class="btn xs ghost" data-act="route-toggle" data-id="' + esc(r.id) + '" data-en="' + (r.enabled ? "0" : "1") + '">' + (r.enabled ? "停" : "启") + "</button>" +
                  (!r.builtin ? '<button type="button" class="btn xs ghost" data-act="route-del" data-id="' + esc(r.id) + '" title="删除入口">删</button>' : "") +
                "</div>" +
              "</div>"
            ).join("") +
          "</div>" +
        "</div>" +
      "</aside>" +
    "</div>"
  );
}

function draftChannelMeta(d) {
  if (!d) return { shortTag: "复制", summary: "仅复制排查指令" };
  if (d.mode === "paseo") {
    const prov = d.paseo?.provider || "默认 Provider";
    const mod = d.paseo?.model ? " / " + d.paseo.model : "";
    return { shortTag: "Paseo", summary: "Paseo · " + prov + mod };
  }
  if (d.mode === "cli") {
    const labels = { codex: "Codex CLI", claude: "Claude Code", agy: "Antigravity CLI", gemini: "Gemini CLI" };
    const lbl = labels[d.cli?.tool] || d.cli?.tool || "CLI";
    return { shortTag: "CLI", summary: "本机 CLI · " + lbl + (d.cli?.model ? " (" + d.cli.model + ")" : "") };
  }
  if (d.mode === "custom") {
    const parts = String(d.custom?.command || "").trim().split(/\s+/);
    const name = parts[0] ? parts[0].split("/").pop() : "";
    return { shortTag: "自定义", summary: name ? "自定义脚本 · " + name : "自定义脚本" };
  }
  return { shortTag: "复制", summary: "仅复制排查指令" };
}

function previewCliCmd(cli) {
  const tool = cli?.tool || "codex";
  const ro = cli?.permission === "readonly";
  const m = String(cli?.model || "").trim();
  if (tool === "codex") return "codex exec -s " + (ro ? "read-only" : "workspace-write") + ' --skip-git-repo-check --ephemeral -o "$OUTPUT_FILE"' + (m ? " -m " + m : "");
  if (tool === "claude") return "claude -p --permission-mode " + (ro ? "plan" : "acceptEdits") + (m ? " --model " + m : "");
  if (tool === "agy") return "agy -p --mode " + (ro ? "plan" : "accept-edits") + (m ? " --model " + m : "");
  if (tool === "gemini") return "gemini -p" + (ro ? "" : " --yolo") + (m ? " -m " + m : "");
  return tool;
}

function permText(p) {
  if (p === "readonly") return "仅只读排查（不改动宿主机）";
  if (p === "ask") return "每步人工确认";
  return "允许安全修复（含安全红线）";
}

function renderSettings() {
  if (!state.settingsData) {
    loadSettingsAndProbe();
    return '<div class="top-bar"><div class="top-title-wrap"><h1 class="top-title">设置</h1></div></div><div style="padding:36px 26px;color:var(--ink-3);font-size:13px">正在加载设置并探测本机 AI 环境…</div>';
  }
  const sd = state.settingsData;
  const d = state.settingsDraft;
  const probe = state.probeData;
  const paseoOnline = probe?.paseo?.online;
  const clis = probe?.clis || [
    { id: "codex", label: "Codex CLI", installed: true, version: "探测中" },
    { id: "claude", label: "Claude Code", installed: true, version: "探测中" },
    { id: "agy", label: "Antigravity CLI", installed: true, version: "探测中" },
    { id: "gemini", label: "Gemini CLI", installed: false, version: "探测中" },
  ];
  const installedCliCount = clis.filter((c) => c.installed).length;
  const providers = (probe?.paseo?.providers || []).filter((p) => p.available);
  const workspaces = probe?.paseo?.workspaces || [];
  const modelsMap = probe?.paseo?.modelsByProvider || {};
  const modelList = modelsMap[d.paseo.provider] || [];
  const meta = draftChannelMeta(d);
  const perm = d.mode === "paseo" ? d.paseo.permission : d.mode === "cli" ? d.cli.permission : "";

  const channels = [
    { id: "paseo", title: "Paseo 会话", desc: "拉起独立对话，网页返回直达链接，可随时接管", badge: probe ? (paseoOnline ? "在线" : probe.paseo.installed ? "未运行" : "未安装") : "探测中" },
    { id: "cli", title: "本机 CLI", desc: "直接调用宿主机命令行后台执行，结论回传网页", badge: probe ? installedCliCount + " 个可用" : "探测中" },
    { id: "custom", title: "自定义脚本", desc: "执行任意本地脚本、API 或 Webhook 适配其他工具", badge: "通用" },
    { id: "copy", title: "仅复制指令", desc: "零外部依赖，点击「排查」直接复制结构化 Prompt", badge: "兜底" },
  ];

  let fieldsHtml = "";
  if (d.mode === "paseo") {
    const provOptions = providers.length
      ? providers.map((p) => '<option value="' + esc(p.id) + '" ' + (d.paseo.provider === p.id ? "selected" : "") + ">" + esc(p.id + "（" + p.label + "）") + "</option>").join("")
      : '<option value="' + esc(d.paseo.provider || "") + '">' + esc(d.paseo.provider || "跟随 Paseo 默认") + "</option>";
    const hasCurProv = !d.paseo.provider || providers.some((p) => p.id === d.paseo.provider);
    const hasCurModel = !d.paseo.model || modelList.some((m) => m.id === d.paseo.model);
    const hasCurWs = !d.paseo.workspaceId || workspaces.some((w) => w.id === d.paseo.workspaceId);

    fieldsHtml =
      '<div class="form-grid">' +
        '<label class="form-field">' +
          '<span class="form-label">Provider</span>' +
          '<select class="field-select" data-cfg="paseo.provider">' +
            (!hasCurProv ? '<option value="' + esc(d.paseo.provider) + '" selected>' + esc(d.paseo.provider) + "</option>" : "") +
            provOptions +
          "</select>" +
        "</label>" +
        '<label class="form-field">' +
          '<span class="form-label"><span>模型</span>' + (state.modelsLoading ? '<span class="form-hint">加载中…</span>' : "") + "</span>" +
          (modelList.length
            ? '<select class="field-select" data-cfg="paseo.model">' +
                '<option value="" ' + (!d.paseo.model ? "selected" : "") + ">跟随 Provider 默认</option>" +
                (!hasCurModel ? '<option value="' + esc(d.paseo.model) + '" selected>' + esc(d.paseo.model) + "</option>" : "") +
                modelList.map((m) => '<option value="' + esc(m.id) + '" ' + (d.paseo.model === m.id ? "selected" : "") + ">" + esc(m.label && m.label !== m.id ? m.id + " · " + m.label : m.id) + "</option>").join("") +
              "</select>"
            : '<input class="field-input mono" type="text" data-cfg="paseo.model" value="' + esc(d.paseo.model) + '" placeholder="留空跟随默认，或填入模型 ID…" />') +
        "</label>" +
        '<label class="form-field">' +
          '<span class="form-label">权限模式</span>' +
          '<select class="field-select" data-cfg="paseo.permission">' +
            '<option value="safe-fix" ' + (d.paseo.permission === "safe-fix" ? "selected" : "") + ">允许安全修复（推荐）</option>" +
            '<option value="readonly" ' + (d.paseo.permission === "readonly" ? "selected" : "") + ">仅只读排查</option>" +
            '<option value="ask" ' + (d.paseo.permission === "ask" ? "selected" : "") + ">每步人工确认</option>" +
          "</select>" +
        "</label>" +
        '<label class="form-field">' +
          '<span class="form-label">目标工作区</span>' +
          '<select class="field-select" data-cfg="paseo.workspaceId">' +
            '<option value="" ' + (!d.paseo.workspaceId ? "selected" : "") + ">不指定工作区（按工作目录运行）</option>" +
            (!hasCurWs ? '<option value="' + esc(d.paseo.workspaceId) + '" selected>' + esc(d.paseo.workspaceId) + "</option>" : "") +
            workspaces.map((w) => '<option value="' + esc(w.id) + '" ' + (d.paseo.workspaceId === w.id ? "selected" : "") + ">" + esc(w.name + (w.project && w.project !== w.name ? " · " + w.project : "")) + "</option>").join("") +
          "</select>" +
        "</label>" +
        '<label class="form-field">' +
          '<span class="form-label">会话打开方式</span>' +
          '<select class="field-select" data-cfg="paseo.openMode">' +
            '<option value="desktop" ' + (d.paseo.openMode !== "web" ? "selected" : "") + ">Paseo 桌面客户端（paseo:// 直达，推荐）</option>" +
            '<option value="web" ' + (d.paseo.openMode === "web" ? "selected" : "") + ">Paseo 网页端（app.paseo.sh / 自建 Web UI）</option>" +
          "</select>" +
        "</label>" +
        (d.paseo.openMode === "web"
          ? '<label class="form-field">' +
              '<span class="form-label"><span>Paseo 网页端地址</span><span class="form-hint">默认 https://app.paseo.sh</span></span>' +
              '<input class="field-input mono" type="text" data-cfg="paseo.webOrigin" value="' + esc(d.paseo.webOrigin) + '" placeholder="https://app.paseo.sh" />' +
            "</label>"
          : '<div class="form-field">' +
              '<span class="form-label">深链格式</span>' +
              '<div class="cmd-preview mono" style="padding:6.5px 10px">paseo://h/' + esc(d.paseo.serverId || "<serverId>") + "/agent/&lt;agentId&gt;</div>" +
            "</div>") +
      "</div>";
  } else if (d.mode === "cli") {
    fieldsHtml =
      '<div class="form-field">' +
        '<span class="form-label"><span>选择本机已安装的 CLI</span><span class="form-hint">自动探测 PATH 中可用命令</span></span>' +
        '<div class="cli-presets">' +
          clis.map((c) =>
            '<button type="button" class="preset-pill ' + (d.cli.tool === c.id ? "active" : "") + '" data-act="pick-cli" data-val="' + esc(c.id) + '" ' + (c.installed ? "" : "disabled") + ">" +
              '<span class="dot ' + (c.installed ? "ok" : "muted") + '"></span>' +
              "<span>" + esc(c.label) + "</span>" +
              '<span class="mono" style="font-size:11px;opacity:0.75">' + esc(c.version) + "</span>" +
            "</button>"
          ).join("") +
        "</div>" +
      "</div>" +
      '<div class="form-grid">' +
        '<label class="form-field">' +
          '<span class="form-label">执行权限</span>' +
          '<select class="field-select" data-cfg="cli.permission">' +
            '<option value="safe-fix" ' + (d.cli.permission === "safe-fix" ? "selected" : "") + ">允许安全修复（workspace-write / acceptEdits）</option>" +
            '<option value="readonly" ' + (d.cli.permission === "readonly" ? "selected" : "") + ">仅只读排查（read-only / plan）</option>" +
          "</select>" +
        "</label>" +
        '<label class="form-field">' +
          '<span class="form-label">超时上限</span>' +
          '<select class="field-select" data-cfg="cli.timeoutSec">' +
            '<option value="180" ' + (String(d.cli.timeoutSec) === "180" ? "selected" : "") + ">180 秒</option>" +
            '<option value="300" ' + (String(d.cli.timeoutSec) === "300" ? "selected" : "") + ">300 秒（推荐）</option>" +
            '<option value="600" ' + (String(d.cli.timeoutSec) === "600" ? "selected" : "") + ">600 秒</option>" +
          "</select>" +
        "</label>" +
        '<label class="form-field full">' +
          '<span class="form-label"><span>指定模型（可选）</span><span class="form-hint">留空则沿用该 CLI 本机默认配置</span></span>' +
          '<input class="field-input mono" type="text" data-cfg="cli.model" value="' + esc(d.cli.model) + '" placeholder="留空跟随本机 CLI 默认配置…" />' +
        "</label>" +
        '<div class="form-field full">' +
          '<span class="form-label"><span>实际执行命令预览</span><span class="form-hint">后台执行并通过 SSE 实时回传输出</span></span>' +
          '<div class="cmd-preview mono">' + esc(previewCliCmd(d.cli)) + "</div>" +
        "</div>" +
      "</div>";
  } else if (d.mode === "custom") {
    fieldsHtml =
      '<div class="form-grid">' +
        '<label class="form-field full">' +
          '<span class="form-label"><span>执行脚本或命令路径</span><span class="form-hint">可选在 stdout 输出 JSON（sessionId / url / summary / output）</span></span>' +
          '<input class="field-input mono" type="text" data-cfg="custom.command" value="' + esc(d.custom.command) + '" placeholder="~/.config/host-doctor/scripts/ai-fixer.sh" />' +
        "</label>" +
        '<label class="form-field">' +
          '<span class="form-label">超时上限</span>' +
          '<select class="field-select" data-cfg="custom.timeoutSec">' +
            '<option value="60" ' + (String(d.custom.timeoutSec) === "60" ? "selected" : "") + ">60 秒</option>" +
            '<option value="180" ' + (String(d.custom.timeoutSec) === "180" ? "selected" : "") + ">180 秒</option>" +
            '<option value="300" ' + (String(d.custom.timeoutSec) === "300" ? "selected" : "") + ">300 秒</option>" +
          "</select>" +
        "</label>" +
        '<div class="form-field">' +
          '<span class="form-label">自动注入环境变量</span>' +
          '<div style="display:flex;gap:5px;flex-wrap:wrap;padding-top:3px">' +
            '<span class="tag neutral mono">HOST_DOCTOR_PROMPT_FILE</span>' +
            '<span class="tag neutral mono">HOST_DOCTOR_OUTPUT_FILE</span>' +
            '<span class="tag neutral mono">HOST_DOCTOR_FIX_TITLE</span>' +
          "</div>" +
        "</div>" +
      "</div>";
  } else {
    fieldsHtml =
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:14px">' +
        "<div>" +
          '<div style="font-weight:560;font-size:13px">点击任意「排查」按钮时仅复制结构化指令</div>' +
          '<div style="font-size:12px;color:var(--ink-2);margin-top:3px">自动附带宿主机信息、异常摘要与修复安全边界，粘贴到任意 AI 窗口即可排查。</div>' +
        "</div>" +
        '<span class="tag ok">零依赖</span>' +
      "</div>";
  }

  const enabledFwds = (sd.inbox?.forwarders || []).filter((f) => f.enabled);

  return (
    '<div class="top-bar">' +
      '<div class="top-title-wrap">' +
        '<h1 class="top-title">设置</h1>' +
        '<span class="top-sub">配置「排查」调用的 AI 通道、通知降噪分流与每日体检计划</span>' +
      "</div>" +
      '<div class="top-actions">' +
        (state.settingsDirty ? '<span class="tag warn">有未保存修改</span>' : '<span class="tag ok">已同步至 config.yaml</span>') +
      "</div>" +
    "</div>" +

    '<div class="split-body">' +
      '<div class="pane-main"><div class="settings-page">' +
        "<div>" +
          '<div class="sec-head">' +
            "<h3>AI 排查通道</h3>" +
            '<span style="font-size:12px;color:var(--ink-3)">所有页面中的「排查」按钮统一走此处配置</span>' +
          "</div>" +

          '<div class="channel-grid" role="radiogroup" aria-label="AI 排查通道">' +
            channels.map((c) =>
              '<button type="button" class="channel-card ' + (d.mode === c.id ? "active" : "") + '" data-act="pick-ai-mode" data-val="' + esc(c.id) + '">' +
                '<div class="channel-card-top"><span class="channel-card-title">' + esc(c.title) + '</span><span class="radio-dot" aria-hidden="true"></span></div>' +
                '<div class="channel-card-desc">' + esc(c.desc) + "</div>" +
                '<div style="margin-top:auto;padding-top:4px"><span class="tag ' + (d.mode === c.id ? "accent" : "neutral") + '">' + esc(c.badge) + "</span></div>" +
              "</button>"
            ).join("") +
          "</div>" +

          '<div class="config-panel">' +
            '<div class="config-panel-body">' + fieldsHtml + "</div>" +
            '<div class="config-panel-foot">' +
              '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">' +
                '<button type="button" class="btn sm" data-act="test-ai-channel">测试连通性</button>' +
                (state.testStatus ? '<span style="font-size:12px;color:' + (state.testOk ? "var(--ok)" : "var(--err)") + ';font-weight:550">' + esc(state.testStatus) + "</span>" : "") +
              "</div>" +
              '<div style="display:flex;align-items:center;gap:8px">' +
                (state.settingsDirty ? '<button type="button" class="btn sm ghost" data-act="reset-settings">还原</button>' : "") +
                '<button type="button" class="btn sm primary" data-act="save-settings">保存配置</button>' +
              "</div>" +
            "</div>" +
          "</div>" +
        "</div>" +

        "<div>" +
          '<div class="sec-head">' +
            "<h3>通知降噪与外部转发</h3>" +
            (enabledFwds.length ? '<button type="button" class="btn sm ghost" data-act="test-forwarder">测试外部转发</button>' : "") +
          "</div>" +
          '<div class="card-list">' +
            [
              { id: "warn-and-error", title: "仅异常与告警转发外部通知（推荐）", desc: "例行同步与正常体检仅在收件箱静默归档，发现异常或警告时自动转发。" },
              { id: "error-only", title: "仅严重失败转发外部通知", desc: "警告级别也留存在站内，仅任务报错或核心服务掉线时触发外部推送。" },
              { id: "none", title: "全部仅站内收口", desc: "完全关闭外部转发，所有自动化与体检结果只在控制台查看。" },
            ].map((opt) =>
              '<label class="policy-option ' + (d.forwardPolicy === opt.id ? "active" : "") + '">' +
                '<input type="radio" name="forwardPolicy" value="' + esc(opt.id) + '" data-cfg="forwardPolicy" ' + (d.forwardPolicy === opt.id ? "checked" : "") + " />" +
                "<div>" +
                  '<div style="font-weight:560;font-size:13px">' + esc(opt.title) + "</div>" +
                  '<div style="font-size:12px;color:var(--ink-2);margin-top:2px">' + esc(opt.desc) + "</div>" +
                "</div>" +
              "</label>"
            ).join("") +
          "</div>" +
        "</div>" +

        "<div>" +
          '<div class="sec-head">' +
            "<h3>例行体检计划</h3>" +
            '<span style="font-size:12px;color:var(--ink-3)">与交互式「排查」通道相互独立</span>' +
          "</div>" +
          '<div class="card-list">' +
            '<div class="kv-row"><div><div style="font-weight:550;font-size:13px">每日自动体检时间</div><div style="font-size:12px;color:var(--ink-3)">' + esc(sd.checkup?.timezone || "Asia/Shanghai") + '</div></div><span class="tag neutral mono">' + esc(sd.checkup?.scheduleHuman || "每天 09:10") + "</span></div>" +
            '<div class="kv-row"><div><div style="font-weight:550;font-size:13px">晨间只读 AI 批跑引擎</div><div style="font-size:12px;color:var(--ink-3)">用于无人值守语义巡检，与交互式排查分离</div></div><span class="tag neutral mono">' + esc(sd.checkup?.aiRunnerSummary || "未配置") + "</span></div>" +
            '<div class="kv-row"><div><div style="font-weight:550;font-size:13px">外部通知转发通道</div><div style="font-size:12px;color:var(--ink-3)">' + (enabledFwds.length ? enabledFwds.map((f) => f.name).join("、") : "未配置外部转发脚本或 Webhook") + '</div></div><span class="tag ' + (enabledFwds.length ? "ok" : "neutral") + '">' + (enabledFwds.length ? "已就绪" : "仅站内") + "</span></div>" +
          "</div>" +
        "</div>" +
      "</div></div>" +

      '<aside class="pane-side is-host">' +
        '<div class="side-block">' +
          '<div class="sec-head"><h3>当前排查行为预览</h3><span class="tag accent">' + esc(meta.shortTag) + "</span></div>" +
          '<div class="preview-summary-card">' +
            '<div class="preview-kv"><span class="k">调用通道</span><span class="v">' + esc(meta.summary) + "</span></div>" +
            '<div class="preview-kv"><span class="k">执行边界</span><span class="v">' + esc(d.mode === "copy" ? "仅复制文本，无自动执行" : d.mode === "custom" ? "由自定义脚本控制" : permText(perm)) + "</span></div>" +
            '<div class="preview-kv"><span class="k">结果回显</span><span class="v">' + (d.mode === "paseo" ? (d.paseo.openMode === "web" ? "返回 Paseo 网页端直达链接" : "唤起 Paseo 客户端直达会话") : d.mode === "copy" ? "写入系统剪贴板" : "控制台内实时回传输出") + "</span></div>" +
            '<div style="padding-top:6px;border-top:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;gap:8px">' +
              '<span style="font-size:11.5px;color:var(--ink-3)">全站按钮样式：</span>' +
              '<span class="btn sm soft-ai" style="pointer-events:none">' + (d.mode === "copy" ? ICONS.copy : ICONS.spark) + "<span>排查</span></span>" +
            "</div>" +
          "</div>" +
        "</div>" +

        '<div class="side-block">' +
          '<div class="sec-head"><h3>本机已探测的 AI 环境</h3><button type="button" class="btn xs ghost" data-act="reprobe" ' + (state.probeLoading ? "disabled" : "") + ">" + (state.probeLoading ? "探测中…" : "重新探测") + "</button></div>" +
          '<div class="card-list">' +
            '<div class="kv-row" style="padding:9px 12px">' +
              '<span style="display:flex;align-items:center;gap:7px;font-size:12.5px"><span class="dot ' + (paseoOnline ? "ok" : "muted") + '"></span>Paseo Daemon</span>' +
              '<span class="mono" style="font-size:11.5px;color:var(--ink-3)">' + (probe ? (paseoOnline ? (probe.paseo.listen || "在线") : probe.paseo.installed ? "未运行" : "未安装") : "探测中") + "</span>" +
            "</div>" +
            clis.map((c) =>
              '<div class="kv-row" style="padding:9px 12px">' +
                '<span style="display:flex;align-items:center;gap:7px;font-size:12.5px"><span class="dot ' + (c.installed ? "ok" : "muted") + '"></span>' + esc(c.bin + " CLI") + "</span>" +
                '<span class="mono" style="font-size:11.5px;color:var(--ink-3)">' + esc(c.version) + "</span>" +
              "</div>"
            ).join("") +
          "</div>" +
        "</div>" +

        '<div class="side-block">' +
          '<div class="sec-head"><h3>配置文件映射</h3></div>' +
          '<div style="font-size:12px;color:var(--ink-2);line-height:1.6">' +
            '保存后直接写入 <code style="font-size:11.5px;overflow-wrap:anywhere">' + esc(sd.configFile || "~/.config/host-doctor/config.yaml") + '</code> 的 <code style="font-size:11.5px">aiFixer</code> 与 <code style="font-size:11.5px">inbox.forwardPolicy</code>，可随时手工编辑或通过界面切换。' +
          "</div>" +
        "</div>" +
      "</aside>" +
    "</div>"
  );
}

function renderLogSheet() {
  const root = document.getElementById("sheet-root");
  if (!root) return;
  if (!state.logSheet) {
    root.innerHTML = "";
    return;
  }
  root.innerHTML =
    '<div class="sheet-backdrop" data-act="close-log">' +
      '<div class="sheet-panel">' +
        '<div class="sheet-head">' +
          '<div><strong style="font-size:14px">' + esc(state.logSheet.title) + '</strong><div class="mono" style="font-size:11.5px;color:var(--ink-3)">' + esc(state.logSheet.sub || "") + "</div></div>" +
          '<div style="display:flex;gap:6px">' +
            '<button type="button" class="btn sm ghost" data-act="copy-log">复制</button>' +
            '<button type="button" class="btn sm" data-act="close-log-btn">关闭</button>' +
          "</div>" +
        "</div>" +
        '<div class="sheet-body"><pre class="sheet-pre mono">' + esc(state.logSheet.loading ? "正在加载日志…" : state.logSheet.content) + "</pre></div>" +
      "</div>" +
    "</div>";
}

function render() {
  document.documentElement.dataset.theme = state.theme;
  syncUrl();
  if (!state.data) {
    document.getElementById("rail").innerHTML = '<div style="padding:18px;color:var(--ink-3);font-size:12.5px">连接中…</div>';
    document.getElementById("workspace").innerHTML = '<div style="padding:32px 26px;color:var(--ink-3);font-size:13px">正在加载宿主机状态…</div>';
    return;
  }
  fixCatalog.clear();
  const anomalies = collectUnifiedAnomalies();
  const envItems = collectEnvItems();
  renderRail(anomalies, envItems);
  const ws = document.getElementById("workspace");
  if (state.view === "today") ws.innerHTML = renderToday(anomalies, envItems);
  else if (state.view === "tasks") ws.innerHTML = renderTasks();
  else if (state.view === "inbox") ws.innerHTML = renderInbox();
  else if (state.view === "settings") ws.innerHTML = renderSettings();
  else ws.innerHTML = renderHost(envItems);
  renderLogSheet();
}

async function loadOverview(forceRefresh = false) {
  state.refreshing = true;
  if (state.data) render();
  try {
    state.data = await api("/api/overview" + (forceRefresh ? "?refresh=1" : ""));
    state.loading = false;
  } catch (err) {
    toast("加载失败：" + err.message, true);
  } finally {
    state.refreshing = false;
    syncEventStream();
    render();
  }
}

async function loadTaskHistory(taskId, force = false) {
  if (!taskId) return;
  if (!force && state.historyCache.has(taskId)) return;
  state.historyLoading.add(taskId);
  render();
  try {
    const res = await api("/api/schedules/history?id=" + encodeURIComponent(taskId) + "&limit=20");
    state.historyCache.set(taskId, res.items || []);
  } catch (err) {
    state.historyCache.set(taskId, [{ time: "—", status: "warn", title: "历史读取失败", detail: err.message }]);
  } finally {
    state.historyLoading.delete(taskId);
    render();
  }
}

async function loadTrash() {
  try {
    const res = await api("/api/services/trash");
    state.trash = res.trash || [];
    render();
  } catch (err) {
    toast("读取回收站失败：" + err.message, true);
  }
}

function cloneDraftFromSettings(sd) {
  const f = sd.aiFixer || {};
  return {
    mode: f.mode || "copy",
    paseo: { ...(f.paseo || {}) },
    cli: { ...(f.cli || {}) },
    custom: { ...(f.custom || {}) },
    copy: { ...(f.copy || {}) },
    forwardPolicy: sd.inbox?.forwardPolicy || "warn-and-error",
  };
}

async function loadSettingsAndProbe(forceProbe = false) {
  try {
    if (!state.settingsData || forceProbe) {
      const sd = await api("/api/settings");
      state.settingsData = sd;
      if (!state.settingsDirty) {
        state.settingsDraft = cloneDraftFromSettings(sd);
      }
      render();
    }
    if (!state.probeData || forceProbe) {
      state.probeLoading = true;
      render();
      const pr = await api("/api/settings/probe");
      state.probeData = pr.probe;
      // Pre-fill provider if draft has none and Paseo is online
      if (state.settingsDraft && !state.settingsDraft.paseo.provider && pr.probe?.paseo?.providers?.length) {
        const firstAvail = pr.probe.paseo.providers.find((p) => p.available);
        if (firstAvail) state.settingsDraft.paseo.provider = firstAvail.id;
      }
      if (state.settingsDraft && !state.settingsDraft.paseo.serverId && pr.probe?.paseo?.serverId) {
        state.settingsDraft.paseo.serverId = pr.probe.paseo.serverId;
      }
    }
  } catch (err) {
    toast("加载设置失败：" + err.message, true);
  } finally {
    state.probeLoading = false;
    render();
  }
}

async function loadProviderModels(provider) {
  if (!provider || !state.probeData?.paseo?.online) return;
  if (state.probeData.paseo.modelsByProvider?.[provider]?.length) return;
  state.modelsLoading = true;
  render();
  try {
    const res = await api("/api/settings/paseo-models?provider=" + encodeURIComponent(provider));
    if (!state.probeData.paseo.modelsByProvider) state.probeData.paseo.modelsByProvider = {};
    state.probeData.paseo.modelsByProvider[provider] = res.models || [];
  } catch {}
  state.modelsLoading = false;
  render();
}

async function dispatchFix(key) {
  const entry = fixCatalog.get(key);
  if (!entry || state.dispatchingKeys.has(key)) return;
  const host = state.data?.host || {};
  const prompt = buildAiPrompt(entry.items || [], "", host);

  if (host.aiFixerMode === "copy" || !host.aiFixerConfigured) {
    const ok = await copyTextSafe(prompt);
    toast(ok ? "已复制排查指令，可粘贴到任意 AI 工具" : "复制失败，请检查剪贴板权限", !ok);
    return;
  }

  state.dispatchingKeys.add(key);
  render();
  try {
    const res = await api("/api/ai/fix", {
      method: "POST",
      body: JSON.stringify({
        itemKey: key,
        title: entry.title || "host-doctor 问题排查",
        target: entry.target || "",
        prompt,
      }),
    });
    if (res.fixSessions) state.data.fixSessions = res.fixSessions;
    const s = res.session;
    if (s?.url && s?.status === "running") {
      syncEventStream();
      toast("已拉起排查会话，完成后将自动刷新页面状态");
    } else if (s?.status === "running") {
      state.expandedSessionId = s.id;
      syncEventStream();
      toast("已启动后台排查，完成后将自动回传结论并刷新状态");
    } else {
      if (s?.id) state.expandedSessionId = s.id;
      toast(s?.summary || s?.message || "排查完成");
      if (res.snapshotRefreshed) {
        await loadOverview(false);
      }
    }
  } catch (err) {
    toast("排查启动失败：" + err.message, true);
  } finally {
    state.dispatchingKeys.delete(key);
    render();
  }
}

async function persistScheduleOrder(nextPinned, nextOrder) {
  try {
    await api("/api/schedules/order", {
      method: "POST",
      body: JSON.stringify({ pinned: nextPinned, order: nextOrder }),
    });
    await loadOverview(false);
  } catch (err) {
    toast("保存排序失败：" + err.message, true);
  }
}

let activeEventSource = null;

function hasActiveBackgroundWork() {
  if (state.checkupRunning) return true;
  const sessions = state.data?.fixSessions || [];
  if (sessions.some((s) => s.status === "running")) return true;
  const jobs = state.data?.jobs || [];
  if (jobs.some((j) => j.status === "running")) return true;
  return false;
}

function syncEventStream() {
  if (typeof EventSource === "undefined") return;
  const need = hasActiveBackgroundWork();
  if (!need) {
    if (activeEventSource) {
      try { activeEventSource.close(); } catch {}
      activeEventSource = null;
    }
    return;
  }
  if (activeEventSource) return;
  try {
    const es = new EventSource("/api/events");
    activeEventSource = es;
    es.addEventListener("fix", (ev) => {
      try {
        const msg = JSON.parse(ev.data || "{}");
        if (state.data && Array.isArray(msg.fixSessions)) {
          state.data.fixSessions = msg.fixSessions;
        }
        syncEventStream();
        if (msg.session) {
          const failed = msg.session.status === "failed";
          toast(
            failed
              ? "排查执行失败：" + (msg.session.summary || msg.session.message || msg.session.title)
              : "排查已完成，已自动刷新状态：" + msg.session.title,
            failed
          );
        }
        if (msg.session && (msg.session.status === "done" || msg.session.status === "failed")) {
          loadOverview(false);
        } else {
          render();
        }
      } catch {}
    });
    es.addEventListener("job", (ev) => {
      try {
        const msg = JSON.parse(ev.data || "{}");
        if (msg.job?.status === "done" || msg.job?.status === "failed") {
          state.checkupRunning = false;
          toast(msg.job.status === "done" ? msg.job.label + " 已完成" : msg.job.label + " 失败：" + (msg.job.error || ""), msg.job.status === "failed");
          syncEventStream();
          loadOverview(false);
        }
      } catch {}
    });
  } catch {}
}

document.addEventListener("click", async (ev) => {
  const el = ev.target.closest("[data-act]");
  if (!el) return;
  const act = el.dataset.act;

  if (act === "close-log" && ev.target !== el) return;
  if (act === "close-log" || act === "close-log-btn") {
    state.logSheet = null;
    renderLogSheet();
    return;
  }
  if (act === "copy-log" && state.logSheet) {
    const ok = await copyTextSafe(state.logSheet.content || "");
    toast(ok ? "已复制日志内容" : "复制失败", !ok);
    return;
  }

  if (act === "nav") {
    state.view = el.dataset.val;
    if (state.view === "settings") loadSettingsAndProbe(false);
    render();
  } else if (act === "toggle-theme") {
    state.theme = state.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("hd-theme", state.theme); } catch {}
    render();
  } else if (act === "refresh") {
    loadOverview(true);
  } else if (act === "logout") {
    await api("/_doctor/logout", { method: "POST" }).catch(() => {});
    location.reload();
  } else if (act === "run-checkup") {
    state.checkupRunning = true;
    syncEventStream();
    render();
    try {
      await api("/api/checkup/run", { method: "POST", body: JSON.stringify({ includeAi: true, notify: false }) });
      toast("已启动全面体检，完成后自动刷新");
    } catch (err) {
      state.checkupRunning = false;
      toast("启动失败：" + err.message, true);
      render();
    }
  } else if (act === "ai-fix") {
    ev.stopPropagation();
    dispatchFix(el.dataset.key);
  } else if (act === "toggle-session-out") {
    if (ev.target.closest("a, [data-act='sync-fix-session'], [data-act='copy-fix-output']")) return;
    state.expandedSessionId = state.expandedSessionId === el.dataset.id ? null : el.dataset.id;
    render();
  } else if (act === "copy-fix-output") {
    ev.stopPropagation();
    const s = (state.data?.fixSessions || []).find((x) => x.id === el.dataset.id);
    const ok = await copyTextSafe(s?.output || s?.summary || s?.message || "");
    toast(ok ? "已复制排查结论" : "复制失败", !ok);
  } else if (act === "sync-fix-session") {
    ev.stopPropagation();
    try {
      toast("正在同步最新排查结论…");
      const res = await api("/api/ai/fix/sync", { method: "POST", body: JSON.stringify({ id: el.dataset.id }) });
      if (res.fixSessions) state.data.fixSessions = res.fixSessions;
      toast(res.snapshotRefreshed ? "已更新排查结论并刷新状态" : "会话仍在进行中");
      if (res.snapshotRefreshed) await loadOverview(false);
      else render();
    } catch (err) {
      toast("同步失败：" + err.message, true);
    }
  } else if (act === "jump-task") {
    state.view = "tasks";
    state.selectedTaskId = el.dataset.id;
    state.selectedUpcomingId = "";
    render();
    loadTaskHistory(el.dataset.id);
  } else if (act === "jump-msg") {
    state.view = "inbox";
    state.selectedMsgId = el.dataset.id;
    const m = (state.data?.inbox || []).find((x) => x.id === el.dataset.id);
    if (m && !m.read) {
      m.read = true;
      state.data.unreadInboxCount = Math.max(0, (state.data.unreadInboxCount || 1) - 1);
      api("/api/inbox/read", { method: "POST", body: JSON.stringify({ id: m.id }) }).catch(() => {});
    }
    render();
  } else if (act === "task-mode") {
    state.taskMode = el.dataset.val;
    render();
  } else if (act === "toggle-only-pinned") {
    state.onlyPinned = !state.onlyPinned;
    render();
  } else if (act === "task-src") {
    state.taskSource = el.dataset.val;
    render();
  } else if (act === "toggle-paused") {
    state.showPaused = !state.showPaused;
    render();
  } else if (act === "select-timeline-task") {
    if (ev.target.closest("[data-act='ai-fix'], a")) return;
    state.selectedTaskId = el.dataset.id;
    state.selectedUpcomingId = el.dataset.upcoming || "";
    render();
    loadTaskHistory(el.dataset.id);
  } else if (act === "select-task") {
    if (ev.target.closest("[data-act='toggle-pin']")) return;
    state.selectedTaskId = el.dataset.id;
    state.selectedUpcomingId = "";
    render();
    loadTaskHistory(el.dataset.id);
  } else if (act === "reload-history") {
    loadTaskHistory(el.dataset.id, true);
  } else if (act === "toggle-pin") {
    ev.stopPropagation();
    const id = el.dataset.id;
    const pinned = new Set(state.data?.schedulesMeta?.pinned || []);
    const willPin = !pinned.has(id);
    if (willPin) pinned.add(id);
    else pinned.delete(id);
    const order = getAllTasks().map((t) => t.id);
    toast(willPin ? "已置顶该任务" : "已取消置顶");
    persistScheduleOrder(Array.from(pinned), order);
  } else if (act === "open-log") {
    ev.stopPropagation();
    const kind = el.dataset.kind;
    const p = el.dataset.path;
    state.logSheet = { title: el.dataset.title || "日志", sub: p, loading: true, content: "" };
    renderLogSheet();
    try {
      const res = await api("/api/logs?kind=" + encodeURIComponent(kind) + "&path=" + encodeURIComponent(p));
      state.logSheet = { title: el.dataset.title || "日志", sub: p, loading: false, content: res.content || "无内容" };
    } catch (err) {
      state.logSheet = { title: el.dataset.title || "日志", sub: p, loading: false, content: "加载失败：" + err.message };
    }
    renderLogSheet();
  } else if (act === "inbox-filter") {
    state.inboxFilter = el.dataset.val;
    render();
  } else if (act === "select-msg") {
    state.selectedMsgId = el.dataset.id;
    const m = (state.data?.inbox || []).find((x) => x.id === el.dataset.id);
    if (m && !m.read) {
      m.read = true;
      state.data.unreadInboxCount = Math.max(0, (state.data.unreadInboxCount || 1) - 1);
      api("/api/inbox/read", { method: "POST", body: JSON.stringify({ id: m.id }) }).catch(() => {});
    }
    render();
  } else if (act === "inbox-read-all") {
    const res = await api("/api/inbox/read", { method: "POST", body: JSON.stringify({ all: true }) });
    state.data.inbox = res.inbox;
    state.data.unreadInboxCount = res.unreadInboxCount;
    toast("已全部标为已读");
    render();
  } else if (act === "inbox-sync") {
    try {
      toast("正在同步外部通知…");
      const res = await api("/api/inbox/sync", { method: "POST", body: "{}" });
      state.data.inbox = res.inbox;
      state.data.unreadInboxCount = res.unreadInboxCount;
      toast("同步完成（新增 " + (res.added || 0) + " 条）");
      render();
    } catch (err) {
      toast("同步失败：" + err.message, true);
    }
  } else if (act === "del-msg") {
    const res = await api("/api/inbox/delete", { method: "POST", body: JSON.stringify({ id: el.dataset.id }) });
    state.data.inbox = res.inbox;
    state.data.unreadInboxCount = res.unreadInboxCount;
    toast("已移除该通知");
    render();
  } else if (act === "svc-tab") {
    state.svcTab = el.dataset.val;
    if (state.svcTab === "trash") loadTrash();
    render();
  } else if (act === "svc-ctrl") {
    ev.stopPropagation();
    try {
      await api("/api/services/control", { method: "POST", body: JSON.stringify({ id: el.dataset.id, action: el.dataset.op }) });
      toast("已执行 " + el.dataset.op + "：" + el.dataset.id);
      await loadOverview(false);
    } catch (err) {
      toast("操作失败：" + err.message, true);
    }
  } else if (act === "svc-archive") {
    ev.stopPropagation();
    try {
      await api("/api/services/archive", { method: "POST", body: JSON.stringify({ id: el.dataset.id }) });
      toast("已移入可逆回收站：" + el.dataset.id);
      state.trash = null;
      await loadOverview(false);
    } catch (err) {
      toast("归档失败：" + err.message, true);
    }
  } else if (act === "svc-restore") {
    try {
      await api("/api/services/restore", { method: "POST", body: JSON.stringify({ trashId: el.dataset.id }) });
      toast("已从回收站还原");
      await loadTrash();
      await loadOverview(false);
    } catch (err) {
      toast("还原失败：" + err.message, true);
    }
  } else if (act === "route-toggle") {
    try {
      await api("/api/routes/toggle", { method: "POST", body: JSON.stringify({ id: el.dataset.id, enabled: el.dataset.en === "1" }) });
      toast(el.dataset.en === "1" ? "已启用入口" : "已停用入口");
      await loadOverview(false);
    } catch (err) {
      toast("切换失败：" + err.message, true);
    }
  } else if (act === "route-del") {
    try {
      await api("/api/routes/delete", { method: "POST", body: JSON.stringify({ id: el.dataset.id }) });
      toast("已删除入口");
      await loadOverview(false);
    } catch (err) {
      toast("删除失败：" + err.message, true);
    }
  } else if (act === "pick-ai-mode" && state.settingsDraft) {
    state.settingsDraft.mode = el.dataset.val;
    state.settingsDirty = true;
    state.testStatus = null;
    if (el.dataset.val === "paseo" && state.settingsDraft.paseo.provider) {
      loadProviderModels(state.settingsDraft.paseo.provider);
    }
    render();
  } else if (act === "pick-cli" && state.settingsDraft) {
    state.settingsDraft.cli.tool = el.dataset.val;
    state.settingsDirty = true;
    state.testStatus = null;
    render();
  } else if (act === "reprobe") {
    loadSettingsAndProbe(true);
  } else if (act === "test-ai-channel" && state.settingsDraft) {
    state.testStatus = "正在测试连通性…";
    state.testOk = true;
    render();
    try {
      const res = await fetch("/api/settings/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aiFixer: state.settingsDraft }),
      }).then((r) => r.json());
      state.testOk = Boolean(res.ok);
      state.testStatus = (res.ok ? "✓ " : "✗ ") + (res.message || (res.ok ? "连通正常" : "不可用"));
      toast(res.ok ? "连通性测试通过" : "连通性检查未通过", !res.ok);
    } catch (err) {
      state.testOk = false;
      state.testStatus = "✗ " + err.message;
    }
    render();
  } else if (act === "save-settings" && state.settingsDraft) {
    try {
      const d = state.settingsDraft;
      const res = await api("/api/settings", {
        method: "POST",
        body: JSON.stringify({
          aiFixer: {
            mode: d.mode,
            paseo: d.paseo,
            cli: { ...d.cli, timeoutSec: Number(d.cli.timeoutSec) || 300 },
            custom: { ...d.custom, timeoutSec: Number(d.custom.timeoutSec) || 300 },
            copy: d.copy,
          },
          inbox: { forwardPolicy: d.forwardPolicy },
        }),
      });
      state.settingsDirty = false;
      state.settingsData = { ...state.settingsData, aiFixer: res.aiFixer, inbox: { ...state.settingsData.inbox, forwardPolicy: res.forwardPolicy } };
      state.settingsDraft = cloneDraftFromSettings(state.settingsData);
      toast("已保存配置：" + (res.aiFixerMeta?.summary || ""));
      await loadOverview(false);
    } catch (err) {
      toast("保存失败：" + err.message, true);
    }
  } else if (act === "reset-settings" && state.settingsData) {
    state.settingsDraft = cloneDraftFromSettings(state.settingsData);
    state.settingsDirty = false;
    state.testStatus = null;
    toast("已还原为已保存配置");
    render();
  } else if (act === "test-forwarder") {
    try {
      await api("/api/inbox/test-forward", { method: "POST", body: "{}" });
      toast("已发送测试通知到外部转发通道");
    } catch (err) {
      toast("转发测试失败：" + err.message, true);
    }
  }
});

function setNestedDraft(pathStr, val) {
  if (!state.settingsDraft) return;
  if (pathStr === "forwardPolicy") {
    state.settingsDraft.forwardPolicy = val;
    return;
  }
  const [group, field] = pathStr.split(".");
  if (group && field && state.settingsDraft[group]) {
    state.settingsDraft[group][field] = val;
  }
}

document.addEventListener("change", (ev) => {
  const cfgPath = ev.target?.dataset?.cfg;
  if (!cfgPath || !state.settingsDraft) return;
  setNestedDraft(cfgPath, ev.target.value);
  state.settingsDirty = true;
  state.testStatus = null;
  if (cfgPath === "paseo.provider") {
    state.settingsDraft.paseo.model = "";
    loadProviderModels(ev.target.value);
  }
  render();
});

document.addEventListener("input", (ev) => {
  if (ev.target?.id === "task-search") {
    state.taskSearch = ev.target.value;
    const pos = ev.target.selectionStart;
    render();
    const inp = document.getElementById("task-search");
    if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
  } else if (ev.target?.dataset?.cfg && ev.target.tagName === "INPUT" && ev.target.type === "text") {
    const cfgPath = ev.target.dataset.cfg;
    const pos = ev.target.selectionStart;
    setNestedDraft(cfgPath, ev.target.value);
    state.settingsDirty = true;
    render();
    const next = document.querySelector('[data-cfg="' + cfgPath + '"]');
    if (next) { next.focus(); next.setSelectionRange(pos, pos); }
  }
});

document.addEventListener("submit", async (ev) => {
  if (ev.target?.id === "add-port-form") {
    ev.preventDefault();
    const fd = new FormData(ev.target);
    const localPort = Number(fd.get("localPort"));
    const name = String(fd.get("name") || "").trim() || ("端口 " + localPort);
    const ttlMinutes = Number(fd.get("ttlMinutes") || 120);
    try {
      const res = await api("/api/routes/add", {
        method: "POST",
        body: JSON.stringify({ mode: "port", localPort, name, ttlMinutes }),
      });
      toast("已生成入口：" + (res.route?.publicUrl || ""));
      ev.target.reset();
      await loadOverview(false);
    } catch (err) {
      toast("生成失败：" + err.message, true);
    }
  }
});

document.addEventListener("dragstart", (ev) => {
  const row = ev.target.closest("[data-task-row]");
  if (!row) return;
  state.dragId = row.dataset.taskRow;
  row.classList.add("dragging");
  ev.dataTransfer.effectAllowed = "move";
});
document.addEventListener("dragover", (ev) => {
  const row = ev.target.closest("[data-task-row]");
  if (!row || !state.dragId || row.dataset.taskRow === state.dragId) return;
  ev.preventDefault();
  document.querySelectorAll(".drop-above").forEach((el) => el.classList.remove("drop-above"));
  row.classList.add("drop-above");
});
document.addEventListener("drop", (ev) => {
  const row = ev.target.closest("[data-task-row]");
  if (!row || !state.dragId) return;
  ev.preventDefault();
  const targetId = row.dataset.taskRow;
  const all = getAllTasks().slice();
  const fromIdx = all.findIndex((t) => t.id === state.dragId);
  const toIdx = all.findIndex((t) => t.id === targetId);
  state.dragId = null;
  if (fromIdx >= 0 && toIdx >= 0 && fromIdx !== toIdx) {
    const [moved] = all.splice(fromIdx, 1);
    const pinnedSet = new Set(state.data?.schedulesMeta?.pinned || []);
    const targetPinned = pinnedSet.has(targetId);
    if (targetPinned) pinnedSet.add(moved.id);
    else pinnedSet.delete(moved.id);
    all.splice(toIdx, 0, moved);
    toast("已保存任务排序");
    persistScheduleOrder(Array.from(pinnedSet), all.map((t) => t.id));
  }
});
document.addEventListener("dragend", () => {
  state.dragId = null;
  document.querySelectorAll(".dragging, .drop-above").forEach((el) => el.classList.remove("dragging", "drop-above"));
});

document.addEventListener("keydown", (ev) => {
  if (ev.key === "Escape" && state.logSheet) {
    state.logSheet = null;
    renderLogSheet();
    return;
  }
  if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
  if (ev.key !== "ArrowDown" && ev.key !== "ArrowUp") return;
  const dir = ev.key === "ArrowDown" ? 1 : -1;
  if (state.view === "tasks") {
    if (state.taskMode === "timeline") {
      const tl = findPlugin("schedules")?.data?.timeline || {};
      const seq = [
        ...(tl.pastToday || []).filter((e) => taskMatchesFilter(getTaskById(e.taskId))).map((e) => ({ id: e.taskId, up: "" })),
        ...(tl.upcomingToday || []).filter((e) => taskMatchesFilter(getTaskById(e.taskId))).map((e) => ({ id: e.taskId, up: e.id })),
        ...(tl.upcomingLater || []).filter((e) => taskMatchesFilter(getTaskById(e.taskId))).map((e) => ({ id: e.taskId, up: e.id })),
        ...(tl.eventDriven || []).filter((e) => taskMatchesFilter(getTaskById(e.taskId))).map((e) => ({ id: e.taskId, up: "" })),
      ];
      const i = seq.findIndex((x) => x.id === state.selectedTaskId && x.up === state.selectedUpcomingId);
      const next = seq[i + dir] || seq[0];
      if (next) {
        ev.preventDefault();
        state.selectedTaskId = next.id;
        state.selectedUpcomingId = next.up;
        render();
        loadTaskHistory(next.id);
      }
    } else {
      const list = getAllTasks().filter((t) => !t.systemNoise && taskMatchesFilter(t));
      const ordered = [...list.filter((t) => t.pinned), ...list.filter((t) => !t.pinned)];
      const i = ordered.findIndex((t) => t.id === state.selectedTaskId);
      const next = ordered[i + dir];
      if (next) {
        ev.preventDefault();
        state.selectedTaskId = next.id;
        render();
        loadTaskHistory(next.id);
      }
    }
  } else if (state.view === "inbox") {
    const list = (state.data?.inbox || []).filter((m) =>
      state.inboxFilter === "unread" ? !m.read : state.inboxFilter === "alerts" ? (m.level !== "info") : true
    );
    const i = list.findIndex((m) => m.id === state.selectedMsgId);
    const next = list[i + dir];
    if (next) {
      ev.preventDefault();
      state.selectedMsgId = next.id;
      if (!next.read) {
        next.read = true;
        state.data.unreadInboxCount = Math.max(0, (state.data.unreadInboxCount || 1) - 1);
        api("/api/inbox/read", { method: "POST", body: JSON.stringify({ id: next.id }) }).catch(() => {});
      }
      render();
    }
  }
});

loadOverview(false);
if (state.view === "settings") loadSettingsAndProbe(false);
`;

export function renderConsoleHtml({ authEnabled = false } = {}) {
  const script = CONSOLE_JS.replace("__AUTH_ENABLED__", authEnabled ? "true" : "false");
  return `<!doctype html>
<html lang="zh-CN" data-theme="light">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>host-doctor — 宿主机运维控制台</title>
<style>${CONSOLE_CSS}</style>
</head>
<body>
<div class="viewport-shell" id="shell">
  <aside class="rail" id="rail" aria-label="主导航"></aside>
  <main class="workspace" id="workspace"></main>
</div>
<div id="sheet-root"></div>
<div id="toast-root" aria-live="polite"></div>
<script>${script}</script>
</body>
</html>
`;
}
