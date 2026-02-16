# Board Management Enhancement - Deployment Checklist

**Date:** 2026-02-16
**Version:** 1.0
**Phases:** Phase 1 & 2 (Audit Logging + Enum Fixes)

---

## Pre-Deployment Verification

### Code Review
- [ ] All code changes reviewed and approved by lead developer
- [ ] No security issues identified
- [ ] No breaking API changes
- [ ] Follows project conventions and patterns

### Testing Verification
- [ ] Unit tests passing: `pytest backend/tests/unit/ -v`
- [ ] Integration tests passing: `pytest backend/tests/integration/test_board_audit_logging.py -v`
- [ ] All syntax checks passing
- [ ] No new linting errors introduced

### Database Changes
- [ ] BoardAuditLog model compiles without errors
- [ ] Enum values added: DOCUMENT_VIEWED, MINUTES_VIEWED
- [ ] Table structure verified in test database
- [ ] created_at column properly defined on board_audit_logs

### Documentation
- [ ] API documentation updated: `docs/API_BOARD_MANAGEMENT_ENHANCED.md`
- [ ] Manual test checklist completed: `BOARD_ENDPOINTS_MANUAL_TEST_CHECKLIST.md`
- [ ] Deployment guide reviewed: `DEPLOYMENT_CHECKLIST_BOARD_ENHANCED.md`
- [ ] Code comments clear and comprehensive

---

## Pre-Production Deployment Steps

### 1. Database Backup (CRITICAL)
```bash
# Create backup before any changes
pg_dump lsc_library > backup_board_$(date +%Y%m%d_%H%M%S).sql

# Verify backup completed
ls -lh backup_board_*.sql
```

- [ ] Backup file created successfully
- [ ] Backup size is reasonable (>1MB for board data)
- [ ] Backup can be restored: `psql lsc_library < backup_file.sql`

### 2. Deploy Code Changes
```bash
# Merge feature branch to main
git checkout main
git merge feature/board-management-enhancement
git push origin main

# Verify commits pushed
git log --oneline -5
```

- [ ] Feature branch merged to main
- [ ] All commits visible in GitHub
- [ ] CI/CD pipeline triggered and passing

### 3. Apply Database Changes (if needed)
```bash
# Check current alembic version
alembic current

# Apply any pending migrations
alembic upgrade head

# Verify migration applied
alembic current
```

- [ ] Alembic version updated
- [ ] board_audit_logs table exists
- [ ] DOCUMENT_VIEWED enum value exists
- [ ] MINUTES_VIEWED enum value exists

### 4. Verify Enum Values in Database
```sql
-- Check enum type definition
SELECT * FROM pg_enum
WHERE enumtypid = 'boardauditaction'::regtype;

-- Or query the enum values
SELECT DISTINCT action FROM board_audit_logs;
```

- [ ] DOCUMENT_VIEWED appears in enum values
- [ ] MINUTES_VIEWED appears in enum values
- [ ] All 9 action types present in audit logs

### 5. Verify Table Structure
```sql
-- Check board_audit_logs table
\d board_audit_logs

-- Verify created_at column
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'board_audit_logs'
AND column_name = 'created_at';
```

- [ ] Table created_at column is DateTime with timezone
- [ ] created_at has server_default = now()
- [ ] Index on created_at exists

---

## Post-Deployment Verification

### Smoke Tests (Within 30 minutes of deployment)

#### 1. Document View Test
```bash
# Test viewing a document
curl -X GET http://localhost:8000/api/v1/board/documents/1

# Check audit log created
psql lsc_library -c "SELECT COUNT(*) FROM board_audit_logs
WHERE action='DOCUMENT_VIEWED' AND created_at > now() - interval '5 minutes';"
```

- [ ] Endpoint returns 200
- [ ] Audit log created within last 5 minutes
- [ ] Log has proper structure

#### 2. Document Publish Test
```bash
# Test publishing a document (requires auth)
curl -X POST http://localhost:8000/api/v1/board/documents/2/publish \
  -H "Authorization: Bearer <STAFF_TOKEN>"

# Check audit log created
psql lsc_library -c "SELECT COUNT(*) FROM board_audit_logs
WHERE action='DOCUMENT_PUBLISHED' AND created_at > now() - interval '5 minutes';"
```

- [ ] Endpoint returns 200
- [ ] Document status changed to published
- [ ] Audit log created with proper details

