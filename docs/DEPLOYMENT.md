# SpawnKit Deployment Architecture

This document explains exactly how SpawnKit is deployed, served, and updated on the Hetzner production server.

## Overview

```
GitHub (apocys/spawnkit)
  │
  │  push to main
  ▼
GitHub Actions (deploy-hetzner.yml)
  │
  │  SSH → git pull → syntax check → pm2 restart → health check
  ▼
Hetzner VPS (ubuntu-4gb-hel1-2)
  │
  ├── ~/spawnkit/              ← Git repo (source of truth)
  │     └── server/            ← Server code lives here
  │
  ├── ~/spawnkit-server/       ← LIVE deployment (rsync'd from server/)
  │     └── server.js          ← What actually runs
  │
  └── /var/www/spawnkit.ai/    ← Static sites (landing, feedcast, etc.)
        └── landing/           ← spawnkit.ai landing page
```

## Two Critical Directories

| Directory | Purpose | What runs here |
|-----------|---------|----------------|
| `~/spawnkit/` | **Git repo** — clone of `apocys/spawnkit`. All code changes happen here. | Nothing runs from here directly |
| `~/spawnkit-server/` | **Live deployment** — rsync'd copy of `~/spawnkit/server/`. This is what the server process actually executes. | `node server.js` on port 8765 |

**⚠️ Key rule:** Never edit files in `~/spawnkit-server/` directly. They get overwritten on every deploy. All changes go through the repo (`~/spawnkit/`).

## How a Deploy Works

### Method 1: Automatic (GitHub Actions)

Every push to `main` triggers `.github/workflows/deploy-hetzner.yml`:

1. SSH into Hetzner via `appleboy/ssh-action`
2. `cd ~/spawnkit && git fetch origin main && git reset --hard origin/main`
3. `node --check server/server.js` — syntax validation (abort if broken)
4. `pm2 restart spawnkit` (or fallback to systemd/manual)
5. Health check: `curl http://localhost:8765/api/oc/health`

### Method 2: Manual (`deploy.sh`)

Run from the repo directory:

```bash
cd ~/spawnkit
./deploy.sh          # Normal deploy (main branch only)
./deploy.sh --force  # Override branch/dirty checks
```

What it does:
1. **Branch protection** — refuses non-main unless `--force`
2. **Dirty check** — refuses uncommitted changes unless `--force`
3. `git pull origin main --ff-only`
4. **Backup** — copies `~/spawnkit-server/` to `~/spawnkit-server.bak.<timestamp>` (keeps max 3)
5. **Rsync** — `rsync -a --delete ~/spawnkit/server/ ~/spawnkit-server/`
6. **Restart** — `systemctl --user restart spawnkit-server.service`
7. **Health check** — 3 retries with timeout
8. **Auto-rollback** — if health check fails, restores latest backup
9. **Deploy log** — appends to `~/deploy-history.log`

### Method 3: In-app Update

The server itself has a self-update endpoint:

```
POST /api/oc/update
Authorization: Bearer <SK_API_TOKEN>
```

This runs `git pull` on the repo, rsync to live, and restarts. Used by the SpawnKit UI "Update" button.

## Process Management

### systemd (primary)

```
~/.config/systemd/user/spawnkit-server.service
```

```ini
[Service]
ExecStart=/usr/bin/node /home/apocyz_runner/spawnkit-server/server.js
WorkingDirectory=/home/apocyz_runner/spawnkit-server
Environment=PORT=8765
Environment=WORKSPACE=/home/apocyz_runner/clawd
Environment=SK_API_TOKEN=sk-spawnkit-kira-2026
Environment=SPAWNKIT_REPO=/home/apocyz_runner/spawnkit
Restart=always
RestartSec=5
```

Commands:
```bash
systemctl --user status spawnkit-server    # Check status
systemctl --user restart spawnkit-server   # Restart
systemctl --user stop spawnkit-server      # Stop
journalctl --user -u spawnkit-server -f    # Logs
```

### PM2 (also running)

```bash
pm2 list | grep spawnkit    # Check
pm2 restart spawnkit        # Restart
pm2 logs spawnkit           # Logs
```

PM2 config: `~/spawnkit/server/ecosystem.config.js`

**Note:** Both systemd and PM2 are configured. PM2 is used by the GitHub Actions deploy. systemd is used by `deploy.sh`. Either can manage the process.

