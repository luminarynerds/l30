# LSC API v1 Design Guidelines

**Version:** 1.0
**Last Updated:** 2026-01-28
**Status:** Approved for Implementation

This document establishes standards for all API endpoints in LSC v1 and provides migration guidance for endpoints created before these standards were adopted.

---

## 1. Response Format Standards

### 1.1 List Endpoints (Paginated Collections)

All GET endpoints that return collections MUST use the standard paginated response format.

#### Standard Response Format

```json
{
  "data": [
    { "id": 1, "title": "Item 1", ... },
    { "id": 2, "title": "Item 2", ... }
  ],
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total": 100,
    "total_pages": 5,
    "has_next": true,
    "has_previous": false
  }
}
```

#### Implementation

```python
from core.response_utils import paginated_response

@router.get("/items")
async def list_items(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=500),
    db: AsyncSession = Depends(get_db),
):
    """List all items with pagination."""
    # Get total count
    total_result = await db.execute(select(func.count()).select_from(Item))
    total = total_result.scalar() or 0

    # Get paginated items
    offset = (page - 1) * per_page
    result = await db.execute(
        select(Item).offset(offset).limit(per_page)
    )
    items = result.scalars().all()

    return paginated_response(items, total, page, per_page)
```

#### Pagination Parameters

**Standard Query Parameters:**
- `page` (integer, default: 1, min: 1) - Current page number (1-indexed)
- `per_page` (integer, default: 20, min: 1, max: 500) - Items per page

**Do NOT use:**
- `limit`/`offset` for offset-based pagination in new endpoints
- `skip` as alternative to offset
- Different parameter names across endpoints

#### Pagination Metadata

All paginated responses MUST include:
- `page` - Current page number
- `per_page` - Items per page
- `total` - Total items across all pages
- `total_pages` - Calculated total pages
- `has_next` - Boolean indicating if next page exists
- `has_previous` - Boolean indicating if previous page exists

**Benefits:**
- Clients can calculate "Page X of Y"
- Clients know if there are more results without calculation
- Consistent across all endpoints
- Enables proper pagination UI implementation

### 1.2 Single Item Operations (Create, Update, Read)

Single resource operations return the resource directly (not wrapped).

#### GET Single Item

```json
{
  "id": 123,
  "title": "Item Title",
  "created_at": "2026-01-28T10:30:45Z"
}
```

#### POST Create

Returns the created resource with appropriate status code.

```python
@router.post("/items", status_code=201)
async def create_item(
    item_in: ItemCreate,
    db: AsyncSession = Depends(get_db),
):
    """Create a new item."""
    item = Item(**item_in.model_dump())
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return item
```

**Status Code:** 201 Created

#### PUT/PATCH Update

Returns the updated resource.

```python
@router.put("/items/{item_id}")
async def update_item(
    item_id: int,
    item_in: ItemUpdate,
    db: AsyncSession = Depends(get_db),
):
    """Update an item."""
    item = await get_or_raise_not_found(db, Item, item_id)

    update_data = item_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(item, field, value)

    await db.commit()
    await db.refresh(item)
    return item
```

**Status Code:** 200 OK

### 1.3 Delete Operations

DELETE endpoints return a simple success message.

```json
{
  "message": "Item deleted successfully",
  "status_code": 200,
  "timestamp": "2026-01-28T10:30:45.123000+00:00"
}
```

#### Implementation

```python
from core.response_utils import message_response

@router.delete("/items/{item_id}")
async def delete_item(
    item_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Delete an item."""
    item = await get_or_raise_not_found(db, Item, item_id)
    await db.delete(item)
    await db.commit()
    return message_response("Item deleted successfully")
```

**Status Code:** 200 OK

---

## 2. Error Response Standards

All errors use the standard error response format.

### Standard Error Format

