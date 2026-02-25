# Semantic Dead Code Audit

**Date:** 2026-02-25
**Scope:** Full-stack analysis of code that executes but produces no observable effect
**Method:** Intent-aware static analysis across backend (Python/FastAPI) and frontend (React/TypeScript)

---

## Executive Summary

This audit goes beyond syntactic dead code (unused imports, unreachable branches) to identify **semantic dead code** -- code that runs, consumes resources, but produces no meaningful outcome. Findings are categorized by severity:

| Category | Findings | Severity |
|----------|----------|----------|
| 1. Unused return values | 80+ call sites | Medium |
| 2. No-effect branches | 20+ branches | Low-Medium |
| 3. Unconsumed API endpoints | ~2,000 endpoints | Informational |
| 4. Write-only database columns | 12 columns | Medium |
| 5. No-op event handlers | 12 handlers | High |
| 6. Duplicate validation | 25+ constraints | Low |
| 7. Catch-and-rethrow errors | 1,029 instances | Medium |
| 8. Dead state updates | 3 patterns | Medium |
| 9. Overwritten computed values | 3 patterns | Low-Medium |

---

## 1. Functions Called but Return Values Never Used

### 1.1 Backend: `_collect_missing_ids()` return value discarded

**File:** `backend/app/services/bulk_operations_service.py:83,197`

```python
# Line 42-51: function returns list[int]
def _collect_missing_ids(requested_ids, processed_ids, failed_ids) -> list[int]:
    for patron_id in requested_ids:
        if patron_id not in processed_ids and patron_id not in failed_ids:
            failed_ids.append(patron_id)
    return failed_ids  # <-- returned but never captured

# Line 83: call site discards return
_collect_missing_ids(patron_ids, processed_ids, failed_ids)
```

The function mutates `failed_ids` in-place AND returns it. Callers rely on the mutation but discard the return value, making the `return` statement semantically dead.

### 1.2 Backend: Legal service increment functions -- return values discarded (15+ sites)

**Files:** `backend/app/api/v1/legal/forms.py:132,155`, `legal/guides.py:138,160,209`, `legal/collections.py:203,224`

```python
# These all return the updated view/download count, but no caller captures it:
await legal_service.increment_form_views(db, form_id)
await legal_service.increment_form_downloads(db, form_id)
await legal_service.increment_topic_views(db, topic_id)
await legal_service.increment_collection_views(db, collection_id)
await legal_service.record_guide_helpful(db, guide_id, was_helpful)
```

Each function computes and returns the new count. The computation is wasted since callers use these as fire-and-forget side-effect calls.

### 1.3 Frontend: API mutation responses discarded (30+ sites)

**Files:** Multiple admin pages

| File | Line | Call | Discarded Value |
|------|------|------|-----------------|
| `pages/AdminAISettingsPage.tsx` | 89 | `await api.put(...)` | Updated config |
| `pages/AdminCourseFormPage.tsx` | 156,159 | `await api.put/post(...)` | Created/updated course |
| `pages/AdminLessonEditorPage.tsx` | 256,264,269 | `await api.put/post(...)` | Lesson/question data |
| `pages/StrategicAdminPage.tsx` | 287,295,305,308,316,320,328 | `await api.put/post(...)` | Plan/goal/milestone |
| `pages/board/BoardReportSchedulesPage.tsx` | 245,248 | `await api.put/post(...)` | Schedule data |
| `pages/board/BoardReportTemplatesPage.tsx` | 178,181 | `await api.put/post(...)` | Template data |
| `pages/board/MeetingDetailPage.tsx` | 287 | `await api.get("/api/v1/auth/me")` | User data |
| `pages/CourseDetailPage.tsx` | 98 | `await api.post(.../enroll)` | Enrollment result |
| `pages/LearningPathDetailPage.tsx` | 87 | `await api.post(.../enroll)` | Enrollment result |

The server computes and serializes full response objects. The frontend awaits them (for error handling) but discards the data. The serialization work on the server side is wasted.

