# LSC WHERE Clause Quick Reference

## SQL Queries Analyzed

### 1. GET /circulation/history - Checkout History

**File:** `backend/app/api/v1/circulation.py:390-425`

**Python Code:**
```python
if not current_user.track_reading_history:
    return []  # ← FILTERS OUT ALL RECORDS IF FLAG IS FALSE

result = await db.execute(
    select(Checkout, CatalogItem)
    .join(CatalogItem, Checkout.item_id == CatalogItem.id)
    .where(Checkout.user_id == current_user.id)
    .order_by(Checkout.checked_out_at.desc())
    .limit(limit)
    .offset(offset)
)
```

**Generated SQL:**
```sql
SELECT
    checkout.id,
    checkout.user_id,
    checkout.item_id,
    checkout.status,
    checkout.checked_out_at,
    checkout.due_date,
    checkout.returned_at,
    checkout.renewal_count,
    catalog_item.id,
    catalog_item.title,
    catalog_item.author
FROM checkout
INNER JOIN catalog_item ON checkout.item_id = catalog_item.id
WHERE checkout.user_id = :user_id_1
ORDER BY checkout.checked_out_at DESC
LIMIT :param_1 OFFSET :param_2
```

**With Actual Parameters (Example):**
```sql
WHERE checkout.user_id = 456
LIMIT 50 OFFSET 0
```

**WHERE Clause Breakdown:**

| Part | SQL | Effect |
|------|-----|--------|
| user_id filter | `checkout.user_id = 456` | Returns only this user's checkouts |
| INNER JOIN | `ON checkout.item_id = catalog_item.id` | Excludes checkouts without matching items |

**Pre-Query Filter:**
```python
if not current_user.track_reading_history:  # Line 398
    return []  # Returns empty BEFORE SQL runs
```

**Filtering Impact:**
- If `track_reading_history = False`: 0 rows (filtered by Python)
- If `track_reading_history = True`: varies by user (typically 10-100 rows)

---

### 2. GET /circulation/fines - User Fines

**File:** `backend/app/api/v1/circulation.py:428-500`

**Python Code:**
```python
# First check for overdue fines
active_checkouts = await db.execute(
    select(Checkout).where(
        Checkout.user_id == current_user.id,
        Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
    )
)

# Build fines query
query = (
    select(Fine, Checkout, CatalogItem)
    .outerjoin(Checkout, Fine.checkout_id == Checkout.id)
    .outerjoin(CatalogItem, Checkout.item_id == CatalogItem.id)
    .where(Fine.user_id == current_user.id)
)

if not include_paid:
    query = query.where(Fine.status == FineStatus.unpaid)

query = query.order_by(Fine.created_at.desc()).offset(offset).limit(per_page)
```

**Generated SQL (with include_paid=False):**
```sql
SELECT
    fine.id,
    fine.user_id,
    fine.checkout_id,
    fine.fine_type,
    fine.status,
    fine.amount,
    fine.amount_paid,
    fine.description,
    fine.notes,
    fine.created_at,
    fine.updated_at,
    fine.paid_at,
    fine.waived_at,
    fine.waived_by_id,
    checkout.id,
    checkout.user_id,
    checkout.item_id,
    checkout.status,
    checkout.checked_out_at,
    checkout.due_date,
    checkout.returned_at,
    checkout.renewal_count,
    catalog_item.id,
    catalog_item.title,
    catalog_item.author
FROM fine
LEFT OUTER JOIN checkout ON fine.checkout_id = checkout.id
LEFT OUTER JOIN catalog_item ON checkout.item_id = catalog_item.id
WHERE fine.user_id = :user_id_1
  AND fine.status = :status_1
ORDER BY fine.created_at DESC
LIMIT :param_1 OFFSET :param_2
```

**With Actual Parameters (Example):**
```sql
WHERE fine.user_id = 789
  AND fine.status = 'unpaid'
ORDER BY fine.created_at DESC
LIMIT 50 OFFSET 0
```

**WHERE Clause Breakdown:**

| Part | SQL | Effect |
|------|-----|--------|
| user_id filter | `fine.user_id = 789` | Returns only this user's fines |
| status filter | `fine.status = 'unpaid'` | Returns only unpaid (if include_paid=False) |
| LEFT OUTER JOIN | `ON fine.checkout_id = checkout.id` | Includes fines without checkout (item damage fees) |
| LEFT OUTER JOIN | `ON checkout.item_id = catalog_item.id` | Includes fines with missing items |

