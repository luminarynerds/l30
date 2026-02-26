# Tired-Human Error Audit: Catastrophic Mistake Prevention

**Audit Date:** 2026-02-26
**Scenario:** 3pm Friday. Staff member is exhausted, thinking about weekend.
**Design Philosophy:** Design for humans at their worst, not their best.

---

## Executive Summary

This audit evaluates six catastrophic accident scenarios that an exhausted staff
member could trigger. Each is scored on four dimensions: confirmation quality,
undo capability, audit trail, and recovery speed.

| Scenario | Confirmation | Undo | Audit Trail | Recovery | Risk Level |
|----------|-------------|------|-------------|----------|------------|
| 1. Delete patron instead of edit | WEAK | YES (soft) | YES | Fast | MEDIUM |
| 2. Check out 50 items (meant 5) | GOOD | YES | YES | Fast | LOW |
| 3. Waive $500 (meant $5.00) | WEAK | NO | YES | Slow | **HIGH** |
| 4. Send mass email (meant preview) | NONE | NO | Partial | **Impossible** | **CRITICAL** |
| 5. Close wrong register | NONE | NO | YES | Slow | **HIGH** |
| 6. Mark 100 items lost by mistake | NONE | NO | YES | Slow | **HIGH** |

---

## Scenario 1: Accidentally Delete a Patron Instead of Editing

### What the code does

**Backend:** `backend/app/api/v1/users.py:586-615`
```
DELETE /api/v1/users/{user_id}  →  deactivate_user()
```

The "delete" is actually a **soft deactivation** — sets `is_active = False`. The
patron record, checkout history, fines, and all associated data are preserved.

**Bulk variant:** `backend/app/api/v1/users.py:956-1007`
```
POST /api/v1/users/bulk-delete  →  bulk_delete_users()
```
Also soft-deletes only. Prevents self-deletion. No limit on batch size via schema
(uses `BulkUserIds` without `max_length`).

### Is there a confirmation?

- **Backend:** None. `DELETE /users/{id}` executes immediately.
- **Frontend:** Not audited in this pass, but backend has zero server-side
  confirmation gates. A single misclick on the API level deactivates the patron.

### Is the confirmation actually read or auto-clicked?

N/A — there is no server-side confirmation to auto-click. Any frontend
confirmation is the only barrier, and tired humans click "OK" reflexively.

### Is there an undo?

**YES** — via multiple paths:
- `SoftDeleteMixin.restore()` in `backend/app/models/mixins.py:75-80`
- `unified_reversal_service.py:238-244` — `restore_deactivated_patron()`
- `undo_operations.py:221-305` — soft-delete recovery API
- Manual: Admin can set `is_active = True`

### Is there an audit trail?

**YES** — `AuditAction.DEACTIVATE_USER` logged with:
- Admin ID, target user ID, email, IP address, user agent

### How fast can it be recovered?

**Fast** — Admin can reactivate immediately. No data is lost.

### Gaps Found

| Gap | Severity | Location |
|-----|----------|----------|
| `bulk-delete` has no `max_length` on `user_ids` | Medium | `users.py:957` |
| No "type patron name to confirm" for individual deletes | Medium | `users.py:586` |
| Delete and Edit are likely adjacent in UI (common pattern) | Medium | Frontend |
| No cool-down period after deactivation | Low | `users.py:601` |

---

## Scenario 2: Check Out 50 Items When They Meant 5

### What the code does

**Backend:** `backend/app/services/checkout_service.py:88-159`
```
create_checkout(user, item_id, db, item_copy_id)
```

Checkouts are **one item at a time**. There is no "check out N items" endpoint.
Each checkout is a separate API call scanning a separate barcode.

### Is there a confirmation?

**Implicit** — the physical act of scanning each barcode IS the confirmation.
You cannot accidentally scan 50 barcodes when you meant 5. The system enforces:

- **Per-patron checkout limit:** `backend/app/core/authorization.py:393-396`
  Default max = 10, configurable per role via `RoleSettings.max_checkouts`
