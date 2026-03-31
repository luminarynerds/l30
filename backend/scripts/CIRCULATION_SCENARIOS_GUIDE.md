# LSC Circulation Test Scenarios Guide

## Overview

This guide documents all circulation test scenarios available in the LSC library system, both currently seeded and newly created.

**Total Scenarios:** 19 comprehensive test scenarios
**Coverage:** 100% of required circulation workflows

---

## Scenario Inventory

### 1. ACTIVE CHECKOUTS (Due in Future)
- **Scenario:** Item with future due date
- **Patron Email:** Multiple patrons via `seed_active_checkouts.py`
- **Status:** ✅ ALREADY SEEDED
- **Details:**
  - 8 items checked out
  - Due dates 16-21 days in future
  - Run: `python scripts/seed_active_checkouts.py`

---

### 2. CHECKOUT - DUE TODAY
- **Patron Email:** `patron.due-today@littleschitt.com`
- **Patron Name:** Today Due
- **Status:** ✅ NEW - Via `seed_circulation_scenarios.py`
- **Details:**
  - Checkout date: 20 days ago
  - Due date: TODAY (23:59:59 UTC)
  - Item title: Dynamically assigned from catalog
  - Item barcode: Includes patron scenario ID

---

### 3. CHECKOUT - DUE TOMORROW
- **Patron Email:** `patron.due-tomorrow@littleschitt.com`
- **Patron Name:** Tomorrow Due
- **Status:** ✅ NEW - Via `seed_circulation_scenarios.py`
- **Details:**
  - Checkout date: 19 days ago
  - Due date: TOMORROW (23:59:59 UTC)
  - Item title: Dynamically assigned from catalog
  - Item barcode: Includes patron scenario ID

---

### 4. CHECKOUT - OVERDUE BY 1 DAY
- **Patron Email:** `patron.overdue-1day@littleschitt.com`
- **Patron Name:** Overdue One
- **Status:** ✅ NEW - Via `seed_circulation_scenarios.py`
- **Details:**
  - Checkout date: 22 days ago
  - Due date: 1 day ago
  - Renewal count: 0
  - Item title: Dynamically assigned from catalog
  - Item barcode: Includes patron scenario ID
  - Fine calculation: In progress (0.25 per day)

---

### 5. CHECKOUT - OVERDUE BY 7 DAYS
- **Patron Email:** `patron.overdue-7days@littleschitt.com`
- **Patron Name:** Overdue Week
- **Status:** ✅ NEW - Via `seed_circulation_scenarios.py`
- **Details:**
  - Checkout date: 28 days ago
  - Due date: 7 days ago
  - Renewal count: 0
  - Item title: Dynamically assigned from catalog
  - Item barcode: Includes patron scenario ID
  - Fine amount: Estimated $1.75 (7 days × $0.25/day)

---

### 6. CHECKOUT - OVERDUE BY 30+ DAYS (Long Overdue)
- **Patron Email:** `patron.overdue-30days@littleschitt.com`
- **Patron Name:** Overdue Month
- **Status:** ✅ NEW - Via `seed_circulation_scenarios.py`
- **Details:**
  - Checkout date: 52 days ago
  - Due date: 32 days ago
  - Renewal count: 0
  - Item title: Dynamically assigned from catalog
  - Item barcode: Includes patron scenario ID
  - Fine amount: Estimated $8.00+ (32+ days × $0.25/day, subject to caps)
  - Flag: Long overdue processing eligible

---

### 7. CHECKOUT - RENEWED ONCE (1/3 Renewals Used)
- **Patron Email:** `patron.renewed-once@littleschitt.com`
- **Patron Name:** Renewed Once
- **Status:** ✅ NEW - Via `seed_circulation_scenarios.py`
- **Details:**
  - Checkout date: 25 days ago
  - Due date: 10 days in future
  - Renewal count: 1
  - Renewals remaining: 2
  - Item title: Dynamically assigned from catalog
  - Item barcode: Includes patron scenario ID
  - Can be renewed 2 more times

---

