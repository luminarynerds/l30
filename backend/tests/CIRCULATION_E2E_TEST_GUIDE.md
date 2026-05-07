<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Circulation End-to-End Workflow Test Guide

## Overview

This guide documents the comprehensive end-to-end circulation workflow tests for the LSC (Little Schitt Creek Library) system. These tests verify the complete lifecycle of library operations including catalog management, holds, checkouts, renewals, returns, and fine generation.

## Test Suite Location

**File**: `backend/tests/test_circulation_e2e_workflow.py`

**Total Tests**: 37 comprehensive test cases organized into 7 test suites

## Test Setup Requirements

### Prerequisites

1. **Python 3.11+**
2. **PostgreSQL Database** (test database)
3. **Python Dependencies** installed with dev extras:
   ```bash
   pip install -e "backend[dev]"
   ```

### Database Configuration

Tests use the `TEST_DATABASE_URL` environment variable (see `backend/tests/conftest.py`):

```bash
export TEST_DATABASE_URL="postgresql+asyncpg://lsc:lsc_dev_pwd@localhost:5432/lsc_test"
```

Default: `postgresql+asyncpg://lsc:lsc_dev_pwd@localhost:5432/lsc_test`

### Starting PostgreSQL for Testing

```bash
# Docker approach
docker run -d \
  --name lsc-test-db \
  -e POSTGRES_USER=lsc \
  -e POSTGRES_PASSWORD=lsc_dev_pwd \
  -e POSTGRES_DB=lsc_test \
  -p 5432:5432 \
  postgres:16-alpine

# Or use local PostgreSQL
createdb -U lsc lsc_test
```

## Running the Tests

### Run All Tests

```bash
pytest backend/tests/test_circulation_e2e_workflow.py -v
```

### Run with Coverage Report

```bash
pytest backend/tests/test_circulation_e2e_workflow.py -v --cov=app --cov-report=html
```

### Run Specific Test Suite

```bash
# Catalog browsing tests
pytest backend/tests/test_circulation_e2e_workflow.py -k "catalog" -v

# Hold operations tests
pytest backend/tests/test_circulation_e2e_workflow.py -k "hold" -v

# Checkout tests
pytest backend/tests/test_circulation_e2e_workflow.py -k "checkout" -v

# Fine tests
pytest backend/tests/test_circulation_e2e_workflow.py -k "fine" -v

# Renewal tests
pytest backend/tests/test_circulation_e2e_workflow.py -k "renew" -v

# Return tests
pytest backend/tests/test_circulation_e2e_workflow.py -k "return" -v
```

### Run with Detailed Output

```bash
pytest backend/tests/test_circulation_e2e_workflow.py -v --tb=long --capture=no
```

## Test Suite Structure

### Test Suite 1: Catalog Browsing and Search (7 tests)

Verifies library catalog operations:

| Test | Purpose | Scenarios |
|------|---------|-----------|
| `test_browse_catalog_and_get_all_items` | List all available items | Pagination, filtering |
| `test_search_catalog_by_title` | Search items by title | Partial matching |
| `test_search_catalog_by_author` | Search items by author | Author field query |
| `test_search_catalog_by_isbn` | Search items by ISBN | Exact ISBN matching |
| `test_search_catalog_by_call_number` | Search items by call number | Call number lookup |
| `test_filter_catalog_by_status` | Filter by item status | Available, checked out, on hold, lost |
| `test_view_item_copies` | View physical copies of item | Item-to-copy relationships, condition |

**Key Functionality Tested**:
- Database queries for catalog items
- Search filters and sorting
- Item status tracking
- Physical copy management

---

### Test Suite 2: Hold Placement and Queue Management (5 tests)

Verifies hold queue operations:

| Test | Purpose | Scenarios |
|------|---------|-----------|
| `test_place_hold_on_item` | Create hold for unavailable item | Initial hold creation |
| `test_hold_queue_positioning` | Queue positions for multiple holds | FIFO ordering, position increments |
| `test_hold_ready_when_item_returned` | Hold status transitions | Pending → Ready notification |
| `test_hold_expires_after_7_days` | Hold expiration | 7-day ready hold expiry |
| `test_cancel_hold` | Patron cancels hold | Hold cancellation workflow |

**Key Functionality Tested**:
- Hold creation and status management
- Queue position assignment
- Hold lifecycle (pending → ready → expired/fulfilled)
- Notification triggering
- Expiration enforcement (7-day default)

---

### Test Suite 3: Checkout Operations (6 tests)

Verifies patron checkout functionality:

| Test | Purpose | Scenarios |
|------|---------|-----------|
| `test_patron_checkout_single_item` | Basic checkout operation | Loan period assignment |
| `test_item_status_changes_to_checked_out` | Item status update | Available → Checked Out |
| `test_patron_cannot_exceed_checkout_limit_10_items` | Enforce checkout limits | Maximum 10 items for patrons |
| `test_multiple_patrons_checkout_same_item_type` | Multiple copies available | Copy-level tracking |
| `test_checkout_creates_unique_constraint_on_active_checkout` | Prevent duplicate active checkouts | Integrity constraints |

