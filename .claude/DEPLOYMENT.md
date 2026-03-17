# L30 Deployment Guide

## Quick Deploy Commands

### Production Deployment
```bash
cd /opt/l30
git pull origin main
docker compose build --no-cache --pull
docker compose up -d
```

### Development Mode
```bash
cd /opt/l30
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d
```

## Step-by-Step Deployment Process

### 1. Get Latest Code
```bash
cd /opt/l30
git fetch origin
git status  # Check if behind
git pull origin main
```

### 2. Rebuild Without Cache
```bash
docker compose build --no-cache --pull
docker compose up -d
```

### 3. Verify Deployment
```bash
# Check containers
docker compose ps

# Test health endpoint
curl -f http://localhost:8000/health

# Check logs if issues
docker compose logs -f --tail=50
```

## Docker Caching Prevention

**IMPORTANT**: Docker caches aggressively. Changes won't appear unless you:

1. **Use `--no-cache` flag**: `docker compose build --no-cache`
2. **Or use dev mode**: Files are mounted, no rebuild needed
3. **Clear browser cache**: Ctrl+Shift+R

## File Locations

- **Frontend code**: `/opt/l30/frontend/src/`
- **Backend code**: `/opt/l30/backend/app/`
- **Nginx config**: `/opt/l30/nginx/nginx.prod.conf`
- **Docker config**: `/opt/l30/docker-compose.yml`
- **Env variables**: `/opt/l30/.env`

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
docker inspect l30-frontend --format='{{.State.Health.Status}}'
```

### Database Backup
```bash
docker exec l30-database pg_dump -U l30 l30_library > backup.sql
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

- Ports bound to 127.0.0.1 only
- SSL through system nginx
- Environment variables in `.env`
- Never expose Docker ports to 0.0.0.0