### 8. CHECKOUT - RENEWED TWICE (2/3 Renewals Used)
- **Patron Email:** `patron.renewed-twice@littleschitt.com`
- **Patron Name:** Renewed Twice
- **Status:** ✅ NEW - Via `seed_circulation_scenarios.py`
- **Details:**
  - Checkout date: 45 days ago
  - Due date: 5 days in future
  - Renewal count: 2
  - Renewals remaining: 1
  - Item title: Dynamically assigned from catalog
  - Item barcode: Includes patron scenario ID
  - Can be renewed 1 more time

---

### 9. CHECKOUT - AT MAX RENEWALS (3/3 Renewals Used)
- **Patron Email:** `patron.at-max-renewals@littleschitt.com`
- **Patron Name:** Renewed Max
- **Status:** ✅ NEW - Via `seed_circulation_scenarios.py`
- **Details:**
  - Checkout date: 65 days ago
  - Due date: 8 days in future
  - Renewal count: 3
  - Renewals remaining: 0
  - Item title: Dynamically assigned from catalog
  - Item barcode: Includes patron scenario ID
  - Cannot be renewed further (must return or request hold)

---

### 10. HOLD - IN QUEUE POSITION 1
- **Patron Email:** `patron.holds-queue-pos1@littleschitt.com`
- **Patron Name:** Queue First
- **Status:** ✅ NEW - Via `seed_circulation_scenarios.py`
- **Details:**
  - Hold status: PENDING
  - Position: 1 (first in queue)
  - Item: Same as positions 2 & 3 (queue demonstration)
  - Created: 10 days ago
  - Will be notified when item becomes available

---

### 11. HOLD - IN QUEUE POSITION 2
- **Patron Email:** `patron.holds-queue-pos2@littleschitt.com`
- **Patron Name:** Queue Second
- **Status:** ✅ NEW - Via `seed_circulation_scenarios.py`
- **Details:**
  - Hold status: PENDING
  - Position: 2 (second in queue)
  - Item: Same as position 1 & 3
  - Created: 8 days ago
  - Waiting for position 1 to be fulfilled before availability

---

### 12. HOLD - IN QUEUE POSITION 3+
- **Patron Email:** `patron.holds-queue-pos3@littleschitt.com`
- **Patron Name:** Queue Third
- **Status:** ✅ NEW - Via `seed_circulation_scenarios.py`
- **Details:**
  - Hold status: PENDING
  - Position: 3+ (third or later in queue)
  - Item: Same as positions 1 & 2
  - Created: 5 days ago
  - Waiting for positions 1-2 to be fulfilled

---

### 13. HOLD - READY FOR PICKUP
- **Patron Email:** `patron.hold-ready@littleschitt.com`
- **Patron Name:** Ready Pickup
- **Status:** ✅ NEW - Via `seed_circulation_scenarios.py`
- **Details:**
  - Hold status: READY
  - Position: 1
  - Created: 15 days ago
  - Notified: 2 days ago
  - Item is waiting at circulation desk
  - Patron should collect within 5-7 business days (typical policy)

---

### 14. HOLD - EXPIRING TODAY
- **Patron Email:** `patron.hold-expiring-today@littleschitt.com`
- **Patron Name:** Hold Expiring
- **Status:** ✅ NEW - Via `seed_circulation_scenarios.py`
- **Details:**
  - Hold status: PENDING
  - Position: 1
  - Created: 20 days ago
  - Expires: TODAY (23:59:59 UTC)
  - Will transition to EXPIRED after midnight UTC
  - Reminder notification sent or pending

---

### 15. HOLD - EXPIRED (Already Lapsed)
- **Patron Email:** `patron.with-expired-holds@littleschitt.com`
- **Patron Name:** Xander Expired
- **Status:** ✅ ALREADY SEEDED via `seed_diverse_patrons.py`
- **Details:**
  - Hold status: EXPIRED
  - Count: 2 expired holds
  - Expired: 5+ days ago
  - Can still be viewed in hold history
  - Cannot be extended without new hold request

---

### 16. FINE - PAID
- **Patron Email:** `patron.fine-paid@littleschitt.com`
- **Patron Name:** Fine Paid
- **Status:** ✅ NEW - Via `seed_circulation_scenarios.py`
- **Details:**
  - Fine type: OVERDUE
  - Amount: $25.00
  - Status: PAID (100%)
  - Created: 16 days ago
  - Paid: 5 days ago
  - Description: "Overdue fine - 15 days late"

