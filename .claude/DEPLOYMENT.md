# 🚀 LSC Deployment Guide for Claude Agents

## Quick Deploy Commands

### Option 1: Production Deployment (When user says "deploy my changes")
```bash
cd /opt/lsc
git pull origin main
./rebuild-no-cache.sh
```

### Option 2: Development Mode (For testing/debugging)
```bash
cd /opt/lsc
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d
```

## Step-by-Step Deployment Process

### 1. Get Latest Code
```bash
cd /opt/lsc
git fetch origin
git status  # Check if behind
git pull origin main
```

### 2. Rebuild Without Cache
```bash
# Quick method (recommended)
./rebuild-no-cache.sh

# Manual method
docker compose build --no-cache --pull
docker compose up -d
```

### 3. Verify Deployment
```bash
# Check containers
docker compose ps

# Test site
curl -I https://littleschitt.com

# Check logs if issues
docker compose logs -f --tail=50
```

## ⚠️ Docker Caching Prevention

**IMPORTANT**: Docker caches aggressively. User changes won't appear unless you:

1. **Use `--no-cache` flag**: `docker compose build --no-cache`
2. **Or use dev mode**: Files are mounted, no rebuild needed
3. **Clear browser cache**: Tell user to press Ctrl+Shift+R

## File Locations

- **Frontend code**: `/opt/lsc/frontend/src/`
- **Backend code**: `/opt/lsc/backend/app/`
- **Nginx config**: `/opt/lsc/nginx/nginx.prod.conf`
- **Docker config**: `/opt/lsc/docker-compose.yml`
- **Env variables**: `/opt/lsc/.env.prod`

## Common Tasks

### View Logs
```bash
docker compose logs frontend --tail=50
docker compose logs backend --tail=50
docker compose logs nginx --tail=50
```

### Restart Services
```bash
docker compose restart frontend
docker compose restart backend
docker compose restart nginx
```

### Check Container Health
```bash
docker compose ps
docker inspect lsc-frontend --format='{{.State.Health.Status}}'
```

### Database Backup
```bash
docker exec lsc-database pg_dump -U lsc lsc_library > backup.sql
```

## Development vs Production

### Production Mode
- Optimized builds
- Caching enabled in nginx
- Requires rebuild for changes
- Uses `docker-compose.yml` + `docker-compose.prod.yml`

### Development Mode
- Hot reload enabled
- No caching
- Changes reflect immediately
- Uses `docker-compose.dev.yml`
- Frontend runs on Vite dev server
- Backend runs with --reload flag

## Troubleshooting

### Changes Not Showing?
1. Check Docker used cache: `docker compose build --no-cache`
2. Browser cache: User needs Ctrl+Shift+R
3. Nginx cache: `docker compose restart nginx`
4. Wrong branch?: `git branch` and `git pull`

### Container Won't Start?
```bash
docker compose logs <service-name>
docker compose down
docker compose up -d
```

### Port Conflicts?
```bash
lsof -i :8080  # Check what's using the port
docker compose down  # Stop all containers
docker compose up -d  # Restart
```

## Security Reminders

- ✅ Ports bound to 127.0.0.1 only
- ✅ SSL through system nginx
- ✅ Environment variables in .env.prod
- ⚠️ Never expose Docker ports to 0.0.0.0
- ⚠️ Always check: `docker port lsc-nginx`

---
*For general server info, see: /root/CLAUDE_AGENT_README.md*