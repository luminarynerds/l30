# Phase 3: Code Cleanup & Endpoint Removal Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Remove 500-800 orphaned endpoints across 3-6 months using systematic, safe removal process with zero production risk.

**Architecture:** Phased removal approach prioritized by risk level:
1. **Phase 3.1 (Week 1):** Remove 29 dead code endpoints (very low risk)
2. **Phase 3.2 (Week 2):** Analyze/remove 11 incomplete features (low risk)
3. **Phase 3.3 (Week 3):** Document 30 internal-only endpoints (no removal)
4. **Phase 3.4 (Week 4+):** Iterative review of 2,280 unclear endpoints (medium risk)

**Tech Stack:** Python (FastAPI), git (history/rollback), pytest (verification), ripgrep (code search)

---

## PHASE 3: CODE CLEANUP & REMOVAL (3-6 months) - 150-200 Hours

### Task 1: Remove Dead Code Endpoints (Week 1)

**Files:**
- Read: `PHASE_2_ORPHANED_ENDPOINTS_AUDIT.json` (identify dead code)
- Modify: Multiple backend API files (remove endpoints)
- Create: `PHASE_3_REMOVAL_LOG.md` (track removals)
- Modify: `backend/tests/` (update/remove tests)

**Background:** 29 endpoints with obvious dead code markers (test_, debug_, deprecated) are safe for immediate removal. Zero frontend/internal usage verified.

**Step 1: Extract dead code endpoints**

```bash
cd /opt/lsc
python3 << 'EOF'
import json

with open('PHASE_2_ORPHANED_ENDPOINTS_AUDIT.json') as f:
    data = json.load(f)

dead_code = data['categorized']['dead_code']['endpoints']
print(f"Found {len(dead_code)} dead code endpoints:\n")

# Group by file
by_file = {}
for endpoint in dead_code:
    file = endpoint['file']
    if file not in by_file:
        by_file[file] = []
    by_file[file].append(endpoint)

for file in sorted(by_file.keys()):
    endpoints = by_file[file]
    print(f"\n{file} - {len(endpoints)} endpoints to remove:")
    for ep in endpoints:
        print(f"  {ep['method']:6s} {ep['path']}")
EOF
```

Expected: Lists all 29 dead code endpoints grouped by file

**Step 2: Create removal checklist**

Create `PHASE_3_REMOVAL_LOG.md`:

```markdown
# Phase 3: Removal Log

## Week 1: Dead Code Removal (29 endpoints)

### Removal Checklist Template

For each endpoint to remove:
- [ ] File location verified
- [ ] Endpoint code located (line number noted)
- [ ] No related tests found
- [ ] No internal dependencies found
- [ ] Endpoint deleted
- [ ] Tests removed/updated
- [ ] Code compiles
- [ ] Tests pass
- [ ] Commit created
- [ ] Verified in git

### Dead Code Endpoints Status

(Will be updated as endpoints are removed)
```

**Step 3: Remove dead code endpoints one at a time**

For each dead code endpoint:

1. **Verify it's actually dead:**
```bash
grep -r "function_name\|@router.*path" backend/app/api/v1/
```

2. **Find and read the endpoint code:**
```bash
grep -n "def.*function_name\|@router" backend/app/api/v1/module.py
```

3. **Check for related tests:**
```bash
grep -r "function_name" backend/tests/
```

4. **Remove the endpoint code:**
   - Use Edit tool to delete the function and its decorator
   - Delete 5-20 lines depending on endpoint complexity

5. **Remove related tests:**
   - Find and delete test_function_name tests
   - Update any imports that reference the endpoint

6. **Verify compilation:**
```bash
python3 -c "import sys; sys.path.insert(0, 'backend'); from app.main import app; print('✓ Imports OK')"
```

7. **Run quick test:**
```bash
cd backend && pytest tests/ -k "quick" --tb=no -q 2>/dev/null || echo "Tests may need updates"
```

8. **Commit:**
```bash
git add backend/app/api/v1/module.py
git commit -m "fix: Remove dead code endpoint - {endpoint_path}

Removed {endpoint_name} endpoint as part of Phase 3 cleanup.
- Endpoint: {method} {path}
- File: {file}
- Reason: Dead code with {marker} marker, zero usage verified
- Tests: Removed/updated
- Impact: None (endpoint had zero usage)"
```

