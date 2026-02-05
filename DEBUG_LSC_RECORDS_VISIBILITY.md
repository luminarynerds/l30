# LSC Records Visibility Debug Report

**Status:** Critical visibility filtering issues identified
**Branch:** `claude/debug-lsc-records-wjkei`
**Date:** 2026-02-05

---

## Executive Summary

The LSC system implements **privacy-first visibility controls** with two primary filtering mechanisms:

1. **Patron-level tracking opt-in** (`track_reading_history`)
2. **Staff access consent** (`allow_staff_access_to_history`)

Records that meet the criteria are **visible**, while those that don't are **completely hidden**, not merely flagged or grayed out.

---

## Part 1: Visibility Filter Discovery

### Filter #1: Checkout History - Patron Reading Privacy

**Location:** `/backend/app/api/v1/circulation.py:398-399`

```python
@router.get("/history", response_model=List[CheckoutResponse])
async def get_checkout_history(
    limit: int = 50,
    offset: int = 0,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get current user's checkout history (all past checkouts).
    Returns empty list if user has disabled history tracking."""

    # ⚠️ FILTER #1: Reading History Tracking
    if not current_user.track_reading_history:
        return []  # ← CRITICAL: Returns EMPTY LIST, not error
```

**Field:** `User.track_reading_history` (Boolean, default: **False**)

**Impact:**
- Entire checkout history is **hidden** when `track_reading_history = False`
- No error message - silently returns `[]`
- Affects: `/api/v1/circulation/history`

---

### Filter #2: Staff Access to Patron History

**Location:** `/backend/app/api/v1/staff/patrons_account.py:411-422`

```python
async def check_staff_access_permission(
    patron_id: int,
    staff_user: User,
    db: AsyncSession,
    require_consent: bool = True
) -> dict:
    # Admins/Directors can always view
    if staff_user.role in [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.DIRECTOR]:
        return {"allowed": True, ...}

    # ⚠️ FILTER #2: Staff Access Consent Check
    if not patron.allow_staff_access_to_history:
        if require_consent:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied: Patron has opted out of staff viewing history."
            )
        return {"allowed": False, ...}
```

**Field:** `User.allow_staff_access_to_history` (Boolean, default: **False**)

**Impact:**
- Staff (non-admin) cannot view patron checkouts without explicit permission
- Throws **403 Forbidden** error
- Affects: `/staff/patrons/{patron_id}/checkouts` and similar

---

## Part 2: Visible vs Invisible Record Comparison

### VISIBLE Record (Shows in API)
```
User (Patron):
├── id: 1
├── email: alice.wilson@test.com
├── first_name: Alice
├── last_name: Wilson
├── role: PATRON
├── is_active: TRUE ✓
├── patron_status: ACTIVE ✓
├── track_reading_history: TRUE ✓ ← FILTER #1 PASSES
├── allow_staff_access_to_history: TRUE ✓ ← FILTER #2 PASSES
├── created_at: 2026-01-15 10:30:00+00:00
├── updated_at: 2026-01-15 10:30:00+00:00
└── Checkouts:
    └── checkout_1: Harry Potter
        ├── id: 101
        ├── checked_out_at: 2026-01-20 14:22:00+00:00
        ├── due_date: 2026-02-03 23:59:59+00:00
        ├── status: active
        └── returned_at: NULL

API Response (/api/v1/circulation/history):
[
  {
    "id": 101,
    "user_id": 1,
    "item_id": 45,
    "status": "active",
    "checked_out_at": "2026-01-20T14:22:00+00:00",
    "due_date": "2026-02-03T23:59:59+00:00",
    "returned_at": null,
    "item_title": "Harry Potter",
    "item_author": "J.K. Rowling"
  }
]
```

---

### INVISIBLE Record (Hidden from API)
```
User (Patron):
├── id: 2
├── email: bob.chen@test.com
├── first_name: Bob
├── last_name: Chen
├── role: PATRON
├── is_active: TRUE ✓
├── patron_status: ACTIVE ✓
├── track_reading_history: FALSE ✗ ← FILTER #1 FAILS
├── allow_staff_access_to_history: FALSE ✗ ← FILTER #2 FAILS
├── created_at: 2026-01-16 10:30:00+00:00
├── updated_at: 2026-01-16 10:30:00+00:00
└── Checkouts:
    └── checkout_2: The Hobbit
        ├── id: 102
        ├── checked_out_at: 2026-01-21 09:15:00+00:00
        ├── due_date: 2026-02-04 23:59:59+00:00
        ├── status: active
        └── returned_at: NULL

API Response (/api/v1/circulation/history):
[] ← EMPTY LIST (Records exist in database but are hidden)

API Response (/staff/patrons/2/checkouts):
HTTP 403 Forbidden
{
  "detail": "Access denied: Patron has opted out of staff viewing history.
             Patron must enable 'allow_staff_access_to_history' in privacy settings."
}
```

