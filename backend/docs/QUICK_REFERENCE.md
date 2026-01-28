# POFacadeService Quick Reference Card

## Quick Overview

The `acquisition_po.py` router has been refactored to use `POFacadeService`. All business logic is now in the facade; endpoints handle HTTP concerns only.

---

## Key Files

| File | Purpose |
|------|---------|
| `/opt/lsc/backend/app/api/v1/acquisition_po.py` | Refactored router (14 endpoints) |
| `/opt/lsc/backend/app/services/po_facade_service.py` | Business logic |
| `/opt/lsc/backend/app/services/repositories/po_repository.py` | Data access |

---

## Endpoint Structure (Pattern)

```python
@router.method("/path", response_model=Schema)
async def endpoint(param, db, current_user):
    try:
        # 1. Check authorization
        require_staff(current_user)

        # 2. Create callbacks if needed
        async def callback(po, ...):
            pass

        # 3. Delegate to facade
        facade = POFacadeService(db)
        result = await facade.method(params, callback=callback)

        # 4. Log and return
        logger.info(f"Success: {result}")
        return result

    except HTTPException:
        raise
    except Exception as e:
        logger.exception(f"Error: {str(e)}")
        raise HTTPException(500, "Failed")
```

---

## Facade Methods

### CRUD Operations

#### List
```python
result = await facade.list_purchase_orders(
    status=status, vendor_id=vendor_id, fund_id=fund_id,
    page=page, per_page=per_page, current_user=user
)
# Returns: {"items": [...], "total": 100, "page": 1, "per_page": 20}
```

#### Create
```python
po = await facade.create_purchase_order(po_in, current_user)
# Returns: PurchaseOrderResponse
# Validates: Fund exists, is active, fiscal year matches
# Generates: PO number, sanitizes notes
# Creates: Items with total calculation
```

#### Get
```python
po = await facade.get_purchase_order(po_id, current_user)
# Returns: PurchaseOrderDetail
# Includes: Items, vendor, fund, created_by, approved_by
```

#### Update
```python
po = await facade.update_purchase_order(po_id, po_in, current_user)
# Returns: PurchaseOrderResponse
# Validates: PO status is DRAFT
```

### Item Operations

#### Add
```python
item = await facade.add_po_item(po_id, item_in, current_user)
# Returns: POItemResponse
# Validates: PO status is DRAFT
# Updates: PO total amount automatically
```

#### Update
```python
item = await facade.update_po_item(po_id, item_id, update_in, current_user)
# Returns: POItemResponse
# Validates: PO status is DRAFT, authorization
# Recalculates: PO total amount
```

#### Delete
```python
await facade.delete_po_item(po_id, item_id, current_user)
# Validates: PO status is DRAFT, authorization
# Recalculates: PO total amount
```

### Workflow Operations

#### Submit for Approval
```python
po = await facade.submit_for_approval(
    po_id, current_user,
    notify_directors_callback=async_callback
)
# Returns: PurchaseOrderResponse
# Updates: status to PENDING_APPROVAL
# Calls: callback if provided (non-blocking)
```

#### Approve
```python
po = await facade.approve_purchase_order(
    po_id, current_user,
    notify_creator_callback=async_callback
)
# Returns: PurchaseOrderResponse
# Updates: status to APPROVED, approved_by, approved_at
# Calls: callback if provided (non-blocking)
```

#### Reject
```python
po = await facade.reject_purchase_order(
    po_id, request, current_user,
    notify_creator_callback=async_callback
)
# Returns: PurchaseOrderResponse
# Updates: status to REJECTED, rejection_notes
# Validates: Notes input
# Calls: callback if provided (non-blocking)
```

### Budget Operations

#### Submit to Vendor
```python
po = await facade.submit_to_vendor(po_id, current_user)
# Returns: PurchaseOrderResponse
# Updates: status to SUBMITTED, encumbers budget
# Validates: Fund is ACTIVE, sufficient funds
```

### Receiving

#### Receive Order
```python
po = await facade.receive_order(
    po_id, request, current_user,
    create_lifecycle_event_callback=async_callback
)
# Returns: PurchaseOrderResponse
# Creates: Catalog items, item copies, lifecycle events
# Updates: PO status, fund spent/encumbered amounts
# Validates: Fund not CLOSED, items quantity matches
```

---

## Authorization Helpers

```python
# Check staff or higher (Staff, Admin, SuperAdmin)
require_staff(user)  # Raises HTTPException(403) if not

# Check director (Admin, SuperAdmin only)
require_director(user)  # Raises HTTPException(403) if not
```

---

## Error Handling

### HTTP Exceptions (Re-raised)
- `HTTPException(404)` - Resource not found
- `HTTPException(403)` - Authorization failure
- `HTTPException(400)` - Validation error

### Unexpected Errors
- Caught, logged with exception context
- Converted to `HTTPException(500)`

### Logging
```python
logger.info(f"Action completed: {detail}")
logger.error(f"Expected failure: {detail}")
logger.exception(f"Unexpected error: {detail}")  # Includes stack trace
```