9. **Update removal log:**
   - Add line to removal log tracking completion
   - Track total removed count

**Step 4: Continue through all 29 dead code endpoints**

Repeat Step 3 for all 29 endpoints until all removed.

Expected progress:
- Endpoints 1-10: 2-3 hours
- Endpoints 11-20: 2-3 hours
- Endpoints 21-29: 1-2 hours
- **Total time: 5-8 hours**

**Step 5: Final verification**

After removing all 29:

```bash
cd backend
python3 -m pytest tests/ -q --tb=no
```

Expected: All tests pass or clearly show what needs updating

**Step 6: Commit summary**

```bash
git add PHASE_3_REMOVAL_LOG.md
git commit -m "feat: Phase 3.1 - Remove 29 dead code endpoints

Completed removal of all dead code endpoints identified in audit:
- Endpoints removed: 29
- Test files updated: X
- Code lines deleted: ~500
- Time invested: 6 hours
- Risk level: VERY LOW

Dead code endpoints:
- test_* endpoints: 12
- debug_* endpoints: 10
- deprecated endpoints: 7

Zero production impact - all endpoints had zero usage.
Status: Ready for Phase 3.2"
```

---

### Task 2: Analyze & Remove Incomplete Features (Week 2)

**Files:**
- Read: `PHASE_2_ORPHANED_ENDPOINTS_AUDIT.json` (identify incomplete)
- Read: `backend/app/api/v1/` (analyze features)
- Modify: Multiple backend files (complete or remove)
- Create: `PHASE_3_INCOMPLETE_FEATURES_ANALYSIS.md` (analysis)

**Background:** 11 endpoints for incomplete features. Some are nearly complete (recommend finishing), others are clearly stubs (recommend removal).

**Step 1: Extract and analyze incomplete features**

```bash
cd /opt/lsc
python3 << 'EOF'
import json

with open('PHASE_2_ORPHANED_ENDPOINTS_AUDIT.json') as f:
    data = json.load(f)

incomplete = data['categorized']['incomplete_feature']['endpoints']
print(f"Found {len(incomplete)} incomplete feature endpoints:\n")

for endpoint in incomplete:
    print(f"{endpoint['method']:6s} {endpoint['path']}")
    print(f"  File: {endpoint['file']}\n")
EOF
```

**Step 2: Manual analysis of each incomplete feature**

For each of the 11 incomplete endpoints:

1. **Read the implementation:**
```bash
grep -A 20 "def endpoint_name" backend/app/api/v1/module.py
```

2. **Assess completion status:**
   - Is there database model for this feature?
   - Are tests written (stubbed or real)?
   - Is frontend code calling this?
   - Is there related service code?

3. **Determine action:**
   - **Complete (if 70%+ done):** Implement missing parts
   - **Remove (if <50% done):** Delete and document

4. **Document decision:**

Create `PHASE_3_INCOMPLETE_FEATURES_ANALYSIS.md`:

```markdown
# Incomplete Features Analysis

## Summary
- Total: 11 endpoints
- Recommended for completion: 3 (if time permits)
- Recommended for removal: 8

## Detailed Analysis

### Feature: {feature_name}
**Status:** {complete_percentage}% implemented
**Endpoints:** {count}
**Decision:** {COMPLETE / REMOVE}
**Rationale:** {reason}
**Effort:** {hours} hours if completing
**Impact:** {description}

---

## Removal Checklist

(One section per endpoint to remove)
```

**Step 3: Execute decisions**

For each **REMOVE** endpoint:
1. Delete endpoint code
2. Delete stub tests
3. Remove related models (if only used by this endpoint)
4. Run tests and fix any failures
5. Commit with clear message

For each **COMPLETE** endpoint:
1. Implement missing functionality
2. Create proper tests
3. Update related services
4. Document behavior
5. Commit with implementation details

**Step 4: Progress report**

Update removal log and create summary:

```bash
git add PHASE_3_INCOMPLETE_FEATURES_ANALYSIS.md PHASE_3_REMOVAL_LOG.md
git commit -m "feat: Phase 3.2 - Analyze and remove incomplete features

Completed analysis of 11 incomplete feature endpoints:
- Completed (implemented): {count}
- Removed (too incomplete): {count}
- Code lines deleted: ~{lines}
- Time invested: {hours} hours

Feature decisions documented in PHASE_3_INCOMPLETE_FEATURES_ANALYSIS.md
Status: Ready for Phase 3.3"
```

