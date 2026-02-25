# Phase 2b Consolidation Migration Guide

## Quick Start: Using the New Utilities

### 1. Error Handling Decorator

Instead of:
```python
try:
    result = await service.call()
    return result
except HTTPException:
    raise
except Exception as e:
    logger.error(f"Operation failed: {e}")
    raise HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail="Internal server error"
    )
```

Simply use:
```python
from core.service_error_handler import handle_service_errors

@router.post("/items")
@handle_service_errors("Failed to create item")
async def create_item(data: ItemCreate):
    return await service.create_item(data)
```

**Decorator Order**: Always place `@handle_service_errors()` BELOW the route decorator:
```python
@router.post("/items")                    # Route decorator FIRST
@handle_service_errors("...")             # Error handler SECOND
async def create_item(...):
    ...
```

**Parameters**:
- `message` (optional): Custom error message for generic exceptions
- `status_code` (optional): Override HTTP status code (default: 500)
- `log_level` (optional): Log level for errors - "debug", "info", "warning", "error" (default: "error")

---

### 2. Pagination Parameters

Instead of:
```python
async def list_items(
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(20, ge=1, le=100, description="Items per page"),
    db: AsyncSession = Depends(get_db),
):
    offset = (page - 1) * per_page
    query = query.offset(offset).limit(per_page)
```

Simply use:
```python
from core.pagination import PaginationParams

async def list_items(
    pagination: PaginationParams = Depends(),
    db: AsyncSession = Depends(get_db),
):
    query = query.offset(pagination.offset).limit(pagination.limit)
```

**Properties**:
- `pagination.page` - Current page number (1-indexed)
- `pagination.page_size` - Items per page
- `pagination.offset` - Calculated offset for database queries
- `pagination.limit` - Alias for page_size

**Query Parameters** (automatically extracted):
- `page=1` - Page number (default: 1, minimum: 1)
- `page_size=20` - Items per page (default: 20, maximum: 100)

**Example API Calls**:
```bash
# Get first page (default)
GET /api/items

# Get page 2 with 50 items per page
GET /api/items?page=2&page_size=50

# Get page 3 with default page size
GET /api/items?page=3
```

---

### 3. Validation Service

Instead of scattered validation:
```python
# In each endpoint/service
if not email or "@" not in email:
    raise HTTPException(400, "Invalid email")

if len(password) < 8:
    raise HTTPException(400, "Password too short")

# Check user exists
user = await db.execute(select(User).where(User.id == user_id))
if not user.scalar_one_or_none():
    raise HTTPException(404, "User not found")
```

Centralize with:
```python
from services.validation_service import validation_service

# Field validation
email = validation_service.validate_email(email)  # Returns normalized email
validation_service.validate_password(password)    # Raises HTTPException if invalid

# Entity checks
user = await validation_service.check_user_exists(user_id, db)
item = await validation_service.check_catalog_item_exists(item_id, db)
```

**Validation Methods**:

**Field Validators**:
```python
# Email
email = validation_service.validate_email("user@example.com")
# Returns: "user@example.com" (lowercase)
# Raises: HTTPException(400) if invalid

# Password (requires: uppercase, lowercase, digit, special char, 8+ chars)
validation_service.validate_password(password)
# Custom requirements:
validation_service.validate_password(
    password,
    min_length=10,
    require_uppercase=True,
    require_lowercase=True,
    require_digit=True,
    require_special=True,
)

# Name (2-100 chars, alphanumeric + spaces/hyphens/apostrophes)
name = validation_service.validate_name("John Smith")
# Custom field name:
validation_service.validate_name(name, field_name="first_name")

# Slug (URL-friendly, lowercase, alphanumeric + hyphens/underscores)
slug = validation_service.validate_slug("my-slug")

# URL
url = validation_service.validate_url("https://example.com")

# Non-empty string with optional length limits
text = validation_service.validate_non_empty_string(
    value,
    field_name="description",
    max_length=500,
    min_length=10
)
```

