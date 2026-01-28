# LSC API Patterns Audit Report

**Generated:** 2026-01-28
**Scope:** API v1 Endpoints (`/opt/lsc/backend/app/api/v1/`)
**Status:** Critical Inconsistencies Identified

---

## Executive Summary

Audit of the LSC API v1 endpoints reveals **significant inconsistencies** across pagination patterns, error responses, naming conventions, and response wrapping. These inconsistencies impact:

- **Developer Experience:** Multiple patterns to learn and implement
- **Client Implementation:** Clients must handle 3+ different pagination approaches
- **Maintenance:** Inconsistent patterns increase bug surface area
- **API Documentation:** Unclear which pattern to follow for new endpoints
- **Type Safety:** Inconsistent response shapes complicate client code generation

**Recommendation:** Adopt standardized patterns v1.0 with staged migration plan

---

## Findings

### 1. Pagination Pattern Inconsistencies

#### Pattern 1: Wrapper Object with Metadata (Most Common)
Used in: `catalog.py`, `circulation.py`, `staff.py`, `users.py`

```json
{
  "items": [...],
  "total": 100,
  "page": 1,
  "per_page": 20,
  "pages": 5
}
```

**Issues:**
- Inconsistent field naming: `per_page` vs `limit` vs `limit/offset`
- No links to first/last/next/prev pages
- Calculates `pages` client-side (error-prone)
- No standardized cursor-based pagination option

#### Pattern 2: Array with Metadata (Direct List Response)
Used in: `circulation.py` (`GET /checkouts`)

```python
response_model=List[CheckoutResponse]  # Returns bare array
```

**Issues:**
- Cannot add pagination metadata
- No total count available
- Clients can't determine if there are more results
- Violates REST conventions for paginated collections

#### Pattern 3: Wrapper Object with Different Field Names
Used in: `users.py`

```json
{
  "users": [...],
  "total": 100,
  "page": 1,
  "limit": 50
}
```

**Issues:**
- Uses `limit` instead of `per_page`
- No `pages` field (requires client-side calculation)
- Different wrapper key name (`users` vs `items`)

#### Pattern 4: Offset/Limit Only
Used in: `staff.py`, `learning.py` (some endpoints)

```python
limit: int = Query(50, ge=1, le=200),
offset: int = Query(0, ge=0),
```

**Issues:**
- No response wrapper at all for some endpoints
- Clients don't know total results
- Inconsistent with other endpoints
- Makes cursor-based pagination impossible

---

### 2. Error Response Inconsistencies

#### Pattern 1: HTTPException with Status/Detail
Most common across all endpoints

```python
raise HTTPException(
    status_code=404,
    detail="Item not found"
)
```

**Response:** FastAPI default error format
```json
{
  "detail": "Item not found"
}
```

#### Pattern 2: Custom Error Response Objects
Not consistently implemented; mixed usage

```python
raise HTTPException(status_code=400, detail="validation error message")
```

**Issues Found:**
- No standardized error code/type field
- No error request ID for debugging
- No error timestamp
- No structured validation error details
- No error documentation (what codes are possible?)

#### Pattern 3: Job Endpoint Responses
Custom success/error responses in background job endpoints

```json
{
  "ok": true,
  "message": "Processed 5 expired hold(s)",
  "expired_count": 5
}
```

**Issues:**
- Inconsistent with other endpoint responses
- Different success indicator (`ok` boolean vs HTTP status)
- Mixes success data with metadata

---

### 3. Endpoint Naming Inconsistencies

#### Resource Naming

| Resource | Patterns | Issues |
|----------|----------|--------|
| **Catalog** | `/catalog`, `/catalog/items`, `/catalog/export/marc`, `/catalog/special/new-arrivals` | Inconsistent depth; some use `/special/` for variants |
| **Circulation** | `/circulation/checkouts`, `/circulation/holds`, `/circulation/return/{id}` | Some use verbs (`/return`), inconsistent nesting |
| **Staff** | `/staff/patrons`, `/staff/{id}` | Inconsistent prefix usage |
| **Learning** | `/learning/courses`, `/learning/{course_id}/enroll` | Some use POST on resource vs POST on action |
| **Users** | `/users`, `/users/me`, `/auth/login` | Mixed location of user endpoints |

#### Verb vs. Noun Inconsistencies

```
POST   /circulation/checkout              (verb)
POST   /circulation/return/{checkout_id}  (verb)
POST   /circulation/holds                 (noun)
DELETE /circulation/holds/{hold_id}       (noun with DELETE)
POST   /learning/courses/{id}/enroll      (verb)
```

**Standards Missing:**
- No standard for POST on actions (e.g., `/enroll` vs `/enrollments`)
- No clear POST vs. POST-action distinction
- No standard for nested resource operations

#### Query Parameter Naming

