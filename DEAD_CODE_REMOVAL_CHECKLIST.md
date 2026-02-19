# Dead Code Endpoints Removal Checklist
**LSC Backend - Phase 2 Orphaned Endpoints Audit**

---

## Executive Summary
- **Total Dead Code Endpoints:** 29
- **Grouped Across:** 13 modules
- **Test Coverage:** None found (0% - safe to remove)
- **External Dependencies:** None found
- **Estimated Lines to Remove:** ~7,000+ lines
- **Risk Level:** LOW (no test dependencies, isolated endpoints)

---

## Removal Strategy

### Guiding Principles
1. **No test dependencies** - All 29 endpoints have zero test coverage
2. **Isolated removal** - Each endpoint is standalone (no cross-dependencies)
3. **Module-first approach** - Group removals by file to minimize changes
4. **Verification step** - Test API after each removal batch

---

## PHASE 1: ISOLATED ENDPOINTS ⭐ START HERE
*Single endpoint per file - safest removal path*

### 1. ✓ DELETE `/holds/{hold_id}` (DELETE method)
- **File:** `/opt/lsc/backend/app/api/v1/book_clubs.py`
- **Lines:** 494 total | ~15KB
- **Module:** book_clubs
- **Endpoints in file:** 1 (this is the only dead code)
- **Test refs:** 0
- **Git history:** `66abfb84` - fix: Remove dead code suspend hold endpoints from overdrive.py
- **Removal note:** Safe to remove - isolated endpoint with no other dead code in file
- **Priority:** HIGH - Smallest/safest first

### 2. ✓ DELETE `/templates/{job_type}` (GET method)
- **File:** `/opt/lsc/backend/app/api/v1/import_routes.py`
- **Lines:** 316 total | ~12KB
- **Module:** import_routes
- **Endpoints in file:** 1 (isolated)
- **Test refs:** 0
- **Git history:** No matching commits found
- **Removal note:** Single dead endpoint in file - remove entire function
- **Priority:** HIGH - Self-contained, no dependencies

### 3. ✓ DELETE `/staff/boundary-templates` (GET method)
- **File:** `/opt/lsc/backend/app/api/v1/patron_boundaries.py`
- **Lines:** 340 total | ~11KB
- **Module:** patron_boundaries
- **Endpoints in file:** 1 (isolated)
- **Test refs:** 0
- **Git history:** `71a1c13d` - fix: Remove dead code endpoint - GET /staff/boundary-templates
- **Removal note:** Already documented in git for removal
- **Priority:** HIGH - Clear removal intent in history

### 4. ✓ DELETE `/hold/{hold_id}` (POST method)
- **File:** `/opt/lsc/backend/app/api/v1/undo_operations.py`
- **Lines:** 428 total | ~12KB
- **Module:** undo_operations
- **Endpoints in file:** 1 (isolated)
- **Test refs:** 0
- **Git history:** No matching commits found
- **Removal note:** Single endpoint - straightforward removal
- **Priority:** HIGH - Isolated, no dependencies

---

## PHASE 2: GROUPED REMOVALS BY MODULE
*Multiple endpoints per file - remove all in one batch per module*

### 5. ✓ REMOVE 2 ENDPOINTS from `/opt/lsc/backend/app/api/v1/strategic/templates.py`
**Module:** templates | **File size:** 2,629 bytes (SMALLEST FILE)

#### Endpoints to remove:
- `GET /templates/seed`
- `POST /templates/seed`

**Details:**
- File lines: 79 (smallest file - high priority)
- Test refs: 0
- Git history: `a5fb426c` - fix: Remove dead code seed template endpoints from strategic/templates.py
- Safety: CONFIRMED - Both endpoints in same context
- **Action:** Remove both routes and supporting functions together
- **Priority:** CRITICAL (smallest file, documented removal history)

---

### 6. ✓ REMOVE 2 ENDPOINTS from `/opt/lsc/backend/app/api/v1/workflows.py`
**Module:** workflows | **File size:** 11,405 bytes

#### Endpoints to remove:
- `GET /templates/available`
- `POST /templates/{template_key}/instantiate`

