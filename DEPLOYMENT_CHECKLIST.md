<!--
Title: LSC Library System - Deployment Checklist
Purpose: Step-by-step deployment procedures with verification steps
Owner: Operations Team
Last-Reviewed: 2026-02-05
Status: current
Category: deployment
-->

# LSC Library System - Deployment Checklist

**Last Updated:** 2026-02-02
**Version:** 1.0.0
**Document Owner:** DevOps / Operations Team

---

## Overview

This checklist ensures a safe, repeatable deployment process with minimal downtime. Follow these steps in order. Each section has verification steps—do not proceed to the next section until all checks pass.

**Estimated Deployment Time:** 45-60 minutes
**Required Roles:** DevOps Engineer, Backend Engineer (on-call)
**Slack Channel:** #lsc-deployments

---

## Pre-Deployment (30 minutes before go-live)

### 1.1 Notification & Stakeholder Sync
- [ ] Post deployment notification in #lsc-deployments with timestamp
- [ ] Notify customer success team (if applicable)
- [ ] Ensure on-call engineer is available for 2 hours post-deployment
- [ ] Document current commit hash in deployment log

**Commit Hash:** _______________

### 1.2 Current State Baseline
Before making changes, establish current metrics as a rollback reference.

```bash
# Run these commands and record outputs
docker ps -a
docker-compose -f docker-compose.prod.yml ps

# Record database size
docker exec lsc-database psql -U ${DB_USER} -d ${DB_NAME} -c "SELECT pg_size_pretty(pg_database_size(current_database()));"

# Check current disk usage
df -h /var/lib/docker/volumes

# Record Redis memory usage
docker exec lsc-redis redis-cli INFO memory | grep used_memory_human

# Get current error rate (from logs)
# tail -f /var/log/docker/*.log | grep ERROR
```

**Database Size:** _______________
**Redis Memory:** _______________
**Disk Available:** _______________
**Current Error Rate:** _______________

---

## Environment Verification (Checklist)

### 2.1 Configuration Files
- [ ] `.env.prod` file exists and is readable
- [ ] All REQUIRED variables are set (no empty values for critical configs):
  - [ ] `DATABASE_URL` is set and uses strong credentials
  - [ ] `REDIS_PASSWORD` is set (minimum 32 characters)
  - [ ] `SECRET_KEY` is set (minimum 48 characters)
  - [ ] `JWT_SECRET` is set (minimum 48 characters)
  - [ ] `SENTRY_DSN` is configured for error tracking
  - [ ] `PII_ENCRYPTION_KEY` is set (if PII encryption enabled)
  - [ ] `CORS_ORIGINS` includes all required domains (HTTPS only)

**Verification Command:**
```bash
# Check for empty critical variables
grep -E "^(DATABASE_URL|REDIS_PASSWORD|SECRET_KEY|JWT_SECRET)=" .env.prod | grep -v "^[^=]*=$"
# Should output all variables with values, not empty
```

- [ ] `docker-compose.prod.yml` file is valid YAML
  ```bash
  docker-compose -f docker-compose.prod.yml config > /dev/null && echo "Valid"
  ```

- [ ] All image versions are pinned (no `latest` tags)
  ```bash
  grep -E "image:.*:latest" docker-compose.prod.yml
  # Should return empty (no latest tags found)
  ```

### 2.2 Secrets Management
- [ ] Secrets are NOT committed to version control
  ```bash
  git log --all -S "POSTGRES_PASSWORD\|JWT_SECRET" --source --full-history -- .env
  # Should return no results
  ```

- [ ] `.env` files are in `.gitignore`
  ```bash
  grep "\.env" .gitignore
  ```

- [ ] Production credentials differ from development credentials
- [ ] All secrets have been rotated in the last 90 days

**Last Credential Rotation Date:** _______________

---

## Database Backup & Verification

### 3.1 Pre-Deployment Backup
Backup BEFORE any deployment. This is your safety net.

```bash
# Stop backend to ensure consistent backup
docker-compose -f docker-compose.prod.yml stop backend

# Create backup with timestamp
BACKUP_FILE="/backups/backup_$(date +%Y%m%d_%H%M%S).sql"
docker exec lsc-database pg_dump -U ${DB_USER} -d ${DB_NAME} --format=custom > ${BACKUP_FILE}

# Verify backup integrity
pg_restore --list ${BACKUP_FILE} | head -20
# Should show schema objects

# Restart backend
docker-compose -f docker-compose.prod.yml start backend
```

