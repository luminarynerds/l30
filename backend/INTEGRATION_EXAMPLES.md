# CheckoutFacadeService Integration Examples

## Overview
This document provides detailed before/after code comparisons showing how the staff circulation endpoints were refactored to use `CheckoutFacadeService`.

## Pattern: Thin Wrapper Delegation

All endpoints follow the same pattern:
```python
@router.post("/endpoint")
async def endpoint_name(
    input_data: InputSchema,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Endpoint docstring with behavior details."""
    try:
        logger.info("Operation initiated with context")

        facade_service = CheckoutFacadeService(db)
        result = await facade_service.service_method(...)

        logger.info("Operation completed with context")
        return result

    except HTTPException:
        raise
    except Exception as e:
        logger.error("Error with full context", exc_info=True)
        raise HTTPException(status_code=500, detail="Error message")
```

---

## Example 1: Staff Checkout

### Before (Original Implementation)
```python
@router.post("/checkout", response_model=CheckoutResponse)
async def staff_checkout(
    checkout_data: StaffCheckout,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff checkout an item FOR a patron."""
    # Query 1: Fetch patron
    patron_result = await db.execute(
        select(User).where(User.id == checkout_data.patron_id)
    )
    patron = patron_result.scalar_one_or_none()

    if not patron:
        raise HTTPException(status_code=404, detail="Patron not found")
    if not patron.is_active:
        raise HTTPException(status_code=400, detail="Patron account is blocked")

    # Query 2: Check checkout limit with lock
    max_checkouts = await get_checkout_limit(patron, db)
    current_count_result = await db.execute(
        select(func.count())
        .select_from(Checkout)
        .where(
            Checkout.user_id == patron.id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
        .with_for_update()
    )
    current_count = current_count_result.scalar() or 0
    if current_count >= max_checkouts:
        raise HTTPException(
            status_code=400,
            detail=f"Patron checkout limit reached ({current_count}/{max_checkouts}). Return some items first.",
        )

    # Query 3: Fetch item with lock
    item_result = await db.execute(
        select(CatalogItem)
        .where(CatalogItem.barcode == checkout_data.barcode)
        .with_for_update()
    )
    item = item_result.scalar_one_or_none()

    if not item:
        raise HTTPException(status_code=404, detail="Item not found with that barcode")

    # Query 4: Process expired holds
    await process_expired_holds(db, item_id=item.id)

    # Query 5: Check if item is on hold
    if item.status == ItemStatus.on_hold:
        hold_result = await db.execute(
            select(Hold).where(
                Hold.item_id == item.id,
                Hold.user_id == checkout_data.patron_id,
                Hold.status == HoldStatus.ready,
            )
        )
        ready_hold = hold_result.scalar_one_or_none()
        if ready_hold:
            ready_hold.status = HoldStatus.fulfilled
        else:
            raise HTTPException(
                status_code=400, detail="Item is on hold for another patron"
            )
    elif item.status != ItemStatus.available:
        raise HTTPException(
            status_code=400,
            detail=f"Item is not available for checkout (status: {item.status})",
        )

    # Query 6: Check for existing checkout
    existing = await db.execute(
        select(Checkout).where(
            Checkout.user_id == checkout_data.patron_id,
            Checkout.item_id == item.id,
            Checkout.status == CheckoutStatus.active,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=400, detail="Patron already has this item checked out"
        )

    # Compute due date and create checkout
    loan_period = await get_checkout_duration(patron, db)
    due_date = utc_now() + timedelta(days=loan_period)
    checkout = Checkout(
        user_id=checkout_data.patron_id,
        item_id=item.id,
        due_date=due_date,
        status=CheckoutStatus.active,
    )
    db.add(checkout)

    item.status = ItemStatus.checked_out

    await db.commit()
    await db.refresh(checkout)

    # Invalidate catalog cache
    await invalidate_catalog_cache()

    return CheckoutResponse(
        id=checkout.id,
        user_id=checkout.user_id,
        item_id=checkout.item_id,
        status=checkout.status,
        checked_out_at=checkout.checked_out_at,
        due_date=checkout.due_date,
        returned_at=checkout.returned_at,
        renewal_count=checkout.renewal_count,
        item_title=item.title,
        item_author=item.author,
    )
```

**Issues**:
- 112 lines of business logic in endpoint
- 6+ direct database queries
- Complex validation logic mixed with data access
- No logging or error tracking
- Error messages hardcoded
- Difficult to test business logic without mocking entire endpoint

