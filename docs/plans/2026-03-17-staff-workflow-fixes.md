# Staff Workflow Critical Fixes — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Fix 10 critical bugs and 11 important issues across circulation, fines, and patron management backends discovered during code review.

**Architecture:** Pure backend fixes — no frontend changes, no new features. Each task targets one file (or tightly coupled pair). Fixes are grouped by subsystem to allow parallel execution across subsystems. Every fix preserves existing behavior except where behavior was provably broken.

**Tech Stack:** Python 3.12, FastAPI, SQLAlchemy async, PostgreSQL

---

## Group A: Circulation Fixes

### Task A1: Fix ConflictError import crash in checkout_service.py

**Files:**
- Modify: `backend/app/services/checkout_service.py:26`

**Problem:** `ConflictError` and `ErrorCode` used at lines 132 and 206 but never imported. Any item-copy checkout crashes with `NameError`.

**Fix:** Add imports at line 26-27:

```python
from ..core.errors import APIError
from ..core.exceptions import ConflictError
from ..core.error_codes import ErrorCode
```

**Verify:** `python -c "from app.services.checkout_service import create_checkout"` should not raise ImportError.

**Commit:** `fix: import ConflictError and ErrorCode in checkout_service`

---

### Task A2: Fix hold cancellation reposition to include ready holds

**Files:**
- Modify: `backend/app/api/v1/circulation/holds.py:393`

**Problem:** Reposition query only filters `HoldStatus.pending`, skipping `ready` holds. Positions diverge from queue reality.

**Fix:** Change line 393 from:
```python
Hold.status == HoldStatus.pending,
```
to:
```python
Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
```

**Commit:** `fix: include ready holds in queue reposition after cancellation`

---

### Task A3: Remove double commit in place_hold

**Files:**
- Modify: `backend/app/api/v1/circulation/holds.py:226`

**Problem:** Second `await db.commit()` after alert checks is unnecessary — alert checks don't modify the DB.

**Fix:** Delete line 226 (`await db.commit()`).

**Commit:** `fix: remove unnecessary second commit in place_hold`

---

## Group B: Fine Service Fixes

### Task B1: Fix orphaned cash-drawer blocks in fine_service.py

**Files:**
- Modify: `backend/app/services/fine_service.py:209-232, 349-372, 430-453`

**Problem:** Three copy-pasted cash-drawer code blocks reference undefined variables (`payment_method`, `staff_id`, `payment_amount`). In `check_and_create_overdue_fine`, the function also lacks a `return fine` statement after the audit log.

**Fix for check_and_create_overdue_fine (lines 209-232):**
Replace lines 209-232 with:
```python
    return fine
```
(Delete the entire orphaned cash-drawer block. Keep `return fine`.)

**Fix for record_fine_payment (lines 349-372):**
The cash-drawer block in `record_fine_payment` is actually valid here — `payment_method` and `staff_id` ARE parameters of this function. Keep it, but add `return fine` before it as a safety measure. Actually — looking at the code, this block runs after the core logic and before `return fine` at line 372. The block is valid here. Leave it as-is.

**Fix for waive_fine (lines 430-453):**
Delete the entire orphaned cash-drawer block (lines 430-453). Waivers are not cash payments. Keep only `return fine`.

Replace lines 430-453 with:
```python
    return fine
```

**Commit:** `fix: remove orphaned cash-drawer blocks from fine_service, add missing return`

---

### Task B2: Fix paid_at set on partial payments

**Files:**
- Modify: `backend/app/services/fine_service.py:332`

**Problem:** `fine.paid_at = utc_now()` is set unconditionally, including on partial payments.

**Fix:** Move `fine.paid_at = utc_now()` inside the `if fine.balance <= Decimal("0.00"):` block. Change lines 331-338 from:

```python
    fine.amount_paid += payment_amount
    fine.paid_at = utc_now()

    # Update status
    if fine.balance <= Decimal("0.00"):
        fine.status = FineStatus.paid
    else:
        fine.status = FineStatus.partial
```

to:

```python
    fine.amount_paid += payment_amount

    # Update status
    if fine.balance <= Decimal("0.00"):
        fine.status = FineStatus.paid
        fine.paid_at = utc_now()
    else:
        fine.status = FineStatus.partial
```

**Commit:** `fix: only set paid_at when fine is fully paid, not on partial payments`

---

### Task B3: Fix tiered fine calculation overcharging

**Files:**
- Modify: `backend/app/services/fine_policy_service.py:246-255`

