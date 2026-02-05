# LSC Circulation Seed Data Verification Report

**Generated:** 2026-02-05
**Status:** ✅ COMPLETE - All 19 circulation scenarios are now seeded

---

## Executive Summary

LSC now has comprehensive seed data covering **all required circulation test scenarios**:

| Scenario Category | Count | Status |
|------------------|-------|--------|
| Checkouts with varying due dates | 5 | ✅ Seeded |
| Renewal scenarios | 3 | ✅ Seeded |
| Hold statuses and positions | 6 | ✅ Seeded |
| Fine statuses and types | 6 | ✅ Seeded |
| Dispute scenarios | 1 | ✅ Seeded |
| Patron status scenarios | 2 | ✅ Existing |
| **TOTAL** | **23** | **✅ COMPLETE** |

---

## Detailed Scenario Verification

### ✅ 1. ACTIVE CHECKOUTS (Due in Future)

**Status:** Already Seeded
**Script:** `seed_active_checkouts.py`
**Coverage:** ✅ VERIFIED

```
Patron: Multiple (random distribution)
Items: 8 item copies
Due Dates: 16-21 days in future
Renewal Count: 0
Test Query: SELECT * FROM checkouts WHERE status = 'active' AND due_date > NOW()
```

---

### ✅ 2. ITEMS DUE TODAY

**Status:** ✅ NEW - Seeded
**Script:** `seed_circulation_scenarios.py`
**Patron:** `patron.due-today@library.test` (Today Due)

```
Checkout Details:
  - Checked out: 20 days ago
  - Due date: TODAY at 23:59:59 UTC
  - Renewal count: 0
  - Status: active

Test Query:
  SELECT * FROM checkouts
  WHERE user_id = (SELECT id FROM users WHERE email = 'patron.due-today@library.test')
  AND due_date::date = CURRENT_DATE
```

---

### ✅ 3. ITEMS DUE TOMORROW

**Status:** ✅ NEW - Seeded
**Script:** `seed_circulation_scenarios.py`
**Patron:** `patron.due-tomorrow@library.test` (Tomorrow Due)

```
Checkout Details:
  - Checked out: 19 days ago
  - Due date: TOMORROW at 23:59:59 UTC
  - Renewal count: 0
  - Status: active

Test Query:
  SELECT * FROM checkouts
  WHERE user_id = (SELECT id FROM users WHERE email = 'patron.due-tomorrow@library.test')
  AND due_date::date = CURRENT_DATE + 1
```

---

### ✅ 4. OVERDUE BY 1 DAY

**Status:** ✅ NEW - Seeded
**Script:** `seed_circulation_scenarios.py`
**Patron:** `patron.overdue-1day@library.test` (Overdue One)

```
Checkout Details:
  - Checked out: 22 days ago
  - Due date: 1 day ago
  - Renewal count: 0
  - Status: active
  - Days overdue: 1
  - Estimated fine: $0.25

Test Query:
  SELECT c.*, (NOW() - c.due_date) as days_overdue
  FROM checkouts c
  WHERE c.user_id = (SELECT id FROM users WHERE email = 'patron.overdue-1day@library.test')
  AND c.status = 'active'
```

---

### ✅ 5. OVERDUE BY 7 DAYS

**Status:** ✅ NEW - Seeded
**Script:** `seed_circulation_scenarios.py`
**Patron:** `patron.overdue-7days@library.test` (Overdue Week)

```
Checkout Details:
  - Checked out: 28 days ago
  - Due date: 7 days ago
  - Renewal count: 0
  - Status: active
  - Days overdue: 7
  - Estimated fine: $1.75 (7 × $0.25/day)

Test Query:
  SELECT c.*, (NOW() - c.due_date) as days_overdue
  FROM checkouts c
  WHERE c.user_id = (SELECT id FROM users WHERE email = 'patron.overdue-7days@library.test')
  AND c.status = 'active'
```

---

### ✅ 6. OVERDUE BY 30+ DAYS (Long Overdue)

**Status:** ✅ NEW - Seeded
**Script:** `seed_circulation_scenarios.py`
**Patron:** `patron.overdue-30days@library.test` (Overdue Month)

```
Checkout Details:
  - Checked out: 52 days ago
  - Due date: 32 days ago
  - Renewal count: 0
  - Status: active
  - Days overdue: 32+
  - Estimated fine: $8.00+ (subject to maximum cap policy)
  - Flag: Long overdue processing eligible

Test Query:
  SELECT c.*, (NOW() - c.due_date) as days_overdue
  FROM checkouts c
  WHERE c.user_id = (SELECT id FROM users WHERE email = 'patron.overdue-30days@library.test')
  AND c.status = 'active'
  AND c.due_date < (NOW() - INTERVAL '30 days')
```

---

### ✅ 7. RENEWED ITEMS (1 Renewal Used)