**Range & Enum Validators**:
```python
# Numeric range
quantity = validation_service.validate_range(
    value=10,
    min_val=1,
    max_val=100,
    field_name="quantity"
)

# Enum value
from models.catalog import ItemStatus
status = validation_service.validate_enum(
    value="AVAILABLE",
    enum_class=ItemStatus,
    field_name="status"
)

# Positive integer
count = validation_service.validate_positive_integer(
    value=5,
    field_name="item_count",
    allow_zero=False
)
```

**Entity Existence Checks**:
```python
# Check user exists
user = await validation_service.check_user_exists(user_id, db)
# Raises HTTPException(404) if not found

# Check user exists by email
user = await validation_service.check_user_by_email_exists(email, db)
# Raises HTTPException(404) if not found

# Check catalog item exists
item = await validation_service.check_catalog_item_exists(item_id, db)
# Raises HTTPException(404) if not found

# Generic entity check
from models.event import Event
event = await validation_service.check_entity_exists(
    model=Event,
    entity_id=event_id,
    db=db,
    id_field="id",
    entity_name="Event"
)
# Raises HTTPException(404) if not found

# Check without raising (optional)
user = await validation_service.check_user_exists(
    user_id, db, raise_on_missing=False
)
# Returns User or None
```

**Status Validation**:
```python
# Validate status transitions
allowed_transitions = {
    "PENDING": ["APPROVED", "REJECTED"],
    "APPROVED": ["ARCHIVED"],
    "REJECTED": ["PENDING"],
    "ARCHIVED": ["PENDING"],
}

validation_service.validate_status_transition(
    current_status="PENDING",
    new_status="APPROVED",
    allowed_transitions=allowed_transitions,
    status_name="application_status"
)
# Raises HTTPException(400) if transition not allowed
```

---

### 4. Error Response Helpers

Instead of:
```python
raise HTTPException(400, detail="Invalid email")
raise HTTPException(404, detail="User not found")
raise HTTPException(409, detail="Email already exists")
raise HTTPException(500, detail="Database error")
```

Use standardized helpers:
```python
from core.error_responses import (
    validation_error,
    auth_error,
    not_found_error,
    conflict_error,
    server_error,
    forbidden_error,
)

# Validation error (400)
raise validation_error("email", "Invalid format", code="INVALID_EMAIL")

# Authentication error (401)
raise auth_error("Invalid credentials", code="INVALID_CREDENTIALS")

# Forbidden error (403)
raise forbidden_error("Admin access required", code="INSUFFICIENT_PERMS")

# Not found error (404)
raise not_found_error("User", "user_id=123", code="USER_NOT_FOUND")

# Conflict error (409)
raise conflict_error("Email already registered", code="EMAIL_EXISTS")

# Server error (500)
raise server_error("Database connection failed", code="DB_ERROR")
```

**All Error Helpers**:
```python
# 400 Bad Request
raise validation_error(
    field="email",           # Optional
    message="Invalid format",
    code="INVALID_EMAIL"     # Optional
)

# 401 Unauthorized
raise auth_error(
    message="Invalid credentials",
    code="INVALID_CREDS"
)
# Includes WWW-Authenticate header

# 403 Forbidden
raise forbidden_error(
    message="Insufficient permissions",
    code="INSUFFICIENT_PERMS"
)

# 404 Not Found
raise not_found_error(
    resource="User",
    identifier="user_id=123",  # Optional
    code="USER_NOT_FOUND"
)

# 409 Conflict
raise conflict_error(
    message="Email already registered",
    code="EMAIL_EXISTS"
)

# 410 Gone (permanently deleted)
raise gone_error(
    resource="User",
    code="USER_DELETED"
)

# 422 Unprocessable Entity
raise unprocessable_entity_error(
    field="status",
    message="Invalid status transition",
    code="INVALID_TRANSITION"
)

# 429 Too Many Requests
raise rate_limit_error(retry_after=60)

# 503 Service Unavailable
raise service_unavailable_error(service="PostgreSQL")
```