---

## 2. Branches That Execute with No Observable Effect

### 2.1 `except ... pass` -- silent failure branches (20+ sites)

These branches catch exceptions, log a warning, then execute `pass`. The `pass` is redundant and the branch's only effect is a log line. Whether this is "dead" depends on whether anyone monitors those logs -- but the branches change no state, return no error, and the caller has no idea the operation failed.

**High-severity examples (silent failures that affect correctness):**

| File | Line | What Silently Fails |
|------|------|---------------------|
| `api/v1/privacy.py` | 470-471 | Parental consent email -- parent never notified |
| `api/v1/indie/review.py` | 398-400 | Staff review flag after AI error -- content not flagged |
| `api/v1/staff_fines.py` | 90-92 | Payment metrics emission -- financial metrics lost |

**Low-severity examples (degraded but functional):**

| File | Line | What Silently Fails |
|------|------|---------------------|
| `api/v1/board/meetings.py` | 119-121, 130-132 | Date filter parsing -- invalid filter silently ignored |
| `api/v1/cipa_compliance.py` | 430-432 | Bypass status filter -- invalid filter ignored |
| `api/v1/semantic_search.py` | (embedding count) | Embedding count query -- status report incomplete |
| `clients/hoopla_client.py` | (date parsing) | Hoopla date parsing -- metadata incomplete |
| `clients/kanopy_client.py` | (multiple) | Kanopy date/year parsing -- metadata incomplete |
| `core/cache.py` | (metrics + lock) | Cache metrics and Redis lock release |
| `core/query_analyzer.py` | (rollback) | Rollback after failed query plan |

### 2.2 Redundant conditional overwrite

**File:** `backend/app/api/v1/ai_settings.py:205-209`

```python
model = request.model
if not model and brief_config and brief_config.config_value:
    model = brief_config.config_value.get("model", "llama3.2:3b")
if not model:
    model = "llama3.2:3b"
```

The third condition (`if not model`) makes the second condition's default value (`"llama3.2:3b"`) dead code within the `.get()` call. The `.get()` default can never take effect because the third condition catches the same case.

---

## 3. API Endpoints Returning Data No Frontend Consumes

Of ~2,139 backend API endpoints, approximately 2,048 (95.7%) have no corresponding frontend API call. While many are intentionally backend-only (admin, system, integration endpoints), several represent entire feature modules that are wired but have no consumer:

### 3.1 Entire modules with zero frontend consumption

| Backend File | Endpoint Count | Purpose |
|-------------|---------------|---------|
| `api/v1/cannabis_strains.py` | 77 | Cannabis education platform |
| `api/v1/immigrant_services.py` | 47 | Immigrant services resources |
| `api/v1/storytime.py` | 46 | Storytime program management |
| `api/v1/genealogy.py` | ~30 | Genealogy research tools |

### 3.2 Routers registered but modules not mounted

**File:** `backend/app/api/v1/registry.py`

- `computers.py` -- disabled due to SQLAlchemy table conflict (per comment at line ~508)
- `consortiums.py` -- not registered in the router registry
- `book_drop.py` -- not registered in the router registry

These modules define endpoints, import models, and register routers, but the routers are never included in the application. All code in these files is entirely dead.

---

## 4. Database Columns Written but Never Read

### 4.1 User model -- onboarding columns never accessed

**File:** `backend/app/models/user.py`

| Column | Line | Type | Written | Read | Status |
|--------|------|------|---------|------|--------|
| `getting_started_progress` | 200 | Text | Never | Never | Fully dead |
| `onboarding_version` | 195 | String(20) | Default `'1.0'` only | Never | Fully dead |
| `show_tooltips` | 197 | Boolean | Default `True` only | Never | Fully dead |
| `show_feature_highlights` | 198 | Boolean | Default `True` only | Never | Fully dead |

These four columns exist only in the model definition. No schema exposes them. No API reads them. No query filters on them. They occupy space in every row of the `users` table for no purpose.