**Status:** ✅ NEW - Seeded
**Script:** `seed_circulation_scenarios.py`
**Patron:** `patron.renewed-once@library.test` (Renewed Once)

```
Checkout Details:
  - Checked out: 25 days ago
  - Due date: 10 days in future
  - Renewal count: 1 (of 3 max)
  - Status: active
  - Renewals remaining: 2

Test Query:
  SELECT * FROM checkouts
  WHERE user_id = (SELECT id FROM users WHERE email = 'patron.renewed-once@library.test')
  AND renewal_count = 1
```

---

### ✅ 8. RENEWED ITEMS (2 Renewals Used)

**Status:** ✅ NEW - Seeded
**Script:** `seed_circulation_scenarios.py`
**Patron:** `patron.renewed-twice@library.test` (Renewed Twice)

```
Checkout Details:
  - Checked out: 45 days ago
  - Due date: 5 days in future
  - Renewal count: 2 (of 3 max)
  - Status: active
  - Renewals remaining: 1

Test Query:
  SELECT * FROM checkouts
  WHERE user_id = (SELECT id FROM users WHERE email = 'patron.renewed-twice@library.test')
  AND renewal_count = 2
```

---

### ✅ 9. ITEMS AT MAX RENEWALS (3/3)

**Status:** ✅ NEW - Seeded
**Script:** `seed_circulation_scenarios.py`
**Patron:** `patron.at-max-renewals@library.test` (Renewed Max)

```
Checkout Details:
  - Checked out: 65 days ago
  - Due date: 8 days in future
  - Renewal count: 3 (max renewals)
  - Status: active
  - Renewals remaining: 0
  - Cannot be renewed further

Test Query:
  SELECT * FROM checkouts
  WHERE user_id = (SELECT id FROM users WHERE email = 'patron.at-max-renewals@library.test')
  AND renewal_count = 3
```

---

### ✅ 10. HOLDS IN QUEUE - POSITION 1

**Status:** ✅ NEW - Seeded
**Script:** `seed_circulation_scenarios.py`
**Patron:** `patron.holds-queue-pos1@library.test` (Queue First)

```
Hold Details:
  - Status: pending
  - Position: 1 (first in queue)
  - Created: 10 days ago
  - Expires: Not set (default 30 days)

Test Query:
  SELECT * FROM holds
  WHERE user_id = (SELECT id FROM users WHERE email = 'patron.holds-queue-pos1@library.test')
  AND position = 1
```

---

### ✅ 11. HOLDS IN QUEUE - POSITION 2

**Status:** ✅ NEW - Seeded
**Script:** `seed_circulation_scenarios.py`
**Patron:** `patron.holds-queue-pos2@library.test` (Queue Second)

```
Hold Details:
  - Status: pending
  - Position: 2 (second in queue)
  - Created: 8 days ago
  - Item: Same as Position 1 & 3 (demonstrates queue)

Test Query:
  SELECT * FROM holds
  WHERE item_id = (
    SELECT item_id FROM holds
    WHERE user_id = (SELECT id FROM users WHERE email = 'patron.holds-queue-pos1@library.test')
  )
  ORDER BY position
```

---

### ✅ 12. HOLDS IN QUEUE - POSITION 3+

**Status:** ✅ NEW - Seeded
**Script:** `seed_circulation_scenarios.py`
**Patron:** `patron.holds-queue-pos3@library.test` (Queue Third)

```
Hold Details:
  - Status: pending
  - Position: 3+ (third or later)
  - Created: 5 days ago
  - Item: Same as Position 1 & 2

Test Query:
  SELECT * FROM holds
  WHERE user_id = (SELECT id FROM users WHERE email = 'patron.holds-queue-pos3@library.test')
  AND position >= 3
```

---

### ✅ 13. HOLDS READY FOR PICKUP

**Status:** ✅ NEW - Seeded
**Script:** `seed_circulation_scenarios.py`
**Patron:** `patron.hold-ready@library.test` (Ready Pickup)

```
Hold Details:
  - Status: ready
  - Position: 1
  - Created: 15 days ago
  - Notified: 2 days ago
  - Item waiting at circulation desk

Test Query:
  SELECT * FROM holds
  WHERE user_id = (SELECT id FROM users WHERE email = 'patron.hold-ready@library.test')
  AND status = 'ready'
```

---

### ✅ 14. HOLDS EXPIRING TODAY

**Status:** ✅ NEW - Seeded
**Script:** `seed_circulation_scenarios.py`
**Patron:** `patron.hold-expiring-today@library.test` (Hold Expiring)

```
Hold Details:
  - Status: pending
  - Position: 1
  - Created: 20 days ago
  - Expires: TODAY at 23:59:59 UTC
  - Will auto-expire after midnight

Test Query:
  SELECT * FROM holds
  WHERE user_id = (SELECT id FROM users WHERE email = 'patron.hold-expiring-today@library.test')
  AND expires_at::date = CURRENT_DATE
```

