<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Error Handling Implementation Migration Guide

This guide provides step-by-step instructions for migrating existing endpoints to use the new standardized error handling system.

## Quick Reference

### Error Import Pattern

```python
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

# Import error classes
from ...core.exceptions import (
    ValidationError,
    ResourceNotFoundError,
    ForbiddenError,
    ConflictError,
    BusinessLogicError,
)
from ...core.error_codes import ErrorCode
from ...core.database import get_db
```

### Common Error Scenarios

#### 1. Resource Not Found (404)

**Before:**
```python
@router.get("/users/{user_id}")
async def get_user(user_id: int, db: AsyncSession = Depends(get_db)):
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user
```

**After:**
```python
@router.get("/users/{user_id}")
async def get_user(user_id: int, db: AsyncSession = Depends(get_db)):
    user = await db.get(User, user_id)
    if not user:
        raise ResourceNotFoundError(code=ErrorCode.USER_NOT_FOUND)
    return user
```

#### 2. Validation Error (422)

**Before:**
```python
@router.post("/users")
async def create_user(user_data: UserCreate):
    if not is_valid_email(user_data.email):
        raise HTTPException(status_code=422, detail="Invalid email")
    if len(user_data.password) < 8:
        raise HTTPException(status_code=422, detail="Password too short")
```

**After:**
```python
@router.post("/users")
async def create_user(user_data: UserCreate):
    errors = []
    if not is_valid_email(user_data.email):
        errors.append({
            "field": "email",
            "message": "Invalid email format",
            "code": "INVALID_FORMAT"
        })
    if len(user_data.password) < 8:
        errors.append({
            "field": "password",
            "message": "Password must be at least 8 characters",
            "code": "TOO_SHORT"
        })
    if errors:
        raise ValidationError(
            code=ErrorCode.VALIDATION_FAILED,
            details=errors
        )
```

#### 3. Permission Error (403)

**Before:**
```python
@router.delete("/users/{user_id}")
async def delete_user(user_id: int, current_user: User = Depends(get_current_user)):
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin only")
```

**After:**
```python
@router.delete("/users/{user_id}")
async def delete_user(user_id: int, current_user: User = Depends(get_current_user)):
    if current_user.role != UserRole.ADMIN:
        raise ForbiddenError(code=ErrorCode.ADMIN_ONLY)
```

#### 4. Conflict Error (409)

**Before:**
```python
@router.post("/users")
async def create_user(user_data: UserCreate, db: AsyncSession = Depends(get_db)):
    existing = await db.execute(select(User).where(User.email == user_data.email))
    if existing.scalar():
        raise HTTPException(status_code=409, detail="Email already exists")
```

**After:**
```python
@router.post("/users")
async def create_user(user_data: UserCreate, db: AsyncSession = Depends(get_db)):
    existing = await db.execute(select(User).where(User.email == user_data.email))
    if existing.scalar():
        raise ConflictError(code=ErrorCode.DUPLICATE_EMAIL)
```

#### 5. Business Logic Error (422)

**Before:**
```python
@router.post("/checkouts")
async def checkout_item(checkout_data: CheckoutCreate, db: AsyncSession = Depends(get_db)):
    patron = await db.get(User, checkout_data.patron_id)
    if patron.outstanding_fines > 0:
        raise HTTPException(status_code=422, detail="Cannot checkout with outstanding fines")
```

**After:**
```python
@router.post("/checkouts")
async def checkout_item(checkout_data: CheckoutCreate, db: AsyncSession = Depends(get_db)):
    patron = await db.get(User, checkout_data.patron_id)
    if patron.outstanding_fines > 0:
        raise BusinessLogicError(
            code=ErrorCode.PATRON_HAS_OUTSTANDING_FINE,
            message="Patron must pay outstanding fines before checking out items"
        )
```

## Checklist for Endpoint Migration

For each endpoint in `/opt/l30/backend/app/api/v1/`:

- [ ] Identify all `HTTPException` raises
- [ ] Replace with appropriate error class
- [ ] Add error code from `ErrorCode` enum
- [ ] Add validation details for validation errors
- [ ] Update error messages to be descriptive
- [ ] Test error scenarios with pytest
- [ ] Update endpoint docstring with error documentation

## Example: Full Endpoint Migration

### Before (catalog.py excerpt)

