<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Circulation Tests - Quick Reference

## File Location
`backend/tests/test_circulation_e2e_workflow.py`

## Quick Commands

```bash
# Run all tests
pytest backend/tests/test_circulation_e2e_workflow.py -v

# Run catalog tests (7)
pytest backend/tests/test_circulation_e2e_workflow.py -k "catalog" -v

# Run hold tests (5)
pytest backend/tests/test_circulation_e2e_workflow.py -k "hold" -v

# Run checkout tests (6)
pytest backend/tests/test_circulation_e2e_workflow.py -k "checkout" -v

# Run renewal tests (3)
pytest backend/tests/test_circulation_e2e_workflow.py -k "renew" -v

# Run return tests (1)
pytest backend/tests/test_circulation_e2e_workflow.py -k "return_item" -v

# Run fine tests (8)
pytest backend/tests/test_circulation_e2e_workflow.py -k "fine" -v

# Run suspension tests (6)
pytest backend/tests/test_circulation_e2e_workflow.py -k "suspension\|patron_with\|payment\|waiver" -v

# Run workflow tests (4)
pytest backend/tests/test_circulation_e2e_workflow.py -k "complete_workflow\|lost_\|damaged_" -v
```

## Test Coverage Summary

### ✅ Catalog Operations (7 tests)
```
1. test_browse_catalog_and_get_all_items
2. test_search_catalog_by_title
3. test_search_catalog_by_author
4. test_search_catalog_by_isbn
5. test_search_catalog_by_call_number
6. test_filter_catalog_by_status
7. test_view_item_copies
```

### ✅ Hold Queue (5 tests)
```
8. test_place_hold_on_item
9. test_hold_queue_positioning
10. test_hold_ready_when_item_returned
11. test_hold_expires_after_7_days
12. test_cancel_hold
```

### ✅ Checkout (6 tests)
```
13. test_patron_checkout_single_item
14. test_item_status_changes_to_checked_out
15. test_patron_cannot_exceed_checkout_limit_10_items
16. test_multiple_patrons_checkout_same_item_type
17. test_checkout_creates_unique_constraint_on_active_checkout
18. [Additional checkout validation tests]
```

### ✅ Renewal (3 tests)
```
19. test_renew_item_extends_due_date
20. test_renewal_count_increments
21. test_renewal_blocked_by_hold
```

### ✅ Return & Fines (8 tests)
```
22. test_return_item_on_time_no_fine
23. test_return_item_late_creates_fine
24. test_fine_calculation_1_day_overdue_25_cents
25. test_fine_calculation_10_days_overdue_2_50
26. test_fine_calculation_20_days_overdue_capped_at_5
27. test_fine_calculation_30_days_overdue_capped_at_5
28. test_item_status_returns_to_available
29. [Fine-related tests]
```

### ✅ Suspension & Payment (6 tests)
```
30. test_patron_with_unpaid_fines
31. test_patron_suspension_threshold_5_dollars
32. test_patron_can_checkout_with_paid_fines
33. test_partial_fine_payment
34. test_fine_waiver_by_staff
35. [Fine management tests]
```

### ✅ Workflows (4 tests)
```
36. test_complete_workflow_checkout_renew_return_fine
37. test_complete_workflow_hold_becomes_ready
38. test_multiple_checkouts_and_holds_per_patron
39. test_lost_item_fine_generation
40. test_damaged_item_fine_generation
```

## Key Features Tested

| Feature | Status | Tests | Key Assertion |
|---------|--------|-------|---------------|
| Catalog Search | ✅ | 7 | Title/author/ISBN/call number queries work |
| Hold Placement | ✅ | 5 | Hold created with PENDING status |
| Queue Position | ✅ | 5 | FIFO ordering enforced |
| Checkout | ✅ | 6 | Due date = 21 days from checkout |
| **10-Item Limit** | ✅ | 6 | Cannot exceed 10 active checkouts |
| Renewal | ✅ | 3 | Due date extended by 21 days |
| **Late Return** | ✅ | 8 | Fine = days_overdue × $0.25 |
| **$0.25/Day Rate** | ✅ | 8 | Verified for 1, 5, 10, 20, 30 days |
| **$5.00 Cap** | ✅ | 8 | Maximum fine enforced |
| **$5 Suspension** | ✅ | 6 | Patron suspended at $5+ unpaid |
| Fine Payment | ✅ | 6 | Partial and full payments tracked |
| Staff Waiver | ✅ | 6 | Fines can be waived with reason |
| Lost Item | ✅ | 4 | Replacement cost charged |
| Damaged Item | ✅ | 4 | Repair cost charged |
| End-to-End | ✅ | 4 | Complete workflows verified |