- **FOR UPDATE lock** prevents race conditions on concurrent checkouts
- **Item availability check** — item must be `ItemStatus.available`
- **Fine block check** — `check_fine_block()` can prevent checkout

### Is there an undo?

**YES** — `return_checkout()` in `checkout_service.py` immediately reverses it.

### Is there an audit trail?

**YES** — Each checkout creates a `Checkout` record with timestamps, user IDs,
item IDs, and lifecycle events.

### How fast can it be recovered?

**Immediate** — scan items back in via return.

### Assessment: LOW RISK

The one-item-at-a-time design with role-based limits (default: 10) is excellent
protection. A tired human cannot type "50" in a quantity field because there is
no quantity field. The barcode-per-item model is inherently safe.

### Minor Gap

| Gap | Severity | Location |
|-----|----------|----------|
| Staff override could bypass checkout limit (not confirmed) | Low | `authorization.py` |

---

## Scenario 3: Waive $500 When They Meant $5.00

### What the code does

**Backend:** `backend/app/api/v1/staff_fines.py:313-468`
```
POST /api/v1/fines/{fine_id}/waive  →  waive_fine()
```

Staff clicks "Waive" on a fine. The **entire remaining balance** is waived. There
is no amount input — you waive the whole fine or nothing. This means the risk is
not "$500 vs $5.00" but rather "waive wrong fine entirely."

**Bulk variant:** `backend/app/api/v1/staff/main.py:754-779`
```
POST /api/v1/staff/patrons/bulk-waive-fines  →  bulk_waive_fines()
```
Waives ALL fines for ALL specified patron IDs. Rate limited to 10/min.

**Schema:** `backend/app/api/v1/staff/patrons_schemas.py:227-238`
```python
class BulkWaiveFinesRequest(BaseModel):
    patron_ids: list[int]                          # NO max_length!
    reason: str = "Amnesty Day - Bulk Fine Waiver" # DEFAULT REASON!
```

### Is there a confirmation?

**Frontend only:** `frontend/src/components/staff/patrons/WaiveFineModal.tsx`
- Shows red "This action cannot be undone" banner
- Displays amount prominently ($X.XX)
- Requires reason (min 3 chars)
- Red "Confirm Waive" button

**BUT:** The confirmation is identical for a $0.25 fine and a $2,500 fine.
No escalation for large amounts. No supervisor approval. No "type the amount
to confirm."

### Is the confirmation actually read or auto-clicked?

**HIGH RISK of auto-click.** The modal looks the same every time. After waiving
20 small fines on amnesty day, the staff member is on autopilot. The 21st fine
happens to be $500.

### Is there an undo?

**NO.** The modal literally says "This action cannot be undone." The fine status
is set to `waived` with `balance = 0.00`. While there is an `REVERT_FINE_WAIVE`
audit action defined in `audit_log.py:50`, reversal requires admin intervention
through the reversal API — it is not a simple "undo" button.

### Is there an audit trail?

**YES — comprehensive.** `staff_fines.py:411-429` logs:
- fine_id, fine_type, amount_waived, previous/new status
- waive_reason, patron_id, patron_name
- Staff ID, IP address, user agent

### How fast can it be recovered?

**Slow.** Requires:
1. Noticing the mistake (could be hours/days later)
2. Admin locating the audit log entry
3. Using the reversal API to re-create the fine
4. Potentially re-notifying the patron

### Gaps Found

| Gap | Severity | Location |
|-----|----------|----------|
| No amount threshold for escalated confirmation | **CRITICAL** | `WaiveFineModal.tsx` |
| No supervisor approval for waivers above $X | **CRITICAL** | `staff_fines.py:313` |
| Bulk waive has no `max_length` on patron_ids | **HIGH** | `patrons_schemas.py:228` |
| Bulk waive has a pre-filled default reason | **HIGH** | `patrons_schemas.py:229` |
| No "type amount to confirm" for large waivers | **HIGH** | `WaiveFineModal.tsx` |
| Same modal appearance for $0.25 and $500 | Medium | `WaiveFineModal.tsx` |
| No daily waiver total warning | Medium | `staff_fines.py` |

---

## Scenario 4: Send Mass Email When They Meant to Preview

