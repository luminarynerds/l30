# N+1 Query Pattern Detection Report

**Generated**: True

## Summary

- **Service Files Scanned**: 217
- **Total Loops Found**: 1085
- **Potential N+1 Patterns**: 277

### By Severity

- 🔴 **High**: 208 (Loop variable used in query)
- 🟡 **Medium**: 69 (Query in loop, unclear usage)
- 🟢 **Low**: 0 (Uses eager loading)

## 🔴 High Severity N+1 Patterns

These are definite N+1 queries that should be fixed immediately.

### 1. app/services/series_management_service.py (Lines 370-371)

**Loop:**
```python
# Line 370
for h in history:
```

**Query in Loop:**
```python
# Line 371
work = await self.db.get(BibframeWork, h.bibframe_work_id)
```

**Fix:**
```python
# Use eager loading instead:
# Option 1: joinedload (for many-to-one, one-to-one)
# items = db.query(Model).options(joinedload(Model.relationship)).all()

# Option 2: selectinload (for one-to-many, many-to-many)
# items = db.query(Model).options(selectinload(Model.relationship)).all()
```

### 2. app/services/makerspace_service.py (Lines 1849-1852)

**Loop:**
```python
# Line 1849
for r in reservations:
```

**Query in Loop:**
```python
# Line 1852
by_resource_type[rtype] = by_resource_type.get(rtype, Decimal("0.00")) + (
```

**Fix:**
```python
# Use eager loading instead:
# Option 1: joinedload (for many-to-one, one-to-one)
# items = db.query(Model).options(joinedload(Model.relationship)).all()

# Option 2: selectinload (for one-to-many, many-to-many)
# items = db.query(Model).options(selectinload(Model.relationship)).all()
```

### 3. app/services/makerspace_service.py (Lines 1859-1861)

**Loop:**
```python
# Line 1859
for r in reservations:
```

**Query in Loop:**
```python
# Line 1861
resource_revenues[r.resource.id] = resource_revenues.get(
```

**Fix:**
```python
# Use eager loading instead:
# Option 1: joinedload (for many-to-one, one-to-one)
# items = db.query(Model).options(joinedload(Model.relationship)).all()

# Option 2: selectinload (for one-to-many, many-to-many)
# items = db.query(Model).options(selectinload(Model.relationship)).all()
```

### 4. app/services/preference_learning_service.py (Lines 275-281)

**Loop:**
```python
# Line 275
for day in DAY_NAMES:
```

**Query in Loop:**
```python
# Line 281
given = swap_patterns["given_away_days"].get(day, 0)
```

**Fix:**
```python
# Use eager loading instead:
# Option 1: joinedload (for many-to-one, one-to-one)
# items = db.query(Model).options(joinedload(Model.relationship)).all()

# Option 2: selectinload (for one-to-many, many-to-many)
# items = db.query(Model).options(selectinload(Model.relationship)).all()
```

### 5. app/services/preference_learning_service.py (Lines 275-282)

**Loop:**
```python
# Line 275
for day in DAY_NAMES:
```

**Query in Loop:**
```python
# Line 282
sought = swap_patterns["sought_days"].get(day, 0)
```

**Fix:**
```python
# Use eager loading instead:
# Option 1: joinedload (for many-to-one, one-to-one)
# items = db.query(Model).options(joinedload(Model.relationship)).all()

# Option 2: selectinload (for one-to-many, many-to-many)
# items = db.query(Model).options(selectinload(Model.relationship)).all()
```

### 6. app/services/preference_learning_service.py (Lines 275-299)

**Loop:**
```python
# Line 275
for day in DAY_NAMES:
```

**Query in Loop:**
```python
# Line 299
callouts = callout_patterns["callout_days"].get(day, 0)
```

**Fix:**
```python
# Use eager loading instead:
# Option 1: joinedload (for many-to-one, one-to-one)
# items = db.query(Model).options(joinedload(Model.relationship)).all()

# Option 2: selectinload (for one-to-many, many-to-many)
# items = db.query(Model).options(selectinload(Model.relationship)).all()
```