**Key Functionality Tested**:
- Checkout creation with due dates (21-day default)
- Item status transitions
- Checkout limit enforcement (10-item maximum)
- Multiple copies per catalog item
- Database constraints (unique active checkout per copy)

---

### Test Suite 4: Renewal Operations (3 tests)

Verifies item renewal functionality:

| Test | Purpose | Scenarios |
|------|---------|-----------|
| `test_renew_item_extends_due_date` | Extend checkout duration | Due date extension by 21 days |
| `test_renewal_count_increments` | Track renewal count | Multiple renewals per checkout |
| `test_renewal_blocked_by_hold` | Hold blocks renewals | Cannot renew if item has hold |

**Key Functionality Tested**:
- Due date extension (21-day periods)
- Renewal counter tracking
- Hold-based renewal blocking
- Renewal eligibility checks

---

### Test Suite 5: Return and Fine Generation (8 tests)

Verifies return processing and fine calculation:

| Test | Purpose | Scenarios |
|------|---------|-----------|
| `test_return_item_on_time_no_fine` | No fine for timely return | On-time return processing |
| `test_return_item_late_creates_fine` | Fine creation for late return | Fine amount calculation |
| `test_fine_calculation_1_day_overdue_25_cents` | 1 day = $0.25 | Daily rate calculation |
| `test_fine_calculation_10_days_overdue_2_50` | 10 days = $2.50 | Extended overdue calculation |
| `test_fine_calculation_20_days_overdue_capped_at_5` | Cap at $5.00 maximum | Maximum fine enforcement |
| `test_fine_calculation_30_days_overdue_capped_at_5` | 30 days still capped at $5.00 | Cap prevents unbounded growth |
| `test_item_status_returns_to_available` | Item available after return | Inventory status update |

**Key Functionality Tested**:
- Return processing
- Fine calculation at $0.25/day
- Maximum fine cap ($5.00)
- Item status transitions (Checked Out → Available)
- Grace period handling (48-hour default)

---

### Test Suite 6: Patron Suspension and Fine Thresholds (6 tests)

Verifies fine management and patron account restrictions:

| Test | Purpose | Scenarios |
|------|---------|-----------|
| `test_patron_with_unpaid_fines` | Track unpaid fines | Multiple fine aggregation |
| `test_patron_suspension_threshold_5_dollars` | Suspend at $5.00+ unpaid | Account suspension triggers |
| `test_patron_can_checkout_with_paid_fines` | Checkout after payment | Fine clearance and restoration |
| `test_partial_fine_payment` | Pay fine in installments | Payment plan support |
| `test_fine_waiver_by_staff` | Staff waive fines | Administrative override |

**Key Functionality Tested**:
- Fine status tracking (unpaid, paid, partial, waived)
- Fine aggregation per patron
- Suspension threshold enforcement ($5.00)
- Payment processing and balance tracking
- Staff waiver authority
- Fine payment history

---

### Test Suite 7: Edge Cases and Complete Workflows (4 tests)

Verifies comprehensive scenarios and edge cases:

| Test | Purpose | Scenarios |
|------|---------|-----------|
| `test_complete_workflow_checkout_renew_return_fine` | Full lifecycle flow | Checkout → Renew → Late Return → Fine |
| `test_complete_workflow_hold_becomes_ready` | Hold fulfillment flow | Item Return → Hold Ready → Pickup |
| `test_multiple_checkouts_and_holds_per_patron` | Concurrent operations | 3 checkouts + 2 holds per patron |
| `test_lost_item_fine_generation` | Lost item processing | Replacement cost fine |
| `test_damaged_item_fine_generation` | Damaged item processing | Repair cost fine |

**Key Functionality Tested**:
- Complete end-to-end workflows
- Concurrent checkout and hold management
- Lost/damaged item handling
- Complex state transitions

---

## Expected Test Results

When run against a properly configured test database, all 37 tests should **PASS**:

```
collected 37 items

test_circulation_e2e_workflow.py::test_browse_catalog_and_get_all_items PASSED [  2%]
test_circulation_e2e_workflow.py::test_search_catalog_by_title PASSED [  5%]
test_circulation_e2e_workflow.py::test_search_catalog_by_author PASSED [  8%]
... [31 more passing tests] ...
test_circulation_e2e_workflow.py::test_damaged_item_fine_generation PASSED [100%]

======================== 37 passed in X.XXs ========================
```

## Fine Policy Configuration

### Default Fine Policy ($0.25/day)

Used in tests: `daily_rate_fine_policy` fixture

