# PR Merge Workflow - Monitoring Summary
**Status:** READY TO MONITOR
**Generated:** 2026-02-13 19:08 UTC

---

## Current Status

### System Health: OPERATIONAL

All systems are functioning and ready for PR merge workflow monitoring:

- **Docker Containers:** 5/5 HEALTHY (backend, frontend, nginx, database, redis)
- **Health Endpoint:** PASSING (returning `{"status":"ok"}`)
- **Git Repository:** Clean, on main branch
- **Open PRs:** 5 pending (#667, #666, #665, #657, #655)

### Pre-Existing Issues: 1 Known Issue

**KNOWN ISSUE - SQLAlchemy Mapper Error:**
- **Severity:** HIGH (non-blocking for health endpoint)
- **Status:** PRE-EXISTING (before PR merges)
- **Impact:** Scheduled jobs failing every 1-15 minutes
- **Root Cause:** Missing import in `/opt/lsc/backend/app/models/lifecycle.py`
- **Fix Required:** Add `from app.models.weeding import WeedingCandidate` to line 17

**This issue exists BEFORE any PR merges begin.** It serves as our baseline for comparison.

---

## Monitoring Plan

### What to Watch During PR Merges

#### 1. Docker Health Checks
Run after each PR merge:
```bash
docker ps --filter name=lsc
docker exec lsc-backend curl -s http://localhost:8000/api/v1/health
```

**Expected:** All containers stay HEALTHY, health endpoint returns OK

#### 2. Backend Log Monitoring
Check for NEW errors (not the known mapper issue):
```bash
docker logs lsc-backend --tail 50 --since 5m 2>&1 | grep -i "error"
```

**Expected:** Only the known mapper errors (nothing new)

#### 3. Git History Verification
After each merge, verify squash commit:
```bash
git log --oneline -5
```

**Expected:** Each PR shows as single squash commit with `(#XXX)` format

#### 4. Database State
Ensure migrations are preserved:
```bash
ls -la /opt/lsc/backend/alembic/versions/ | wc -l
```

**Expected:** Migration count stays same or increases (never decreases)

---

## Automated Monitoring Commands

### Quick Health Check
```bash
/opt/lsc/scripts/pr-merge-monitor.sh health "CHECKPOINT-NAME"
```

### Full Verification Suite
```bash
/opt/lsc/scripts/pr-merge-monitor.sh once "AFTER-PR-XXX"
```

### Continuous Monitoring (if desired)
```bash
/opt/lsc/scripts/pr-merge-monitor.sh watch
```

---

## Baseline Metrics (Pre-Merge)

### Container Health
| Container | Status | Health Check |
|-----------|--------|--------------|
| lsc-backend | Up 3h | HEALTHY |
| lsc-frontend | Up 3h | HEALTHY |
| lsc-nginx | Up 3h | HEALTHY |
| lsc-database | Up 3h | HEALTHY |
| lsc-redis | Up 3h | HEALTHY |

### Health Endpoint
```json
{
  "status": "ok",
  "service": "lsc-library",
  "timestamp": "2026-02-13T19:03:16.859632+00:00",
  "version": "1.0.0"
}
```

### Error Rate
- **Mapper Errors:** ~1 per minute (scheduled job failures)
- **Application Errors:** 0 (excluding known mapper issue)
- **Database Errors:** 0
- **Connection Errors:** 0

### Git State
- **Branch:** main
- **Latest Commit:** c2ed3941 (OverDrive to open source #668)
- **Recent PR Merges:** #668, #669 visible
- **Pending PRs:** #667, #666, #665, #657, #655

---

## Critical Checkpoints

### Stage 1: Before Any Merges (COMPLETED)
- [x] Baseline health established
- [x] Monitoring scripts created
- [x] Known issues documented
- [x] Verification report generated

### Stage 2: After Each PR Merge (PENDING)
Run these checks after EACH merge:

**PR #667 - Hold Expiration Refactor**
- [ ] Health check passed
- [ ] Docker containers healthy
- [ ] No new backend errors
- [ ] Git log shows squash commit
- [ ] Scheduled jobs still failing (baseline)

**PR #666 - Inclusive Language Updates**
- [ ] Health check passed
- [ ] Docker containers healthy
- [ ] No new backend errors
- [ ] Git log shows squash commit
- [ ] No additional issues

**PR #665 - Staff Fines API Consolidation**
- [ ] Health check passed
- [ ] Docker containers healthy
- [ ] No new backend errors
- [ ] Git log shows squash commit
- [ ] No additional issues

**PR #657 - Root File Audit**
- [ ] Health check passed
- [ ] Docker containers healthy
- [ ] No new backend errors
- [ ] Git log shows squash commit
- [ ] No additional issues

**PR #655 - Timestamp Consolidation**
- [ ] Health check passed
- [ ] Docker containers healthy
- [ ] No new backend errors
- [ ] Git log shows squash commit
- [ ] No additional issues

### Stage 3: Final Verification (PENDING)
- [ ] All 5 PRs merged successfully
- [ ] All containers still healthy
- [ ] Git history shows all 5 squash commits
- [ ] Previous commits preserved
- [ ] Database migrations intact
- [ ] Error rate unchanged (only baseline mapper errors)

---

## Rollback Procedures

### If a Merge Causes Issues

**Immediate Steps:**
```bash
# 1. Capture current state
git log --oneline -10 > /tmp/pre-rollback-state.txt
docker logs lsc-backend --tail 200 > /tmp/pre-rollback-logs.txt

# 2. Create backup branch
git branch backup-$(date +%Y%m%d_%H%M%S)

# 3. Identify last known good commit
git log --oneline -10

# 4. Reset to previous commit
git reset --hard <last-good-commit>

# 5. Restart backend
docker compose restart backend

# 6. Verify health
docker exec lsc-backend curl -s http://localhost:8000/api/v1/health
```

### Rollback Triggers

Initiate rollback if:
- Any container becomes unhealthy
- Health endpoint returns non-OK status
- NEW database/schema errors appear (not the known mapper issue)
- Application fails to start
- Critical functionality breaks

**DO NOT rollback for:**
- The pre-existing mapper initialization errors
- Scheduled job failures related to WeedingCandidate
- Warnings in logs (unless they're new and critical)

---

## Known Issues - Do Not Alarm

### Pre-Existing Mapper Error (BASELINE)

**This error will appear in logs throughout the merge process:**

```
sqlalchemy.exc.InvalidRequestError: One or more mappers failed to initialize
Mapper[ItemLifecycleEvent(item_lifecycle_events)]
expression 'WeedingCandidate' failed to locate a name
```

**Affected Jobs:**
- Room No-Show Processing
- Room Reservation Completion
- EOD Auto-Logout Processing
- Hourly Hold Expiration Check
- Maintenance Job Retry Queue

**What to Do:** IGNORE - This is the baseline error state. Only be concerned if:
- NEW types of errors appear
- Error rate dramatically increases
- Health endpoint starts failing
- Containers become unhealthy

---

## Success Criteria

### Per-PR Success
Each PR merge is successful if:
1. Health endpoint returns `{"status":"ok"}`
2. All 5 containers remain HEALTHY
3. Git log shows new squash commit with PR number
4. No NEW errors in backend logs
5. Docker services remain stable

### Overall Workflow Success
The entire workflow is successful if:
1. All 5 PRs merged into main
2. Git history intact (previous commits preserved)
3. All squash commits visible in log
4. Docker health unchanged from baseline
5. Only baseline errors present (no new issues)
6. Database migrations preserved

---

## Monitoring Logs

All monitoring activities will generate logs in `/opt/lsc/`:

- `pr-merge-monitor-YYYYMMDD_HHMMSS.log` - Main monitoring log
- `pr-merge-health-YYYYMMDD_HHMMSS.log` - Health check results
- `backend-logs-STAGE-YYYYMMDD_HHMMSS.log` - Backend log snapshots

**Log Retention:** Keep all logs until final verification complete

---

## Quick Reference Commands

```bash
# Health check
docker exec lsc-backend curl -s http://localhost:8000/api/v1/health | jq .

# Container status
docker ps --filter name=lsc --format "table {{.Names}}\t{{.Status}}"

# Recent errors (exclude known mapper issue)
docker logs lsc-backend --tail 100 --since 10m 2>&1 | grep -i error | grep -v "WeedingCandidate"

# Git status
git log --oneline -10

# Migration count
ls /opt/lsc/backend/alembic/versions/*.py | wc -l

# Full verification
/opt/lsc/scripts/pr-merge-monitor.sh once "CHECKPOINT"
```

---

## Issue Reporting Template

If you detect a NEW issue during PR merges, document it:

```
## New Issue Detected

**Stage:** After PR #XXX merge
**Timestamp:** YYYY-MM-DD HH:MM:SS UTC
**Severity:** [CRITICAL|HIGH|MEDIUM|LOW]

**Symptoms:**
- What changed?
- What's failing?
- What's the error message?

**Impact:**
- Which containers affected?
- Which features broken?
- Can users access the system?

**Comparison to Baseline:**
- Is this a new error type?
- Is the error rate higher?
- Are there NEW failing components?

**Recommended Action:**
- [ ] Continue (minor issue)
- [ ] Pause and investigate
- [ ] Rollback immediately
```

---

## Next Steps

### Before PR Merge Workflow Starts

**Optional Fix - Resolve Baseline Mapper Error:**
```bash
# Edit the lifecycle.py file
# Add to line 17 (after other imports):
from app.models.weeding import WeedingCandidate

# OR comment out line 120:
# related_weeding = relationship("WeedingCandidate")

# Then restart backend
docker compose restart backend
```

**Benefits of fixing now:**
- Cleaner baseline
- Easier to spot new errors
- Scheduled jobs will work

**Risks of not fixing:**
- Must filter out this error when checking logs
- Scheduled jobs continue to fail
- Slightly harder to detect new issues

**Recommendation:** Fix it now for cleaner monitoring, or proceed with it documented as baseline.

### When PR Merge Workflow Starts

1. Run pre-merge verification: `DONE ✓`
2. Document baseline state: `DONE ✓`
3. Create monitoring tools: `DONE ✓`
4. Begin merging PRs one by one
5. Run verification after each merge
6. Document results in this file
7. Final verification after all merges

---

## Monitoring System Status

- **Monitoring Scripts:** READY
- **Baseline Documentation:** COMPLETE
- **Health Checks:** OPERATIONAL
- **Verification Tools:** AVAILABLE
- **Rollback Procedures:** DOCUMENTED

**System is ready to monitor PR merge workflow.**

---

**Monitoring prepared by:** `/opt/lsc/scripts/pr-merge-monitor.sh`
**Full report available:** `/opt/lsc/PR_MERGE_VERIFICATION_REPORT.md`
**Monitoring mode:** ACTIVE (waiting for PR merge workflow to begin)
