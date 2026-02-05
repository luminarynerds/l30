# LSC Date Filter Debugging Report

Generated: 2026-02-05

## Executive Summary

The LSC library system has **mixed timezone handling** that causes data to be hidden by date filters. While the **API layer uses correct timezone-aware datetimes**, the **seed data and some services use deprecated naive datetimes** (`datetime.utcnow()`), leading to filtering issues and DST-related problems.

---

## Critical Issues Found

### 1. ✅ GOOD: API Endpoints Use Correct Timezone-Aware DateTime

**Status**: ✅ Properly Implemented

All major API endpoints correctly use `datetime.now(timezone.utc)` for filtering:

| Endpoint | File | Line | Implementation | Status |
|----------|------|------|-----------------|--------|
| **Events List** | `/backend/app/api/v1/events.py` | 87-89 | `datetime.now(timezone.utc)` | ✅ Correct |
| **Announcements List** | `/backend/app/api/v1/announcements.py` | 141-147 | `datetime.now(timezone.utc)` | ✅ Correct |
| **Circulation** | `/backend/app/api/v1/circulation.py` | 73-75 | `utc_now()` helper function | ✅ Correct |
| **Staff Fines** | `/backend/app/api/v1/staff_fines.py` | 67, 74 | `datetime.now(timezone.utc)` | ✅ Correct |

#### Events Filtering Logic (working correctly):
```python
# backend/app/api/v1/events.py:87-89
if upcoming:
    now = datetime.now(timezone.utc)  # ✅ TIMEZONE-AWARE
    query = query.where(Event.start_time >= now)
```

**Filter Behavior**:
- `upcoming=True` (default) → filters `Event.start_time >= now`
- Returns only future events
- Events with `start_time` in the past are excluded

---

### 2. ❌ ISSUE: Seed Data Uses Deprecated `datetime.utcnow()`

**Status**: ❌ **PROBLEMATIC** - May cause DST/timezone issues

#### Files Using Deprecated `datetime.utcnow()`:

| File | Lines | Impact | Severity |
|------|-------|--------|----------|
| `/backend/seed_demo_data.py` | 122, 163, 200, 246 | Checkouts, Holds, Fines, Staff Picks with naive datetime | **HIGH** |
| `/backend/app/services/unified_search_service.py` | Multiple | Search timing, not filtered data | MEDIUM |
| `/backend/app/services/content_flagging_service.py` | Multiple | Content flagging timestamps | MEDIUM |
| `/backend/app/services/streaming_service.py` | Multiple | Streaming service timestamps | MEDIUM |

#### Problem Example - seed_demo_data.py:
```python
# ❌ DEPRECATED NAIVE DATETIME
now = datetime.utcnow()  # No timezone info!

checkout = Checkout(
    patron_id=user.id,
    catalog_item_id=item.id,
    checkout_date=now - timedelta(days=10 + i*5 + j),  # Naive datetime
    due_date=now + timedelta(days=11 - i*5 - j),       # Naive datetime
    status="ACTIVE",
)
```

**Why This Is Problematic**:
- `datetime.utcnow()` returns a **naive datetime** (no `tzinfo`)
- Database columns are `DateTime(timezone=True)` - **timezone-aware**
- When comparing naive datetime with aware datetime in SQL:
  - PostgreSQL may assume naive datetime is in local timezone
  - DST transitions can cause incorrect filtering
  - Example: 2:00 AM becomes 3:00 AM during spring forward
  - Comparison operators may give unexpected results

**Correct Implementation**:
```python
# ✅ TIMEZONE-AWARE
from datetime import datetime, timezone
now = datetime.now(timezone.utc)  # Has tzinfo=UTC
```

---

### 3. ⚠️ ISSUE: Seed Checkout Data Has Hardcoded Past Dates

**Status**: ⚠️ **INTENTIONAL BUT CONFUSING** - Creates test data

#### File: `/backend/scripts/seed_active_checkouts.py`

```python
# Lines 59-66: Mix of current and overdue checkouts
if idx % 3 == 0:
    # Overdue (due 5 days ago)
    checkout_date = now - timedelta(days=26)
    due_date = now - timedelta(days=5)  # ⚠️ PAST DATE
else:
    # Current (due in future)
    checkout_date = now - timedelta(days=5)
    due_date = now + timedelta(days=default_loan_days - 5)  # Future
```

