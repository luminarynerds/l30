# LSC API Patterns Audit Report

**Date**: January 28, 2026
**Scope**: `/opt/lsc/backend/app/api/v1/` (70+ endpoints across 50+ modules)
**Status**: Critical - Standardization Required

---

## Executive Summary

This audit identifies significant inconsistencies in response formats, pagination patterns, error handling, and endpoint naming conventions across the LSC API v1. These inconsistencies create:

- **Developer Experience Issues**: Clients must handle multiple response formats
- **Integration Complexity**: Different error response structures require different error handling logic
- **Testing Overhead**: Response validation logic varies by endpoint
- **Maintenance Burden**: Inconsistent patterns hinder code reviews and refactoring
- **Scalability Risk**: New developers onboarding see conflicting examples

**Recommendation**: Implement standardized response format framework with gradual migration strategy preserving backwards compatibility.

---

## 1. Pagination Patterns (3 Different Approaches)

### Pattern 1: Dictionary with Pagination Metadata (Most Common)
**Used in**: `catalog.py`, `learning.py`, `staff.py`

```python
# GET /catalog?page=1&per_page=20
{
    "items": [...],
    "total": 150,
    "page": 1,
    "per_page": 20,
    "pages": 8
}
```

**Issues**:
- Data key varies: `items`, `data`, `results`, `courses`, `staff`, `patrons`
- Page number is 1-indexed (some systems use 0-indexed)
- Missing: `has_next`, `has_previous`, `sort_order`

### Pattern 2: Array of Response Models
**Used in**: `circulation.py` (checkouts, holds, fines), `reading.py`

```python
# GET /circulation/checkouts
[
    CheckoutResponse(...),
    CheckoutResponse(...),
]
```

**Issues**:
- No pagination metadata at all
- Clients can't determine if results were truncated
- No way to know total count without separate query
- Impossible to implement cursor-based pagination later

### Pattern 3: limit/offset (Non-Standard Pagination)
**Used in**: `circulation.py` (history), `staff.py` (patrons), some queries

```python
# GET /circulation/history?limit=50&offset=0
```

**Issues**:
- Clients must manually track offset state
- No total count in response
- Unclear if results are sorted
- Missing page numbers for UI pagination

### Root Cause
No shared pagination schema or utility function. Each endpoint implements independently based on developer preference.

---

## 2. Error Response Formats (3 Different Approaches)

### Format 1: FastAPI Default (HTTPException)
**Pattern**:
```python
raise HTTPException(status_code=404, detail="Item not found")
```

**Response**:
```json
{
    "detail": "Item not found"
}
```

**Usage**: 90% of endpoints (most common)

**Issues**:
- No error code/identifier for client-side handling
- Detail string is unstructured text
- No timestamp or request ID for debugging
- No error categorization (validation vs auth vs server)

### Format 2: Custom Error with Code (Some Auth Endpoints)
**Pattern**: Inconsistently implemented in isolated endpoints

```json
{
    "error_code": "INSUFFICIENT_BALANCE",
    "message": "Outstanding fines exceed limit",
    "amount": 125.50
}
```

**Issues**:
- Not standardized across API
- Some endpoints use this, others use FastAPI default
- Clients must handle both formats

### Format 3: Wrapper Object (Rare)
**Pattern**: Some service responses return `{"ok": True, ...}`

```json
{
    "ok": true,
    "message": "Process completed",
    "data": {...}
}
```

**Used in**:
- `circulation.py` - `process_expired_holds_endpoint`
- `circulation.py` - background job endpoints
- `catalog.py` - delete endpoint

**Issues**:
- Mixing status code with explicit ok/status flag
- HTTP status codes should be source of truth

---

## 3. Success Response Formats (Inconsistent Wrapper Design)

### Type A: Direct Model Response
```python
@router.post("/courses", response_model=CourseResponse)
async def create_course(...):
    return course  # Returns model directly
```

### Type B: Dictionary with Data Wrapper
```python
@router.get("/catalog", response_model=dict)
async def search_catalog(...):
    return {
        "items": [...],
        "total": 150,
        "page": 1,
        "per_page": 20,
        "pages": 8
    }
```