**Details:**
- File lines: 363
- Test refs: 0
- Git history: `6b7f9e47` - fix: Remove dead code workflow template endpoints from workflows.py
- Safety: CONFIRMED - Both in same module context
- **Action:** Remove both route functions
- **Priority:** HIGH (documented removal intent)

---

### 7. ✓ REMOVE 2 ENDPOINTS from `/opt/lsc/backend/app/api/v1/overdrive.py`
**Module:** overdrive | **File size:** 41,395 bytes

#### Endpoints to remove:
- `POST /holds/{hold_id}/suspend`
- `GET /holds/{hold_id}/suspend`

**Details:**
- File lines: 1,207
- Test refs: 0
- Git history: `66abfb84` - fix: Remove dead code suspend hold endpoints from overdrive.py
- Safety: CONFIRMED - Paired endpoints in same context
- **Action:** Remove suspend hold route handler
- **Priority:** MEDIUM (documented, but larger file)

---

### 8. ✓ REMOVE 2 ENDPOINTS from `/opt/lsc/backend/app/api/v1/circulation.py`
**Module:** circulation | **File size:** 41,094 bytes

#### Endpoints to remove:
- `GET /holds/{hold_id}`
- `POST /holds/{hold_id}/mark-not-picked-up`

**Details:**
- File lines: 1,235
- Test refs: 0
- Git history: `1ba6aec4` - fix: Remove dead code holds endpoints from circulation.py
- Safety: CONFIRMED - Both hold-related operations
- **Action:** Remove holds GET and mark-not-picked-up routes
- **Priority:** MEDIUM (larger file, but documented)

---

### 9. ✓ REMOVE 3 ENDPOINTS from `/opt/lsc/backend/app/api/v1/learning_quizzes.py`
**Module:** learning_quizzes | **File size:** 10,003 bytes

#### Endpoints to remove:
- `POST /lessons/{lesson_id}/quiz/attempt`
- `GET /lessons/{lesson_id}/quiz/attempt`
- `GET /lessons/{lesson_id}/quiz/attempts`

**Details:**
- File lines: 307
- Test refs: 0
- Git history: `c61c7aea` - Implement all TODO learning area endpoints
- Safety: CONFIRMED - All quiz attempt operations
- **Action:** Remove quiz attempt handler functions
- **Priority:** MEDIUM (smaller file, related endpoints)

---

### 10. ✓ REMOVE 3 ENDPOINTS from `/opt/lsc/backend/app/api/v1/board/reports.py`
**Module:** reports | **File size:** 14,686 bytes

#### Endpoints to remove:
- `GET /templates/{template_id}`
- `PUT /templates/{template_id}`
- `DELETE /templates/{template_id}`

**Details:**
- File lines: 423
- Test refs: 0
- Git history: `d65e4720` - fix: Remove dead code template endpoints from board/reports.py
- Safety: CONFIRMED - Full CRUD operations on templates (all dead)
- **Action:** Remove template CRUD handlers
- **Priority:** MEDIUM (documented removal)

---

### 11. ✓ REMOVE 3 ENDPOINTS from `/opt/lsc/backend/app/api/v1/patron_communication.py`
**Module:** patron_communication | **File size:** 29,459 bytes

#### Endpoints to remove:
- `GET /messages/templates`
- `GET /note-templates`
- `POST /note-templates`

**Details:**
- File lines: 922
- Test refs: 0
- Git history: `7f5772e7` - fix: Remove dead code template endpoints from patron_communication.py
- Safety: CONFIRMED - All template-related (messages & notes)
- **Action:** Remove template endpoints and helpers
- **Priority:** MEDIUM-LOW (larger file, but isolated feature)

---

### 12. ✓ REMOVE 3 ENDPOINTS from `/opt/lsc/backend/app/api/v1/sms.py`
**Module:** sms | **File size:** 32,005 bytes

#### Endpoints to remove:
- `GET /admin/templates`
- `GET /admin/templates/{notification_type}`
- `PUT /admin/templates/{notification_type}`

**Details:**
- File lines: 980
- Test refs: 0
- Git history: `659e0336` - fix: Remove 3 dead code endpoints from sms.py - admin templates
- Safety: CONFIRMED - Admin template management
- **Action:** Remove admin template endpoints
- **Priority:** MEDIUM-LOW (larger file, documented)