```json
{
  "error": {
    "type": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "code": "VALIDATION_FAILED",
    "status_code": 400,
    "request_id": "req_550e8400_e29b_41d4_a716",
    "timestamp": "2026-01-28T10:30:45.123000+00:00",
    "details": [
      {
        "field": "email",
        "message": "Invalid email format",
        "code": "INVALID_FORMAT"
      }
    ]
  }
}
```

### Error Types

| Type | Status | Code | Description |
|------|--------|------|-------------|
| `VALIDATION_ERROR` | 400 | `VALIDATION_FAILED` | Request validation failed |
| `NOT_FOUND` | 404 | `{RESOURCE}_NOT_FOUND` | Resource not found |
| `UNAUTHORIZED` | 401 | `UNAUTHORIZED` | Authentication required |
| `FORBIDDEN` | 403 | `FORBIDDEN` | Permission denied |
| `CONFLICT` | 409 | `{SPECIFIC_CODE}` | Resource conflict (e.g., duplicate) |
| `RATE_LIMIT` | 429 | `RATE_LIMIT_EXCEEDED` | Rate limit exceeded |
| `SERVER_ERROR` | 500 | `INTERNAL_SERVER_ERROR` | Server error |

### Implementation

```python
from core.response_utils import (
    raise_not_found,
    raise_bad_request,
    raise_forbidden,
    raise_conflict,
)

@router.get("/items/{item_id}")
async def get_item(item_id: int, db: AsyncSession = Depends(get_db)):
    """Get an item by ID."""
    result = await db.execute(select(Item).where(Item.id == item_id))
    item = result.scalar_one_or_none()

    if not item:
        raise_not_found("Item")

    if not user_can_access(item):
        raise_forbidden("You don't have permission to access this item")

    return item
```

### Validation Errors

For validation errors with field details:

```python
from core.response_utils import validation_error_response

@router.post("/items")
async def create_item(item_in: ItemCreate):
    """Create an item."""
    errors = {}

    if not item_in.title:
        errors["title"] = "Title is required"

    if not item_in.description:
        errors["description"] = "Description is required"

    if errors:
        response = validation_error_response(
            "Item validation failed",
            errors
        )
        raise HTTPException(
            status_code=400,
            detail=response.model_dump()
        )

    # ... create item
```

---

## 3. Endpoint Naming Conventions

### 3.1 Resource Path Structure

**Standard Pattern:**
```
/[resource_collection]/{id}/[sub-resource_collection]/{sub_id}/[action]
```

**Examples:**
```
GET    /items                    # List items
GET    /items/123                # Get item 123
POST   /items                    # Create item
PUT    /items/123                # Update item 123
DELETE /items/123                # Delete item 123
GET    /items/123/comments       # List item's comments
POST   /items/123/comments       # Create comment on item
DELETE /items/123/comments/456   # Delete comment
```

### 3.2 Use Nouns, Not Verbs

**Correct:**
```
POST   /items              # Create new item
DELETE /items/123          # Delete item
POST   /items/123/restore  # EXCEPTION: action verb when no HTTP method fits
```

**Incorrect:**
```
GET    /getItems           # Use GET /items instead
POST   /createItem         # Use POST /items instead
POST   /deleteItem         # Use DELETE /items/{id} instead
```

### 3.3 Collection vs. Resource Naming

**Collections (plural):**
```
GET    /patrons
POST   /patrons
GET    /checkouts
```

**Individual Resources (by ID):**
```
GET    /patrons/123
PUT    /patrons/123
DELETE /patrons/123
```

### 3.4 Sub-resources and Actions

**Sub-resource Collections:**
```
GET    /users/123/checkouts          # List user's checkouts
POST   /users/123/checkouts          # Create checkout for user
GET    /items/123/holds              # List holds on item
```

**Actions (exceptions to noun rule):**
```
POST   /items/123/restore            # Action: restore item
POST   /checkouts/123/renew           # Action: renew checkout
POST   /holds/process-expired         # Action: process expired holds (staff)
```

When to use action verbs:
- No HTTP method clearly represents the operation
- The operation modifies state in a non-standard way
- The operation is asynchronous/background job

### 3.5 Special Cases and Conventions

