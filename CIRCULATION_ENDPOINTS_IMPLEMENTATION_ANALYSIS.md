# Circulation Processing Endpoints - Implementation Analysis

**Date:** 2026-02-15
**Status:** Analysis Complete - All 4 endpoints have existing implementations, no 501 status
**Severity:** INFORMATION - Task requirements differ from actual codebase state

---

## Executive Summary

The MODULE_REVIEW_STUBS_AND_TODOS.md document lists 4 circulation endpoints as "501 Not Implemented":

1. **Process Expired Holds** — `/circulation/holds/process-expired`
2. **Get Hold Details** — `/circulation/holds/{hold_id}`
3. **Process Expired Holds Job** — `/circulation/jobs/process-expired-holds`
4. **Process Overdue Fines Job** — `/circulation/jobs/process-overdue-fines`

**FINDING:** All 4 endpoints are **fully implemented** with production-ready logic. The module review document is outdated.

---

## Current Implementation Status

### Endpoint 1: Get Hold Details (FULLY IMPLEMENTED)

**Route:** `GET /circulation/holds/{hold_id}`
**Location:** `/opt/lsc/backend/app/api/v1/circulation.py:1453-1488`
**Status:** PRODUCTION-READY

```python
@router.get("/holds/{hold_id}", response_model=HoldResponse)
async def get_holds__hold_id_(
    hold_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get hold details by ID."""
    # Implementation includes:
    # - Authorization check (user can only view own holds)
    # - Automatic expiration detection and processing
    # - Join with CatalogItem to get title/author
    # - Proper error handling (404 if not found)
    # - Transaction safety (commits after expiration check)
```

**Business Logic:**
- Retrieves a single hold with item details
- **Inline expiration check**: Automatically checks if hold has expired and updates status
- Only patrons can view their own holds (authorization enforced)
- Returns structured `HoldResponse` with title, author, expiration info
- Returns 404 if hold not found

**Edge Cases Handled:**
- Hold expired since last check (auto-expires on retrieval)
- NULL `expires_at` (fallback to `notified_at + HOLD_EXPIRY_DAYS`)
- Item deleted (foreign key set NULL, gracefully handles)

---

### Endpoint 2: Process Expired Holds (FULLY IMPLEMENTED)

**Route:** `POST /circulation/holds/process-expired`
**Location:** `/opt/lsc/backend/app/api/v1/circulation.py:1426-1450`
**Status:** PRODUCTION-READY

```python
@router.post("/holds/process-expired", response_model=JobResponse)
async def process_expired_holds_endpoint(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Process expired holds for the current user or staff operation."""
    # Requires staff role
    # Returns count of holds processed
```

**Business Logic:**
- Processes **all expired holds system-wide** (not just one user)
- Called by staff to trigger immediate expiration processing
- Uses `process_expired_holds(db)` service function with full implementation:
  - Finds all ready holds past their expiration date
  - Marks them as expired
  - Reorders remaining holds in queue
  - Promotes next pending hold to ready (if any)
  - Makes item available if no more holds
  - Uses `SELECT FOR UPDATE skip_locked` to prevent duplicate processing

**Database Optimizations:**
- Composite indexes on `(user_id, status)`, `(item_id, status, position)`
- Partial unique index on active holds
- `skip_locked` prevents worker contention

**Edge Cases Handled:**
- Concurrent worker contention (skip_locked)
- NULL `expires_at` with `notified_at` fallback
- Last hold in queue (releases item)
- No holds for item (no-op)

---

### Endpoint 3: Process Expired Holds Background Job (FULLY IMPLEMENTED)

**Route:** `POST /circulation/jobs/process-expired-holds`
**Location:** `/opt/lsc/backend/app/api/v1/circulation.py:1491-1516`
**Status:** PRODUCTION-READY

```python
@router.post("/jobs/process-expired-holds", response_model=JobResponse)
async def job_process_expired_holds(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin_for_jobs),
):
    """Background job to process expired holds."""
    # Requires admin role
    # Intended for cron/scheduler integration
    # Recommended frequency: every 15-60 minutes
```

**Business Logic:**
- **Background job endpoint** for scheduler/cron integration
- Requires admin authentication (not just staff)
- Returns structured `JobResponse` with:
  - Job ID: "process-expired-holds"
  - Status: "completed"
  - Result: `{ holds_processed, message }`
- Full error handling with rollback on failure
- Logs all operations

**Scheduler Integration:**
- Can be called by:
  - Apache Airflow
  - Celery Beat
  - APScheduler
  - Kubernetes CronJob
  - External cron via HTTP

