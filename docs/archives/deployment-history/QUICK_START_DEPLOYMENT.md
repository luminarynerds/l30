# LSC Library - Quick Start Deployment Guide

**For experienced deployment teams. For detailed information, see DEPLOYMENT_GUIDE.md**

---

## Pre-Deployment (Do This First)

```bash
cd /opt/lsc

# 1. Validate everything is ready
./scripts/validate-deployment.sh

# Check for all "OK" status. If errors, fix issues and re-run.
# All checks must pass before proceeding.
```

---

## Environment Setup

```bash
# 2. Create .env.production from template
cp .env.production .env.prod

# 3. Edit and set all values
nano .env.prod

# REQUIRED VALUES (must change):
# - DATABASE_URL: Full connection string
# - SECRET_KEY: 32+ random chars (python -c "import secrets; print(secrets.token_urlsafe(32))")
# - JWT_SECRET: 32+ random chars (different from SECRET_KEY)
# - REDIS_URL: Full connection string with password
# - REDIS_PASSWORD: 32+ random chars
# - CORS_ORIGINS: Your production domain (HTTPS only)

# 4. Verify no CHANGE_ME placeholders
grep "CHANGE_ME" .env.prod  # Should return nothing

# 5. Secure the file
chmod 600 .env.prod
```

---

## Deployment

```bash
# 6. Create backup before deployment (safety first)
./scripts/backup-restore.sh backup-all

# 7. Deploy (automated)
./scripts/deploy.sh

# Watch the output. If it completes successfully, services should be up and healthy.
```

---

## Verification

```bash
# 8. Check all services are running
docker-compose -f docker-compose.prod.yml ps

# Expected: All services should show "Up" status

# 9. Run comprehensive health check
./scripts/health-check.sh

# Expected: All checks should PASS

# 10. Test endpoints manually
curl https://littleschitt.com/                    # Frontend
curl https://littleschitt.com/api/health          # Backend health
curl -I https://littleschitt.com                  # Check SSL headers
```

---

## Troubleshooting Quick Guide

| Issue | Command | Solution |
|-------|---------|----------|
| Service won't start | `docker-compose logs backend` | Check environment variables, disk space |
| Database connection fails | `docker-compose exec database pg_isready -U lsc -d lsc_library` | Verify DATABASE_URL format, check db is running |
| SSL certificate error | `openssl x509 -enddate -noout -in /etc/letsencrypt/live/littleschitt.com/cert.pem` | Verify certificate exists and is valid |
| High memory usage | `docker stats` | Check for memory leaks, may need to increase allocation |
| All services failed | `docker-compose logs` | Check all environment variables set correctly |

---

## Post-Deployment Checklist