#### 3. Attendance Check-in Test
```bash
# Test attendance check-in
curl -X POST http://localhost:8000/api/v1/board/meetings/1/attendance/checkin \
  -H "Authorization: Bearer <STAFF_TOKEN>" \
  -G --data-urlencode "user_id=123"

# Check audit log created
psql lsc_library -c "SELECT COUNT(*) FROM board_audit_logs
WHERE action='ATTENDANCE_CHECKED_IN' AND created_at > now() - interval '5 minutes';"
```

- [ ] Endpoint returns 200
- [ ] Attendance record created
- [ ] Audit log created with session tracking

#### 4. Minutes Approval Test
```bash
# Test minutes approval
curl -X POST http://localhost:8000/api/v1/board/meetings/1/minutes/approve \
  -H "Authorization: Bearer <ADMIN_TOKEN>" \
  -G --data-urlencode "vote_result=Approved 7-0"

# Check audit log created
psql lsc_library -c "SELECT COUNT(*) FROM board_audit_logs
WHERE action='MINUTES_APPROVED' AND created_at > now() - interval '5 minutes';"
```

- [ ] Endpoint returns 200
- [ ] Minutes approved and timestamps set
- [ ] Audit log created with vote result

### Data Integrity Checks

#### Check All Audit Logs Have Timestamps
```sql
SELECT COUNT(*) as total,
       COUNT(created_at) as with_timestamp,
       COUNT(CASE WHEN created_at IS NULL THEN 1 END) as missing_timestamp
FROM board_audit_logs;
```

- [ ] All audit logs have created_at
- [ ] No NULL timestamps

#### Check All Audit Logs Have Details
```sql
SELECT COUNT(*) as total,
       COUNT(details) as with_details,
       COUNT(CASE WHEN details IS NULL THEN 1 END) as missing_details
FROM board_audit_logs
WHERE action IN ('DOCUMENT_VIEWED', 'DOCUMENT_PUBLISHED', 'DOCUMENT_ARCHIVED',
                 'ATTENDANCE_CHECKED_IN', 'ATTENDANCE_CHECKED_OUT', 'ATTENDANCE_MARKED_ABSENT',
                 'MEETING_CANCELLED', 'MINUTES_VIEWED', 'MINUTES_APPROVED');
```

- [ ] All Phase 1 logs have details JSON
- [ ] No missing details

#### Check Enum Values Are Accessible
```sql
SELECT COUNT(*) as count, action
FROM board_audit_logs
WHERE action IN (
  'DOCUMENT_VIEWED'::boardauditaction,
  'MINUTES_VIEWED'::boardauditaction
)
GROUP BY action;
```

- [ ] DOCUMENT_VIEWED queries work
- [ ] MINUTES_VIEWED queries work
- [ ] Both enum values accessible

### Performance Checks

#### Query Performance
```sql
-- Check query performance on audit logs
EXPLAIN ANALYZE
SELECT * FROM board_audit_logs
WHERE meeting_id = 1
ORDER BY created_at DESC;

EXPLAIN ANALYZE
SELECT * FROM board_audit_logs
WHERE user_id = 5
ORDER BY created_at DESC;
```

- [ ] Queries use indexes
- [ ] Query plans are efficient
- [ ] No sequential scans on large tables

#### API Response Times
```bash
# Measure API response times (5 requests)
time curl -X GET http://localhost:8000/api/v1/board/documents/1
time curl -X GET http://localhost:8000/api/v1/board/documents/1
time curl -X GET http://localhost:8000/api/v1/board/documents/1
```

- [ ] Average response time < 100ms
- [ ] No timeout errors
- [ ] Response times consistent

---

## Monitoring (First 24 Hours)

### Application Logs
```bash
# Check for errors in audit logging
grep -i "board_audit" app.log
grep -i "error" app.log | grep -i "board\|audit"
```

- [ ] No audit logging errors in logs
- [ ] No database connection errors
- [ ] No serialization errors

### Database Logs
```sql
-- Check for errors in last hour
SELECT * FROM pg_stat_statements
WHERE query LIKE '%board_audit%'
ORDER BY mean_time DESC;
```

- [ ] No slow queries on audit_logs table
- [ ] No deadlock messages
- [ ] Normal I/O metrics

### User Reports
- [ ] No complaints about API responsiveness
- [ ] No data integrity issues reported
- [ ] No audit log inconsistencies noted

---

## Rollback Procedure (If Issues Found)

### Step 1: Stop New Deployments
```bash
# Prevent further changes
git tag rollback-point
git checkout main
git reset --hard HEAD~1  # Revert last merge
git push origin main --force-with-lease
```