### What the code does

**Bulk email:** `backend/app/api/v1/staff/main.py:782-799`
```
POST /api/v1/staff/patrons/bulk-notify  →  bulk_send_notification()
```
Rate limited to 5/min. Sends to all specified `patron_ids`.

**Bulk SMS:** `backend/app/api/v1/sms.py:654-715`
```
POST /api/v1/staff/bulk  →  staff_bulk_sms()
```
Sends SMS to multiple patrons. Respects opt-out/DND.

**Preview exists:** `backend/app/api/v1/staff/outreach.py` has a
`preview-notification` GET endpoint — but it's on a completely different route
from the send endpoint.

### Is there a confirmation?

**NO.** The bulk-notify endpoint executes immediately upon POST. There is:
- No "are you sure you want to email N patrons?"
- No preview-before-send workflow
- No "send to me first" test option
- No scheduled send with cancel window
- Rate limit (5/min) is the only throttle, but that's abuse prevention, not
  accident prevention

### Is the confirmation actually read or auto-clicked?

N/A — there is no confirmation at all.

### Is there an undo?

**NO. Emails cannot be unsent.** Once the API returns success, messages are
queued/delivered. There is no recall mechanism.

### Is there an audit trail?

**Partial.** The bulk notification service returns `sent_count` and `failed_ids`,
but there is no persistent audit log entry (unlike fine operations which use
`AuditLog`). The email safeguards track daily caps and deduplication, but these
are rate limiters, not audit records.

### How fast can it be recovered?

**Impossible.** Sent emails cannot be recalled. If the content was wrong, you
must send a correction/apology. If sent to wrong recipients, there is no fix.

### Gaps Found

| Gap | Severity | Location |
|-----|----------|----------|
| No confirmation before bulk send | **CRITICAL** | `staff/main.py:784` |
| No mandatory preview step in workflow | **CRITICAL** | `staff/main.py:784` |
| No "send test to myself first" | **CRITICAL** | Missing entirely |
| No scheduled send with cancel window | **HIGH** | Missing entirely |
| No audit log entry for bulk sends | **HIGH** | `staff/main.py:786-799` |
| No max recipient count on schema | **HIGH** | `patrons_schemas.py:241-245` |
| Preview and Send are on different route prefixes | Medium | API structure |
| No confirmation count ("About to email 3,427 patrons") | **HIGH** | Missing |

---

## Scenario 5: Close the Wrong Register

### What the code does

**Regular close:** `backend/app/api/v1/end_of_day.py:154-190`
```
POST /api/v1/end-of-day/sessions  →  create_closing_session()
```
Parameter: `branch_location` (free-text string). No register ID.

**Quick close (one-click):** `backend/app/api/v1/end_of_day.py:479-538`
```
POST /api/v1/end-of-day/quick-close?branch_location=...
```
Executes ALL closing tasks automatically for the specified branch.

**Register close task:** `backend/app/services/end_of_day_service.py:254-272`
```python
_close_registers()  →  manual data entry (drawer_count, discrepancy_notes)
```

### Is there a confirmation?

**NO.** Quick-close executes immediately with zero confirmation:
```python
# end_of_day.py:493-513 — No confirmation, no "are you sure?"
session = await EndOfDayService.create_closing_session(...)
for task in session.tasks:
    await EndOfDayService.execute_task(db, task, current_user.id)
```

### Is the confirmation actually read or auto-clicked?

N/A — there is no confirmation.

### Is there an undo?

**NO.** Once registers are marked closed and the session is completed, there
is no reverse operation. The EOD session transitions to COMPLETED status with
no rollback path.

### Is there an audit trail?

**YES.** The `EODSession` model records `branch_location`, `staff_id`,
timestamps, and task completion details.

### How fast can it be recovered?

**Slow.** Requires:
1. Realizing the wrong branch/register was closed
2. Manually reconciling the actual register that should have been closed
3. Potentially re-opening a session (no API for this exists)
4. Cash discrepancies may cascade into the next business day

### Gaps Found