### 4.2 User model -- address tracking columns: written, never read

| Column | Line | Written In | Read In |
|--------|------|-----------|---------|
| `address_returned_mail_count` | 136 | `print_notice_service.py:787`, `print_notices.py:181` | No schema, no API |
| `address_last_returned_at` | 137 | `print_notice_service.py:788`, `print_notices.py:182` | No schema, no API |

These are actively incremented/set when returned mail is detected, but the values are never surfaced anywhere -- not in staff views, not in patron profiles, not in reports.

### 4.3 Notification failure model -- unused JSON column

**File:** `backend/app/models/notification_failure.py:70`

| Column | Type | Written | Read |
|--------|------|---------|------|
| `send_params` | JSON | Never | Never |

Declared with comment "Non-sensitive params for retry" but never populated or consumed.

### 4.4 Job execution model -- unused instance tracking

**File:** `backend/app/models/job_failure.py:162`

| Column | Type | Written | Read |
|--------|------|---------|------|
| `instance_id` | String(100) | Never | Never |

Declared with comment "Instance tracking (for horizontal scaling)" but never implemented.

---

## 5. Event Handlers That Fire but Do Nothing Meaningful

### 5.1 Domain event wiring: 10 log-only stub handlers

**File:** `backend/app/domain/event_wiring.py:117-204`

All 10 cross-context domain event handlers are registered on the message bus but contain only a `logger.info()` call and a comment like `# In production: inject FinanceDomainService and call assess_overdue_fine()`.

| Handler | Line | Event | Missing Effect |
|---------|------|-------|----------------|
| `_handle_overdue_for_finance` | 117 | `LoanBecameOverdue` | No fine assessed |
| `_handle_lost_for_finance` | 126 | `LoanMarkedLost` | No replacement charge |
| `_handle_damaged_for_finance` | 135 | `LoanMarkedDamaged` | No damage charge |
| `_handle_return_for_finance` | 143 | `ItemReturned` | No fine finalization |
| `_handle_checkout_for_catalog` | 152 | `ItemCheckedOut` | Copy status not updated |
| `_handle_return_for_catalog` | 161 | `ItemReturned` | Copy availability not restored |
| `_handle_hold_expired_for_catalog` | 170 | `HoldExpired` | Item not released from hold |
| `_handle_account_blocked` | 179 | `PatronAccountBlocked` | Checkout eligibility not updated |
| `_handle_account_unblocked` | 188 | `PatronAccountUnblocked` | Privileges not restored |
| `_handle_ebook_published_for_catalog` | 197 | `EbookPublished` | No catalog record created |

**Impact:** These represent critical library business logic (fine assessment, copy availability, patron blocking) that is architecturally wired but not implemented. Events fire, handlers execute, logs are written, but no business state changes.

### 5.2 SQLAlchemy connection pool listeners: empty handlers

**File:** `backend/app/core/query_profiler.py:126-132`

```python
def _on_checkout(self, dbapi_conn, connection_record, connection_proxy):
    """Handle connection checkout from pool."""
    pass  # Could add connection-level timing here

def _on_checkin(self, dbapi_conn, connection_record):
    """Handle connection return to pool."""
    pass
```

Registered at lines 59-60 via `event.listen(Pool, "checkout/checkin", ...)` but both handlers are empty `pass` statements.

---

## 6. Validation Duplicating Database Constraints

### 6.1 Unique constraint duplication -- manual pre-check queries

The application manually queries for existing records before INSERT, duplicating the database's UNIQUE constraint. This creates TOCTOU race conditions and wastes a query.

| Model Column | DB Constraint | Duplicate Check Location |
|-------------|--------------|--------------------------|
| `AITool.tool_id` | `unique=True` (models/ai_tools.py:25) | `api/v1/ai_tools.py:367-373` |
| `Fund.code` | `unique=True` (models/acquisition.py:56) | `api/v1/acquisition/main.py:106-107` |
| `BoardResolution.resolution_number` | `unique=True` (models/board/motion.py) | `api/v1/board/motions.py` |
| `ComicSeries.title` | Implicit uniqueness | `api/v1/comic_cataloging.py` |

