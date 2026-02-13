# Code Duplication Review Report

**Project:** LSC Library System
**Date:** 2026-02-07
**Scope:** Full-stack review (backend services, API routes, models/schemas, frontend pages, components, hooks, utils, cross-cutting concerns)

---

## Executive Summary

This report identifies **30 distinct duplication patterns** across the LSC codebase, affecting **500+ files** with an estimated **10,000+ lines of redundant code**. The most critical findings include:

- **529 copy-pasted fetch-or-404 blocks** across 71 API route files
- **608 identical primary key definitions** across 125 model files
- **527 timestamp column definitions** using 2 incompatible patterns
- **Frontend-backend validation drift** causing actual bugs (author max length: 200 vs 255)

The findings are organized by codebase area, ranked by severity within each section.

---

## Table of Contents

1. [Backend Services](#1-backend-services)
2. [Backend API Routes](#2-backend-api-routes)
3. [Backend Models & Schemas](#3-backend-models--schemas)
4. [Frontend Pages](#4-frontend-pages)
5. [Frontend Components, Hooks & Services](#5-frontend-components-hooks--services)
6. [Cross-Cutting & Frontend-Backend Duplication](#6-cross-cutting--frontend-backend-duplication)
7. [Prioritized Recommendations](#7-prioritized-recommendations)

---

## 1. Backend Services

**Directory:** `backend/app/services/` (187 files)

### 1.1 `utc_now()` Helper Copy-Pasted 13 Times

The identical 2-line function is duplicated in 13 separate service files despite already existing in `core/circulation_config.py`:

```python
def utc_now() -> datetime:
    """Get current UTC time as timezone-aware datetime."""
    return datetime.now(timezone.utc)
```

**Files affected:**
| File | Line |
|------|------|
| `checkout_service.py` | 34 |
| `hold_service.py` | 20 |
| `fine_service.py` | 43 |
| `fine_policy_service.py` | 40 |
| `suspension_service.py` | 38 |
| `unified_circulation_service.py` | 47 |
| `equipment_service.py` | 40 |
| `equipment_reports_service.py` | 29 |
| `book_club_service.py` | 35 |
| `book_drop_service.py` | 43 |
| `overdrive_sync_service.py` | 35 |
| `rfid_simulator.py` | 35 |
| `rfid_service.py` | 47 |

The `ensure_utc()` helper is also duplicated between `fine_service.py:48` and `fine_policy_service.py:45`.

**Fix:** All services should import from a single canonical location (e.g., `core.datetime_utils`).

---

### 1.2 `ReversalResult` Class Duplicated 4 Times

Four structurally identical "result" classes with the same fields (`success`, `message`, `audit_log_id`, `reverted_changes`, `warnings`) and the same `to_dict()` method:

| File | Class Name | Lines |
|------|-----------|-------|
| `circulation_reversal_service.py` | `CirculationReversalResult` | 39-63 |
| `fine_reversal_service.py` | `FineReversalResult` | 30-54 |
| `enhanced_reversal_service.py` | `ReversalResult` | 34-58 |
| `audit_reversal_service.py` | `ReversalResult` | 75-99 |

**Est. redundant lines:** ~120

**Fix:** Extract a single `ReversalResult` class into `core/result_types.py`.

---

### 1.3 Hold Queue Advancement Logic Duplicated 4+ Times

The "expire hold -> reposition remaining holds -> promote next pending hold -> update item status" logic exists as near-identical code blocks in:

- `hold_service.py:104-132` (`check_and_expire_hold`)
- `hold_service.py:185-229` (`process_expired_holds`)
- `circulation_service.py:226-271` (`process_expired_holds` -- near-copy)
- `circulation_service.py:304-331` (`check_and_expire_hold` -- near-copy)

The `remaining_hold.position -= 1` loop appears in 4 locations. `next_hold.status = HoldStatus.ready` appears in 14 locations across the services directory.

**Est. redundant lines:** ~200

**Fix:** Consolidate into a single function in `hold_service.py`; have `circulation_service.py` delegate to it.

---

### 1.4 `check_and_create_overdue_fine` Fully Duplicated

Two complete, parallel implementations of the overdue fine checking logic (~120 lines each):

- **Standalone function:** `fine_service.py:55-185`
- **Class method:** `circulation_service.py:73-190`

Both compute overdue days identically, handle reading minutes identically, check fine-exempt status identically, and create/update fines identically. The only differences are cosmetic (`self.db` vs `db` parameter) and the standalone version has a `FINE_FREE_MODE` guard.

**Est. redundant lines:** ~120

**Fix:** Remove the `CirculationService` method; have all callers use the standalone function from `fine_service.py`.

---

### 1.5 Reversal Operation Boilerplate (Lock, Validate, Mutate, Audit)

Every reversal function across 3 files follows the exact same 6-step pattern:
1. `SELECT ... WITH FOR UPDATE` to lock entity
2. Return failure `Result` if not found
3. Validate entity state; return failure if invalid
4. Store old state for audit trail
5. Mutate the entity
6. Create `AuditLog`, `db.add()`, `await db.flush()`

At least **7 functions** (`undo_checkout`, `reverse_return`, `revert_item_status_change`, `undo_fine_waiver`, `reverse_fine_payment`, `undo_hold_placement`, `undo_renewal`) across `circulation_reversal_service.py`, `fine_reversal_service.py`, and `enhanced_reversal_service.py` follow this boilerplate.

**Est. redundant lines:** ~350

**Fix:** Create a generic `audited_reversal()` helper that handles lock/fetch, not-found check, audit log creation, and flushing. Each reversal provides only its validation and mutation callbacks.

---

## 2. Backend API Routes

**Directory:** `backend/app/api/v1/` (178 route files)

### 2.1 Fetch-or-404 Guard Pattern -- 529 Occurrences

The most pervasive duplication in the entire codebase:

```python
result = await db.execute(select(SomeModel).where(SomeModel.id == some_id))
item = result.scalar_one_or_none()
if not item:
    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail="<Resource> not found"
    )
```

**529 occurrences across 71 files.** Worst offenders:
- `school_reading_partnerships.py`: 28 occurrences
- `strategic.py`: 27 occurrences
- `makerspace.py`: 22 occurrences
- `cannabis_strains.py`: 22 occurrences
- `learning.py`: 19 occurrences

**Est. redundant lines:** ~2,600

**Fix:** Create a generic `get_or_404(db, Model, id, detail="...")` helper function.

---

### 2.2 `require_staff` / `require_admin` Redefined in 40+ Files

Despite a canonical implementation in `dependencies.py` (lines 63, 85), at least **40 route files** define their own local version:

```python
def require_staff(user: User) -> User:
    if user.role not in [UserRole.STAFF, UserRole.ADMIN]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Staff or admin role required")
    return user
```

Found in: `events.py:36`, `announcements.py:80`, `catalog.py:44`, `rfid.py:50`, `edi.py:75`, `strategic.py:354`, `inventory.py:106`, `releases.py:52`, `publishers.py:53`, `community.py:133`, `reading_programs.py:42`, `knowledge_base.py:98`, and 28+ more.

Some are `async def`, some are plain `def`; some check for `SUPER_ADMIN` too. 83 inline role checks across 32 files.

**Est. redundant lines:** ~320

**Fix:** All files should import from the existing `dependencies.py`.

---

### 2.3 Pagination Boilerplate in 53+ Files

The identical pagination parameter set is copy-pasted in nearly every list endpoint:

```python
page: int = Query(1, ge=1),
per_page: int = Query(20, ge=1, le=100),
```

Plus `offset = (page - 1) * per_page` (69 occurrences across 38 files) and `total_pages` calculation. Some files use `limit`/`offset` instead, creating inconsistent APIs.

**Est. redundant lines:** ~600

**Fix:** Create a `PaginationParams` dependency class injected via `Depends()`.

---

### 2.4 Response Object Construction in `equipment.py`

In a single file, `EquipmentCheckoutResponse` is constructed identically **6 times** (25+ lines each at lines 279, 329, 379, 425, 473, 531). `MaintenanceResponse` is constructed **4 times**, `AlertResponse` **5 times**, and `ReservationResponse` **4 times**.

**Est. redundant lines:** ~400

**Fix:** Create helper functions like `_build_checkout_response(checkout, equipment)`.

---

### 2.5 Waitlist Promotion Logic Duplicated in `events.py`

`cancel_registration` (line 545) and `staff_cancel_registration` (line 607) contain nearly identical 50-line blocks for cancellation + waitlist promotion.

**Est. redundant lines:** ~40

**Fix:** Extract a shared `_promote_from_waitlist(db, event_id)` service function.

---

## 3. Backend Models & Schemas

**Directories:** `backend/app/models/` (125 files, 608 classes), `backend/app/schemas/` (70+ files, 416+ classes)

### 3.1 Timestamp Columns -- 2 Incompatible Patterns (BUG)

**Pattern A** -- `server_default=func.now()` (295 occurrences, 78 files):
```python
created_at = Column(DateTime(timezone=True), server_default=func.now())
updated_at = Column(DateTime(timezone=True), onupdate=func.now())
```

**Pattern B** -- `default=datetime.utcnow` (52+ occurrences, 10 files):
```python
created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
```

Pattern B is **buggy**: uses deprecated `datetime.utcnow` (Python 3.12+), lacks `timezone=True`, and uses Python-side defaults (timestamps not set for direct SQL inserts).

**Files using Pattern B:** `pto.py`, `focus_time.py`, `streaming.py`, `gutenberg.py`, `system_status.py`, `task_batching.py`, `end_of_shift.py`, `joy_capture.py`, `patron_boundaries.py`, `perfectionism_antidotes.py`

**Fix:** Create a `TimestampMixin` using Pattern A; migrate Pattern B files.

---

### 3.2 95+ Paginated List Response Schemas (Ignoring Existing Generic)

At least **95 separate `*ListResponse` classes** manually repeat the same 3-4 field structure, using **3 incompatible conventions**:

- **Convention A:** `items` / `total` / `page` / `per_page`
- **Convention B:** `partners` / `total` / `limit` / `offset`
- **Convention C:** Custom keys like `fines` / `total_count`

Meanwhile, `schemas/common.py` already defines a generic `PaginatedResponse[T]` (lines 76-117) that **none of these 95+ classes use**.

**Fix:** Adopt the existing `PaginatedResponse[T]` from `schemas/common.py`.

---

### 3.3 Primary Key Definition -- 608 Identical Lines

Every model class starts with:
```python
id = Column(Integer, primary_key=True, index=True)
```

This exact line appears **608 times** across 125 files.

**Fix:** Include in a `BaseModel` abstract class.

---

### 3.4 `created_by_id` Audit Field Pattern -- 72 Occurrences

The same block appears 72 times across 45 model files:
```python
created_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"))
created_by = relationship("User", foreign_keys=[created_by_id])
```

**Fix:** Create an `AuditMixin` with `@declared_attr`.

---

### 3.5 Schema `Config: from_attributes = True` -- 416 Occurrences

The `class Config: from_attributes = True` block with `created_at: datetime` / `updated_at: Optional[datetime]` pair appears 416 times across 54 schema files.

**Fix:** Create a `BaseResponseModel` base class.

---

## 4. Frontend Pages

**Directory:** `frontend/src/pages/` (88 files)

### 4.1 Auth Guard Pattern -- 42+ Files

Nearly every Staff/Admin page independently reimplements the same 3-part authentication guard:

**(a) useEffect redirect** (42 files):
```typescript
useEffect(() => {
    if (!authLoading && (!isAuthenticated || (user && user.role === "PATRON"))) {
      toast.error("Staff access required")
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate])
```

**(b) Loading spinner** (53 files -- identical JSX):
```tsx
if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" />
      </div>
    )
  }
```

**(c) Empty-render guard** (30+ files):
```tsx
if (!isAuthenticated || !user || user.role === "PATRON") return <></>
```

**Est. redundant lines:** ~500

**Fix:** Extract a `<RequireRole roles={[...]}>{children}</RequireRole>` wrapper component or `useRequireAuth(allowedRoles)` hook.

---

### 4.2 `getStatusColor()` Reimplemented 30+ Times

A status-to-CSS-class mapping function is defined locally in 30+ page components. Worse, some implementations are **inconsistent** -- e.g., `StaffHomeboundPage.tsx:278` includes dark mode classes while `HomeboundManagementPage.tsx:264` (same domain) does not.

**Est. redundant lines:** ~400

**Fix:** Extract a shared `getStatusColorClasses(status)` utility or `<StatusBadge>` component.

---

### 4.3 `formatDate()` Reimplemented 33 Times

```typescript
const formatDate = (d: string) =>
    new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
```

Defined locally in 33 separate page components with minor variations.

**Est. redundant lines:** ~150

**Fix:** Extract shared `formatDate()` and `formatDateTime()` utilities into `utils/date.ts`.

---

### 4.4 Modal Overlay Wrapper -- 110+ Copy-Paste Instances

The same modal backdrop/container JSX is copy-pasted 110+ times across 50+ files. Worst offenders: `StaffLostDamagedPage.tsx` (7 modals), `StaffPatronsPage.tsx` (6 modals).

**Est. redundant lines:** ~700

**Fix:** Extract a `<Modal isOpen onClose title size>` component.

---

### 4.5 Staff Page Layout Shell -- 53 Files

Every staff/admin page uses the same outermost layout (sidebar + header with icon/title/subtitle + section). Repeated identically in 53 pages.

**Est. redundant lines:** ~500

**Fix:** Extract a `<StaffPageLayout activeTab title subtitle icon onRefresh>` wrapper.

---

## 5. Frontend Components, Hooks & Services

### 5.1 Three Duplicate Auto-Save Hooks

| File | Lines | Purpose |
|------|-------|---------|
| `hooks/useAutoSave.ts` | 549 | Indie book drafts |
| `hooks/useAutoSave.tsx` | 123 | Generic auto-save |
| `hooks/usePatronAutoSave.ts` | 333 | Patron edit form |

All three implement the same core concept (debounced auto-save to localStorage) with:
- Identical `isStorageAvailable()` helper (copy-pasted verbatim)
- Identical `AutoSaveStatus` type definition
- Same `getStorageKey`, `loadDraft`, `saveDraft`, `removeDraft` helper structure
- Same debounce + periodic save logic with identical ref setup

**Est. redundant lines:** ~400

**Fix:** Create a single generic `useLocalStorageAutoSave<T>` hook.

---

### 5.2 Three Duplicate Confirmation Dialogs + Hooks

**Hooks:** `useConfirmedAction.tsx`, `useDestructiveAction.tsx`, `useUndoableAction.tsx` -- overlapping `executeUndo` callbacks (nearly identical), duplicate `handleConfirm`/`handleCancel` patterns.

**Dialogs:** `ConfirmDialog.tsx`, `UndoConfirmationDialog.tsx`, plus `ConfirmationDialog` embedded inside the hook file -- all implementing the same modal overlay + icon + title + message + buttons.

**Est. redundant lines:** ~500

**Fix:** Consolidate into a single `useConfirmableAction` hook and one `<ConfirmDialog>` component.

---

### 5.3 Five Identical Undo Mutations in `useUndoManager.ts`

Lines 61-152 contain 5 structurally identical `useMutation` calls, differing only in the URL path segment:

```typescript
const undoCheckout = useMutation(async (id: number) => {
    const response = await fetch(`/api/v1/undo/checkout/${id}`, { method: 'POST' });
    if (!response.ok) { throw new Error(await response.text()); }
    return response.json() as Promise<UndoResult>;
});
// Repeated for: undoReturn, undoHold, undoRenewal, undoFinePayment
```

**Fix:** Create a `createUndoMutation(type: string)` factory function.

---

### 5.4 Four Modal Forms with Copy-Pasted Boilerplate

`AddRoleModal.tsx`, `EditRoleModal.tsx`, `AddUserModal.tsx`, `EditUserModal.tsx` all duplicate identical `handleChange`, `handleSubmit` try/catch/finally, and CSS class strings.

**Est. redundant lines:** ~350

**Fix:** Extract shared form handling into a `useFormModal` hook or base component.

---

### 5.5 Two Duplicate Keyboard Shortcut Hooks

`useKeyboardShortcuts.ts` (55 lines) and `usePatronKeyboardShortcuts.ts` (286 lines) both implement keydown listener registration with cleanup. The patron hook could compose the generic one.

**Est. redundant lines:** ~200

**Fix:** Have `usePatronKeyboardShortcuts` use `useKeyboardShortcuts` internally.

---

## 6. Cross-Cutting & Frontend-Backend Duplication

### 6.1 Pagination Logic -- Different Defaults (BUG)

**Files:** `backend/app/utils/pagination_utils.py` vs `backend/app/core/response_utils.py`

Both define `validate_pagination_params()` and offset calculation with identical logic but **different `max_per_page` defaults**: 100 vs 500.

**Fix:** Consolidate into a single module with one default.

---

### 6.2 Input Validation Lengths -- Values Diverged (BUG)

**Files:** `backend/app/core/input_validation.py` vs `frontend/src/utils/inputLimits.ts`

| Field | Backend | Frontend | Status |
|-------|---------|----------|--------|
| `author` | 200 | 255 | **MISMATCH** |
| `search_query` | 1000 | 500 | **MISMATCH** |
| `email` | 254 | 254 | OK |
| `title` | 500 | 500 | OK |

Users can enter author names of 201-255 chars that pass frontend validation but are rejected by the backend.

**Fix:** Extract into a shared spec (JSON schema or API endpoint) consumed by both.

---

### 6.3 Password Validation Rules -- Missing Blocklist on Frontend (BUG)

**Files:** `backend/app/core/security.py` vs `frontend/src/constants/authConfig.ts` + `frontend/src/utils/authValidation.ts`

The backend has a 30-entry `COMMON_PASSWORDS` blocklist that the frontend does **not** check. Also, `min_length` is configurable via env var on the backend but hardcoded to 8 on the frontend.

**Fix:** Expose password requirements via API endpoint or generate frontend config from backend at build time.

---

### 6.4 Error Codes -- No Shared Contract

**Files:** `backend/app/core/error_codes.py` vs `frontend/src/constants/authConfig.ts` + `frontend/src/utils/authErrors.ts`

The frontend defines `ACCOUNT_LOCKED` (423) which does **not exist** in the backend `ErrorCode` enum. No shared contract between FE and BE error handling.

**Fix:** Generate frontend error types from the backend enum or OpenAPI spec.

---

### 6.5 Email Validation -- Frontend Far More Permissive

Backend uses Pydantic's `EmailStr` (RFC 5322 compliant). Frontend uses `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` which accepts invalid emails like `a@b.c` or `user@.com`.

**Fix:** Use a stricter frontend regex or rely on backend validation with proper error display.

---

## 7. Prioritized Recommendations

### Tier 1: Fix Bugs (Immediate)
| # | Issue | Impact |
|---|-------|--------|
| 1 | Fix timestamp Pattern B (deprecated `datetime.utcnow`, missing timezone) | Data correctness in 10 model files |
| 2 | Align input validation lengths (author: 200 vs 255, search: 1000 vs 500) | User-facing validation errors |
| 3 | Consolidate pagination defaults (100 vs 500) | Inconsistent API behavior |
| 4 | Add common-password check to frontend | Security gap |

### Tier 2: High-Impact Refactoring
| # | Refactoring | Files Affected | Est. Lines Saved |
|---|------------|:-:|:-:|
| 5 | Create `get_or_404()` helper for API routes | 71 files | ~2,600 |
| 6 | Create `<Modal>` component | 50+ files | ~700 |
| 7 | Adopt existing `PaginatedResponse[T]` generic | 40+ schema files | ~400 |
| 8 | Create `PaginationParams` dependency | 53+ route files | ~600 |
| 9 | Import `require_staff`/`require_admin` from `dependencies.py` | 40+ files | ~320 |
| 10 | Create `<RequireRole>` wrapper or `useRequireAuth` hook | 42+ pages | ~500 |

### Tier 3: Structural Improvements
| # | Refactoring | Files Affected | Est. Lines Saved |
|---|------------|:-:|:-:|
| 11 | Create `TimestampMixin` + `AuditMixin` for models | 125 files | ~1,500 |
| 12 | Create `BaseResponseModel` for schemas | 54 files | ~400 |
| 13 | Create `<StaffPageLayout>` wrapper | 53 pages | ~500 |
| 14 | Extract `getStatusColor()` utility | 30+ pages | ~400 |
| 15 | Extract `formatDate()` utility | 33 pages | ~150 |
| 16 | Consolidate auto-save hooks | 3 files | ~400 |
| 17 | Consolidate reversal boilerplate | 3 service files | ~350 |
| 18 | Consolidate confirmation dialogs/hooks | 5+ files | ~500 |

### Estimated Total Savings: ~10,000+ lines of duplicated code

---

*Report generated by automated code duplication review.*