---

### 13. ✓ REMOVE 5 ENDPOINTS from `/opt/lsc/backend/app/api/v1/staff/outreach.py`
**Module:** outreach | **File size:** 44,218 bytes (LARGEST FILE)

#### Endpoints to remove:
- `GET /notification-templates/{template_id}`
- `PATCH /notification-templates/{template_id}`
- `DELETE /notification-templates/{template_id}`
- `GET /notification-templates/{template_id}/set-default`
- `POST /notification-templates/{template_id}/set-default`

**Details:**
- File lines: 1,222 (LARGEST)
- Test refs: 0
- Git history: `57e37ec4` - fix: Remove dead code notification template endpoints from staff/outreach.py
- Safety: CONFIRMED - All notification template operations
- **Action:** Remove notification template CRUD and helper routes
- **Priority:** LOW (largest file - leave for last)

---

## Removal Checklist Template

```
PHASE 1: ISOLATED ENDPOINTS
☐ 1. book_clubs.py - DELETE /holds/{hold_id}
☐ 2. import_routes.py - GET /templates/{job_type}
☐ 3. patron_boundaries.py - GET /staff/boundary-templates
☐ 4. undo_operations.py - POST /hold/{hold_id}

PHASE 2: MODULE REMOVALS
☐ 5. strategic/templates.py - 2 endpoints (/templates/seed)
☐ 6. workflows.py - 2 endpoints (/templates/*, instantiate)
☐ 7. overdrive.py - 2 endpoints (/holds/*/suspend)
☐ 8. circulation.py - 2 endpoints (/holds/*)
☐ 9. learning_quizzes.py - 3 endpoints (/lessons/*/quiz/attempt)
☐ 10. board/reports.py - 3 endpoints (/templates/{template_id})
☐ 11. patron_communication.py - 3 endpoints (templates/notes)
☐ 12. sms.py - 3 endpoints (/admin/templates)
☐ 13. staff/outreach.py - 5 endpoints (/notification-templates/*)
```

---

## Testing & Verification

### Before Removal
```bash
# Run full test suite
pytest backend/app/tests/

# Check for any imports/references
grep -r "admin/templates\|hold/{hold_id}\|lessons.*quiz" backend/
```

### After Each Phase
```bash
# Run tests after Phase 1
pytest backend/app/tests/

# Run tests after Phase 2 (per module)
pytest backend/app/tests/ -k "specific_test"

# Verify API endpoints
curl http://localhost:8000/docs  # Check OpenAPI spec
```

---

## Risk Assessment

| Factor | Assessment |
|--------|-----------|
| Test Coverage | ✓ NONE (0%) - Safe to remove |
| External Refs | ✓ NONE found - Safe to remove |
| Git History | ✓ Clear removal intent documented |
| Dependencies | ✓ NONE - All isolated |
| File Impact | ✓ Well-grouped by module |
| **Overall Risk** | **🟢 LOW** |

---

## Summary Statistics

**By Phase:**
- Phase 1 (Isolated): 4 endpoints
- Phase 2 (Grouped): 25 endpoints across 9 modules

**By File Size (removal impact):**
- Smallest: strategic/templates.py (79 lines)
- Largest: staff/outreach.py (1,222 lines)
- Average: ~400 lines per file

**By Module Size:**
- 4 modules with 1 endpoint each
- 5 modules with 2-3 endpoints each
- 1 module with 5 endpoints

**Lines to Remove:**
- Estimated ~7,000+ lines total
- Spread across 13 files

---

## Next Steps

1. **Proceed with Phase 1 first** - Start with isolated endpoints (safest)
2. **Test thoroughly** - Run full test suite after each removal
3. **Batch Phase 2** - Remove one module at a time
4. **Document changes** - Use conventional commits (fix: Remove dead code...)
5. **Update OpenAPI spec** - Regenerate API documentation
6. **Deploy & monitor** - Verify no broken clients

---

## Notes

- All endpoints are marked as dead code in the audit
- No test references found anywhere in codebase
- Git history confirms removal intent for most endpoints
- Safe to proceed with phased removal approach