**ErrorResponse Builder** (for complex errors):
```python
from core.error_responses import ErrorResponse

error = ErrorResponse("Validation failed", code="VALIDATION_ERROR")
error.add_field("email", "Must be unique")
error.add_field("password", "Too weak")
error.add_field("age", "Must be 18+")

raise error.to_exception(status.HTTP_422_UNPROCESSABLE_ENTITY)

# Response:
# {
#   "detail": {
#     "message": "Validation failed",
#     "code": "VALIDATION_ERROR",
#     "fields": {
#       "email": "Must be unique",
#       "password": "Too weak",
#       "age": "Must be 18+"
#     }
#   }
# }
```

**Batch Operation Errors**:
```python
from core.error_responses import batch_error

raise batch_error(
    total=10,
    successful=8,
    failed=2,
    errors=[
        "Item 3: Not found",
        "Item 7: Access denied"
    ]
)

# Response (207 Multi-Status):
# {
#   "detail": {
#     "message": "Batch operation completed with errors",
#     "total": 10,
#     "successful": 8,
#     "failed": 2,
#     "errors": [...]
#   }
# }
```

---

## Real-World Examples

### Example 1: Complete Endpoint Refactoring

**BEFORE**:
```python
@router.post("/users", response_model=UserResponse, status_code=201)
async def create_user(
    data: UserCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new user."""
    # Manual email validation
    if not data.email or "@" not in data.email:
        raise HTTPException(
            status_code=400,
            detail="Invalid email address"
        )

    # Manual password validation
    if len(data.password) < 8:
        raise HTTPException(
            status_code=400,
            detail="Password must be at least 8 characters"
        )

    # Check if user exists
    try:
        result = await db.execute(
            select(User).where(User.email == data.email.lower())
        )
        if result.scalar_one_or_none():
            raise HTTPException(
                status_code=409,
                detail="Email already registered"
            )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Database error: {e}")
        raise HTTPException(
            status_code=500,
            detail="Internal server error"
        )

    # Create user
    try:
        user = User(
            email=data.email.lower(),
            full_name=data.full_name,
            password_hash=hash_password(data.password),
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)
        return UserResponse.from_orm(user)
    except Exception as e:
        await db.rollback()
        logger.error(f"Failed to create user: {e}")
        raise HTTPException(
            status_code=500,
            detail="Failed to create user"
        )
```

**AFTER**:
```python
from services.validation_service import validation_service
from core.error_responses import conflict_error
from core.service_error_handler import handle_service_errors

@router.post("/users", response_model=UserResponse, status_code=201)
@handle_service_errors("Failed to create user")
async def create_user(
    data: UserCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new user."""
    # Validate inputs
    email = validation_service.validate_email(data.email)
    validation_service.validate_password(data.password)
    full_name = validation_service.validate_name(data.full_name)

    # Check email uniqueness
    existing = await validation_service.check_user_by_email_exists(
        email, db, raise_on_missing=False
    )
    if existing:
        raise conflict_error("Email already registered", code="EMAIL_EXISTS")

    # Create user
    user = User(
        email=email,
        full_name=full_name,
        password_hash=hash_password(data.password),
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return UserResponse.from_orm(user)
```

**Changes**:
- ✅ Removed 45 lines of manual validation and error handling
- ✅ Centralized validation logic
- ✅ Consistent error responses
- ✅ Cleaner, more readable code
- ✅ Automatic error logging

### Example 2: List Endpoint with Pagination

**BEFORE**:
```python
@router.get("/items", response_model=List[ItemResponse])
async def list_items(
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(20, ge=1, le=100, description="Items per page"),
    category: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
):
    """List items with pagination."""
    # Manual offset calculation
    offset = (page - 1) * per_page

    # Build query
    query = select(Item)
    if category:
        query = query.where(Item.category == category)

    # Execute with manual pagination
    result = await db.execute(
        query.order_by(Item.created_at.desc())
        .offset(offset)
        .limit(per_page)
    )

    try:
        items = result.scalars().all()
        return [ItemResponse.from_orm(item) for item in items]
    except Exception as e:
        logger.error(f"Failed to fetch items: {e}")
        raise HTTPException(
            status_code=500,
            detail="Failed to retrieve items"
        )
```