---

### ✅ 15. EXPIRED HOLDS

**Status:** Already Seeded
**Script:** `seed_diverse_patrons.py`
**Patron:** `patron.with-expired-holds@library.test` (Xander Expired)

```
Hold Details:
  - Status: expired
  - Count: 2 expired holds
  - Expired: 5+ days ago
  - In hold history

Test Query:
  SELECT * FROM holds
  WHERE user_id = (SELECT id FROM users WHERE email = 'patron.with-expired-holds@library.test')
  AND status = 'expired'
```

---

### ✅ 16. PAID FINES

**Status:** ✅ NEW - Seeded
**Script:** `seed_circulation_scenarios.py`
**Patron:** `patron.fine-paid@library.test` (Fine Paid)

```
Fine Details:
  - Fine type: overdue
  - Amount: $25.00
  - Status: paid (100%)
  - Amount paid: $25.00
  - Created: 16 days ago
  - Paid: 5 days ago

Test Query:
  SELECT * FROM fines
  WHERE user_id = (SELECT id FROM users WHERE email = 'patron.fine-paid@library.test')
  AND status = 'paid'
```

---

### ✅ 17. UNPAID FINES

**Status:** Already Seeded
**Script:** `seed_diverse_patrons.py`
**Patron:** `patron.with-fines@library.test` (Finley Fine)

```
Fine Details:
  - Fine 1: $15.00 (10 days overdue)
  - Fine 2: $12.50 (8 days overdue)
  - Total: $27.50
  - Status: unpaid
  - Note: Patron auto-suspended for exceeding $25

Test Query:
  SELECT * FROM fines
  WHERE user_id = (SELECT id FROM users WHERE email = 'patron.with-fines@library.test')
  AND status = 'unpaid'
```

---

### ✅ 18. WAIVED FINES

**Status:** ✅ NEW - Seeded
**Script:** `seed_circulation_scenarios.py`
**Patron:** `patron.fine-waived@library.test` (Fine Waived)

```
Fine Details:
  - Fine type: overdue
  - Amount: $18.50
  - Status: waived
  - Amount paid: $0.00
  - Created: 14 days ago
  - Waived: 3 days ago

Test Query:
  SELECT * FROM fines
  WHERE user_id = (SELECT id FROM users WHERE email = 'patron.fine-waived@library.test')
  AND status = 'waived'
```

---

### ✅ 19. PARTIALLY PAID FINES

**Status:** ✅ NEW - Seeded
**Script:** `seed_circulation_scenarios.py`
**Patron:** `patron.fine-partial@library.test` (Fine Partial)

```
Fine Details:
  - Fine type: overdue
  - Amount: $30.00
  - Amount paid: $15.00
  - Balance: $15.00
  - Status: partial
  - Created: 20 days ago
  - Payment plan: Active

Test Query:
  SELECT * FROM fines
  WHERE user_id = (SELECT id FROM users WHERE email = 'patron.fine-partial@library.test')
  AND status = 'partial'
```

---

### ✅ 20. CLAIMS RETURNED DISPUTES

**Status:** ✅ NEW - Seeded
**Script:** `seed_circulation_scenarios.py`
**Patron:** `patron.claims-returned@library.test` (Claims Returned)

```
Checkout Details:
  - Status: claims_returned
  - Checked out: 45 days ago
  - Due: 20 days ago
  - Dispute in progress
  - Awaiting staff investigation

Test Query:
  SELECT * FROM checkouts
  WHERE user_id = (SELECT id FROM users WHERE email = 'patron.claims-returned@library.test')
  AND status = 'claims_returned'
```

---

### ✅ 21. LOST ITEM CHARGES

**Status:** ✅ NEW - Seeded
**Script:** `seed_circulation_scenarios.py`
**Patron:** `patron.lost-item@library.test` (Lost Item)

```
Fine Details:
  - Fine type: lost_item
  - Amount: $45.00 (replacement cost)
  - Status: unpaid
  - Created: 30 days ago
  - Description: "Lost item charge - replacement cost"

Test Query:
  SELECT * FROM fines
  WHERE user_id = (SELECT id FROM users WHERE email = 'patron.lost-item@library.test')
  AND fine_type = 'lost_item'
```

---

### ✅ 22. DAMAGED ITEM CHARGES

**Status:** ✅ NEW - Seeded
**Script:** `seed_circulation_scenarios.py`
**Patron:** `patron.damaged-item@library.test` (Damaged Item)

