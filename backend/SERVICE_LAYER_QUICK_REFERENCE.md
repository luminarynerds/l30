# Service Layer Quick Reference Guide

## File Locations

| Component | Path | Purpose |
|-----------|------|---------|
| PO Facade | `/opt/lsc/backend/app/services/po_facade_service.py` | Purchase order orchestration |
| Checkout Facade | `/opt/lsc/backend/app/services/checkout_facade_service.py` | Staff circulation operations |
| Discovery Facade | `/opt/lsc/backend/app/services/discovery_facade_service.py` | Indie ebook discovery |
| PO Repository | `/opt/lsc/backend/app/services/repositories/po_repository.py` | PO data access |
| Book Repository | `/opt/lsc/backend/app/services/repositories/book_repository.py` | Indie ebook data access |

---

## Quick Start: Using Services

### POFacadeService

```python
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import Depends
from ...core.database import get_db
from ...services.po_facade_service import POFacadeService
from ...models.user import User
from .auth import get_current_user

@router.post("/purchase-orders")
async def create_purchase_order(
    po_in: PurchaseOrderCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new purchase order"""
    service = POFacadeService(db)
    return await service.create_purchase_order(po_in, current_user)

@router.get("/purchase-orders")
async def list_purchase_orders(
    status: Optional[PurchaseOrderStatus] = None,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List purchase orders"""
    service = POFacadeService(db)
    return await service.list_purchase_orders(
        status=status,
        page=page,
        per_page=per_page,
        current_user=current_user,
    )
```

### With Callbacks (Email/Events)

```python
@router.patch("/purchase-orders/{po_id}/submit-for-approval")
async def submit_for_approval(
    po_id: int,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Submit purchase order for approval"""
    service = POFacadeService(db)

    async def notify_directors_callback(po):
        # Load relationships
        await db.refresh(po, ["vendor", "fund", "created_by", "items"])

        # Send emails in parallel
        directors_result = await db.execute(
            select(User).where(
                User.role.in_([UserRole.ADMIN, UserRole.SUPER_ADMIN])
            )
        )
        directors = directors_result.scalars().all()
        director_emails = [d.email for d in directors if d.email]

        email_content = render_po_submitted_email(po)

        async def _send_emails():
            tasks = [
                send_email(
                    to_email=email,
                    subject=f"PO {po.po_number} Awaiting Approval",
                    html_content=email_content,
                )
                for email in director_emails
            ]
            await asyncio.gather(*tasks, return_exceptions=True)

        background_tasks.add_task(asyncio.create_task, _send_emails())

    return await service.submit_for_approval(
        po_id,
        current_user,
        notify_directors_callback=notify_directors_callback,
    )
```

### CheckoutFacadeService

```python
from ...services.checkout_facade_service import CheckoutFacadeService
from .dependencies import require_staff

@router.post("/staff/checkout")
async def staff_checkout(
    checkout_data: StaffCheckout,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff checkout an item FOR a patron"""
    service = CheckoutFacadeService(db)
    return await service.staff_checkout(
        checkout_data.patron_id,
        checkout_data.barcode,
        staff_user,
    )

@router.get("/staff/checkouts")
async def list_all_checkouts(
    patron_id: Optional[int] = None,
    status: Optional[CheckoutStatus] = None,
    limit: int = Query(50, ge=1, le=200),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get all active checkouts with filters"""
    service = CheckoutFacadeService(db)
    return await service.list_checkouts(
        patron_id=patron_id,
        status=status,
        limit=limit,
        staff_user=staff_user,
    )
```

### DiscoveryFacadeService