**AFTER**:
```python
from core.pagination import PaginationParams
from core.service_error_handler import handle_service_errors

@router.get("/items", response_model=List[ItemResponse])
@handle_service_errors("Failed to retrieve items")
async def list_items(
    pagination: PaginationParams = Depends(),
    category: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
):
    """List items with pagination."""
    query = select(Item)
    if category:
        query = query.where(Item.category == category)

    result = await db.execute(
        query.order_by(Item.created_at.desc())
        .offset(pagination.offset)
        .limit(pagination.limit)
    )

    items = result.scalars().all()
    return [ItemResponse.from_orm(item) for item in items]
```

**Changes**:
- ✅ Removed 2 Query parameters
- ✅ Removed manual offset calculation
- ✅ Removed try-catch block
- ✅ 15 fewer lines
- ✅ Consistent pagination across API

### Example 3: Status Transition Validation

**BEFORE**:
```python
if current_status == "PENDING" and new_status not in ["APPROVED", "REJECTED"]:
    raise HTTPException(
        status_code=400,
        detail=f"Cannot transition from {current_status} to {new_status}"
    )
elif current_status == "APPROVED" and new_status not in ["ARCHIVED"]:
    raise HTTPException(
        status_code=400,
        detail=f"Cannot transition from {current_status} to {new_status}"
    )
elif current_status == "REJECTED" and new_status not in ["PENDING"]:
    raise HTTPException(
        status_code=400,
        detail=f"Cannot transition from {current_status} to {new_status}"
    )
# ... more conditions ...
```

**AFTER**:
```python
from services.validation_service import validation_service

ALLOWED_TRANSITIONS = {
    "PENDING": ["APPROVED", "REJECTED"],
    "APPROVED": ["ARCHIVED"],
    "REJECTED": ["PENDING"],
    "ARCHIVED": ["PENDING"],
}

validation_service.validate_status_transition(
    current_status=current_status,
    new_status=new_status,
    allowed_transitions=ALLOWED_TRANSITIONS,
    status_name="status"
)
```

**Changes**:
- ✅ Removed 15+ lines of conditional logic
- ✅ Clear, maintainable transition rules
- ✅ Better error messages
- ✅ Reusable across application

---

## Migration Checklist

### For Each Endpoint:

- [ ] **Step 1: Add Imports**
  ```python
  from core.service_error_handler import handle_service_errors
  from core.pagination import PaginationParams
  from core.error_responses import validation_error, not_found_error
  from services.validation_service import validation_service
  ```

- [ ] **Step 2: Add Error Handling Decorator**
  ```python
  @router.get("/endpoint")
  @handle_service_errors("Custom error message")
  async def endpoint(...):
  ```

- [ ] **Step 3: Replace Pagination Parameters**
  ```python
  # Remove:
  page: int = Query(1, ge=1),
  per_page: int = Query(20, ge=1, le=100),

  # Add:
  pagination: PaginationParams = Depends(),
  ```

- [ ] **Step 4: Update Pagination Usage**
  ```python
  # Replace: offset = (page - 1) * per_page
  # With: pagination.offset and pagination.limit
  ```

- [ ] **Step 5: Replace Validation Logic**
  ```python
  # Replace manual validation with validation_service calls
  ```

- [ ] **Step 6: Remove Try-Catch Blocks**
  ```python
  # Remove manual error handling (handled by decorator)
  ```

- [ ] **Step 7: Use Error Response Helpers**
  ```python
  # Replace: HTTPException(400, detail="...")
  # With: validation_error(...) or other helpers
  ```

- [ ] **Step 8: Test**
  ```bash
  # Run endpoint tests
  pytest tests/api/v1/test_endpoint.py
  ```

---

## Common Patterns