**Problem:** All overdue days are charged at the single matching tier's rate instead of accumulating across tier boundaries. 10 days overdue with tiers [0-7@$0.25, 8-14@$0.50] charges $5.00 instead of $3.25.

**Fix:** Replace lines 246-255 with cumulative calculation:

```python
                for tier in tiers:
                    tier_days = tier.days_in_range(days_overdue)
                    if tier_days > 0:
                        amount += Decimal(str(tier_days)) * tier.rate
```

This requires the `FineTier` class to have a `days_in_range(total_days)` method. Check the tier class definition — if it only has `applies_to_days()`, add `days_in_range()`:

```python
def days_in_range(self, total_days: int) -> int:
    """Return how many of total_days fall within this tier's range."""
    if total_days <= self.start_day:
        return 0
    end = min(total_days, self.end_day) if self.end_day else total_days
    return end - self.start_day
```

Also remove the "no tier matched" fallback (lines 252-255) — with cumulative calculation, all tiers contribute.

**Commit:** `fix: tiered fine calculation uses cumulative days across tiers`

---

### Task B4: Fix policy selection scoring ties

**Files:**
- Modify: `backend/app/services/fine_policy_service.py:154`

**Problem:** Item-type-only and role-only matches both score 1, making selection non-deterministic.

**Fix:** Change lines 151-157 to give item-type matches higher priority:

```python
        if item_type_match and role_match:
            score = 3
        elif item_type_match:
            score = 2
        elif role_match:
            score = 1
        else:
            continue
```

**Commit:** `fix: deterministic fine policy selection — item-type match outranks role-only`

---

### Task B5: Fix payment method hardcoded to cash in fines.py

**Files:**
- Modify: `backend/app/api/v1/staff_fines/fines.py:485`

**Problem:** `payment_method=PaymentMethod.cash` hardcoded regardless of actual payment method.

**Fix:** Check if the `FinePayment` schema has a `payment_method` field. If not, add one with a default of `cash`. Then use it at line 485.

In the schema (likely in `backend/app/api/v1/staff_fines/schemas.py` or inline):
```python
payment_method: PaymentMethod = PaymentMethod.cash
```

At line 485:
```python
payment_method=payment_data.payment_method,
```

And the audit log at line 521:
```python
"payment_method": payment_data.payment_method.value,
```

**Commit:** `fix: pass actual payment method through instead of hardcoding cash`

---

### Task B6: Fix commit/audit ordering in waive and payment endpoints

**Files:**
- Modify: `backend/app/api/v1/staff_fines/fines.py:289-305`

**Problem:** `db.commit()` at line 290 happens before `create_fine_audit_log()` at line 305. If audit log fails, waiver succeeded but caller gets 500.

**Fix:** Move the audit log creation before the commit. Change the order so the audit log is written in the same transaction:

1. Write fine changes (already done, lines 283-286)
2. Create audit log entry (move to before commit)
3. `await db.commit()` (single commit for both)

Apply same fix pattern to `record_payment` endpoint if it has the same ordering issue.

**Commit:** `fix: write audit log before commit in waive and payment endpoints`

---

### Task B7: Add audit trail to payment plan payments

**Files:**
- Modify: `backend/app/api/v1/staff_fines/payment_plans.py:294-316`

**Problem:** `record_payment_plan_payment` updates PaymentPlan but creates no FinePaymentHistory row and no audit log.

**Fix:** After updating the plan (line 296-297), before commit:

```python
    # Create payment history record
    from ..models.fine import FinePaymentHistory
    history = FinePaymentHistory(
        fine_id=None,  # Plan-level payment, not fine-specific
        amount=payment_data.amount,
        payment_method=payment_data.payment_method,
        staff_id=staff_user.id,
        notes=f"Payment plan installment #{plan.payments_made}",
    )
    db.add(history)

    # Audit log
    await create_fine_audit_log(
        db=db,
        fine_id=None,
        action="payment_plan_payment",
        staff_id=staff_user.id,
        patron_id=patron_id,
        details={
            "plan_id": plan.id,
            "amount": str(payment_data.amount),
            "installment": plan.payments_made,
        },
    )
```

Adapt to match the exact schema and helper imports used in the codebase.

**Commit:** `fix: add FinePaymentHistory and audit log for payment plan installments`

---

## Group C: Patron & Security Fixes

### Task C1: Remove GET decorators from state-mutating endpoints

**Files:**
- Modify: `backend/app/api/v1/users.py:618, 655, 686`
- Modify: `backend/app/api/v1/staff/patrons_account.py:78, 1092`

**Problem:** Lock, unlock, reset-password, mark-deceased endpoints accept GET requests. Browser prefetch or email links can trigger mutations.

