# Timezone Guide for LSC Backend Developers

## Quick Reference

### Always Use Timezone-Aware Datetimes

When working with datetimes in the LSC backend, **always use timezone-aware datetimes** to ensure correct comparisons with database values.

### The Right Way

```python
from datetime import datetime, timezone

# Correct - timezone-aware
now = datetime.now(timezone.utc)

# Correct - comparing with database datetime
if checkout.due_date < datetime.now(timezone.utc):
    # Item is overdue
```

### The Wrong Way (DO NOT USE)

```python
# WRONG - timezone-naive
now = datetime.now()

# WRONG - deprecated
now = datetime.utcnow()

# WRONG - comparing aware with naive
if checkout.due_date < datetime.now().replace(tzinfo=None):
    # This may give wrong results!
```

## Import Statement

Every file that uses datetime should have:

```python
from datetime import datetime, timezone
```

## Common Patterns

### Recording Current Timestamp in Database

```python
# Correct
item.updated_at = datetime.now(timezone.utc)
item.completed_at = datetime.now(timezone.utc)
```

### Comparing Dates from Database

```python
# Correct - both sides timezone-aware
if item.due_date < datetime.now(timezone.utc):
    item.is_overdue = True
```

### Handling Database Values That May Be Naive

Some database values might be timezone-naive if they were created before these fixes. Handle them defensively:

```python
# Defensive pattern (handles both naive and aware)
db_datetime = item.created_at  # Could be naive or aware
aware_dt = db_datetime if db_datetime.tzinfo else db_datetime.replace(tzinfo=timezone.utc)

# Now safe to compare
if aware_dt < datetime.now(timezone.utc):
    # ...
```

### Display Formatting (Local/Display-Only)

For display purposes only, you can use naive datetimes with strftime:

```python
# OK for display formatting only
date_str = datetime.now().strftime("%B %d, %Y")
year = datetime.now().year
```

## What Was Fixed

### Critical Issues Resolved (3 major areas)

1. **Vote Timing** (`board.py`, `board/voting.py`)
   - Voting periods now enforce correctly
   - Votes open/close at the right time

2. **Announcements** (`models/announcements.py`)
   - Announcements display in correct time windows
   - Active status checks are accurate

3. **Hold Management** (`circulation.py`)
   - Holds expire at correct time
   - No more 8+ hour discrepancies

### Other Major Fixes

- **Due Date Detection**: Overdue items detected correctly
- **Fine Calculations**: Fines calculated with correct dates
- **Learning Progress**: Timestamps align with database
- **Analytics**: All time-based reports accurate

## Testing Your Changes

When you modify datetime-related code:

1. **Use timezone-aware datetimes in all comparisons**
   ```python
   datetime.now(timezone.utc)  # Always use this
   ```

2. **Test edge cases**
   - Midnight boundary
   - Month/year boundary
   - Daylight saving time transitions (if applicable)

3. **Validate database consistency**
   - Ensure values stored match assumptions
   - Check that comparisons work in both directions

## Common Mistakes

### Mistake 1: Forgetting the Import
```python
# WRONG - will cause NameError
now = datetime.now(timezone.utc)
```

```python
# CORRECT
from datetime import datetime, timezone
now = datetime.now(timezone.utc)
```

### Mistake 2: Stripping Timezone Info
```python
# WRONG - defeats the purpose of the fix
if db_date < datetime.now(timezone.utc).replace(tzinfo=None):
    # This can give wrong results!
```

```python
# CORRECT - both sides timezone-aware
if db_date < datetime.now(timezone.utc):
    # Safe comparison
```

### Mistake 3: Using Deprecated Function
```python
# WRONG - deprecated in Python 3
now = datetime.utcnow()
```

```python
# CORRECT
now = datetime.now(timezone.utc)
```

### Mistake 4: Mixing Aware and Naive
```python
# WRONG - comparing aware with naive
now_aware = datetime.now(timezone.utc)
db_date_naive = model.created_at  # May be naive
if now_aware < db_date_naive:  # TypeError or wrong result!
```

```python
# CORRECT - handle both cases
now_aware = datetime.now(timezone.utc)
db_date = model.created_at
db_date_aware = db_date if db_date.tzinfo else db_date.replace(tzinfo=timezone.utc)
if now_aware < db_date_aware:  # Safe
```

## Code Review Checklist

When reviewing datetime-related code:

- [ ] All `datetime.now()` calls have `timezone.utc` parameter
- [ ] No `datetime.utcnow()` calls exist
- [ ] Import includes `from datetime import datetime, timezone`
- [ ] All datetime comparisons are between aware datetimes
- [ ] Display-only code uses `.strftime()` for formatting
- [ ] No `.replace(tzinfo=None)` in comparison logic

## File Structure

All files in `/opt/lsc/backend/app` that use datetimes have been fixed:

- **52 files** now use `datetime.now(timezone.utc)`
- **55 files** have proper timezone imports
- **185+ instances** of timezone-aware datetime calls

Key files to know:
- `/opt/lsc/backend/app/api/v1/board.py` - 21 instances
- `/opt/lsc/backend/app/services/analytics_service.py` - 13 instances
- `/opt/lsc/backend/app/api/v1/reports.py` - 9 instances

## References

- [Python datetime documentation](https://docs.python.org/3/library/datetime.html)
- [timezone class](https://docs.python.org/3/library/datetime.html#timezone-objects)
- `/opt/lsc/backend/TIMEZONE_FIX_REPORT.md` - Complete technical report

## Support

If you encounter timezone-related issues:

1. Check that you're using `datetime.now(timezone.utc)`
2. Verify imports are correct
3. Review the patterns in nearby code
4. Reference the examples above
5. See the full report for detailed changes

## Summary

**Rule**: Always use `datetime.now(timezone.utc)` for any datetime that will be compared with database values.

**Pattern**:
```python
from datetime import datetime, timezone

now = datetime.now(timezone.utc)
```

**Never**: Use `datetime.now()` without timezone for database comparisons.