- [ ] Backup completed successfully
- [ ] Backup file size is reasonable (> 1MB for production)
- [ ] Backup file has been copied to secondary storage / cloud backup

**Backup File:** _______________
**Backup Size:** _______________
**Backup Location:** _______________

### 3.2 Database Health Check
```bash
# Check database connectivity and basic stats
docker exec lsc-database psql -U ${DB_USER} -d ${DB_NAME} <<EOF
\l                          -- List databases
SELECT version();           -- Show PostgreSQL version
SELECT count(*) FROM pg_stat_activity;  -- Show active connections
SELECT schemaname, tablename, pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename))
FROM pg_tables ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC LIMIT 10;
EOF
```

- [ ] Database is accessible
- [ ] PostgreSQL version is compatible (16+)
- [ ] Number of active connections is normal (< 80 of max_connections)
- [ ] No table corruption detected
- [ ] Index integrity verified

---

## Service Health Check (Pre-Deployment)

### 4.1 Current Service Status
```bash
# Check all containers are running
docker-compose -f docker-compose.prod.yml ps

# Check container health
docker ps --format "table {{.Names}}\t{{.Status}}"
```

- [ ] All containers running: database, redis, backend, frontend, nginx
- [ ] All health checks passing (no "unhealthy" status)
- [ ] No containers in "exited" or "restarting" state

### 4.2 Backend Service Health
```bash
# Check backend API is responsive
curl -v http://localhost:8000/health

# Check specific endpoints
curl http://localhost:8000/api/v1/health
curl http://localhost:8000/api/v1/status

# Check logs for errors
docker logs --tail=50 lsc-backend | grep -i "error\|exception\|failed"
```

- [ ] HTTP 200 response from /health endpoint
- [ ] Response time < 1 second
- [ ] No recent errors in backend logs
- [ ] Database connectivity confirmed in backend logs

### 4.3 Frontend Service Health
```bash
# Check frontend is serving content
curl -I http://localhost/

# Check API gateway connectivity
curl -I http://localhost/api/v1/health
```

- [ ] HTTP 200/301 response from root URL
- [ ] Frontend static assets are being served
- [ ] API gateway is proxying requests correctly

### 4.4 Redis Connectivity
```bash
# Check Redis is running and responsive
docker exec lsc-redis redis-cli ping
# Should return: PONG

docker exec lsc-redis redis-cli INFO replication
```

- [ ] Redis responds to PING (returns PONG)
- [ ] Replication status is correct
- [ ] Memory usage is normal (< 80% of allocated)

### 4.5 System Resources
```bash
# Check CPU and memory available
docker stats --no-stream

# Check disk space
df -h /
# Should have > 10GB free

# Check load average
uptime
# Should be < 4.0 on 4-core system
```

- [ ] CPU available (< 70% used)
- [ ] Memory available (< 80% used)
- [ ] Disk space available (> 10GB free)
- [ ] Load average is acceptable

**Current Resource Usage:**
- CPU: ___________%
- Memory: ___________%
- Disk Free: _______________
- Load Average: _______________

---

## Deployment Steps

### 5.1 Stop Web Traffic (Graceful Shutdown)

```bash
# Scale down to 0 or use maintenance mode
# Option 1: Stop backend (allows existing connections to drain)
docker-compose -f docker-compose.prod.yml stop -t 30 backend

# Option 2: Place nginx in maintenance mode (if implemented)
# Update nginx config to serve 503 Maintenance page
# docker-compose -f docker-compose.prod.yml exec nginx nginx -s reload

# Verify backend is stopped
docker ps | grep lsc-backend
# Should show no running backend container
```

- [ ] Backend service stopped (health checks should now fail)
- [ ] Existing connections drained (30 second wait completed)
- [ ] Maintenance page (optional) is displaying if configured

**Time Backend Stopped:** _______________

### 5.2 Pull & Validate New Image

```bash
# Pull latest images with specific version tags (never use 'latest')
docker-compose -f docker-compose.prod.yml pull

# Verify images are downloaded
docker images | grep lsc-
# Should show backend, frontend, nginx images

# Validate new image layers
docker inspect lsc-backend:VERSION_TAG | jq '.[] | {RepoTags, Created, Size}'
```

- [ ] New images successfully pulled
- [ ] Image versions match deployment manifest
- [ ] Image sizes are reasonable (no bloated builds)

### 5.3 Database Migrations

If this deployment includes schema changes, run migrations:

```bash
# Option 1: Using Alembic (if applicable)
docker-compose -f docker-compose.prod.yml run --rm backend alembic upgrade head

# Option 2: Run migration script
docker-compose -f docker-compose.prod.yml run --rm backend python -m app.scripts.migrate

# Verify migrations completed
docker logs lsc-backend | grep -i "migration\|alembic"
# Should show "upgrade to revision XXXX"
```

