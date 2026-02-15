# Circulation Processing - Flow Diagrams & Architecture

---

## 1. Hold Expiration Flow

### Get Hold Details - Auto-Expiration Path

```
Patron: GET /circulation/holds/{hold_id}
    |
    v
API Endpoint: get_holds__hold_id_()
    |
    +---> Check authorization (current_user owns hold)
    |
    v
Query: Hold + CatalogItem
    |
    v
check_and_expire_hold() service
    |
    +---> is_hold_expired() ?
    |        |
    |        +---> NO: Return hold as-is
    |        |
    |        +---> YES: Process expiration
    |              |
    |              +---> Mark hold.status = expired
    |              |
    |              +---> Lock item for update
    |              |
    |              +---> Reposition remaining holds (decrement position)
    |              |
    |              +---> Get next pending hold
    |              |      |
    |              |      +---> FOUND: Promote to ready
    |              |      |        |
    |              |      |        +---> Set status = ready
    |              |      |        +---> Set notified_at = now
    |              |      |        +---> Set expires_at = now + 7 days
    |              |      |
    |              |      +---> NOT FOUND: Release item
    |              |             |
    |              |             +---> Set item.status = available
    |              |
    |              v
    |         Commit transaction
    |
    v
Response: HoldResponse {
    status: expired,  # (or 'ready' if not expired)
    title, author,
    expires_at,
    ...
}
```

### Batch Processing - Background Job

```
Scheduler: POST /circulation/jobs/process-expired-holds (every 1 hour)
    |
    v
Requires: Admin auth
    |
    v
process_expired_holds(db) service
    |
    v
Query: SELECT Hold WHERE
    status = 'ready' AND
    (expires_at < now OR (expires_at IS NULL AND notified_at < now - 7 days))
    WITH FOR UPDATE skip_locked
    |
    v
For each expired_hold:
    |
    +---> Mark status = expired
    |
    +---> Lock & reposition remaining holds
    |
    +---> Find next pending hold with lock
    |      |
    |      +---> FOUND: Promote to ready
    |      |
    |      +---> NOT FOUND: Set item.available
    |
    +---> Increment processed_count
    |
    v
Commit transaction
    |
    v
Cache invalidate (if count > 0)
    |
    v
Response: JobResponse {
    status: completed,
    holds_processed: N,
    message: "Processed N expired hold(s)"
}
```

---

## 2. Overdue Fine Processing Flow

### On-Demand: GET /circulation/checkouts/active

```
Patron: GET /circulation/checkouts/active
    |
    v
Query: Active/overdue checkouts
    |
    v
For each checkout:
    |
    +---> check_and_create_overdue_fine()
    |      |
    |      +---> Calculate overdue time
    |      |      |
    |      |      v
    |      |      (now - due_date) = overdue_delta
    |      |      |
    |      |      +---> Apply grace period (0 hours)
    |      |      |
    |      |      +---> Round up: ceil(hours / 24) = days
    |      |
    |      +---> Get user's role settings
    |      |
    |      +---> Decision: Fine vs. Reading Minutes vs. Exempt
    |      |      |
    |      |      +---> use_reading_minutes = True ?
    |      |      |      |
    |      |      |      v
    |      |      |      Add reading minutes (atomic increment)
    |      |      |      minutes = (overdue_days - already_processed) * rate
    |      |      |      user.reading_minutes_owed += minutes (capped)
    |      |      |      RETURN None
    |      |      |
    |      |      +---> fine_exempt = True ?
    |      |      |      | RETURN None
    |      |      |
    |      |      +---> FINE_FREE_MODE = True ?
    |      |      |      | Just mark checkout.status = overdue
    |      |      |      | RETURN None
    |      |      |
    |      |      +---> Create/update Fine
    |      |             |
    |      |             v
    |      |             Existing fine ?
    |      |             |
    |      |             +---> YES: Update if new_amount > old
    |      |             |      (preserve payment)
    |      |             |
    |      |             +---> NO: Create new fine
    |      |
    |      v
    |      Return fine (or None)
    |
    v
Commit all updates
    |
    v
Response: CheckoutResponse[] {
    status: overdue,
    due_date,
    ...
}
```

### Batch: Background Job

```
Scheduler: POST /circulation/jobs/process-overdue-fines (daily at midnight)
    |
    v
Requires: Admin auth
    |
    v
Query: SELECT Checkout WHERE status IN ('active', 'overdue') AND due_date < now
    WITH selectinload(user)  -- Prevent N+1
    |
    v
For each overdue_checkout:
    |
    +---> check_and_create_overdue_fine(checkout, db, user)
    |      (Same logic as on-demand flow above)
    |
    +---> Track metrics:
    |      - fines_created++
    |      - fines_updated++
    |      - reading_minutes_added += delta
    |
    v
Commit transaction
    |
    v
Response: JobResponse {
    status: completed,
    checkouts_processed: 1847,
    fines_created: 42,
    fines_updated: 15,
    reading_minutes_added: 280,
    message: "Job completed: ..."
}
```

