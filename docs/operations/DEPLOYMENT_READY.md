# Production Deployment Guide - Ready Implementations

**Last Updated**: 2026-01-28

**Deployment Status**: 5 implementations ready for production deployment

## Executive Summary

This guide covers deployment procedures for five production-ready implementations:
1. Hold expiration background job (scheduler)
2. Overdue fine generation (batch processing)
3. Database index optimization (24 new performance indexes)
4. API standardization schemas (response standardization)
5. Unified circulation service (code consolidation)

All implementations have been code-reviewed, have migration files ready, and are integrated into the main application. This guide provides safe, step-by-step deployment procedures with rollback capability.

---

## Pre-Deployment Verification

### 1. Code Completeness Verification

Before deploying, verify all implementations are complete and integrated:

```bash
# Verify hold expiration implementation
python3 /opt/lsc/backend/verify_hold_expiration.py

# Verify scheduler service exists and is integrated
grep -n "init_scheduler\|shutdown_scheduler" /opt/lsc/backend/app/main.py

# Verify fine policy service exists
ls -la /opt/lsc/backend/app/services/fine_policy_service.py

# Verify schemas are complete
ls -la /opt/lsc/backend/app/schemas/fine.py

# Verify database migration exists
ls -la /opt/lsc/backend/alembic/versions/a1b2c3d4e5f6_*.py
```

Expected results:
- `verify_hold_expiration.py` should report 0 failures
- `grep` should find `init_scheduler` and `shutdown_scheduler` calls in main.py
- All schema and service files should exist with reasonable sizes (>500 bytes)
- Migration file should contain 24 index definitions

### 2. Environment Configuration

Verify all required environment variables are set in production:

```bash
# Check scheduler configuration
grep -E "SCHEDULER_ENABLED|HOLD_EXPIRY_DAYS|SCHEDULER_TIMEZONE|OVERDUE_FINE_PER_DAY" /opt/lsc/.env.prod

# Verify values are sensible
# SCHEDULER_ENABLED should be: true
# HOLD_EXPIRY_DAYS should be: 7
# SCHEDULER_TIMEZONE should be: UTC (or your timezone)
# OVERDUE_FINE_PER_DAY should be: decimal amount (e.g., 0.25)
```

### 3. Database Backup

Create baseline backup before migration:

```bash
# Create backup with timestamp
BACKUP_NAME="pre-deployment-$(date +%Y%m%d_%H%M%S).sql"
pg_dump -h $DB_HOST -U $DB_USER $DB_NAME > "/opt/lsc/backups/$BACKUP_NAME"

# Verify backup integrity
pg_restore -d test_db "/opt/lsc/backups/$BACKUP_NAME" --dry-run

# Log backup location
echo "Pre-deployment backup created: /opt/lsc/backups/$BACKUP_NAME"
```

### 4. Dependency Verification

Ensure required Python dependencies are installed:

```bash
# Check for apscheduler (required for background jobs)
pip3 list | grep -i apscheduler

# Install if missing
pip3 install apscheduler>=3.10.0

# Verify all dependencies
cd /opt/lsc/backend && pip3 install -r requirements.txt
```

---

## Database Migrations

### Migration Sequence and Order

Database migrations MUST be applied in this exact sequence:

```
1. Previous migrations (if any pending)
2. a1b2c3d4e5f6_add_performance_indexes_circulation_fines.py (THIS DEPLOYMENT)
   - Creates 24 indexes for performance optimization
   - Uses CONCURRENTLY to avoid table locks
   - Estimated time: 5-15 minutes (depends on data volume)
```

### Applying Migrations

```bash
# Navigate to backend directory
cd /opt/lsc/backend

# Show current database revision
alembic current

# Show pending migrations
alembic upgrade --sql head

# IMPORTANT: Review the SQL output above before proceeding

# Apply migrations (with progress tracking)
echo "Starting database migrations at $(date)"
alembic upgrade head

# Verify migration applied successfully
alembic current

# Check migration results
psql $DATABASE_URL -c "SELECT schemaname, tablename FROM pg_tables WHERE schemaname='public';"
```

### Migration Rollback (if needed)

```bash
# List migration history
alembic history

# Downgrade to previous revision (BACKUP FIRST!)
alembic downgrade eb1e0d79e8fe

# Verify rollback
alembic current
```

### Expected Index Creation Output