### 7. app/services/preference_learning_service.py (Lines 309-310)

**Loop:**
```python
# Line 309
for ep in explicit_prefs:
```

**Query in Loop:**
```python
# Line 310
if ep.get("day_of_week") and ep["day_of_week"].lower() == day:
```

**Fix:**
```python
# Use eager loading instead:
# Option 1: joinedload (for many-to-one, one-to-one)
# items = db.query(Model).options(joinedload(Model.relationship)).all()

# Option 2: selectinload (for one-to-many, many-to-many)
# items = db.query(Model).options(selectinload(Model.relationship)).all()
```

### 8. app/services/preference_learning_service.py (Lines 336-341)

**Loop:**
```python
# Line 336
for stype in shift_types:
```

**Query in Loop:**
```python
# Line 341
given = swap_patterns["given_away_types"].get(stype, 0)
```

**Fix:**
```python
# Use eager loading instead:
# Option 1: joinedload (for many-to-one, one-to-one)
# items = db.query(Model).options(joinedload(Model.relationship)).all()

# Option 2: selectinload (for one-to-many, many-to-many)
# items = db.query(Model).options(selectinload(Model.relationship)).all()
```

### 9. app/services/preference_learning_service.py (Lines 336-342)

**Loop:**
```python
# Line 336
for stype in shift_types:
```

**Query in Loop:**
```python
# Line 342
sought = swap_patterns["sought_types"].get(stype, 0)
```

**Fix:**
```python
# Use eager loading instead:
# Option 1: joinedload (for many-to-one, one-to-one)
# items = db.query(Model).options(joinedload(Model.relationship)).all()

# Option 2: selectinload (for one-to-many, many-to-many)
# items = db.query(Model).options(selectinload(Model.relationship)).all()
```

### 10. app/services/preference_learning_service.py (Lines 336-358)

**Loop:**
```python
# Line 336
for stype in shift_types:
```

**Query in Loop:**
```python
# Line 358
callouts = callout_patterns["callout_types"].get(stype, 0)
```

**Fix:**
```python
# Use eager loading instead:
# Option 1: joinedload (for many-to-one, one-to-one)
# items = db.query(Model).options(joinedload(Model.relationship)).all()

# Option 2: selectinload (for one-to-many, many-to-many)
# items = db.query(Model).options(selectinload(Model.relationship)).all()
```

### 11. app/services/preference_learning_service.py (Lines 367-368)

**Loop:**
```python
# Line 367
for ep in explicit_prefs:
```

**Query in Loop:**
```python
# Line 368
if ep.get("shift_type") and ep["shift_type"] == stype:
```

**Fix:**
```python
# Use eager loading instead:
# Option 1: joinedload (for many-to-one, one-to-one)
# items = db.query(Model).options(joinedload(Model.relationship)).all()

# Option 2: selectinload (for one-to-many, many-to-many)
# items = db.query(Model).options(selectinload(Model.relationship)).all()
```

### 12. app/services/overdrive_service.py (Lines 435-436)

**Loop:**
```python
# Line 435
for item in result.get("availability", []):
```

**Query in Loop:**
```python
# Line 436
pid = item.get("id") or item.get("reserveId")
```

**Fix:**
```python
# Use eager loading instead:
# Option 1: joinedload (for many-to-one, one-to-one)
# items = db.query(Model).options(joinedload(Model.relationship)).all()

# Option 2: selectinload (for one-to-many, many-to-many)
# items = db.query(Model).options(selectinload(Model.relationship)).all()
```

### 13. app/services/route_optimization_service.py (Lines 473-474)

**Loop:**
```python
# Line 473
for wp in sorted(waypoints, key=lambda w: w.get("waypoint_index", 0)):
```

**Query in Loop:**
```python
# Line 474
original_idx = wp.get("waypoint_index", 0)
```

