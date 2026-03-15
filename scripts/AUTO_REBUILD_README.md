# Auto-Rebuild System

This project uses a file-watching system for automatic Docker container rebuilds when code changes are detected.

## How It Works

The `auto-rebuild.sh` script monitors the following directories for changes:
- `frontend/src/` - Frontend source code
- `backend/app/` - Backend application code

When changes are detected, it automatically:
1. Rebuilds the affected container (frontend or backend)
2. Restarts the container with the new build
3. Logs all activities to `/var/log/lsc-auto-rebuild.log`

## Service Management

The auto-rebuild system runs as a systemd service: `lsc-auto-rebuild.service`

**Check status:**
```bash
systemctl status lsc-auto-rebuild
```

**View logs:**
```bash
tail -f /var/log/lsc-auto-rebuild.log
```

**Stop auto-rebuilds:**
```bash
systemctl stop lsc-auto-rebuild
```

**Start auto-rebuilds:**
```bash
systemctl start lsc-auto-rebuild
```

**Disable auto-rebuilds (won't start on boot):**
```bash
systemctl disable lsc-auto-rebuild
```

## Features

- **Debounce:** 10-second debounce prevents multiple rapid rebuilds
- **Smart filtering:** Ignores `.git`, `node_modules`, `__pycache__`, build artifacts, etc.
- **Separate rebuilds:** Frontend and backend are rebuilt independently
- **Resource limits:** Limited to 256MB RAM and 25% CPU
- **Auto-restart:** Service automatically restarts if it crashes
- **Colored logs:** Easy-to-read success/error/info messages

## Manual Rebuilds

To manually trigger a rebuild without waiting for file changes:
```bash
cd /opt/l30-library
docker-compose build frontend --no-cache && docker-compose up -d frontend
docker-compose build backend --no-cache && docker-compose up -d backend
```

## Why Not Watchtower?

Watchtower was removed because it only monitors Docker registry images (like Docker Hub), not local builds from source code. For local development with `docker-compose build`, a file-watching solution is more appropriate.