```python
from ...services.discovery_facade_service import DiscoveryFacadeService

@router.get("/indie/public/discover")
async def get_discovery_page(db: AsyncSession = Depends(get_db)):
    """Get discovery landing page"""
    service = DiscoveryFacadeService(db)
    return await service.get_discovery_page()

@router.get("/indie/public/book/{slug}")
async def get_book_detail(slug: str, db: AsyncSession = Depends(get_db)):
    """Get book detail page"""
    service = DiscoveryFacadeService(db)
    return await service.get_book_detail(slug)

@router.get("/indie/public/genre/{genre}")
async def get_genre_page(
    genre: str,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    sort: str = Query("popular", pattern="^(popular|new|rating)$"),
    db: AsyncSession = Depends(get_db),
):
    """Get books by genre"""
    service = DiscoveryFacadeService(db)
    return await service.get_genre_page(genre, page, per_page, sort)
```

---

## Repository Usage

### PORepository

```python
from ...services.repositories.po_repository import PORepository

repo = PORepository()

# Get PO with relationships
po = await repo.get_purchase_order_by_id(
    db,
    po_id=123,
    with_items=True,
    with_relationships=True,
)

# List with filters
orders, total = await repo.list_purchase_orders(
    db,
    status=PurchaseOrderStatus.APPROVED,
    vendor_id=5,
    page=1,
    per_page=20,
)

# Create catalog item when receiving
catalog_item = await repo.create_catalog_item(
    db,
    title="The Great Book",
    author="John Doe",
    isbn="1234567890",
)
```

### BookRepository

```python
from ...services.repositories.book_repository import BookRepository

repo = BookRepository()

# Get approved ebook
ebook = await repo.get_approved_ebook(db, ebook_id=42)

# Get discovery content
featured = await repo.get_featured_ebooks(db, limit=6)
trending = await repo.get_trending_ebooks(db, limit=8)

# Get books by author
books, total = await repo.get_author_books(
    db,
    author_id=10,
    page=1,
    per_page=20,
)

# Get genre page data
books, total = await repo.get_ebooks_by_genre(
    db,
    genre="Mystery",
    page=1,
    per_page=20,
    sort="popular",
)

# Get similar books
similar = await repo.get_similar_ebooks(db, ebook_id=42, limit=6)

# Infinite scroll feed
books = await repo.get_discovery_feed(
    db,
    cursor=100,  # Last seen ID
    limit=20,
    genre="Romance",
)
```

---

## Service Method Patterns

### Authorization in Service

```python
# In service
def _require_staff(self, user: User) -> None:
    """Verify user is staff or higher."""
    if user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(status_code=403, detail="Staff access required")

# In endpoint
@router.post("/something")
async def endpoint(current_user: User = Depends(get_current_user), ...):
    service = SomeService(db)
    # Authorization happens inside service method
    return await service.some_operation(current_user)
```

### Validation in Service

```python
# In service
async def create_purchase_order(self, po_in: PurchaseOrderCreate, current_user: User):
    # Validate fund exists
    fund = await self.repo.get_fund_by_id(self.db, po_in.fund_id)
    if not fund:
        raise HTTPException(status_code=404, detail="Fund not found")

    # Validate fund status
    if fund.status != FundStatus.ACTIVE:
        raise HTTPException(status_code=400, detail="Fund is not active")

    # Validate date logic
    order_date = po_in.order_date or date.today()
    if order_date.year != fund.fiscal_year:
        raise HTTPException(status_code=400, detail="Order date mismatch")
```

### Callbacks for Side Effects

```python
# In service method
async def submit_for_approval(
    self,
    po_id: int,
    current_user: User,
    notify_directors_callback=None,  # Optional callback
):
    # ... business logic ...

    # Call the callback if provided
    if notify_directors_callback:
        await notify_directors_callback(po)

# In endpoint
async def notify_callback(po):
    # Send emails, log events, etc.
    ...

await service.submit_for_approval(
    po_id,
    current_user,
    notify_directors_callback=notify_callback,
)
```

---

## Testing Examples

### Unit Test Service (Mock Repository)