## Reverse Proxy (Caddy)

Caddy handles SSL, routing, and static file serving:

| Domain | Target | Purpose |
|--------|--------|---------|
| `app.spawnkit.ai` | `reverse_proxy localhost:8765` | **Main app** (server.js) |
| `spawnkit.ai` | `/var/www/spawnkit.ai/landing` (static) | Landing page |
| `www.spawnkit.ai` | redirect → `spawnkit.ai` | WWW redirect |
| `fleet.spawnkit.ai` | `reverse_proxy localhost:18790` | Fleet relay |
| `feedcast.spawnkit.ai` | `/var/www/spawnkit.ai/feedcast` (static) | Feedcast |
| `n8n.spawnkit.ai` | `reverse_proxy localhost:5678` | n8n automation |
| `mcp.spawnkit.ai` | `reverse_proxy localhost:3100` | MCP server |
| `remember.spawnkit.ai` | `reverse_proxy localhost:3457` | Remember API |
| `translator.spawnkit.ai` | `reverse_proxy localhost:3502/3503` | Translator |
| `course.spawnkit.ai` | `reverse_proxy localhost:3460` | Course |
| `api.spawnkit.ai` | — | API (security headers) |
| `test01.spawnkit.ai` | `reverse_proxy 46.224.159.215:8765` | Test instance |

Caddy config: `/etc/caddy/Caddyfile`

All domains get automatic HTTPS via Let's Encrypt + security headers (HSTS, X-Frame-Options, etc.).

## Environment Variables

| Variable | Value | Source |
|----------|-------|--------|
| `PORT` | `8765` | systemd service |
| `WORKSPACE` | `/home/apocyz_runner/clawd` | systemd service (OpenClaw workspace) |
| `SK_API_TOKEN` | `sk-spawnkit-kira-2026` | systemd service |
| `SPAWNKIT_REPO` | `/home/apocyz_runner/spawnkit` | systemd service |
| `OC_GATEWAY_URL` | `http://localhost:18789` | ecosystem.config.js / auto-detected |
| `OC_GATEWAY_TOKEN` | (from openclaw.json) | Auto-read at startup |
| `DEPLOY_ACCESS_CODE` | (set in service) | For deploy bypass |

## Static Sites

Landing page and other static sites live in `/var/www/spawnkit.ai/`:

```
/var/www/spawnkit.ai/
├── landing/          ← spawnkit.ai (Caddy serves directly)
├── feedcast/         ← feedcast.spawnkit.ai
├── course/           ← course.spawnkit.ai
├── translator/       ← translator.spawnkit.ai
├── assistant/
├── dl/
├── download/
├── setup/
└── test/
```

These are **NOT** deployed from the repo automatically. They're managed separately.

## Repo Auto-Pull (Cron)

A system crontab pulls the repo every 15 minutes:

```
*/15 * * * * /home/apocyz_runner/clawd/sparring/watch-repo.sh
```

This ensures the repo stays up-to-date even without explicit deploys.

## Complete Request Flow

```
User → https://app.spawnkit.ai
  → Caddy (SSL termination, security headers)
    → reverse_proxy localhost:8765
      → ~/spawnkit-server/server.js (Node.js)
        → Route matching (routes/*.js)
          → API response OR static file from office-executive/
```

## Deployment Checklist

For ApoMac or anyone deploying:

1. **Make changes** in `~/spawnkit/` (the repo)
2. **Test locally** if possible: `cd ~/spawnkit && node server/server.js`
3. **Commit & push** to `main`
4. **GitHub Actions deploys automatically** OR run `./deploy.sh`
5. **Verify** at https://app.spawnkit.ai
6. If broken: rollback with `./deploy.sh` auto-rollback, or manually restore from `~/spawnkit-server.bak.*`

## Troubleshooting

```bash
# Server not responding?
pm2 list                                    # Is it running?
systemctl --user status spawnkit-server     # systemd status
curl http://localhost:8765/api/oc/health    # Direct health check

# Check logs
pm2 logs spawnkit --lines 50
journalctl --user -u spawnkit-server --lines 50

# Manual restart
pm2 restart spawnkit
# or
systemctl --user restart spawnkit-server

# Full redeploy
cd ~/spawnkit && ./deploy.sh

# Nuclear option (manual)
pkill -f "node.*server.js.*8765"
cd ~/spawnkit-server && node server.js &
```