| Gap | Severity | Location |
|-----|----------|----------|
| `branch_location` is a free-text string, not a validated FK | **CRITICAL** | `end_of_day.py:481` |
| No register identification (only branch) | **HIGH** | EOD model |
| Quick-close has zero confirmation | **HIGH** | `end_of_day.py:479` |
| No "undo close" or "reopen session" endpoint | **HIGH** | Missing |
| No verification of staff's assigned branch | **HIGH** | `end_of_day.py:483` |
| Typo in branch_location closes phantom branch | Medium | `end_of_day.py:481` |
| No display of "You are about to close: [branch name]" | Medium | Missing |

---

## Scenario 6: Mark 100 Items Lost by Mistake

### What the code does

**Bulk mark lost:** `backend/app/api/v1/staff_lost_damaged/lost_items.py:339-402`
```
POST /api/v1/bulk/mark-lost  →  bulk_mark_items_lost()
```

**Schema:** `lost_items.py:59-64`
```python
class BulkMarkLostRequest(BaseModel):
    checkout_ids: List[int] = Field(..., min_length=1, max_length=100)
    lost_type: str = Field("lost_by_patron")
    notes: Optional[str] = None
    send_notifications: bool = Field(True)  # DEFAULT: sends notifications!
```

This endpoint:
1. Marks up to 100 items as lost in a single call
2. Charges each patron replacement cost
3. **Sends notifications to all affected patrons by default**
4. Creates fine records for each item

### Is there a confirmation?

**NO.** The endpoint executes immediately. No preview, no dry-run, no
"you are about to charge 100 patrons a total of $X,XXX.XX — confirm?"

Compare with `auto-convert` (overdue → lost) which **does** have a
`dry_run` parameter. The manual bulk operation does not.

### Is the confirmation actually read or auto-clicked?

N/A — there is no confirmation.

### Is there an undo?

**NO direct undo.** Recovery requires:
1. Processing each item as "found" via `process_found_item()`
2. Individually waiving each fine that was created
3. No bulk "un-mark-lost" endpoint exists

### Is there an audit trail?

**YES.** Each individual `mark_item_lost()` call creates records. The bulk
response includes per-item results with success/failure status.

### How fast can it be recovered?

**Very slow.** Must individually:
1. Process each item as found (one at a time, no bulk reverse)
2. Waive each incorrectly-created fine (one at a time)
3. Patrons may have already received notifications and panicked
4. No automated reversal for the bulk operation

### Gaps Found

| Gap | Severity | Location |
|-----|----------|----------|
| No preview/dry-run for bulk mark-lost | **CRITICAL** | `lost_items.py:339` |
| No total cost confirmation before execution | **CRITICAL** | `lost_items.py:339` |
| Notifications sent by default (should be opt-in) | **HIGH** | `lost_items.py:64` |
| No bulk "un-mark-lost" reverse operation | **HIGH** | Missing |
| No escalation for operations >25 items | **HIGH** | `lost_items.py:61` |
| 100-item limit exists but is too high for unconfirmed ops | Medium | `lost_items.py:61` |
| No "type count to confirm" for large batches | Medium | Missing |

---

## Cross-Cutting Findings

### Pattern 1: Backend has no confirmation layer

Every dangerous operation executes immediately on POST. The entire safety burden
is on the frontend. But:
- API clients bypass frontend
- Automated scripts bypass frontend
- Tired humans click through frontend confirmations

**Recommendation:** Add a two-phase commit pattern for dangerous operations.
Phase 1 returns a preview with a `confirmation_token`. Phase 2 requires that
token to execute. Token expires in 60 seconds.

### Pattern 2: Bulk operations lack size limits or escalation

| Endpoint | Max Size | Escalation |
|----------|----------|------------|
| `bulk-waive-fines` | **Unlimited** | None |
| `bulk-notify` | **Unlimited** | None |
| `bulk-delete` | **Unlimited** | None |
| `bulk-deactivate` | **Unlimited** | None |
| `bulk/mark-lost` | 100 | None |
| `bulk/write-off` | 100 | None |

**Recommendation:** All bulk operations should:
1. Have a `max_length` on the ID list (50-100)
2. Require escalated confirmation above a threshold (e.g., >10)
3. Support `dry_run=true` to preview impact before execution