- [ ] No `--no-headers` or skip flags used
- [ ] Migrations completed without errors
- [ ] Schema validation passed
- [ ] Rollback SQL generated and stored in case of emergency

**Migration Revision:** _______________

### 5.4 Start Updated Services

```bash
# Start backend with new image
docker-compose -f docker-compose.prod.yml up -d backend

# Wait for backend to be healthy
echo "Waiting for backend to become healthy..."
timeout 120 bash -c 'until docker exec lsc-backend curl -f http://localhost:8000/health > /dev/null 2>&1; do sleep 5; done' && echo "Backend is healthy"

# Start other services if needed
docker-compose -f docker-compose.prod.yml up -d frontend nginx
```

- [ ] Backend container started successfully
- [ ] Backend reached healthy state within 2 minutes
- [ ] Health check endpoint returns 200

**Time Backend Started:** _______________
**Time to Healthy:** _______________

### 5.5 Gradual Traffic Ramp-Up

For load balancers (if applicable), gradually shift traffic:

```bash
# If using weighted routing, increase percentage over 5-10 minutes
# Example: 0% -> 25% -> 50% -> 75% -> 100%

# Monitor error rates during ramp-up
watch -n 5 "curl http://localhost/api/v1/health"

# Check backend logs for any errors
docker logs -f --tail=50 lsc-backend
```

- [ ] New version receiving 0% traffic initially
- [ ] Gradually increased to 25% (monitor for 2 minutes)
- [ ] Gradually increased to 50% (monitor for 2 minutes)
- [ ] Gradually increased to 75% (monitor for 2 minutes)
- [ ] All traffic shifted to 100% (monitor for 5 minutes)
- [ ] No error rate spike observed

---

## Post-Deployment Verification (Immediate - 10 mins)

### 6.1 Health Checks
Run immediately after services are up.

```bash
# Basic endpoint tests
curl -v http://localhost:8000/health
curl -v http://localhost:8000/api/v1/status

# Application-level health checks
curl -X GET http://localhost/api/v1/users -H "Authorization: Bearer ${TEST_TOKEN}"
curl -X GET http://localhost/api/v1/books?limit=1

# Database connectivity test (from backend container)
docker exec lsc-backend python -c "from app.database import get_db; print('Database OK')"

# Redis connectivity test
docker exec lsc-redis redis-cli --ldb ping
```

- [ ] All health endpoints return 200 OK
- [ ] API response times are normal (< 500ms for non-complex queries)
- [ ] Database queries are executing
- [ ] Redis connectivity working
- [ ] Frontend is accessible via nginx

### 6.2 Functional Tests

```bash
# Run a quick API test
TEST_RESPONSE=$(curl -s -X GET http://localhost/api/v1/health | jq .status)
echo "API Status: ${TEST_RESPONSE}"

# Check critical tables have data
docker exec lsc-database psql -U ${DB_USER} -d ${DB_NAME} <<EOF
SELECT count(*) as user_count FROM users;
SELECT count(*) as book_count FROM books;
SELECT count(*) as circulation_count FROM circulation_items;
EOF
```

- [ ] API returns expected response structure
- [ ] Critical tables are accessible and have data
- [ ] No unexpected NULL values in key columns

### 6.3 Log Verification

```bash
# Check for deployment-related errors in last 5 minutes
docker logs --since 5m lsc-backend | grep -E "ERROR|CRITICAL|Exception" | head -20

# Check startup logs for any warnings
docker logs --tail=100 lsc-backend | tail -50
```

- [ ] No ERROR level logs in backend
- [ ] No CRITICAL level logs
- [ ] No unhandled exceptions
- [ ] Expected INFO logs present (startup complete, connections established)

### 6.4 Performance Baseline

```bash
# Get initial metrics
docker stats --no-stream lsc-backend lsc-redis lsc-database

# Check query performance
docker exec lsc-database psql -U ${DB_USER} -d ${DB_NAME} -c "SELECT query, calls, mean_exec_time FROM pg_stat_statements ORDER BY mean_exec_time DESC LIMIT 5;"
```

- [ ] Backend CPU usage is normal (< 30% idle)
- [ ] Memory usage is stable
- [ ] Query execution times are as expected
- [ ] No long-running queries

**Baseline Metrics:**
- Backend CPU: ___________%
- Backend Memory: ___________%
- Query Latency (p95): _______________
- Error Rate: ___________%