**Impact**:
- Seed creates ~33% overdue checkouts (intentional for testing)
- These show up in overdue reports
- Staff can test check-in workflows
- **Note**: This is intentional test data, not a bug

**Current Checkout Dates**:
```
Overdue checkout dates:
  - checkout_date: ~26 days ago
  - due_date: 5 DAYS AGO (past)

Current checkout dates:
  - checkout_date: ~5 days ago
  - due_date: ~16 days in future
```

---

### 4. ✅ GOOD: Event Seed Data Uses Correct Future Dates

**Status**: ✅ Properly Implemented

#### File: `/backend/scripts/seed_comprehensive.py` (Lines 147-255)

```python
# ✅ CORRECT: Timezone-aware, future dates
EVENTS = [
    {"title": "Neurodivergent Book Club...",
     "start_time": datetime.now(timezone.utc) + timedelta(days=7, hours=18),  # ✅
     "end_time": datetime.now(timezone.utc) + timedelta(days=7, hours=19, minutes=30),  # ✅
     ...
    },
    # All other events use similar pattern
]
```

**Sample Event Dates** (computed at seed time):
- "Neurodivergent Book Club": +7 days from now
- "Friday Cookie Social": +4 days from now
- "AI Literacy Workshop": +9 days from now
- "Sensory-Friendly Story Time": +5 days from now
- All use `datetime.now(timezone.utc)` ✅

**Why Events Appear**: All seed events have future start_times, so they pass the `upcoming=True` filter.

---

## Filter Logic Analysis

### Events API - `/events` endpoint (GET)

**Query Parameters**:
- `upcoming` (bool, default=**True**) - Only show events with `start_time >= now`
- `category` (str, optional)
- `audience` (str, optional)
- `featured_only` (bool, default=False)
- `series_id` (str, optional)
- `search` (str, optional)
- `page` (int, default=1)
- `per_page` (int, default=20)

**Filter Chain** (backend/app/api/v1/events.py:83-120):
```python
1. WHERE is_published = True          # Must be published
2. WHERE start_time >= now (if upcoming=True)  # Only future events
3. WHERE category = ? (if provided)
4. WHERE audience = ? (if provided)
5. WHERE tags @> ? (if provided)
6. WHERE is_featured = True (if featured_only=True)
7. WHERE series_id = ? (if provided)
8. WHERE title ILIKE ? OR description ILIKE ? (if search provided)
9. ORDER BY is_featured DESC, start_time ASC
10. LIMIT ? OFFSET ?                 # Pagination
```

**Hidden Events Examples**:
- Events with `is_published=False` → filtered out
- Events with `start_time < now` and `upcoming=True` → **FILTERED OUT**
- Events with category not matching filter → filtered out

---

### Announcements API - `/announcements` endpoint (GET)

**Query Parameters**:
- `active_only` (bool, default=**True**) - Filter by active status and dates
- `priority` (str, optional) - NORMAL, IMPORTANT, URGENT
- `target_audience` (str, optional)
- `homepage_only` (bool, default=False)
- `page` (int, default=1)
- `per_page` (int, default=50)

**Filter Logic** (backend/app/api/v1/announcements.py:140-147):
```python
if active_only:
    now = datetime.now(timezone.utc)
    WHERE active = True
    AND (starts_at IS NULL OR starts_at <= now)
    AND (ends_at IS NULL OR ends_at > now)
```

**Hidden Announcements Examples**:
- Announcements with `active=False` → filtered out
- Announcements with `starts_at > now` → **FILTERED OUT** (not started yet)
- Announcements with `ends_at <= now` → **FILTERED OUT** (expired)

---

## Date Fields by Model

### Event Model
- `start_time`: DateTime(timezone=True) - When event begins
- `end_time`: DateTime(timezone=True) - When event ends
- `created_at`: DateTime(timezone=True), server_default=func.now()
- `updated_at`: DateTime(timezone=True), onupdate=func.now()
- `is_published`: Boolean (default=True) - Controls visibility

### Checkout Model
- `checked_out_at`: DateTime(timezone=True), server_default=func.now()
- `due_date`: DateTime(timezone=True) - When item is due
- `returned_at`: DateTime(timezone=True), nullable - When returned
- `updated_at`: DateTime(timezone=True), onupdate=func.now()

