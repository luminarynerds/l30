# Concurrency Issues Analysis

## Summary

This document details race conditions and concurrency vulnerabilities identified in the LSC Library System.

---

## 1. Simultaneous Hold Placement on Last Available Copy

### Location
- `backend/app/api/v1/circulation.py:558-659` (place_hold endpoint)
- `backend/app/services/hold_service.py:23-83` (check_and_expire_hold)

### Status: PARTIALLY PROTECTED

**Protected aspects:**
- Item row is locked with `with_for_update()` (line 577-581)
- Existing holds are locked for position assignment (lines 616-624)
- Database has unique partial index `ix_active_user_item_hold`

**Vulnerability in `check_and_expire_hold()`:**
```python
# hold_service.py:50-53 - NO LOCK on item fetch
item_result = await db.execute(
    select(CatalogItem).where(CatalogItem.id == hold.item_id)
)
item = item_result.scalar_one_or_none()

# Lines 56-66 - NO LOCK on remaining holds
remaining_holds = await db.execute(
    select(Hold).where(...)  # Missing with_for_update()
)
```

**Impact:** When called from `get_active_holds` or `get_user_holds` endpoints, concurrent requests could:
- Both attempt to promote the same next hold
- Apply position decrements inconsistently
- Leave item status in inconsistent state

---

## 2. Double-Checkout Vulnerabilities

### Location
- `backend/app/services/checkout_service.py:85-172` (create_checkout)

### Status: MOSTLY PROTECTED

**Protected aspects:**
- Item locked with `with_for_update()` (line 111-115)
- Existing active checkout locked (lines 131-138)
- Database unique partial index `ix_active_item_checkout`

**Minor gap:**
```python
# checkout_service.py:145-155 - NO LOCK on user's existing checkout
user_existing = await db.execute(
    select(Checkout).where(
        Checkout.user_id == user.id,
        Checkout.item_id == item_id,
        Checkout.status == CheckoutStatus.active,
    )
)  # Missing with_for_update()
```

**Impact:** Low - the earlier item-level lock protects against this scenario in practice.

---

## 3. Concurrent Payment Handling - CRITICAL

### Location
- `backend/app/services/fine_service.py:235-289` (record_fine_payment)
- `backend/app/api/v1/staff_fines.py:269-335` (record_payment)
- `backend/app/api/v1/staff_fines.py:436-549` (make_partial_payment)

### Status: VULNERABLE

**Vulnerability in fine_service.py:**
```python
# fine_service.py:260-261 - NO LOCK
fine_result = await db.execute(select(Fine).where(Fine.id == fine_id))
fine = fine_result.scalar_one_or_none()
```

**Vulnerability in staff_fines.py:**
```python
# staff_fines.py:282-283 - NO LOCK
result = await db.execute(select(Fine).where(Fine.id == fine_id))
fine = result.scalar_one_or_none()

# staff_fines.py:450-451 - NO LOCK
result = await db.execute(select(Fine).where(Fine.id == fine_id))
fine = result.scalar_one_or_none()
```

**Race condition scenario:**
1. Fine has balance of $10.00 (amount=$10, amount_paid=$0)
2. Two $5.00 payments arrive simultaneously
3. Both read amount_paid=$0
4. Both calculate new_amount_paid = $0 + $5 = $5
5. Both write amount_paid=$5
6. Final result: amount_paid=$5 instead of $10 (lost $5 payment!)

**Similar issue in waive_fine (staff_fines.py:215-266):**
Two concurrent waivers could both succeed, causing accounting inconsistency.

---

## 4. Inventory Count Inconsistencies

### Location
- `backend/app/services/hold_service.py:23-83` (check_and_expire_hold)
- Item status transitions throughout circulation

### Status: VULNERABLE

The `check_and_expire_hold()` function modifies item status without locks when called from non-locking contexts:

```python
# hold_service.py:80-81
elif item and item.status == ItemStatus.on_hold:
    item.status = ItemStatus.available  # No lock held!
```

**Impact:** Under load, item status could become inconsistent:
- Item shows "available" while a hold is ready
- Item shows "on_hold" with no pending holds

---

## 5. Missing Optimistic Locking

### Location
- All model files in `backend/app/models/`

### Status: NOT IMPLEMENTED

No models have version columns for optimistic locking:
- `Checkout` - no version column
- `Hold` - no version column
- `Fine` - no version column
- `CatalogItem` - no version column
- `ItemCopy` - no version column

**Impact:** Stale read-modify-write patterns not detected when pessimistic locks are forgotten.

**Recommendation:** Add version columns and use SQLAlchemy's `version_id_col` feature for critical models.

---

## 6. Background Job Idempotency - CRITICAL

### Location
- `backend/app/services/scheduler_service.py:145-292` (expire_old_holds)
- `backend/app/services/scheduler_service.py:40-142` (calculate_daily_overdue_fines)

### Status: VULNERABLE

**expire_old_holds() - Documentation claims FOR UPDATE SKIP LOCKED but code doesn't use it:**

```python
# scheduler_service.py:173-188 - NO LOCK despite docstring claim
stmt = (
    select(Hold)
    .options(...)
    .where(...)
)  # Missing with_for_update(skip_locked=True)
```

The only protection is a stale check via `db.refresh(hold)` which is insufficient.

**Next hold promotion also lacks locking:**
```python
# scheduler_service.py:220-232 - NO LOCK
next_hold_stmt = (
    select(Hold)
    .where(...)
    .order_by(Hold.position)
    .limit(1)
)  # Missing with_for_update()
```

**Contrast with hold_service.py which does it correctly:**
```python
# hold_service.py:103-111 - CORRECT
query = (
    select(Hold)
    .where(...)
    .with_for_update(skip_locked=True)  # Proper locking!
)
```

**Impact:** Multiple scheduler instances or overlapping job runs could:
- Process the same expired hold twice
- Both promote the same next hold
- Send duplicate notifications
- Leave queue positions inconsistent

**calculate_daily_overdue_fines() also lacks protection:**
- No locking on checkout rows
- Multiple instances could create duplicate fines

---

## Recommendations

### Immediate Fixes (Critical)

1. **Add FOR UPDATE to fine payment operations:**
   ```python
   result = await db.execute(
       select(Fine).where(Fine.id == fine_id).with_for_update()
   )
   ```

2. **Fix scheduler_service.py expire_old_holds to use proper locking:**
   ```python
   .with_for_update(skip_locked=True)
   ```

3. **Add locking to check_and_expire_hold:**
   ```python
   item_result = await db.execute(
       select(CatalogItem).where(CatalogItem.id == hold.item_id).with_for_update()
   )
   ```

### Medium-Term Improvements

4. **Add version columns for optimistic locking to critical models:**
   ```python
   version = Column(Integer, default=1, nullable=False)
   __mapper_args__ = {"version_id_col": version}
   ```

5. **Refactor scheduler to use service functions:**
   - `expire_old_holds()` should call `process_expired_holds()` from hold_service.py

6. **Add idempotency keys for fine calculations:**
   - Track last_fine_calculation_date on checkout
   - Prevent duplicate daily fine processing

### Testing Recommendations

- Add concurrent request tests using `asyncio.gather()`
- Load test payment endpoints with simultaneous requests
- Test scheduler with multiple overlapping instances