### 6.5 Browser Testing

Perform manual verification:

- [ ] Frontend loads without console errors (F12 Developer Tools)
- [ ] Homepage renders correctly
- [ ] Login page functions
- [ ] Can search for books
- [ ] Can view user dashboard
- [ ] Mobile responsive layout works
- [ ] Images and CSS load correctly

---

## Monitoring Setup Verification

### 7.1 Alert Systems

```bash
# Verify Sentry is capturing errors (if configured)
curl -X POST http://localhost:8000/api/v1/test-sentry \
  -H "Authorization: Bearer ${ADMIN_TOKEN}"

# Check logs are being collected
docker logs lsc-backend | grep "SENTRY"
```

- [ ] Sentry DSN is configured
- [ ] Test error appears in Sentry dashboard within 2 minutes
- [ ] Error count metric is increasing in monitoring dashboard

### 7.2 Log Aggregation

Verify logs are flowing to your log aggregation system (CloudWatch, ELK, etc.):

```bash
# Query logs from aggregation system
# Example for CloudWatch:
aws logs tail /aws/lsc/backend --follow

# Example for ELK:
curl -X GET "localhost:9200/lsc-logs/_search?q=deployment" | jq '.hits.total'
```

- [ ] Logs appearing in aggregation system
- [ ] Timestamps are correct
- [ ] All relevant fields are present

### 7.3 Metrics Collection

Verify Prometheus/metrics are collecting:

```bash
# Check metrics endpoint (if exposed)
curl http://localhost:8000/metrics | grep -E "http_requests_total|db_connections" | head -10

# Verify metrics in monitoring platform (Grafana, DataDog, etc.)
```

- [ ] Metrics endpoint is responsive
- [ ] Metrics are increasing (not stuck at old values)
- [ ] Dashboard shows new deployment in timeline

### 7.4 Alert Verification

- [ ] CPU alert is armed (not firing)
- [ ] Memory alert is armed (not firing)
- [ ] Error rate alert is armed (not firing)
- [ ] Database connection alert is armed (not firing)
- [ ] Health check alert is armed (not firing)

---

## Rollback Procedures

### 8.1 Immediate Rollback (If needed within first 5 minutes)

Use if deployment causes immediate service degradation or errors:

```bash
# STOP: Stop the problematic service
docker-compose -f docker-compose.prod.yml stop backend

# REVERT: Restart with previous image
docker-compose -f docker-compose.prod.yml up -d backend

# VERIFY: Check if service recovers
sleep 30
curl http://localhost:8000/health

# MONITOR: Watch logs for errors
docker logs -f lsc-backend
```

**Rollback Trigger:** _______________
**Rollback Time:** _______________
**Reason:** _______________

### 8.2 Database Rollback (If migrations failed)

```bash
# STOP backend to prevent ongoing transactions
docker-compose -f docker-compose.prod.yml stop backend

# RESTORE from backup
BACKUP_FILE="/backups/backup_YYYYMMDD_HHMMSS.sql"
docker exec lsc-database psql -U ${DB_USER} -d ${DB_NAME} < ${BACKUP_FILE}

# VERIFY restoration
docker exec lsc-database psql -U ${DB_USER} -d ${DB_NAME} -c "SELECT version();"

# START backend with PREVIOUS code version
docker-compose -f docker-compose.prod.yml up -d backend
```

- [ ] Backup file identified and accessible
- [ ] Backend stopped before restore
- [ ] Database restored from backup
- [ ] Data integrity verified

### 8.3 Full Rollback (Code + Database)

```bash
# Step 1: Record current state for investigation
docker logs lsc-backend > /tmp/failed_deployment_logs.txt
docker inspect lsc-backend > /tmp/failed_deployment_state.json

# Step 2: Stop all services
docker-compose -f docker-compose.prod.yml stop

# Step 3: Restore database from backup
BACKUP_FILE="/backups/backup_YYYYMMDD_HHMMSS.sql"
docker-compose -f docker-compose.prod.yml start database
sleep 10
docker exec lsc-database psql -U ${DB_USER} -d ${DB_NAME} < ${BACKUP_FILE}

# Step 4: Checkout previous version
git checkout PREVIOUS_COMMIT_HASH

# Step 5: Rebuild and restart with previous image
docker-compose -f docker-compose.prod.yml build backend
docker-compose -f docker-compose.prod.yml up -d

# Step 6: Verify rollback
sleep 30
curl http://localhost:8000/health
```