### Hold Model
- `created_at`: DateTime(timezone=True), server_default=func.now()
- `expires_at`: DateTime(timezone=True), nullable - When hold expires if ready
- `notified_at`: DateTime(timezone=True), nullable - When patron was notified
- `reminder_sent_at`: DateTime(timezone=True), nullable
- `updated_at`: DateTime(timezone=True), onupdate=func.now()

### Announcement Model
- `starts_at`: DateTime(timezone=True), nullable - When to show announcement
- `ends_at`: DateTime(timezone=True), nullable - When to stop showing
- `created_at`: DateTime(timezone=True)
- `updated_at`: DateTime(timezone=True)
- `active`: Boolean (controls visibility)

### Fine Model
- `created_at`: DateTime(timezone=True)
- `paid_at`: DateTime(timezone=True), nullable - When paid
- `waived_at`: DateTime(timezone=True), nullable - When waived
- `updated_at`: DateTime(timezone=True)

---

## Timezone Handling Architecture

### UTC Utilities Available
**File**: `/backend/app/core/datetime_utils.py`

```python
def utc_now() -> datetime:
    """Get current UTC time (timezone-aware)"""
    return datetime.now(UTC)

def ensure_utc(dt: datetime | None) -> datetime | None:
    """Convert any datetime to UTC (handles naive datetimes)"""
    # Warns if converting naive datetime
    # Converts if timezone mismatched
    # Returns UTC if already UTC

def time_ago_utc(hours=0, days=0, ...):
    """Get UTC datetime from specified time ago"""

def time_from_now_utc(hours=0, days=0, ...):
    """Get UTC datetime from specified time in future"""
```

### Branch-Specific Timezone Support
**File**: `/backend/app/core/timezone_utils.py`

```python
def utc_to_local(utc_dt, timezone_str):
    """Convert UTC to local timezone (e.g., "America/New_York")"""

def local_to_utc(local_dt, timezone_str):
    """Convert local timezone to UTC"""

def get_branch_timezone(db, branch_id):
    """Async lookup of branch's configured timezone"""

def format_datetime_local(utc_dt, timezone_str):
    """Format UTC datetime in local timezone for display"""
```

**US Timezones Supported**:
- America/New_York (ET)
- America/Chicago (CT)
- America/Denver (MT)
- America/Phoenix (MST, no DST)
- America/Los_Angeles (PT)
- And more...

---

## Root Cause of Hidden Data

### Scenario 1: Old Seed Data
```
1. Seed runs at Jan 1, 2026 with datetime.utcnow()
   ✓ Creates data with dates around Jan 1, 2026

2. Today is Feb 5, 2026
   ✓ Data is 35+ days old

3. API called with upcoming=True
   ✓ Filters Event.start_time >= datetime.now(timezone.utc)  [Feb 5 UTC]

4. Old event with start_time = Jan 5, 2026 [naive]
   ❌ Fails comparison
   ❌ EVENT IS HIDDEN
```

### Scenario 2: DST Transition Issue
```
1. Seed creates event on Mar 8, 2026 (DST begins)
   now = datetime.utcnow()  # Returns 2:30 AM naive

2. Database interprets naive datetime as local time
   Might interpret as 2:30 AM EDT (not UTC!)

3. Comparison with timezone-aware UTC datetime
   ❌ Mismatch causes incorrect filtering
   ❌ EVENT MAY BE HIDDEN OR SHOWN INCORRECTLY
```

### Scenario 3: `published` Flag Not Set
```
1. Event created with is_published=False

2. API filters WHERE is_published = True

3. Event doesn't appear in list
   ✓ This is working as designed
```

---

## Verification Queries

### Check for Hidden Events (Past start_time)
```sql
SELECT id, title, start_time, is_published,
       NOW() AT TIME ZONE 'UTC' as current_utc,
       start_time AT TIME ZONE 'UTC' as event_time_utc
FROM events
WHERE start_time < NOW() AT TIME ZONE 'UTC'
  AND is_published = True
ORDER BY start_time DESC;
```

### Check for Unpublished Events
```sql
SELECT id, title, start_time, is_published
FROM events
WHERE is_published = False
ORDER BY created_at DESC
LIMIT 10;
```

### Check for Upcoming Events (shown by API)
```sql
SELECT id, title, start_time, is_published,
       EXTRACT(EPOCH FROM (start_time - NOW() AT TIME ZONE 'UTC')) / 86400 as days_until
FROM events
WHERE start_time >= NOW() AT TIME ZONE 'UTC'
  AND is_published = True
ORDER BY start_time ASC
LIMIT 10;
```

