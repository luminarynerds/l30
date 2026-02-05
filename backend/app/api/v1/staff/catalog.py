"""
Staff - Catalog Management API Endpoints

Provides endpoints for:
- Catalog search
- Catalog item CRUD
"""
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.catalog import CatalogItem
from ....models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ....models.user import User
from ....schemas.catalog import CatalogItemCreate, CatalogItemResponse, CatalogItemUpdate
from ..dependencies import require_staff

router = APIRouter(prefix="/staff", tags=["staff-catalog"])


class CatalogSearchResponse(BaseModel):
    items: list[CatalogItemResponse]
    total: int
    page: int
    per_page: int
    pages: int


@router.get("/catalog/items", response_model=CatalogSearchResponse)
async def staff_list_catalog_items(
    q: Optional[str] = Query(None, description="Search query"),
    item_type: Optional[str] = Query(None, description="Filter by item type"),
    status: Optional[str] = Query(None, description="Filter by status"),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List catalog items with staff access. Alias for the search endpoint."""
    query = select(CatalogItem)
    count_query = select(func.count(CatalogItem.id))

    if q:
        search = f"%{q}%"
        search_filter = or_(
            CatalogItem.title.ilike(search),
            CatalogItem.author.ilike(search),
            CatalogItem.isbn.ilike(search),
            CatalogItem.barcode.ilike(search),
            CatalogItem.subjects.ilike(search),
        )
        query = query.where(search_filter)
        count_query = count_query.where(search_filter)

    if item_type:
        query = query.where(CatalogItem.item_type == item_type)
        count_query = count_query.where(CatalogItem.item_type == item_type)

    if status:
        query = query.where(CatalogItem.status == status)
        count_query = count_query.where(CatalogItem.status == status)

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    offset = (page - 1) * per_page
    query = query.offset(offset).limit(per_page).order_by(CatalogItem.title)

    result = await db.execute(query)
    items = result.scalars().all()

    return CatalogSearchResponse(
        items=[CatalogItemResponse.model_validate(item) for item in items],
        total=total,
        page=page,
        per_page=per_page,
        pages=(total + per_page - 1) // per_page if total > 0 else 0,
    )


@router.get("/catalog", response_model=CatalogSearchResponse)
async def staff_search_catalog(
    q: Optional[str] = Query(None, description="Search query"),
    item_type: Optional[str] = Query(None, description="Filter by item type"),
    status: Optional[str] = Query(None, description="Filter by status"),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Search catalog items with staff access."""
    query = select(CatalogItem)
    count_query = select(func.count(CatalogItem.id))

    if q:
        search = f"%{q}%"
        search_filter = or_(
            CatalogItem.title.ilike(search),
            CatalogItem.author.ilike(search),
            CatalogItem.isbn.ilike(search),
            CatalogItem.barcode.ilike(search),
            CatalogItem.subjects.ilike(search),
        )
        query = query.where(search_filter)
        count_query = count_query.where(search_filter)

    if item_type:
        query = query.where(CatalogItem.item_type == item_type)
        count_query = count_query.where(CatalogItem.item_type == item_type)

    if status:
        query = query.where(CatalogItem.status == status)
        count_query = count_query.where(CatalogItem.status == status)

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    offset = (page - 1) * per_page
    query = query.offset(offset).limit(per_page).order_by(CatalogItem.title)

    result = await db.execute(query)
    items = result.scalars().all()

    return CatalogSearchResponse(
        items=[CatalogItemResponse.model_validate(item) for item in items],
        total=total,
        page=page,
        per_page=per_page,
        pages=(total + per_page - 1) // per_page if total > 0 else 0,
    )


@router.post("/catalog", response_model=CatalogItemResponse, status_code=status.HTTP_201_CREATED)
async def staff_create_catalog_item(
    item_in: CatalogItemCreate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Create a new catalog item (staff only)."""
    item = CatalogItem(**item_in.model_dump())
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return item


@router.get("/catalog/{item_id}", response_model=CatalogItemResponse)
async def staff_get_catalog_item(
    item_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get a catalog item by ID (staff only)."""
    result = await db.execute(select(CatalogItem).where(CatalogItem.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")
    return item


@router.put("/catalog/{item_id}", response_model=CatalogItemResponse)
async def staff_update_catalog_item(
    item_id: int,
    item_in: CatalogItemUpdate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Update a catalog item (staff only)."""
    result = await db.execute(select(CatalogItem).where(CatalogItem.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")

    update_data = item_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(item, field, value)

    await db.commit()
    await db.refresh(item)
    return item


@router.delete("/catalog/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def staff_delete_catalog_item(
    item_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Delete a catalog item (staff only)."""
    result = await db.execute(select(CatalogItem).where(CatalogItem.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")

    # Check for active checkouts
    checkout_result = await db.execute(
        select(func.count(Checkout.id)).where(
            Checkout.item_id == item_id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
    )
    active_checkouts = checkout_result.scalar() or 0
    if active_checkouts > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot delete item with {active_checkouts} active checkout(s)",
        )

    # Check for pending holds
    hold_result = await db.execute(
        select(func.count(Hold.id)).where(
            Hold.item_id == item_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
    )
    active_holds = hold_result.scalar() or 0
    if active_holds > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot delete item with {active_holds} active hold(s)",
        )

    await db.delete(item)
    await db.commit()