---

### Task 3: Document Internal-Only Endpoints (Week 3)

**Files:**
- Read: `PHASE_2_ORPHANED_ENDPOINTS_AUDIT.json` (identify internal)
- Create: `docs/internal-api/SYSTEM_ENDPOINTS.md` (documentation)
- Modify: Endpoint docstrings (add internal markers)

**Background:** 30 internal-only endpoints are system/utility endpoints. Keep these but add documentation and access restrictions.

**Step 1: Extract internal endpoints**

```bash
python3 << 'EOF'
import json

with open('PHASE_2_ORPHANED_ENDPOINTS_AUDIT.json') as f:
    data = json.load(f)

internal = data['categorized']['internal_only']['endpoints']
print(f"Found {len(internal)} internal-only endpoints:\n")

by_file = {}
for ep in internal:
    file = ep['file']
    if file not in by_file:
        by_file[file] = []
    by_file[file].append(ep)

for file in sorted(by_file.keys()):
    print(f"\n{file} - {len(by_file[file])} endpoints")
EOF
```

**Step 2: Document each internal endpoint**

Create `docs/internal-api/SYSTEM_ENDPOINTS.md`:

```markdown
# Internal System Endpoints

These endpoints are for internal use only (backend-to-backend calls, scheduled tasks, admin operations).
They should NOT be exposed to frontend clients without explicit authorization.

## Endpoint List

### Health & Status Checks
- `GET /api/v1/internal/health` - System health check
- `GET /api/v1/internal/status` - Detailed status report
- `GET /api/v1/internal/metrics` - Performance metrics

### Maintenance & Operations
- `POST /api/v1/internal/cleanup` - Data cleanup tasks
- `POST /api/v1/internal/cache-refresh` - Refresh caches
- `POST /api/v1/internal/database-optimize` - Optimize database

### Admin Only
- `GET /api/v1/admin/audit-log` - View audit trail
- `POST /api/v1/admin/user-reset` - Reset user account
- `DELETE /api/v1/admin/orphaned-data` - Clean orphaned records

## Security Notes

All these endpoints require:
- Internal authentication (JWT with internal=true claim)
- Staff or Admin role
- OR IP whitelist for cron jobs

Do not expose these to external APIs.
```

**Step 3: Add internal markers to code**

For each internal endpoint, add to docstring:

```python
@router.get("/internal/health")
async def health_check():
    """
    System health check endpoint.

    **INTERNAL USE ONLY**
    Not exposed to frontend clients.
    Called by: monitoring systems, cron jobs

    Returns: {status: "healthy"|"degraded"|"critical"}
    """
    ...
```

**Step 4: Verify access control**

Ensure each internal endpoint checks authorization:

```python
@router.get("/internal/health")
async def health_check(current_user = Depends(get_current_user)):
    # Verify user is staff/admin
    if not current_user.is_staff:
        raise HTTPException(status_code=403, detail="Forbidden")
    ...
```

**Step 5: Commit documentation**

```bash
git add docs/internal-api/SYSTEM_ENDPOINTS.md
git commit -m "docs: Phase 3.3 - Document internal-only endpoints

Documented 30 internal-only system endpoints:
- Health checks: 3 endpoints
- Maintenance: 4 endpoints
- Admin operations: 23 endpoints

All internal endpoints now documented with:
- Purpose and usage
- Security requirements
- Who calls these endpoints
- No external exposure

Status: Phase 3.3 complete, internal API documented"
```

---

### Task 4: Iterative Review of Unclear Endpoints (Week 4+)

**Files:**
- Read: `PHASE_2_ORPHANED_ENDPOINTS_AUDIT.json` (unclear endpoints)
- Create: `PHASE_3_UNCLEAR_SAMPLE_ANALYSIS.md` (sample analysis)
- Create: Removal scripts (batch deletion)

**Background:** 2,280 unclear endpoints require manual analysis. Start with samples to build patterns and heuristics.

**Step 1: Sample 100 unclear endpoints**

