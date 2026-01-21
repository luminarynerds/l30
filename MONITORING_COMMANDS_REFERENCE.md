# LSC Library - Monitoring Commands Reference

Quick lookup for all monitoring, logging, and backup commands.

---

## Backup & Restore Commands

### Create Backups
```bash
# All backups (database + Redis)
/opt/lsc/scripts/backup-restore.sh backup-all

# Database only
/opt/lsc/scripts/backup-restore.sh backup-db

# Redis only
/opt/lsc/scripts/backup-restore.sh backup-redis

# Full system backup
/opt/lsc/scripts/backup-restore.sh backup-full
```

### List Backups
```bash
# Show all available backups
/opt/lsc/scripts/backup-restore.sh list

# List with file sizes
ls -lh /opt/lsc/backups/

# Check backup directory size
du -sh /opt/lsc/backups/

# Count backups
ls /opt/lsc/backups/ | wc -l
```

### Verify Backups
```bash
# Weekly automated verification
/opt/lsc/scripts/verify-backups.sh

# Verify specific backup file
/opt/lsc/scripts/backup-restore.sh verify /opt/lsc/backups/lsc_library_20240121_020000.sql.gz

# Check backup integrity manually
gzip -t /opt/lsc/backups/*.sql.gz
tar -tzf /opt/lsc/backups/*.tar.gz > /dev/null
```

### Restore Backups
```bash
# Restore database from backup (WARNING: OVERWRITES DATA)
/opt/lsc/scripts/backup-restore.sh restore-db /opt/lsc/backups/lsc_library_TIMESTAMP.sql.gz

# Manual restore (if automated fails)
cd /opt/lsc
docker-compose -f docker-compose.prod.yml exec -T database psql -U lsc -d lsc_library < backup.sql
```

### Cleanup & Maintenance
```bash
# Remove backups older than 30 days
/opt/lsc/scripts/backup-restore.sh cleanup

# Manual cleanup
find /opt/lsc/backups -mtime +30 -delete

# Archive old backups to S3 (if configured)
/opt/lsc/scripts/sync-backups-offsite.sh
```

---

## Monitoring & Metrics Commands

### Export Metrics
```bash
# Export Prometheus metrics
/opt/lsc/scripts/metrics-exporter.sh

# Export and save to file
/opt/lsc/scripts/metrics-exporter.sh > /tmp/metrics.txt

# Count metrics exported
/opt/lsc/scripts/metrics-exporter.sh | wc -l

# Filter specific metric
/opt/lsc/scripts/metrics-exporter.sh | grep api_response_time
```

### Health Check
```bash
# Check API health status
curl http://localhost:8080/health

# Pretty-print JSON response
curl http://localhost:8080/health | jq .

# Check HTTP status code only
curl -s -o /dev/null -w "%{http_code}" http://localhost:8080/health

# Extended health check with verbose output
curl -v http://localhost:8080/health
```

### Service Status
```bash
# Check all services
docker-compose -f /opt/lsc/docker-compose.prod.yml ps

# Check specific service
docker-compose -f /opt/lsc/docker-compose.prod.yml ps backend

# Service logs
docker-compose -f /opt/lsc/docker-compose.prod.yml logs backend --tail 50

# Real-time service logs
docker-compose -f /opt/lsc/docker-compose.prod.yml logs -f backend

# Statistics for all containers
docker stats

# Statistics for specific container
docker stats lsc-backend-prod
```

---

## Database Monitoring Commands

### Database Connection Monitoring
```bash
# Monitor database connections
/opt/lsc/scripts/monitor-connection-pools.sh

# Check database connection info
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T database psql -U lsc -d lsc_library \
  -c "SELECT count(*) as total_connections FROM pg_stat_activity;"

# Show active vs idle connections
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T database psql -U lsc -d lsc_library \
  -c "SELECT state, count(*) FROM pg_stat_activity GROUP BY state;"

# List active queries
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T database psql -U lsc -d lsc_library \
  -c "SELECT pid, usename, application_name, state, query, query_start FROM pg_stat_activity WHERE state = 'active';"

# Show long-running queries
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T database psql -U lsc -d lsc_library \
  -c "SELECT pid, now() - query_start as duration, query FROM pg_stat_activity WHERE (now() - query_start) > interval '5 minutes';"

# Kill idle connection (if needed)
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T database psql -U lsc -d lsc_library \
  -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE state = 'idle';"

# Kill specific query
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T database psql -U lsc -d lsc_library \
  -c "SELECT pg_terminate_backend(PID) WHERE PID = 12345;"
```