The migration will create:
- **Tier 1 (6 indexes)**: Critical for daily batch jobs
  - `ix_checkouts_due_status` - Overdue detection
  - `ix_checkouts_user_status_created` - Patron checkout history
  - `ix_fines_user_status` - Fine lookups
  - `ix_fines_checkout_type` - Duplicate prevention
  - `ix_holds_item_status_position` - Hold queue operations
  - `ix_holds_status_expires` - Hold expiration

- **Tier 2 (7 indexes)**: Staff operations and reports
- **Tier 3 (4 indexes)**: Supporting queries
- **Tier 4 (7 indexes)**: Specialized and partial indexes

---

## Environment Variable Requirements

### Required Variables (must be set)

```bash
# Scheduler Configuration
SCHEDULER_ENABLED=true              # Enable/disable background jobs
HOLD_EXPIRY_DAYS=7                  # Days before hold expires
SCHEDULER_TIMEZONE=UTC              # Timezone for scheduled jobs

# Fine Calculation
OVERDUE_FINE_PER_DAY=0.25          # Fine amount per day (USD)
OVERDUE_NOTICE_INTERVAL_DAYS=3     # Notification frequency

# Email Configuration (for notifications)
MAIL_FROM_NAME="Library System"     # Sender name
MAIL_FROM_ADDRESS="noreply@library.local"
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USERNAME=<your-smtp-user>
SMTP_PASSWORD=<your-smtp-password>

# Database
DATABASE_URL=postgresql://user:password@host:5432/dbname

# Logging
LOG_LEVEL=INFO
```

### Optional Variables (with defaults)

```bash
OVERDUE_FINE_CALCULATION_HOUR=2     # Time to run fine calculation (default: 2 AM UTC)
OVERDUE_NOTIFICATION_HOUR=6         # Time to send notifications (default: 6 AM UTC)
HOLD_EXPIRATION_CHECK_MINUTE=0      # When to check holds (default: every hour, on the hour)
```

---

## Service Restart Sequence

### Correct Restart Order

**IMPORTANT**: Services must be restarted in this sequence to avoid connection issues:

1. **Stop dependent services first**
   ```bash
   # Stop any running workers or background processors
   systemctl stop lsc-worker
   systemctl stop lsc-scheduler
   ```

2. **Stop main application**
   ```bash
   systemctl stop lsc-backend
   ```

3. **Apply database migrations**
   ```bash
   cd /opt/lsc/backend && alembic upgrade head
   ```

4. **Verify code changes**
   ```bash
   # Verify imports work
   cd /opt/lsc/backend && python3 -c "from app.services.scheduler_service import init_scheduler; print('OK')"
   ```

5. **Start main application**
   ```bash
   systemctl start lsc-backend

   # Wait for startup
   sleep 5

   # Check status
   systemctl status lsc-backend
   ```

6. **Start background services**
   ```bash
   systemctl start lsc-scheduler
   systemctl start lsc-worker
   ```

### Using Docker Compose

If using Docker Compose:

```bash
# Stop services (graceful shutdown)
docker-compose stop -t 30 backend scheduler

# Apply migrations
docker-compose run --rm backend alembic upgrade head

# Start services
docker-compose up -d backend scheduler

# Verify startup
docker-compose logs -f backend
```

---

## Post-Deployment Verification

### 1. Application Health Checks

Verify the application started successfully:

```bash
# Check API is responding
curl -s http://localhost:8000/health | jq .

# Check scheduler is initialized (look for startup logs)
tail -50 /opt/lsc/logs/backend.log | grep -i "scheduler\|scheduler started"

# Verify no errors in logs
grep -i "error\|exception\|failed" /opt/lsc/logs/backend.log | head -10
```

Expected output:
```json
{
  "status": "healthy",
  "timestamp": "2026-01-28T12:00:00Z"
}
```

### 2. Scheduler Verification

Verify background jobs are registered and scheduled:

```bash
# Check scheduler initialization in logs
grep "Background job scheduler started" /opt/lsc/logs/backend.log

# Expected log output should show:
# - daily_fine_calculation (2:00 AM)
# - hourly_hold_expiration (every hour)
# - daily_overdue_notifications (6:00 AM)
# - daily_data_retention (3:00 AM)
```

### 3. Database Verification

Verify indexes were created:

```bash
# Check indexes exist
psql $DATABASE_URL -c "\di" | grep -E "ix_checkouts_due_status|ix_holds_status_expires|ix_fines_user_status"

# Expected output: multiple index entries for the new indexes

# Check index usage (after some activity)
psql $DATABASE_URL -c "
  SELECT schemaname, tablename, indexname
  FROM pg_indexes
  WHERE indexname LIKE 'ix_%'
  ORDER BY tablename, indexname;
"
```

### 4. Fine Calculation Test

Test fine generation logic (if test database available):

```bash
# Create test data if needed
cd /opt/lsc/backend

# Run unit tests for fine generation
python3 -m pytest tests/unit/test_fine_calculation.py -v

# Expected: All tests pass
```

### 5. Hold Expiration Test

Test hold expiration logic:

```bash
# Run hold expiration tests
cd /opt/lsc/backend
python3 -m pytest tests/test_hold_expiration_scheduler.py -v

# Expected: All tests pass
```

---

## Monitoring and Alerting

### Key Metrics to Monitor

After deployment, monitor these metrics:

1. **Scheduler Health**
   ```bash
   # Check if jobs are running (should see logs at scheduled times)
   tail -f /opt/lsc/logs/backend.log | grep -E "fine_calculation|hold_expiration"

   # Monitor job execution time
   grep "fine calculation completed" /opt/lsc/logs/backend.log | tail -5
   ```

2. **Database Query Performance**
   ```bash
   # Monitor index usage
   psql $DATABASE_URL -c "
     SELECT idx, idx_scan, idx_tup_read, idx_tup_fetch
     FROM pg_stat_user_indexes
     WHERE idx LIKE 'ix_%'
     ORDER BY idx_scan DESC;
   "
   ```

3. **Error Tracking**
   ```bash
   # Monitor for scheduler errors
   grep -i "scheduler\|background job" /opt/lsc/logs/backend.log | grep -i error

   # Monitor for database errors
   grep -i "database\|connection" /opt/lsc/logs/backend.log | grep -i error
   ```

### Alert Configuration

Configure alerts for:

1. **Scheduler failures**
   - Alert if job doesn't complete within expected timeframe
   - Alert if job produces errors

2. **Database performance**
   - Alert if query time exceeds threshold
   - Alert if index not being used

3. **Email delivery**
   - Alert if notification emails fail to send
   - Alert if SMTP connection fails

### Logging Configuration

Ensure detailed logging is enabled:

```bash
# Check logging level
grep "LOG_LEVEL" /opt/lsc/.env.prod

# Set to INFO for normal operation
echo "LOG_LEVEL=INFO" >> /opt/lsc/.env.prod

# Set to DEBUG for troubleshooting (temporary only)
echo "LOG_LEVEL=DEBUG" >> /opt/lsc/.env.prod
```

---

## Rollback Procedures

### When to Rollback

Rollback if you observe:
- Database migration fails
- Scheduler fails to start
- Background jobs produce errors
- Query performance degrades significantly
- Fine calculations produce incorrect amounts

### Rollback Steps

**BACKUP FIRST** - Do not proceed without verifying backup exists

```bash
# Step 1: Stop services
systemctl stop lsc-backend lsc-scheduler

# Step 2: Downgrade database
cd /opt/lsc/backend
alembic downgrade eb1e0d79e8fe

# Verify downgrade
alembic current

# Step 3: Restore previous code (if code was changed)
git revert <commit-hash>
# OR
git checkout main  # Revert to main branch

# Step 4: Restart services
systemctl start lsc-backend lsc-scheduler

# Step 5: Verify rollback
curl -s http://localhost:8000/health | jq .
grep "scheduler started" /opt/lsc/logs/backend.log
```

### Rollback Verification Checklist

After rolling back, verify:

- [ ] Services are running without errors
- [ ] Scheduler logs show initialization
- [ ] Database is accessible and queries work
- [ ] API endpoints respond with correct status codes
- [ ] No error logs in backend.log
- [ ] Previous indexes still exist (if not dropped in downgrade)

### Data Integrity After Rollback

Verify no data was corrupted:

```bash
# Check fine records are intact
psql $DATABASE_URL -c "SELECT COUNT(*) as fine_count FROM fines;"

# Check hold records are intact
psql $DATABASE_URL -c "SELECT COUNT(*) as hold_count FROM holds;"

# Check checkout records are intact
psql $DATABASE_URL -c "SELECT COUNT(*) as checkout_count FROM checkouts;"
```