- [ ] All services running (`docker-compose ps` shows all "Up")
- [ ] Health check passes (`./scripts/health-check.sh` shows all PASS)
- [ ] Frontend accessible (https://littleschitt.com)
- [ ] API responding (https://littleschitt.com/api/health)
- [ ] SSL certificate valid (https access works)
- [ ] Can login and use application
- [ ] Database working (can query)
- [ ] Redis working (cache operations succeed)
- [ ] Backups created (`./scripts/backup-restore.sh list`)
- [ ] Team notified of successful deployment

---

## Monitoring

### Regular Checks
```bash
# Every hour
./scripts/health-check.sh

# Every day
./scripts/health-check.sh https://littleschitt.com

# Check logs
docker-compose logs --tail 100 backend
docker-compose logs --tail 100 database
```

### Daily Backup
```bash
# Should run automatically via cron
./scripts/backup-restore.sh list  # Verify backup created today
```

---

## Emergency: Service Goes Down

```bash
# 1. Check status
docker-compose ps

# 2. Check logs
docker-compose logs backend

# 3. Restart single service
docker-compose restart backend

# 4. If that doesn't work, restart all
docker-compose down
docker-compose up -d

# 5. If services still won't start, restore from backup
./scripts/backup-restore.sh list
./scripts/backup-restore.sh restore-db /opt/lsc/backups/lsc_library_TIMESTAMP.sql.gz
```

---

## Emergency: Need to Rollback

```bash
# 1. Restore database
./scripts/backup-restore.sh restore-db /opt/lsc/backups/lsc_library_TIMESTAMP.sql.gz

# 2. Checkout previous version
git checkout v1.0.0  # or previous tag

# 3. Rebuild and restart
docker-compose build
docker-compose up -d

# 4. Verify
./scripts/health-check.sh
```

---

## Key Files Reference

| File | Purpose |
|------|---------|
| `docker-compose.prod.yml` | Production container orchestration |
| `.env.production` | Production configuration (DO NOT COMMIT) |
| `/opt/lsc/backups/` | Database backups location |
| `nginx/nginx.prod.conf` | Nginx configuration |
| `backend/Dockerfile.prod` | Backend production image |
| `frontend/Dockerfile.prod` | Frontend production image |
| `DEPLOYMENT_GUIDE.md` | Detailed deployment documentation |
| `PRODUCTION_CHECKLIST.md` | Full pre/post deployment checklist |
| `scripts/deploy.sh` | Automated deployment script |
| `scripts/health-check.sh` | Health monitoring script |
| `scripts/backup-restore.sh` | Backup management script |
| `scripts/validate-deployment.sh` | Pre-deployment validation |

---

## Common Commands

```bash
# View all container logs
docker-compose logs

# View specific service logs (last 50 lines, follow)
docker-compose logs -f --tail 50 backend

# Check resource usage
docker stats

# Execute command in container
docker-compose exec backend bash
docker-compose exec database psql -U lsc -d lsc_library

# Stop services
docker-compose down

# Restart services
docker-compose up -d

# Rebuild images
docker-compose build

# Health check
docker-compose exec backend curl http://localhost:8000/api/health
```

---

## Cron Jobs (Recommended)

```bash
# Edit crontab
crontab -e

# Add these lines:

# Daily backup at 2 AM UTC
0 2 * * * /opt/lsc/scripts/backup-restore.sh backup-all >> /opt/lsc/logs/backup.log 2>&1

# Health check every hour
0 * * * * /opt/lsc/scripts/health-check.sh >> /opt/lsc/logs/health.log 2>&1

# Monthly cleanup on 1st of month
0 3 1 * * /opt/lsc/scripts/backup-restore.sh cleanup >> /opt/lsc/logs/cleanup.log 2>&1
```

---

## SSL Certificate Renewal (Let's Encrypt)

```bash
# Should auto-renew via certbot, but can manually renew
sudo certbot renew

# Check certificate expiration
openssl x509 -enddate -noout -in /etc/letsencrypt/live/littleschitt.com/cert.pem

# Reload nginx after renewal
docker-compose exec nginx nginx -s reload
```

---

## Database Backup

```bash
# Manual backup
./scripts/backup-restore.sh backup-db

# List all backups
./scripts/backup-restore.sh list

# Verify backup integrity
./scripts/backup-restore.sh verify /opt/lsc/backups/lsc_library_TIMESTAMP.sql.gz

# Restore from backup (BE CAREFUL - overwrites current data)
./scripts/backup-restore.sh restore-db /opt/lsc/backups/lsc_library_TIMESTAMP.sql.gz
```

---

## Performance Monitoring

```bash
# Check CPU/Memory usage
docker stats

# Check disk space
df -h /opt/lsc

# Check database size
docker-compose exec database psql -U lsc -d lsc_library -c "SELECT pg_size_pretty(pg_database_size('lsc_library'))"

# Check Redis memory
docker-compose exec redis redis-cli -a PASSWORD INFO memory
```

---

## Need Help?

1. Check `/opt/lsc/DEPLOYMENT_GUIDE.md` for detailed instructions
2. Run `./scripts/health-check.sh` to diagnose issues
3. Check container logs: `docker-compose logs [service]`
4. Review `/opt/lsc/PRODUCTION_CHECKLIST.md` for comprehensive steps
5. Contact on-call engineer or infrastructure team

---

## Success Indicators

After deployment, you should see:
- All containers running and healthy
- Frontend accessible at https://littleschitt.com
- API health endpoint returning 200 OK
- Health check script showing all PASS
- SSL certificate valid (green lock in browser)
- No error messages in logs
- Backup created successfully
- Response times normal (<200ms for API)

---

**Deployment Status**: Ready for Production
**Last Updated**: 2024-01-21