**Current User Resource:**
```
GET    /users/me                # Current user (don't use /users/current)
```

**Search Endpoints:**
```
GET    /items?q=search_query    # Use query parameters, not /search
GET    /items?page=1&per_page=20
```

**Export/Download:**
```
GET    /items/123/export?format=pdf     # Query param for format
GET    /items/export/csv                # Alternative: format in path
```

**Batch Operations:**
```
POST   /items/bulk-delete       # Bulk operation with action name
POST   /items/bulk-update       # Usually POST with body specifying items
```

---

## 4. Query Parameter Conventions

### 4.1 Pagination Parameters

**Standard:**
```
GET /items?page=1&per_page=20
```

**Required in ALL list endpoints:**
- `page` - default: 1, min: 1
- `per_page` - default: 20, min: 1, max: 500

### 4.2 Filtering Parameters

**Case-insensitive naming:**
```
GET /items?status=available
GET /items?type=book
GET /items?created_after=2026-01-01
```

**Do NOT include underscores** in filter names that don't exist in JSON:
```
# Correct
GET /items?item_type=book      # JSON field: item_type

# Incorrect
GET /items?itemType=book       # Use snake_case in URLs, not camelCase
```

### 4.3 Search Parameters

```
GET /items?q=search+term       # Search query (short param name)
GET /items?search=term         # Alternative (more explicit)
```

Use `q` for simple search, `search` for complex search interfaces.

### 4.4 Sorting Parameters

```
GET /items?sort=created_at     # Ascending
GET /items?sort=-created_at    # Descending (prefix with -)
GET /items?sort=-created_at,name    # Multiple sort fields
```

Or use explicit direction:
```
GET /items?sort_by=created_at&sort_order=desc
```

### 4.5 Field Selection (Sparse Fields)

Not recommended for v1, but document the standard:
```
GET /items?fields=id,title,author    # JSON:API style
```

---

## 5. HTTP Status Codes

Use appropriate status codes consistently:

| Code | Meaning | Usage |
|------|---------|-------|
| **2xx Success** |
| 200 | OK | GET, PUT, DELETE success |
| 201 | Created | POST success (resource created) |
| 202 | Accepted | Async operation accepted |
| 204 | No Content | DELETE (optional, use 200 instead) |
| **4xx Client Error** |
| 400 | Bad Request | Validation error, invalid params |
| 401 | Unauthorized | Missing/invalid authentication |
| 403 | Forbidden | Authenticated but no permission |
| 404 | Not Found | Resource not found |
| 409 | Conflict | Resource conflict (e.g., duplicate) |
| 422 | Unprocessable Entity | Semantic error (validation failed) |
| **5xx Server Error** |
| 500 | Internal Server Error | Unhandled server error |
| 503 | Service Unavailable | Service down/maintenance |

### Best Practices

- Use 400 for general validation errors
- Use 401 for missing authentication credentials
- Use 403 for permission denied (after authentication)
- Use 404 for not found (not 400)
- Use 409 for conflicts like duplicate email
- Use 422 for semantic validation errors (Pydantic validation)

---

## 6. Authentication & Authorization

### 6.1 Authentication

All endpoints requiring authentication should use:
- Bearer token (OAuth 2.0)
- Passed in `Authorization` header
- Format: `Authorization: Bearer <token>`

```python
from .auth import get_current_user

@router.get("/items/my-items")
async def get_my_items(current_user: User = Depends(get_current_user)):
    """Get current user's items."""
    ...
```

### 6.2 Authorization

Use dependency functions for role-based access:

```python
from .dependencies import require_staff, require_admin

@router.post("/items")
async def create_item(
    item_in: ItemCreate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Create item (staff only)."""
    ...

@router.get("/reports")
async def get_reports(
    admin_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Get reports (admin only)."""
    ...
```

---

## 7. Request/Response Formats

### 7.1 JSON Format

All requests and responses use JSON.

```
Content-Type: application/json
```

### 7.2 Datetime Formats

