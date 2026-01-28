# API Standardization - Implementation Examples

This document provides complete, copy-paste ready examples for implementing standardized endpoints.

---

## Example 1: List Endpoint with Pagination

### Complete Implementation

```python
"""
Catalog module - Example of standardized list endpoint
"""
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.response_utils import (
    paginated_response,
    raise_not_found,
    validate_pagination_params,
)
from ...models.catalog import CatalogItem
from ...schemas.catalog import CatalogItemResponse

router = APIRouter(prefix="/catalog", tags=["catalog"])


@router.get("/items")
async def list_catalog_items(
    page: int = Query(1, ge=1, description="Page number (1-indexed)"),
    per_page: int = Query(
        20, ge=1, le=100, description="Items per page (max 100)"
    ),
    q: Optional[str] = Query(
        None, description="Search query (title, author, isbn)"
    ),
    item_type: Optional[str] = Query(None, description="Filter by item type"),
    status: Optional[str] = Query(None, description="Filter by status"),
    db: AsyncSession = Depends(get_db),
):
    """
    List catalog items with pagination and optional filtering.

    Returns a paginated list of catalog items. Clients can filter by search
    query, item type, and status. The response includes pagination metadata
    for implementing pagination UI.

    **Query Parameters:**
    - `page` (int, default: 1): Page number (1-indexed)
    - `per_page` (int, default: 20): Items per page (1-100)
    - `q` (str, optional): Search query string
    - `item_type` (str, optional): Filter by item type
    - `status` (str, optional): Filter by status

    **Response:**
    ```json
    {
      "data": [
        {
          "id": 1,
          "title": "Item Title",
          "author": "Author Name",
          "item_type": "book",
          "status": "available"
        }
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

    **Example Requests:**
    ```
    GET /catalog/items
    GET /catalog/items?page=2&per_page=50
    GET /catalog/items?q=python&page=1
    GET /catalog/items?item_type=book&status=available
    ```

    **Raises:**
    - HTTPException: 400 if pagination parameters invalid

    **Status Code:** 200 OK
    """
    # Validate pagination parameters
    page, per_page = validate_pagination_params(page, per_page, max_per_page=100)

    # Build the query
    query = select(CatalogItem)
    count_query = select(func.count(CatalogItem.id))

    # Apply search filter
    if q:
        # SQL injection protection: escape special characters
        q_escaped = q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        search = f"%{q_escaped}%"
        search_filter = or_(
            CatalogItem.title.ilike(search),
            CatalogItem.author.ilike(search),
            CatalogItem.isbn.ilike(search),
        )
        query = query.where(search_filter)
        count_query = count_query.where(search_filter)

    # Apply type filter
    if item_type:
        query = query.where(CatalogItem.item_type == item_type)
        count_query = count_query.where(CatalogItem.item_type == item_type)

    # Apply status filter
    if status:
        query = query.where(CatalogItem.status == status)
        count_query = count_query.where(CatalogItem.status == status)

    # Get total count
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Apply pagination and ordering
    offset = (page - 1) * per_page
    query = query.order_by(CatalogItem.title).offset(offset).limit(per_page)

    # Execute query
    result = await db.execute(query)
    items = result.scalars().all()

    # Convert to response models
    item_responses = [CatalogItemResponse.model_validate(item) for item in items]

    # Return paginated response
    return paginated_response(item_responses, total, page, per_page)
```

### Key Points

1. **Parameter Validation:** Use `validate_pagination_params()` to ensure `page >= 1` and `per_page <= max`
2. **Response Utility:** Use `paginated_response()` to build response with correct pagination metadata
3. **Query Building:** Build count query separately for total count
4. **Offset Calculation:** `offset = (page - 1) * per_page` converts 1-indexed pages to 0-indexed offset
5. **Documentation:** Include comprehensive docstring with examples and response format
6. **Security:** Escape special characters in search queries to prevent SQL injection

---

## Example 2: Single Item Get Endpoint

### Complete Implementation

```python
@router.get("/items/{item_id}", response_model=CatalogItemResponse)
async def get_catalog_item(
    item_id: int = Path(..., gt=0, description="Catalog item ID"),
    db: AsyncSession = Depends(get_db),
):
    """
    Get a specific catalog item by ID.

    Returns the full details of a single catalog item including all
    metadata, availability information, and related data.

    **Path Parameters:**
    - `item_id` (int): The ID of the item to retrieve (must be > 0)

    **Response:**
    ```json
    {
      "id": 123,
      "title": "The Great Gatsby",
      "author": "F. Scott Fitzgerald",
      "isbn": "978-0-7432-7356-5",
      "item_type": "book",
      "status": "available",
      "location": "Adult Fiction - Shelf A1",
      "publication_year": 1925,
      "created_at": "2026-01-01T10:00:00Z"
    }
    ```

    **Example Requests:**
    ```
    GET /catalog/items/123
    GET /catalog/items/1
    ```

    **Raises:**
    - HTTPException: 404 if item not found

    **Status Code:** 200 OK
    """
    result = await db.execute(select(CatalogItem).where(CatalogItem.id == item_id))
    item = result.scalar_one_or_none()

    if not item:
        raise_not_found("Catalog item")

    return item
```

### Key Points

1. **Response Model:** Single items return the model directly (not wrapped)
2. **Path Parameter:** Use `Path()` for path parameters with validation (`gt=0`)
3. **404 Handling:** Use `raise_not_found()` for consistent 404 responses
4. **Documentation:** Include example response and status codes

---

## Example 3: Create Endpoint

### Complete Implementation

```python
from fastapi import status

@router.post("/items", response_model=CatalogItemResponse, status_code=201)
async def create_catalog_item(
    item_in: CatalogItemCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """
    Create a new catalog item.

    Creates a new item in the catalog. Only staff and admin users can
    create items. The created item is returned with a unique ID.

    **Request Body:**
    ```json
    {
      "title": "New Book",
      "author": "Author Name",
      "isbn": "978-0-1234-5678-9",
      "item_type": "book",
      "publication_year": 2026
    }
    ```

    **Response:** Returns the created item with ID and timestamps
    ```json
    {
      "id": 456,
      "title": "New Book",
      "author": "Author Name",
      "isbn": "978-0-1234-5678-9",
      "item_type": "book",
      "publication_year": 2026,
      "status": "available",
      "created_at": "2026-01-28T10:30:45.123000+00:00"
    }
    ```

    **Example Request:**
    ```json
    POST /catalog/items
    Content-Type: application/json

    {
      "title": "New Book",
      "author": "Author Name",
      "isbn": "978-0-1234-5678-9",
      "item_type": "book",
      "publication_year": 2026
    }
    ```

    **Raises:**
    - HTTPException: 400 if validation fails
    - HTTPException: 403 if user is not staff

    **Status Code:** 201 Created
    """
    # Create the new item
    item = CatalogItem(**item_in.model_dump())
    db.add(item)

    try:
        await db.commit()
        await db.refresh(item)
    except Exception as e:
        await db.rollback()
        # Log the error
        logger.error(f"Failed to create catalog item: {e}", exc_info=True)
        raise_bad_request(f"Failed to create item: {str(e)}")

    return item
```

### Key Points

1. **Status Code:** Use `status_code=201` for successful creation
2. **Dependency:** Check authorization with `require_staff` dependency
3. **Error Handling:** Wrap database operations in try/except
4. **Refresh:** Call `await db.refresh(item)` to get generated ID and timestamps
5. **Response:** Return the created object directly

---

## Example 4: Update Endpoint

### Complete Implementation

```python
@router.put(
    "/items/{item_id}",
    response_model=CatalogItemResponse,
    status_code=200,
)
async def update_catalog_item(
    item_id: int = Path(..., gt=0),
    item_in: CatalogItemUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """
    Update an existing catalog item.

    Updates fields of an existing item. Only provided fields are updated
    (partial update). Use PATCH for explicit partial updates or PUT for
    full replacement semantics.

    **Path Parameters:**
    - `item_id` (int): Item ID to update

    **Request Body:**
    ```json
    {
      "title": "Updated Title",
      "status": "unavailable"
    }
    ```

    **Response:** Returns the updated item
    ```json
    {
      "id": 123,
      "title": "Updated Title",
      "status": "unavailable",
      ...
    }
    ```

    **Raises:**
    - HTTPException: 404 if item not found
    - HTTPException: 400 if validation fails
    - HTTPException: 403 if user is not staff

    **Status Code:** 200 OK
    """
    result = await db.execute(select(CatalogItem).where(CatalogItem.id == item_id))
    item = result.scalar_one_or_none()

    if not item:
        raise_not_found("Catalog item")

    # Apply updates only to fields that were provided
    update_data = item_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(item, field, value)

    try:
        await db.commit()
        await db.refresh(item)
    except Exception as e:
        await db.rollback()
        logger.error(f"Failed to update catalog item {item_id}: {e}", exc_info=True)
        raise_bad_request(f"Failed to update item: {str(e)}")

    return item
```

### Key Points

1. **exclude_unset=True:** Only update fields that were provided in request
2. **setattr():** Apply changes to the object
3. **Error Handling:** Handle database errors gracefully
4. **Status Code:** Use 200 for successful updates
5. **404 First:** Check item exists before attempting update

---

## Example 5: Delete Endpoint

### Complete Implementation

```python
from core.response_utils import message_response

@router.delete("/items/{item_id}", status_code=200)
async def delete_catalog_item(
    item_id: int = Path(..., gt=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """
    Delete a catalog item.

    Permanently deletes a catalog item. This operation cannot be undone.

    **Path Parameters:**
    - `item_id` (int): Item ID to delete

    **Response:**
    ```json
    {
      "message": "Item deleted successfully",
      "status_code": 200,
      "timestamp": "2026-01-28T10:30:45.123000+00:00"
    }
    ```

    **Example Request:**
    ```
    DELETE /catalog/items/123
    ```

    **Raises:**
    - HTTPException: 404 if item not found
    - HTTPException: 403 if user is not staff

    **Status Code:** 200 OK
    """
    result = await db.execute(select(CatalogItem).where(CatalogItem.id == item_id))
    item = result.scalar_one_or_none()

    if not item:
        raise_not_found("Catalog item")

    try:
        await db.delete(item)
        await db.commit()
    except Exception as e:
        await db.rollback()
        logger.error(f"Failed to delete catalog item {item_id}: {e}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to delete item: {str(e)}",
        )

    return message_response("Item deleted successfully")
```

### Key Points

1. **Message Response:** Use `message_response()` for delete operations
2. **Status Code:** 200 for success (or 204 No Content is also acceptable)
3. **404 First:** Check item exists before deletion
4. **Error Handling:** Database errors should return 500
5. **No Return Data:** Delete doesn't return the deleted object

---

## Example 6: Error Handling

### Handling Different Error Types

```python
from core.response_utils import (
    raise_not_found,
    raise_bad_request,
    raise_forbidden,
    raise_conflict,
)

@router.post("/items/check-isbn")
async def check_isbn_unique(
    isbn: str,
    db: AsyncSession = Depends(get_db),
):
    """
    Check if ISBN is unique.

    **Raises:**
    - HTTPException: 400 if ISBN not provided
    - HTTPException: 409 if ISBN already exists
    - HTTPException: 404 if validation service unavailable
    """
    # Validate input
    if not isbn or len(isbn) < 10:
        raise_bad_request("ISBN must be at least 10 characters")

    # Check for existing ISBN
    result = await db.execute(
        select(CatalogItem).where(CatalogItem.isbn == isbn)
    )
    if result.scalar_one_or_none():
        raise_conflict("ISBN already exists in catalog")

    # Check external validation service
    try:
        # ... validate ISBN ...
        pass
    except ServiceUnavailableError:
        raise HTTPException(status_code=503, detail="Validation service unavailable")

    return {"valid": True, "isbn": isbn}
```

### Validation Error with Details

```python
from core.response_utils import validation_error_response
from fastapi import HTTPException

@router.post("/items")
async def create_item(item_in: ItemCreate):
    """Create item with detailed validation."""
    errors = {}

    if not item_in.title.strip():
        errors["title"] = "Title cannot be empty"

    if item_in.publication_year and item_in.publication_year > 2026:
        errors["publication_year"] = "Publication year cannot be in the future"

    if errors:
        response = validation_error_response(
            "Item validation failed",
            errors,
        )
        raise HTTPException(
            status_code=400,
            detail=response.model_dump(),
        )

    # ... create item ...
```

---

## Example 7: Complete CRUD Endpoint Module

### Full Working Example

```python
"""
Items API Endpoints - Complete standardized implementation

Provides CRUD operations for items with:
- Consistent pagination on list endpoint
- Standard error handling
- Role-based access control
- Full documentation
"""
from typing import Optional

from fastapi import APIRouter, Depends, Path, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.response_utils import (
    message_response,
    paginated_response,
    raise_bad_request,
    raise_forbidden,
    raise_not_found,
    validate_pagination_params,
)
from ...models.item import Item
from ...models.user import User, UserRole
from ...schemas.item import ItemCreate, ItemResponse, ItemUpdate
from .auth import get_current_user

router = APIRouter(prefix="/items", tags=["items"])


# ============================================================================
# Dependencies
# ============================================================================


async def require_staff(current_user: User = Depends(get_current_user)) -> User:
    """Dependency that requires staff or admin role."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN]:
        raise_forbidden("Staff or admin role required")
    return current_user


# ============================================================================
# List Endpoint
# ============================================================================


@router.get("", response_model=dict)
async def list_items(
    page: int = Query(1, ge=1, description="Page number (1-indexed)"),
    per_page: int = Query(
        20, ge=1, le=100, description="Items per page (max 100)"
    ),
    q: Optional[str] = Query(None, description="Search query"),
    status_filter: Optional[str] = Query(None, description="Filter by status"),
    db: AsyncSession = Depends(get_db),
):
    """
    List all items with pagination and filtering.

    Returns a paginated list of items. Supports searching by title and
    filtering by status.

    **Query Parameters:**
    - `page` (int, default: 1): Page number (1-indexed)
    - `per_page` (int, default: 20): Items per page
    - `q` (str, optional): Search query
    - `status_filter` (str, optional): Filter by status

    **Response:**
    ```json
    {
      "data": [...],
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

    **Status Code:** 200 OK
    """
    page, per_page = validate_pagination_params(page, per_page, max_per_page=100)

    # Build query
    query = select(Item)
    count_query = select(func.count(Item.id))

    # Apply search filter
    if q:
        q_escaped = q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        search = f"%{q_escaped}%"
        search_filter = Item.title.ilike(search) | Item.description.ilike(search)
        query = query.where(search_filter)
        count_query = count_query.where(search_filter)

    # Apply status filter
    if status_filter:
        query = query.where(Item.status == status_filter)
        count_query = count_query.where(Item.status == status_filter)

    # Get total
    total = (await db.execute(count_query)).scalar() or 0

    # Get paginated items
    offset = (page - 1) * per_page
    result = await db.execute(query.offset(offset).limit(per_page))
    items = result.scalars().all()

    return paginated_response(items, total, page, per_page)


# ============================================================================
# Single Item Endpoint
# ============================================================================


@router.get("/{item_id}", response_model=ItemResponse)
async def get_item(
    item_id: int = Path(..., gt=0, description="Item ID"),
    db: AsyncSession = Depends(get_db),
):
    """
    Get a specific item by ID.

    **Path Parameters:**
    - `item_id` (int): Item ID to retrieve

    **Raises:**
    - HTTPException: 404 if item not found

    **Status Code:** 200 OK
    """
    result = await db.execute(select(Item).where(Item.id == item_id))
    item = result.scalar_one_or_none()

    if not item:
        raise_not_found("Item")

    return item


# ============================================================================
# Create Endpoint
# ============================================================================


@router.post("", response_model=ItemResponse, status_code=201)
async def create_item(
    item_in: ItemCreate,
    db: AsyncSession = Depends(get_db),
    staff_user: User = Depends(require_staff),
):
    """
    Create a new item.

    Only staff and admin users can create items.

    **Request Body:**
    ```json
    {
      "title": "Item Title",
      "description": "Item description"
    }
    ```

    **Raises:**
    - HTTPException: 400 if validation fails
    - HTTPException: 403 if user is not staff

    **Status Code:** 201 Created
    """
    item = Item(**item_in.model_dump())
    db.add(item)

    try:
        await db.commit()
        await db.refresh(item)
    except Exception as e:
        await db.rollback()
        raise_bad_request(f"Failed to create item: {str(e)}")

    return item


# ============================================================================
# Update Endpoint
# ============================================================================


@router.put("/{item_id}", response_model=ItemResponse)
async def update_item(
    item_id: int = Path(..., gt=0),
    item_in: ItemUpdate,
    db: AsyncSession = Depends(get_db),
    staff_user: User = Depends(require_staff),
):
    """
    Update an item.

    Only staff and admin users can update items. Only provided fields
    are updated.

    **Path Parameters:**
    - `item_id` (int): Item ID to update

    **Raises:**
    - HTTPException: 404 if item not found
    - HTTPException: 403 if user is not staff

    **Status Code:** 200 OK
    """
    result = await db.execute(select(Item).where(Item.id == item_id))
    item = result.scalar_one_or_none()

    if not item:
        raise_not_found("Item")

    # Apply updates
    update_data = item_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(item, field, value)

    try:
        await db.commit()
        await db.refresh(item)
    except Exception as e:
        await db.rollback()
        raise_bad_request(f"Failed to update item: {str(e)}")

    return item


# ============================================================================
# Delete Endpoint
# ============================================================================


@router.delete("/{item_id}")
async def delete_item(
    item_id: int = Path(..., gt=0),
    db: AsyncSession = Depends(get_db),
    staff_user: User = Depends(require_staff),
):
    """
    Delete an item.

    Only staff and admin users can delete items.

    **Path Parameters:**
    - `item_id` (int): Item ID to delete

    **Raises:**
    - HTTPException: 404 if item not found
    - HTTPException: 403 if user is not staff

    **Status Code:** 200 OK
    """
    result = await db.execute(select(Item).where(Item.id == item_id))
    item = result.scalar_one_or_none()

    if not item:
        raise_not_found("Item")

    try:
        await db.delete(item)
        await db.commit()
    except Exception as e:
        await db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Failed to delete item: {str(e)}",
        )

    return message_response("Item deleted successfully")
```

---

## Test Example

```python
"""
Test examples for standardized endpoints
"""
import pytest
from fastapi.testclient import TestClient

client = TestClient(app)


class TestListItems:
    """Test list endpoint with pagination."""

    def test_list_items_default_pagination(self):
        """Test list items with default pagination."""
        response = client.get("/items")
        assert response.status_code == 200

        data = response.json()
        assert "data" in data
        assert "pagination" in data

        pagination = data["pagination"]
        assert pagination["page"] == 1
        assert pagination["per_page"] == 20
        assert "total" in pagination
        assert "total_pages" in pagination
        assert "has_next" in pagination
        assert "has_previous" in pagination

    def test_list_items_custom_pagination(self):
        """Test list with custom pagination parameters."""
        response = client.get("/items?page=2&per_page=50")
        assert response.status_code == 200

        data = response.json()
        pagination = data["pagination"]
        assert pagination["page"] == 2
        assert pagination["per_page"] == 50

    def test_list_items_invalid_page(self):
        """Test that page < 1 is rejected."""
        response = client.get("/items?page=0")
        assert response.status_code == 400

    def test_list_items_with_search(self):
        """Test search filtering."""
        response = client.get("/items?q=test")
        assert response.status_code == 200

    def test_list_items_with_status_filter(self):
        """Test status filtering."""
        response = client.get("/items?status_filter=available")
        assert response.status_code == 200


class TestGetItem:
    """Test single item endpoint."""

    def test_get_existing_item(self, item_id):
        """Test retrieving existing item."""
        response = client.get(f"/items/{item_id}")
        assert response.status_code == 200
        assert response.json()["id"] == item_id

    def test_get_nonexistent_item(self):
        """Test retrieving non-existent item."""
        response = client.get("/items/99999")
        assert response.status_code == 404


class TestCreateItem:
    """Test create endpoint."""

    def test_create_item_success(self, staff_token):
        """Test creating item as staff."""
        response = client.post(
            "/items",
            json={"title": "New Item", "description": "Test"},
            headers={"Authorization": f"Bearer {staff_token}"},
        )
        assert response.status_code == 201
        data = response.json()
        assert data["title"] == "New Item"
        assert "id" in data

    def test_create_item_unauthorized(self):
        """Test creating item without authentication."""
        response = client.post("/items", json={"title": "New Item"})
        assert response.status_code == 401

    def test_create_item_forbidden(self, patron_token):
        """Test that patron cannot create items."""
        response = client.post(
            "/items",
            json={"title": "New Item"},
            headers={"Authorization": f"Bearer {patron_token}"},
        )
        assert response.status_code == 403


class TestUpdateItem:
    """Test update endpoint."""

    def test_update_item_success(self, item_id, staff_token):
        """Test updating item as staff."""
        response = client.put(
            f"/items/{item_id}",
            json={"title": "Updated Title"},
            headers={"Authorization": f"Bearer {staff_token}"},
        )
        assert response.status_code == 200
        assert response.json()["title"] == "Updated Title"

    def test_update_nonexistent_item(self, staff_token):
        """Test updating non-existent item."""
        response = client.put(
            "/items/99999",
            json={"title": "Updated"},
            headers={"Authorization": f"Bearer {staff_token}"},
        )
        assert response.status_code == 404


class TestDeleteItem:
    """Test delete endpoint."""

    def test_delete_item_success(self, item_id, staff_token):
        """Test deleting item as staff."""
        response = client.delete(
            f"/items/{item_id}",
            headers={"Authorization": f"Bearer {staff_token}"},
        )
        assert response.status_code == 200

        # Verify item is deleted
        response = client.get(f"/items/{item_id}")
        assert response.status_code == 404

    def test_delete_nonexistent_item(self, staff_token):
        """Test deleting non-existent item."""
        response = client.delete(
            "/items/99999",
            headers={"Authorization": f"Bearer {staff_token}"},
        )
        assert response.status_code == 404
```

---

## Summary

Key patterns:
1. **List Endpoints:** Use `paginated_response()` with validation
2. **Single Items:** Return object directly (not wrapped)
3. **Create:** Return created object with 201 status
4. **Update:** Return updated object with 200 status
5. **Delete:** Return `message_response()` with 200 status
6. **Errors:** Use `raise_*()` convenience functions
7. **Documentation:** Comprehensive docstrings with examples
8. **Validation:** Use `validate_pagination_params()` for list endpoints