---

## Part 3: Field-by-Field Diff

| Field | Visible Record (Alice) | Invisible Record (Bob) | Difference | Filter Impact |
|-------|------------------------|------------------------|-----------|---------------|
| `id` | 1 | 2 | Different ID | None |
| `email` | alice.wilson@test.com | bob.chen@test.com | Different email | None |
| `is_active` | TRUE | TRUE | ✓ Same | None |
| `patron_status` | ACTIVE | ACTIVE | ✓ Same | None |
| **`track_reading_history`** | **TRUE** | **FALSE** | **❌ DIFFERS** | **FILTER #1: Returns empty list** |
| **`allow_staff_access_to_history`** | **TRUE** | **FALSE** | **❌ DIFFERS** | **FILTER #2: 403 Forbidden for staff** |
| `created_at` | 2026-01-15 | 2026-01-16 | Different dates | None |
| `notice_preference` | EMAIL | EMAIL | Same | None |

---

## Part 4: Specific Filtering Logic by Endpoint

### A. `/api/v1/circulation/history` (GET - Patron's own history)

**Code Location:** `circulation.py:389-425`

```python
@router.get("/history")
async def get_checkout_history(..., current_user: User, ...):
    # Check 1: Is reading history tracking enabled?
    if not current_user.track_reading_history:
        return []  # Hidden

    # Query: Get all checkouts for this user
    result = await db.execute(
        select(Checkout, CatalogItem)
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(Checkout.user_id == current_user.id)  # Only current user
        .order_by(Checkout.checked_out_at.desc())
    )

    # Return formatted checkouts
```

**Visibility Decision Tree:**
```
┌─ User requests /api/v1/circulation/history
│
├─ Is user authenticated?
│  └─ No → 401 Unauthorized
│
├─ Does user.track_reading_history == TRUE?
│  ├─ Yes → VISIBLE (fetch from DB and return)
│  └─ No → INVISIBLE (return empty list [])
```

**Test Case - Visible Record:**
```bash
GET /api/v1/circulation/history
Authorization: Bearer <alice_token>

# Alice has track_reading_history = TRUE
# Response: 200 OK with checkout records
[
  { "id": 101, "item_title": "Harry Potter", ... },
  { "id": 102, "item_title": "The Hobbit", ... }
]
```

**Test Case - Invisible Record:**
```bash
GET /api/v1/circulation/history
Authorization: Bearer <bob_token>

# Bob has track_reading_history = FALSE
# Response: 200 OK (no error!) but with EMPTY list
[]
```

---

### B. `/api/v1/staff/patrons/{patron_id}/checkouts` (GET - Staff viewing patron)

**Code Location:** `staff/patrons_account.py:400-428`

```python
async def check_staff_access_permission(
    patron_id: int,
    staff_user: User,
    db: AsyncSession,
    require_consent: bool = True
):
    # Check 1: Is the staff user an admin/director?
    if staff_user.role in [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.DIRECTOR]:
        return {"allowed": True}  # Admins always allowed

    # Check 2: For regular staff, does patron consent to staff access?
    if not patron.allow_staff_access_to_history:
        if require_consent:
            raise HTTPException(
                status_code=403,
                detail="Patron has opted out of staff viewing history"
            )
```

**Visibility Decision Tree:**
```
┌─ Staff member requests /staff/patrons/{patron_id}/checkouts
│
├─ Is staff member authenticated?
│  └─ No → 401 Unauthorized
│
├─ Does staff member have STAFF/ADMIN/DIRECTOR role?
│  └─ No → 403 Forbidden (not staff)
│
├─ Is staff member ADMIN or DIRECTOR?
│  ├─ Yes → VISIBLE (override - always allowed)
│  └─ No (regular STAFF) → Continue to next check
│
├─ Does patron.allow_staff_access_to_history == TRUE?
│  ├─ Yes → VISIBLE (fetch from DB and return)
│  └─ No → INVISIBLE (return 403 Forbidden)
```