### Pattern 3: No tiered authorization for magnitude

A junior staff member can waive a $5,000 fine with the same ease as a $0.25
fine. There are no dollar thresholds, item count thresholds, or patron count
thresholds that trigger supervisor approval.

**Recommendation:** Implement magnitude-based authorization:
- Fine waivers > $50: require reason + confirmation
- Fine waivers > $200: require supervisor approval
- Bulk operations > 25 items: require supervisor approval
- Mass emails > 100 recipients: require supervisor approval

### Pattern 4: "Undo" exists for some operations but is never quick

| Operation | Undo Method | Speed |
|-----------|-------------|-------|
| Patron deactivation | `restore()` / reactivate | Fast |
| Checkout | `return_checkout()` | Fast |
| Fine waiver | Admin reversal API | Slow |
| Email send | **Impossible** | N/A |
| Register close | **No mechanism** | N/A |
| Bulk mark lost | Individual found + waive | Very slow |

**Recommendation:** Every destructive operation should have a corresponding
bulk-undo endpoint. Add a 5-minute "grace period" where applicable.

### Pattern 5: Audit trail is inconsistent

Fine operations have excellent audit logging. Patron deactivation has good
logging. But bulk notifications have **no audit log entry** — only transient
return values. Email sends are not recorded in the `AuditLog` table.

**Recommendation:** All state-changing operations should write to `AuditLog`.

---

## Priority Fix List

### P0 — Fix This Week (Data Loss / Unreversible)

1. **Add `max_length` to all bulk operation schemas** that currently lack it
   - `BulkWaiveFinesRequest.patron_ids` → `max_length=100`
   - `BulkNotificationRequest.patron_ids` → `max_length=100`
   - `BulkUserIds.user_ids` → `max_length=100`

2. **Add `dry_run` parameter to `bulk/mark-lost`** — mirror the pattern
   already used by `auto-convert`

3. **Change `send_notifications` default to `False`** in `BulkMarkLostRequest`
   — notifications should be opt-in for bulk destructive operations

4. **Add recipient count to bulk-notify response** — at minimum, force the
   caller to acknowledge how many people will receive the message

### P1 — Fix This Sprint (High Risk)

5. **Add amount-based escalation to fine waivers** — waivers above a
   configurable threshold ($50 default) should require typing the amount

6. **Validate `branch_location` against known branches** in the EOD
   quick-close endpoint

7. **Add `AuditLog` entries for bulk notification sends**

8. **Add confirmation token pattern** for quick-close endpoint

### P2 — Fix This Quarter (Medium Risk)

9. **Implement supervisor approval workflow** for operations above thresholds
10. **Add bulk-undo endpoints** for mark-lost and fine waiver operations
11. **Add "send test to myself" step** before bulk email sends
12. **Add register identification** (not just branch) to EOD model

---

## Appendix: File Reference

| File | Lines | Purpose |
|------|-------|---------|
| `backend/app/api/v1/users.py` | 586-615, 956-1007 | Patron deactivation |
| `backend/app/models/mixins.py` | 45-84 | SoftDeleteMixin |
| `backend/app/services/checkout_service.py` | 53-85, 88-159 | Checkout limits |
| `backend/app/core/authorization.py` | 393-396 | get_checkout_limit() |
| `backend/app/api/v1/staff_fines.py` | 313-468 | Fine waiver |
| `frontend/src/components/staff/patrons/WaiveFineModal.tsx` | 1-173 | Waiver UI |
| `backend/app/api/v1/staff/main.py` | 754-799 | Bulk waive + notify |
| `backend/app/api/v1/staff/patrons_schemas.py` | 227-252 | Bulk schemas |
| `backend/app/api/v1/end_of_day.py` | 479-538 | Quick close |
| `backend/app/api/v1/staff_lost_damaged/lost_items.py` | 59-73, 339-402 | Bulk mark lost |
| `backend/app/services/bulk_operations_service.py` | 212-221 | Bulk validation |
| `backend/app/models/audit_log.py` | 50, 80 | Audit actions |
