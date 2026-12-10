---
name: host-doctor
description: Configure, operate, and extend host-doctor — the zero-dependency host health console, pluginized 0-token/AI checkup runner, and LAN auth reverse-proxy gateway. Use when adding custom script/AI plugins, external schedule sources, temporary or permanent proxy routes, or running host checkups.
---

# host-doctor

`host-doctor` is a zero-dependency Node.js 22+ host management console and reverse-proxy gateway. All host-specific configs live in `~/.config/host-doctor/` and runtime data/reports/trash live in `~/.local/state/host-doctor/`.

## Core CLI commands

```bash
host-doctor init                           # Create ~/.config/host-doctor/ and persistent auth key
host-doctor serve                          # Start web console + LAN auth proxy gateway
host-doctor login-url                      # Print one-click sign-in URL (/?k=<key>)
host-doctor check [--json]                 # Run all 0-token script plugins immediately
host-doctor run-checkup [--notify]         # Run 0-token checks + batched single-session AI checks + archive report
host-doctor report list                    # List archived reports
host-doctor notify --title "..." [--level info|warn|error] [--source ...] [--body "..."]
                                           # Archive notification to Inbox and forward per inbox.forwardPolicy
host-doctor inbox sync                     # Pull external automation outputs configured in inbox.syncCommands
host-doctor proxy add <port> --ttl 120     # Expose a local loopback port with auto-expiry
host-doctor daemon install                 # Install & start systemd --user (Linux) or launchd (macOS)
```

## Writing a plugin (`~/.config/host-doctor/plugins.d/<id>.yaml`)

All 4 sections (`check`, `ui`, `actions`, `logs`) are optional.

### 1. 0-token deterministic script plugin

```yaml
id: my-auth-check
name: CLI Auth Check
description: Verify local CLI token validity
check:
  kind: script
  command: ["python3", "/path/to/check_auth.py"]
  timeoutSec: 30
```

Stdout JSON contract:
```json
{
  "status": "ok | warn | error",
  "summary": "Short one-line summary",
  "quotas": [{ "name": "acct", "remaining_pct": 90, "reset": "MM-DD" }],
  "auth": [{ "name": "cli-name", "status": "ok | warn | error", "ttl": "14d" }],
  "issues": [{ "severity": "warn | error", "category": "Auth", "title": "...", "detail": "..." }]
}
```

### 2. AI semantic check plugin (batched into one session during `run-checkup`)

```yaml
id: config-drift-audit
name: AI Config Drift Audit
description: Semantically audit tool instructions and configs
check:
  kind: ai
  prompt: |
    Compare local AI tool configs and report any broken symlinks or conflicting rules.
  preCollect: ["sh", "-c", "ls -la ~/.config/"]
  skipIfUnchanged: true
```

- `preCollect` runs with 0 tokens first; if `skipIfUnchanged: true` and stdout SHA-256 matches the last successful run, the AI step is skipped and previous findings are reused.
- `aiRunner.command` in `~/.config/host-doctor/config.yaml` is tool-agnostic: it receives the assembled prompt on `stdin` and via `$HOST_DOCTOR_PROMPT_FILE`, and should write JSON to `$HOST_DOCTOR_OUTPUT_FILE` (or `stdout`).
- `aiFixer.command` (optional) powers one-click AI troubleshooting in the Web UI (`POST /api/ai/fix`). It receives the issue prompt on `stdin` and `$HOST_DOCTOR_PROMPT_FILE` (plus `$HOST_DOCTOR_FIX_TITLE` and `$HOST_DOCTOR_FIX_TARGET`), and should output JSON `{ "sessionId", "url", "title", "status", "message" }` to `$HOST_DOCTOR_OUTPUT_FILE` or `stdout`. When unconfigured, the UI falls back to copying the prompt.

## Adding an external schedule source (`~/.config/host-doctor/config.yaml`)

Under `schedules.sources`:

```yaml
schedules:
  sources:
    - id: my-platform
      label: My Platform
      command: ["python3", "/path/to/list_tasks.py"]
```

The command prints a JSON array of objects:
`[{ "id", "name", "schedule", "cadenceHuman", "status": "ok|warn|error|paused", "lastRunAt", "nextRunAt", "summary", "url" }]`.

## Safety conventions

- Never put personal credentials, emails, or internal endpoints inside the `host-doctor` repository — keep them strictly in `~/.config/host-doctor/`.
- Always add critical daemons (SSH, proxy, primary agent daemon) to `services.protected` in `config.yaml`.