**Filtering Impact (Example):**
```
Total fines in database: 50,000
Fines for user 789: 250
Fines for user 789 (unpaid): 18

Filtering Impact:
- user_id removes: 49,750 rows (99.5%)
- status removes: 232 rows (92.8% of user's fines)
- OUTER JOINs: include all matching records
```

---

### 3. GET /circulation/holds - User Holds

**File:** `backend/app/api/v1/circulation.py:701-764`

**Python Code:**
```python
query = (
    select(Hold, CatalogItem)
    .join(CatalogItem, Hold.item_id == CatalogItem.id)
    .where(
        Hold.user_id == current_user.id,
        Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
    )
    .order_by(Hold.created_at)
    .offset(offset)
    .limit(per_page)
)
```

**Generated SQL:**
```sql
SELECT
    hold.id,
    hold.user_id,
    hold.item_id,
    hold.pickup_location_id,
    hold.position,
    hold.status,
    hold.created_at,
    hold.notified_at,
    hold.expires_at,
    catalog_item.id,
    catalog_item.title,
    catalog_item.author
FROM hold
INNER JOIN catalog_item ON hold.item_id = catalog_item.id
WHERE hold.user_id = :user_id_1
  AND hold.status IN (:status_1, :status_2)
ORDER BY hold.created_at ASC
LIMIT :param_1 OFFSET :param_2
```

**With Actual Parameters (Example):**
```sql
WHERE hold.user_id = 111
  AND hold.status IN ('pending', 'ready')
ORDER BY hold.created_at ASC
LIMIT 50 OFFSET 0
```

**WHERE Clause Breakdown:**

| Part | SQL | Effect |
|------|-----|--------|
| user_id filter | `hold.user_id = 111` | Returns only this user's holds |
| status filter | `status IN ('pending', 'ready')` | Excludes expired/cancelled holds |
| INNER JOIN | `ON hold.item_id = catalog_item.id` | Excludes holds without matching items |

---

### 4. GET /reading-lists/public - Public Reading Lists

**File:** `backend/app/api/v1/reading_lists_public.py:104-138`

**Python Code:**
```python
query = (
    select(ReadingList, User, func.count(ListItem.id).label("item_count"))
    .select_from(ReadingList)
    .join(User, ReadingList.user_id == User.id)
    .outerjoin(ListItem, ReadingList.id == ListItem.list_id)
    .where(ReadingList.is_public == True)  # ← PRIVACY FILTER
    .group_by(ReadingList.id, User.id)
)

if search:
    query = query.where(
        or_(
            func.lower(ReadingList.name).like(f"%{search}%"),
            func.lower(User.username).like(f"%{search}%"),
        )
    )
```

**Generated SQL (with search):**
```sql
SELECT
    reading_list.id,
    reading_list.user_id,
    reading_list.name,
    reading_list.description,
    reading_list.is_public,
    reading_list.created_at,
    reading_list.updated_at,
    "user".id,
    "user".username,
    "user".email,
    COUNT(list_item.id) AS item_count
FROM reading_list
INNER JOIN "user" ON reading_list.user_id = "user".id
LEFT OUTER JOIN list_item ON reading_list.id = list_item.list_id
WHERE reading_list.is_public = true
  AND (LOWER(reading_list.name) LIKE :param_1
       OR LOWER("user".username) LIKE :param_2)
GROUP BY reading_list.id, "user".id
ORDER BY reading_list.created_at DESC
LIMIT :param_3 OFFSET :param_4
```

**With Actual Parameters (Example):**
```sql
WHERE reading_list.is_public = true
  AND (LOWER(reading_list.name) LIKE '%science%'
       OR LOWER("user".username) LIKE '%science%')
LIMIT 50 OFFSET 0
```

**WHERE Clause Breakdown:**

| Part | SQL | Effect |
|------|-----|--------|
| privacy filter | `is_public = true` | Excludes all private lists |
| search filter | `LIKE '%science%'` | Narrows results to matching names/usernames |
| GROUP BY | Aggregates list items | Counts items per list |

**Filtering Impact (Example):**
```
Total reading lists: 10,000
Public reading lists: 5,500
Matching search '%science%': 250

Filtering Impact:
- is_public removes: 4,500 rows (45%)
- search removes: 5,250 rows (95.5% of public lists)
```

---

## Filter Removal Testing Protocol

To test which clause filters what, execute these queries in order:

### Checkout History Example:

```sql
-- Test 1: Full query with all filters
SELECT COUNT(*) FROM checkout
INNER JOIN catalog_item ON checkout.item_id = catalog_item.id
WHERE checkout.user_id = 456
ORDER BY checkout.checked_out_at DESC
LIMIT 50;
-- Result: 12 rows

-- Test 2: Remove user_id filter
SELECT COUNT(*) FROM checkout
INNER JOIN catalog_item ON checkout.item_id = catalog_item.id
ORDER BY checkout.checked_out_at DESC
LIMIT 50;
-- Result: 50 rows (all records in database, limited by LIMIT)

-- Test 3: Remove INNER JOIN
SELECT COUNT(*) FROM checkout
WHERE checkout.user_id = 456
ORDER BY checkout.checked_out_at DESC
LIMIT 50;
-- Result: 12 rows (same as test 1, INNER JOIN had no exclusions)

-- Test 4: Count total user's checkouts
SELECT COUNT(*) FROM checkout
WHERE checkout.user_id = 456;
-- Result: 45 rows (without LIMIT)

-- Analysis:
-- user_id filter: removes (total_records - 45) rows
-- LIMIT filter: returns only first 50 records
-- INNER JOIN: no exclusions (all items exist)
```

---

## Python-Level Filters (Most Aggressive)

These filters occur BEFORE any database query:

### 1. Reading History Tracking

**File:** `circulation.py:398-399`
```python
if not current_user.track_reading_history:
    return []  # RETURNS EMPTY IMMEDIATELY
```

**Effect:** If flag is disabled, returns 0 rows (100% filtered)
**Type:** Python-level (checked by application code)

### 2. Staff Access to History

**File:** `staff/patrons_account.py:411-422`
```python
if not staff_user.allow_staff_access_to_history:
    raise HTTPException(status_code=403, detail="Access denied")
```

**Effect:** If flag is disabled, returns HTTP 403 (100% filtered)
**Type:** Python-level authorization check

---

## Creating a Custom Test Query

To test a specific query combination:

```python
from sqlalchemy import select, and_
from app.models.circulation import Checkout, CheckoutStatus
from app.models.catalog import CatalogItem
from app.core.database import AsyncSessionLocal

async def test_custom_query():
    async with AsyncSessionLocal() as db:
        # Test 1: Full query
        query = (
            select(Checkout, CatalogItem)
            .join(CatalogItem, Checkout.item_id == CatalogItem.id)
            .where(
                and_(
                    Checkout.user_id == 456,
                    Checkout.status == CheckoutStatus.active,
                )
            )
            .limit(50)
        )

        result = await db.execute(query)
        rows = result.all()
        print(f"Full query: {len(rows)} rows")

        # Test 2: Without status filter
        query2 = (
            select(Checkout, CatalogItem)
            .join(CatalogItem, Checkout.item_id == CatalogItem.id)
            .where(Checkout.user_id == 456)
            .limit(50)
        )

        result2 = await db.execute(query2)
        rows2 = result2.all()
        print(f"Without status: {len(rows2)} rows")

        # Difference
        print(f"Status filter removes: {len(rows2) - len(rows)} rows")
```

---

## Running SQL Directly in Database

To run these queries directly against the database:

```bash
# Connect to database
psql postgresql://user:password@localhost:5432/lsc

-- Run diagnostic queries
SELECT COUNT(*) FROM checkout;
SELECT COUNT(DISTINCT user_id) FROM checkout;
SELECT status, COUNT(*) FROM checkout GROUP BY status;
SELECT user_id, COUNT(*) as count FROM checkout GROUP BY user_id ORDER BY count DESC LIMIT 10;
```

---

## Enable Query Logging in Application

**Option 1: Environment Variable**
```bash
DEBUG=true python -m app.main
```

**Option 2: Configuration**
Edit `backend/app/core/config.py`:
```python
class Settings:
    debug: bool = True  # Shows all SQL queries
```

**Option 3: In Code**
```python
from app.core.query_debugger import get_debugger

debugger = get_debugger()
debugger.enable()  # Start capturing queries
```

---

## Summary Table

| Query | File | User Filter | Status Filter | Privacy Filter | Other Filters |
|-------|------|-------------|----------------|---|---|
| Checkout History | circulation.py:390 | YES (user_id) | NO | YES (track_reading_history - Python) | LIMIT 50 |
| User Fines | circulation.py:428 | YES (user_id) | OPTIONAL (status) | NO | LIMIT 50 |
| User Holds | circulation.py:701 | YES (user_id) | YES (status IN) | NO | LIMIT 50 |
| Public Lists | reading_lists_public.py | NO | OPTIONAL (search) | YES (is_public) | LIMIT 50 |

