# Quick Fix Guide: Date Filter Issues

## Issue #1: Deprecated datetime.utcnow() in seed_demo_data.py

**Problem**: Using naive datetimes can cause DST issues

**File**: `backend/seed_demo_data.py`

**Locations to Fix**:

1. **Line 122** - Checkouts seeding
```python
# ❌ BEFORE
now = datetime.utcnow()

# ✅ AFTER
from datetime import timezone
now = datetime.now(timezone.utc)
```

2. **Line 163** - Holds seeding
```python
# ❌ BEFORE
now = datetime.utcnow()

# ✅ AFTER
now = datetime.now(timezone.utc)
```

3. **Line 200** - Fines seeding
```python
# ❌ BEFORE
now = datetime.utcnow()

# ✅ AFTER
now = datetime.now(timezone.utc)
```

4. **Line 246** - Staff picks seeding
```python
# ❌ BEFORE
now = datetime.utcnow()

# ✅ AFTER
now = datetime.now(timezone.utc)
```

---

## Issue #2: Deprecated datetime.utcnow() in Services

### File: `backend/app/services/unified_search_service.py`

**Lines with issues**:
- Line with `start_time = datetime.utcnow()`
- Line with `elapsed_ms = (datetime.utcnow() - start_time)...`

**Fix**:
```python
# ❌ BEFORE
from datetime import datetime
start_time = datetime.utcnow()

# ✅ AFTER
from app.core.datetime_utils import utc_now
start_time = utc_now()
```

### File: `backend/app/services/content_flagging_service.py`

**Lines with issues**:
- `thirty_days_ago = datetime.utcnow() - timedelta(days=30)`
- `"analysis_timestamp": datetime.utcnow().isoformat()`
- `flag.resolved_at = datetime.utcnow()`
- `cutoff_date = datetime.utcnow() - timedelta(days=days)`

**Fix**:
```python
# ❌ BEFORE
thirty_days_ago = datetime.utcnow() - timedelta(days=30)

# ✅ AFTER
from app.core.datetime_utils import utc_now, time_ago_utc
thirty_days_ago = time_ago_utc(days=30)
```

### File: `backend/app/services/streaming_service.py`

**Multiple occurrences** (~15+ lines):
- `config.updated_at = datetime.utcnow()`
- `now = datetime.utcnow()`
- `budget.updated_at = datetime.utcnow()`
- `limit.limit_reset_date <= datetime.utcnow()`
- `db_item.last_synced_at = datetime.utcnow()`
- `checkout.returned_at = datetime.utcnow()`

**Fix**: Replace all `datetime.utcnow()` with `utc_now()` from utilities.

---

## Understanding the API Filters

### Events API - Why Events Are Hidden

**File**: `backend/app/api/v1/events.py:70-90`

```python
@router.get("", response_model=PaginatedResponse[EventWithStats])
async def list_events(
    upcoming: bool = Query(True, description="Only show upcoming events"),  # ← DEFAULT IS TRUE
    ...
):
    query = select(Event).where(Event.is_published == True)

    if upcoming:  # ← FILTERS OUT PAST EVENTS
        now = datetime.now(timezone.utc)
        query = query.where(Event.start_time >= now)  # ← ONLY FUTURE EVENTS
```

**Why Events Disappear**:
1. `upcoming=True` is the default
2. Events with `start_time < now` are filtered out
3. To see all events including past ones: `GET /api/v1/events?upcoming=false`

---

### Announcements API - Why Announcements Are Hidden

**File**: `backend/app/api/v1/announcements.py:110-147`

```python
@router.get("", response_model=List[AnnouncementResponse])
async def list_announcements(
    active_only: bool = Query(default=True, ...)  # ← DEFAULT IS TRUE
    ...
):
    if active_only:  # ← FILTERS OUT INACTIVE/EXPIRED
        now = datetime.now(timezone.utc)
        query = query.where(Announcement.active == True)
        query = query.where(
            or_(Announcement.starts_at == None, Announcement.starts_at <= now)
        ).where(
            or_(Announcement.ends_at == None, Announcement.ends_at > now)
        )
```

**Why Announcements Disappear**:
1. `active_only=True` is the default
2. Announcements with `active=False` are filtered out
3. Announcements with `starts_at > now` (future) are filtered out
4. Announcements with `ends_at <= now` (expired) are filtered out

---

## Seed Data Analysis