**Fix:** Delete the `@router.get(...)` decorator line from each of these endpoints, keeping only `@router.post(...)`.

- `users.py:618` — delete `@router.get("/{user_id}/lock", ...)`
- `users.py:655` — delete `@router.get("/{user_id}/unlock", ...)`
- `users.py:686` — delete `@router.get("/{user_id}/reset-password", ...)`
- `patrons_account.py:78` — delete `@router.get("/{patron_id}/reset-password", ...)`
- `patrons_account.py:1092` — delete `@router.get("/{patron_id}/mark-deceased", ...)`

**Commit:** `fix: remove GET decorators from state-mutating patron endpoints`

---

### Task C2: Secure card application status endpoint

**Files:**
- Modify: `backend/app/api/v1/card_applications.py:174-199`

**Problem:** `GET /card-applications/check/{email}` returns full PII (DOB, address, phone, ID number) with no authentication.

**Fix:** Require staff authentication:

```python
@router.get("/check/{email}", response_model=CardApplicationResponse)
async def check_application_status(
    email: str,
    db: AsyncSession = Depends(get_db),
    staff_user: User = Depends(require_staff),  # ADD THIS
):
```

Import `require_staff` from the dependencies module (check where other files in the same directory import it from).

**Commit:** `fix: require staff auth for card application status lookup`

---

### Task C3: Fix temp code overwriting email reset token

**Files:**
- Modify: `backend/app/api/v1/staff/patrons_account.py:152-157`

**Problem:** When both `send_email=True` and `generate_temp_code=True`, the temp code overwrites the email reset token, making the email link invalid.

**Fix:** Use a separate field for the temp code. If no `temp_access_code` field exists on the User model, the simplest fix is to reject the combination:

```python
    if reset_request.send_email and reset_request.generate_temp_code:
        raise HTTPException(
            status_code=400,
            detail="Cannot generate both email link and temporary code simultaneously. Choose one."
        )
```

Add this validation at the start of the function (before token generation).

Also: remove the raw `temp_code` from the JSON response body. Instead, have the staff member read it from a one-time display.

**Commit:** `fix: prevent temp code from overwriting email reset token`

---

### Task C4: Fix patron status enum vs string comparison

**Files:**
- Modify: `backend/app/api/v1/staff/patron_operations.py:1003, 1010, 1017`

**Problem:** Compares `patron.patron_status == "blocked"` but `patron_status` is a `PatronStatus` enum with values like `BLOCKED`. Alerts are always silent.

**Fix:** Import `PatronStatus` and use enum values:

```python
    if patron.patron_status == PatronStatus.BLOCKED:     # was "blocked"
    elif patron.patron_status == PatronStatus.SUSPENDED:  # was "suspended"
    elif patron.patron_status == PatronStatus.DECEASED:   # was "deceased"
```

Check the actual `PatronStatus` enum definition in `models/user.py` for the exact member names.

**Commit:** `fix: use PatronStatus enum for patron context card alerts`

---

### Task C5: Add audit logging to patron profile PUT endpoint

**Files:**
- Modify: `backend/app/api/v1/staff/patron_operations.py:1271-1289`

**Problem:** Staff can modify any patron field via PUT with no audit trail.

**Fix:** Add before/after field capture and audit log, matching the pattern in `staff_patron_profile_edit.py:136-163`:

```python
    # Capture before state
    before_data = {field: getattr(patron, field) for field in update_data.keys()}

    # Apply updates
    for field, value in update_data.items():
        setattr(patron, field, value)

    # Capture after state
    after_data = {field: getattr(patron, field) for field in update_data.keys()}

    # Record changes
    changes = {k: {"before": str(before_data[k]), "after": str(after_data[k])}
               for k in update_data if before_data[k] != after_data[k]}

    if changes:
        from ..models.audit import AuditLog
        audit = AuditLog(
            action="patron_profile_update",
            user_id=staff_user.id,
            target_user_id=patron_id,
            details={"changes": changes},
        )
        db.add(audit)

    await db.commit()
    await db.refresh(patron)
    return patron
```

Adapt to the exact AuditLog model and imports used in the codebase.

**Commit:** `fix: add audit logging to patron profile PUT endpoint`

---

## Execution Notes

- **Groups A, B, C can be executed in parallel** — they touch different files with no overlap.
- Each task within a group should be sequential (same file modifications).
- After all fixes, run the full test suite: `cd /opt/l30 && docker-compose exec backend pytest --tb=short -q`
- Final review agent should verify all 21 issues are addressed.