---

## 3. Atomic Operations

### Reading Minutes Update (Concurrent Safety)

```
Scenario: Two workers both calling check_and_create_overdue_fine()
         for different checkouts of same user (simultaneously)

Worker 1:                          Worker 2:
----------                         ----------
overdue_days = 1                   overdue_days = 1
minutes_to_add = 15                minutes_to_add = 15

UPDATE User SET
  reading_minutes_owed =
    LEAST(
      reading_minutes_owed + 15,
      200  -- max_cap
    )
WHERE id = user.id

[Database atomically executes]  <----> UPDATE User SET
                                        reading_minutes_owed =
                                          LEAST(
                                            reading_minutes_owed + 15,
                                            200
                                          )
                                      WHERE id = user.id

Result: reading_minutes_owed = 30 (NOT 15)
Reason: Database-level atomic operation ensures both additions counted
```

### Hold Position Reordering (Race Condition Prevention)

```
Scenario: Expiring hold at position 2 of 4

Before:                        After:
Position 1 (ready)      <---   Position 1 (ready)
Position 2 (ready) [EXPIRE]
Position 3 (pending)    <---   Position 2 (ready - promoted!)
Position 4 (pending)    <---   Position 3 (pending)

Implementation:
1. SELECT Hold WHERE position > 2 WITH FOR UPDATE
   (Lock rows 3, 4)
2. FOR each:
     UPDATE Hold SET position = position - 1
3. SELECT Hold WHERE position = 1 AND status = pending WITH FOR UPDATE
   (Lock row 3)
4. UPDATE Hold SET status = ready, expires_at = now + 7 days

Result: Atomic reordering, no gaps, no race conditions
```

---

## 4. Hold Queue Management

### Queue State Machine

```
                                    +-------+
                                    | Start |
                                    +---+---+
                                        |
                                        v
                                  Create Hold
                                        |
                    +-------------------+-------------------+
                    |                                       |
                    v                                       v
            Item Available            Item Checked Out/On Hold
                    |                                       |
                    v                                       v
            status = ready                         status = pending
            notified_at = now                      position = next
            expires_at = now + 7d                         |
                    |                                      |
                    |                          [Item returned or expires]
                    |                                      |
                    |                                      v
                    |                          status = ready
                    |                          notified_at = now
                    |                          expires_at = now + 7d
                    |                                      |
                    +-----------+------------------------+
                                |
                                v
                        Patron picks up?
                            /       \
                          YES       NO
                          /           \
                         v             v
                    Checkout      Wait 7 days
                    (removed      |
                    from queue)   v
                          status = expired
                          (auto-expire)
                               |
                               v
                    [If more holds: promote next]
                    [If no holds: item available]
```

### Queue Promotion Logic

```
Expired Hold State:
    hold.status = ready
    hold.expires_at = now (or earlier)

Trigger:
    - GET /holds/{id} (inline check)
    - POST /jobs/process-expired-holds (batch)

Process:
    1. Mark hold.status = expired

    2. Get remaining holds with position > current
       UPDATE them: position -= 1

    3. Get next pending hold (position = 1)
       a. If found:
          - status = ready
          - notified_at = now
          - expires_at = now + 7 days
          - Send notification to patron

       b. If not found:
          - Set item.status = available
          - Release for new holds/checkout

Result:
    Queue moves forward, no gaps
    Next patron notified immediately (best UX)
```

---

## 5. Fine Calculation Timeline

### Overdue Days Calculation

```
Due Date: 2026-02-15 17:00 UTC
Now: 2026-02-20 10:00 UTC
Grace Period: 0 hours
Fine-free: True

Timeline:
Feb 15 17:00 ----[Due]
Feb 16 00:00        [Start of Day 1 overdue]
Feb 16 17:00 ----   [24 hours: Grace expires, Fine accrues]
Feb 17 00:00 ----   [Start of Day 2 overdue]
Feb 17 17:00 ----
Feb 18 00:00 ----   [Start of Day 3 overdue]
Feb 18 17:00 ----
Feb 19 00:00 ----   [Start of Day 4 overdue]
Feb 19 17:00 ----
Feb 20 10:00 ----[NOW]

Calculation:
  overdue_delta = now - due_date
               = 2026-02-20 10:00 - 2026-02-15 17:00
               = 4 days, 17 hours

  overdue_hours = 4 * 24 + 17 = 113 hours

  overdue_hours_adjusted = 113 - 0 (grace) = 113

  overdue_days = ceil(113 / 24) = ceil(4.708) = 5 days

  fine_amount = 5 * $0.00 = $0.00 (fine-free mode)

  BUT: Checkout marked as overdue, subject to suspension at 60 days
```

