# host-doctor

Zero-dependency local host health dashboard, pluginized checkup runner (0-token scripts + batched AI checks), and unified LAN authenticated reverse-proxy gateway — built on Node.js 22+ native ESM.

## Why

When you run a DevBox, homelab, or headless Mac mini, small web tools, cron jobs, systemd/launchd timers, agent schedules, and ad-hoc HTTP servers accumulate fast. `host-doctor` consolidates them behind **one URL and one login**:

- **Thin gateway base**: Magpie-style persistent key (`0600`) + one-click `/?k=<key>` login cookie (`HttpOnly; SameSite=Lax`, stripped before forwarding to upstreams). Loopback binds (`127.0.0.1`) stay login-free.
- **Three-in-one reverse proxy** (HTTP + SSE + WebSocket):
  - **`path` mode** (`/apps/<id>/`): clean single-port mount for relative-path apps (embeddable right inside the console).
  - **`port` mode** (`<host>:<pubPort>` → `127.0.0.1:<port>`): dedicated proxy port for third-party SPAs / Vite apps with hardcoded `/` root paths — shares the same LAN IP login cookie with zero app changes, and supports **TTL auto-expiry** so temporary previews shut down automatically.
  - **`direct` mode**: unified bookmark for services that already handle their own authentication.
- **Unified plugin model (0-token + batched AI + one-click AI dispatch)**:
  - Built-in plugins: `host-metrics`, `services` (protected list + reversible trash archive/restore + `0.0.0.0` exposed listener detection), `schedules` (unified `cron` + `systemd`/`launchd` + optional `paseo` + external command sources, with pinned ordering and per-task execution history), `forksync` (auto-detected), and `git-watch`.
  - Unified notification **Inbox** (`host-doctor notify` / `POST /api/inbox`) with noise-reduction forwarding (`inbox.forwardPolicy: warn-and-error` archives routine `info` runs silently and escalates only `warn`/`error` items to external chat/webhooks).
  - Local custom plugins in `~/.config/host-doctor/plugins.d/*.yaml` support both deterministic **0-token script** checks and **AI semantic** checks (batched into a single tool-agnostic AI runner session, with optional `preCollect` + `skipIfUnchanged`).
  - Optional `aiFixer.command` turns every anomaly, failed service/schedule, or environment issue into a one-click AI troubleshooting session (returning a direct session URL or message), falling back to clipboard prompt copy when unconfigured.
- **Self-managed daemon**: `host-doctor daemon install` installs and starts `systemd --user` (Linux) or `launchd` (macOS) services plus an optional daily checkup timer.

## Quick start

```bash
git clone https://github.com/Laokashouji/host-doctor.git
cd host-doctor
npm test

# Install CLI symlink
ln -sf "$(pwd)/bin/host-doctor.mjs" ~/.local/bin/host-doctor
ln -sf "$(pwd)/bin/host-doctor.mjs" ~/.local/bin/doctor

# Initialize ~/.config/host-doctor/
host-doctor init

# Run instant 0-token check
host-doctor check

# Start console & gateway
host-doctor serve --bind 0.0.0.0 --port 4700

# Print one-click sign-in link for another device on your LAN
host-doctor login-url
```

## Configuration

All personal configuration lives in `~/.config/host-doctor/` (never inside this repo):

- `config.yaml` — server bind/port, protected services, schedule sources, `gitWatch.repos`, `aiRunner.command`, `notifiers`.
- `routes.yaml` — proxy routes and direct bookmarks (also editable live from the Web UI).
- `plugins.d/*.yaml` — custom script or AI check plugins.
- `auth.key` — auto-generated `0600` persistent login key (or override via `HOST_DOCTOR_KEY`).

See [`examples/`](./examples) and [`skills/host-doctor/SKILL.md`](./skills/host-doctor/SKILL.md) for templates and AI-assisted plugin authoring.

## License

MIT
