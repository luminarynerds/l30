# Database Performance Review

## Executive Summary

This review identifies performance issues in the database models (`backend/app/models/*.py`) and API endpoints (`backend/app/api/v1/*.py`). The analysis covers N+1 queries, missing indexes, eager loading usage, and orphaned record potential.

---

## 1. N+1 Query Issues (Critical)

### 1.1 `learning.py` - `list_courses` endpoint (lines 69-87)

**Severity: High**

The endpoint iterates over courses and makes 2 separate database calls per course:

```python
for course in courses:
    mod_result = await db.execute(
        select(func.count(Module.id)).where(Module.course_id == course.id)
    )
    lesson_result = await db.execute(
        select(func.count(Lesson.id)).join(Module).where(Module.course_id == course.id)
    )
```

**Impact:** For 50 courses, this generates 100+ database queries instead of 2-3.

**Recommendation:** Use a single aggregation query with GROUP BY or subqueries to fetch all counts at once.

---

### 1.2 `learning.py` - `list_my_courses` endpoint (lines 243-274)

**Severity: High**

Same N+1 pattern - for each enrollment, runs 2 queries:

```python
for enrollment in enrollments:
    lesson_result = await db.execute(...)  # Count total lessons
    completed_result = await db.execute(...)  # Count completed lessons
```

**Recommendation:** Batch the lesson counts using window functions or a single query with GROUP BY enrollment.

---

### 1.3 `learning_paths.py` - `get_learning_path_detail` endpoint (lines 116-141)

**Severity: High**

Queries Course table individually for each path_course:

```python
for path_course in path.path_courses:
    result = await db.execute(
        select(Course).where(Course.id == path_course.course_id)
    )
```

**Recommendation:** Use `selectinload(PathCourse.course)` when loading the path initially.

---

### 1.4 `learning_paths.py` - `get_my_enrollments` endpoint (lines 192-214)

**Severity: High**

For each enrollment, makes multiple service calls:

```python
for enrollment in enrollments:
    path = await LearningPathService.get_path(db, enrollment.learning_path_id, load_courses=True)
    # ... plus get_next_course call
```

**Recommendation:** Preload paths using `selectinload(PathEnrollment.learning_path)`.

---

## 2. Missing Indexes on Foreign Keys (Critical)

Foreign keys should have indexes for efficient JOIN and WHERE operations. The following FK columns lack explicit indexes:

### 2.1 `learning.py` - Multiple Models

| Model | Column | Line |
|-------|--------|------|
| `Module` | `course_id` | 90-91 |
| `Lesson` | `module_id` | 111-112 |
| `LessonResource` | `lesson_id` | 153-155 |
| `LessonVariant` | `lesson_id` | 172-174 |
| `QuizQuestion` | `lesson_id` | 189-191 |
| `Enrollment` | `user_id`, `course_id` | 207-211 |
| `LessonProgress` | `user_id`, `lesson_id` | 226-231 |
| `UserPreferences` | `user_id` | 246-248 |
| `Certificate` | `user_id`, `course_id` | 278-282 |
| `QuizAttempt` | `user_id`, `lesson_id` | 295-299 |
| `UserSkill` | `skill_id` | 355-356 |
| `RoleRequiredSkill` | `skill_id` | 374-375 |
| `SkillAssessmentQuestion` | `skill_id` | 389-391 |

### 2.2 `gamification.py`

| Model | Column | Line |
|-------|--------|------|
| `UserAchievement` | `achievement_id` | 64-65 |
| `LabCompletion` | `lab_id` | 121-122 |

### 2.3 `learning_path.py`

| Model | Column | Line |
|-------|--------|------|
| `PathCourse` | `learning_path_id`, `course_id` | 71-75 |
| `PathEnrollment` | `user_id`, `learning_path_id` | 102-107 |

### 2.4 `reading.py`

| Model | Column | Line |
|-------|--------|------|
| `ReadingLog` | `reviewed_by_id` | 46 |
| `ReadingProgram` | `created_by_id` | 185 |

### 2.5 `catalog.py`

| Model | Column | Line |
|-------|--------|------|
| `CatalogItem` | `cataloged_by_id` | 84 |

### 2.6 `acquisition.py`

| Model | Column | Line |
|-------|--------|------|
| `SelectionListItem` | `requested_by_id` | 139 |
| `PurchaseOrder` | `approved_by_id`, `created_by_id` | 184, 189 |
| `PurchaseOrderItem` | `catalog_item_id` | 246 |

### 2.7 `community.py`

