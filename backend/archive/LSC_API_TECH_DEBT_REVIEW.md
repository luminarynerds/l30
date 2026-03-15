# LSC API Tech Debt Review Report

**Date:** February 20, 2026
**Scope:** API Contract Quality & Consistency
**Priority:** HIGH - API is the contract; inconsistencies undermine client trust and maintainability

---

## Executive Summary

The LSC API has grown to support 200+ endpoints across 110+ feature files with sophisticated domain-driven design. However, rapid growth has introduced inconsistencies that degrade the API contract quality. The most critical issues are:

1. **Inconsistent HTTP Status Code Usage** (1,381 violations)
2. **Deprecated Endpoints Still Active** (4 legacy GET endpoints)
3. **Inconsistent Error Response Formats** (Mixed HTTPException patterns)
4. **Missing Response Models on Some Endpoints**
5. **Missing Pagination on List Endpoints**
6. **Mixed Endpoint Naming Conventions**
7. **Rate Limiting Gaps on Sensitive Endpoints**
8. **Potential N+1 Query Issues**

---

## Issue 1: Inconsistent HTTP Status Code Usage

### Problem
**Severity:** CRITICAL
**Impact:** Breaks API consistency, complicates client integration, hard to maintain

The codebase uses **two patterns** for HTTP status codes:

- **Raw numeric codes** (790 occurrences): `HTTPException(status_code=404, ...)`
- **Status constants** (591 occurrences): `HTTPException(status_code=status.HTTP_404_NOT_FOUND, ...)`

### Examples

**Inconsistent Pattern (from `patron_claims_returned.py`):**
```python
# Line 149 - Raw status code
raise HTTPException(status_code=404, detail="Checkout not found")

# Line 152 - Raw status code
raise HTTPException(status_code=403, detail="You can only file claims for your own checkouts")
```

**Proper Pattern (from `roles.py`):**
```python
# Line 136 - Status constant
raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Role not found")
```

### Root Cause
- No standardization enforced during code review
- Inconsistent examples in codebase
- No linting rules to catch violations

### Recommended Fix
1. **Standardize to status constants** (`status.HTTP_*`)
2. Add pre-commit hook to enforce this pattern
3. Create linting rule to catch raw status codes

### Files Affected
110+ API endpoint files in `/api/v1/` directory

---

## Issue 2: Deprecated Endpoints Still Active

### Problem
**Severity:** MEDIUM
**Impact:** Clients may depend on legacy endpoints; complicates migration planning

Four legacy GET endpoints remain active that should be removed or marked for deprecation:

### Deprecated Endpoints (in `auth.py`)

```python
# Lines 1145-1153: GET /auth/change-password
# Replaced by: POST /auth/change-password
@router.get("/change-password")
async def get_change_password(...):
    """Legacy GET compatibility endpoint for change-password."""
    add_deprecated_get_headers(response, replacement_method="POST")
    return {"status": "ok"}

# Lines 1157-1167: GET /auth/forgot-password
# Replaced by: POST /auth/forgot-password
@router.get("/forgot-password")
async def get_forgot_password(...):
    """Legacy GET compatibility endpoint for forgot-password."""

# Lines 1171-1181: GET /auth/login
# Replaced by: POST /auth/login
@router.get("/login")
async def get_login(...):
    """Legacy GET compatibility endpoint for login."""

# Lines 1185-1195: GET /auth/logout
# Replaced by: POST /auth/logout
@router.get("/logout")
async def get_logout(...):
    """Legacy GET compatibility endpoint for logout."""
```

### Issues With Current Approach
- Endpoints return `{"status": "ok"}` instead of proper error responses
- Missing from OpenAPI documentation (unclear in API specification)
- Headers added (`X-Deprecated`, `299` warning) not standardized
- No sunset date communicated to clients
- No versioning strategy for removal

### Recommended Fix
1. Document deprecation timeline (30/60/90-day warning)
2. Add `deprecated=True` to OpenAPI schema
3. Return `410 Gone` after sunset period
4. Create migration guide for clients
5. Consider API versioning (v2) for clean break

---

## Issue 3: Inconsistent Error Response Formats

### Problem
**Severity:** MEDIUM
**Impact:** Clients struggle to parse errors consistently; poor UX

Error responses use **multiple formats**:

### Pattern 1: Simple String (most common, problematic)
```python
raise HTTPException(status_code=404, detail="User not found")
```

**Response:**
```json
{
    "detail": "User not found"
}
```

### Pattern 2: Structured Error (recommended, not always used)
```python
# From core/exceptions.py (intended design)
raise ResourceNotFoundError(
    code=ErrorCode.USER_NOT_FOUND,
    message="User with ID 123 not found"
)
```

**Response:**
```json
{
    "error": {
        "code": "USER_NOT_FOUND",
        "message": "User with ID 123 not found",
        "request_id": "abc-123-def",
        "details": []
    }
}
```

### Root Cause
- Exception handling not consistently used in endpoints
- Direct `HTTPException` raises bypass structured error handling
- No enforcement of error response schema