### Partial Payment Handling

```
Day 1: Item 5 days overdue
  - Fine created: amount = $5.00, amount_paid = $0.00
  - Status: unpaid

Day 1 (later): Patron pays $2.00
  - amount_paid = $2.00
  - balance = $3.00
  - Status: partial

Day 3: Item now 7 days overdue
  - New amount = $7.00
  - Is new_amount ($7.00) > old_amount ($5.00)? YES
  - Update: amount = $7.00
  - Preserve: amount_paid = $2.00 (unchanged!)
  - New balance = $5.00
  - Status: partial

Day 4: Patron pays remaining $5.00
  - amount_paid = $7.00
  - balance = $0.00
  - Status: paid

✓ Result: Payment history preserved across amount updates
```

---

## 6. Data Dependencies

### Hold Expiration Dependencies

```
Hold expiration depends on:
    - Hold.status (must be 'ready')
    - Hold.expires_at (direct check) OR
    - Hold.notified_at + HOLD_EXPIRY_DAYS (fallback)

Affects:
    - Hold.status → ready → expired
    - Hold.position (all remaining holds reordered)
    - Next Hold.status → pending → ready
    - Next Hold.notified_at = now
    - Next Hold.expires_at = now + 7 days
    - CatalogItem.status (if no more holds: available)
```

### Overdue Fine Dependencies

```
Overdue fine depends on:
    - Checkout.status (active or overdue)
    - Checkout.due_date (compared to now)
    - TimeConfig.overdue_grace_hours (0)
    - User.role → RoleSettings:
        - use_reading_minutes (for youth)
        - fine_exempt (for staff)

Affects:
    - Checkout.status → active → overdue
    - Fine.amount (created or updated)
    - Fine.status (unpaid → partial → paid)
    - OR: User.reading_minutes_owed (atomic increment)
    - User.suspension_status (if 60+ days overdue)
```

---

## 7. Concurrency Model

### SELECT FOR UPDATE Strategy

```
High Contention (Hold Queue):
    SELECT Hold WHERE item_id = ? AND status IN ('pending', 'ready')
    WITH FOR UPDATE

    Effect: Locks all active holds for item
    Use: When promoting next hold (prevent duplicate promotion)
    Cost: Slight latency during promotions (acceptable)

Medium Contention (Fine Updates):
    SELECT Fine WHERE checkout_id = ? AND fine_type = 'overdue'
    WITH FOR UPDATE

    Effect: Locks the fine record
    Use: When recording payments (prevent concurrent payment race)
    Cost: Negligible (fine is specific record)

Low Contention (Background Processing):
    SELECT Hold WHERE status = 'ready' AND expires_at < now
    WITH FOR UPDATE skip_locked

    Effect: Locks available rows, skips locked ones
    Use: Multiple workers processing simultaneously
    Cost: No contention, load distributed
    Benefit: Scales horizontally with workers
```

### Transaction Isolation

```
All operations use READ COMMITTED isolation (default PostgreSQL):
    - Dirty reads: NO (prevented by MVCC)
    - Non-repeatable reads: POSSIBLE (acceptable for eventual consistency)
    - Phantom reads: POSSIBLE (acceptable, solved by row locks)

    Example: Hold promoted while patron viewing it
    - Patron sees old position
    - Position updates immediately after their read
    - Next API call reflects new position
    - ✓ Acceptable behavior
```

---

## 8. Monitoring Points

### Key Metrics to Track

```
Hold Processing:
    - expired_holds_per_job (should be < 300/hour)
    - average_queue_position (should be < 5)
    - items_with_expired_holds (should be trending down)
    - time_in_queue_average (should be < 7 days for 95th percentile)

Fine Processing:
    - overdue_checkouts_per_job (should be < 10% of total checkouts)
    - fines_created_per_job (fine-free: should be 0)
    - reading_minutes_added_total (youth: track engagement)
    - users_suspended_for_overdue (should be < 2% of active users)

Infrastructure:
    - job_duration (should be < 60 seconds)
    - database_queries_per_job (should be linear with item count)
    - concurrent_workers (track for skip_locked effectiveness)
    - transaction_rollback_count (should be 0)
```

---

## 9. Error Handling Flows

### Hold Expiration Error Recovery

```
Process expired hold:
    try:
        SELECT Hold WITH FOR UPDATE
        UPDATE Hold SET status = expired
        SELECT remaining holds WITH FOR UPDATE
        UPDATE positions
        SELECT next hold WITH FOR UPDATE
        UPDATE next hold
        UPDATE item status

    except Exception:
        ROLLBACK (atomically undo all changes)
        LOG error with context
        RAISE HTTPException(500)

Result: Hold state unchanged, safe to retry
```

### Fine Creation Error Recovery