```python
FinePolicy(
    name="Daily Rate Policy - $0.25/day",
    policy_type=FinePolicyType.daily_rate,
    fine_per_day=Decimal("0.25"),
    maximum_cap=Decimal("5.00"),
    grace_period_hours=0,
)
```

### Fine Calculation Examples

| Days Overdue | Calculation | Fine Amount | Notes |
|---------|-------------|-------------|-------|
| 1 | 1 × $0.25 | $0.25 | Minimum applies |
| 5 | 5 × $0.25 | $1.25 | Standard calculation |
| 10 | 10 × $0.25 | $2.50 | Halfway to cap |
| 20 | 20 × $0.25 = $5.00 | $5.00 | Meets cap exactly |
| 30 | 30 × $0.25 = $7.50 → capped | $5.00 | Capped at maximum |

## Circulation Configuration

### Default Loan Periods

- **Patrons**: 21 days
- **Children**: 14 days
- **Staff**: 30 days

### Limits and Constraints

- **Max Checkouts**: 10 items per patron
- **Max Holds**: 5 active holds per patron
- **Max Renewals**: 3 times per item (configurable)
- **Hold Expiry**: 7 days after ready notification

### Grace Periods

- **Overdue Grace**: 48 hours before fine calculation begins
- **Hold Notification**: 24 hours after item is marked ready

## Test Fixtures

### Database Fixtures

- `test_db`: Async database session with automatic cleanup
- `test_patron`: Standard patron user (PATRON role)
- `test_staff`: Staff user (STAFF role)
- `test_admin`: Admin user (ADMIN role)

### Catalog Fixtures

- `catalog_items`: 5 test catalog items
- `item_copies`: 2 copies per item (total 10 copies)
- `multiple_patrons`: 3 patron users for multi-user scenarios

### Policy Fixtures

- `daily_rate_fine_policy`: $0.25/day fine policy with $5.00 cap

## Common Test Patterns

### Database Assertions

```python
# Query verification
result = await test_db.execute(select(Checkout).filter(...))
checkouts = result.scalars().all()
assert len(checkouts) == expected_count
```

### Status Checks

```python
# Status verification
assert checkout.status == CheckoutStatus.active
assert hold.status == HoldStatus.pending
assert fine.status == FineStatus.unpaid
```

### Fine Calculations

```python
# Calculate and verify fine amounts
days_overdue = 10
expected_fine = Decimal("0.25") * days_overdue  # $2.50
assert fine.amount == expected_fine
```

## Troubleshooting

### Database Connection Error

```
ConnectionRefusedError: [Errno 111] Connect call failed ('127.0.0.1', 5432)
```

**Solution**: Start PostgreSQL:
```bash
docker run -d -p 5432:5432 postgres:16-alpine
```

### IntegrityError: Duplicate Key

```
IntegrityError: (psycopg2.errors.UniqueViolation) duplicate key value
```

**Cause**: Unique constraint on active checkouts. Each item copy can only have one active checkout.

**Solution**: Test ensures this properly with `test_checkout_creates_unique_constraint_on_active_checkout`

### Async Test Failures

```
RuntimeError: no running event loop
```

**Solution**: Ensure `pytest-asyncio` is installed and tests use `@pytest.mark.asyncio`

## Integration with CI/CD

### GitHub Actions Example

```yaml
- name: Run Circulation Tests
  run: |
    pytest backend/tests/test_circulation_e2e_workflow.py \
      -v \
      --cov=app \
      --cov-report=xml
```

### Pre-commit Hook

```bash
# Run tests before commit
pytest backend/tests/test_circulation_e2e_workflow.py -v --tb=short
```

## Test Maintenance

### Adding New Tests

1. Add test function to appropriate test suite section
2. Use existing fixtures (test_db, test_patron, catalog_items, etc.)
3. Follow naming convention: `test_<feature>_<scenario>`
4. Include docstring describing test purpose
5. Add to corresponding section in this guide

### Updating Fine Policy

If fine calculation changes:
1. Update `daily_rate_fine_policy` fixture
2. Update fine calculation tests
3. Update this guide's "Fine Policy Configuration" section

## Related Test Files

- `backend/tests/integration/test_circulation_endpoints.py` - API endpoint tests
- `backend/tests/integration/test_checkout_fine_workflow.py` - Fine workflow details
- `backend/tests/integration/test_checkout_return_flow.py` - Checkout/return details
- `backend/tests/unit/test_fine_calculation.py` - Fine calculation logic

## Contact & Support

For issues or questions about these tests:
1. Check the test docstrings for specific test scenarios
2. Review the Circulation Service documentation
3. Check GitHub issues: `circulation-tests` label
4. Submit test failures with full pytest output

---

**Last Updated**: 2026-02-03
**Test File**: `backend/tests/test_circulation_e2e_workflow.py`
**Total Test Cases**: 37
**Coverage Areas**: Catalog, Holds, Checkouts, Renewals, Returns, Fines, Patron Suspension