Use ISO 8601 format with timezone:
```json
"created_at": "2026-01-28T10:30:45.123000+00:00"
```

Or with Z suffix for UTC:
```json
"created_at": "2026-01-28T10:30:45.123Z"
```

### 7.3 Decimal/Currency

Use strings for monetary amounts:
```json
{
  "amount": "99.99",
  "currency": "USD"
}
```

Or use decimal (not float):
```python
from decimal import Decimal
from pydantic import BaseModel

class Price(BaseModel):
    amount: Decimal
    currency: str
```

### 7.4 Null Values

- Include `null` for optional fields that are not set
- Do NOT omit fields with null
- Clients should handle null gracefully

```json
{
  "id": 123,
  "title": "Item",
  "description": null,
  "phone": null
}
```

---

## 8. Documentation Standards

### 8.1 Endpoint Documentation

Every endpoint MUST include:

```python
@router.get("/items/{item_id}", response_model=Item)
async def get_item(
    item_id: int = Path(..., gt=0, description="Item ID"),
    db: AsyncSession = Depends(get_db),
):
    """
    Get a specific item by ID.

    Returns the full item details including all metadata.

    Args:
        item_id: The ID of the item to retrieve

    Returns:
        Item: The requested item

    Raises:
        HTTPException: 404 if item not found
        HTTPException: 403 if user lacks permission

    Example:
        GET /items/123 returns:
        {
            "id": 123,
            "title": "Item Title",
            ...
        }
    """
    ...
```

### 8.2 Parameter Documentation

All parameters should have descriptions:

```python
@router.get("/items")
async def list_items(
    page: int = Query(1, ge=1, description="Page number (1-indexed)"),
    per_page: int = Query(20, ge=1, le=500, description="Items per page"),
    status: str = Query(None, description="Filter by status (active, inactive)"),
):
    ...
```

### 8.3 Schema Documentation

All Pydantic models should document fields:

```python
class Item(BaseModel):
    """Catalog item with metadata."""

    id: int = Field(..., description="Unique item identifier")
    title: str = Field(..., min_length=1, max_length=500, description="Item title")
    created_at: datetime = Field(..., description="When item was created")

    class Config:
        json_schema_extra = {
            "example": {
                "id": 123,
                "title": "Example Item",
                "created_at": "2026-01-28T10:30:45Z"
            }
        }
```

---

## 9. Versioning Strategy

### 9.1 Current Status: v1

All endpoints are currently in `/api/v1/`

### 9.2 When to Create v2

Create a new API version only when:
- Multiple breaking changes accumulate (3+)
- Unable to add feature to v1 without breaking change
- Major architectural shift (e.g., response format)

### 9.3 Breaking Change Definition

Breaking changes include:
- Removing/renaming response fields
- Changing response status codes
- Changing pagination format
- Removing endpoint entirely
- Changing required query parameters

### 9.4 Deprecation Process

When deprecating an endpoint:

1. **Add Deprecation Header**
   ```python
   response.headers["Deprecation"] = "true"
   response.headers["Sunset"] = "Sun, 28 Jul 2026 23:59:59 GMT"
   response.headers["Link"] = "</api/v2/items>; rel=\"successor-version\""
   ```

2. **Document Migration**
   - Add migration guide to API documentation
   - Show old and new endpoint side-by-side
   - Explain benefits of migration

3. **Support Timeline**
   - Deprecation: 3 months notice
   - Support: 6 months after deprecation
   - Sunset: Remove after 6 months

---

## 10. Implementation Checklist

Use this checklist when implementing new endpoints:

- [ ] Response format uses standard patterns (paginated, single item, or message)
- [ ] All pagination uses `page`/`per_page` parameters
- [ ] All error responses use standard error format
- [ ] HTTP status codes are correct (201 for CREATE, 200 for GET/PUT/DELETE)
- [ ] Endpoint naming follows noun-based convention
- [ ] Query parameters use snake_case
- [ ] All parameters have descriptions in docstring or Field
- [ ] Endpoint has comprehensive docstring with example
- [ ] Authentication/authorization is properly implemented
- [ ] Datetime fields use ISO 8601 format
- [ ] Decimal/currency fields use string type
- [ ] Test coverage for both success and error cases
- [ ] OpenAPI documentation is accurate and complete
- [ ] Rate limiting is applied (if needed)
- [ ] Input validation catches invalid data early

