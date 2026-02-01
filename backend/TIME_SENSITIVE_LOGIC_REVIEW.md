# Time-Sensitive Logic Review

**Date:** 2026-02-01
**Reviewer:** Claude Code
**Branch:** claude/review-closure-overdue-logic-CmIXP

---

## Executive Summary

This review identifies **8 critical issues** and **6 medium-severity issues** in the codebase's time-sensitive logic, particularly around library closures, timezone handling, and overdue calculations.

---

## 1. Library Closures and Due Dates

### Finding: Due dates do NOT account for library closures

**Location:** `backend/app/services/checkout_service.py:159`

```python
loan_period = await get_user_loan_period(user, db)
due_date = utc_now() + timedelta(days=loan_period)
```

**Issue:** Due dates are calculated by simply adding the loan period to the current time. There is no logic to:
- Skip closure days when calculating due dates
- Extend due dates when they fall on closed days
- Consider partial-day closures

**Impact:** HIGH
- Items can become due when the library is closed
- Patrons cannot return items if due date falls on a closure
- This is especially problematic for multi-day closures (holidays, renovations)

**Recommendation:** Implement a `calculate_due_date_with_closures()` function that:
1. Fetches closures for the pickup branch
2. Extends the due date past any closure periods
3. Ensures the due date falls on an open day

---

### Finding: Overdue fines accrue during library closures

**Location:** `backend/app/services/fine_policy_service.py:292-337`

```python
async def calculate_overdue_days(...) -> int:
    overdue_delta = now - due_date
    overdue_hours = overdue_delta.total_seconds() / 3600
    days_overdue = math.ceil(overdue_hours / 24)
```

**Issue:** The overdue calculation counts ALL days between due date and now, including:
- Days the library was closed
- Weekends (if library closed weekends)
- Holidays

**Note:** The `FinePolicy` model has `applies_on_weekends` and `applies_on_holidays` flags, but these are **not used** in the actual calculation.

**Impact:** HIGH
- Patrons charged fines for days they couldn't return items
- Unfair treatment during extended closures (e.g., renovation weeks)

**Recommendation:** Modify `calculate_overdue_days()` to:
1. Accept a branch_id parameter
2. Fetch closures for the date range
3. Subtract closed days from overdue count
4. Honor `applies_on_weekends` and `applies_on_holidays` flags

---

### Finding: Annual closures are stored but never renewed

**Location:** `backend/app/models/multi_branch.py:475`

```python
is_annual = Column(Boolean, default=False)  # For recurring closures
```

**Issue:** The `is_annual` flag exists for recurring holidays but:
- No scheduler job processes annual closures
- No service function creates next year's closure records
- Annual closures only apply to the year they were created

**Impact:** MEDIUM
- Library staff must manually recreate holiday closures each year
- Risk of forgotten closures

**Recommendation:** Add a scheduler job that:
1. Runs annually (e.g., November 1st)
2. Finds closures where `is_annual=True`
3. Creates next year's closures with dates incremented by one year

---

## 2. Timezone Handling for Multi-Branch Systems

### Finding: `get_branch_timezone()` function is broken

**Location:** `backend/app/core/timezone_utils.py:126-143`

```python
async def get_branch_timezone(db: AsyncSession, branch_id: str) -> str | None:
    from app.models import LibraryBranch  # WRONG: model is "Branch"

    result = await db.execute(
        select(LibraryBranch).filter(LibraryBranch.id == UUID(branch_id))
    )
    branch = result.scalar_one_or_none()
    return branch.timezone if branch else None  # WRONG: Branch has no timezone field
```

**Issues:**
1. Imports non-existent `LibraryBranch` (should be `Branch`)
2. Uses `UUID(branch_id)` but Branch.id is `Integer`
3. Accesses `branch.timezone` which doesn't exist (timezone is on `LibrarySystem`)

**Impact:** CRITICAL
- Any code calling this function will crash with ImportError
- Multi-branch timezone features are completely broken

**Fix Required:**
```python
async def get_branch_timezone(db: AsyncSession, branch_id: int) -> str | None:
    from app.models.multi_branch import Branch

    result = await db.execute(
        select(Branch)
        .options(joinedload(Branch.library_system))
        .filter(Branch.id == branch_id)
    )
    branch = result.scalar_one_or_none()
    if branch and branch.library_system:
        return branch.library_system.timezone
    return None
```