```python
import pytest
from unittest.mock import AsyncMock, MagicMock
from ...services.po_facade_service import POFacadeService
from ...models.acquisition import PurchaseOrderStatus

@pytest.mark.asyncio
async def test_create_purchase_order_success():
    # Setup
    db = AsyncMock()
    service = POFacadeService(db)

    # Mock repository
    service.repo.get_fund_by_id = AsyncMock(
        return_value=MagicMock(status="ACTIVE", fiscal_year=2026)
    )
    service.repo.get_po_count = AsyncMock(return_value=5)

    # Test
    po_in = PurchaseOrderCreate(
        vendor_id=1,
        fund_id=1,
        order_date=date.today(),
    )
    user = MagicMock(id=1, role=UserRole.STAFF)

    result = await service.create_purchase_order(po_in, user)

    # Assert
    assert result.po_number == "PO-202601-0006"
    db.add.assert_called_once()
    db.commit.assert_called_once()
```

### Integration Test Repository

```python
@pytest.mark.asyncio
async def test_list_purchase_orders_filters(async_db_session):
    # Setup test data
    po1 = PurchaseOrder(
        po_number="PO-001",
        status=PurchaseOrderStatus.DRAFT,
        vendor_id=1,
    )
    po2 = PurchaseOrder(
        po_number="PO-002",
        status=PurchaseOrderStatus.APPROVED,
        vendor_id=1,
    )
    async_db_session.add_all([po1, po2])
    await async_db_session.commit()

    # Test
    repo = PORepository()
    orders, total = await repo.list_purchase_orders(
        async_db_session,
        status=PurchaseOrderStatus.APPROVED,
    )

    # Assert
    assert len(orders) == 1
    assert orders[0].po_number == "PO-002"
    assert total == 1
```

---

## Common Patterns

### Pagination Pattern

```python
# Repository
async def list_items(db, page: int = 1, per_page: int = 20):
    query = select(Model)
    count_result = await db.execute(select(func.count(Model.id)))
    total = count_result.scalar() or 0

    offset = (page - 1) * per_page
    result = await db.execute(query.offset(offset).limit(per_page))
    items = result.scalars().all()

    return items, total

# Service
async def list_items(self, page: int = 1, per_page: int = 20):
    items, total = await self.repo.list_items(self.db, page, per_page)
    return {
        "items": [ItemResponse.model_validate(i) for i in items],
        "total": total,
        "page": page,
        "per_page": per_page,
    }
```

### Eager Loading Pattern

```python
# Repository
result = await db.execute(
    select(Model)
    .options(
        selectinload(Model.vendor),
        selectinload(Model.fund),
        selectinload(Model.items),
    )
    .where(Model.id == id)
)
item = result.scalar_one_or_none()
```

### Transaction Pattern

```python
# Service
try:
    db.add(item1)
    db.add(item2)
    await db.flush()  # Validate before final commit

    # More operations...

    await db.commit()
except Exception as e:
    await db.rollback()
    raise HTTPException(status_code=500, detail=str(e))
```

---

## Performance Tips

1. **Always use selectinload() for relationships**
   ```python
   .options(selectinload(Model.vendor))
   ```

2. **Use cursor-based pagination for large datasets**
   ```python
   query.where(Model.id < cursor)
   ```

3. **Filter at database level, not in Python**
   ```python
   # Good
   query.where(Model.status == status)

   # Bad
   items = [i for i in items if i.status == status]
   ```

4. **Use group_by and count for aggregates**
   ```python
   select(Model.status, func.count(Model.id))
   .group_by(Model.status)
   ```

5. **Batch operations when possible**
   ```python
   db.add_all(items)  # Better than add() in loop
   ```

---

## Debugging Checklist

- [ ] Service has appropriate role checks
- [ ] Repository methods use eager loading
- [ ] Response models match endpoint return type
- [ ] Callbacks are optional (don't break if None)
- [ ] All database sessions are async
- [ ] Type hints are present throughout
- [ ] Docstrings explain parameters and returns
- [ ] Error handling includes status codes
- [ ] Pagination defaults are reasonable
- [ ] Queries avoid N+1 problems

---

## Next Steps (Phase 2)

1. Refactor routers to use services
2. Write unit tests for services
3. Write integration tests for repositories
4. Write E2E tests for refactored routers
5. Create similar services for remaining priorities