---

## 11. Migration Guide: Old to New Standards

### 11.1 Migrating List Endpoints

**Before (Non-standard):**
```python
@router.get("/items")
async def list_items(limit: int = 50, offset: int = 0):
    items = db.query(Item).limit(limit).offset(offset).all()
    return {"items": items}
```

**After (Standard):**
```python
from core.response_utils import paginated_response

@router.get("/items")
async def list_items(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=500),
    db: AsyncSession = Depends(get_db),
):
    total_result = await db.execute(select(func.count()).select_from(Item))
    total = total_result.scalar() or 0

    offset = (page - 1) * per_page
    result = await db.execute(select(Item).offset(offset).limit(per_page))
    items = result.scalars().all()

    return paginated_response(items, total, page, per_page)
```

### 11.2 Migrating Error Responses

**Before (Inconsistent):**
```python
raise HTTPException(status_code=404, detail="Not found")
```

**After (Standard):**
```python
from core.response_utils import raise_not_found

if not item:
    raise_not_found("Item")
```

### 11.3 Migrating Response Wrapping

**Before (Inconsistent):**
```python
return {"ok": True, "data": item}
```

**After (Standard):**
```python
return item  # Single items return directly
```

---

## 12. Common Patterns

### 12.1 CRUD Endpoints

```python
from core.response_utils import paginated_response, message_response, raise_not_found

@router.get("/items")
async def list_items(page: int = 1, per_page: int = 20, db: AsyncSession = Depends(get_db)):
    """List all items with pagination."""
    total_result = await db.execute(select(func.count()).select_from(Item))
    total = total_result.scalar() or 0

    offset = (page - 1) * per_page
    result = await db.execute(select(Item).offset(offset).limit(per_page))
    items = result.scalars().all()

    return paginated_response(items, total, page, per_page)


@router.get("/items/{item_id}")
async def get_item(item_id: int, db: AsyncSession = Depends(get_db)):
    """Get a specific item."""
    result = await db.execute(select(Item).where(Item.id == item_id))
    item = result.scalar_one_or_none()

    if not item:
        raise_not_found("Item")

    return item


@router.post("/items", status_code=201)
async def create_item(item_in: ItemCreate, db: AsyncSession = Depends(get_db)):
    """Create a new item."""
    item = Item(**item_in.model_dump())
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return item


@router.put("/items/{item_id}")
async def update_item(
    item_id: int,
    item_in: ItemUpdate,
    db: AsyncSession = Depends(get_db),
):
    """Update an item."""
    result = await db.execute(select(Item).where(Item.id == item_id))
    item = result.scalar_one_or_none()

    if not item:
        raise_not_found("Item")

    update_data = item_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(item, field, value)

    await db.commit()
    await db.refresh(item)
    return item


@router.delete("/items/{item_id}")
async def delete_item(item_id: int, db: AsyncSession = Depends(get_db)):
    """Delete an item."""
    result = await db.execute(select(Item).where(Item.id == item_id))
    item = result.scalar_one_or_none()

    if not item:
        raise_not_found("Item")

    await db.delete(item)
    await db.commit()

    return message_response("Item deleted successfully")
```

---

## 13. Review and Approval

This API design guideline document is approved for implementation across all LSC API v1 endpoints.

**Approval Date:** 2026-01-28
**Approved By:** [Engineering Lead]
**Next Review:** 2026-04-28 (quarterly)

---

## 14. Questions & Support

For questions or clarifications about these guidelines:
1. Check the examples in this document
2. Review reference implementations in existing endpoints
3. Ask in the development channel
4. Create an issue on the backend repository