### Check for Expired Holds
```sql
SELECT id, user_id, item_id, status,
       expires_at,
       NOW() AT TIME ZONE 'UTC' as current_utc,
       (expires_at < NOW() AT TIME ZONE 'UTC') as is_expired
FROM holds
WHERE status = 'ready'
ORDER BY expires_at ASC;
```

### Check for Overdue Checkouts
```sql
SELECT id, user_id, item_id, status,
       due_date,
       NOW() AT TIME ZONE 'UTC' as current_utc,
       (due_date < NOW() AT TIME ZONE 'UTC') as is_overdue
FROM checkouts
WHERE status = 'active'
ORDER BY due_date ASC;
```

---

## Recommendations for Fixes

### Priority 1: Fix seed_demo_data.py (High Impact)
**File**: `/backend/seed_demo_data.py`

Replace lines 122, 163, 200, 246:
```python
# ❌ OLD
now = datetime.utcnow()

# ✅ NEW
from datetime import timezone
now = datetime.now(timezone.utc)
```

### Priority 2: Fix datetime.utcnow() Usage in Services
**Files**:
- `/backend/app/services/unified_search_service.py`
- `/backend/app/services/content_flagging_service.py`
- `/backend/app/services/streaming_service.py`

Replace all `datetime.utcnow()` with:
```python
from app.core.datetime_utils import utc_now
# Use: utc_now()
```

### Priority 3: Add Data Validation
Ensure all seed scripts validate dates are timezone-aware:
```python
def validate_seed_dates(data):
    """Ensure all datetime fields are timezone-aware"""
    for record in data:
        for field in ['created_at', 'start_time', 'due_date', ...]:
            if isinstance(record.get(field), datetime):
                assert record[field].tzinfo is not None, \
                    f"Naive datetime in {field}: {record[field]}"
```

### Priority 4: Add Test Coverage
Test that:
1. All seed data has timezone-aware datetimes
2. API filters correctly handle timezone boundaries
3. DST transitions don't break filtering
4. Expired data is correctly hidden

---

## Summary Table: Date Filtering Issues

| Issue | Location | Severity | Status | Fix |
|-------|----------|----------|--------|-----|
| Deprecated `datetime.utcnow()` | seed_demo_data.py | HIGH | ❌ Open | Use `datetime.now(timezone.utc)` |
| Deprecated `datetime.utcnow()` | streaming_service.py | MEDIUM | ❌ Open | Use `utc_now()` utility |
| Deprecated `datetime.utcnow()` | content_flagging_service.py | MEDIUM | ❌ Open | Use `utc_now()` utility |
| Deprecated `datetime.utcnow()` | unified_search_service.py | MEDIUM | ❌ Open | Use `utc_now()` utility |
| DST transition vulnerability | Seed scripts | MEDIUM | ⚠️ Potential | Always use UTC-aware datetimes |
| Old seed data with past dates | Various seed files | INFO | ⚠️ Intentional | Consider re-seeding or updating dates |
| `upcoming=True` default hides past events | events.py | EXPECTED | ✅ Working | Document in API docs |
| `active_only=True` default hides expired announcements | announcements.py | EXPECTED | ✅ Working | Document in API docs |

---

## Testing the Fixes

After applying fixes, verify with:

```bash
# 1. Check seed data integrity
python backend/scripts/verify_seed_data.py

# 2. Query current events count
curl "http://localhost:8000/api/v1/events?upcoming=true"

# 3. Query past events (should be empty with upcoming=true)
curl "http://localhost:8000/api/v1/events?upcoming=false"

# 4. Check for timezone-aware datetimes in DB
psql postgresql://... -c \
  "SELECT tzname FROM pg_timezone_names LIMIT 1"

# 5. Verify API response timestamps have timezone info
curl "http://localhost:8000/api/v1/events" | jq '.data[0].start_time'
# Should return: "2026-02-12T18:00:00+00:00" or similar
```

---

## Notes

- All database DateTime columns properly use `DateTime(timezone=True)`
- Server defaults use `func.now()` which respects database timezone setting
- API endpoints properly use `datetime.now(timezone.utc)` for filtering
- Timezone utilities are available but not consistently used
- Branch-specific timezone handling is available but not used in filtering
- DST transitions could cause issues if naive datetimes are compared with aware datetimes