**Fix:**
```python
# Use eager loading instead:
# Option 1: joinedload (for many-to-one, one-to-one)
# items = db.query(Model).options(joinedload(Model.relationship)).all()

# Option 2: selectinload (for one-to-many, many-to-many)
# items = db.query(Model).options(selectinload(Model.relationship)).all()
```

### 14. app/services/route_optimization_service.py (Lines 559-560)

**Loop:**
```python
# Line 559
for wp in sorted(waypoints, key=lambda w: w.get("waypoint_index", 0)):
```

**Query in Loop:**
```python
# Line 560
original_idx = wp.get("waypoint_index", 0)
```

**Fix:**
```python
# Use eager loading instead:
# Option 1: joinedload (for many-to-one, one-to-one)
# items = db.query(Model).options(joinedload(Model.relationship)).all()

# Option 2: selectinload (for one-to-many, many-to-many)
# items = db.query(Model).options(selectinload(Model.relationship)).all()
```

### 15. app/services/payout_scheduler_service.py (Lines 52-54)

**Loop:**
```python
# Line 52
for settings in settings_list:
```

**Query in Loop:**
```python
# Line 54
author = await db.get(IndieAuthor, settings.author_id)
```

**Fix:**
```python
# Use eager loading instead:
# Option 1: joinedload (for many-to-one, one-to-one)
# items = db.query(Model).options(joinedload(Model.relationship)).all()

# Option 2: selectinload (for one-to-many, many-to-many)
# items = db.query(Model).options(selectinload(Model.relationship)).all()
```

### 16. app/services/mailchimp_service.py (Lines 281-282)

**Loop:**
```python
# Line 281
for cat in categories:
```

**Query in Loop:**
```python
# Line 282
if cat.get("title") == "Library Interests":
```

**Fix:**
```python
# Use eager loading instead:
# Option 1: joinedload (for many-to-one, one-to-one)
# items = db.query(Model).options(joinedload(Model.relationship)).all()

# Option 2: selectinload (for one-to-many, many-to-many)
# items = db.query(Model).options(selectinload(Model.relationship)).all()
```

### 17. app/services/mailchimp_service.py (Lines 314-327)

**Loop:**
```python
# Line 314
for local_cat in local_categories:
```

**Query in Loop:**
```python
# Line 327
local_cat.mailchimp_interest_id = response.get("id")
```

**Fix:**
```python
# Use eager loading instead:
# Option 1: joinedload (for many-to-one, one-to-one)
# items = db.query(Model).options(joinedload(Model.relationship)).all()

# Option 2: selectinload (for one-to-many, many-to-many)
# items = db.query(Model).options(selectinload(Model.relationship)).all()
```

### 18. app/services/board_pdf.py (Lines 518-520)

**Loop:**
```python
# Line 518
for section in sorted(minutes.sections, key=lambda x: x.get("order", 0)):
```

**Query in Loop:**
```python
# Line 520
elements.append(Paragraph(section.get("title", "Section"), styles["subheading"]))
```

**Fix:**
```python
# Use eager loading instead:
# Option 1: joinedload (for many-to-one, one-to-one)
# items = db.query(Model).options(joinedload(Model.relationship)).all()

# Option 2: selectinload (for one-to-many, many-to-many)
# items = db.query(Model).options(selectinload(Model.relationship)).all()
```

### 19. app/services/board_pdf.py (Lines 518-521)

**Loop:**
```python
# Line 518
for section in sorted(minutes.sections, key=lambda x: x.get("order", 0)):
```

**Query in Loop:**
```python
# Line 521
elements.append(Paragraph(section.get("content", ""), styles["body"]))
```

**Fix:**
```python
# Use eager loading instead:
# Option 1: joinedload (for many-to-one, one-to-one)
# items = db.query(Model).options(joinedload(Model.relationship)).all()

# Option 2: selectinload (for one-to-many, many-to-many)
# items = db.query(Model).options(selectinload(Model.relationship)).all()
```

### 20. app/services/board_pdf.py (Lines 1035-1036)