```python
from fastapi import APIRouter, HTTPException, status

@router.get("/items/{item_id}")
async def get_item(item_id: int, db: AsyncSession = Depends(get_db)):
    """Get a catalog item by ID."""
    item = await db.get(CatalogItem, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return item


@router.post("/items")
async def create_item(item: CatalogItemCreate, db: AsyncSession = Depends(get_db)):
    """Create a new catalog item."""
    # Check for duplicate ISBN
    existing = await db.execute(
        select(CatalogItem).where(CatalogItem.isbn == item.isbn)
    )
    if existing.scalar():
        raise HTTPException(status_code=409, detail="ISBN already exists")

    # Validate item data
    if not item.title or len(item.title) > 255:
        raise HTTPException(status_code=422, detail="Invalid title")

    db_item = CatalogItem(**item.dict())
    db.add(db_item)
    await db.commit()
    return db_item
```

### After (catalog.py excerpt)

```python
from fastapi import APIRouter
from ...core.exceptions import (
    ValidationError,
    ResourceNotFoundError,
    ConflictError,
)
from ...core.error_codes import ErrorCode

@router.get("/items/{item_id}")
async def get_item(item_id: int, db: AsyncSession = Depends(get_db)):
    """
    Get a catalog item by ID.

    Args:
        item_id: The unique identifier of the catalog item
        db: Database session

    Returns:
        CatalogItemResponse: The requested catalog item

    Raises:
        ResourceNotFoundError (404): Catalog item not found
    """
    item = await db.get(CatalogItem, item_id)
    if not item:
        raise ResourceNotFoundError(code=ErrorCode.CATALOG_ITEM_NOT_FOUND)
    return item


@router.post("/items")
async def create_item(item: CatalogItemCreate, db: AsyncSession = Depends(get_db)):
    """
    Create a new catalog item.

    Args:
        item: Catalog item data
        db: Database session

    Returns:
        CatalogItemResponse: The newly created catalog item

    Raises:
        ValidationError (422): Invalid catalog item data
        ConflictError (409): ISBN already exists in catalog
    """
    # Validate item data
    errors = []
    if not item.title or len(item.title) > 255:
        errors.append({
            "field": "title",
            "message": "Title must be 1-255 characters",
            "code": "INVALID_LENGTH"
        })

    if errors:
        raise ValidationError(
            code=ErrorCode.VALIDATION_FAILED,
            details=errors
        )

    # Check for duplicate ISBN
    existing = await db.execute(
        select(CatalogItem).where(CatalogItem.isbn == item.isbn)
    )
    if existing.scalar():
        raise ConflictError(
            code=ErrorCode.DUPLICATE_ISBN,
            message=f"ISBN {item.isbn} already exists in the catalog"
        )

    db_item = CatalogItem(**item.dict())
    db.add(db_item)
    await db.commit()
    return db_item
```

## Testing Migration

Add tests for error scenarios:

```python
import pytest
from fastapi.testclient import TestClient

def test_catalog_item_not_found(client: TestClient):
    """Test 404 error for missing catalog item."""
    response = client.get("/items/999")

    assert response.status_code == 404
    data = response.json()
    assert data["error"]["code"] == "CATALOG_ITEM_NOT_FOUND"
    assert "timestamp" in data["error"]


def test_create_catalog_item_duplicate_isbn(client: TestClient):
    """Test 409 error for duplicate ISBN."""
    item_data = {"title": "Book", "isbn": "123456789"}

    # Create first item
    response1 = client.post("/items", json=item_data)
    assert response1.status_code == 201

    # Try to create duplicate
    response2 = client.post("/items", json=item_data)
    assert response2.status_code == 409

    data = response2.json()
    assert data["error"]["code"] == "DUPLICATE_ISBN"


def test_create_catalog_item_invalid_data(client: TestClient):
    """Test 422 error for invalid catalog item data."""
    item_data = {"title": "", "isbn": "123456789"}

    response = client.post("/items", json=item_data)
    assert response.status_code == 422

    data = response.json()
    assert data["error"]["code"] == "VALIDATION_FAILED"
    assert len(data["error"]["details"]) > 0
```

## Files to Update

Review these files for HTTPException usage and migrate them:

1. `/opt/l30/backend/app/api/v1/auth.py` - Authentication endpoints
2. `/opt/l30/backend/app/api/v1/staff.py` - Staff management
3. `/opt/l30/backend/app/api/v1/catalog.py` - Catalog management
4. `/opt/l30/backend/app/api/v1/circulation.py` - Circulation operations
5. `/opt/l30/backend/app/api/v1/admin.py` - Admin operations
6. All other endpoint files in `/opt/l30/backend/app/api/v1/`