### Type C: Pydantic Model for Wrapper
```python
@router.get("/staff/patrons", response_model=PatronListResponse)
async def list_patrons(...):
    return PatronListResponse(patrons=[...], total_count=100)
```

**Impact**: No consistent wrapper for metadata (pagination, timestamps, request_id)

---

## 4. Endpoint Naming Inconsistencies

### Issue: Inconsistent Resource Naming

| Pattern | Examples | Issues |
|---------|----------|--------|
| **Plural nouns** | `/catalog/items`, `/courses` | No distinction between single/multiple |
| **Mixed singular/plural** | `/circulation/checkouts` vs `/circulation/checkout` | Confusing for API consumers |
| **Sub-resources** | `/circulation/checkouts/active`, `/holds/active` | Nesting depth varies |
| **Action verbs** | `/renew/{id}`, `/process-expired` | Breaks REST conventions |
| **Inconsistent paths** | `/staff/patrons` vs `/patrons` | No clear grouping |

### Specific Examples

```
GET  /catalog                          # Root search
GET  /catalog/items                    # Aliased search endpoint
GET  /catalog/{id}                     # By ID
POST /catalog                          # Create
GET  /catalog/barcode/{barcode}        # Alternative lookup
POST /catalog/advanced-search          # Action verb (should be GET with params)
GET  /catalog/special/new-arrivals     # Nested action

GET  /circulation/checkouts            # Array response
GET  /circulation/checkouts/active     # Array response
GET  /circulation/holds                # Array response
GET  /circulation/holds/active         # Array response

POST /circulation/checkout             # Singular action
POST /circulation/checkin              # Singular action
POST /circulation/return/{id}          # Duplicate endpoint

GET  /staff/patrons                    # List
GET  /staff/patrons/{id}               # Detail
GET  /staff                            # List staff (different root)
GET  /staff/{id}                       # Staff detail
```

**Impact**: Client SDKs difficult to generate; developers must memorize inconsistent patterns

---

## 5. Data Response Structure Variations

### Inconsistent Data Nesting

**Catalog**:
```json
{
    "items": [{"id": 1, "title": "...", ...}],
    "total": 150,
    "page": 1
}
```

**Circulation**:
```json
[
    {"id": 1, "user_id": 10, "item_id": 5, ...}
]
```

**Staff**:
```json
{
    "patrons": [{"id": 1, "name": "...", ...}],
    "total_count": 50
}
```

**Learning**:
```json
[
    CourseListItem{...}
]
```

**Issues**:
- Data key names vary: `items`, `patrons`, `staff`, `courses`, `data`
- Total count field naming: `total`, `total_count`
- Some endpoints return raw arrays (no metadata)
- Inconsistent field names for pagination: `per_page` vs `limit`, `page` vs `offset`

---

## 6. Status Code and HTTP Method Inconsistencies

### Documented HTTP Method Issues

```python
# POST used for GET-like read operations
POST /catalog/advanced-search          # Should be: GET with query params
POST /learning/courses/{id}/enroll     # Should be: POST (correct)

# GET used for side-effect operations (rare but exists in some versions)

# DELETE returns different response types
DELETE /catalog/{id}                   # {"ok": True}
DELETE /learning/courses/{id}          # {"message": "Course deleted"}
DELETE /circulation/holds/{id}         # {"ok": True, "message": "..."}
```

### Response Code Inconsistencies

| Scenario | Pattern | Issues |
|----------|---------|--------|
| **Resource not found** | 404 (correct) | Consistent |
| **Validation error** | 400 (correct) | Consistent |
| **Authorization** | 403 (correct) | Consistent |
| **Server error** | 500 but detail varies | Some don't log request ID |
| **Already exists** | 400 (correct but varies by endpoint) | Inconsistent detail message |

---

## 7. Request Validation and Error Messaging

### No Standardized Validation Error Format

**Current behavior** (FastAPI default):
```json
{
    "detail": [
        {
            "type": "value_error",
            "loc": ["body", "email"],
            "msg": "invalid email format",
            "input": "not-an-email"
        }
    ]
}
```

**Issues**:
- FastAPI-specific error structure
- Clients need custom parsing logic
- Not documented in API schema
- Field path notation (`["body", "email"]`) varies