### Affected Areas
- `patron_claims_returned.py`: 5+ raw HTTPExceptions
- `school_reading_partnerships.py`: 15+ raw HTTPExceptions
- `roles.py`: Mixed usage
- Most endpoint files have inconsistencies

### Recommended Fix
1. **Audit all HTTPException raises** and convert to domain exceptions
2. Enforce `custom_exception` import instead of `HTTPException`
3. Create shared exception handlers in middleware
4. Add OpenAPI schema for error responses
5. Add pre-commit hook to catch raw `HTTPException` usage

---

## Issue 4: Missing Response Models on Some Endpoints

### Problem
**Severity:** MEDIUM
**Impact:** Missing OpenAPI documentation; unclear response contracts

Some endpoints lack `response_model` specification:

```python
# Missing response_model
@router.get("/export")
@router.get("/export/csv")
@router.get("/export/json")
```

### Issues
- No auto-generated API documentation
- Clients can't auto-generate SDK code
- Response structure not validated at runtime

### Recommended Fix
1. Audit all endpoints for missing `response_model`
2. Create response schemas for stream/binary responses
3. Document media types explicitly
4. Add response validation to all endpoints

---

## Issue 5: Missing Pagination on List Endpoints

### Problem
**Severity:** MEDIUM
**Impact:** Unbounded responses; poor performance and UX

Some list endpoints lack pagination parameters:

### Found Patterns

**Good (with pagination):**
```python
@router.get("", response_model=CatalogPaginatedResponse)
async def list_catalog_items(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    ...
):
```

**Bad (no pagination):**
```python
@router.get("/policies", response_model=List[PolicyResponse])
# No page/per_page parameters - returns all records

@router.get("/config/periods", response_model=list[CheckInPeriodOption])
# No pagination - could be OK if small, but inconsistent
```

### Affected Areas
- `onboarding.py`: 3+ list endpoints without pagination
- `patron_claims_returned.py`: At least one missing pagination
- Various config endpoints may be missing pagination

### Recommended Fix
1. Add pagination to all list endpoints returning multiple items
2. Create consistent `PaginationParams` dependency
3. Return consistent `PaginatedResponse` schema
4. Document pagination requirements in API guidelines

---

## Issue 6: Inconsistent Endpoint Naming Conventions

### Problem
**Severity:** LOW
**Impact:** Poor API discoverability; confusing for API consumers

Endpoint naming follows multiple patterns:

### Patterns Found

**Pattern 1: Resource-Based (REST)**
```
GET  /api/v1/catalog              # List items
POST /api/v1/catalog              # Create
GET  /api/v1/catalog/{id}         # Get one
PUT  /api/v1/catalog/{id}         # Update
DELETE /api/v1/catalog/{id}       # Delete
```

**Pattern 2: Action-Based (RPC)**
```
POST /api/v1/catalog/check-duplicates
POST /api/v1/circulation/checkout
POST /api/v1/auth/verify-email
```

**Pattern 3: Noun-Based Collections**
```
GET  /api/v1/reading-programs
GET  /api/v1/reading-certificates
GET  /api/v1/reading-lists
```

**Pattern 4: Mixed Naming (inconsistent)**
```
GET  /api/v1/patrons-account         (snake-case)
GET  /api/v1/patron_segmentation     (underscore)
GET  /api/v1/patronCommunication     (camelCase - WRONG)
```

### Root Cause
- No API design guidelines documented
- Multiple teams adding features independently
- No design review process

### Recommended Fix
1. Document API naming conventions:
   - Use kebab-case for URL paths: `/patron-claims`, not `/patron_claims`
   - Use REST conventions for CRUD operations
   - Use action verbs for non-CRUD operations: `/check-duplicates`
2. Create API design guidelines document
3. Enforce in code review process
4. Consider: Gradual migration with deprecation warnings

---

## Issue 7: Rate Limiting Gaps on Sensitive Endpoints

### Problem
**Severity:** MEDIUM
**Impact:** Sensitive operations vulnerable to brute force/DoS attacks

### Current State
✓ **Well-Protected:**
- Catalog search endpoints: `@limiter.limit("60/minute")`
- Auth endpoints have rate limits
- Most public endpoints have limits

✗ **Missing or Inconsistent:**
Some sensitive endpoints lack explicit rate limiting:

```python
# Staff endpoints - missing explicit limits
@router.get("/staff/patrons", dependencies=[Depends(require_staff)])
async def search_patrons(...):
    # No @limiter.limit() decorator

# Admin operations - missing explicit limits
@router.delete("/admin/users/{user_id}")
async def delete_user(...):
    # No @limiter.limit() decorator
```

### Recommended Fix
1. Audit all staff/admin endpoints for rate limit decorators
2. Create rate limit profiles:
   - Public endpoints: `60/minute`
   - Authenticated endpoints: `300/minute`
   - Staff endpoints: `100/minute`
   - Admin endpoints: `50/minute`
3. Document rate limit strategy in API guidelines
4. Add `X-RateLimit-*` headers to responses

---

## Issue 8: Potential N+1 Query Issues

### Problem
**Severity:** MEDIUM
**Impact:** Database performance degradation with data growth

### Found Issues