**Loop:**
```python
# Line 1035
for member in board_members:
```

**Query in Loop:**
```python
# Line 1036
member_text = f"<b>{member.get('name', 'Unknown')}</b>"
```

**Fix:**
```python
# Use eager loading instead:
# Option 1: joinedload (for many-to-one, one-to-one)
# items = db.query(Model).options(joinedload(Model.relationship)).all()

# Option 2: selectinload (for one-to-many, many-to-many)
# items = db.query(Model).options(selectinload(Model.relationship)).all()
```

## 🟡 Medium Severity Patterns

| File | Loop Line | Query Line | Code |
|------|-----------|------------|------|
| series_management_service.py | 387 | 396 | `for work in read_works[:10]:  # Check last 10 read...` |
| series_management_service.py | 647 | 655 | `for completion in completions:` |
| makerspace_service.py | 1754 | 1763 | `for resource in resources:` |
| autocomplete_service.py | 238 | 246 | `for row in gb_result.all():` |
| data_retention_service.py | 110 | 118 | `for user_id in user_ids:` |
| data_retention_service.py | 224 | 234 | `for user in users_to_delete:` |
| data_retention_service.py | 224 | 247 | `for user in users_to_delete:` |
| preference_learning_service.py | 69 | 70 | `for pref_data in merged:` |
| preference_learning_service.py | 69 | 76 | `for pref_data in merged:` |
| payroll_integration_service.py | 67 | 78 | `for shift in shifts:` |
| payroll_integration_service.py | 67 | 83 | `for shift in shifts:` |
| payroll_integration_service.py | 67 | 90 | `for shift in shifts:` |
| payroll_integration_service.py | 67 | 92 | `for shift in shifts:` |
| payroll_integration_service.py | 217 | 220 | `for record in records:` |
| payout_scheduler_service.py | 166 | 200 | `for author_data in eligible_authors:` |
| tech_booking_scheduler.py | 220 | 229 | `for booking in completed_bookings:` |
| streaming_service.py | 1098 | 1100 | `for checkout in checkouts:` |
| streaming_service.py | 1104 | 1106 | `for checkout in checkouts:` |
| streaming_service.py | 1180 | 1182 | `for checkout in checkouts:` |
| streaming_service.py | 1258 | 1269 | `for config in configs:` |
| streaming_service.py | 1280 | 1282 | `for checkout in checkouts:` |
| marc_to_bibframe_service.py | 654 | 657 | `for tag in ["050", "090"]:` |
| marc_to_bibframe_service.py | 654 | 658 | `for tag in ["050", "090"]:` |
| marc_to_bibframe_service.py | 699 | 702 | `for tag in ["800", "810", "830"]:` |
| marc_to_bibframe_service.py | 699 | 703 | `for tag in ["800", "810", "830"]:` |
| callout_coverage_service.py | 205 | 209 | `for profile in profiles:` |
| callout_coverage_service.py | 205 | 215 | `for profile in profiles:` |
| equipment_reports_service.py | 150 | 159 | `for equipment in equipment_list:` |
| daily_alerts_service.py | 308 | 325 | `for category in categories:` |
| daily_alerts_service.py | 308 | 342 | `for category in categories:` |

## Recommendations

### Quick Wins (High Priority)

1. Fix all **208 high severity** N+1 patterns
2. Use SQLAlchemy's `joinedload()` for many-to-one relationships
3. Use `selectinload()` for one-to-many relationships
4. Enable query logging to monitor improvements

### Testing N+1 Fixes

```python
# Add to test to enforce query budgets
from sqlalchemy import event
from sqlalchemy.engine import Engine

query_count = 0

@event.listens_for(Engine, 'before_cursor_execute')
def before_cursor_execute(conn, cursor, statement, params, context, executemany):
    global query_count
    query_count += 1

# In test:
query_count = 0
result = service.get_items_with_relations()
assert query_count <= 3, f'Too many queries: {query_count}'
```