---

## Deployment Timeline

### Pre-deployment (1-2 hours before)
- [ ] Verify all code changes
- [ ] Create database backup
- [ ] Review environment variables
- [ ] Test smoke test script locally
- [ ] Notify team of deployment window

### Deployment (30-45 minutes)
- [ ] Stop services (5 min)
- [ ] Apply database migrations (5-15 min)
- [ ] Verify migration success (5 min)
- [ ] Start services (5 min)
- [ ] Run post-deployment checks (5 min)

### Post-deployment (ongoing)
- [ ] Monitor logs for 24 hours
- [ ] Verify scheduled jobs run on schedule
- [ ] Check database performance
- [ ] Verify no data integrity issues
- [ ] Get team sign-off

---

## Troubleshooting

### Issue: Scheduler Not Starting

**Symptom**: Logs show "Scheduler is disabled via configuration"

**Solution**:
```bash
# Check environment variable
echo $SCHEDULER_ENABLED

# Update if needed
export SCHEDULER_ENABLED=true
systemctl restart lsc-backend
```

### Issue: Fine Calculation Errors

**Symptom**: Fine calculation job fails with errors

**Solution**:
```bash
# Check logs for specific error
tail -100 /opt/lsc/logs/backend.log | grep "fine_calculation"

# Verify fine_policy_service is properly imported
cd /opt/lsc/backend && python3 -c "from app.services.fine_policy_service import apply_fine_policy; print('OK')"

# Restart backend service
systemctl restart lsc-backend
```

### Issue: Database Migration Fails

**Symptom**: Migration hangs or produces errors

**Solution**:
```bash
# Check active connections
psql $DATABASE_URL -c "SELECT * FROM pg_stat_activity WHERE state != 'idle';"

# Kill blocking connections if needed
psql $DATABASE_URL -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE query LIKE '%hold%' AND pid != pg_backend_pid();"

# Retry migration
alembic upgrade head
```

### Issue: High Query Latency After Deployment

**Symptom**: Queries slower than before, indexes not helping

**Solution**:
```bash
# Analyze tables to update statistics
psql $DATABASE_URL -c "ANALYZE;"

# Check if indexes are actually being used
psql $DATABASE_URL -c "
  SELECT idx, idx_scan
  FROM pg_stat_user_indexes
  WHERE schemaname='public'
  ORDER BY idx_scan DESC;
"

# If indexes not used, re-run ANALYZE
psql $DATABASE_URL -c "ANALYZE VERBOSE;"
```

---

## Support and Escalation

### Contact Points

- **Backend Team**: On-call backend engineer
- **DevOps Team**: Database and infrastructure support
- **Security Team**: If data integrity concerns

### Deployment Record

```
Deployment ID: PROD-2026-01-28-001
Date: 2026-01-28
Changes: Hold expiration, fine generation, 24 new indexes, schema standardization
Status: [TO BE FILLED]
Deployed By: [TO BE FILLED]
Approved By: [TO BE FILLED]
```

---

## Appendix A: File Locations

Key files for deployment:

```
Configuration:
  /opt/lsc/.env.prod                    - Production environment
  /opt/lsc/backend/alembic.ini          - Migration configuration

Code:
  /opt/lsc/backend/app/main.py          - Entry point (scheduler integration)
  /opt/lsc/backend/app/services/scheduler_service.py
  /opt/lsc/backend/app/services/fine_policy_service.py
  /opt/lsc/backend/app/schemas/fine.py
  /opt/lsc/backend/app/services/unified_circulation_service.py

Migrations:
  /opt/lsc/backend/alembic/versions/a1b2c3d4e5f6_*.py

Scripts:
  /opt/lsc/scripts/smoke_test.sh        - Deployment verification
  /opt/lsc/scripts/deploy_updates.sh    - Automated deployment
```

---

## Appendix B: Version Information

```
Deployment Package Version: 1.0.0
Python Version: 3.12+
FastAPI Version: 0.100+
SQLAlchemy Version: 2.0+
APScheduler Version: 3.10+
PostgreSQL Version: 13+
```

---

**Document Version**: 1.0
**Last Review**: 2026-01-28
**Next Review**: After first production deployment