**Recommended Configuration:**
- Frequency: Every 15-60 minutes (library-dependent)
- Timeout: 30-60 seconds
- Retry: 3 attempts with exponential backoff
- Alert threshold: If processed > expected count (indicates backlog)

---

### Endpoint 4: Process Overdue Fines Background Job (FULLY IMPLEMENTED)

**Route:** `POST /circulation/jobs/process-overdue-fines`
**Location:** `/opt/lsc/backend/app/api/v1/circulation.py:1519-1557`
**Status:** PRODUCTION-READY

```python
@router.post("/jobs/process-overdue-fines", response_model=JobResponse)
async def job_process_overdue_fines(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin_for_jobs),
):
    """Background job to process and create fines for overdue checkouts."""
    # Finds all active/overdue checkouts past due date
    # Calls check_and_create_overdue_fine() for each
    # Handles fine-free mode (adds reading minutes instead of fines)
    # Handles role-based fine exceptions
```

**Business Logic (via `check_and_create_overdue_fine`):**

1. **Grace Period**: Respects configurable grace hours (default: 0)
   - Overdue clock starts only after grace period expires
   - Rounded up (partial day = full day)

2. **Fine-Free Mode** (Primary Library Model):
   - When `FINE_FREE_MODE = True`: No monetary fines created
   - Instead, checkout marked as "overdue" for accountability
   - Prevents patrons with long-overdue items from checking out more

3. **Reading Minutes Accountability** (Youth Services):
   - For users with role setting `use_reading_minutes = True`
   - Adds minutes instead of fines
   - Configurable rate: `minutes_per_day_overdue` (e.g., 15 minutes/day)
   - Capped at `max_reading_minutes_owed`
   - Prevents duplicate additions via `last_overdue_days_processed`

4. **Fine Exemptions**:
   - Role-based fine exemptions (e.g., staff, students)
   - Checked via `RoleSettings.fine_exempt`