### Current Issues

#### seed_demo_data.py
- Uses **DEPRECATED** `datetime.utcnow()` ❌
- Creates naive datetimes (no timezone)
- Can cause DST transition bugs
- Affects: Checkouts, Holds, Fines, Staff Picks

**Impact**:
- High risk for timezone-related bugs
- Works most of the time, fails during DST transitions
- May work differently between seasons

#### seed_comprehensive.py
- Uses **CORRECT** `datetime.now(timezone.utc)` ✅
- Creates timezone-aware datetimes
- No DST issues
- Affects: Events, Announcements, AI Tools, Staff Bios

**Impact**:
- Events display correctly
- No timezone-related issues

#### seed_active_checkouts.py
- Uses **CORRECT** `datetime.now(timezone.utc)` ✅
- **INTENTIONALLY** creates ~33% overdue checkouts for testing
- Overdue date: 5 days ago (line 62)
- **This is expected** for staff testing workflows

**Impact**:
- Checkouts correctly show as overdue
- Useful for testing check-in workflows
- This is not a bug

---

## Test Cases

### Test 1: Check for Hidden Events
```bash
# Should return events with future start_time
curl "http://localhost:8000/api/v1/events?upcoming=true" | jq '.data | length'

# Should return ALL events (including past)
curl "http://localhost:8000/api/v1/events?upcoming=false" | jq '.data | length'
```

### Test 2: Verify Timezone Awareness in API Response
```bash
curl "http://localhost:8000/api/v1/events" | jq '.data[0].start_time'

# Should look like:
# "2026-02-12T18:00:00+00:00"  ✅ Has timezone
# "2026-02-12T18:00:00"         ❌ Missing timezone
```

### Test 3: Check Seed Data Timezone Awareness
```bash
# Query database directly
psql postgresql://lsc:...@database:5432/lsc_library
SELECT id, start_time, start_time AT TIME ZONE 'UTC'
FROM events LIMIT 5;

# Should show timezone info in second column
```

### Test 4: DST Transition Test (March 8-10, 2026)
```python
# Schedule test on DST boundary
from datetime import datetime, timezone, timedelta

# Test on: March 8, 2026 (2:00 AM becomes 3:00 AM)
dst_date = datetime(2026, 3, 8, 1, 30, tzinfo=timezone.utc)

# Create event near DST transition
event_time = dst_date + timedelta(hours=1)  # 2:30 AM UTC

# Verify filtering still works correctly
```

---

## Priority List

### 🔴 URGENT (Do first)
1. Fix `seed_demo_data.py` - 4 lines to change
2. Re-run seeding with fixed code
3. Test events and checkouts display correctly

### 🟡 HIGH (Do next)
1. Fix `streaming_service.py` - Multiple lines to change
2. Fix `content_flagging_service.py` - 4 lines to change
3. Fix `unified_search_service.py` - 2 lines to change

### 🟢 MEDIUM (Do soon)
1. Add validation tests for timezone awareness
2. Add pre-commit hook to prevent `datetime.utcnow()` usage
3. Update documentation

---

## Validation Checklist

- [ ] All `datetime.utcnow()` replaced with timezone-aware equivalents
- [ ] All seed scripts use `datetime.now(timezone.utc)` or utilities
- [ ] API endpoints return timestamps with timezone info (`+00:00` or `Z`)
- [ ] Events API properly filters by `start_time >= now` when `upcoming=True`
- [ ] Announcements API properly filters by `starts_at` and `ends_at`
- [ ] Database seed verification queries return expected counts
- [ ] No timezone-related test failures
- [ ] Documentation updated with filter behavior

---

## Related Files (No Changes Needed)

These files are already correct and don't need changes:

✅ `backend/app/api/v1/events.py` - Uses correct timezone handling
✅ `backend/app/api/v1/announcements.py` - Uses correct timezone handling
✅ `backend/app/api/v1/circulation.py` - Uses correct timezone handling
✅ `backend/app/core/datetime_utils.py` - Provides correct utilities
✅ `backend/app/core/timezone_utils.py` - Provides timezone conversion
✅ `backend/scripts/seed_comprehensive.py` - Already uses timezone-aware
✅ `backend/scripts/seed_active_checkouts.py` - Already uses timezone-aware
✅ `backend/app/models/event.py` - Model definition correct
✅ `backend/app/models/circulation.py` - Model definitions correct