### 6.2 Range constraint duplication -- Pydantic mirrors CHECK constraints

| Model CHECK Constraint | Pydantic Duplicate |
|-----------------------|-------------------|
| `check_review_rating_range: rating >= 1 AND rating <= 5` (cannabis_strain.py) | `Field(..., ge=1, le=5)` (schemas/cannabis_strain.py) |
| `check_intensity_range: intensity_rating >= 1 AND intensity_rating <= 10` | `Field(None, ge=1, le=10)` |
| `check_journal_rating_range: personal_rating >= 1 AND personal_rating <= 5` | `Field(None, ge=1, le=5)` |
| `check_percentage_valid: percentage >= 0 AND percentage <= 100` | `Field(None, ge=0, le=100)` |

### 6.3 String length duplication -- Pydantic `max_length` mirrors `String(N)`

**File:** `backend/app/schemas/acquisition.py:58-59` vs `backend/app/models/acquisition.py:56-57`

```python
# Model: Column(String(50), ...) and Column(String(255), ...)
# Schema: Field(..., max_length=50) and Field(..., max_length=255)
```

15+ fields in acquisition schemas alone duplicate their model's column size constraints.

### 6.4 Foreign key existence checks duplicating FK constraints

**File:** `backend/app/api/v1/circulation.py:139-151`

```python
async def validate_pickup_location(db, pickup_location_id):
    if pickup_location_id is None:
        return
    branch_result = await db.execute(select(Branch.id).where(Branch.id == pickup_location_id))
    if branch_result.scalar_one_or_none() is None:
        raise HTTPException(400, detail=f"Invalid pickup_location_id: {pickup_location_id}")
```

The `ForeignKey("branches.id")` constraint on the column already enforces referential integrity. The manual query is a redundant round-trip.

---

## 7. Error Handling That Catches Then Re-Throws Unchanged

### 7.1 Backend: `raise e` loses traceback (7 instances)

**File:** `backend/app/services/edi/edi_transport.py`

Lines 153, 200, 297, 448, 578, 712, 823 all follow this pattern:

```python
except Exception as e:
    if transport:
        transport.close()
    latency_ms = (time.time() - start_time) * 1000
    raise e  # <-- loses original traceback; should be bare `raise`
```

Using `raise e` instead of `raise` resets the traceback to this line. The cleanup (closing transport) could be handled with `try/finally`, eliminating the catch-rethrow entirely.

### 7.2 Frontend: 1,022 instances of `throw error` in catch blocks (72 API files)

**Pattern across all files in `frontend/src/api/`:**

```typescript
catch (error: unknown) {
    if (isApiError(error)) {
        throw new Error(error.detail || 'Failed to do X')
    }
    throw error  // <-- re-throws non-API errors unchanged
}
```

Every API function in the frontend wraps calls in try/catch. API errors get useful messages. Non-API errors pass through unchanged. The catch block adds no value for the `throw error` path -- the same error would propagate naturally without the try/catch.

**Representative files (each with 5-20+ instances):**
- `api/analytics-api.ts` (20 instances)
- `api/streaming-api.ts` (22 instances)
- `api/marketing-api.ts` (21 instances)
- `api/public-records-api.ts` (21 instances)
- `api/training-api.ts` (20 instances)

The try/catch is only useful for the `isApiError` branch. A middleware/interceptor at the API client level could handle this once instead of 1,022 times.

---

## 8. State Updates That Trigger No Re-Renders

### 8.1 `buttonPosition` state never changes

**File:** `frontend/src/contexts/PanicAlertContext.tsx:65`

```typescript
const [buttonPosition] = useState<'corner' | 'hidden'>('corner')
```