### Database Size Monitoring
```bash
# Database size
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T database psql -U lsc -d lsc_library \
  -c "SELECT pg_size_pretty(pg_database_size('lsc_library'));"

# Table sizes
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T database psql -U lsc -d lsc_library \
  -c "SELECT schemaname, tablename, pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size FROM pg_tables ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;"

# Index sizes
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T database psql -U lsc -d lsc_library \
  -c "SELECT schemaname, tablename, indexname, pg_size_pretty(pg_relation_size(indexrelid)) as size FROM pg_indexes ORDER BY pg_relation_size(indexrelid) DESC;"

# Table count
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T database psql -U lsc -d lsc_library \
  -c "SELECT count(*) FROM information_schema.tables WHERE table_schema='public';"
```

### Database Performance
```bash
# Check slow query log
docker-compose -f /opt/lsc/docker-compose.prod.yml logs database | grep slow

# Enable query logging
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T database psql -U lsc -d lsc_library \
  -c "ALTER SYSTEM SET log_min_duration_statement = 1000;"

# Database statistics
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T database psql -U lsc -d lsc_library \
  -c "SELECT * FROM pg_stat_user_tables;"
```

---

## Redis Monitoring Commands

### Redis Connection Monitoring
```bash
# Monitor Redis connections
/opt/lsc/scripts/monitor-connection-pools.sh

# Check Redis info
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T redis redis-cli INFO

# Connected clients
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T redis redis-cli INFO clients

# Memory usage
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T redis redis-cli INFO memory

# Keys and eviction
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T redis redis-cli INFO stats

# Database size
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T redis redis-cli DBSIZE

# Check Redis health
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T redis redis-cli PING
```

### Redis Performance
```bash
# Operations per second
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T redis redis-cli INFO stats | grep instantaneous_ops_per_sec

# Slow log
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T redis redis-cli SLOWLOG GET 10

# Key distribution
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T redis redis-cli SCAN 0

# Evicted keys
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T redis redis-cli INFO stats | grep evicted
```

---

## Resource & System Monitoring

### System Resources
```bash
# Monitor CPU and memory
/opt/lsc/scripts/monitor-resources.sh

# System resource overview
top -b -n 1 | head -20

# Memory details
free -h

# Disk space
df -h /opt/lsc

# Disk I/O
iostat -x 1

# Network connections
netstat -an | grep ESTABLISHED

# Load average
uptime
```

### Disk Space
```bash
# Monitor disk space
/opt/lsc/scripts/monitor-disk-space.sh

# Check disk usage by directory
du -sh /opt/lsc/*

# Check log sizes
du -sh /opt/lsc/logs/*

# Check backup size
du -sh /opt/lsc/backups/

# Find large files
find /opt/lsc -type f -size +100M -exec ls -lh {} \;

# Check inode usage
df -i /opt/lsc
```

### Process Monitoring
```bash
# List running processes
ps aux | grep lsc

# Monitor specific service memory
ps aux | grep backend | grep -v grep | awk '{print $6}'

# Top CPU consumers
ps aux --sort=-%cpu | head -10

# Top memory consumers
ps aux --sort=-%mem | head -10

# Process tree
pstree | grep lsc
```

---

## Logging & Analysis Commands

### Log Analysis
```bash
# Analyze all logs (last 24 hours)
/opt/lsc/scripts/log-analysis.sh 24 all

# Analyze specific log type
/opt/lsc/scripts/log-analysis.sh 24 backend
/opt/lsc/scripts/log-analysis.sh 24 database
/opt/lsc/scripts/log-analysis.sh 24 nginx
/opt/lsc/scripts/log-analysis.sh 24 error

# Analyze last N hours
/opt/lsc/scripts/log-analysis.sh 1 all      # Last hour
/opt/lsc/scripts/log-analysis.sh 7 all      # Last week
```