### Pattern 1: Create Endpoint
```python
@router.post("/items", status_code=201)
@handle_service_errors("Failed to create item")
async def create_item(
    data: ItemCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Validate inputs
    name = validation_service.validate_non_empty_string(data.name, "name")

    # Create and commit
    item = Item(name=name, user_id=current_user.id)
    db.add(item)
    await db.commit()
    await db.refresh(item)

    return ItemResponse.from_orm(item)
```

### Pattern 2: List Endpoint
```python
@router.get("/items", response_model=List[ItemResponse])
@handle_service_errors("Failed to retrieve items")
async def list_items(
    pagination: PaginationParams = Depends(),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Item)
        .where(Item.user_id == current_user.id)
        .offset(pagination.offset)
        .limit(pagination.limit)
    )
    items = result.scalars().all()
    return [ItemResponse.from_orm(item) for item in items]
```

### Pattern 3: Get Endpoint
```python
@router.get("/items/{item_id}", response_model=ItemResponse)
@handle_service_errors()
async def get_item(
    item_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    item = await validation_service.check_entity_exists(
        Item, item_id, db, entity_name="Item"
    )
    return ItemResponse.from_orm(item)
```

### Pattern 4: Update Endpoint
```python
@router.put("/items/{item_id}", response_model=ItemResponse)
@handle_service_errors("Failed to update item")
async def update_item(
    item_id: int,
    data: ItemUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    item = await validation_service.check_entity_exists(
        Item, item_id, db, entity_name="Item"
    )

    # Validate input
    if data.name:
        item.name = validation_service.validate_non_empty_string(data.name, "name")

    await db.commit()
    await db.refresh(item)
    return ItemResponse.from_orm(item)
```

### Pattern 5: Delete Endpoint
```python
@router.delete("/items/{item_id}")
@handle_service_errors("Failed to delete item")
async def delete_item(
    item_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    item = await validation_service.check_entity_exists(
        Item, item_id, db, entity_name="Item"
    )

    await db.delete(item)
    await db.commit()

    return {"status": "deleted"}
```

---

## Troubleshooting

### Issue: Decorator not catching errors
**Solution**: Ensure decorator is below route decorator:
```python
@router.post("/items")           # ✅ CORRECT ORDER
@handle_service_errors()
async def create_item(...):

# NOT:
@handle_service_errors()         # ❌ WRONG ORDER
@router.post("/items")
async def create_item(...):
```

### Issue: Pagination not working
**Solution**: Use `pagination.offset` and `pagination.limit`:
```python
# ✅ CORRECT
query = query.offset(pagination.offset).limit(pagination.limit)

# ❌ WRONG
offset = (pagination.page - 1) * pagination.page_size
query = query.offset(offset).limit(pagination.page_size)
```

### Issue: Validation returns None
**Solution**: Use `raise_on_missing=False` if null is valid:
```python
# Raises HTTPException if not found:
user = await validation_service.check_user_exists(user_id, db)

# Returns None if not found:
user = await validation_service.check_user_exists(
    user_id, db, raise_on_missing=False
)
```

### Issue: Error response format is different
**Solution**: Use error response helpers:
```python
# ✅ CORRECT
raise validation_error("email", "Invalid format")

# ❌ WRONG (inconsistent)
raise HTTPException(400, detail="Invalid email format")
```

---

## Performance Notes

1. **Error Handling Decorator**
   - Zero overhead for successful requests
   - Consistent logging for errors
   - No performance degradation

2. **Pagination**
   - Same database query performance
   - Cleaner code with no overhead
   - Automatic validation of page numbers

3. **Validation Service**
   - Single method call vs. multiple checks
   - Compiled regex patterns (cached)
   - Database lookups only when needed

4. **Error Responses**
   - No performance impact
   - Consistent response structure
   - Better error tracking

---

## Conclusion

These utilities significantly reduce boilerplate code while improving:
- ✅ Code readability
- ✅ Consistency across API
- ✅ Error handling reliability
- ✅ Validation accuracy
- ✅ Maintenance burden
- ✅ Developer experience

Target: Migrate **600+ occurrences** across **40+ files** in next phase.