### After (Refactored Implementation)
```python
@router.post("/checkout", response_model=CheckoutResponse)
async def staff_checkout(
    checkout_data: StaffCheckout,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Staff checkout an item FOR a patron.

    Delegates to CheckoutFacadeService to handle:
    - Patron validation and status check
    - Item lookup by barcode
    - Checkout limit validation
    - Hold processing
    - Database mutations
    - Cache invalidation

    Args:
        checkout_data: Contains patron_id and item barcode
        staff_user: Authenticated staff user
        db: Database session

    Returns:
        CheckoutResponse with checkout details

    Raises:
        HTTPException: 404 if patron or item not found
        HTTPException: 400 if patron is blocked, item unavailable, or checkout fails
    """
    try:
        logger.info(
            f"Staff checkout initiated: patron_id={checkout_data.patron_id}, "
            f"barcode={checkout_data.barcode}, staff_id={staff_user.id}"
        )

        facade_service = CheckoutFacadeService(db)
        result = await facade_service.staff_checkout(
            patron_id=checkout_data.patron_id,
            barcode=checkout_data.barcode,
            staff_user=staff_user,
        )

        logger.info(
            f"Staff checkout completed: checkout_id={result.id}, "
            f"patron_id={checkout_data.patron_id}"
        )
        return result

    except HTTPException:
        raise
    except Exception as e:
        logger.error(
            f"Staff checkout failed: patron_id={checkout_data.patron_id}, "
            f"barcode={checkout_data.barcode}, error={str(e)}",
            exc_info=True
        )
        raise HTTPException(status_code=500, detail="Internal server error during checkout")
```

**Benefits**:
- 35 lines: endpoint responsibility is HTTP contract only
- Business logic lives in `CheckoutFacadeService.staff_checkout()`
- Clear logging at start, completion, and error
- Consistent error handling pattern
- Easy to test endpoint independently from business logic
- Service method handles all validation and queries

---

## Example 2: Staff Checkin

### Before (Original Implementation)
```python
@router.post("/checkin/{checkout_id}", response_model=CheckoutResponse)
async def staff_checkin(
    checkout_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff check-in any item."""
    # Query 1: Fetch checkout
    result = await db.execute(select(Checkout).where(Checkout.id == checkout_id))
    checkout = result.scalar_one_or_none()

    if not checkout:
        raise HTTPException(status_code=404, detail="Checkout not found")

    if checkout.status not in [CheckoutStatus.active, CheckoutStatus.overdue]:
        raise HTTPException(status_code=400, detail="This checkout is not active")

    # Query 2: Fetch item
    item_result = await db.execute(
        select(CatalogItem).where(CatalogItem.id == checkout.item_id)
    )
    item = item_result.scalar_one_or_none()

    # Update checkout
    checkout.status = CheckoutStatus.returned
    checkout.returned_at = utc_now()

    # Query 3: Process expired holds
    await process_expired_holds(db, item_id=checkout.item_id)

    # Query 4: Get next hold
    hold_result = await db.execute(
        select(Hold)
        .where(Hold.item_id == checkout.item_id, Hold.status == HoldStatus.pending)
        .order_by(Hold.position)
    )
    next_hold = hold_result.scalar_one_or_none()

    # Update hold and item status
    if next_hold:
        item.status = ItemStatus.on_hold
        next_hold.status = HoldStatus.ready
        next_hold.notified_at = utc_now()

        # Query 5: Fetch hold patron
        hold_user_result = await db.execute(select(User).where(User.id == next_hold.user_id))
        hold_user = hold_user_result.scalar_one_or_none()
        hold_expiry = await get_user_hold_expiry(hold_user, db) if hold_user else HOLD_EXPIRY_DAYS
        next_hold.expires_at = utc_now() + timedelta(days=hold_expiry)
    else:
        item.status = ItemStatus.available

    await db.commit()
    await db.refresh(checkout)

    # Invalidate cache
    await invalidate_catalog_cache()

    # Send notification
    if next_hold and item:
        await notify_hold_ready(next_hold, item, db)

    return CheckoutResponse(
        id=checkout.id,
        user_id=checkout.user_id,
        item_id=checkout.item_id,
        status=checkout.status,
        checked_out_at=checkout.checked_out_at,
        due_date=checkout.due_date,
        returned_at=checkout.returned_at,
        renewal_count=checkout.renewal_count,
        item_title=item.title if item else None,
        item_author=item.author if item else None,
    )
```

**Issues**:
- 61 lines of business logic in endpoint
- 5+ direct database queries
- Complex hold processing logic scattered in endpoint
- Notification sending mixed with database operations
- No transaction management visible
- Multiple helper function calls without clear flow