### View Logs
```bash
# View recent logs
tail -50 /opt/lsc/logs/backend.log
tail -50 /opt/lsc/logs/error.log
tail -50 /opt/lsc/logs/nginx-access.log

# Real-time log monitoring
tail -f /opt/lsc/logs/backend.log
tail -f /opt/lsc/logs/error.log

# Search logs for errors
grep -i error /opt/lsc/logs/backend.log

# Count error occurrences
grep -i error /opt/lsc/logs/*.log | wc -l

# Show errors with context
grep -B2 -A2 -i error /opt/lsc/logs/backend.log

# Get last N lines of errors
grep -i error /opt/lsc/logs/*.log | tail -20

# Errors from specific time
grep "2024-01-21 10:" /opt/lsc/logs/error.log
```

### Log Rotation & Cleanup
```bash
# Manually rotate logs
logrotate -f /etc/logrotate.d/lsc

# View rotation config
cat /etc/logrotate.d/lsc

# Compress old logs
gzip /opt/lsc/logs/*.log.*

# Delete old log files
find /opt/lsc/logs -name "*.log.*" -mtime +30 -delete

# Archive logs
tar -czf /opt/lsc/logs-backup-$(date +%Y%m%d).tar.gz /opt/lsc/logs/
```

---

## Prometheus & Alerting Commands

### Prometheus Access
```bash
# Check Prometheus health
curl http://localhost:9090/api/v1/status/ready

# Query metrics
curl http://localhost:9090/api/v1/query?query=up

# Get targets status
curl http://localhost:9090/api/v1/targets

# View Prometheus config
curl http://localhost:9090/api/v1/status/config

# Check alert status
curl http://localhost:9090/api/v1/alerts
```

### Alertmanager Access
```bash
# Check Alertmanager health
curl http://localhost:9093/api/v1/alerts

# Get all alerts
curl http://localhost:9093/api/v1/alerts

# Silence alert
curl -X POST http://localhost:9093/api/v1/silences \
  -H "Content-Type: application/json" \
  -d '{
    "matchers": [{"name": "alertname", "value": "ServiceDown"}],
    "duration": "1h"
  }'
```

---

## Grafana Commands

### Grafana Access
```bash
# Check Grafana health
curl http://localhost:3000/api/health

# Get API token (for scripting)
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"user":"admin","password":"admin"}'

# List dashboards
curl http://localhost:3000/api/search

# Get specific dashboard
curl http://localhost:3000/api/dashboards/db/system-overview
```

---

## Setup & Configuration Commands

### Initial Setup
```bash
# Complete setup
bash /opt/lsc/scripts/setup-monitoring-production.sh

# Run individual setups
bash /opt/lsc/scripts/monitoring-setup.sh

# Check setup status
crontab -l | grep -E "(backup|monitor|verify)"
```

### Configuration Management
```bash
# View monitoring configuration
cat /opt/lsc/monitoring/.env.monitoring

# Edit monitoring configuration
vi /opt/lsc/monitoring/.env.monitoring

# View Prometheus config
cat /opt/lsc/monitoring/prometheus.yml

# View alert rules
cat /opt/lsc/monitoring/alerts.yaml

# Validate configuration
yamllint /opt/lsc/monitoring/*.yaml
```

---

## Cron Job Management

### View Cron Jobs
```bash
# List all cron jobs
crontab -l

# List specific user's cron
crontab -l -u root

# Show cron logs
grep CRON /var/log/syslog | tail -20

# View cron history
journalctl -xe | grep CRON
```

### Manage Cron Jobs
```bash
# Edit cron jobs
crontab -e

# Backup cron jobs
crontab -l > /tmp/crontab-backup.txt

# Restore cron jobs
crontab /tmp/crontab-backup.txt

# Remove all cron jobs
crontab -r
```

---

## Docker & Service Management

### Service Control
```bash
# Start all services
docker-compose -f /opt/lsc/docker-compose.prod.yml up -d

# Stop all services
docker-compose -f /opt/lsc/docker-compose.prod.yml down

# Restart specific service
docker-compose -f /opt/lsc/docker-compose.prod.yml restart backend

# View service status
docker-compose -f /opt/lsc/docker-compose.prod.yml ps

# Pull latest images
docker-compose -f /opt/lsc/docker-compose.prod.yml pull

# Rebuild services
docker-compose -f /opt/lsc/docker-compose.prod.yml build
```