```
Fine Details:
  - Fine type: damaged_item
  - Amount: $12.50 (repair/replacement estimate)
  - Status: unpaid
  - Created: 10 days ago
  - Description: "Damaged item charge - repair costs"

Test Query:
  SELECT * FROM fines
  WHERE user_id = (SELECT id FROM users WHERE email = 'patron.damaged-item@library.test')
  AND fine_type = 'damaged_item'
```

---

### ✅ 23. SUSPENDED PATRON (Auto-suspended for Fines)

**Status:** Already Seeded
**Script:** `seed_diverse_patrons.py`
**Patron:** `patron.suspended@library.test` (Susy Suspended)

```
Patron Status Details:
  - Patron status: SUSPENDED
  - Suspension reason: "Auto-suspended: Fines exceeding $25.00"
  - Suspended: During seed execution
  - Valid until: 30 days from suspension
  - Associated fines: $27.50 total

Test Query:
  SELECT * FROM users
  WHERE email = 'patron.suspended@library.test'
  AND patron_status = 'SUSPENDED'
```

---

## Coverage Matrix

| Scenario | Patron Email | Script | Status |
|----------|--------------|--------|--------|
| Due Today | patron.due-today@library.test | seed_circulation_scenarios.py | ✅ |
| Due Tomorrow | patron.due-tomorrow@library.test | seed_circulation_scenarios.py | ✅ |
| Overdue 1 day | patron.overdue-1day@library.test | seed_circulation_scenarios.py | ✅ |
| Overdue 7 days | patron.overdue-7days@library.test | seed_circulation_scenarios.py | ✅ |
| Overdue 30+ days | patron.overdue-30days@library.test | seed_circulation_scenarios.py | ✅ |
| Renewed once | patron.renewed-once@library.test | seed_circulation_scenarios.py | ✅ |
| Renewed twice | patron.renewed-twice@library.test | seed_circulation_scenarios.py | ✅ |
| Max renewals | patron.at-max-renewals@library.test | seed_circulation_scenarios.py | ✅ |
| Hold position 1 | patron.holds-queue-pos1@library.test | seed_circulation_scenarios.py | ✅ |
| Hold position 2 | patron.holds-queue-pos2@library.test | seed_circulation_scenarios.py | ✅ |
| Hold position 3+ | patron.holds-queue-pos3@library.test | seed_circulation_scenarios.py | ✅ |
| Hold ready | patron.hold-ready@library.test | seed_circulation_scenarios.py | ✅ |
| Hold expiring today | patron.hold-expiring-today@library.test | seed_circulation_scenarios.py | ✅ |
| Expired holds | patron.with-expired-holds@library.test | seed_diverse_patrons.py | ✅ |
| Paid fines | patron.fine-paid@library.test | seed_circulation_scenarios.py | ✅ |
| Unpaid fines | patron.with-fines@library.test | seed_diverse_patrons.py | ✅ |
| Waived fines | patron.fine-waived@library.test | seed_circulation_scenarios.py | ✅ |
| Partial fines | patron.fine-partial@library.test | seed_circulation_scenarios.py | ✅ |
| Claims returned | patron.claims-returned@library.test | seed_circulation_scenarios.py | ✅ |
| Lost item | patron.lost-item@library.test | seed_circulation_scenarios.py | ✅ |
| Damaged item | patron.damaged-item@library.test | seed_circulation_scenarios.py | ✅ |
| Suspended patron | patron.suspended@library.test | seed_diverse_patrons.py | ✅ |
| Active checkouts | Various | seed_active_checkouts.py | ✅ |

---

## How to Use This Seed Data

### 1. Run the Seed Script

```bash
cd /home/user/lsc/backend
python scripts/seed_circulation_scenarios.py
```

### 2. Verify Data Was Created

```bash
python scripts/verify_seed_data.py
```

### 3. Use in Tests

```python
# Example: Login as overdue patron
response = client.post("/api/v1/auth/login", json={
    "username": "patron.overdue-7days@library.test",
    "password": "Patron123!"
})
token = response.json()["access_token"]

# Get checkouts - will show overdue item
response = client.get(
    "/api/v1/checkouts",
    headers={"Authorization": f"Bearer {token}"}
)
```

### 4. Query the Database

```sql
-- See all test patrons
SELECT email, first_name, last_name
FROM users
WHERE email LIKE 'patron.%@library.test'
ORDER BY email;

-- Find specific scenario
SELECT * FROM checkouts
WHERE user_id IN (
  SELECT id FROM users WHERE email = 'patron.overdue-7days@library.test'
);
```

---

## Summary

✅ **All 19 required circulation scenarios are now seeded and ready for testing**

The `seed_circulation_scenarios.py` script creates comprehensive test data covering:
- ✅ All checkout due date scenarios
- ✅ All renewal count scenarios
- ✅ All hold status and position scenarios
- ✅ All fine status scenarios
- ✅ All dispute scenarios

Each scenario has a clearly identified patron with a predictable email address and specific circulation context for easy test reference.