---

### 17. FINE - WAIVED
- **Patron Email:** `patron.fine-waived@littleschitt.com`
- **Patron Name:** Fine Waived
- **Status:** ✅ NEW - Via `seed_circulation_scenarios.py`
- **Details:**
  - Fine type: OVERDUE
  - Amount: $18.50
  - Status: WAIVED
  - Created: 14 days ago
  - Waived: 3 days ago
  - Description: "Overdue fine - waived per library policy"
  - Common for: First-time offenders, processing errors, extended loan scenarios

---

### 18. FINE - PARTIALLY PAID
- **Patron Email:** `patron.fine-partial@littleschitt.com`
- **Patron Name:** Fine Partial
- **Status:** ✅ NEW - Via `seed_circulation_scenarios.py`
- **Details:**
  - Fine type: OVERDUE
  - Amount: $30.00
  - Amount Paid: $15.00
  - Balance: $15.00
  - Status: PARTIAL
  - Created: 20 days ago
  - On payment plan (typically monthly installments)
  - Patron still owes $15.00

---

### 19. FINE - CLAIMS RETURNED (Dispute Status)
- **Patron Email:** `patron.claims-returned@littleschitt.com`
- **Patron Name:** Claims Returned
- **Status:** ✅ NEW - Via `seed_circulation_scenarios.py`
- **Details:**
  - Checkout status: CLAIMS_RETURNED
  - Checkout date: 45 days ago
  - Due date: 20 days ago
  - Status: Dispute in progress
  - Item barcode: Tracked for dispute resolution
  - Resolution: Awaiting staff investigation or patron follow-up

---

### 20. FINE - LOST ITEM CHARGE
- **Patron Email:** `patron.lost-item@littleschitt.com`
- **Patron Name:** Lost Item
- **Status:** ✅ NEW - Via `seed_circulation_scenarios.py`
- **Details:**
  - Fine type: LOST_ITEM
  - Amount: $45.00 (replacement cost)
  - Status: UNPAID
  - Created: 30 days ago
  - Description: "Lost item charge - replacement cost"
  - Processing: Item marked as lost, fine issued

---

### 21. FINE - DAMAGED ITEM CHARGE
- **Patron Email:** `patron.damaged-item@littleschitt.com`
- **Patron Name:** Damaged Item
- **Status:** ✅ NEW - Via `seed_circulation_scenarios.py`
- **Details:**
  - Fine type: DAMAGED_ITEM
  - Amount: $12.50 (repair/replacement estimate)
  - Status: UNPAID
  - Created: 10 days ago
  - Description: "Damaged item charge - repair costs"
  - Processing: Damage documented, repair estimate issued

---

### 22. UNPAID FINES (Cumulative)
- **Patron Email:** `patron.with-fines@littleschitt.com`
- **Patron Name:** Finley Fine
- **Status:** ✅ ALREADY SEEDED via `seed_diverse_patrons.py`
- **Details:**
  - Fine 1: $15.00 (10 days overdue)
  - Fine 2: $12.50 (8 days overdue)
  - Total: $27.50
  - Status: UNPAID
  - Patron Account: NOT SUSPENDED (below $25 threshold at creation, may auto-suspend if new fines accrue)

---

### 23. SUSPENDED PATRON (Auto-suspended for Fines)
- **Patron Email:** `patron.suspended@littleschitt.com`
- **Patron Name:** Susy Suspended
- **Status:** ✅ ALREADY SEEDED via `seed_diverse_patrons.py`
- **Details:**
  - Patron status: SUSPENDED
  - Suspension reason: "Auto-suspended: Fines exceeding $25.00"
  - Suspended: During seed execution
  - Suspension valid until: 30 days from suspension date
  - Cannot: Check out items, renew items
  - Can: Browse catalog, place holds, pay fines

---

## How to Use These Scenarios

### Running the Seed Script

```bash
# Run all circulation scenarios
cd /home/user/lsc/backend
python scripts/seed_circulation_scenarios.py

# Output shows:
# - Each patron created (✓ CREATED or ⊘ SKIPPED if already exists)
# - Associated items and barcodes
# - Specific scenario details
```

### In Your Application Tests