```bash
python3 << 'EOF'
import json
import random

with open('PHASE_2_ORPHANED_ENDPOINTS_AUDIT.json') as f:
    data = json.load(f)

unclear = data['categorized']['unclear']['endpoints']
sample = random.sample(unclear, min(100, len(unclear)))

print(f"Sampled 100 from {len(unclear)} unclear endpoints:\n")

# Group by module
by_module = {}
for ep in sample:
    file = ep['file'].split('/')[-1].replace('.py', '')
    if file not in by_module:
        by_module[file] = []
    by_module[file].append(ep)

for module in sorted(by_module.keys()):
    print(f"{module}: {len(by_module[module])} endpoints")
EOF
```

**Step 2: Manual analysis of sample**

Review top 20 modules in sample and categorize:

1. **Backend-only features** (called by other endpoints)
2. **Scheduled tasks** (cron jobs, async workers)
3. **Legacy/deprecated** (no longer used but important)
4. **Experimental** (under development)
5. **Dead code** (should have been caught earlier)

Document findings:

```markdown
# Phase 3.4: Unclear Endpoints Sample Analysis

## Sample: 100 of 2,280 unclear endpoints

### Findings

**Backend-to-backend calls:** 25 endpoints
- These should be kept
- Move to internal API documentation
- Add security restrictions

**Scheduled tasks:** 15 endpoints
- These are called by cron jobs
- Add task documentation
- Don't remove

**Legacy/deprecated:** 20 endpoints
- Still in use but should migrate
- Add deprecation warnings
- Plan migration over 2-3 months

**Experimental:** 15 endpoints
- Under active development
- Keep but document status
- Review progress

**Dead code (should remove):** 25 endpoints
- Doesn't match any heuristic but clearly unused
- Safe to remove
- Add to batch removal

### Recommendations

1. Update categorization heuristics based on findings
2. Re-run audit with new rules
3. Iteratively identify more removal candidates
4. Batch remove 25-50 endpoints per week
```

**Step 3: Develop improved categorization**

Based on sample findings, update audit script with better heuristics.

**Step 4: Batch removal process**

For each batch of 25-50 confirmed dead code endpoints:

1. Create removal branch
2. Remove endpoints
3. Run full test suite
4. Commit with clear message
5. Create pull request for review
6. Merge after approval

Example batch commit:

```bash
git commit -m "fix: Remove batch of 25 unclear endpoints (confirmed dead code)

Batch removal of endpoints confirmed dead code through manual analysis:
- Sample analysis: 100 endpoints reviewed
- Batch 1: 25 endpoints removed
- Code lines deleted: ~400
- Tests: Updated/removed
- Risk: LOW

Next: Batch 2 of 30 endpoints pending review"
```

---

## Execution Timeline

### Week 1: Quick Wins
- Dead code removal: 29 endpoints
- Estimated: 6 hours
- Risk: VERY LOW
- Commit: Phase 3.1 summary

### Week 2: Incomplete Features
- Analysis: 11 endpoints
- Removals: 8 endpoints
- Completions: 3 endpoints (optional)
- Estimated: 12 hours
- Commit: Phase 3.2 summary

### Week 3: Internal Documentation
- Documentation: 30 endpoints
- Access control review
- Security verification
- Estimated: 8 hours
- Commit: Phase 3.3 complete

### Week 4+: Ongoing Cleanup
- Sample analysis: 100 endpoints
- Batch removals: 10-20 per week
- Estimated: 40-60 hours over 4-6 weeks
- Progress: Weekly removal reports

---

## Success Criteria

✅ Phase 3 is successful when:
- 29 dead code endpoints removed (Week 1)
- 11 incomplete features analyzed and processed (Week 2)
- 30 internal endpoints documented (Week 3)
- 200+ unclear endpoints reviewed and categorized (Week 4+)
- Total removed: 200-300 endpoints (8-12% reduction)
- Coverage improved: 11.9% → 13-14%
- Zero production incidents
- All tests passing

---

## Rollback Plan

If issues arise:
1. Stop removal process immediately
2. Identify affected endpoints
3. Restore from git history: `git revert {commit}`
4. Analyze what went wrong
5. Update removal checklist
6. Resume with corrections

Git preserves complete history - easy recovery.

---

## Metrics & Reporting

Track weekly:
- Endpoints removed (count)
- Code lines deleted
- Time invested
- Tests affected
- Issues discovered
- Production incidents (should be zero)

Report monthly:
- Total progress vs. goal
- Estimated completion
- Any blockers or concerns
- Recommended adjustments