- [ ] Current state documented for post-incident review
- [ ] All services stopped cleanly
- [ ] Database restored from backup
- [ ] Code reverted to last working version
- [ ] Services restarted with previous image
- [ ] Health checks passing

**Rollback Completed Time:** _______________

---

## Success Criteria

All of these must be true for deployment to be considered successful:

- [ ] No ERROR or CRITICAL logs in backend service
- [ ] Health check endpoint returns HTTP 200
- [ ] API response times are < 500ms for standard queries (p95)
- [ ] Error rate is < 1% (or same as pre-deployment baseline)
- [ ] Database is responsive and queries complete
- [ ] Redis is functioning (memory < 80%)
- [ ] CPU usage is stable (not continuously high)
- [ ] Memory usage is stable (no memory leaks)
- [ ] No security alerts triggered
- [ ] Sentry is capturing expected error levels (not more than baseline)
- [ ] All critical APIs are accessible and return correct responses
- [ ] Frontend loads and displays correctly
- [ ] No 500 errors in past 5 minutes
- [ ] Disk space is not rapidly decreasing
- [ ] Database connections are normal (< 70% of max)

### Success Verification Checklist
```bash
# Run this script to verify success criteria
#!/bin/bash
set -e

echo "Verifying deployment success criteria..."

# 1. Check error logs
ERROR_COUNT=$(docker logs --since 2m lsc-backend 2>&1 | grep -i ERROR | wc -l)
echo "ERROR logs in last 2 mins: ${ERROR_COUNT}"
[ ${ERROR_COUNT} -lt 5 ] || exit 1

# 2. Health check
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8000/health)
echo "Health check status: ${HTTP_CODE}"
[ ${HTTP_CODE} -eq 200 ] || exit 1

# 3. Response time
RESPONSE_TIME=$(curl -w "%{time_total}" -o /dev/null -s http://localhost/api/v1/health)
echo "API response time: ${RESPONSE_TIME}s"

# 4. Database connectivity
docker exec lsc-backend python -c "from app.database import get_db; print('Database OK')" || exit 1

# 5. Redis connectivity
docker exec lsc-redis redis-cli ping | grep -q PONG || exit 1

echo "SUCCESS: All criteria passed!"
```

---

## Post-Deployment Handoff

Once deployment is verified as successful:

### 9.1 Documentation
- [ ] Update CHANGELOG.md with deployment details
- [ ] Document any configuration changes made
- [ ] Record deployment duration and any incidents
- [ ] Create post-incident summary (if any issues occurred)

### 9.2 Notification
- [ ] Post success message in #lsc-deployments Slack channel
- [ ] Include deployment timestamp and duration
- [ ] Include commit hash deployed
- [ ] Include any rollback incidents (if occurred)
- [ ] Notify customer success of successful deployment (if applicable)

### 9.3 Monitoring Handoff
- [ ] Alert on-call engineer that deployment is complete
- [ ] Request they monitor metrics for next 1 hour
- [ ] Provide contact info for escalation during this period

### 9.4 Team Sync
- [ ] Schedule post-deployment debrief (if any issues occurred)
- [ ] Discuss lessons learned
- [ ] Update runbooks for any discovered issues

---

## Emergency Contact Information

**Deployment Lead:** _______________
**On-Call Backend:** _______________
**On-Call DevOps:** _______________
**On-Call Database:** _______________

**Slack Channel:** #lsc-deployments
**War Room:** [Video call link if needed]
**Status Page:** https://status.littleschitt.com (update if needed)

---

## Appendix: Quick Reference Commands

### System Status
```bash
docker-compose -f docker-compose.prod.yml ps
docker stats --no-stream
df -h /
```

### Database Checks
```bash
docker exec lsc-database psql -U ${DB_USER} -d ${DB_NAME} -c "SELECT now();"
docker exec lsc-database psql -U ${DB_USER} -d ${DB_NAME} -c "SELECT version();"
```

### Service Logs
```bash
docker logs -f --tail=50 lsc-backend
docker logs -f --tail=50 lsc-database
docker logs -f --tail=50 lsc-redis
```

### Restart Services
```bash
docker-compose -f docker-compose.prod.yml restart backend
docker-compose -f docker-compose.prod.yml restart frontend
docker-compose -f docker-compose.prod.yml restart nginx
```

### Maintenance Mode (Stop API traffic)
```bash
docker-compose -f docker-compose.prod.yml stop backend
# Do work...
docker-compose -f docker-compose.prod.yml start backend
```

---

**Document Version:** 1.0.0
**Last Updated:** 2026-02-02
**Next Review:** 2026-03-02
**Owner:** DevOps Team
