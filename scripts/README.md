# LSC Library Deployment Scripts

This directory contains production-ready scripts for deploying, monitoring, and maintaining the Little Schitt Creek Library system.

## Scripts Overview

### 1. validate-deployment.sh
**Purpose**: Pre-deployment validation and configuration checks

**Usage**:
```bash
./scripts/validate-deployment.sh
```

**What it checks**:
- System requirements (Docker, Docker Compose, Python, curl)
- Required project structure and directories
- Production configuration files
- Environment variables and placeholder values
- Backend and frontend dependencies
- SSL/TLS certificate setup
- Firewall rules and port configuration
- Documentation completeness

**Output**: Detailed report with OK/WARNING/ERROR status for each check

**When to run**: Before every production deployment

---

### 2. deploy.sh
**Purpose**: Automated production deployment with safety checks

**Usage**:
```bash
# Deploy with .env.production
./scripts/deploy.sh

# Deploy with custom environment file
./scripts/deploy.sh .env.staging
```

**What it does**:
1. Validates environment file for placeholder values
2. Stops current running services
3. Builds Docker images with no cache
4. Starts services in detached mode
5. Runs database migrations
6. Performs health checks on all services
7. Generates deployment status report

**Prerequisites**:
- `.env.production` file configured with production values
- All placeholder values replaced with actual secrets
- System passes `validate-deployment.sh` checks

**Safety features**:
- Validates environment before deployment
- Graceful shutdown of current services
- Health check verification
- Automatic rollback on migration failure

**Output**: Detailed deployment log with success/failure status

**When to run**: During production deployment or updates

---

### 3. health-check.sh
**Purpose**: Comprehensive health monitoring and diagnostics

**Usage**:
```bash
# Check local deployment
./scripts/health-check.sh

# Check remote deployment
./scripts/health-check.sh https://littleschitt.com
```

**What it checks**:
- Docker service status and health
- Database connectivity
- Redis connectivity
- API endpoints (health, frontend, docs, OpenAPI)
- SSL/TLS certificate validity and expiration
- Security headers presence
- Resource usage (CPU, memory, disk)
- Error log analysis
- Service response times

**Output**: Numbered health checks with PASS/FAIL/WARN status and summary

**When to run**:
- After deployment
- Regularly (hourly/daily) for monitoring
- When investigating issues
- Before and after updates

**Exit codes**:
- `0`: All checks passed
- `1`: One or more checks failed

---

### 4. backup-restore.sh
**Purpose**: Database and system backup management

**Usage**:
```bash
# Create database backup
./scripts/backup-restore.sh backup-db

# Create Redis backup
./scripts/backup-restore.sh backup-redis

# Create all backups (database + Redis)
./scripts/backup-restore.sh backup-all

# Create full system backup
./scripts/backup-restore.sh backup-full

# Restore database from backup
./scripts/backup-restore.sh restore-db /opt/lsc/backups/lsc_library_20240115_020000.sql.gz

# List all backups
./scripts/backup-restore.sh list

# Clean up old backups (older than 30 days)
./scripts/backup-restore.sh cleanup

# Verify backup integrity
./scripts/backup-restore.sh verify /opt/lsc/backups/lsc_library_20240115_020000.sql.gz

# Show help
./scripts/backup-restore.sh help
```

**Backup types**:
- **Database backup**: PostgreSQL dump (compressed with gzip)
- **Redis backup**: Redis RDB snapshot
- **Full system backup**: Tar archive of config files and Dockerfiles

**Backup location**: `/opt/lsc/backups/`

**Retention**: 30 days (configurable)

**Restore procedure**:
1. Confirms with user before proceeding
2. Stops all services
3. Starts database container only
4. Restores from backup file
5. Restarts all services

**When to use**:
- `backup-db`: Before production changes (manual)
- `backup-all`: Part of automated daily backup schedule
- `restore-db`: After data corruption or failed migration
- `cleanup`: As part of maintenance routine

---

## Recommended Deployment Workflow

### Initial Setup
```bash
# 1. Validate deployment configuration
./scripts/validate-deployment.sh

# 2. If validation passes, proceed to deployment
./scripts/deploy.sh

# 3. Verify deployment health
./scripts/health-check.sh

# 4. Create initial backup
./scripts/backup-restore.sh backup-all
```

### Daily Operations
```bash
# Morning: Check system health
./scripts/health-check.sh

# Create daily backup
./scripts/backup-restore.sh backup-all

# Monthly: Clean up old backups
./scripts/backup-restore.sh cleanup
```