### Container Management
```bash
# List containers
docker ps -a | grep lsc

# View container logs
docker logs lsc-backend-prod | tail -100

# Execute command in container
docker exec lsc-backend-prod ps aux

# Inspect container
docker inspect lsc-backend-prod | jq .

# Remove container
docker rm container_name

# Remove dangling images
docker image prune -a
```

---

## Emergency Commands

### Service Recovery
```bash
# Check all services health
/opt/lsc/scripts/health-check.sh

# Restart failed service
docker-compose -f /opt/lsc/docker-compose.prod.yml restart backend

# Restart all services
docker-compose -f /opt/lsc/docker-compose.prod.yml down
docker-compose -f /opt/lsc/docker-compose.prod.yml up -d

# Force stop hung container
docker kill container_name

# Check resource limits
docker stats --no-stream

# Clean up disk space
docker system prune -a --volumes
```

### Database Recovery
```bash
# Check database status
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T database pg_isready

# Restart database
docker-compose -f /opt/lsc/docker-compose.prod.yml restart database

# Restore from backup
/opt/lsc/scripts/backup-restore.sh restore-db /opt/lsc/backups/latest.sql.gz

# Check database logs
docker-compose -f /opt/lsc/docker-compose.prod.yml logs database | tail -50
```

### Disk Space Emergency
```bash
# Show disk usage
df -h /opt/lsc

# Find largest files
du -sh /opt/lsc/* | sort -rh | head -20

# Clean logs immediately
/opt/lsc/scripts/backup-restore.sh cleanup
find /opt/lsc/logs -name "*.log.*" -mtime +7 -delete
logrotate -f /etc/logrotate.d/lsc

# Remove old backups
find /opt/lsc/backups -mtime +30 -delete

# Clean Docker images
docker image prune -a --filter "until=72h"
```

---

## Testing & Validation

### Test Backup System
```bash
# Create backup
/opt/lsc/scripts/backup-restore.sh backup-all

# Verify backup
/opt/lsc/scripts/verify-backups.sh

# List recent backups
ls -lh /opt/lsc/backups/ | tail -5

# Check backup size
ls -lh /opt/lsc/backups/lsc_library_*.sql.gz | awk '{print $5, $9}'
```

### Test Health Checks
```bash
# API health
curl http://localhost/api/health

# Database connection
/opt/lsc/scripts/health-check.sh

# Metrics export
/opt/lsc/scripts/metrics-exporter.sh | head -20
```

### Test Alerts
```bash
# Check alert rules
curl http://localhost:9090/api/v1/rules

# View active alerts
curl http://localhost:9090/api/v1/alerts

# Test Slack webhook
curl -X POST https://hooks.slack.com/services/YOUR/WEBHOOK \
  -H "Content-Type: application/json" \
  -d '{"text":"Test alert from monitoring system"}'
```

---

## Performance Optimization

### Database Optimization
```bash
# Analyze tables
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T database psql -U lsc -d lsc_library \
  -c "ANALYZE;"

# Vacuum database
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T database psql -U lsc -d lsc_library \
  -c "VACUUM FULL;"

# Check index usage
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T database psql -U lsc -d lsc_library \
  -c "SELECT schemaname, tablename, indexname, idx_scan FROM pg_stat_user_indexes ORDER BY idx_scan ASC;"

# Rebuild indexes
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T database psql -U lsc -d lsc_library \
  -c "REINDEX TABLE table_name;"
```

### Cache Optimization
```bash
# Check Redis memory
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T redis redis-cli INFO memory

# Clear cache
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T redis redis-cli FLUSHALL

# Monitor eviction
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T redis redis-cli INFO stats | grep evicted
```

---

## Documentation Access

```bash
# Quick start guide
cat /opt/lsc/MONITORING_SETUP_QUICKSTART.md

# Complete monitoring guide
cat /opt/lsc/MONITORING_DASHBOARD.md

# Backup strategies
cat /opt/lsc/BACKUP_OFFSITE_SETUP.md

# Production summary
cat /opt/lsc/PRODUCTION_MONITORING_SUMMARY.md

# This reference
cat /opt/lsc/MONITORING_COMMANDS_REFERENCE.md
```

---

**Last Updated**: January 21, 2026
**Version**: 1.0
**Status**: Production Ready
