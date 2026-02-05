# Comprehensive Circulation Workflow Test Guide

## Overview

This document describes the complete end-to-end testing strategy for the LSC library circulation system. The circulation workflow encompasses browsing the catalog, placing holds, checking out items, renewing materials, returning items, managing fines, and patron suspension logic.

## Test File Location

**Primary Test File:** `backend/tests/integration/test_circulation_workflow_comprehensive.py`

**Supporting Test Files:**
- `backend/tests/integration/test_circulation_endpoints.py` - Existing endpoint tests
- `backend/tests/integration/test_checkout_fine_workflow.py` - Fine workflow integration tests
- `backend/tests/integration/test_checkout_return_flow.py` - Return flow tests
- `backend/tests/integration/test_staff_checkout_flow.py` - Staff operations tests
- `backend/tests/integration/test_circulation_edge_cases.py` - Edge case handling

## Test Scenarios Covered

### 1. Catalog Browsing and Search

#### Tests
- `test_search_catalog_by_title` - Patron searches for items by title
- `test_search_catalog_by_author` - Patron searches for items by author
- `test_browse_catalog_list` - Patron browses catalog with pagination
- `test_get_catalog_item_details` - Patron views detailed item information

#### Expected Behavior
- Search returns matching results
- Results include title, author, ISBN, publication year
- Pagination works correctly (skip/limit)
- Case-insensitive matching works
- Special characters are handled properly

### 2. Hold Placement and Queue Management

#### Tests
- `test_place_hold_on_checked_out_item` - Place hold on unavailable item
- `test_hold_becomes_ready_immediately_for_available_item` - Available item hold becomes "ready"
- `test_hold_queue_position` - Multiple holds maintain correct queue position

#### Expected Behavior
- Hold on checked-out item gets "pending" status with position
- Hold on available item gets "ready" status immediately
- Queue positions are sequential (1, 2, 3, etc.)
- Hold expiry is set correctly (typically 30+ days from ready date)
- Next patron in queue is notified when item becomes available
- Expired ready holds are automatically expired and next hold promoted

### 3. Patron Checkout with Limit Enforcement

#### Tests
- `test_complete_checkout_workflow` - Search, browse, and checkout
- `test_checkout_limit_enforcement_10_items` - 10-item checkout limit is enforced
  - Creates 10 items and checks them all out
  - 11th checkout attempt fails with appropriate error

#### Expected Behavior
- Patron can checkout available items
- Item status changes to "checked_out"
- Due date is set correctly (typically 21 days from today)
- Checkout counter increments
- After 10 checkouts, new checkout attempts fail
- Error message indicates checkout limit exceeded
- Suspended/blocked patrons cannot checkout

### 4. Item Renewal

#### Tests
- `test_renew_checked_out_item` - Patron renews an item
- `test_renewal_blocked_when_holds_exist` - Renewal fails if holds exist
- `test_renewal_limit_enforced` - Renewal limit is enforced (typically 2-3 times)

#### Expected Behavior
- Due date extends by loan period (21 days typically)
- Renewal count increments
- Cannot renew if item has pending holds
- Cannot renew if renewal limit exceeded
- Cannot renew if checkout is already returned
- Cannot renew if patron has high fine balance

### 5. Item Return and Hold Queue Processing

#### Tests
- `test_return_item_success` - Patron returns item successfully
- `test_return_triggers_hold_queue` - Returning item notifies next hold patron
- `test_return_sets_item_available_when_no_holds` - Item status set to available

#### Expected Behavior
- Item status changes to "returned"
- `returned_at` timestamp is set
- Item becomes available for next patron
- Next hold in queue is promoted to "ready"
- Hold expiry is set when promoted
- Patron is notified of ready hold
- Item location may be updated based on return location

### 6. Fine Generation for Overdue Items

#### Tests
- `test_overdue_fine_generation` - Fine created for overdue item
- `test_fine_accrual_multiple_overdue_items` - Fines accrue for multiple overdue items

