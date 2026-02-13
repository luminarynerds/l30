# PR Merge Quick Reference Checklist

Quick reference for merging PRs #667, #666, #665, #657, #655

## Pre-Merge Setup (5 minutes)

```bash
# 1. Navigate to project
cd /opt/lsc

# 2. Update main branch
git checkout main && git pull origin main

# 3. Create backup
git branch backup/pre-merge-$(date +%Y%m%d)

# 4. Verify Docker
docker ps

# 5. Run conflict analysis
./scripts/pr-conflict-analyzer.sh 667 666 665 657 655
```

**Checklist:**
- [ ] On main branch
- [ ] Backup created
- [ ] Docker services running
- [ ] No uncommitted changes
- [ ] Conflict analysis reviewed

---

## Option 1: Fully Automated (Recommended)

**Time:** ~20 minutes
**Risk:** Low (automated rollback on failure)

```bash
# Dry run first (safe)
./scripts/merge-all-prs.sh --dry-run

# Actual merge
./scripts/merge-all-prs.sh
```

**What it does:**
- ✅ Merges all 5 PRs in optimal order
- ✅ Runs health checks after each merge
- ✅ Runs smoke tests
- ✅ Auto-rollback on failure
- ✅ Generates detailed report

---

## Option 2: Semi-Automated (More Control)

**Time:** ~30 minutes
**Risk:** Low (manual control at each step)

```bash
# Merge each PR individually with validation
for PR in 657 666 667 665 655; do
    echo "=== Merging PR #$PR ==="
    ./scripts/pr-merge-workflow.sh $PR
    ./scripts/docker-health-check.sh
    read -p "Continue to next PR? (y/N) " response
    [[ "$response" =~ ^[Yy]$ ]] || break
done
```

**Checkpoints:**
- [ ] PR #657 merged → Health check passed
- [ ] PR #666 merged → Health check passed
- [ ] PR #667 merged → Health check passed
- [ ] PR #665 merged → Health check passed
- [ ] PR #655 merged → Health check passed (may need manual conflict resolution)

---

## Option 3: Manual (Full Control)

**Time:** ~45 minutes
**Risk:** Medium (requires manual validation)

### PR #657 (Repo Hygiene)
```bash
gh pr merge 657 --squash
git pull origin main
./scripts/docker-health-check.sh
```

### PR #666 (Language Updates)
```bash
gh pr merge 666 --squash
git pull origin main
./scripts/docker-health-check.sh
```

### PR #667 (Circulation Fixes)
```bash
gh pr merge 667 --squash
git pull origin main
./scripts/docker-health-check.sh
```

### PR #665 (Fines Consolidation)
```bash
gh pr merge 665 --squash
git pull origin main
./scripts/docker-health-check.sh
```

### PR #655 (Refactor Helpers) - Conflicts Expected
```bash
# Fetch branch
git fetch origin claude/refactor-fetch-or-404-helper-YFMfz:pr-655

# Attempt merge
git merge pr-655

# Resolve conflict (staff_fines.py was deleted in #665)
git rm backend/app/api/v1/staff_fines.py

# Complete merge
git commit -m "Merge PR #655: Consolidate get_or_404 helpers

Resolved conflicts: staff_fines.py removed by PR #665

🤖 Generated with Claude Code"

# Validate
./scripts/docker-health-check.sh
./scripts/smoke_test.sh
```

---

## Post-Merge Validation (5 minutes)

```bash
# 1. Comprehensive health check
./scripts/docker-health-check.sh --verbose

# 2. Smoke tests
./scripts/smoke_test.sh

# 3. Check logs for errors
docker logs lsc-backend --tail 50 | grep -i error

# 4. Test critical endpoints
curl http://localhost:8000/health
curl http://localhost:8000/api/v1/auth/status
curl http://localhost:8000/docs

# 5. Verify database
docker exec lsc-database psql -U lsc -d lsc_library -c "SELECT version();"
```

**Validation Checklist:**
- [ ] All containers healthy
- [ ] Health endpoint responding (200 OK)
- [ ] No errors in backend logs
- [ ] API docs accessible
- [ ] Database accepting connections
- [ ] Frontend loading correctly

---

## If Something Goes Wrong

### Immediate Rollback
```bash
# Revert last merge
git revert -m 1 HEAD
git push origin main
docker-compose restart

# Verify health
./scripts/docker-health-check.sh
```

### Full Rollback
```bash
# Reset to backup
git reset --hard backup/pre-merge-$(date +%Y%m%d)
git push --force origin main  # COORDINATE WITH TEAM FIRST

# Restart services
docker-compose down && docker-compose up -d

# Wait for health
sleep 30 && ./scripts/docker-health-check.sh
```

### Get Help
```bash
# View detailed logs
less /opt/lsc/logs/pr-merge/batch_merge_*.log

# Check merge report
less /opt/lsc/logs/pr-merge/batch_merge_report_*.md

# View troubleshooting guide
less /opt/lsc/docs/operations/PR_MERGE_WORKFLOW_GUIDE.md
```

---

## Success Criteria

After all merges complete:

✅ **Services:**
- Database container healthy
- Redis container healthy
- Backend container healthy
- Frontend container serving
- Nginx routing correctly

✅ **Functionality:**
- Health endpoint responding
- API docs accessible
- Authentication working
- No critical errors in logs

✅ **Tests:**
- Smoke tests passing
- Docker health checks passing
- Manual endpoint tests successful

✅ **Documentation:**
- Merge logs generated
- Batch report created
- No outstanding conflicts

---

## Quick Commands Reference

```bash
# Status checks
git status                                  # Git working tree status
docker ps                                   # Container status
gh pr list                                  # Open PRs

# Health checks
./scripts/docker-health-check.sh           # Full health check
curl http://localhost:8000/health          # Backend health
docker logs lsc-backend --tail 50          # Recent logs

# Merge operations
./scripts/merge-all-prs.sh --dry-run       # Test merge workflow
./scripts/pr-merge-workflow.sh <PR>        # Merge single PR
gh pr merge <PR> --squash                  # Manual merge

# Analysis
./scripts/pr-conflict-analyzer.sh <PRs>    # Conflict analysis
git log --oneline --merges -10             # Recent merges

# Rollback
git revert -m 1 HEAD                       # Revert last merge
git reset --hard backup/pre-merge-*        # Full rollback

# Testing
./scripts/smoke_test.sh                    # Smoke tests
docker exec lsc-backend pytest -v          # Backend tests
```

---

## Estimated Timeline

| Phase | Time | Cumulative |
|-------|------|------------|
| Pre-merge setup | 5 min | 5 min |
| PR #657 merge + validate | 3 min | 8 min |
| PR #666 merge + validate | 3 min | 11 min |
| PR #667 merge + validate | 3 min | 14 min |
| PR #665 merge + validate | 3 min | 17 min |
| PR #655 merge + resolve conflicts | 5 min | 22 min |
| Final validation | 5 min | 27 min |
| **Total** | **~30 minutes** | |

*Add 15 minutes for manual option*

---

## Emergency Contacts

- **DevOps Lead**: [Contact]
- **Backend Lead**: [Contact]
- **On-Call**: [Pager Duty]

---

**Last Updated**: 2026-02-13
**Version**: 1.0
