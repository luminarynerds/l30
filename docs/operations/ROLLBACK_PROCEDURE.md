# LSC Library System - Rollback Procedure

**Last Updated:** 2026-02-22
**Current Production Version:** v1.2.0
**Document Status:** Active

---

## Overview

This document provides step-by-step procedures for rolling back the LSC Library System to a previous stable version in case of critical production issues.

## Table of Contents

1. [When to Rollback](#when-to-rollback)
2. [Pre-Rollback Checklist](#pre-rollback-checklist)
3. [Rollback Procedures](#rollback-procedures)
4. [Post-Rollback Verification](#post-rollback-verification)
5. [Quick Reference](#quick-reference)

---

## When to Rollback

### Trigger Conditions

Rollback should be initiated when ANY of the following occur:

- **Critical API Failures:** Core endpoints returning 5xx errors consistently
- **Database Corruption:** Data integrity errors or migration failures
- **Service Unavailability:** Multiple services in failed state
- **Security Breach:** Unpatched vulnerability detected in deployed version
- **Data Loss:** Unrecoverable data loss or corruption
- **Performance Degradation:** >50% increase in API response times
- **Cascading Failures:** Multiple dependent systems failing

### Escalation Path

1. **Severity Level 1 (Critical):** Immediate rollback (no approval needed)
2. **Severity Level 2 (Major):** Notify release lead, rollback within 15 minutes
3. **Severity Level 3 (Minor):** Gather team feedback, rollback within 1 hour

---

## Pre-Rollback Checklist

**Time Required:** 2-3 minutes

- [ ] **Document the Issue**
  ```bash
  # Capture current error state
  docker-compose -f docker-compose.prod.yml logs --tail=100 > /tmp/incident-logs-$(date +%s).txt
  # Save for post-mortem analysis
  ```

- [ ] **Notify Team**
  - Alert release lead and ops team
  - Post incident announcement to communication channel
  - Start incident timer

- [ ] **Identify Previous Stable Version**
  ```bash
  git log --oneline -10
  # Find the last known good commit
  ```

- [ ] **Get Required Information**
  - Previous stable version tag (e.g., v1.1.0)
  - Commit SHA of stable version
  - Database backup location
  - Configuration differences (if any)

- [ ] **Backup Current State**
  ```bash
  cd /opt/lsc
  # Backup current database state
  docker-compose -f docker-compose.prod.yml exec database pg_dump -U lsc lsc_library > /tmp/backup-production-$(date +%Y%m%d-%H%M%S).sql

  # Backup Redis state
  docker-compose -f docker-compose.prod.yml exec redis redis-cli BGSAVE

  # Backup current logs
  mkdir -p /tmp/incident-backup-$(date +%s)
  docker-compose -f docker-compose.prod.yml logs > /tmp/incident-backup-$(date +%s)/all-services.log
  ```

---

## Rollback Procedures

### Option 1: Rollback to Previous Git Commit (Recommended)

**Use When:** Code-related issues or failed deployment

**Time Required:** 3-5 minutes

```bash
# 1. Stop current services
cd /opt/lsc
docker-compose -f docker-compose.prod.yml down

# 2. Identify previous stable commit
# Get the last known good commit SHA (e.g., 2cbbb081)
git log --oneline -10

# 3. Checkout previous version
# Replace COMMIT_SHA with actual commit (e.g., 2cbbb081)
git checkout COMMIT_SHA

# Example: git checkout 2cbbb081

# 4. Verify you're on correct commit
git log -1 --oneline
# Should show: 2cbbb081 feat: implement usage statistics API endpoints

# 5. Pull latest images for previous version
docker-compose -f docker-compose.prod.yml pull

# 6. Restart services with previous version
docker-compose -f docker-compose.prod.yml up -d

# 7. Wait for services to stabilize
sleep 30

# 8. Verify all services are healthy
docker-compose -f docker-compose.prod.yml ps
# All services should show "Up" and health status

# 9. Run health checks
docker-compose -f docker-compose.prod.yml exec -T backend curl -s http://localhost:8000/health
# Should return: {"status":"healthy","service":"lsc-library"}
```

### Option 2: Rollback to Previous Version Tag

**Use When:** Need to go back to major release version

**Time Required:** 3-5 minutes

```bash
# 1. Stop current services
cd /opt/lsc
docker-compose -f docker-compose.prod.yml down

# 2. List available version tags
git tag -l | grep -E "^v[0-9]"
# Output: v1.0.0 v1.1.0 v1.2.0

# 3. Checkout desired version tag
# Example: rollback to v1.1.0
git checkout v1.1.0

# 4. Verify you're on correct version
git describe --tags
# Should show: v1.1.0

# 5. Pull latest images
docker-compose -f docker-compose.prod.yml pull

# 6. Restart services
docker-compose -f docker-compose.prod.yml up -d

# 7. Wait for stabilization
sleep 30

# 8. Verify health
docker-compose -f docker-compose.prod.yml ps
docker-compose -f docker-compose.prod.yml exec -T backend curl -s http://localhost:8000/health
```

### Option 3: Database-Only Rollback

**Use When:** Application code is fine but data is corrupted

**Time Required:** 5-10 minutes (depends on backup size)

```bash
# 1. Keep services running (or start them if down)
cd /opt/lsc

# 2. Restore database from backup
# Example: restore from backup taken at 2026-02-22 13:00:00
docker-compose -f docker-compose.prod.yml exec -T database psql -U lsc lsc_library < /tmp/backup-production-20260222-130000.sql

# 3. Verify database integrity
docker-compose -f docker-compose.prod.yml exec -T database psql -U lsc lsc_library -c "SELECT count(*) FROM information_schema.tables;"

# 4. Restart backend to clear any cached connections
docker-compose -f docker-compose.prod.yml restart backend

# 5. Verify application is responsive
docker-compose -f docker-compose.prod.yml exec -T backend curl -s http://localhost:8000/health
```

### Option 4: Redis Cache Clear + Service Restart

**Use When:** Cache corruption or session issues

**Time Required:** 1-2 minutes

```bash
# 1. Clear Redis cache
docker-compose -f docker-compose.prod.yml exec redis redis-cli FLUSHALL

# 2. Verify cache is empty
docker-compose -f docker-compose.prod.yml exec redis redis-cli DBSIZE
# Should return: (integer) 0

# 3. Restart backend to rebuild cache
docker-compose -f docker-compose.prod.yml restart backend

# 4. Wait for stabilization
sleep 15

# 5. Test API endpoints
curl -fsS http://localhost:8080/
```

---

## Post-Rollback Verification

### Immediate Verification (5 minutes)

```bash
# 1. Service Status
cd /opt/lsc
docker-compose -f docker-compose.prod.yml ps
# All services should show "Up"

# 2. Backend Health
docker-compose -f docker-compose.prod.yml exec -T backend curl -s http://localhost:8000/health | jq .
# Expected: {"status":"healthy","service":"lsc-library"}

# 3. Frontend Accessibility
curl -I http://localhost:8080/
# Expected: HTTP/1.1 200 OK

# 4. API Documentation
docker-compose -f docker-compose.prod.yml exec -T backend curl -s http://localhost:8000/docs | head -1
# Should return HTML doctype

# 5. Database Connectivity
docker-compose -f docker-compose.prod.yml exec -T database psql -U lsc lsc_library -c "SELECT 1;"
# Should return: 1

# 6. Redis Connectivity
docker-compose -f docker-compose.prod.yml exec redis redis-cli PING
# Should return: PONG

# 7. Check Logs for Errors
docker-compose -f docker-compose.prod.yml logs | grep -i "error" | head -10
# Should show only non-critical errors (if any)
```

### Extended Verification (15-30 minutes)

```bash
# 1. Monitor Error Rate
# Run sample requests and verify no 5xx errors
for i in {1..10}; do
  curl -s -w "%{http_code}\n" http://localhost:8080/ -o /dev/null
done
# All should be "200"

# 2. Check Database Consistency
docker-compose -f docker-compose.prod.yml exec -T database psql -U lsc lsc_library << EOF
-- Check for any obviously broken data
SELECT COUNT(*) FROM users WHERE created_at > NOW() + INTERVAL '1 day';
-- Should be 0 (no future dates)

SELECT COUNT(*) FROM items WHERE deleted = true AND last_checkin_date > NOW();
-- Verify no logical inconsistencies
EOF

# 3. Verify Critical Endpoints
# Test reading programs endpoint
curl -s http://localhost:8080/api/v1/reading-programs/join | jq . | head -20

# Test usage statistics
curl -s http://localhost:8080/api/v1/usage-statistics/circulation | jq . | head -20

# 4. Check Application Logs
docker-compose -f docker-compose.prod.yml logs backend | tail -50
# Should show normal operation, no repeated error messages

# 5. Performance Check
# Measure API response time
curl -w "Response Time: %{time_total}s\n" http://localhost:8080/api/v1/health -o /dev/null -s
# Should be < 1 second for health endpoint

# 6. Notification System
# Verify notifications are persisting
docker-compose -f docker-compose.prod.yml exec -T database psql -U lsc lsc_library -c "SELECT COUNT(*) as notification_count FROM notifications;"
```

### Health Check Summary Script

```bash
#!/bin/bash
# save as /opt/lsc/scripts/post-rollback-check.sh

cd /opt/lsc

echo "=== POST-ROLLBACK VERIFICATION ==="
echo ""

echo "1. Service Status:"
docker-compose -f docker-compose.prod.yml ps | grep -E "NAME|backend|frontend|nginx|database|redis"
echo ""

echo "2. Backend Health:"
docker-compose -f docker-compose.prod.yml exec -T backend curl -s http://localhost:8000/health 2>/dev/null || echo "FAILED"
echo ""

echo "3. Frontend Response:"
curl -I http://localhost:8080/ 2>/dev/null | head -1
echo ""

echo "4. Git Commit:"
git log -1 --oneline
echo ""

echo "5. Docker Version:"
docker-compose version | head -1
echo ""

echo "6. Error Count (last 100 lines):"
docker-compose -f docker-compose.prod.yml logs --tail=100 2>/dev/null | grep -ci "error" || echo "0"
echo ""

echo "=== VERIFICATION COMPLETE ==="
```

---

## Rollback Decision Tree

```
Critical Issue Detected
│
├─ Code/Application Issue?
│  ├─ YES → Use Option 1: Git Commit Rollback
│  │        or Option 2: Version Tag Rollback
│  └─ NO → Continue
│
├─ Data Corruption?
│  ├─ YES → Use Option 3: Database Rollback
│  └─ NO → Continue
│
├─ Cache/Session Issue?
│  ├─ YES → Use Option 4: Redis Clear + Restart
│  └─ NO → Continue
│
└─ Unknown/Multiple Issues?
   └─ Execute Full Rollback (Option 1 or 2)
```

---

## Communication Template

### Initial Notification

```
INCIDENT ALERT: Production Issue Detected
Time: [TIMESTAMP]
Severity: [CRITICAL/MAJOR/MINOR]
Status: INVESTIGATING

Issue: [Brief description]
Services Affected: [List services]
User Impact: [Describe impact]

Team: Please stand by for updates.
```

### Rollback Initiated

```
INCIDENT UPDATE: Rollback Initiated
Time: [TIMESTAMP]
Action: Rolling back to version [VERSION/COMMIT]
ETA: [X minutes]

Reason: [Brief explanation]
Previous Known Good: [VERSION]
Estimated User Impact: [Brief description]

Updates every 5 minutes.
```

### Rollback Complete

```
INCIDENT RESOLVED: Rollback Complete
Time: [TIMESTAMP]
Version: [ROLLBACK VERSION]
Status: VERIFIED

All services are operational and responding normally.

Post-Mortem: Scheduled for [DATE/TIME]
Root Cause Analysis: TBD
```

---

## Recovery From Rollback

Once system is stable after rollback:

### Immediate (T+0 to T+30 min)
- [ ] All health checks passing
- [ ] No recurring error patterns
- [ ] Team aware and monitoring

### Short-term (T+30 min to T+4 hours)
- [ ] Root cause analysis started
- [ ] Issue documented
- [ ] Temporary workarounds identified (if needed)

### Medium-term (T+4 hours to T+24 hours)
- [ ] Post-mortem meeting scheduled
- [ ] Fix developed and tested
- [ ] Hotfix PR created (if applicable)

### Long-term (T+24 hours+)
- [ ] Post-mortem completed
- [ ] Root cause determined
- [ ] Preventive measures implemented
- [ ] Deployment to production with fix

---

## Rollback Logs & Artifacts

All rollback operations should save artifacts in `/opt/lsc/rollbacks/`:

```bash
# Directory structure
/opt/lsc/rollbacks/
├── rollback-20260222-134500/
│   ├── pre-rollback-logs.txt
│   ├── database-backup.sql.gz
│   ├── redis-backup.rdb
│   ├── rollback-steps.log
│   └── post-verification-results.txt
├── rollback-20260221-091200/
│   └── ...
```

### Archival Command

```bash
ROLLBACK_DATE=$(date +%Y%m%d-%H%M%S)
ROLLBACK_DIR="/opt/lsc/rollbacks/rollback-${ROLLBACK_DATE}"
mkdir -p "$ROLLBACK_DIR"

# Save logs
docker-compose -f docker-compose.prod.yml logs > "$ROLLBACK_DIR/post-rollback-logs.txt"

# Document the rollback
echo "Rollback Date: $(date)" > "$ROLLBACK_DIR/metadata.txt"
echo "From Version: $(git describe --tags)" >> "$ROLLBACK_DIR/metadata.txt"
echo "Reason: [INSERT REASON]" >> "$ROLLBACK_DIR/metadata.txt"

# Compress and archive
tar -czf "${ROLLBACK_DIR}.tar.gz" "$ROLLBACK_DIR"
```

---

## Quick Reference

### Fastest Rollback (Code Issue)

```bash
cd /opt/lsc
docker-compose -f docker-compose.prod.yml down
git checkout 2cbbb081  # Replace with previous commit
docker-compose -f docker-compose.prod.yml pull
docker-compose -f docker-compose.prod.yml up -d
sleep 30
docker-compose -f docker-compose.prod.yml ps
docker-compose -f docker-compose.prod.yml exec -T backend curl -s http://localhost:8000/health
```

### Fastest Rollback (Database Issue)

```bash
cd /opt/lsc
docker-compose -f docker-compose.prod.yml exec -T database psql -U lsc lsc_library < /tmp/backup-production-TIMESTAMP.sql
docker-compose -f docker-compose.prod.yml restart backend
sleep 10
docker-compose -f docker-compose.prod.yml exec -T backend curl -s http://localhost:8000/health
```

### Monitor Rollback Progress

```bash
cd /opt/lsc
# In one terminal
docker-compose -f docker-compose.prod.yml logs -f

# In another terminal
watch -n 5 'docker-compose -f docker-compose.prod.yml ps'
```

---

## Contact & Escalation

**Release Lead:** [Contact Info]
**Ops Team:** [Contact Info]
**On-Call Engineer:** [Contact Info]
**CTO:** [Contact Info]

**Escalation Path:**
1. If unsure about rollback decision → Contact Release Lead
2. If multiple critical services failing → Page on-call engineer
3. If data loss suspected → Notify CTO immediately

---

## Appendix: Version History & Stability

| Version | Release Date | Stability | Previous Stable | Notes |
|---------|-------------|-----------|-----------------|-------|
| v1.2.0  | 2026-02-22  | ✅ Current | v1.1.0 | Usage Statistics API |
| v1.1.0  | 2026-02-22  | ✅ Stable | v1.0.0 | Notifications & Reading Programs |
| v1.0.0  | 2026-01-29  | ✅ Stable | N/A | Initial Release |

**Most Recently Verified Stable:** v1.1.0 (commit: 2cbbb081)

---

## Document Control

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2026-02-22 | Claude Haiku 4.5 | Initial rollback procedure documentation |

---

**Last Review:** 2026-02-22
**Next Review:** 2026-03-22
**Tested:** Yes (2026-02-22 deployment)