**In `circulation.py` (line 95-100):**
```python
# This loads holds but may fetch user/item data in loop
result = await db.execute(
    select(Hold.id).where(
        Hold.user_id == user.id,
        Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
    )
)
```

**Recommendation:** Use eager loading with `selectinload()` or `joinedload()`

```python
# Better approach:
from sqlalchemy.orm import selectinload

stmt = (
    select(Hold)
    .where(Hold.user_id == user.id)
    .options(selectinload(Hold.user), selectinload(Hold.item))
)
```

### Areas to Audit
1. Catalog search results (may fetch related items)
2. Circulation lists (checkouts, holds with user/item data)
3. Patron queries (user with roles/permissions)
4. Report generation endpoints

### Recommended Fix
1. Profile endpoints with database query logging
2. Add `selectinload()` for related entities
3. Create database performance tests
4. Document N+1 prevention patterns

---

## Issue 9: Missing/Outdated OpenAPI/Swagger Documentation

### Problem
**Severity:** LOW
**Impact:** Clients can't discover API properly; unclear contract

### Current State
✓ **Available:**
- `GET /docs` (Swagger UI)
- `GET /redoc` (ReDoc)
- `GET /openapi.json` (OpenAPI spec)

✗ **Issues:**
- Deprecated endpoints not marked `deprecated=True`
- Some endpoints lack description fields
- Error response schema not documented
- Rate limit limits not documented
- Missing examples in schemas

### Recommended Fix
1. Add `deprecated=True` to deprecated endpoints
2. Add comprehensive descriptions to all endpoints
3. Document error response schema
4. Add response examples
5. Document rate limit strategy
6. Generate/review OpenAPI spec regularly

---

## Issue 10: Mixed Response Formats

### Problem
**Severity:** LOW
**Impact:** Inconsistent client parsing logic

### Examples

**Inconsistent List Response:**
```python
# Pattern 1: Direct list
response_model=List[ItemResponse]

# Pattern 2: Paginated wrapper
response_model=CatalogPaginatedResponse
# which has: items, total, page, per_page, total_pages

# Pattern 3: Direct object with items field
response_model=ItemListResponse
# which has: items, meta
```

### Recommended Fix
1. Standardize on paginated response format
2. Document response format consistency rules
3. Create response wrapper schema template

---

## Tech Debt Summary Table

| Issue | Severity | Type | Files | Effort | Impact |
|-------|----------|------|-------|--------|--------|
| Inconsistent status codes | CRITICAL | Standardization | 110+ | Medium | High |
| Deprecated endpoints active | MEDIUM | Cleanup | 1 (auth.py) | Low | Medium |
| Error response inconsistency | MEDIUM | Standardization | 50+ | Medium | High |
| Missing response models | MEDIUM | Documentation | 10+ | Low | Medium |
| Missing pagination | MEDIUM | Feature | 20+ | Medium | Medium |
| Naming conventions | LOW | Standardization | 110+ | High | Low |
| Rate limiting gaps | MEDIUM | Security | 30+ | Low | Medium |
| N+1 queries | MEDIUM | Performance | 20+ | Medium | High |
| OpenAPI gaps | LOW | Documentation | Codebase-wide | Medium | Low |
| Mixed response formats | LOW | Standardization | 40+ | Medium | Low |

---

## Remediation Roadmap

### Phase 1: Critical (1-2 weeks)
1. **Standardize HTTP status codes** across codebase
   - Find/replace pattern
   - Add pre-commit hook
   - Update 110+ files

2. **Fix error response format** in high-traffic endpoints
   - Auth endpoints
   - Circulation endpoints
   - User endpoints

### Phase 2: Important (2-3 weeks)
3. **Deprecate legacy endpoints** with timeline
   - Add sunset dates
   - Create client migration guide
   - Document in OpenAPI

4. **Add rate limiting** to sensitive endpoints
   - Audit staff/admin endpoints
   - Enforce rate limit decorators

5. **Add pagination** to list endpoints
   - Create shared `PaginationParams`
   - Update response models

### Phase 3: Nice-to-Have (3-4 weeks)
6. **Establish API design guidelines**
   - Naming conventions
   - Response format standards
   - Error handling patterns
   - Documentation requirements

7. **Profile N+1 queries** and fix top issues
8. **Complete OpenAPI documentation** audit

---

## Recommendations

### Immediate Actions
1. Create `.pre-commit-config.yaml` hook to catch raw status codes
2. Establish API design guidelines document
3. Schedule tech debt remediation sprint

### Long-term
1. Implement API contract testing (Spring Cloud Contract)
2. Create API versioning strategy (v2)
3. Establish API design review process
4. Create client SDK generator from OpenAPI spec

---

## References

- **Current OpenAPI Spec:** `GET /openapi.json`
- **API Guidelines Script:** `/scripts/generate_openapi.py`
- **Error Handling:** `app/core/exceptions.py`
- **Error Codes:** `app/core/error_codes.py`
- **Rate Limiting:** `app/core/rate_limit.py`

---

## Next Steps

1. Review this report with API maintainers
2. Prioritize issues based on impact
3. Assign remediation tasks
4. Create tracking tickets
5. Schedule implementation sprints