### Before Updates
```bash
# 1. Create backup
./scripts/backup-restore.sh backup-all

# 2. Pull latest code
git pull origin main

# 3. Validate new configuration
./scripts/validate-deployment.sh

# 4. Deploy update
./scripts/deploy.sh

# 5. Verify health
./scripts/health-check.sh
```

### Emergency Recovery
```bash
# 1. Check current health
./scripts/health-check.sh

# 2. List available backups
./scripts/backup-restore.sh list

# 3. Restore from backup
./scripts/backup-restore.sh restore-db /path/to/backup/file.sql.gz

# 4. Verify recovery
./scripts/health-check.sh
```

---

## Automation with Cron

### Daily backups
Add to crontab (`crontab -e`):
```bash
# Daily backup at 2 AM UTC
0 2 * * * /opt/lsc/scripts/backup-restore.sh backup-all >> /opt/lsc/logs/backup.log 2>&1

# Health check every hour
0 * * * * /opt/lsc/scripts/health-check.sh >> /opt/lsc/logs/health-check.log 2>&1

# Monthly cleanup at 3 AM on first day of month
0 3 1 * * /opt/lsc/scripts/backup-restore.sh cleanup >> /opt/lsc/logs/cleanup.log 2>&1
```

### Monitoring with Prometheus/Grafana
Use `health-check.sh` output in custom monitoring script:
```bash
#!/bin/bash
if ./scripts/health-check.sh > /dev/null 2>&1; then
  # Send success metric
  curl -X POST http://prometheus:9091/metrics/job/lsc -d "up 1"
else
  # Send failure metric
  curl -X POST http://prometheus:9091/metrics/job/lsc -d "up 0"
fi
```

---

## Troubleshooting Script Issues

### validate-deployment.sh shows errors
1. Check file permissions: `ls -la /opt/lsc/`
2. Verify environment file: `cat /opt/lsc/.env.production | grep -v "^#" | head -10`
3. Check Docker installation: `docker --version && docker-compose --version`
4. Review specific error message and fix issue in configuration

### deploy.sh fails during migration
1. Check database connectivity: `docker-compose logs database`
2. Verify migration files: `ls /opt/lsc/backend/alembic/versions/`
3. Check backup and attempt restore: `./scripts/backup-restore.sh restore-db <backup_file>`
4. Review database logs: `docker-compose logs -f database`

### health-check.sh reports unhealthy services
1. Check service logs: `docker-compose logs backend`
2. Verify resource limits: `docker stats`
3. Test individual service: `curl -v http://localhost/api/health`
4. Review health check script output for specific failures

### backup-restore.sh fails to backup
1. Verify disk space: `df -h /opt/lsc/backups/`
2. Check permissions: `ls -ld /opt/lsc/backups/`
3. Verify database running: `docker-compose ps database`
4. Test manually: `docker-compose exec database pg_dump -U lsc lsc_library`

---

## Environment Variables Reference

Scripts use these environment variables (from `.env.production`):
- `DATABASE_URL`: PostgreSQL connection string
- `REDIS_URL`: Redis connection string
- `SECRET_KEY`: Application secret key
- `JWT_SECRET`: JWT signing secret
- `CORS_ORIGINS`: Allowed CORS origins

---

## Log Files

Scripts output to:
- `deploy.sh`: stdout (can be redirected)
- `health-check.sh`: stdout (can be redirected)
- `backup-restore.sh`: stdout (can be redirected)
- `validate-deployment.sh`: stdout (can be redirected)

**Recommended log location**: `/opt/lsc/logs/`

**Set up log rotation** (`/etc/logrotate.d/lsc`):
```
/opt/lsc/logs/*.log {
    daily
    rotate 30
    compress
    delaycompress
    missingok
    notifempty
    create 0644 lsc-deploy lsc-deploy
}
```

---

## Security Considerations

- **Never commit** `.env.production` or backups to git
- **Restrict permissions** on backup files: `chmod 600 /opt/lsc/backups/*.sql.gz`
- **Rotate secrets** regularly (quarterly minimum)
- **Monitor backup integrity** monthly
- **Test restore procedure** quarterly
- **Secure backups** offsite (cloud storage with encryption)
- **Audit script changes** in version control
- **Use deployment user** (non-root) for script execution

---

## Support & Escalation

For script issues:
1. Check specific script logs and error messages
2. Verify system prerequisites (Docker, Docker Compose)
3. Review deployment guide: `/opt/lsc/DEPLOYMENT_GUIDE.md`
4. Contact infrastructure team if issue persists

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2024-01-21 | Initial release |

---

Last Updated: 2024-01-21