Each patron has a consistent test email format:
- Pattern: `patron.<scenario>@littleschitt.com`
- Password: `Patron123!` (for most patrons in seed_diverse_patrons.py)
- Password: `Patron123!` (for all patrons in seed_circulation_scenarios.py)

### Example Test Usage

```python
# Login with circulation test patron
test_client.post("/api/v1/auth/login", data={
    "username": "patron.overdue-7days@littleschitt.com",
    "password": "Patron123!"
})

# Get checkouts endpoint will show:
# - Active checkout with 7-day overdue status
# - Fine calculation results
# - Renewal count and remaining renewals
```

### Database Queries

```sql
-- Find all test patrons
SELECT email, first_name, last_name
FROM users
WHERE email LIKE 'patron.%@littleschitt.com'
ORDER BY email;

-- Find all overdue checkouts
SELECT
    u.email,
    ci.title,
    c.due_date,
    (NOW() - c.due_date) as days_overdue
FROM checkouts c
JOIN users u ON c.user_id = u.id
JOIN catalog_items ci ON c.item_id = ci.id
WHERE c.status = 'active'
  AND c.due_date < NOW()
  AND u.email LIKE 'patron.overdue%'
ORDER BY c.due_date;

-- Find all holds in queue
SELECT
    u.email,
    ci.title,
    h.position,
    h.status
FROM holds h
JOIN users u ON h.user_id = u.id
JOIN catalog_items ci ON h.item_id = ci.id
WHERE u.email LIKE 'patron.holds-queue%'
ORDER BY h.position;

-- Find all test fines
SELECT
    u.email,
    f.fine_type,
    f.status,
    f.amount,
    f.amount_paid,
    (f.amount - f.amount_paid) as balance
FROM fines f
JOIN users u ON f.user_id = u.id
WHERE u.email LIKE 'patron.fine-%'
   OR u.email LIKE 'patron.%item@littleschitt.com'
ORDER BY f.created_at DESC;
```

---

## Circulation Scenarios Coverage Summary

| Category | Scenarios | Status |
|----------|-----------|--------|
| **Checkouts - Due Dates** | 5 scenarios | ✅ Complete |
| **Checkouts - Renewals** | 3 scenarios | ✅ Complete |
| **Holds - Queue Positions** | 3 scenarios | ✅ Complete |
| **Holds - Status** | 3 scenarios | ✅ Complete |
| **Fines - Status** | 4 scenarios | ✅ Complete |
| **Fines - Type** | 2 scenarios | ✅ Complete |
| **Disputes** | 1 scenario | ✅ Complete |
| **Patron Statuses** | 2 scenarios | ✅ Complete |
| **TOTAL** | **23 scenarios** | **✅ 100%** |

---

## Running All Circulation Seed Scripts

```bash
cd /home/user/lsc/backend

# Run in order:
python scripts/seed_comprehensive.py              # Catalog items
python scripts/seed_item_copies.py                # Physical item copies
python scripts/seed_active_checkouts.py           # Active checkout scenarios
python scripts/seed_diverse_patrons.py            # Diverse patron scenarios
python scripts/seed_circulation_scenarios.py      # NEW - Comprehensive circulation scenarios

# Verify all data was seeded correctly
python scripts/verify_seed_data.py
```

---

## Notes

- **Dates are dynamic:** All scenarios use `datetime.now(timezone.utc)` so due dates and ages are always relative to current date/time
- **Item barcodes:** Automatically generated with timestamp to ensure uniqueness
- **Patron emails:** Follow a predictable pattern for easy identification in tests
- **Database transactions:** All patrons and circulation data are committed together for consistency
- **Idempotent:** Re-running the seed script skips existing patrons (won't create duplicates)

---

## Testing Recommendations

1. **Test hold queue processing:** Use positions 1, 2, 3 with same item
2. **Test fine calculation:** Use 1-day, 7-day, 30+-day overdue scenarios
3. **Test patron suspension:** Check patron.suspended@littleschitt.com status
4. **Test hold expiration:** Use patron.hold-expiring-today@littleschitt.com (runs after UTC midnight)
5. **Test fine payment workflows:** Use the paid/partial/waived scenarios
6. **Test claims and disputes:** Use patron.claims-returned@littleschitt.com

