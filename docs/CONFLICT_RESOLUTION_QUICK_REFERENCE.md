# Quick Reference: PR #665 and #667 Conflict Resolution

## Conflict Summary

### PR #665: Staff Fines Consolidation
- **Conflicts**: 2 files
  - `backend/app/models/fine.py` - Design conflict (Enum types vs Strings)
  - `backend/app/api/v1/registry.py` - Import conflict

- **Root Causes**:
  - Fine model: Main uses String-based enums, PR uses Enum types (better design)
  - Registry: Main imports panic_alert/system_status, PR imports staff_fines

- **Decision**: Adopt PR #665's fine.py (superior type safety with Enums)

### PR #667: Hold Expiration Refactoring
- **Conflicts**: 2 files
  - `backend/app/models/circulation.py` - Schema conflict (relationship patterns + ForeignKey constraints)
  - `backend/tests/test_hold_expiration_scheduler.py` - Dependency conflict (import location)

- **Root Causes**:
  - Circulation: Main uses `back_populates`, PR uses `backref`; Main has `ondelete` constraints, PR doesn't
  - Tests: Main imports from `scheduler_service`, PR imports from `hold_service`

- **Decision**: Merge both versions, prefer main's relationship pattern + PR's service location

---

## Conflict Type Severity

| Conflict | Severity | Type | Effort |
|----------|----------|------|--------|
| PR #665: fine.py | MEDIUM | Semantic (design choice) | 15 min |
| PR #665: registry.py | LOW | Import (trivial) | 10 min |
| PR #667: circulation.py | MEDIUM | Structural (schemas) | 20 min |
| PR #667: tests | LOW | Logical (imports) | 15 min |

---

## Resolution Order (Do #665 first)

### Step 1: Resolve PR #665 (1.25 hours)

```bash
git fetch origin pull/665/head:pr-665-resolve
git checkout pr-665-resolve
git rebase main

# File 1: Accept PR #665's design (Enum-based with CASCADE)
git checkout --theirs backend/app/models/fine.py

# File 2: Merge imports (keep both panic_alert AND staff_fines)
# Edit backend/app/api/v1/registry.py to include:
#   panic_alert,
#   system_status,
#   staff_fines,  # ADD THIS

git add backend/app/models/fine.py backend/app/api/v1/registry.py
git rebase --continue
```

### Step 2: Resolve PR #667 (2 hours)

```bash
git fetch origin pull/667/head:pr-667-resolve
git checkout pr-667-resolve
git rebase main

# File 1: Merge circulation.py (keep main pattern + PR's expiry fields)
# - Use back_populates (not backref)
# - Keep ondelete="SET NULL" constraints from main
# - Include all Hold model fields from PR
# - Remove duplicate column definitions in Checkout

# File 2: Update test imports (use PR's service structure)
# Change: from app.services.schedulers import expire_old_holds
# To:     from app.services.hold_service import process_expired_holds
# Change: await expire_old_holds()
# To:     count = await process_expired_holds(test_db)

git add backend/app/models/circulation.py
git add backend/tests/test_hold_expiration_scheduler.py
git rebase --continue
```

---

## Key Design Decisions

### PR #665 Fine Model
**Adopt PR #665's Enum approach**:
- Provides type safety at database level
- Prevents invalid values in status/type/method fields
- Better for validation and audit trails
- Includes FinePolicy model for configurable fine calculation

### PR #667 Hold Expiration
**Merge both versions**:
- Keep main's `back_populates` relationship pattern (cleaner)
- Keep main's `ondelete="SET NULL"` constraints (audit-friendly)
- Merge PR's hold expiration fields (expires_at, reminder_sent_at)
- Move service to hold_service.py (PR's architecture)

---

## Files to Edit Manually

### PR #665
```
backend/app/models/fine.py          (accept PR version)
backend/app/api/v1/registry.py      (merge imports)
```

### PR #667
```
backend/app/models/circulation.py   (merge both versions)
backend/tests/test_hold_expiration_scheduler.py (update imports)
```

---

## Testing After Resolution

### PR #665
```bash
pytest backend/tests/test_fine_workflow_integration.py -v
pytest backend/tests/test_scheduler_fine_calculation.py -v
```

### PR #667
```bash
pytest backend/tests/test_hold_expiration_scheduler.py -v
pytest backend/tests/test_workflow_hold_lifecycle.py -v
```

### Integration
```bash
pytest backend/tests/test_checkout_workflow_integration.py -v
```

---

## Common Pitfalls to Avoid

1. **DO NOT** use `backref` in PR #667 - keep `back_populates`
2. **DO NOT** forget to add `staff_fines` to registry imports in PR #665
3. **DO NOT** remove duplicate columns from Checkout manually - let Git handle it
4. **DO NOT** mix import styles in test files (be consistent)
5. **DO NOT** skip running tests after resolution - they validate the merge

---

## Verify Conflicts Detected

Before starting, verify these conflicts exist:

```bash
# PR #665 conflicts
git fetch origin pull/665/head:pr-665-test
git checkout pr-665-test
git rebase main 2>&1 | grep -i conflict
# Expected: Merge conflict in backend/app/models/fine.py
# Expected: Merge conflict in backend/app/api/v1/registry.py

# PR #667 conflicts
git fetch origin pull/667/head:pr-667-test
git checkout pr-667-test
git rebase main 2>&1 | grep -i conflict
# Expected: Merge conflict in backend/app/models/circulation.py
# Expected: Merge conflict in backend/tests/test_hold_expiration_scheduler.py
```

---

## Time Estimates

| Task | Time |
|------|------|
| PR #665: Analysis + Resolution | 1.25 hours |
| PR #665: Testing | 0.5 hours |
| PR #667: Analysis + Resolution | 2.0 hours |
| PR #667: Testing | 1.0 hours |
| **Total** | **4.75 hours** |

---

## Resources

- Full resolution guide: `/opt/lsc/docs/PR_CONFLICT_RESOLUTION_GUIDE.md`
- This quick reference: `/opt/lsc/docs/CONFLICT_RESOLUTION_QUICK_REFERENCE.md`

## Troubleshooting

### "fatal: could not apply commit"
- Means conflicts remain unresolved
- Use `git status` to see which files need resolution
- Don't forget `git add` before `git rebase --continue`

### "CONFLICT (content)"
- Normal during rebase, expected behavior
- Edit files manually to resolve
- Stage the resolved files with `git add`

### Import errors during testing
- Check that service methods are actually exported
- Verify module paths match what PR changed
- Run `python -m pytest` not just `pytest`