No setter is destructured. The state is constant `'corner'` forever. It's included in the context value at line 208, but since it never changes, it's equivalent to a constant. Using `useState` for a value that never changes is semantically dead state management.

### 8.2 Optimistic update overwritten before render

**File:** `frontend/src/contexts/PreferencesContext.tsx:162-179`

```typescript
const newPrefs = { ...preferences, ...updates };
setPreferences(newPrefs);           // Line 168: optimistic update

if (isAuthenticated) {
    const data = await api.put('/api/v1/learning/preferences', updates);
    setPreferences(data);           // Line 173: overwrites optimistic value
}
```

When authenticated, `setPreferences(newPrefs)` at line 168 is immediately overwritten by `setPreferences(data)` at line 173 before React can batch and render. The optimistic update never becomes visible to the user.

### 8.3 HeaderSearch state cleared without intermediate render

**File:** `frontend/src/components/HeaderSearch.tsx:310-313`

```typescript
setQuery('')
setCatalogSuggestions([])
setCatalogFacetFilter(null)
setIsExpanded(false)
```

Four state setters called in sequence within `handleSubmit`. React batches these, so the clearing is simultaneous. The computed suggestions and filter values are discarded without ever being rendered in their cleared state.

---

## 9. Computed Values Overwritten Before Use

### 9.1 `batch_checkin_service` -- redundant successful_count pattern

**File:** `backend/app/services/batch_checkin_service.py:111-124`

```python
if checkin_result.status == CheckInResultStatus.SUCCESS:
    result.successful_count += 1
elif checkin_result.status == CheckInResultStatus.HOLD_TRAPPED:
    result.successful_count += 1    # same increment in different branch
    result.holds_trapped += 1
elif checkin_result.status == CheckInResultStatus.TRANSIT_REQUIRED:
    result.successful_count += 1    # same increment in different branch
    result.transits_created += 1
```

The `successful_count += 1` is duplicated across all three mutually exclusive branches. This should be unconditional before the `if` chain, with only the branch-specific counters inside.

### 9.2 Analytics trend computation

**File:** `backend/app/services/analytics_service.py:103-109`

```python
latest_earnings = sorted_months[-1][1]["earnings"]
previous_earnings = sorted_months[-2][1]["earnings"]
monthly_change = latest_earnings - previous_earnings  # computed

projections = []
for month_offset in range(1, months_ahead + 1):
    projected = latest_earnings + (monthly_change * month_offset)
```

While guarded by an early return at line 97 (`if len(sorted_months) < 2`), the computation of `monthly_change` and the projection loop always execute together. If `months_ahead` is 0, the entire computation including `monthly_change` is dead.

---

## Recommendations

### Immediate (High Impact)

1. **Implement domain event handlers** (`event_wiring.py`) -- these represent core library business logic (fines, copy tracking, patron blocking) that is architecturally wired but not functional.

2. **Replace `raise e` with `raise`** in `edi_transport.py` -- 7 sites losing tracebacks in production error handling.

3. **Remove unused User model columns** -- `getting_started_progress`, `onboarding_version`, `show_tooltips`, `show_feature_highlights` are fully dead. Create a migration to drop them.

### Medium Priority

4. **Add silent-failure alerting** for `privacy.py:470` (consent email failure) and `indie/review.py:398` (review flag failure) -- these silently drop important operations.

5. **Centralize API error handling** in frontend -- replace 1,022 try/catch blocks with an API client interceptor.

6. **Remove write-only columns** -- `address_returned_mail_count` and `address_last_returned_at` are written but never surfaced. Either add them to a staff view or stop writing them.

### Low Priority

7. **Clean up duplicate validation** -- let database constraints be the source of truth for uniqueness/range/FK checks. Handle `IntegrityError` instead of pre-querying.

8. **Remove empty pool event listeners** in `query_profiler.py`.

9. **Audit unmounted routers** -- `computers.py`, `consortiums.py`, `book_drop.py` are dead modules.