```
Create overdue fine:
    try:
        SELECT User (load settings)
        DECIDE: fine vs. reading minutes
        CREATE or UPDATE Fine
        [or] UPDATE User.reading_minutes_owed

    except:
        ROLLBACK
        LOG error
        RAISE HTTPException(500)

Result: No partial updates, safe to retry next job run
```

---

## 10. Deployment Architecture

```
Production Environment:

┌─────────────────────────────────────────┐
│        Nginx (API Gateway)              │
│     Load Balancer (FastAPI)             │
└──────────┬────────────────────────────┬─┘
           │                            │
    ┌──────v──────┐            ┌───────v──────┐
    │ App Pod 1   │            │ App Pod N    │
    │ (Circulation│            │ (Circulation │
    │  Endpoints) │            │  Endpoints)  │
    └──────┬──────┘            └───────┬──────┘
           │                            │
           └────────────┬───────────────┘
                        │
                   ┌────v────┐
                   │ Primary │
                   │   DB    │  (PostgreSQL)
                   │ (Write) │
                   └────┬────┘
                        │
              ┌─────────┴─────────┐
              │                   │
         ┌────v────┐         ┌────v────┐
         │ Replica │         │ Replica │
         │   DB 1  │         │   DB 2  │
         │ (Read)  │         │ (Read)  │
         └─────────┘         └─────────┘

┌─────────────────────────────────────────┐
│     Scheduler (Celery/APScheduler)      │
│                                         │
│  ┌──────────────────────────────────┐  │
│  │ process-expired-holds            │  │
│  │ Cron: 0 * * * * (hourly)         │  │
│  └──────────────────────────────────┘  │
│                                         │
│  ┌──────────────────────────────────┐  │
│  │ process-overdue-fines            │  │
│  │ Cron: 0 0 * * * (daily at 00:00) │  │
│  └──────────────────────────────────┘  │
└─────────────────────────────────────────┘

Operations:
    - API endpoints respond to user requests (sync)
    - Background jobs run on schedule (async)
    - Both connect to single primary DB (write-safe)
    - Read replicas available for analytics
```

---

## Summary Diagram

```
┌───────────────────────────────────────────────────────────────────┐
│                   CIRCULATION PROCESSING SYSTEM                    │
├───────────────────────────────────────────────────────────────────┤
│                                                                    │
│  ┌────────────────────┐        ┌────────────────────┐            │
│  │  PATRON API        │        │  STAFF/ADMIN API   │            │
│  │                    │        │                    │            │
│  │  GET /holds/{id}   │        │  POST /holds/      │            │
│  │  (auto-expire)     │        │       process-exp  │            │
│  │                    │        │  GET  /jobs/...    │            │
│  └────────┬───────────┘        └────────┬───────────┘            │
│           │                             │                         │
│           │ inline check               │ batch processing        │
│           │                             │                         │
│           └──────────────────┬──────────┘                         │
│                              │                                    │
│                    ┌─────────v──────────┐                        │
│                    │  HOLD SERVICE      │                        │
│                    │                    │                        │
│                    │ check_and_expire   │                        │
│                    │ process_expired    │                        │
│                    └─────────┬──────────┘                        │
│                              │                                    │
│                    ┌─────────v──────────┐                        │
│                    │  DATABASE          │                        │
│                    │                    │                        │
│                    │  Hold relations    │                        │
│                    │  Item relations    │                        │
│                    │  Position tracking │                        │
│                    └────────────────────┘                        │
│                                                                    │
│  ┌────────────────────┐        ┌────────────────────┐            │
│  │  PATRON CHECKOUT   │        │  BACKGROUND JOB    │            │
│  │                    │        │                    │            │
│  │  GET /checkouts/   │        │  POST /jobs/       │            │
│  │      active        │        │       process-     │            │
│  │  (check fines)     │        │       overdue-     │            │
│  │                    │        │       fines        │            │
│  └────────┬───────────┘        └────────┬───────────┘            │
│           │                             │                        │
│           │ on-demand check            │ scheduled daily        │
│           │                             │                        │
│           └──────────────────┬──────────┘                        │
│                              │                                    │
│                    ┌─────────v──────────┐                        │
│                    │  FINE SERVICE      │                        │
│                    │                    │                        │
│                    │ check_and_create   │                        │
│                    │ handle_grace_prd   │                        │
│                    │ atomic_read_min    │                        │
│                    └─────────┬──────────┘                        │
│                              │                                    │
│                    ┌─────────v──────────┐                        │
│                    │  DATABASE          │                        │
│                    │                    │                        │
│                    │  Fine records      │                        │
│                    │  Checkout status   │                        │
│                    │  Reading minutes   │                        │
│                    └────────────────────┘                        │
│                                                                    │
└───────────────────────────────────────────────────────────────────┘
```
