# PR Merge Workflow Guide

Complete guide for merging the 5 conflicting PRs (#667, #666, #665, #657, #655) with automated tooling, safety checks, and rollback procedures.

## Table of Contents

1. [Overview](#overview)
2. [Pre-requisites](#pre-requisites)
3. [Conflict Analysis](#conflict-analysis)
4. [Recommended Merge Sequence](#recommended-merge-sequence)
5. [Automated Workflow](#automated-workflow)
6. [Manual Merge Process](#manual-merge-process)
7. [Validation & Testing](#validation--testing)
8. [Rollback Procedures](#rollback-procedures)
9. [Troubleshooting](#troubleshooting)

---

## Overview

### PR Summary

| PR # | Title | Type | Files Changed | Conflicts |
|------|-------|------|---------------|-----------|
| 667 | Fix circulation overdue/hold expiry bugs | Backend Models | 5 | Low |
| 666 | Replace non-inclusive language | Code Quality | 13 | Low |
| 665 | Consolidate staff fines API | Backend API | 4 | Medium (with #655) |
| 657 | Reorganize root artifacts | Repository Hygiene | 38+ | None |
| 655 | Consolidate timestamp/get_or_404 helpers | Large Refactor | 200+ | High (with #665) |

### Conflict Matrix

```
PR Pair    | Overlapping Files              | Risk Level
-----------|--------------------------------|------------
667 vs 666 | None                           | No conflicts
667 vs 665 | None                           | No conflicts
667 vs 657 | None                           | No conflicts
667 vs 655 | backend/app/models/circulation.py | Low (different changes)
666 vs 665 | None                           | No conflicts
666 vs 657 | None                           | No conflicts
666 vs 655 | OPUS_PROMPTS.md                | Low (different sections)
665 vs 657 | None                           | No conflicts
665 vs 655 | backend/app/api/v1/staff_fines.py | HIGH - Both modify
657 vs 655 | None                           | No conflicts
```

---

## Pre-requisites

### Required Tools

```bash
# Verify prerequisites
gh --version          # GitHub CLI >= 2.0
docker --version      # Docker >= 20.10
docker-compose --version  # Docker Compose >= 2.0
git --version         # Git >= 2.30

# Authenticate with GitHub
gh auth status

# If not authenticated:
gh auth login
```

### Environment Setup

```bash
# 1. Ensure you're on main branch
git checkout main
git pull origin main

# 2. Create backup
git branch backup/pre-pr-merge-$(date +%Y%m%d)

# 3. Verify Docker is running
docker ps

# 4. Source environment variables
source .env  # or wherever your env vars are
```

### Pre-flight Checklist

- [ ] All 5 PRs are in OPEN state
- [ ] CI checks are passing (or warnings acknowledged)
- [ ] Database backup completed
- [ ] Docker services are healthy
- [ ] No uncommitted changes in working directory
- [ ] Team notified of merge window

---

## Conflict Analysis

### Run Automated Analysis

```bash
# Analyze all PRs for conflicts
cd /opt/lsc
./scripts/pr-conflict-analyzer.sh 667 666 665 657 655

# This generates:
# - Console output with conflict matrix
# - JSON report: pr_conflict_analysis_YYYYMMDD_HHMMSS.json
```

### Key Findings

**Independent PRs (No conflicts):**
- PR #667 (circulation fixes) - Safe to merge first
- PR #666 (language updates) - Safe to merge first
- PR #657 (repo hygiene) - Safe to merge anytime

**Conflicting PRs:**
- PR #665 and #655 both modify `backend/app/api/v1/staff_fines.py`
  - #665: Deletes duplicate file
  - #655: Refactors the file to use get_or_404 helper
  - **Resolution:** Merge #665 first, then #655 will need manual conflict resolution

---

## Recommended Merge Sequence

### Optimal Order (Minimizes Conflicts)

```
1. PR #657 (repo hygiene)      - 38 files, no conflicts, independent
2. PR #666 (language)          - 13 files, no conflicts, independent
3. PR #667 (circulation)       - 5 files, no conflicts, independent
4. PR #665 (fines consolidation) - 4 files, conflicts with #655
5. PR #655 (refactor helpers)  - 200+ files, conflicts with #665 RESOLVED
```

### Rationale

1. **#657 first**: Pure file moves/cleanup, no code logic changes
2. **#666 second**: Text replacements only, minimal risk
3. **#667 third**: Model changes, independent of API refactors
4. **#665 before #655**: #665 deletes a file that #655 tries to refactor, so merge deletion first
5. **#655 last**: Large refactor, all previous PRs merged cleanly reduces surface area

---

## Automated Workflow

### Using the Merge Script

The automated script handles:
- Conflict detection
- Pre-merge validation
- Docker health checks
- Smoke tests
- Rollback on failure

```bash
cd /opt/lsc

# Dry run first (recommended)
./scripts/pr-merge-workflow.sh 657 --dry-run

# Actual merge
./scripts/pr-merge-workflow.sh 657

# Check health after each merge
./scripts/docker-health-check.sh --verbose
```

### Full Automated Sequence

```bash
#!/bin/bash
# Merge all PRs in sequence

set -e  # Exit on any error

cd /opt/lsc

# Merge sequence
for PR in 657 666 667 665; do
    echo "========================================"
    echo "Merging PR #$PR"
    echo "========================================"

    # Merge with validation
    ./scripts/pr-merge-workflow.sh $PR

    # Verify health
    ./scripts/docker-health-check.sh

    # Pause between merges
    echo "PR #$PR merged successfully. Continuing..."
    sleep 5
done

# Special handling for PR #655 (conflicts expected)
echo "========================================"
echo "Merging PR #655 (manual intervention may be needed)"
echo "========================================"
./scripts/pr-merge-workflow.sh 655 || {
    echo "PR #655 has conflicts. See manual resolution section."
    exit 1
}

echo "All PRs merged successfully!"
```

---

## Manual Merge Process

### For PR #655 (Expected Conflicts)

After merging PRs #657, #666, #667, and #665:

```bash
# 1. Fetch PR #655 branch
git fetch origin claude/refactor-fetch-or-404-helper-YFMfz:pr-655

# 2. Attempt merge
git merge pr-655

# Expected conflict: backend/app/api/v1/staff_fines.py
# Reason: #665 already deleted this file

# 3. Resolve conflict
git status  # Shows conflict in staff_fines.py

# Since #665 deleted this file (it was a duplicate), accept the deletion:
git rm backend/app/api/v1/staff_fines.py

# 4. Check for other conflicts
git diff --name-only --diff-filter=U

# 5. Complete merge
git commit -m "Merge PR #655: Consolidate timestamp/get_or_404 helpers

Resolved conflicts:
- backend/app/api/v1/staff_fines.py: File was already removed in PR #665

🤖 Generated with [Claude Code](https://claude.com/claude-code)

Co-Authored-By: Claude <noreply@anthropic.com>"

# 6. Verify merge
./scripts/docker-health-check.sh
./scripts/smoke_test.sh
```

### Resolving Other Potential Conflicts

```bash
# If you encounter merge conflicts:

# 1. Identify conflicting files
git status

# 2. For each conflict, decide resolution strategy:
#    - Use ours: git checkout --ours <file>
#    - Use theirs: git checkout --theirs <file>
#    - Manual edit: vim <file>

# 3. Mark as resolved
git add <file>

# 4. Continue merge
git commit
```

---

## Validation & Testing

### Pre-Merge Checklist

Before merging each PR, verify:

```bash
# 1. PR state and CI
gh pr view <PR_NUMBER> --json state,statusCheckRollup

# 2. Review changes
gh pr diff <PR_NUMBER> | less

# 3. Check for conflicts
git fetch origin <PR_BRANCH>
git merge-tree $(git merge-base HEAD origin/<PR_BRANCH>) HEAD origin/<PR_BRANCH>
```

### Post-Merge Validation

After each merge:

```bash
# 1. Docker health check
./scripts/docker-health-check.sh --verbose

# 2. Smoke tests
./scripts/smoke_test.sh

# 3. Backend tests (if time permits)
docker exec lsc-backend pytest -v tests/

# 4. Manual spot checks
curl http://localhost:8000/health
curl http://localhost:8000/docs
curl http://localhost:8000/api/v1/auth/status
```

### Health Check Details

The health check script verifies:
- ✓ Database container healthy and accepting connections
- ✓ Redis container healthy and responding to PING
- ✓ Backend container healthy, /health endpoint responding
- ✓ Frontend container serving content
- ✓ Nginx configuration valid
- ✓ End-to-end request flow (nginx → backend → database)
- ✓ No critical errors in logs

### Critical Test Cases

After all PRs merged, verify these critical paths:

1. **Circulation (PR #667)**:
   ```bash
   # Test hold expiration logic
   docker exec lsc-backend python -c "from app.services.hold_service import expire_holds; print('OK')"

   # Verify model changes applied
   docker exec lsc-database psql -U lsc -d lsc_library -c "\\d checkouts"
   ```

2. **Fines API (PR #665)**:
   ```bash
   # Test staff fines endpoints exist
   curl -I http://localhost:8000/api/v1/staff/fines

   # Verify no duplicate route registration
   docker logs lsc-backend 2>&1 | grep -i "duplicate.*fines"
   ```

3. **Shortcuts Helper (PR #655)**:
   ```bash
   # Verify get_or_404 is importable
   docker exec lsc-backend python -c "from app.core.shortcuts import get_or_404; print('OK')"

   # Run targeted tests
   docker exec lsc-backend pytest tests/unit/test_shortcuts.py -v
   ```

---

## Rollback Procedures

### Immediate Rollback (Within 1 hour)

If issues detected immediately after merge:

```bash
# 1. Identify the problematic merge commit
git log --oneline -10

# 2. Revert the merge
git revert -m 1 <merge-commit-sha>

# 3. Push revert
git push origin main

# 4. Restart Docker services
docker-compose restart

# 5. Verify health
./scripts/docker-health-check.sh
```

### Selective Rollback (Specific PR)

If only one PR is causing issues:

```bash
# 1. Find the merge commit for that PR
git log --grep="PR #<NUMBER>" --oneline

# 2. Revert that specific commit
git revert -m 1 <commit-sha>

# 3. Test that other PRs still work
./scripts/smoke_test.sh

# 4. Push if tests pass
git push origin main
```

### Full Rollback (Last Resort)

If multiple issues or data corruption:

```bash
# 1. Reset to backup branch
git reset --hard backup/pre-pr-merge-$(date +%Y%m%d)

# 2. Force push (DANGER - coordinate with team)
git push --force origin main

# 3. Restore database from backup
./scripts/restore_backup.sh <backup-file>

# 4. Restart all services
docker-compose down
docker-compose up -d

# 5. Wait for health
sleep 30
./scripts/docker-health-check.sh
```

### Post-Rollback Actions

- [ ] Notify team of rollback
- [ ] Document what went wrong in incident log
- [ ] Update PRs with rollback notes
- [ ] Plan remediation (rebase, fix conflicts, re-test)
- [ ] Schedule new merge window

---

## Troubleshooting

### Common Issues

#### Issue: Merge conflicts in staff_fines.py

**Cause**: PR #665 deletes `staff_fines.py`, PR #655 refactors it

**Solution**:
```bash
# Accept deletion from #665
git rm backend/app/api/v1/staff_fines.py
git commit
```

#### Issue: Docker services unhealthy after merge

**Symptoms**:
- Backend health check fails
- Database connection errors
- 502 Bad Gateway from nginx

**Solution**:
```bash
# 1. Check logs
docker logs lsc-backend --tail 50
docker logs lsc-database --tail 50

# 2. Restart services
docker-compose restart backend

# 3. If persistent, rebuild
docker-compose down
docker-compose up -d --build

# 4. Check migrations
docker exec lsc-backend alembic current
docker exec lsc-backend alembic upgrade head
```

#### Issue: Import errors after merge

**Symptoms**:
- `ModuleNotFoundError` in logs
- API endpoints return 500 errors

**Solution**:
```bash
# 1. Verify Python environment
docker exec lsc-backend pip list | grep sqlalchemy

# 2. Check model imports
docker exec lsc-backend python -c "from app.models import *"

# 3. If errors, rebuild container
docker-compose build backend --no-cache
docker-compose up -d backend
```

#### Issue: Tests failing after merge

**Solution**:
```bash
# 1. Run tests in isolation
docker exec lsc-backend pytest tests/unit/test_circulation.py -v

# 2. Check for missing fixtures
docker exec lsc-backend pytest --fixtures | grep -A5 "db"

# 3. Reset test database
docker exec lsc-backend pytest --create-db

# 4. If persistent, revert PR and investigate
```

### Emergency Contacts

- **DevOps Lead**: [Contact info]
- **Backend Lead**: [Contact info]
- **On-Call Engineer**: [Pager duty link]

### Escalation Path

1. **Level 1**: Try rollback procedures
2. **Level 2**: Contact backend lead
3. **Level 3**: Engage on-call engineer
4. **Level 4**: Full incident response team

---

## Appendix

### Script Locations

```
/opt/lsc/scripts/
├── pr-conflict-analyzer.sh    # Analyze PRs for conflicts
├── pr-merge-workflow.sh       # Automated merge with validation
├── docker-health-check.sh     # Comprehensive health verification
└── smoke_test.sh              # Production smoke tests
```

### Log Locations

```
/opt/lsc/logs/
├── pr-merge/                  # Merge workflow logs
│   ├── merge_YYYYMMDD_HHMMSS.log
│   └── merge_report_PR###_YYYYMMDD_HHMMSS.md
├── backend.log                # Backend application logs
└── docker/                    # Docker service logs
```

### Useful Commands

```bash
# View recent merges
git log --oneline --merges -10

# Check Docker resource usage
docker stats --no-stream

# View backend logs in real-time
docker logs -f lsc-backend

# Run specific test suite
docker exec lsc-backend pytest tests/integration/ -v

# Export Docker logs for analysis
docker-compose logs > /tmp/docker-logs-$(date +%Y%m%d).txt

# Check database connection pool
docker exec lsc-database psql -U lsc -d lsc_library -c "SELECT * FROM pg_stat_activity;"
```

---

## Success Criteria

✅ All 5 PRs merged successfully
✅ No merge conflicts remaining
✅ All Docker services healthy
✅ Smoke tests passing
✅ No errors in application logs
✅ Database migrations applied
✅ API endpoints responding correctly
✅ Frontend loading without errors

---

**Last Updated**: 2026-02-13
**Version**: 1.0
**Maintained By**: DevOps Team