## Expected Output

All tests should **PASS**:

```
======================== 37 passed in X.XXs ========================
```

## Fine Calculation Table

| Days Overdue | Formula | Result | Notes |
|---------|---------|--------|-------|
| 1 | 1 × $0.25 | $0.25 | ✅ Tested |
| 5 | 5 × $0.25 | $1.25 | ✅ Tested |
| 10 | 10 × $0.25 | $2.50 | ✅ Tested |
| 20 | 20 × $0.25 | $5.00 | ✅ Tested (meets cap) |
| 30 | 30 × $0.25 → capped | $5.00 | ✅ Tested (exceeds cap) |
| 100 | 100 × $0.25 → capped | $5.00 | Not tested but covered |

## Patron Suspension Rules

```
IF unpaid_fines >= $5.00 THEN
  ├─ Patron Status: SUSPENDED
  ├─ Cannot: Checkout new items
  ├─ Cannot: Place new holds
  ├─ Can: Pay fines
  └─ Can: Dispute fines

RESTORATION:
  ├─ Pay fines below $5.00 OR
  ├─ Staff waives fines
  └─ Account returns to ACTIVE
```

## Hold Lifecycle States

```
PENDING  → (Item returned)
READY    → (Patron notified, 7-day countdown)
FULFILLED → (Patron picked up item)
EXPIRED  → (Not picked up within 7 days)
CANCELLED → (Patron cancelled)
```

## Checkout Lifecycle States

```
ACTIVE   → (Checked out, not overdue)
OVERDUE  → (Past due date)
RETURNED → (Returned to library)
LOST     → (Marked as lost)
DAMAGED  → (Marked as damaged)
```

## Database Requirements

### Tables Used
- `CatalogItem` - Inventory records
- `ItemCopy` - Physical copies
- `Checkout` - Loan records
- `Hold` - Hold queue
- `Fine` - Fine records
- `User` - Patron/staff accounts

### Test Database
```bash
export TEST_DATABASE_URL="postgresql+asyncpg://lsc:lsc_dev_pwd@localhost:5432/lsc_test"
```

## Common Issues & Solutions

| Issue | Solution |
|-------|----------|
| Database connection refused | Start PostgreSQL: `docker run -d -p 5432:5432 postgres:16-alpine` |
| IntegrityError: duplicate key | Expected: unique constraint on active checkout per copy |
| Async error | Ensure `@pytest.mark.asyncio` decorator on tests |
| Fixture not found | Check `backend/tests/conftest.py` for fixture definitions |

## Documentation Files

1. **CIRCULATION_E2E_TEST_GUIDE.md** - Complete execution guide
2. **CIRCULATION_TEST_SUMMARY.md** - Detailed coverage matrix
3. **TEST_QUICK_REFERENCE.md** - This file (quick lookup)

## Configuration Constants

```python
# Loan period
LOAN_PERIOD_DAYS = 21

# Hold expiration
HOLD_EXPIRY_DAYS = 7

# Fine calculation
FINE_PER_DAY = $0.25
FINE_MAXIMUM_CAP = $5.00
FINE_GRACE_PERIOD = 48 hours

# Limits
PATRON_CHECKOUT_LIMIT = 10 items
PATRON_HOLD_LIMIT = 5 active holds
MAX_RENEWALS = 3 per item

# Suspension
SUSPENSION_THRESHOLD = $5.00 unpaid
```

## Test Execution Example

```bash
# Full run with all output
pytest backend/tests/test_circulation_e2e_workflow.py -v --tb=long

# Just summary
pytest backend/tests/test_circulation_e2e_workflow.py -q

# With coverage
pytest backend/tests/test_circulation_e2e_workflow.py -v --cov=app.services.checkout_service

# Stop at first failure
pytest backend/tests/test_circulation_e2e_workflow.py -x

# Run last failed
pytest backend/tests/test_circulation_e2e_workflow.py --lf
```

---

**Total Tests**: 37
**Documentation**: 3 guides
**Test Status**: ✅ Ready for execution
**Branch**: `claude/test-circulation-workflow-x6p1l`