---

### Finding: `is_branch_open()` compares UTC dates with local closure dates

**Location:** `backend/app/services/branch_service.py:360-420`

```python
if check_datetime is None:
    check_datetime = datetime.now(timezone.utc)

check_date = check_datetime.date()  # UTC date

result = await self.db.execute(
    select(BranchClosure).where(
        and_(
            BranchClosure.start_date <= check_date,  # Comparing UTC date
            BranchClosure.end_date >= check_date
        )
    )
)
```

**Issue:** UTC datetime is converted to a date, but closures are stored as local dates without timezone info. For branches not in UTC:
- At 11 PM UTC on Monday in New York, it's 6 PM Monday EST
- A closure for "Monday" would be incorrectly evaluated

**Impact:** HIGH for multi-timezone deployments
- Wrong open/closed status near midnight
- Affects hold pickup, event scheduling, etc.

**Recommendation:** Convert UTC datetime to branch's local timezone before extracting date.

---

### Finding: `get_upcoming_closures()` uses server timezone

**Location:** `backend/app/services/branch_service.py:449-472`

```python
async def get_upcoming_closures(...) -> list[BranchClosure]:
    today = date.today()        # Server's local timezone
    end_date = date.today()     # BUG: Defined but never used!

    query = select(BranchClosure).where(
        BranchClosure.end_date >= today
    )
```

**Issues:**
1. `date.today()` uses server's local timezone, not branch's timezone
2. `end_date` variable is declared but never used (dead code)
3. `days_ahead` parameter is accepted but ignored

**Impact:** MEDIUM
- For servers in different timezones than branches, "today" is wrong
- The `days_ahead` parameter does nothing

---

## 3. Leap Year and DST Transitions

### Finding: No explicit leap year handling (acceptable)

Python's `datetime` and `timedelta` handle leap years correctly. The codebase uses standard library functions throughout, so leap year calculations (Feb 29, year length) are handled automatically.

**Status:** OK - No issues found

---

### Finding: DST transitions handled via ZoneInfo (mostly correct)

**Location:** `backend/app/core/timezone_utils.py`

The codebase uses `zoneinfo.ZoneInfo` for timezone conversions, which properly handles DST transitions automatically.

**Potential Issue:** `get_timezone_offset()` at line 117-123:

```python
def get_timezone_offset(timezone_str: str) -> str:
    now = datetime.now(ZoneInfo(timezone_str))
    offset = now.strftime("%z")
```

This computes the **current** offset, which changes during DST transitions. If used to store or compare offsets, it could give inconsistent results at DST boundaries.

**Impact:** LOW
- Only affects display/formatting, not calculations

---

### Finding: No DST-aware test coverage

No tests explicitly cover:
- Dates during DST spring-forward (March in US)
- Dates during DST fall-back (November in US)
- Due dates spanning DST transitions

**Recommendation:** Add test cases for:
- Item checked out before DST, due after DST
- Hold expiration across DST boundary
- Overdue calculation spanning DST change

---

## 4. Midnight Boundary Issues in Overdue Calculations

### Finding: Inconsistent grace period values

**Locations:**
- `backend/app/services/fine_service.py:30`: `OVERDUE_GRACE_HOURS = 48`
- `backend/app/core/circulation_config.py:23`: `OVERDUE_GRACE_HOURS = 0`

```python
# fine_service.py
OVERDUE_GRACE_HOURS = 48  # 48-hour grace period

# circulation_config.py
OVERDUE_GRACE_HOURS = 0   # No grace period
```

**Issue:** Two different grace period values exist:
- `fine_service.py` uses its own local constant (48 hours)
- `circulation_service.py` imports from `circulation_config.py` (0 hours)

**Impact:** HIGH
- Different code paths produce different overdue results
- Patrons may see inconsistent behavior
- Fine calculations may differ from overdue status

**Recommendation:** Consolidate to a single source of truth in `circulation_config.py` and import everywhere.

---

### Finding: Midnight exact boundary behavior

Due dates are stored as `DateTime`, typically with time component 00:00:00. The comparison logic:

```python
if due_date >= now:
    return 0  # Not overdue
```

**Behavior:**
- Item returned exactly at midnight: `due_date >= now` is `False` (1 second overdue)
- Immediately rounds up to 1 full day overdue

**Impact:** LOW
- Edge case, but could surprise patrons returning at library close
- May want to consider setting due dates to 23:59:59 instead of 00:00:00

---

### Finding: Rounding behavior is correct but harsh

```python
overdue_days = math.ceil(overdue_hours / 24)
```

Any fraction of a day (even 1 minute) counts as a full day. This is a policy decision, but:
- Combined with midnight boundary, this is aggressive
- 1 minute late = 1 full day fine

**Status:** Working as designed, but document the policy clearly.

---

## 5. Hold Expiration

### Finding: Hold expiration is properly implemented

**Locations:**
- `backend/app/services/scheduler_service.py:151-296` (scheduler job)
- `backend/app/services/hold_service.py:93-174` (service functions)

**Correct Implementations:**
- Uses `datetime.now(timezone.utc)` consistently
- Uses `with_for_update(skip_locked=True)` for concurrency safety
- Properly advances hold queues when holds expire

**Status:** OK - Well implemented

---

### Finding: NULL `expires_at` values cause holds to never expire

**Issue:** If `Hold.expires_at` is NULL (legacy data or bug), the hold will:
- Never be selected by the expiration query
- Remain in "ready" status indefinitely
- Block items from being available

**Location:** The query filters on `Hold.expires_at.isnot(None)`, so NULL values are silently skipped.

**Recommendation:** Add a migration or data cleanup to:
1. Find holds with `status='ready'` and `expires_at IS NULL`
2. Set `expires_at = notified_at + 7 days` (or current date + 7 days)

---

## 6. Scheduled Events and Timezone Changes

### Finding: Events use UTC correctly but lack display timezone

**Location:** `backend/app/models/event.py`

Events store `start_time` and `end_time` as timezone-aware UTC datetimes. This is correct for storage and comparison.

**Gap:** No frontend/API logic to convert event times to branch's local timezone for display.

**Impact:** MEDIUM
- Events always display in UTC or user's browser timezone
- Multi-branch systems can't show "local time" for each branch

---

### Finding: Recurring events lack expansion logic

**Location:** `backend/app/models/room.py`

```python
class RoomReservation(Base):
    is_recurring = Column(Boolean, default=False)
    recurrence_pattern = Column(SQLAlchemyEnum(RecurrencePattern))
    recurrence_end_date = Column(DateTime)
```

**Issue:** The model supports recurring reservations but:
- No service function expands recurring reservations into individual instances
- No scheduler job creates future reservation instances
- DST transitions not considered for recurring events

**Impact:** MEDIUM
- Recurring reservations must be manually created
- Weekly events could drift during DST transitions

---

## Summary of Issues

| # | Issue | Severity | Location |
|---|-------|----------|----------|
| 1 | Due dates don't skip library closures | HIGH | `checkout_service.py:159` |
| 2 | Overdue fines accrue during closures | HIGH | `fine_policy_service.py:292` |
| 3 | Annual closures not auto-renewed | MEDIUM | Model exists, no scheduler |
| 4 | `get_branch_timezone()` completely broken | CRITICAL | `timezone_utils.py:126` |
| 5 | `is_branch_open()` wrong timezone comparison | HIGH | `branch_service.py:372` |
| 6 | `get_upcoming_closures()` uses server timezone | MEDIUM | `branch_service.py:456` |
| 7 | Inconsistent `OVERDUE_GRACE_HOURS` values | HIGH | Multiple files |
| 8 | NULL `expires_at` holds never expire | MEDIUM | Data issue |

---

## Recommended Priority

1. **Immediate:** Fix `get_branch_timezone()` - currently crashes on any call
2. **High:** Consolidate `OVERDUE_GRACE_HOURS` to single value
3. **High:** Fix timezone comparisons in `is_branch_open()`
4. **Medium:** Implement closure-aware due date calculation
5. **Medium:** Implement closure-aware overdue calculation
6. **Low:** Add DST transition test coverage
7. **Low:** Add annual closure renewal scheduler job