### After (Refactored Implementation)
```python
@router.post("/checkin/{checkout_id}", response_model=CheckoutResponse)
async def staff_checkin(
    checkout_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Staff check-in any item by checkout ID.

    Delegates to CheckoutFacadeService to handle:
    - Checkout validation
    - Item lookup
    - Hold processing and expiry
    - Notification sending
    - Database mutations
    - Cache invalidation

    Args:
        checkout_id: ID of the checkout to return
        staff_user: Authenticated staff user
        db: Database session

    Returns:
        CheckoutResponse with updated checkout details

    Raises:
        HTTPException: 404 if checkout not found
        HTTPException: 400 if checkout is not in active/overdue status
    """
    try:
        logger.info(
            f"Staff checkin initiated: checkout_id={checkout_id}, staff_id={staff_user.id}"
        )

        facade_service = CheckoutFacadeService(db)
        result = await facade_service.staff_checkin(
            checkout_id=checkout_id,
            staff_user=staff_user,
        )

        logger.info(
            f"Staff checkin completed: checkout_id={checkout_id}, "
            f"patron_id={result['checkout'].user_id}"
        )
        return result["checkout"]

    except HTTPException:
        raise
    except Exception as e:
        logger.error(
            f"Staff checkin failed: checkout_id={checkout_id}, error={str(e)}",
            exc_info=True
        )
        raise HTTPException(status_code=500, detail="Internal server error during checkin")
```

**Benefits**:
- 30 lines: clean HTTP contract
- All business logic in `CheckoutFacadeService.staff_checkin()`
- Clear logging with operation tracking
- Simplified error handling
- Service method handles transaction, holds, notifications, caching
- Easy to test independently

---

## Example 3: List Checkouts with Pagination

### Before (Original Implementation)
```python
@router.get("/checkouts", response_model=CheckoutListResponse)
async def list_all_checkouts(
    patron_id: Optional[int] = Query(None, description="Filter by patron ID"),
    status: Optional[CheckoutStatus] = Query(None, description="Filter by status"),
    overdue_only: bool = Query(False, description="Show only overdue checkouts"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get all active checkouts with filters."""
    # Build base query
    query = (
        select(Checkout, CatalogItem, User)
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .join(User, Checkout.user_id == User.id)
    )
    count_query = select(func.count(Checkout.id))

    # Apply status filter
    if status:
        query = query.where(Checkout.status == status)
        count_query = count_query.where(Checkout.status == status)
    else:
        query = query.where(
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue])
        )
        count_query = count_query.where(
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue])
        )

    # Apply patron filter
    if patron_id:
        query = query.where(Checkout.user_id == patron_id)
        count_query = count_query.where(Checkout.user_id == patron_id)

    # Apply overdue filter
    if overdue_only:
        now = utc_now()
        query = query.where(Checkout.due_date < now)
        count_query = count_query.where(Checkout.due_date < now)

    # Execute count query
    total_result = await db.execute(count_query)
    total_count = total_result.scalar() or 0

    # Execute data query with pagination
    result = await db.execute(
        query.order_by(Checkout.due_date).offset(offset).limit(limit)
    )
    rows = result.all()

    # Build response
    checkouts = [
        CheckoutResponse(
            id=checkout.id,
            user_id=checkout.user_id,
            item_id=checkout.item_id,
            status=checkout.status,
            checked_out_at=checkout.checked_out_at,
            due_date=checkout.due_date,
            returned_at=checkout.returned_at,
            renewal_count=checkout.renewal_count,
            item_title=item.title,
            item_author=item.author,
        )
        for checkout, item, user in rows
    ]

    return CheckoutListResponse(checkouts=checkouts, total_count=total_count)
```

**Issues**:
- 50 lines of query building logic
- Complex filter composition
- Two separate query executions
- Manual response construction
- Difficult to test query logic
- Hard to modify filters

### After (Refactored Implementation)
```python
@router.get("/checkouts", response_model=CheckoutListResponse)
async def list_all_checkouts(
    patron_id: Optional[int] = Query(None, description="Filter by patron ID"),
    status: Optional[CheckoutStatus] = Query(None, description="Filter by status"),
    overdue_only: bool = Query(False, description="Show only overdue checkouts"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get all checkouts with advanced filtering.

    Delegates to CheckoutFacadeService to handle:
    - Query construction with joins
    - Filtering by status, patron, overdue
    - Pagination
    - Total count calculation

    Args:
        patron_id: Optional filter by patron ID
        status: Optional filter by checkout status
        overdue_only: If True, only return overdue checkouts
        limit: Items per page (1-200)
        offset: Pagination offset
        staff_user: Authenticated staff user
        db: Database session

    Returns:
        CheckoutListResponse with checkouts and total_count

    Raises:
        HTTPException: 400 for invalid query parameters
    """
    try:
        logger.info(
            f"List checkouts requested: patron_id={patron_id}, status={status}, "
            f"overdue_only={overdue_only}, limit={limit}, offset={offset}, "
            f"staff_id={staff_user.id}"
        )

        facade_service = CheckoutFacadeService(db)
        result = await facade_service.list_checkouts(
            patron_id=patron_id,
            status=status,
            overdue_only=overdue_only,
            limit=limit,
            offset=offset,
            staff_user=staff_user,
        )

        logger.info(
            f"List checkouts completed: returned {len(result['checkouts'])} of "
            f"{result['total_count']} total"
        )
        return CheckoutListResponse(
            checkouts=result["checkouts"],
            total_count=result["total_count"]
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(
            f"List checkouts failed: patron_id={patron_id}, status={status}, "
            f"error={str(e)}",
            exc_info=True
        )
        raise HTTPException(status_code=500, detail="Internal server error listing checkouts")
```