## Common Patterns

### Pattern 1: Checking Authorization

```python
async def require_role(required_role: UserRole):
    async def check_role(current_user: User = Depends(get_current_user)):
        if current_user.role.value < required_role.value:
            raise ForbiddenError(code=ErrorCode.INSUFFICIENT_ROLE)
        return current_user
    return check_role

@router.post("/admin/users")
async def create_user(user: UserCreate, _: User = Depends(require_role(UserRole.ADMIN))):
    """Only admins can create users."""
    pass
```

### Pattern 2: Validating Input

```python
def validate_user_input(user: UserCreate) -> list[dict]:
    """Validate user input and return list of errors."""
    errors = []

    # Email validation
    if not "@" in user.email:
        errors.append({
            "field": "email",
            "message": "Invalid email format",
            "code": "INVALID_FORMAT"
        })

    # Password validation
    if len(user.password) < 8:
        errors.append({
            "field": "password",
            "message": "Password must be at least 8 characters",
            "code": "TOO_SHORT"
        })

    return errors

@router.post("/users")
async def create_user(user: UserCreate):
    errors = validate_user_input(user)
    if errors:
        raise ValidationError(
            code=ErrorCode.VALIDATION_FAILED,
            details=errors
        )
    # Continue with creation
```

### Pattern 3: Checking Business Logic

```python
async def checkout_item(patron_id: int, item_id: int, db: AsyncSession):
    """
    Validate business logic before allowing checkout.

    Raises:
        BusinessLogicError: If any business logic constraints are violated
        ResourceNotFoundError: If patron or item not found
    """
    patron = await db.get(User, patron_id)
    if not patron:
        raise ResourceNotFoundError(code=ErrorCode.PATRON_NOT_FOUND)

    item = await db.get(CatalogItem, item_id)
    if not item:
        raise ResourceNotFoundError(code=ErrorCode.CATALOG_ITEM_NOT_FOUND)

    # Check fines
    if patron.outstanding_fines > 0:
        raise BusinessLogicError(
            code=ErrorCode.PATRON_HAS_OUTSTANDING_FINE
        )

    # Check availability
    if item.status != ItemStatus.AVAILABLE:
        raise BusinessLogicError(
            code=ErrorCode.ITEM_NOT_AVAILABLE,
            message=f"Item is currently {item.status.value}"
        )

    # Perform checkout
    checkout = Checkout(patron_id=patron_id, item_id=item_id)
    db.add(checkout)
    await db.commit()
    return checkout
```

## Benefits of Migration

1. **Consistency**: All errors follow the same format
2. **Discoverability**: Error codes are centralized and discoverable
3. **Testability**: Easier to test error scenarios
4. **Client Experience**: Clients can handle errors programmatically
5. **Debugging**: Request IDs and timestamps help with issue tracking
6. **Documentation**: Error responses are auto-documented in OpenAPI

## Support

For questions or issues during migration:

1. Review the ERROR_HANDLING.md guide
2. Check test examples in test_error_handling.py
3. Refer to existing migrated endpoints
4. Check the error_codes.py enum for available codes

## Progress Tracking

Create a checklist for tracking migration progress:

- [ ] auth.py
- [ ] staff.py
- [ ] catalog.py
- [ ] circulation.py
- [ ] admin.py
- [ ] announcements.py
- [ ] board.py
- [ ] community.py
- [ ] events.py
- [ ] favorites.py
- [ ] indie_authors.py
- [ ] indie_catalog.py
- [ ] indie_discovery.py
- [ ] indie_ebooks.py
- [ ] indie_lending.py
- [ ] indie_marc.py
- [ ] indie_review.py
- [ ] inventory.py
- [ ] knowledge_base.py
- [ ] learning.py
- [ ] lifecycle.py
- [ ] privacy.py
- [ ] reading.py
- [ ] reading_minutes.py
- [ ] reading_programs.py
- [ ] releases.py
- [ ] reports.py
- [ ] strategic.py
- [ ] training.py
- [ ] users.py
- [ ] All acquisition modules
- [ ] All staff modules
- [ ] All learning modules

## Next Steps

1. Start with critical endpoints (auth, admin, circulation)
2. Migrate endpoints module by module
3. Write tests for each migrated module
4. Run full test suite to ensure no regressions
5. Update API documentation
6. Deploy to staging for integration testing
7. Deploy to production