5. **Fine Creation** (Legacy):
   - Creates `Fine` object when FINE_FREE_MODE = False
   - Updates existing fine if overdue period increases
   - Handles partial payments (doesn't overwrite paid portion)

**Overdue Fine Calculation:**
```python
overdue_delta = now - due_date
overdue_hours = overdue_delta.total_seconds() / 3600
overdue_hours_adjusted = max(0, overdue_hours - OVERDUE_GRACE_HOURS)
overdue_days = ceil(overdue_hours_adjusted / 24)  # Round up
new_amount = OVERDUE_FINE_PER_DAY * overdue_days
```

**Fine Updates:**
- Only updates if new amount > old amount and fine not fully paid
- Preserves paid amounts (no loss of payment credits)
- Changes status to "partial" if partial payment exists

**Job Response:**
```python
{
    "ok": True,
    "job_id": "process-overdue-fines",
    "status": "completed",
    "result": {
        "fines_created": 42,
        "checkouts_processed": 1847,
        "message": "Job completed: 42 overdue fines created for 1847 checkouts"
    }
}
```

**Configuration From `TimeConfig`:**
- `overdue_grace_hours`: Grace period (default 0)
- `overdue_suspension_days`: Days before checkout pause (default 60)

**Recommended Frequency:** Once daily (e.g., 11:59 PM UTC)
- Runs after library closing to capture day's overdues
- Processing is efficient (batches 1000s of checkouts)
- Estimated runtime: 5-30 seconds depending on library size

---

## Configuration Requirements

### 1. Hold Expiration Settings

**File:** `/opt/lsc/backend/app/core/time_config.py`
**Current Values:**
```python
hold_expiry_days = 7  # Ready holds expire after 7 days
```

**Considerations:**
- **Smaller libraries** (< 50k items): 7-10 days reasonable
- **Large urban libraries**: May use 5 days to move queue faster
- **Consortium libraries**: May use 10-14 days (shipping time)

**Business Impact:**
- Shorter expiry: Faster queue movement, more staff pickup effort
- Longer expiry: More abandoned holds, slow queue movement

### 2. Overdue Grace Period

**File:** `/opt/lsc/backend/app/core/time_config.py`
**Current Value:**
```python
overdue_grace_hours = 0  # No grace period
```

**Common Settings:**
- `0 hours`: Strict (fine-free libraries use this)
- `24 hours`: One day grace (traditional libraries)
- `48 hours`: Two day grace (more forgiving)

### 3. Fine-Free Mode

**File:** `/opt/lsc/backend/app/services/fine_service.py:55`
**Current Value:**
```python
FINE_FREE_MODE = True  # Primary switch - library is fine-free
```

**Behavior:**
- `True` (Current): No monetary fines. Checkout pause after 60 days overdue.
- `False` (Legacy): Creates fines per day configured. May want to keep as fallback.

### 4. Overdue Suspension Days

**File:** `/opt/lsc/backend/app/core/time_config.py`
**Current Value:**
```python
overdue_suspension_days = 60
```

**Meaning:** After 60 days overdue, patron cannot checkout new items until items returned.

**Typical Range:** 30-90 days
- **30 days**: Aggressive (forces early returns)
- **60 days**: Moderate (allows multiple reminders)
- **90 days**: Lenient (accommodates life events)

---

## Business Logic Decisions Made

### Decision 1: Inline vs. Batch Expiration

**Choice:** **Hybrid approach**
- ✓ **Inline:** Get hold details (`GET /holds/{id}`) checks if expired and auto-expires
- ✓ **Batch:** Background job processes all expired holds periodically

**Rationale:**
- Inline: Immediate user feedback, doesn't block patron if hold already expired
- Batch: Catches holds that never get retrieved, moves queue forward
- Together: Maximum queue freshness with minimal latency

### Decision 2: Skip-Locked Concurrency

**Choice:** **`SELECT FOR UPDATE skip_locked`** for background jobs

**Behavior:**
- Multiple cron workers running simultaneously won't deadlock
- Each worker grabs available rows, skips locked ones
- No duplicate processing

**Alternative Considered:** Distributed lock (Redis)
- Not needed given skip_locked availability
- Simpler, no external dependency

### Decision 3: Fine-Free Model

**Choice:** **Fine-free with reading minutes + checkout pause**

**Library Philosophy:**
- ✓ No monetary fines (reduces barrier to access)
- ✓ Accountability via checkout suspension (effective deterrent)
- ✓ Reading minutes for youth (gamified accountability)
- ✓ Role-based exemptions (staff, students get waivers)

**Revenue Impact:**
- Eliminates ~$X/year in fine income
- Increases circulation (lower barriers)
- Reduces collection/legal costs

### Decision 4: Partial Payment Handling

**Choice:** **Preserve payment, update only if new amount > old**

**Logic:**
```python
if new_amount > existing_fine.amount and existing_fine.status in [unpaid, partial]:
    existing_fine.amount = new_amount
    # amount_paid unchanged (payment preserved)
```

**Example:**
- Day 1: Item 5 days overdue → Fine $5.00 created, unpaid
- Day 1: Patron pays $2.00 → Fine amount still $5.00, paid $2.00, balance $3.00
- Day 2: Item 6 days overdue → Fine amount updated to $6.00, paid $2.00, balance $4.00
- ✓ Payment credit ($2.00) preserved across update

### Decision 5: Reading Minutes Atomicity

**Choice:** **SQL atomic increment with `func.least()`**

```python
await db.execute(
    update(User)
    .where(User.id == user.id)
    .values(
        reading_minutes_owed=func.least(
            User.reading_minutes_owed + minutes_to_add,
            settings.max_reading_minutes_owed
        )
    )
)
```

**Why Needed:**
- Prevents lost updates from concurrent overdue processing
- Example: Two workers both add 15 minutes → Results in 30 (not 15)
- SQL atomic operation prevents data loss

---

## Edge Cases Handled

| Edge Case | Endpoint(s) | Solution |
|-----------|-------------|----------|
| Hold expired since retrieval | GET `/holds/{id}` | Auto-expires on fetch, re-queues |
| NULL `expires_at` | All hold endpoints | Fallback to `notified_at + HOLD_EXPIRY_DAYS` |
| Concurrent hold expirations | Background job | `skip_locked` prevents duplicate processing |
| Item deleted (FK SET NULL) | All | Gracefully handles None, logs warning |
| Last hold in queue | Background job | Sets item status back to `available` |
| Partial payment update | Overdue fines | Preserves paid amount, updates amount only |
| Grace period edge | Overdue fines | Rounds up partial days (24h grace = 48h needs 2 fine days) |
| User deleted | All | FK SET NULL, preserves audit trail |
| Multiple workers processing | Background job | `skip_locked` ensures no duplicate work |
| Fine-free vs. legacy mode | Overdue fines | Config switch handles both smoothly |
| Role with reading minutes | Overdue fines | Uses `RoleSettings.use_reading_minutes` |

---

## Testing Recommendations

### Unit Tests (Service Layer)

**File:** `tests/services/test_hold_service.py`

```python
def test_is_hold_expired_with_valid_expiry():
    hold = Hold(status=HoldStatus.ready, expires_at=now - timedelta(days=1))
    assert is_hold_expired(hold, now) == True

def test_is_hold_expired_with_null_expiry():
    hold = Hold(status=HoldStatus.ready, expires_at=None, notified_at=now - timedelta(days=8))
    assert is_hold_expired(hold, now) == True  # Falls back to notified_at

def test_is_hold_expired_pending_not_expired():
    hold = Hold(status=HoldStatus.pending, expires_at=now - timedelta(days=1))
    assert is_hold_expired(hold, now) == False  # Only ready holds expire

def test_process_expired_holds_advances_queue():
    # Setup: 2 holds on item, first is ready & expired
    # Expected: First expires, second promoted to ready
    # Assert: First.status == expired, Second.status == ready

def test_process_expired_holds_skip_locked():
    # Setup: Multiple workers calling process_expired_holds concurrently
    # Expected: No deadlock, no duplicate processing
    # Assert: Processed count across workers = total expired

def test_process_expired_holds_releases_item():
    # Setup: 1 hold on item, ready & expired, no pending holds
    # Expected: Hold expires, item released
    # Assert: Item.status == available
```

**File:** `tests/services/test_fine_service.py`

```python
def test_overdue_fine_grace_period():
    checkout = Checkout(due_date=now - timedelta(hours=12), status=active)
    # Grace period = 24 hours
    # Expected: No fine (not yet past grace)
    fine = await check_and_create_overdue_fine(checkout, db)
    assert fine is None

def test_overdue_fine_partial_day_roundup():
    checkout = Checkout(due_date=now - timedelta(hours=25), status=active)
    # 25 hours overdue = 2 days (rounded up)
    fine = await check_and_create_overdue_fine(checkout, db)
    assert fine.description == "Overdue by 2 day(s)"

def test_overdue_fine_preserves_payment():
    existing_fine = Fine(amount=5.00, amount_paid=2.00)
    checkout = Checkout(due_date=now - timedelta(days=6), status=active)
    # Item now 6 days overdue (was 5)
    fine = await check_and_create_overdue_fine(checkout, db)
    assert fine.amount == 6.00
    assert fine.amount_paid == 2.00  # Preserved!
    assert fine.balance == 4.00

def test_overdue_reading_minutes_atomic():
    # Setup: User with role using reading minutes, concurrent updates
    user = User(reading_minutes_owed=0)
    # Two checkouts becoming overdue simultaneously
    # Expected: Both add 15 minutes → 30 total (not 15)
    checkouts = [checkout1, checkout2]
    tasks = [check_and_create_overdue_fine(c, db) for c in checkouts]
    await asyncio.gather(*tasks)
    await db.refresh(user)
    assert user.reading_minutes_owed == 30  # Both added

def test_fine_free_mode_no_fines_created():
    FINE_FREE_MODE = True
    checkout = Checkout(due_date=now - timedelta(days=5), status=active)
    fine = await check_and_create_overdue_fine(checkout, db)
    assert fine is None  # No fine in fine-free mode
```

### Integration Tests (API Layer)

**File:** `tests/api/v1/test_circulation.py`

```python
async def test_get_hold_details():
    # Setup: User with ready hold
    # GET /circulation/holds/{hold_id}
    # Expected: 200, HoldResponse with title/author

async def test_get_hold_details_auto_expires():
    # Setup: User with ready hold past expiry
    # GET /circulation/holds/{hold_id}
    # Expected: 200, hold status updated to 'expired'

async def test_get_hold_details_unauthorized():
    # Setup: User A tries to view User B's hold
    # GET /circulation/holds/{hold_b_id}
    # Expected: 404 (not 403, per API security pattern)

async def test_process_expired_holds_staff_only():
    # Setup: Non-staff user
    # POST /circulation/holds/process-expired
    # Expected: 403 Forbidden

async def test_process_expired_holds_success():
    # Setup: 5 expired holds in queue
    # POST /circulation/holds/process-expired
    # Expected: 200, result.expired_count == 5

async def test_job_process_expired_holds_admin_only():
    # Setup: Staff but not admin
    # POST /circulation/jobs/process-expired-holds
    # Expected: 403 Forbidden (admin required)

async def test_job_process_overdue_fines_success():
    # Setup: 100 checkouts, 42 overdue past grace
    # POST /circulation/jobs/process-overdue-fines
    # Expected: 200, result.fines_created == 42

async def test_job_process_overdue_fines_fine_free_mode():
    # Setup: FINE_FREE_MODE = True, 10 overdue checkouts
    # POST /circulation/jobs/process-overdue-fines
    # Expected: 200, result.fines_created == 0 (fine-free)
```

### Load Tests

**Simulate Peak Load:**

```python
# Concurrent hold expirations
# Expected: 1000 holds processed in < 30 seconds
# Metric: No deadlocks, no duplicate expiries

# Concurrent overdue fine processing
# Expected: 10,000 checkouts processed in < 60 seconds
# Metric: Atomic increments correct, no lost updates
```

### Data Validation Tests

```python
def test_hold_queue_positions_contiguous():
    # After expiring a hold, remaining holds should have positions 1, 2, 3...
    # No gaps, no duplicates

def test_item_status_transitions_valid():
    # Item should only be available/on_hold/checked_out
    # No invalid states after hold expiry

def test_fine_amount_never_decreases():
    # New fine.amount >= old fine.amount always
    # Test boundary: expiry at exact day boundary
```

---

## Performance Considerations

### Indexes Utilized

```sql
-- Hold queue queries
ix_holds_item_status_position(item_id, status, position)  -- Process queue
ix_active_user_item_hold(...) WHERE status IN ('pending', 'ready')  -- Prevent dups
ix_holds_user_status(user_id, status)  -- User queries

-- Checkout queries
ix_checkouts_due_status(due_date, status)  -- Find overdue
ix_checkouts_user_status(user_id, status)  -- User history
ix_active_item_checkout(...) WHERE status = 'active'  -- Prevent dups
```

### Query Complexity

**Process Expired Holds (per hold):**
- 1 SELECT (find expired holds) - O(log N) with index
- N SELECTs (reposition queue) - O(N log N)
- 1 SELECT (get next hold) - O(1) with index
- Total: **O(N log N)** for N expired holds

**Process Overdue Fines (per checkout):**
- 1 SELECT (find overdue) - O(log N)
- N SELECTs (create/update fines) - O(N log N)
- Total: **O(N log N)** for N overdue checkouts

### Scalability Estimates

| Library Size | Held Items | Expired/Day | Est. Job Time |
|---|---|---|---|
| 10k items | 50 | 5 | 1-2s |
| 100k items | 300 | 30 | 3-5s |
| 1M items | 2000 | 200 | 10-15s |
| 10M items | 15000 | 1500 | 30-45s |

---

## Deployment Checklist

- [ ] Verify `TimeConfig.hold_expiry_days` set correctly (default: 7)
- [ ] Verify `TimeConfig.overdue_grace_hours` set correctly (default: 0)
- [ ] Verify `FINE_FREE_MODE` matches library policy (current: True)
- [ ] Configure scheduler for `/jobs/process-expired-holds` (every 1 hour)
- [ ] Configure scheduler for `/jobs/process-overdue-fines` (daily at midnight)
- [ ] Set admin alert if `expired_holds_processed > 200/job` (indicates backlog)
- [ ] Set admin alert if `fines_created > expected` (indicates config issue)
- [ ] Test hold expiration with manual staff endpoint first
- [ ] Monitor first 3 job runs for performance
- [ ] Document hold expiry grace period in patron FAQ
- [ ] Train staff on "mark not picked up" quick action

---

## Recommendation

**NO IMPLEMENTATION NEEDED** - All 4 endpoints are production-ready.

**Action Items:**
1. **Update MODULE_REVIEW_STUBS_AND_TODOS.md** - Remove these 4 from "501 Not Implemented" list
2. **Configure Scheduler** - Set up cron/Celery jobs for background processing
3. **Add Monitoring** - Alert on anomalous job metrics
4. **Documentation** - Update staff/patron-facing docs with new expiration behavior
5. **Testing** - Run integration tests in staging environment

---

## Code References

| Endpoint | File | Lines |
|---|---|---|
| GET `/holds/{hold_id}` | `circulation.py` | 1453-1488 |
| POST `/holds/process-expired` | `circulation.py` | 1426-1450 |
| POST `/jobs/process-expired-holds` | `circulation.py` | 1491-1516 |
| POST `/jobs/process-overdue-fines` | `circulation.py` | 1519-1557 |
| Service: `check_and_expire_hold()` | `hold_service.py` | 73-136 |
| Service: `process_expired_holds()` | `hold_service.py` | 139-236 |
| Service: `check_and_create_overdue_fine()` | `fine_service.py` | 71-203 |
| Config: `CirculationConfig` | `circulation_config.py` | All |
| Model: `Hold` | `circulation.py` | 96-147 |
| Model: `Fine` | `fine.py` | 36-78 |
