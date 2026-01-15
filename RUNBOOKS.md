# LSC Library - Operational Runbooks

Quick reference guides for common operational tasks.

---

## Table of Contents
- [Service Health Checks](#service-health-checks)
- [Monitoring & Alerting](#monitoring--alerting)
- [Emergency Procedures](#emergency-procedures)
- [Database Operations](#database-operations)
- [Performance Troubleshooting](#performance-troubleshooting)
- [Log Analysis](#log-analysis)
- [Common Errors & Solutions](#common-errors--solutions)

---

## Service Health Checks

### Quick Health Check (30 seconds)

```bash
# Check all services running
docker-compose ps
# All services should show "Up" or "Healthy"

# Check backend responding
curl http://localhost:8000/health
# Expected: {"status": "healthy"}

# Check frontend accessible
curl http://localhost:80
# Expected: 200 OK with HTML content

# Check database connectivity
docker-compose exec backend python -c "from app.core.database import engine; print('DB OK')"
# Expected: "DB OK"
```

### Detailed Health Check (5 minutes)

```bash
# 1. Check service logs for errors
docker-compose logs --tail=50 backend | grep -i error
docker-compose logs --tail=50 database | grep -i error
docker-compose logs --tail=50 redis | grep -i error

# 2. Check resource usage
docker stats --no-stream
# Should show: CPU <50%, Memory usage reasonable

# 3. Check database size
docker-compose exec database psql -U lsc -d lsc_library -c \
  "SELECT datname, pg_size_pretty(pg_database_size(datname)) FROM pg_database WHERE datname='lsc_library';"

# 4. Check error tracking (Sentry)
# Visit: https://sentry.io -> Your Project
# Recent errors: Should be minimal (0-10 per hour)

# 5. Check application logs
docker-compose logs --since=1h backend | grep -c ERROR
# Should be low (0-5 errors in last hour)
```

---

## Monitoring & Alerting

### Sentry Error Tracking

```bash
# Access Sentry dashboard
# URL: https://sentry.io -> Your Organization -> Project

# Key metrics to monitor:
# - Issue frequency (should be low)
# - Error types (categorize by feature/endpoint)
# - User impact (how many users affected)
# - Performance issues (slow transactions)

# Programmatic access (if API token configured):
# Get recent errors
curl -H "Authorization: Bearer YOUR_SENTRY_AUTH_TOKEN" \
  https://sentry.io/api/0/projects/YOUR_ORG/YOUR_PROJECT/issues/

# Set up Sentry alerts:
# 1. Critical errors: Alert immediately (PagerDuty/Slack)
# 2. Error spike: Alert if >100 errors/hour
# 3. Performance: Alert if avg response time >1s
```

### Structured Log Monitoring

```bash
# View real-time JSON logs
docker-compose logs -f backend | grep '"level": "ERROR"'

# Count errors by type in last hour
docker-compose logs --since=1h backend | grep '"level": "ERROR"' | wc -l

# Track request performance
docker-compose logs --since=10m backend | grep '"request.completed"' | \
  jq '.duration_ms | select(. > 1000)'  # Requests slower than 1 second

# Monitor specific endpoints
docker-compose logs --since=1h backend | grep '/api/v1/circulation' | wc -l

# Identify slow queries
docker-compose logs --since=1h backend | jq 'select(.duration_ms > 500)'

# Search for specific user activity
docker-compose logs --since=1h backend | grep 'user_id.*12345'
```

### Performance Metrics

```bash
# Monitor key performance indicators:

# 1. Response time (from logs)
# Target: <100ms median, <500ms p95
docker-compose logs --since=10m backend | jq '.duration_ms' | sort | tail -100

# 2. Error rate (from logs + Sentry)
# Target: <0.1% (less than 1 error per 1000 requests)
TOTAL_REQS=$(docker-compose logs --since=1h backend | grep '"request.completed"' | wc -l)
ERROR_REQS=$(docker-compose logs --since=1h backend | grep '"request.failed"' | wc -l)
echo "Error rate: $(( ERROR_REQS * 100 / TOTAL_REQS ))%"

# 3. Request volume
# Track requests per minute
docker-compose logs --since=1m backend | grep '"request.completed"' | wc -l

# 4. Database connection pool
# Monitor in logs: connection timeouts, pool exhaustion
docker-compose logs --since=1h backend | grep -i "pool\|connection"
```

### Alert Setup (Manual Checks)

```bash
# Create a monitoring script (cron job)
cat > /opt/lsc/monitor.sh << 'EOF'
#!/bin/bash
set -e

# Check services
SERVICES=$(docker-compose ps --services | wc -l)
if [ $SERVICES -ne 5 ]; then
  echo "WARNING: Not all services running" | mail -s "LSC Alert: Service down" ops@littleschitt.com
fi

# Check error rate
ERRORS=$(docker-compose logs --since=10m backend | grep '"level": "ERROR"' | wc -l)
if [ $ERRORS -gt 10 ]; then
  echo "WARNING: High error rate detected ($ERRORS errors in 10 min)" | mail -s "LSC Alert: High errors" ops@littleschitt.com
fi

# Check disk space
DISK=$(df / | awk 'NR==2 {print $5}' | sed 's/%//')
if [ $DISK -gt 80 ]; then
  echo "WARNING: Disk usage at ${DISK}%" | mail -s "LSC Alert: Disk full" ops@littleschitt.com
fi

# Check database size growth
SIZE=$(docker-compose exec database psql -U lsc -d lsc_library -t -c \
  "SELECT pg_size_pretty(pg_database_size('lsc_library'))")
echo "Database size: $SIZE"
EOF

chmod +x /opt/lsc/monitor.sh

# Schedule as cron job (check every 10 minutes)
*/10 * * * * /opt/lsc/monitor.sh
```

---

## Emergency Procedures

### Service Is Down / Unresponsive

```bash
# 1. Check status
docker-compose ps

# 2. If service shows "Exited", check logs
docker-compose logs service-name

# 3. Restart the service
docker-compose restart service-name

# 4. Verify it came back
docker-compose ps

# 5. Monitor for 5 minutes
while true; do curl http://localhost:8000/health && echo "OK" || echo "FAIL"; sleep 5; done

# 6. If still failing, check all services
docker-compose logs | tail -100
```

### Database Connection Error

```bash
# 1. Verify database is running
docker-compose ps database

# 2. Check database logs
docker-compose logs database

# 3. Verify credentials in .env
grep DATABASE_URL .env

# 4. Try connecting directly
docker-compose exec database psql -U lsc -d lsc_library -c "SELECT 1;"

# 5. If failing, check database file permissions
docker-compose exec database ls -la /var/lib/postgresql/data | head -10

# 6. Nuclear option: Restart database (may lose recent data)
docker-compose restart database
docker-compose exec backend alembic upgrade head
```

### High Memory Usage

```bash
# 1. Check memory by service
docker stats --no-stream | sort -k 4 -h -r

# 2. If backend using too much:
   # Clear Redis cache
   docker-compose exec redis redis-cli FLUSHDB

# 3. If database using too much:
   # Run VACUUM to reclaim space
   docker-compose exec database psql -U lsc -d lsc_library -c "VACUUM ANALYZE;"

# 4. Restart heavy service
docker-compose restart backend
# or
docker-compose restart database

# 5. Monitor for improvement
watch 'docker stats --no-stream | grep -E "NAME|backend|database"'
```

### Disk Space Full

```bash
# 1. Check disk usage
df -h /

# 2. Find large files
du -sh /* | sort -h

# 3. Check docker volumes size
docker volume ls --format "table {{.Name}}\t{{.Mountpoint}}"
du -sh /var/lib/docker/volumes/lsc*

# 4. Clean up old logs
docker-compose logs --follow > /dev/null  # Pipe logs to nothing to clear

# 5. Prune unused docker images/volumes
docker image prune  # Remove unused images
docker volume prune  # Remove unused volumes

# 6. If database is large:
   docker-compose exec database psql -U lsc -d lsc_library -c \
     "SELECT schemaname, tablename, pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename))
      FROM pg_tables WHERE schemaname='public'
      ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC LIMIT 10;"
```

### Application Crashing

```bash
# 1. Check restart count
docker-compose ps
# If RestartCount > 5, service is crashing

# 2. View recent logs
docker-compose logs --tail=100 service-name

# 3. Look for specific error patterns
docker-compose logs service-name | grep -i "traceback\|exception\|error"

# 4. Check recent code changes
git log --oneline -10

# 5. Rollback if needed
git checkout PREVIOUS_COMMIT
docker-compose build
docker-compose up -d
```

---

## Database Operations

### Daily Maintenance

```bash
# 1. Vacuum and analyze (maintenance)
docker-compose exec database psql -U lsc -d lsc_library << 'EOF'
VACUUM ANALYZE;
-- Takes 2-5 minutes for medium database
EOF

# 2. Check for long-running queries
docker-compose exec database psql -U lsc -d lsc_library -c \
  "SELECT pid, usename, state, query, query_start FROM pg_stat_activity WHERE state != 'idle' AND query_start < NOW() - INTERVAL '5 minutes';"
```

### Backup Database

```bash
# 1. Create backup directory
mkdir -p backups

# 2. Backup database
docker-compose exec database pg_dump -U lsc lsc_library > backups/lsc_$(date +%Y%m%d_%H%M%S).sql

# 3. Verify backup
ls -lh backups/
# Should show recent file

# 4. Compress backup (optional)
gzip backups/lsc_*.sql

# 5. Archive to external storage
# cp backups/lsc_*.sql.gz /external/storage/backup/
# or
# aws s3 cp backups/ s3://my-backup-bucket/lsc/ --recursive
```

### Restore from Backup

```bash
# 1. Stop backend (to prevent writes)
docker-compose stop backend

# 2. Restore database
docker-compose exec -T database psql -U lsc lsc_library < backups/lsc_20240115_120000.sql

# 3. Restart backend
docker-compose start backend

# 4. Verify restored data
docker-compose exec backend python -c \
  "from app.models.user import User; from app.core.database import AsyncSessionLocal; print('Restored successfully')"

# 5. Check restoration timestamp
docker-compose exec database psql -U lsc -d lsc_library -c \
  "SELECT COUNT(*) as user_count FROM users; SELECT MAX(created_at) as newest_user FROM users;"
```

### Monitor Query Performance

```bash
# 1. Enable query logging
docker-compose exec database psql -U lsc -d lsc_library -c \
  "ALTER SYSTEM SET log_min_duration_statement = 1000; SELECT pg_reload_conf();"
# Now logs queries slower than 1 second

# 2. Check slow queries
docker-compose logs database | grep -i "duration:"

# 3. Create indexes for slow queries
docker-compose exec database psql -U lsc -d lsc_library -c \
  "CREATE INDEX idx_new_query ON table_name(column_name);"

# 4. Verify index helps
# Run slow query before/after index creation and compare times
```

---

## Performance Troubleshooting

### High CPU Usage

```bash
# 1. Identify problematic service
docker stats --no-stream | sort -k 3 -h -r

# 2. Check what's causing it
docker top CONTAINER_NAME
# Shows processes inside container

# 3. For backend:
   - Check logs for errors (errors cause retries)
   - docker-compose logs backend | grep -c ERROR

   - Check for long-running requests
   - grep "GET\|POST" logs | tail -20

   - Restart backend
   - docker-compose restart backend

# 4. For database:
   - Check running queries
   - docker-compose exec database psql -U lsc -d lsc_library -c \
       "SELECT query, duration FROM pg_stat_statements ORDER BY duration DESC LIMIT 10;"

   - Kill long-running queries
   - docker-compose exec database psql -U lsc -d lsc_library -c \
       "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE query_start < NOW() - INTERVAL '30 minutes';"
```

### High Latency (Slow Responses)

```bash
# 1. Measure response times
for i in {1..5}; do
  time curl -s http://localhost:8000/health > /dev/null
done

# 2. Check database query times
docker-compose logs backend | grep "duration" | tail -10

# 3. Check network latency
docker-compose exec backend curl -w "@curl-format.txt" -o /dev/null -s http://database:5432
# Shows connection timing

# 4. Increase connection pool
# Edit docker-compose.yml backend environment:
# DATABASE_URL=postgresql+asyncpg://...?pool_size=20&max_overflow=30

# 5. Clear redis cache and warm it up
docker-compose exec redis redis-cli FLUSHDB

# 6. Check for network issues
docker network ls
docker network inspect lsc_network
```

### Memory Leaks

```bash
# 1. Monitor memory over time
docker stats backend --no-stream --interval=5 | awk '{print $0 ", " strftime("%Y-%m-%d %H:%M:%S", systime())}'

# 2. If memory grows continuously:
   # Restart service (temporary fix)
   docker-compose restart backend

   # Add memory limit
   docker-compose.yml:
     backend:
       mem_limit: 2gb

# 3. Check application for memory issues
   # Look for unbounded caches
   # grep -r "cache\|Cache" app/ | grep -v ".pyc"

# 4. If problem persists:
   # Reduce connection pool size
   # Reduce cache size
   # Add more services (horizontal scaling)
```

---

## Log Analysis

### View Recent Logs

```bash
# Last 50 lines
docker-compose logs --tail=50

# Last 50 lines, follow in real-time
docker-compose logs -f --tail=50

# Specific service
docker-compose logs backend --tail=100

# Logs since specific time
docker-compose logs --since 30m
docker-compose logs --since 2024-01-15T10:00:00
```

### Find Errors

```bash
# All errors in last hour
docker-compose logs --since=1h | grep -i error

# Errors by service
docker-compose logs backend | grep ERROR | wc -l
docker-compose logs database | grep ERROR | wc -l

# Specific error pattern
docker-compose logs | grep "500\|Exception\|Traceback"

# Extract timestamps
docker-compose logs | grep ERROR | awk '{print $1, $2}'
```

### Performance Logs

```bash
# Track request durations
docker-compose logs backend | grep "GET\|POST\|PUT\|DELETE" | tail -20

# Database query performance
docker-compose logs database | grep "duration:" | sort -t':' -k2 -rn | head -10

# Redis operations
docker-compose exec redis redis-cli INFO stats
```

---

## Common Errors & Solutions

### 401 Unauthorized Everywhere

**Cause:** TOKEN_SECRET changed or invalid token

**Solution:**
```bash
# Check SECRET_KEY
docker-compose config | grep SECRET_KEY

# Verify it's the same in .env
grep SECRET_KEY .env

# If changed:
# 1. All users must re-login (tokens invalid)
# 2. Clear browser localStorage
# 3. Try logging in again
```

### Database Connection Refused

**Cause:** Database not running or wrong credentials

**Solution:**
```bash
# Check database is running
docker-compose ps database
# Should show "Up" status

# Check credentials
docker-compose exec backend python -c \
  "import os; print('DATABASE_URL:', os.environ.get('DATABASE_URL', 'NOT SET'))"

# Test connection manually
docker-compose exec database psql -U lsc -c "SELECT 1;"
```

### "Too Many Connections"

**Cause:** Connection pool exhausted

**Solution:**
```bash
# Check open connections
docker-compose exec database psql -U lsc -c \
  "SELECT COUNT(*) FROM pg_stat_activity;"

# Kill idle connections
docker-compose exec database psql -U lsc -c \
  "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE state = 'idle' AND state_change < NOW() - INTERVAL '1 hour';"

# Increase pool size
# Edit docker-compose.yml and increase pool_size parameter
```

### "Out of Memory"

**Cause:** Service using all available RAM

**Solution:**
```bash
# Check which service
docker stats --no-stream

# For backend: restart and check for leaks
docker-compose restart backend

# For database: run VACUUM
docker-compose exec database psql -U lsc -d lsc_library -c "VACUUM ANALYZE;"

# For Redis: flush cache if acceptable
docker-compose exec redis redis-cli FLUSHDB

# Long-term: add more RAM or scale horizontally
```

### "Frontend Shows Blank Page"

**Cause:** Backend not responding or CORS error

**Solution:**
```bash
# Check backend is running
docker-compose ps backend
curl http://localhost:8000/health

# Check CORS configuration
docker-compose config | grep CORS_ORIGINS

# If CORS error in console:
# Update CORS_ORIGINS in .env to include your domain
# docker-compose restart backend

# Clear browser cache
# Ctrl+Shift+Delete -> Clear browsing data -> Cache

# Try in incognito window
```

### "Rate Limit Exceeded"

**Cause:** Too many requests from same IP

**Solution:**
```bash
# Check current limits
docker-compose config | grep -i limit

# Wait 5-15 minutes (limits auto-reset)

# For testing: temporarily disable
# Edit backend rate_limit.py and set limits to high value

# Check which endpoint is limited
docker-compose logs backend | grep "429\|rate"
```

---

**Last Updated:** January 15, 2026
**Status:** Active
**On-Call:** [Contact Page]