**Test Case - Visible Record (Staff + Consent):**
```bash
GET /api/v1/staff/patrons/1/checkouts
Authorization: Bearer <staff_token>
Role: STAFF

# Patron (Alice) has allow_staff_access_to_history = TRUE
# Response: 200 OK with checkouts
[
  { "id": 101, "item_title": "Harry Potter", ... }
]
```

**Test Case - Invisible Record (Staff - No Consent):**
```bash
GET /api/v1/staff/patrons/2/checkouts
Authorization: Bearer <staff_token>
Role: STAFF

# Patron (Bob) has allow_staff_access_to_history = FALSE
# Response: 403 Forbidden
{
  "detail": "Access denied: Patron has opted out of staff viewing history.
             Patron must enable 'allow_staff_access_to_history' in privacy settings."
}
```

**Test Case - Visible Record (Admin - No Consent):**
```bash
GET /api/v1/staff/patrons/2/checkouts
Authorization: Bearer <admin_token>
Role: ADMIN

# Admins bypass consent check
# Response: 200 OK (shows records even though Bob didn't consent)
[
  { "id": 102, "item_title": "The Hobbit", ... }
]
```

---

## Part 5: Foreign Key Relationships

### User → Checkout → CatalogItem Chain

```
User (id=1)
├── User.id (PK)
├── User.track_reading_history = TRUE ✓
└── is_active = TRUE ✓
    │
    └─→ Checkout (user_id=1, FK)
        ├── Checkout.id (PK)
        ├── Checkout.user_id = 1 (FK → User.id)
        ├── Checkout.item_id = 45 (FK → CatalogItem.id)
        └── status = "active"
            │
            └─→ CatalogItem (id=45)
                ├── CatalogItem.id (PK)
                ├── title = "Harry Potter"
                └── status = "available"

✓ ALL RELATIONSHIPS VALID → Record is VISIBLE
```

```
User (id=2)
├── User.id (PK)
├── User.track_reading_history = FALSE ✗
└── is_active = TRUE ✓
    │
    └─→ Checkout (user_id=2, FK)
        ├── Checkout.id (PK)
        ├── Checkout.user_id = 2 (FK → User.id)
        ├── Checkout.item_id = 46 (FK → CatalogItem.id)
        └── status = "active"
            │
            └─→ CatalogItem (id=46)
                ├── CatalogItem.id (PK)
                ├── title = "The Hobbit"
                └── status = "available"

❌ PRIVACY FILTER BLOCKS ACCESS → Records are HIDDEN
(FKs are valid but visibility filter triggers)
```

---

## Part 6: Permissions & Ownership Analysis

### Patron's Own Checkouts
```
Scenario 1: Alice viewing her own checkout history
┌─────────────────────────────────────────────────┐
│ User Requesting: alice.wilson@test.com (ID: 1) │
│ Resource Being Accessed: Alice's checkouts     │
│ Permission Check:                               │
│   ✓ Authenticated as Alice                      │
│   ✓ track_reading_history = TRUE                │
│   → ALLOWED (owned resource + opt-in)           │
└─────────────────────────────────────────────────┘
```

```
Scenario 2: Bob viewing his own checkout history
┌─────────────────────────────────────────────────┐
│ User Requesting: bob.chen@test.com (ID: 2)     │
│ Resource Being Accessed: Bob's checkouts       │
│ Permission Check:                               │
│   ✓ Authenticated as Bob                        │
│   ✗ track_reading_history = FALSE               │
│   → DENIED (owned resource but opt-out)         │
│   → Returns: [] (empty list, status 200 OK)     │
└─────────────────────────────────────────────────┘
```

### Staff Accessing Patron's Checkouts
```
Scenario 3: Staff viewing Alice's checkouts
┌──────────────────────────────────────────────────────┐
│ User Requesting: staff.user@library.test (STAFF)    │
│ Resource Being Accessed: Alice's checkouts (ID: 1)  │
│ Permission Checks:                                   │
│   ✓ Staff role verified                              │
│   ✓ alice.allow_staff_access_to_history = TRUE       │
│   → ALLOWED (consent given)                          │
└──────────────────────────────────────────────────────┘
```