| Model | Column | Line |
|-------|--------|------|
| `StaffBio` | `user_id` | 41 |
| `ErnieSighting` | `reported_by_id` | 76 |
| `CookieOfTheWeek` | `set_by_id` | 111 |

**Recommendation:** Add `index=True` to all foreign key column definitions:

```python
# Before
course_id = Column(Integer, ForeignKey("courses.id", ondelete="CASCADE"), nullable=False)

# After
course_id = Column(Integer, ForeignKey("courses.id", ondelete="CASCADE"), nullable=False, index=True)
```

---

## 3. Eager Loading Analysis

### 3.1 Good Usage (No Changes Needed)

- `favorites.py:31-36` - Uses `selectinload(Favorite.catalog_item)` correctly
- `learning.py:99-105` - Uses nested `selectinload` for course modules/lessons/variants
- `learning.py:234-238` - Uses `selectinload(Enrollment.course)`
- `favorites.py:150-153` - Uses `selectinload` for reading list items

### 3.2 Missing Eager Loading

| File | Endpoint | Missing Relationship |
|------|----------|---------------------|
| `reading.py:593-610` | `get_pending_logs` | Should load `user` relationship for staff to identify submitters |
| `circulation.py:315-350` | `get_user_checkouts` | Manual join instead of eager load (acceptable but could use relationship) |

---

## 4. Orphaned Record Potential (Medium)

### 4.1 CatalogItem Model

The `CatalogItem` model has **no relationship definitions** with cascade delete configuration. Related records in:
- `favorites` table
- `checkouts` table
- `holds` table
- `list_items` table (from ReadingList)

While some have `ondelete="CASCADE"` on the FK constraint, the model lacks explicit relationship cascade behavior.

**Recommendation:** Add relationships with cascade to `CatalogItem`:

```python
# In CatalogItem model
favorites = relationship("Favorite", cascade="all, delete-orphan")
holds = relationship("Hold", cascade="all, delete-orphan")
```

### 4.2 User Deletion Impact

Several nullable FKs reference `users` without `SET NULL` behavior:
- `ReadingLog.reviewed_by_id`
- `ReadingProgram.created_by_id`
- `CatalogItem.cataloged_by_id`
- `PurchaseOrder.approved_by_id`, `created_by_id`
- `SelectionListItem.requested_by_id`

If a user is deleted, these could become dangling references depending on DB constraint handling.

**Recommendation:** Explicitly set `ondelete="SET NULL"` for nullable audit FKs.

---

## 5. Additional Performance Concerns

### 5.1 `circulation.py` - `get_user_fines` endpoint (lines 392-448)

**Issue:** Multiple sequential queries with potential N+1 in `check_and_create_overdue_fine`:

```python
for checkout in active_checkouts.scalars().all():
    await check_and_create_overdue_fine(checkout, db)
```

**Recommendation:** Batch process overdue checks with a single query.

### 5.2 `reading.py` - `ensure_badges_exist` function (lines 121-130)

**Issue:** Called on every `get_my_stats` and `get_achievements` request, commits even when no badges created.

**Recommendation:** Use application startup or migration for badge seeding instead of runtime checks.

### 5.3 Status Columns Without Indexes

Several status columns used in WHERE clauses lack indexes:
- `ReadingLog.status` - frequently filtered
- `Enrollment.completed_at` - used for filtering completed enrollments
- `Hold.status` - frequently filtered in circulation

---

## 6. Summary of Recommendations

### Priority 1 (Critical - Fix Immediately)
1. Fix N+1 queries in `list_courses`, `list_my_courses`, `get_learning_path_detail`, `get_my_enrollments`
2. Add indexes to all foreign key columns listed in Section 2

### Priority 2 (High - Fix Soon)
3. Add composite indexes for common query patterns:
   - `(user_id, status)` on `checkouts`, `holds`, `reading_logs`
   - `(course_id, status)` on `lesson_progress`
4. Add cascade relationships to `CatalogItem` model

### Priority 3 (Medium - Plan for Next Sprint)
5. Move badge seeding to migrations/startup
6. Add eager loading for `user` relationship in staff review endpoints
7. Review and standardize `ondelete` behavior for nullable audit FKs

---

## Migration Checklist

To implement the index fixes, create a migration with:

```python
# Example migration
def upgrade():
    op.create_index('ix_modules_course_id', 'modules', ['course_id'])
    op.create_index('ix_lessons_module_id', 'lessons', ['module_id'])
    op.create_index('ix_enrollments_user_id', 'enrollments', ['user_id'])
    op.create_index('ix_enrollments_course_id', 'enrollments', ['course_id'])
    # ... continue for all missing indexes
```

---

*Review completed: 2026-01-26*