**Benefits**:
- 45 lines: clean endpoint with logging
- All query logic in `CheckoutFacadeService.list_checkouts()`
- Detailed operational logging (results summary)
- Error context includes filters
- Service method handles query optimization
- Easy to modify filters in one place

---

## Error Handling Pattern

### Consistent Pattern Across All Endpoints
```python
try:
    logger.info("Operation initiated: <context>")

    facade_service = CheckoutFacadeService(db)
    result = await facade_service.operation(...)

    logger.info("Operation completed: <context>")
    return result

except HTTPException:
    # Service may raise HTTPException for expected errors
    # Re-raise to let FastAPI handle it
    raise

except Exception as e:
    # Unexpected errors: log with full context
    logger.error("Operation failed: <context>", exc_info=True)

    # Return generic error to client
    raise HTTPException(status_code=500, detail="Error message")
```

### Benefits
- Service exceptions (404, 400) propagate directly to client
- Unexpected errors logged with stack trace
- No sensitive details leaked to client
- Consistent error response across endpoints
- Clear separation between expected and unexpected errors

---

## Logging Strategy

### Operational Context
Each endpoint logs:
1. **Input**: All relevant parameters
2. **Actor**: staff_user.id (for audit trail)
3. **Duration**: Between "initiated" and "completed"
4. **Output**: Key results (ids, counts)
5. **Errors**: Full exception context

### Example Log Sequence for Checkout Operation
```
INFO: Staff checkout initiated: patron_id=123, barcode=ABC123, staff_id=456
INFO: Staff checkout completed: checkout_id=789, patron_id=123

# Or on error:
ERROR: Staff checkout failed: patron_id=123, barcode=ABC123, error=Patron not found
```

### Log Levels
- **INFO**: Operation start and completion
- **ERROR**: Unexpected exceptions with stack trace
- **HTTPException**: Handled as FastAPI responses (implicit)

---

## Testing Implications

### Endpoint Unit Tests
```python
async def test_staff_checkout_endpoint():
    """Test HTTP contract only."""
    # Arrange
    checkout_data = StaffCheckout(patron_id=1, barcode="ABC123")
    mock_db = AsyncMock(spec=AsyncSession)
    mock_user = User(id=1, role=UserRole.STAFF)

    # Act
    response = await staff_checkout(checkout_data, mock_user, mock_db)

    # Assert
    assert isinstance(response, CheckoutResponse)
    assert response.id > 0
```

### Service Unit Tests
```python
async def test_facade_staff_checkout():
    """Test business logic in isolation."""
    # Arrange
    db = await setup_test_db()
    facade = CheckoutFacadeService(db)

    # Act
    result = await facade.staff_checkout(
        patron_id=1, barcode="ABC123", staff_user=test_user
    )

    # Assert
    assert result.id > 0
    assert await db.execute(select(Checkout)) > 0
```

### Integration Tests
```python
async def test_checkout_flow_e2e():
    """Test complete checkout operation."""
    # Arrange
    client = TestClient(app)

    # Act
    response = client.post(
        "/staff/checkout",
        json={"patron_id": 1, "barcode": "ABC123"},
        headers={"Authorization": "Bearer <token>"}
    )

    # Assert
    assert response.status_code == 200
    assert response.json()["id"] > 0
```

---

## Migration Checklist

For implementing similar refactoring in other routers:

- [ ] Identify business logic methods in target service
- [ ] Map router endpoints to service methods
- [ ] Create endpoint wrappers with logging
- [ ] Implement consistent error handling
- [ ] Update docstrings with delegation info
- [ ] Verify backward compatibility
- [ ] Add unit tests for endpoints
- [ ] Add integration tests for complete flows
- [ ] Document changes in summary
- [ ] Prepare migration guide
- [ ] Plan phased deployment

---

## Conclusion

The refactoring achieves:
1. **Separation of Concerns**: HTTP handling vs business logic
2. **Code Reuse**: Service methods usable from multiple routers
3. **Consistency**: Same validation and behavior everywhere
4. **Maintainability**: Single place to fix bugs or add features
5. **Testability**: Service logic testable independently
6. **Observability**: Comprehensive logging at endpoint level

This pattern should be applied to other routers (e.g., `circulation.py`) for consistency across the codebase.