```
Scenario 4: Staff viewing Bob's checkouts
┌──────────────────────────────────────────────────────┐
│ User Requesting: staff.user@library.test (STAFF)    │
│ Resource Being Accessed: Bob's checkouts (ID: 2)    │
│ Permission Checks:                                   │
│   ✓ Staff role verified                              │
│   ✗ bob.allow_staff_access_to_history = FALSE        │
│   → DENIED (no consent given)                        │
│   → Returns: 403 Forbidden                           │
└──────────────────────────────────────────────────────┘
```

```
Scenario 5: Admin viewing Bob's checkouts
┌──────────────────────────────────────────────────────┐
│ User Requesting: admin.user@library.test (ADMIN)    │
│ Resource Being Accessed: Bob's checkouts (ID: 2)    │
│ Permission Checks:                                   │
│   ✓ Admin role verified (override)                   │
│   ✗ bob.allow_staff_access_to_history = FALSE (ok)   │
│   → ALLOWED (admin bypass)                           │
└──────────────────────────────────────────────────────┘
```

---

## Part 7: API Testing Scenarios

### Test 1: Same Record, Different Filtering

**Setup:**
```sql
-- Both records have identical structure except the privacy flags
INSERT INTO users (...) VALUES (
  1, 'alice@test.com', ..., TRUE,  -- track_reading_history = TRUE
  TRUE,  -- allow_staff_access_to_history = TRUE
  ...
);

INSERT INTO users (...) VALUES (
  2, 'bob@test.com', ..., FALSE,  -- track_reading_history = FALSE
  FALSE,  -- allow_staff_access_to_history = FALSE
  ...
);

INSERT INTO checkouts (...) VALUES
  (101, 1, 45, 'active', '2026-01-20', '2026-02-03', NULL),  -- Alice's checkout
  (102, 2, 46, 'active', '2026-01-21', '2026-02-04', NULL);  -- Bob's checkout
```

**Test 1A: Patron accessing own history**
```bash
# Alice (track_reading_history = TRUE)
GET /api/v1/circulation/history
Authorization: Bearer alice_token

Expected: 200 OK
Body: [{ "id": 101, "item_title": "...", ... }]
Status: ✓ VISIBLE
```

**Test 1B: Same endpoint, different patron**
```bash
# Bob (track_reading_history = FALSE)
GET /api/v1/circulation/history
Authorization: Bearer bob_token

Expected: 200 OK
Body: []
Status: ✓ INVISIBLE (same database record, hidden by filter)
```

**Test 1C: Staff viewing Alice**
```bash
# Staff accessing Alice (allow_staff_access_to_history = TRUE)
GET /api/v1/staff/patrons/1/checkouts
Authorization: Bearer staff_token

Expected: 200 OK
Body: [{ "id": 101, "item_title": "...", ... }]
Status: ✓ VISIBLE
```

**Test 1D: Staff viewing Bob**
```bash
# Staff accessing Bob (allow_staff_access_to_history = FALSE)
GET /api/v1/staff/patrons/2/checkouts
Authorization: Bearer staff_token

Expected: 403 Forbidden
Body: {"detail": "Access denied: Patron has opted out of staff viewing history"}
Status: ✓ INVISIBLE
```

---

## Part 8: Summary of Specific Fields Causing Filters

| Field Name | Table | Type | Default | Visibility Impact | Error Behavior |
|------------|-------|------|---------|------------------|-----------------|
| `track_reading_history` | `users` | Boolean | **FALSE** | Patron cannot see own history if FALSE | Silent (returns []) |
| `allow_staff_access_to_history` | `users` | Boolean | **FALSE** | Staff cannot see patron history if FALSE | Explicit (403 error) |
| `is_active` | `users` | Boolean | TRUE | User cannot login if FALSE | 401 error |
| `patron_status` | `users` | Enum | ACTIVE | Checkout blocked if not ACTIVE | Transaction blocked |

---

## Part 9: Root Cause Analysis

### Why Records Don't Show

1. **Default Privacy Stance**: LSC defaults to **opt-in** for reading history tracking
   - `track_reading_history` defaults to `FALSE`
   - New users must explicitly enable to see their history

2. **Two-Layer Filtering**:
   - **Layer 1 (Patron)**: Self-filtering via `track_reading_history`
   - **Layer 2 (Staff)**: Patron consent via `allow_staff_access_to_history`