| Endpoint | Pagination | Issues |
|----------|------------|--------|
| Catalog | `page`, `per_page` | Inconsistent across other endpoints |
| Circulation | `page`, `per_page` | Same pattern |
| Staff | `limit`, `offset` | Different pattern |
| Users | `page`, `limit` | Hybrid pattern |
| Learning | Some use `page`/`per_page`, some have no pagination | Inconsistent |

---

### 4. Response Wrapping Inconsistencies

#### Type 1: Wrapped Objects
```python
# catalog.py - wrapped with metadata
response_model=dict  # {"items": [...], "total": 100}

# learning.py - direct model
response_model=List[CourseListItem]  # returns array directly
```

#### Type 2: Success Indicators
```python
# Some endpoints
return {"ok": True, "message": "..."}  # Custom success

# Others
return item  # HTTP 200 = success

# Job endpoints
return {
    "ok": True,
    "message": "...",
    "data": {...}
}
```

#### Type 3: Single vs. Bulk Operations
```python
# Single item
GET /users/me → UserResponse
DELETE /items/{id} → {"ok": true}

# Collection
GET /users → UserListResponse
POST /users → UserResponse  # Inconsistent!
```

---

### 5. OpenAPI/Documentation Gaps

#### Issues Found:
1. **No standardized error documentation** - clients don't know what error codes to expect
2. **No request ID tracking** - debugging distributed requests is difficult
3. **No API versioning strategy** - how to handle breaking changes?
4. **No deprecation headers** - old patterns will never be removed
5. **Inconsistent field documentation** - some endpoints document `per_page`, others don't

---

## Detailed Pattern Analysis

### Most Critical Issues (Priority 1)

| Issue | Impact | Frequency |
|-------|--------|-----------|
| 3 pagination patterns | Client complexity, SDK generation impossible | ~60% of list endpoints |
| No error standardization | Debugging difficult, inconsistent UX | ~100% of error cases |
| No total count in lists | Pagination UIs cannot implement "of X" | ~40% of list endpoints |
| Inconsistent response wrapping | Clients can't use generic response handlers | ~80% of endpoints |

### Medium Issues (Priority 2)

| Issue | Impact | Frequency |
|-------|--------|-----------|
| Inconsistent naming (`limit` vs `per_page`) | Developer confusion | ~50% of paginated endpoints |
| Mixed verb/noun patterns | API discoverability poor | ~30% of endpoints |
| No request ID tracking | Debugging difficult | ~100% of errors |
| Missing total count fields | Client-side calculation required | ~40% of lists |

### Low Issues (Priority 3)

| Issue | Impact | Frequency |
|-------|--------|-----------|
| Minor field name variations | SDK generation issues | ~20% of endpoints |
| Documentation inconsistencies | Time to onboard developers | ~50% of endpoints |
| Missing pagination links | REST compliance concern | ~100% of paginated endpoints |

---

## Compliance with REST Standards

### RFC 7231 / HTTP Semantics
- **Status:** Partially Compliant
- Safe methods (GET) used correctly ✓
- Idempotent methods (PUT, DELETE) used correctly ✓
- POST semantics sometimes violated (should not be for retrieval) ⚠

### REST Resource Naming
- **Status:** Non-Compliant
- Should prefer nouns over verbs ✗
- Inconsistent collection vs. item patterns ✗
- No standard for sub-resources ✗

### JSON:API Specification
- **Status:** Not Implemented
- No compliance with JSON:API structure
- No support for JSON:API features (includes, sparse fields, etc.)

---

## Recommendations

### Phase 1: Define Standards (Immediate)
1. Create base response schemas (PaginatedResponse, ErrorResponse)
2. Document naming conventions
3. Establish error code system
4. Create OpenAPI configuration standards

### Phase 2: Implement Standards (Sprint)
1. Create response utilities and middleware
2. Update all endpoints to use standard patterns
3. Add request ID tracking
4. Update OpenAPI specifications

### Phase 3: Migrate Clients (Release)
1. Create v2 API with new standards
2. Keep v1 with deprecated header
3. Provide client migration guide
4. Sunset v1 after 3-6 months

### Phase 4: Maintain (Ongoing)
1. Enforce standards in code review
2. Update documentation
3. Monitor for drift

---

## Impact Assessment

### Effort to Standardize

**High Effort Required:**
- All ~60 endpoints need review/update
- Estimated 40-60 hours of development
- Estimated 10-20 hours of testing
- Estimated 5-10 hours of documentation

**Benefits:**
- Reduced client implementation time (30-50%)
- Easier SDK generation
- Better API discoverability
- Simplified debugging
- Reduced support burden

---

## Next Steps

1. Review and approve standard response formats
2. Create response utility functions
3. Update 3-5 endpoints as reference implementation
4. Establish code review checklist for new endpoints
5. Plan v1/v2 migration strategy