⚠️ **WARNING:** Only use if critical issues found

### Step 2: Restore Database Backup
```bash
# Stop application first
systemctl stop lsc-api

# Restore from backup
psql lsc_library < backup_board_YYYYMMDD_HHMMSS.sql

# Verify restore completed
psql lsc_library -c "SELECT COUNT(*) FROM board_audit_logs;"

# Restart application
systemctl start lsc-api
```

- [ ] Database restored from backup
- [ ] All data intact
- [ ] Application restarted successfully

### Step 3: Verify Rollback
```bash
# Test endpoints
curl -X GET http://localhost:8000/api/v1/board/documents/1

# Check logs for errors
tail -f app.log
```

- [ ] Endpoints responding
- [ ] No errors in logs
- [ ] Users able to access system

### Step 4: Post-Incident Review
- [ ] Root cause identified
- [ ] Fix tested before re-deployment
- [ ] Code review completed
- [ ] New tests added to prevent regression

---

## Success Criteria

✅ **Deployment is successful if:**
1. All 9 endpoints working correctly
2. All audit logs being created
3. DOCUMENT_VIEWED and MINUTES_VIEWED enum values present
4. No application errors in logs
5. Query performance acceptable
6. User-facing functionality unchanged
7. Audit data integrity verified

⚠️ **Deployment should be rolled back if:**
1. Audit logs not being created
2. Endpoints returning errors
3. Significant performance degradation (>500ms response time)
4. Data corruption detected
5. Security vulnerabilities found
6. Database connection errors

---

## Post-Deployment Tasks

### 1. Update Documentation
- [ ] API documentation deployed to production docs site
- [ ] Release notes published
- [ ] Audit logging training completed (if needed)

### 2. Archive Deployment Package
```bash
# Tag release
git tag v1.0.0-board-management-enhanced-phase1
git push origin v1.0.0-board-management-enhanced-phase1

# Archive deployment artifacts
tar czf board-management-phase1-$(date +%Y%m%d).tar.gz \
  backend/app/api/v1/board/ \
  backend/app/models/board_audit_log.py \
  docs/API_BOARD_MANAGEMENT_ENHANCED.md
```

- [ ] Release tagged in git
- [ ] Deployment artifacts archived
- [ ] Archive stored in secure location

### 3. Monitor Audit Logs
```bash
# Set up monitoring query
CREATE VIEW board_audit_daily AS
SELECT DATE(created_at) as date,
       action,
       COUNT(*) as count
FROM board_audit_logs
GROUP BY DATE(created_at), action
ORDER BY DATE(created_at) DESC, count DESC;

# Schedule daily report
psql lsc_library -c "SELECT * FROM board_audit_daily LIMIT 30;" > audit_report.txt
```

- [ ] Monitoring queries created
- [ ] Daily reports scheduled
- [ ] Alert thresholds configured

---

## Sign-Off

**Deployment Engineer:** ___________________  **Date:** ___________________

**QA Lead:** ___________________  **Date:** ___________________

**Database Admin:** ___________________  **Date:** ___________________

**IT Manager:** ___________________  **Date:** ___________________

---

## Appendix: Common Issues and Solutions

### Issue: Enum Value Not Found
**Symptom:** `ProgrammingError: enum label 'DOCUMENT_VIEWED' does not exist`

**Solution:**
```sql
-- Add missing enum value
ALTER TYPE boardauditaction ADD VALUE 'DOCUMENT_VIEWED' BEFORE 'DOCUMENT_ARCHIVED';
ALTER TYPE boardauditaction ADD VALUE 'MINUTES_VIEWED' BEFORE 'MINUTES_DELETED';
```

### Issue: Audit Logs Not Created
**Symptom:** Endpoints work but audit logs empty

**Solution:**
1. Check database connection
2. Verify board_audit_log.py imports
3. Check transaction commits in endpoint code
4. Review application logs for exceptions

### Issue: Slow Query Performance
**Symptom:** Queries on board_audit_logs taking >1 second

**Solution:**
```sql
-- Create missing indexes
CREATE INDEX IF NOT EXISTS idx_board_audit_action_created
ON board_audit_logs(action, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_board_audit_meeting_created
ON board_audit_logs(meeting_id, created_at DESC);

-- Analyze table
ANALYZE board_audit_logs;
```

---

**Generated:** 2026-02-16
**Phase:** 1 & 2 - Audit Logging Implementation
**Status:** Ready for Production
