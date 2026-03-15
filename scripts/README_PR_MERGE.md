# PR Merge Automation Scripts

Automated tooling for safely merging multiple conflicting PRs with validation and rollback capabilities.

## Scripts Overview

### 1. `pr-conflict-analyzer.sh`
**Purpose**: Analyze multiple PRs to identify conflicts and recommend merge order

**Usage**:
```bash
./pr-conflict-analyzer.sh 667 666 665 657 655
```

**Output**:
- Console report with conflict matrix
- JSON report: `pr_conflict_analysis_YYYYMMDD_HHMMSS.json`
- Recommended merge sequence
- PR categorization by type

**Features**:
- Detects overlapping file changes
- Calculates conflict scores between PR pairs
- Categorizes PRs (models, API, tests, docs, etc.)
- Identifies independent vs dependent PRs

---

### 2. `pr-merge-workflow.sh`
**Purpose**: Merge a single PR with comprehensive validation

**Usage**:
```bash
# Normal merge
./pr-merge-workflow.sh 667

# Dry run (test without merging)
./pr-merge-workflow.sh 667 --dry-run

# Skip smoke tests
./pr-merge-workflow.sh 667 --skip-tests
```

**What it does**:
1. Pre-flight checks (git, gh CLI, Docker)
2. Creates backup branch
3. Detects merge conflicts
4. Runs pre-merge validation
5. Merges PR via GitHub CLI
6. Runs Docker health checks
7. Runs smoke tests
8. Generates merge report

**Output**:
- Log file: `logs/pr-merge/merge_YYYYMMDD_HHMMSS.log`
- Report: `logs/pr-merge/merge_report_PR###_YYYYMMDD_HHMMSS.md`

---

### 3. `docker-health-check.sh`
**Purpose**: Comprehensive Docker service health verification

**Usage**:
```bash
# Standard check
./docker-health-check.sh

# Verbose mode
./docker-health-check.sh --verbose

# Custom timeout
./docker-health-check.sh --timeout 180
```

**Checks performed**:
- ✓ Database container health and connectivity
- ✓ Redis container health and PING response
- ✓ Backend container health and API endpoints
- ✓ Frontend container serving content
- ✓ Nginx configuration validity
- ✓ End-to-end request flow
- ✓ Resource usage monitoring

**Exit codes**:
- 0: All services healthy
- 1: One or more services unhealthy
- 2: Services not running

---

### 4. `merge-all-prs.sh`
**Purpose**: Orchestrate merging all 5 PRs in optimal sequence

**Usage**:
```bash
# Full automated merge
./merge-all-prs.sh

# Dry run (recommended first)
./merge-all-prs.sh --dry-run

# Skip tests (faster, less safe)
./merge-all-prs.sh --skip-tests
```

**Merge sequence**:
1. PR #657 (repo hygiene) - 38 files, no conflicts
2. PR #666 (language) - 13 files, no conflicts
3. PR #667 (circulation) - 5 files, no conflicts
4. PR #665 (fines API) - 4 files, sets up for #655
5. PR #655 (refactor) - 200+ files, conflicts resolved

**Features**:
- Automated conflict resolution for known issues
- Health check after each merge
- Pause between merges for stability
- Interactive prompts on failures
- Comprehensive batch report generation
- Automatic rollback on critical failures

---

### 5. `smoke_test.sh`
**Purpose**: Production smoke test suite

**Usage**:
```bash
./smoke_test.sh
```

**Tests run**:
- Backend service health
- Database connectivity
- Critical API endpoints
- Scheduler registration
- Database migrations
- Fine calculation logic
- Hold expiration logic
- Configuration verification
- Response schemas
- Error log analysis
- Connection pool health

---

## Quick Start

### First-Time Setup
```bash
cd /opt/l30

# Make all scripts executable
chmod +x scripts/pr-*.sh scripts/docker-*.sh scripts/merge-*.sh

# Verify prerequisites
gh --version
docker --version
git --version

# Authenticate with GitHub
gh auth login
```

### Recommended Workflow

**1. Analyze conflicts** (30 seconds)
```bash
./scripts/pr-conflict-analyzer.sh 667 666 665 657 655
```

**2. Test merge workflow** (2 minutes)
```bash
./scripts/merge-all-prs.sh --dry-run
```

**3. Execute actual merge** (25 minutes)
```bash
./scripts/merge-all-prs.sh
```

**4. Monitor and validate** (5 minutes)
```bash
./scripts/docker-health-check.sh --verbose
tail -f logs/backend.log
```

---

## Merge Sequence Rationale

### Why this order?

**657 → 666 → 667 → 665 → 655**

1. **#657 first** (Repo hygiene)
   - Pure file moves/cleanup
   - No code logic changes
   - Zero risk
   - Cleans up workspace for remaining PRs

2. **#666 second** (Language updates)
   - Text-only changes
   - No functional changes
   - Spreads across multiple files but no conflicts
   - Low risk

3. **#667 third** (Circulation fixes)
   - Model changes
   - Independent of API refactors
   - Small scope (5 files)
   - Medium-low risk