---

## 8. Response Consistency Matrix

| Aspect | Catalog | Circulation | Staff | Learning | Status |
|--------|---------|-------------|-------|----------|--------|
| **Pagination** | Dict wrapper | Array only | Dict wrapper | Array only | INCONSISTENT |
| **Error format** | detail string | detail string | detail string | detail string | CONSISTENT |
| **Data key** | `items` | (array) | `patrons`/`staff` | (array) | INCONSISTENT |
| **Total count** | `total`, `pages` | None | `total_count` | None | INCONSISTENT |
| **Metadata** | Limited | None | Limited | None | INCONSISTENT |
| **Timestamps** | In models | In models | In models | In models | CONSISTENT |
| **Resource paths** | Plural | Mixed | Mixed | Plural | INCONSISTENT |

---

## 9. OpenAPI/Swagger Documentation Issues

### Current State
- Individual endpoint documentation is reasonable
- Overall API structure poorly documented
- Pagination patterns not clearly specified
- Error responses not documented
- No examples of standard error responses
- No documented response schema for paginated results

### Example Gap
```python
@router.get("/catalog", response_model=dict)  # What is the dict structure?
```

This provides no schema validation or type hints in OpenAPI.

---

## 10. Data Inconsistencies in Related Endpoints

### Example: Checkout Operations
```python
# Different response structures for related operations
POST   /circulation/checkout          → CheckoutResponse
POST   /circulation/checkin           → CheckoutResponse
POST   /circulation/return/{id}       → CheckoutResponse
GET    /circulation/checkouts         → List[CheckoutResponse]
GET    /circulation/checkouts/active  → List[CheckoutResponse]
GET    /circulation/history           → List[CheckoutResponse]
POST   /circulation/renew/{id}        → CheckoutResponse
```

**Positive**: All use same model
**Negative**: No consistent pagination metadata across list operations

---

## Impact Assessment

### By Severity

**Critical** (Affects multiple domains):
1. Pagination inconsistency (array vs dict wrapper)
2. No standardized error format with error codes
3. Inconsistent pagination metadata field names
4. Inconsistent data key naming

**High** (Affects usability):
1. Missing request IDs and correlation tracking
2. No standard timestamp in responses
3. Endpoint path inconsistency
4. Missing total count in array responses

**Medium** (Affects maintainability):
1. Response model inconsistency (dict vs Pydantic)
2. Advanced search using POST instead of GET
3. Some endpoints return `ok: true` unnecessarily
4. Inconsistent error message structure

---

## Affected Endpoints (Sample)

### Pagination Issues (60+ endpoints):
- All endpoints in: `catalog.py`, `staff.py`, `learning.py`, `circulation.py`
- Custom solutions: `indie_catalog.py`, `indie_lending.py`, `reading.py`

### Error Format Inconsistencies:
- All 60+ endpoints (no dedicated error schemas)

### Endpoint Path Issues:
- `catalog.py`: 14 endpoints with inconsistent paths
- `staff.py`: Prefix inconsistency (`/staff` vs others)
- `circulation.py`: Sub-resource inconsistency
- `learning.py`: Mixed singular/plural nouns

---

## Recommendations Summary

1. **Define standard response wrapper** (PaginatedResponse, ErrorResponse)
2. **Create pagination schema** (page, per_page, total, has_next, etc.)
3. **Implement error factory** with error codes and structured messages
4. **Standardize endpoint naming** (resource-based, consistent verbs)
5. **Add request/correlation tracking** (request_id in all responses)
6. **Version migration** (v2 with new standards, backwards compat in v1)
7. **Document standards** (API design guidelines)
8. **Create reusable utilities** (response builders, pagination helpers)

---

## Next Steps

1. Design standard schemas (PR #AUDIT-001)
2. Implement base response builders (PR #AUDIT-002)
3. Create migration guide for v1 endpoints (PR #AUDIT-003)
4. Plan v2 API with full standards (PR #AUDIT-004)
5. Document design guidelines (PR #AUDIT-005)

---

**Prepared by**: API Standardization Task Force
**Action Required**: Executive review and approval for v2 roadmap
