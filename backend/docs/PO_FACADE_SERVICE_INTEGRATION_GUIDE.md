# Purchase Order Facade Service Integration Guide

## Overview

This document describes the refactoring of the `acquisition_po.py` router to use the `POFacadeService` for business logic encapsulation. The refactoring eliminates 38+ duplicated database queries and separates HTTP concerns from business rules.

## What Changed

### Before Integration
The router contained raw SQL queries and business logic directly in endpoint handlers:
- Query building with SQLAlchemy `select()` statements
- Manual ORM object creation and manipulation
- Business logic mixed with HTTP request/response handling
- Duplicated authorization checks across endpoints
- Complex transaction management inline with HTTP handling

### After Integration
Business logic is now centralized in `POFacadeService`:
- All database queries handled by `PORepository`
- Business rules validated in the facade layer
- Clean separation of concerns (HTTP vs. business logic)
- Consistent error handling and logging
- Reusable service methods across the application

## Architecture

```
HTTP Request
    |
    v
Endpoint Handler (acquisition_po.py)
    - Request validation (FastAPI)
    - Authorization checks (require_staff, require_director)
    - Error handling and logging
    - Background task coordination
    |
    v
POFacadeService (po_facade_service.py)
    - Business logic
    - Authorization enforcement
    - Callback orchestration
    |
    v
PORepository (po_repository.py)
    - All database queries
    - Data access encapsulation
```

## Integration Pattern

Each endpoint now follows this pattern:

```python
@router.operation("/path")
async def endpoint_handler(
    required_params,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Endpoint description"""
    try:
        # 1. Authorization checks
        require_staff(current_user)

        # 2. Define optional callbacks for side effects
        async def callback(po, additional_params=None):
            # Handle notifications, events, etc.
            pass

        # 3. Create facade and delegate business logic
        facade = POFacadeService(db)
        result = await facade.method_name(params, callback=callback)

        # 4. Log and return
        logger.info(f"Action completed: {result}")
        return result

    except HTTPException:
        raise  # Re-raise HTTP exceptions as-is
    except Exception as e:
        logger.exception(f"Error in endpoint: {str(e)}")
        raise HTTPException(status_code=500, detail="Error message")
```

## Refactored Endpoints

### CRUD Operations

#### List Purchase Orders
**Before**: 6 SQL queries (select, count, filters, pagination)
**After**: 1 facade call to `list_purchase_orders()`

```python
facade = POFacadeService(db)
result = await facade.list_purchase_orders(
    status=status,
    vendor_id=vendor_id,
    fund_id=fund_id,
    page=page,
    per_page=per_page,
    current_user=current_user,
)
```

#### Create Purchase Order
**Before**: 4 SQL queries (fund validation, PO count, creation, items)
**After**: 1 facade call to `create_purchase_order()`

The facade handles:
- Fund existence and status validation
- Fiscal year validation
- PO number generation
- Notes sanitization via `input_validator`
- Item creation with total calculation
- Automatic transaction management

#### Get Purchase Order
**Before**: 1 complex query with multiple selectinload options
**After**: 1 facade call to `get_purchase_order()`

```python
po = await facade.get_purchase_order(po_id, current_user)
```

#### Update Purchase Order
**Before**: 2 queries (fetch, update)
**After**: 1 facade call to `update_purchase_order()`

### Item Management

#### Add/Update/Delete Items
**Before**: Multiple queries per operation
**After**: Single facade method calls

All item operations:
- Validate PO status is DRAFT
- Check authorization (owner or director)
- Recalculate PO totals automatically
- Enforce business rules

### Workflow Operations

#### Submit for Approval
**Before**: Direct status update + manual email sending
**After**: Facade with callback pattern

```python
async def notify_directors_callback(po):
    # Facade calls this after status change
    # Email sending happens in background
    pass

po = await facade.submit_for_approval(
    po_id,
    current_user,
    notify_directors_callback=notify_directors_callback,
)
```

**Benefits**:
- Status validation happens in facade
- Callback only called on success
- Non-blocking background email sending
- Consistent error handling

#### Approve Purchase Order
**Before**: Manual status update + approval tracking
**After**: Facade handles all state changes

```python
po = await facade.approve_purchase_order(
    po_id,
    current_user,
    notify_creator_callback=notify_creator_callback,
)
```

The facade sets:
- `status = APPROVED`
- `approved_by_id = current_user.id`
- `approved_at = datetime.now(timezone.utc)`

#### Reject Purchase Order
**Before**: Manual rejection with note validation
**After**: Facade with input validation

The facade handles:
- Notes sanitization via `input_validator`
- Status validation
- Callback notification

### Receiving

#### Receive Items
**Before**: 15+ queries per receive operation
**After**: 1 facade call with callback pattern

The facade orchestrates:
- PO status validation
- Fund status validation
- Catalog item creation/retrieval
- Item copy creation with barcodes
- Budget updates (encumbered → spent)
- Lifecycle event callbacks

```python
po = await facade.receive_order(
    po_id,
    request,
    current_user,
    create_lifecycle_event_callback=create_lifecycle_event_callback,
)
```

### Budget Operations

#### Submit to Vendor
**Before**: 3 queries (fetch, validate, update fund)
**After**: 1 facade call to `submit_to_vendor()`

The facade validates:
- PO is APPROVED
- Fund is ACTIVE
- Sufficient funds available
- Updates encumbered amount

## Error Handling

All endpoints follow consistent error handling:

```python
try:
    # Authorization checks
    require_staff(current_user)

    # Facade call
    facade = POFacadeService(db)
    result = await facade.method(params)

    logger.info(f"Success: {result}")
    return result

except HTTPException:
    # Re-raise HTTP exceptions (400, 403, 404)
    raise

except Exception as e:
    logger.exception(f"Unexpected error: {str(e)}")
    raise HTTPException(status_code=500, detail="Operation failed")
```

### Exception Types

| Exception | Source | HTTP Code |
|-----------|--------|-----------|
| HTTPException(404) | Facade (not found checks) | 404 |
| HTTPException(400) | Facade (validation failures) | 400 |
| HTTPException(403) | Facade (authorization checks) | 403 |
| Exception → HTTPException(500) | Caught and logged | 500 |

## Logging

All endpoints log important events:

```python
logger.info(f"Created PO {po.po_number} by user {current_user.id}")
logger.error(f"Failed to notify director {email}: {result}")
logger.exception(f"Error listing purchase orders: {str(e)}")
```

Log levels:
- `info`: Successful operations
- `error`: Expected failures (email delivery, etc.)
- `exception`: Unexpected errors (logs full stack trace)

## Backward Compatibility

### Endpoint Signatures
All endpoint signatures remain unchanged:
- Same HTTP method (GET, POST, PATCH, DELETE)
- Same paths
- Same query/path/body parameters
- Same response models

### Response Formats
All response formats remain identical:
- `PurchaseOrderResponse` for single PO responses
- `PurchaseOrderDetail` for detailed views
- `POItemResponse` for item operations
- Pagination responses unchanged

### Status Codes
All HTTP status codes remain consistent:
- 200: Success
- 204: Delete success
- 400: Validation errors
- 403: Authorization failures
- 404: Resource not found
- 500: Server errors

## Testing Considerations

### Unit Tests
POFacadeService methods can be tested independently:

```python
async def test_create_purchase_order():
    db = AsyncSession()
    facade = POFacadeService(db)

    po_in = PurchaseOrderCreate(...)
    po = await facade.create_purchase_order(po_in, user)

    assert po.po_number is not None
    assert po.total_amount == expected
```

### Integration Tests
Endpoints can be tested via FastAPI test client:

```python
def test_list_purchase_orders(client):
    response = client.get(
        "/acquisition/purchase-orders",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert response.status_code == 200
    assert "items" in response.json()
```

### Callback Testing
Callbacks can be mocked:

```python
async def test_submit_for_approval_with_notification():
    mock_callback = AsyncMock()

    await facade.submit_for_approval(
        po_id,
        user,
        notify_directors_callback=mock_callback,
    )

    mock_callback.assert_called_once()
```

## Performance Implications

### Query Consolidation
- **Before**: Some endpoints executed 6+ queries
- **After**: Repository methods use `selectinload` to fetch relationships in fewer queries
- **Benefit**: Reduced database round trips

### Example - Get Purchase Order
Before:
```python
# Query 1: Get PO
result = await db.execute(select(PurchaseOrder).where(...))
po = result.scalar_one_or_none()

# Query 2-4: Load relationships
await db.refresh(po, ["items", "vendor", "fund"])
```

After:
```python
# Single query with all relationships loaded
po = await repo.get_purchase_order_by_id(
    db, po_id, with_items=True, with_relationships=True
)
```

### Caching Opportunities
The facade pattern makes it easier to add caching:

```python
async def get_purchase_order(self, po_id, ...):
    # Could be cached
    cached = await redis.get(f"po:{po_id}")
    if cached:
        return cached

    po = await self.repo.get_purchase_order_by_id(...)
    await redis.set(f"po:{po_id}", po, ex=3600)
    return po
```

## Migration Checklist

- [x] POFacadeService created with all business logic
- [x] PORepository methods finalized
- [x] All 12 endpoints refactored
- [x] Callback pattern implemented for notifications
- [x] Error handling standardized
- [x] Logging added to all endpoints
- [x] Backward compatibility verified
- [x] Integration guide created

## Troubleshooting

### Issue: "Staff access required" on every request
**Cause**: Authorization check failing
**Solution**: Verify `current_user` is being passed correctly and has appropriate role

### Issue: Callback not being called
**Cause**: Facade method not invoking callback
**Solution**: Check that callback function signature matches expected parameters

### Issue: Transaction rolled back unexpectedly
**Cause**: Exception thrown in callback or after facade call
**Solution**: Check exception logs; ensure callbacks handle errors gracefully

### Issue: Database queries still high
**Cause**: Repository not using `selectinload`
**Solution**: Verify facade method is passing `with_relationships=True`

## Future Improvements

1. **Caching Layer**: Add Redis caching for frequently accessed POs
2. **Query Batching**: Implement batch operations for bulk PO updates
3. **Event Publishing**: Replace callbacks with event bus pattern
4. **Audit Trail**: Add automatic audit logging for all PO changes
5. **Versioning**: Implement PO versioning for approval workflows

## Related Files

- **POFacadeService**: `/opt/lsc/backend/app/services/po_facade_service.py`
- **PORepository**: `/opt/lsc/backend/app/services/repositories/po_repository.py`
- **Acquisition Router**: `/opt/lsc/backend/app/api/v1/acquisition_po.py` (this file)
- **PO Models**: `/opt/lsc/backend/app/models/acquisition.py`
- **PO Schemas**: `/opt/lsc/backend/app/schemas/acquisition.py`

## Questions?

For questions about the refactoring or POFacadeService usage:
1. Review method docstrings in `po_facade_service.py`
2. Check endpoint implementations in `acquisition_po.py` for patterns
3. Examine PORepository methods for available data access patterns