4. **#665 fourth** (Fines consolidation)
   - Deletes `staff_fines.py`
   - Must merge before #655 which tries to refactor same file
   - Sets up clean state for #655
   - Medium risk (conflicts with #655)

5. **#655 last** (Refactor helpers)
   - Largest PR (200+ files)
   - Conflicts with #665 resolved by merging #665 first
   - Touches many files but predictable changes
   - Medium risk (conflicts expected but manageable)

### Conflict Resolution Strategy

**Known conflict**: `backend/app/api/v1/staff_fines.py`
- **Cause**: #665 deletes it (duplicate), #655 refactors it
- **Resolution**: Merge #665 first → #655 auto-resolves as deletion
- **Manual step**: `git rm backend/app/api/v1/staff_fines.py`

---

## Error Handling

### Common Scenarios

**Scenario 1: Merge conflict**
```bash
# Abort merge
git merge --abort

# Analyze conflict
git diff --name-only origin/<branch> main

# Resolve manually or skip PR
```

**Scenario 2: Health check fails**
```bash
# View logs
docker logs lsc-backend --tail 50

# Restart service
docker-compose restart backend

# If persistent, rollback
git revert -m 1 HEAD
```

**Scenario 3: Smoke tests fail**
```bash
# Check specific failure
./scripts/smoke_test.sh 2>&1 | grep FAIL

# Run tests manually
docker exec lsc-backend pytest tests/

# Rollback if critical
git revert -m 1 HEAD
```

---

## Log Management

### Log Locations
```
/opt/l30/logs/
├── pr-merge/
│   ├── merge_20260213_123045.log
│   ├── merge_report_PR667_20260213_123045.md
│   └── batch_merge_20260213_130000.log
├── backend.log
└── docker/
```

### Viewing Logs
```bash
# Latest merge log
ls -t logs/pr-merge/merge_*.log | head -1 | xargs less

# Follow backend logs
tail -f logs/backend.log

# Search for errors
grep -i error logs/pr-merge/*.log
```

---

## Testing

### Test the Scripts

**Test conflict analyzer**:
```bash
./scripts/pr-conflict-analyzer.sh 667 666
# Should show no conflicts between these two
```

**Test merge workflow (dry run)**:
```bash
./scripts/pr-merge-workflow.sh 657 --dry-run
# Should detect no conflicts, simulate merge
```

**Test health check**:
```bash
./scripts/docker-health-check.sh --verbose
# Should verify all services
```

---

## Performance Metrics

### Expected Timings

| Operation | Time |
|-----------|------|
| Conflict analysis | 30s |
| Single PR merge | 3-5 min |
| Health check | 30-60s |
| Smoke tests | 2-3 min |
| Full batch merge | 25-30 min |

### Resource Usage

- **CPU**: <20% during merge operations
- **Memory**: <2GB total for all containers
- **Disk I/O**: Moderate during Docker health checks
- **Network**: Minimal (GitHub API calls only)

---

## Rollback Procedures

### Quick Rollback (Last Merge)
```bash
git revert -m 1 HEAD
git push origin main
docker-compose restart
```

### Full Rollback (All Merges)
```bash
git reset --hard backup/pre-merge-$(date +%Y%m%d)
git push --force origin main  # DANGER - coordinate first
docker-compose down && docker-compose up -d
```

### Selective Rollback (Specific PR)
```bash
# Find merge commit
git log --grep="PR #667" --oneline

# Revert that commit
git revert -m 1 <commit-sha>
git push origin main
```

---

## Monitoring & Observability

### Key Metrics to Watch

**During merge**:
- Git merge status
- Docker container health
- Backend logs for errors
- API response times

**After merge**:
- Error rates in logs
- Database query performance
- Memory/CPU usage
- API endpoint availability

### Monitoring Commands
```bash
# Watch health status
watch -n 5 './scripts/docker-health-check.sh'

# Monitor container stats
docker stats --no-stream

# Stream backend logs
docker logs -f lsc-backend | grep -i error

# Check API latency
time curl http://localhost:8000/health
```

---

## Best Practices

### Before Merging
- ✅ Run conflict analysis
- ✅ Test with --dry-run
- ✅ Create backup branch
- ✅ Ensure Docker is healthy
- ✅ Notify team of merge window

### During Merging
- ✅ Monitor logs continuously
- ✅ Run health checks after each PR
- ✅ Don't skip validation steps
- ✅ Pause if unexpected errors occur

### After Merging
- ✅ Run full smoke tests
- ✅ Monitor for 30 minutes
- ✅ Review all logs
- ✅ Update documentation
- ✅ Notify team of completion

---

## Troubleshooting

### Script Won't Run
```bash
# Check permissions
ls -la scripts/*.sh

# Make executable
chmod +x scripts/*.sh

# Check for DOS line endings
dos2unix scripts/*.sh
```

### GitHub CLI Issues
```bash
# Re-authenticate
gh auth logout
gh auth login

# Check status
gh auth status

# Test API access
gh pr list
```

### Docker Issues
```bash
# Restart Docker daemon
sudo systemctl restart docker

# Clean up
docker system prune -a

# Rebuild services
docker-compose build --no-cache
```

---

## Contributing

When modifying these scripts:

1. **Test thoroughly** with --dry-run
2. **Update documentation** in this README
3. **Add error handling** for new failure modes
4. **Maintain backward compatibility**
5. **Update version numbers** in script headers

---

## Support

- **Documentation**: `/opt/l30/docs/operations/PR_MERGE_WORKFLOW_GUIDE.md`
- **Quick Reference**: `/opt/l30/docs/operations/PR_MERGE_CHECKLIST.md`
- **Troubleshooting**: See workflow guide
- **Logs**: `/opt/l30/logs/pr-merge/`

---

**Version**: 1.0
**Last Updated**: 2026-02-13
**Maintained By**: DevOps Team