---

## Callback Pattern

### Why Callbacks?
- Non-blocking (response returns immediately)
- Decoupled from business logic
- Testable separately
- Handles side effects (email, events)

### Example
```python
async def notify_callback(po, additional_param):
    # Called AFTER business logic succeeds
    # Can use background_tasks for non-blocking execution
    await send_email(...)

po = await facade.submit_for_approval(
    po_id, user,
    notify_directors_callback=notify_callback
)
```

---

## Status Codes

| Code | Meaning | When Used |
|------|---------|-----------|
| 200 | Success | GET, POST, PATCH responses |
| 204 | Deleted | DELETE successful |
| 400 | Bad Request | Validation errors |
| 403 | Forbidden | Authorization failure |
| 404 | Not Found | Resource doesn't exist |
| 500 | Server Error | Unexpected exception |

---

## Response Models

```python
# Single PO
PurchaseOrderResponse

# Detailed (with items, relationships)
PurchaseOrderDetail

# Item in PO
POItemResponse

# List (paginated)
{
    "items": [PurchaseOrderResponse, ...],
    "total": 100,
    "page": 1,
    "per_page": 20
}
```

---

## Query Operations

### Before (Direct Queries)
```python
result = await db.execute(select(PurchaseOrder).where(...))
po = result.scalar_one_or_none()
```

### After (Facade)
```python
po = await facade.get_purchase_order(po_id, user)
```

**Result**: Cleaner code, centralized logic, easier to test

---

## Common Patterns

### List with Filters
```python
result = await facade.list_purchase_orders(
    status=PurchaseOrderStatus.DRAFT,
    vendor_id=5,
    fund_id=10,
    page=1,
    per_page=20,
    current_user=user
)
```

### Conditional Operations
```python
if po.status == PurchaseOrderStatus.DRAFT:
    await facade.add_po_item(po.id, item, user)
```

### Error Recovery
```python
try:
    po = await facade.get_purchase_order(po_id, user)
except HTTPException as e:
    if e.status_code == 404:
        logger.warning(f"PO not found: {po_id}")
    raise
```

---

## Testing

### Unit Test (Facade)
```python
async def test_create_po():
    facade = POFacadeService(db)
    po = await facade.create_purchase_order(po_in, user)
    assert po.po_number is not None
```

### Integration Test (Endpoint)
```python
def test_list_endpoint(client):
    response = client.get("/acquisition/purchase-orders")
    assert response.status_code == 200
    assert "items" in response.json()
```

### Callback Test (Mock)
```python
mock = AsyncMock()
await facade.submit_for_approval(po_id, user, mock)
mock.assert_called_once()
```

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "Staff access required" | Verify user role |
| 404 on valid ID | Check PO exists in DB |
| Callback not called | Check exception - callback only on success |
| Transaction rolled back | Check nested exception in callback |
| Email not sent | Check background task error logs |

---

## Performance Tips

1. **List Endpoints**: Use filters to reduce result set
2. **Batch Operations**: Consider bulk endpoints for multiple items
3. **Caching**: PO data is queryable (can be cached)
4. **Background Tasks**: Use for non-critical notifications

---

## Architecture Benefits

✓ **Separation of Concerns**: HTTP vs Business Logic
✓ **Reusability**: Facade can be used by other services
✓ **Testability**: Unit test business logic separately
✓ **Maintainability**: Changes in one place
✓ **Consistency**: All endpoints follow same pattern
✓ **Extensibility**: Easy to add new features

---

## Migration Guide

### Old Way
```python
@router.post("/purchase-orders")
async def create_po(po_in, db, user):
    # Validate fund
    fund = await db.execute(...)
    # Create PO
    po = PurchaseOrder(...)
    # Create items
    for item in po_in.items:
        # Create item...
    return po
```

### New Way
```python
@router.post("/purchase-orders")
async def create_po(po_in, db, user):
    try:
        require_staff(user)
        facade = POFacadeService(db)
        return await facade.create_purchase_order(po_in, user)
    except HTTPException:
        raise
    except Exception as e:
        logger.exception(...)
        raise HTTPException(500, "Failed")
```

---

## Checklist for Adding New Endpoint

- [ ] Define endpoint function with doc string
- [ ] Add authorization check (require_staff/director)
- [ ] Define callback if needed
- [ ] Create POFacadeService(db)
- [ ] Call appropriate facade method
- [ ] Add try/except with logging
- [ ] Return result
- [ ] Test with facade method directly
- [ ] Test with HTTP client

---

## Related Documentation

- **Full Guide**: `docs/PO_FACADE_SERVICE_INTEGRATION_GUIDE.md`
- **Statistics**: `docs/REFACTORING_SUMMARY.md`
- **Examples**: `docs/BEFORE_AFTER_EXAMPLES.md`
- **Report**: `INTEGRATION_COMPLETE.md`

---

**Last Updated**: 2026-01-28
**Status**: Production Ready
**Backward Compatibility**: 100%

