"""
Acquisition - Selection List API Endpoints

Provides endpoints for:
- Selection list (wishlist) management
- Converting selection items to purchase orders
"""
from datetime import datetime, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ...core.database import get_db
from ...models.acquisition import (
    Fund, PurchaseOrder, PurchaseOrderItem,
    SelectionListItem, SelectionPriority, Vendor
)
from ...models.user import User, UserRole
from ...schemas.acquisition import (
    ConvertToPoRequest, PurchaseOrderResponse,
    SelectionItemCreate, SelectionItemListResponse, SelectionItemResponse
)
from .auth import get_current_user

router = APIRouter(prefix="/acquisition", tags=["acquisition-selection"])


def require_staff(user: User):
    """Require user to be staff or higher"""
    if user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Staff access required")


@router.get("/selection-list", response_model=SelectionItemListResponse)
async def list_selection_items(
    priority: SelectionPriority | None = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List selection list items (wishlist)"""
    require_staff(current_user)

    query = select(SelectionListItem).options(
        selectinload(SelectionListItem.requested_by)
    )
    count_query = select(func.count(SelectionListItem.id))

    if priority:
        query = query.where(SelectionListItem.priority == priority)
        count_query = count_query.where(SelectionListItem.priority == priority)

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    offset = (page - 1) * per_page
    query = (
        query.offset(offset)
        .limit(per_page)
        .order_by(SelectionListItem.created_at.desc())
    )

    result = await db.execute(query)
    items = result.scalars().all()

    response_items = []
    for item in items:
        item_response = SelectionItemResponse.model_validate(item)
        item_response.requested_by_name = (
            item.requested_by.full_name if item.requested_by else None
        )
        response_items.append(item_response)

    return SelectionItemListResponse(
        items=response_items,
        total=total,
        page=page,
        per_page=per_page,
    )


@router.post("/selection-list", response_model=SelectionItemResponse, status_code=status.HTTP_201_CREATED)
async def add_selection_item(
    item_in: SelectionItemCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Add item to selection list with validation and duplicate detection"""
    require_staff(current_user)

    # Validate ISBN format if provided (basic ISBN-10 or ISBN-13 validation)
    if item_in.isbn:
        isbn_clean = item_in.isbn.replace("-", "").replace(" ", "")
        if not (len(isbn_clean) == 10 or len(isbn_clean) == 13):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid ISBN format. ISBN must be 10 or 13 digits."
            )

    # Check for duplicates
    if item_in.isbn:
        # Check by ISBN
        isbn_result = await db.execute(
            select(SelectionListItem).where(
                SelectionListItem.isbn == item_in.isbn
            )
        )
        if isbn_result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Item with ISBN {item_in.isbn} is already in the selection list"
            )
    else:
        # Check by title + author combo
        dup_result = await db.execute(
            select(SelectionListItem).where(
                SelectionListItem.title == item_in.title,
                SelectionListItem.author == item_in.author,
            )
        )
        if dup_result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Item '{item_in.title}' by {item_in.author} is already in the selection list"
            )

    item = SelectionListItem(
        **item_in.model_dump(),
        requested_by_id=current_user.id,
    )
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return item


@router.get("/selection-list/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
@router.delete("/selection-list/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_selection_item(
    item_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Remove item from selection list"""
    require_staff(current_user)

    result = await db.execute(
        select(SelectionListItem).where(SelectionListItem.id == item_id)
    )
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Selection item not found")

    await db.delete(item)
    await db.commit()
    return None


@router.get("/selection-list/convert-to-po", response_model=PurchaseOrderResponse, status_code=status.HTTP_201_CREATED)
@router.post("/selection-list/convert-to-po", response_model=PurchaseOrderResponse, status_code=status.HTTP_201_CREATED)
async def convert_to_purchase_order(
    request: ConvertToPoRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Convert selection list items to a purchase order"""
    require_staff(current_user)

    # Verify vendor and fund exist
    vendor_result = await db.execute(
        select(Vendor).where(Vendor.id == request.vendor_id)
    )
    if not vendor_result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vendor not found")

    fund_result = await db.execute(select(Fund).where(Fund.id == request.fund_id))
    if not fund_result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Fund not found")

    # Get selection items
    result = await db.execute(
        select(SelectionListItem).where(
            SelectionListItem.id.in_(request.selection_item_ids)
        )
    )
    selection_items = result.scalars().all()

    if not selection_items:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No valid selection items found")

    try:
        # Generate PO number
        count_result = await db.execute(select(func.count(PurchaseOrder.id)))
        po_count = count_result.scalar() or 0
        po_number = f"PO-{datetime.now().strftime('%Y%m')}-{po_count + 1:04d}"

        # Create purchase order
        po = PurchaseOrder(
            po_number=po_number,
            vendor_id=request.vendor_id,
            fund_id=request.fund_id,
            created_by_id=current_user.id,
        )
        db.add(po)
        await db.flush()

        # Create PO items from selection items
        total = Decimal("0.00")
        for sel_item in selection_items:
            po_item = PurchaseOrderItem(
                purchase_order_id=po.id,
                title=sel_item.title,
                author=sel_item.author,
                isbn=sel_item.isbn,
                quantity=1,
                unit_price=sel_item.estimated_price or Decimal("0.00"),
            )
            db.add(po_item)
            total += sel_item.estimated_price or Decimal("0.00")

            # Remove from selection list
            db.delete(sel_item)

        po.total_amount = total
        await db.commit()
        await db.refresh(po)

        return po
    except Exception as e:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Failed to convert to purchase order: {str(e)}"
        )