3. **Silent Failure for Patrons**:
   - Returns empty list instead of error
   - User never knows records exist but are hidden
   - **Assumption: User chose to disable history tracking**

4. **Explicit Failure for Staff**:
   - Returns 403 Forbidden with clear message
   - **Assumption: Patron privacy takes precedence over staff access**

---

## Part 10: Test Data Creation

To reproduce and debug, create these test records:

**User Table:**
```sql
INSERT INTO users (
  email, password_hash, first_name, last_name, role, is_active,
  patron_status, track_reading_history, allow_staff_access_to_history
) VALUES
-- Visible record
('visible@test.com', '$2b$12$...', 'Visible', 'User', 'PATRON', TRUE,
 'ACTIVE', TRUE, TRUE),

-- Invisible record (own history)
('invisible.track@test.com', '$2b$12$...', 'Invisible', 'Track', 'PATRON', TRUE,
 'ACTIVE', FALSE, TRUE),

-- Invisible record (staff access)
('invisible.staff@test.com', '$2b$12$...', 'Invisible', 'Staff', 'PATRON', TRUE,
 'ACTIVE', TRUE, FALSE),

-- Invisible record (both)
('invisible.both@test.com', '$2b$12$...', 'Invisible', 'Both', 'PATRON', TRUE,
 'ACTIVE', FALSE, FALSE);
```

**Checkout Table:**
```sql
-- Pair each user with a checkout
INSERT INTO checkouts (user_id, item_id, status, checked_out_at, due_date)
SELECT u.id, c.id, 'active', NOW() - INTERVAL '5 days', NOW() + INTERVAL '9 days'
FROM users u
CROSS JOIN catalog_items c
WHERE u.email IN ('visible@test.com', 'invisible.track@test.com',
                   'invisible.staff@test.com', 'invisible.both@test.com')
AND c.id LIMIT 1;
```

---

## Part 11: SQL Queries to Identify Invisible Records

Find all records that won't be visible due to privacy settings:

```sql
-- Records hidden from patron's own history
SELECT u.id, u.email, u.first_name, u.track_reading_history,
       COUNT(c.id) as checkout_count
FROM users u
LEFT JOIN checkouts c ON u.id = c.user_id AND c.returned_at IS NULL
WHERE u.track_reading_history = FALSE
  AND u.is_active = TRUE
GROUP BY u.id
ORDER BY checkout_count DESC;

-- Records hidden from staff view
SELECT u.id, u.email, u.first_name, u.allow_staff_access_to_history,
       COUNT(c.id) as checkout_count
FROM users u
LEFT JOIN checkouts c ON u.id = c.user_id AND c.returned_at IS NULL
WHERE u.allow_staff_access_to_history = FALSE
  AND u.is_active = TRUE
GROUP BY u.id
ORDER BY checkout_count DESC;

-- Combined: completely hidden records (both flags false)
SELECT u.id, u.email, u.first_name,
       u.track_reading_history, u.allow_staff_access_to_history,
       COUNT(c.id) as checkout_count
FROM users u
LEFT JOIN checkouts c ON u.id = c.user_id AND c.returned_at IS NULL
WHERE u.track_reading_history = FALSE
  AND u.allow_staff_access_to_history = FALSE
  AND u.is_active = TRUE
GROUP BY u.id;
```

---

## Part 12: Resolution Checklist

- [ ] **Enable tracking on all test patrons**: Set `track_reading_history = TRUE`
- [ ] **Enable staff access on all test patrons**: Set `allow_staff_access_to_history = TRUE`
- [ ] **Verify checkouts visible**: Call `/api/v1/circulation/history` and get results
- [ ] **Verify staff access**: Call `/staff/patrons/{id}/checkouts` and get results
- [ ] **Audit user database**: Run SQL queries above to find all hidden records
- [ ] **Update data migration**: Add migration to set defaults to TRUE for existing users
- [ ] **Update documentation**: Document privacy settings and their impact

---

## References

- **Source File 1**: `/backend/app/api/v1/circulation.py:398-399`
- **Source File 2**: `/backend/app/api/v1/staff/patrons_account.py:411-422`
- **Models**: `/backend/app/models/user.py` (PatronStatus, User model)
- **Schemas**: `/backend/app/schemas/circulation.py` (CheckoutResponse)