#### Expected Behavior
- Fine is calculated based on overdue days
- Rate: $0.25 per day (configurable)
- Grace period of 48 hours applied (fines don't accrue for first 48 hours past due)
- Overdue days rounded up to next full day
- Fine status is "unpaid"
- Fine amount is stored as Decimal for accuracy
- Multiple items can have multiple fines
- Fine records linked to checkout records

**Fine Calculation Formula:**
```
IF (due_date < now - grace_hours):
    overdue_hours = (now - due_date) - grace_hours
    overdue_days = ceil(overdue_hours / 24)
    fine_amount = overdue_days * $0.25
ELSE:
    no fine
```

### 7. Patron Suspension Logic

#### Tests
- `test_patron_suspension_on_high_fine_balance` - Suspension on fine threshold
- `test_suspension_prevents_circulation_operations` - Suspended patron blocked from checkout
- `test_suspension_prevents_new_holds` - Suspended patron cannot place holds

#### Expected Behavior
- Patron auto-suspended when fine balance >= $25.00 (threshold)
- Patron auto-suspended when items overdue > 14 days
- Suspended patron status prevents:
  - New checkouts
  - New holds
  - Renewals
- Suspension reason is recorded
- Auto-lift when conditions met:
  - Fines paid below threshold
  - Overdue items returned
  - Suspension expiry date passed
- Manual suspension requires staff action to lift

### 8. Complete End-to-End Workflow

#### Test
- `test_complete_workflow_scenario` - Full realistic library usage

#### Scenario
1. Patron 1 searches for and checkouts "The Great Gatsby"
2. Patron 2 places hold on same item (becomes pending with position 1)
3. Patron 1 attempts to renew (fails due to hold)
4. Patron 1 returns item
5. Patron 2's hold promoted to ready
6. Patron 2 notified of ready hold
7. System validates all state transitions

## Running the Tests

### Run All Circulation Tests

```bash
# From backend directory
pytest tests/integration/test_circulation_workflow_comprehensive.py -v

# Or with coverage
pytest tests/integration/test_circulation_workflow_comprehensive.py \
  --cov=app.api.v1.circulation \
  --cov=app.services.circulation_service \
  --cov=app.services.hold_service \
  --cov=app.services.fine_service \
  -v
```

### Run Specific Test Class

```bash
pytest tests/integration/test_circulation_workflow_comprehensive.py::TestCirculationWorkflowEnd2End -v
```

### Run Specific Test

```bash
pytest tests/integration/test_circulation_workflow_comprehensive.py::TestCirculationWorkflowEnd2End::test_checkout_limit_enforcement_10_items -v
```

## Key Fixtures

### Patron Fixtures
- `test_patron` - Basic patron user
- `second_patron` - Additional patron for holds/queues
- `test_user_data` - Patron credentials for auth

### Item Fixtures
- `test_catalog_item` - Single test item
- `multiple_catalog_items` - 8 classic books for search testing
- `test_available_item` - Item with available status
- `test_checked_out_item` - Item with checked_out status

### Circulation Fixtures
- `test_active_checkout` - Current checkout, not yet overdue
- `test_hold` - Pending hold on item
- `test_fine` - Unpaid overdue fine

## Configuration Constants

### Circulation Configuration
- **Loan Period:** 21 days (configurable per role)
- **Checkout Limit:** 10 items (default for patrons)
- **Renewal Limit:** 2-3 times per checkout
- **Hold Expiry:** 30+ days from "ready" status
- **Hold Position Limit:** 5-10 holds per patron

### Fine Configuration
- **Overdue Rate:** $0.25 per day
- **Grace Period:** 48 hours
- **Suspension Threshold:** $25.00 total unpaid fines
- **Overdue Suspension Days:** 14 days past due

### Fine-Free Mode
- **Status:** Enabled for this library
- **Mechanism:** Suspension instead of monetary fines
- **Accountability:** Auto-suspension on 14+ day overdue

## Edge Cases and Error Handling

### Already Checkout Out
```
Scenario: Patron tries to checkout item they already have
Expected: 400 Bad Request - "Item already checked out by patron"
```

### Checkout Limit Exceeded
```
Scenario: Patron at 10 items tries 11th checkout
Expected: 400 Bad Request - "Checkout limit exceeded (10)"
```

### Hold on Own Checkout
```
Scenario: Patron tries to place hold on item they have
Expected: 400 Bad Request - "Cannot place hold on own checkout"
```

### Return Already Returned Item
```
Scenario: Patron tries to return same item twice
Expected: 400 Bad Request - "Item not currently checked out"
```

### Renewal with Holds
```
Scenario: Patron tries to renew item with pending holds
Expected: 400 Bad Request - "Cannot renew item with pending holds"
```

### Duplicate Holds
```
Scenario: Patron tries to place second hold on same item
Expected: 400 Bad Request - "Duplicate hold - already on hold list"
```

## Database Constraints

### Checkout Table
```sql
UNIQUE (item_id) WHERE status = 'active'  -- Only one active checkout per item
FOREIGN KEY (user_id) REFERENCES users
FOREIGN KEY (item_id) REFERENCES catalog_items
```

### Hold Table
```sql
UNIQUE (user_id, item_id) WHERE status IN ('pending', 'ready')  -- One active hold per patron/item
FOREIGN KEY (user_id) REFERENCES users
FOREIGN KEY (item_id) REFERENCES catalog_items
```

### Fine Table
```sql
FOREIGN KEY (user_id) REFERENCES users
FOREIGN KEY (checkout_id) REFERENCES checkouts
```

## Performance Expectations

- Checkout operation: < 100ms
- Return operation: < 150ms (includes hold queue processing)
- Search operation: < 200ms (for 100k+ item catalog)
- Fine calculation: < 50ms per item

## Continuous Integration

### Test Execution
- Run on every commit to feature branches
- Run on every pull request
- Full regression suite before release

### Reporting
- Coverage threshold: 70%
- All tests must pass (no skipped/xfailed)
- Performance benchmarks vs baseline

## Known Limitations

1. **Fine-Free Mode**: This library operates in fine-free mode where accountability is through suspension rather than monetary fines, though the system tracks fine amounts for reporting.

2. **Item Copies**: System supports both legacy `item_id` and new `item_copy_id` for individual copy tracking.

3. **Role-Based Settings**: Checkout duration, renewal limits, and hold rules are configurable per user role.

4. **Background Jobs**: Hold expiration processing happens via background job (every 15-60 minutes), not in real-time.

## Troubleshooting

### Tests Won't Run - App Won't Load
```
Error: FastAPIError - Invalid response model
Solution: Check imports in API files for missing get_current_user, get_optional_user, User model imports
```

### Timeout on Circulation Tests
```
Likely Cause: Database not running or test database connection issues
Solution: Verify PostgreSQL is running, test database exists, connection string is correct
```

### Fine Calculation Off
```
Issue: Fine amount doesn't match expected calculation
Check: Grace period is being applied, overdue_days are rounded up correctly
```

### Hold Queue Not Advancing
```
Issue: Second hold doesn't get promoted after first returns
Check: Return operation calls hold queue processing, background job is running
```

## Future Enhancements

- [ ] Real-time hold notifications via websockets
- [ ] SMS/Email alerts for due dates and fines
- [ ] Patron reading statistics and goals
- [ ] Item recommendation engine based on checkout history
- [ ] Staff bulk checkout/return operations
- [ ] RFID integration for self-checkout
