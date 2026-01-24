"""
Acquisition API routes for Little Schitt Creek Library.
Handles funds, vendors, selection list, and purchase orders.
"""

from datetime import date, datetime
from decimal import Decimal

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ...core.database import get_db
from ...core.email import send_email
from ...core.input_validation import input_validator
from ...models.acquisition import (Fund, FundStatus, PurchaseOrder,
                                   PurchaseOrderItem, PurchaseOrderStatus,
                                   SelectionListItem, SelectionPriority,
                                   SelectionSource, Vendor)
from ...models.catalog import CatalogItem
from ...models.inventory import AcquisitionSource, ItemCondition, ItemCopy
from ...models.lifecycle import LifecycleEventType
from ...models.user import User, UserRole
from ...schemas.acquisition import (ApprovalRequest, ConvertToPoRequest,
                                    ExternalSearchResponse,
                                    ExternalSearchResult, FundCreate,
                                    FundResponse, FundRolloverRequest,
                                    FundUpdate, POItemCreate, POItemResponse,
                                    POItemUpdate, PurchaseOrderCreate,
                                    PurchaseOrderDetail, PurchaseOrderResponse,
                                    PurchaseOrderUpdate, ReceiveItemsRequest,
                                    RejectionRequest, SelectionItemCreate,
                                    SelectionItemResponse, VendorCreate,
                                    VendorResponse, VendorUpdate)
from ...services.email_templates import (render_po_approved_email,
                                         render_po_rejected_email,
                                         render_po_submitted_email,
                                         render_vendor_email)
from ...services.po_pdf import generate_po_pdf
from .auth import get_current_user
from .lifecycle import create_lifecycle_event

router = APIRouter(prefix="/acquisition", tags=["acquisition"])


def generate_barcode() -> str:
    """Generate a unique barcode for item copies"""
    import uuid

    return f"LSC-{uuid.uuid4().hex[:8].upper()}"


# ============ Authorization Helpers ============


def require_staff(user: User):
    """Require user to be staff or higher"""
    if user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(status_code=403, detail="Staff access required")


def require_director(user: User):
    """Require user to be admin/director for approvals"""
    if user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(
            status_code=403, detail="Director access required for approvals"
        )


# ============ Fund Routes ============


@router.get("/funds", response_model=dict)
async def list_funds(
    fiscal_year: int | None = Query(None),
    status: FundStatus | None = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all funds with optional filters"""
    require_staff(current_user)

    query = select(Fund)
    count_query = select(func.count(Fund.id))

    if fiscal_year:
        query = query.where(Fund.fiscal_year == fiscal_year)
        count_query = count_query.where(Fund.fiscal_year == fiscal_year)

    if status:
        query = query.where(Fund.status == status)
        count_query = count_query.where(Fund.status == status)

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    offset = (page - 1) * per_page
    query = query.offset(offset).limit(per_page).order_by(Fund.name)

    result = await db.execute(query)
    funds = result.scalars().all()

    return {
        "items": [FundResponse.model_validate(f) for f in funds],
        "total": total,
        "page": page,
        "per_page": per_page,
    }


@router.post("/funds", response_model=FundResponse)
async def create_fund(
    fund_in: FundCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new fund"""
    require_director(current_user)

    # Check for duplicate code
    existing = await db.execute(select(Fund).where(Fund.code == fund_in.code))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Fund code already exists")

    fund = Fund(**fund_in.model_dump())
    db.add(fund)
    await db.commit()
    await db.refresh(fund)
    return fund


@router.get("/funds/{fund_id}", response_model=FundResponse)
async def get_fund(
    fund_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get fund details"""
    require_staff(current_user)

    result = await db.execute(select(Fund).where(Fund.id == fund_id))
    fund = result.scalar_one_or_none()
    if not fund:
        raise HTTPException(status_code=404, detail="Fund not found")
    return fund


@router.patch("/funds/{fund_id}", response_model=FundResponse)
async def update_fund(
    fund_id: int,
    fund_in: FundUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a fund"""
    require_director(current_user)

    result = await db.execute(select(Fund).where(Fund.id == fund_id))
    fund = result.scalar_one_or_none()
    if not fund:
        raise HTTPException(status_code=404, detail="Fund not found")

    for field, value in fund_in.model_dump(exclude_unset=True).items():
        setattr(fund, field, value)

    await db.commit()
    await db.refresh(fund)
    return fund


@router.post("/funds/rollover", response_model=dict)
async def rollover_funds(
    request: FundRolloverRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Rollover funds from one fiscal year to another"""
    require_director(current_user)

    # Get source funds
    result = await db.execute(
        select(Fund).where(
            Fund.fiscal_year == request.source_fiscal_year,
            Fund.status == FundStatus.ACTIVE,
        )
    )
    source_funds = result.scalars().all()

    if not source_funds:
        raise HTTPException(
            status_code=404, detail="No active funds found for source fiscal year"
        )

    try:
        created_funds = []
        for source in source_funds:
            # Calculate new allocation
            new_allocation = source.allocated_amount
            if request.carry_forward_unspent:
                unspent = source.available_amount
                new_allocation = new_allocation + unspent

            # Create new fund
            new_fund = Fund(
                code=f"{source.code}-FY{request.target_fiscal_year}",
                name=source.name,
                description=source.description,
                fiscal_year=request.target_fiscal_year,
                allocated_amount=new_allocation,
            )
            db.add(new_fund)
            created_funds.append(new_fund)

            # Close source fund
            source.status = FundStatus.CLOSED

        await db.commit()

        return {
            "message": f"Rolled over {len(created_funds)} funds to FY{request.target_fiscal_year}",
            "funds_created": len(created_funds),
        }
    except Exception as e:
        await db.rollback()
        raise HTTPException(
            status_code=500, detail=f"Failed to rollover funds: {str(e)}"
        )


# ============ Vendor Routes ============


@router.get("/vendors", response_model=dict)
async def list_vendors(
    q: str | None = Query(None),
    is_active: bool | None = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List vendors"""
    require_staff(current_user)

    query = select(Vendor)
    count_query = select(func.count(Vendor.id))

    if q:
        search = f"%{q}%"
        search_filter = or_(
            Vendor.name.ilike(search),
            Vendor.contact_name.ilike(search),
        )
        query = query.where(search_filter)
        count_query = count_query.where(search_filter)

    if is_active is not None:
        query = query.where(Vendor.is_active == is_active)
        count_query = count_query.where(Vendor.is_active == is_active)

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    offset = (page - 1) * per_page
    query = query.offset(offset).limit(per_page).order_by(Vendor.name)

    result = await db.execute(query)
    vendors = result.scalars().all()

    return {
        "items": [VendorResponse.model_validate(v) for v in vendors],
        "total": total,
        "page": page,
        "per_page": per_page,
    }


@router.post("/vendors", response_model=VendorResponse)
async def create_vendor(
    vendor_in: VendorCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a vendor"""
    require_staff(current_user)

    vendor = Vendor(**vendor_in.model_dump())
    db.add(vendor)
    await db.commit()
    await db.refresh(vendor)
    return vendor


@router.get("/vendors/{vendor_id}", response_model=VendorResponse)
async def get_vendor(
    vendor_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get vendor details"""
    require_staff(current_user)

    result = await db.execute(select(Vendor).where(Vendor.id == vendor_id))
    vendor = result.scalar_one_or_none()
    if not vendor:
        raise HTTPException(status_code=404, detail="Vendor not found")
    return vendor


@router.patch("/vendors/{vendor_id}", response_model=VendorResponse)
async def update_vendor(
    vendor_id: int,
    vendor_in: VendorUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a vendor"""
    require_staff(current_user)

    result = await db.execute(select(Vendor).where(Vendor.id == vendor_id))
    vendor = result.scalar_one_or_none()
    if not vendor:
        raise HTTPException(status_code=404, detail="Vendor not found")

    for field, value in vendor_in.model_dump(exclude_unset=True).items():
        setattr(vendor, field, value)

    await db.commit()
    await db.refresh(vendor)
    return vendor


# ============ Selection List Routes ============


@router.get("/selection-list", response_model=dict)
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
        item_dict = SelectionItemResponse.model_validate(item).model_dump()
        item_dict["requested_by_name"] = (
            item.requested_by.full_name if item.requested_by else None
        )
        response_items.append(item_dict)

    return {
        "items": response_items,
        "total": total,
        "page": page,
        "per_page": per_page,
    }


@router.post("/selection-list", response_model=SelectionItemResponse)
async def add_selection_item(
    item_in: SelectionItemCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Add item to selection list"""
    require_staff(current_user)

    item = SelectionListItem(
        **item_in.model_dump(),
        requested_by_id=current_user.id,
    )
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return item


@router.delete("/selection-list/{item_id}")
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
        raise HTTPException(status_code=404, detail="Selection item not found")

    await db.delete(item)
    await db.commit()
    return {"message": "Item removed from selection list"}


@router.post("/selection-list/convert-to-po", response_model=PurchaseOrderResponse)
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
        raise HTTPException(status_code=404, detail="Vendor not found")

    fund_result = await db.execute(select(Fund).where(Fund.id == request.fund_id))
    if not fund_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Fund not found")

    # Get selection items
    result = await db.execute(
        select(SelectionListItem).where(
            SelectionListItem.id.in_(request.selection_item_ids)
        )
    )
    selection_items = result.scalars().all()

    if not selection_items:
        raise HTTPException(status_code=400, detail="No valid selection items found")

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
            status_code=500, detail=f"Failed to convert to purchase order: {str(e)}"
        )


# ============ External Search Routes ============


@router.get("/external-search", response_model=ExternalSearchResponse)
async def search_external_catalogs(
    q: str = Query(..., min_length=2),
    source: SelectionSource = Query(SelectionSource.OPEN_LIBRARY),
    current_user: User = Depends(get_current_user),
):
    """Search external catalogs (Open Library, Google Books)"""
    require_staff(current_user)

    results = []

    if source == SelectionSource.OPEN_LIBRARY:
        async with httpx.AsyncClient() as client:
            try:
                response = await client.get(
                    "https://openlibrary.org/search.json",
                    params={"q": q, "limit": 20},
                    timeout=10.0,
                )
                if response.status_code == 200:
                    data = response.json()
                    for doc in data.get("docs", [])[:20]:
                        results.append(
                            ExternalSearchResult(
                                source=SelectionSource.OPEN_LIBRARY,
                                source_id=doc.get("key", ""),
                                title=doc.get("title", "Unknown"),
                                author=", ".join(doc.get("author_name", [])[:3]),
                                isbn=(
                                    doc.get("isbn", [None])[0]
                                    if doc.get("isbn")
                                    else None
                                ),
                                cover_url=(
                                    f"https://covers.openlibrary.org/b/id/{doc.get('cover_i')}-M.jpg"
                                    if doc.get("cover_i")
                                    else None
                                ),
                                publisher=(
                                    doc.get("publisher", [None])[0]
                                    if doc.get("publisher")
                                    else None
                                ),
                                publication_year=doc.get("first_publish_year"),
                            )
                        )
            except Exception:
                pass  # Silently fail external search

    elif source == SelectionSource.GOOGLE_BOOKS:
        async with httpx.AsyncClient() as client:
            try:
                response = await client.get(
                    "https://www.googleapis.com/books/v1/volumes",
                    params={"q": q, "maxResults": 20},
                    timeout=10.0,
                )
                if response.status_code == 200:
                    data = response.json()
                    for item in data.get("items", [])[:20]:
                        vol = item.get("volumeInfo", {})
                        isbn = None
                        for ident in vol.get("industryIdentifiers", []):
                            if ident.get("type") == "ISBN_13":
                                isbn = ident.get("identifier")
                                break

                        results.append(
                            ExternalSearchResult(
                                source=SelectionSource.GOOGLE_BOOKS,
                                source_id=item.get("id", ""),
                                title=vol.get("title", "Unknown"),
                                author=", ".join(vol.get("authors", [])[:3]),
                                isbn=isbn,
                                cover_url=vol.get("imageLinks", {}).get("thumbnail"),
                                publisher=vol.get("publisher"),
                                publication_year=(
                                    int(vol.get("publishedDate", "0")[:4])
                                    if vol.get("publishedDate")
                                    else None
                                ),
                                description=(
                                    vol.get("description", "")[:500]
                                    if vol.get("description")
                                    else None
                                ),
                            )
                        )
            except Exception:
                pass

    return ExternalSearchResponse(
        query=q,
        total_results=len(results),
        results=results,
    )


# ============ Purchase Order Routes ============


@router.get("/purchase-orders", response_model=dict)
async def list_purchase_orders(
    status: PurchaseOrderStatus | None = Query(None),
    vendor_id: int | None = Query(None),
    fund_id: int | None = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List purchase orders"""
    require_staff(current_user)

    query = select(PurchaseOrder).options(
        selectinload(PurchaseOrder.vendor),
        selectinload(PurchaseOrder.fund),
    )
    count_query = select(func.count(PurchaseOrder.id))

    if status:
        query = query.where(PurchaseOrder.status == status)
        count_query = count_query.where(PurchaseOrder.status == status)

    if vendor_id:
        query = query.where(PurchaseOrder.vendor_id == vendor_id)
        count_query = count_query.where(PurchaseOrder.vendor_id == vendor_id)

    if fund_id:
        query = query.where(PurchaseOrder.fund_id == fund_id)
        count_query = count_query.where(PurchaseOrder.fund_id == fund_id)

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    offset = (page - 1) * per_page
    query = (
        query.offset(offset).limit(per_page).order_by(PurchaseOrder.created_at.desc())
    )

    result = await db.execute(query)
    orders = result.scalars().all()

    return {
        "items": [PurchaseOrderResponse.model_validate(o) for o in orders],
        "total": total,
        "page": page,
        "per_page": per_page,
    }


@router.post("/purchase-orders", response_model=PurchaseOrderResponse)
async def create_purchase_order(
    po_in: PurchaseOrderCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new purchase order"""
    require_staff(current_user)

    # Generate PO number
    count_result = await db.execute(select(func.count(PurchaseOrder.id)))
    po_count = count_result.scalar() or 0
    po_number = f"PO-{datetime.now().strftime('%Y%m')}-{po_count + 1:04d}"

    # Validate and sanitize notes
    sanitized_notes = po_in.notes
    if po_in.notes:
        validation = input_validator._validate_string_field("note", po_in.notes)
        if not validation.is_valid:
            raise HTTPException(
                status_code=400, detail=f"Invalid notes: {', '.join(validation.errors)}"
            )
        sanitized_notes = validation.sanitized_input

    po = PurchaseOrder(
        po_number=po_number,
        vendor_id=po_in.vendor_id,
        fund_id=po_in.fund_id,
        order_date=po_in.order_date or date.today(),
        expected_delivery=po_in.expected_delivery,
        notes=sanitized_notes,
        created_by_id=current_user.id,
    )
    db.add(po)
    await db.flush()

    # Add items if provided
    total = Decimal("0.00")
    if po_in.items:
        for item_in in po_in.items:
            po_item = PurchaseOrderItem(
                purchase_order_id=po.id,
                **item_in.model_dump(),
            )
            db.add(po_item)
            total += Decimal(str(item_in.quantity)) * item_in.unit_price

    po.total_amount = total
    await db.commit()
    await db.refresh(po)
    return po


@router.get("/purchase-orders/{po_id}", response_model=PurchaseOrderDetail)
async def get_purchase_order(
    po_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get purchase order details with items"""
    require_staff(current_user)

    result = await db.execute(
        select(PurchaseOrder)
        .where(PurchaseOrder.id == po_id)
        .options(
            selectinload(PurchaseOrder.items),
            selectinload(PurchaseOrder.vendor),
            selectinload(PurchaseOrder.fund),
        )
    )
    po = result.scalar_one_or_none()
    if not po:
        raise HTTPException(status_code=404, detail="Purchase order not found")
    return po


@router.patch("/purchase-orders/{po_id}", response_model=PurchaseOrderResponse)
async def update_purchase_order(
    po_id: int,
    po_in: PurchaseOrderUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a purchase order (only if draft)"""
    require_staff(current_user)

    result = await db.execute(select(PurchaseOrder).where(PurchaseOrder.id == po_id))
    po = result.scalar_one_or_none()
    if not po:
        raise HTTPException(status_code=404, detail="Purchase order not found")

    if po.status != PurchaseOrderStatus.DRAFT:
        raise HTTPException(status_code=400, detail="Can only update draft orders")

    for field, value in po_in.model_dump(exclude_unset=True).items():
        setattr(po, field, value)

    await db.commit()
    await db.refresh(po)
    return po


@router.post("/purchase-orders/{po_id}/items", response_model=POItemResponse)
async def add_po_item(
    po_id: int,
    item_in: POItemCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Add item to purchase order"""
    require_staff(current_user)

    result = await db.execute(select(PurchaseOrder).where(PurchaseOrder.id == po_id))
    po = result.scalar_one_or_none()
    if not po:
        raise HTTPException(status_code=404, detail="Purchase order not found")

    if po.status != PurchaseOrderStatus.DRAFT:
        raise HTTPException(
            status_code=400, detail="Can only add items to draft orders"
        )

    po_item = PurchaseOrderItem(
        purchase_order_id=po_id,
        **item_in.model_dump(),
    )
    db.add(po_item)

    # Update total
    po.total_amount = (po.total_amount or Decimal("0.00")) + (
        Decimal(str(item_in.quantity)) * item_in.unit_price
    )

    await db.commit()
    await db.refresh(po_item)
    return po_item


@router.patch(
    "/purchase-orders/{po_id}/submit-for-approval", response_model=PurchaseOrderResponse
)
async def submit_for_approval(
    po_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Submit purchase order for approval"""
    require_staff(current_user)

    result = await db.execute(
        select(PurchaseOrder)
        .where(PurchaseOrder.id == po_id)
        .options(selectinload(PurchaseOrder.items))
    )
    po = result.scalar_one_or_none()
    if not po:
        raise HTTPException(status_code=404, detail="Purchase order not found")

    if po.status != PurchaseOrderStatus.DRAFT:
        raise HTTPException(status_code=400, detail="Can only submit draft orders")

    if not po.items:
        raise HTTPException(status_code=400, detail="Cannot submit order without items")

    po.status = PurchaseOrderStatus.PENDING_APPROVAL
    await db.commit()
    await db.refresh(po)

    # Load relationships for email
    await db.refresh(po, ["vendor", "fund", "created_by", "items"])

    # Notify all directors
    directors_result = await db.execute(
        select(User).where(User.role.in_([UserRole.ADMIN, UserRole.SUPER_ADMIN]))
    )
    directors = directors_result.scalars().all()

    for director in directors:
        try:
            await send_email(
                to_email=director.email,
                subject=f"PO {po.po_number} Awaiting Approval",
                html_content=render_po_submitted_email(po),
            )
        except Exception as e:
            print(f"[EMAIL ERROR] Failed to notify director {director.email}: {e}")

    return po


@router.patch("/purchase-orders/{po_id}/approve", response_model=PurchaseOrderResponse)
async def approve_purchase_order(
    po_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Approve a purchase order (Director only)"""
    require_director(current_user)

    result = await db.execute(select(PurchaseOrder).where(PurchaseOrder.id == po_id))
    po = result.scalar_one_or_none()
    if not po:
        raise HTTPException(status_code=404, detail="Purchase order not found")

    if po.status != PurchaseOrderStatus.PENDING_APPROVAL:
        raise HTTPException(status_code=400, detail="Order is not pending approval")

    po.status = PurchaseOrderStatus.APPROVED
    po.approved_by_id = current_user.id
    po.approved_at = datetime.utcnow()

    await db.commit()
    await db.refresh(po)

    # Load relationships for email
    await db.refresh(po, ["vendor", "fund", "created_by"])

    # Notify PO creator
    try:
        approved_by_name = f"{current_user.first_name} {current_user.last_name}"
        await send_email(
            to_email=po.created_by.email,
            subject=f"PO {po.po_number} Approved",
            html_content=render_po_approved_email(po, approved_by_name),
        )
    except Exception as e:
        print(f"[EMAIL ERROR] Failed to notify creator: {e}")

    return po


@router.patch("/purchase-orders/{po_id}/reject", response_model=PurchaseOrderResponse)
async def reject_purchase_order(
    po_id: int,
    request: RejectionRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Reject a purchase order (Director only)"""
    require_director(current_user)

    result = await db.execute(select(PurchaseOrder).where(PurchaseOrder.id == po_id))
    po = result.scalar_one_or_none()
    if not po:
        raise HTTPException(status_code=404, detail="Purchase order not found")

    if po.status != PurchaseOrderStatus.PENDING_APPROVAL:
        raise HTTPException(status_code=400, detail="Order is not pending approval")

    # Validate and sanitize rejection notes
    sanitized_rejection_notes = request.notes
    if request.notes:
        validation = input_validator._validate_string_field("note", request.notes)
        if not validation.is_valid:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid rejection notes: {', '.join(validation.errors)}",
            )
        sanitized_rejection_notes = validation.sanitized_input

    po.status = PurchaseOrderStatus.REJECTED
    po.rejection_notes = sanitized_rejection_notes

    await db.commit()
    await db.refresh(po)

    # Load relationships for email
    await db.refresh(po, ["vendor", "fund", "created_by"])

    # Notify PO creator
    try:
        rejected_by_name = f"{current_user.first_name} {current_user.last_name}"
        await send_email(
            to_email=po.created_by.email,
            subject=f"PO {po.po_number} Rejected",
            html_content=render_po_rejected_email(po, rejected_by_name),
        )
    except Exception as e:
        print(f"[EMAIL ERROR] Failed to notify creator: {e}")

    return po


@router.post("/purchase-orders/{po_id}/email-vendor")
async def email_purchase_order_to_vendor(
    po_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Email approved purchase order to vendor with PDF attachment"""
    require_staff(current_user)

    # Get PO with all relationships
    result = await db.execute(
        select(PurchaseOrder)
        .where(PurchaseOrder.id == po_id)
        .options(
            selectinload(PurchaseOrder.vendor),
            selectinload(PurchaseOrder.fund),
            selectinload(PurchaseOrder.items),
        )
    )
    po = result.scalar_one_or_none()

    if not po:
        raise HTTPException(status_code=404, detail="Purchase order not found")

    # Permission check - only creator or admin can email
    if (
        current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]
        and po.created_by_id != current_user.id
    ):
        raise HTTPException(
            status_code=403, detail="Not authorized to email this purchase order"
        )

    # Status check - must be APPROVED
    if po.status != PurchaseOrderStatus.APPROVED:
        raise HTTPException(
            status_code=400, detail="Can only email approved purchase orders"
        )

    # Vendor email required
    if not po.vendor or not po.vendor.email:
        raise HTTPException(status_code=400, detail="Vendor email address not set")

    # Generate PDF
    pdf_bytes = generate_po_pdf(po)

    # Send email with PDF attachment
    success = await send_email(
        to_email=po.vendor.email,
        subject=f"Purchase Order {po.po_number} from Little Schitt Creek Library",
        html_content=render_vendor_email(po),
        attachment_data=pdf_bytes,
        attachment_filename=f"PO_{po.po_number}.pdf",
    )

    if not success:
        raise HTTPException(status_code=500, detail="Failed to send email to vendor")

    return {"message": f"Purchase order emailed to {po.vendor.email}"}


# ============ Line Item Management ============


@router.delete("/purchase-orders/{po_id}/items/{item_id}", status_code=204)
async def delete_purchase_order_item(
    po_id: int,
    item_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete line item from DRAFT purchase order only"""
    require_staff(current_user)

    # Get and verify purchase order
    result = await db.execute(select(PurchaseOrder).where(PurchaseOrder.id == po_id))
    po = result.scalar_one_or_none()
    if not po:
        raise HTTPException(status_code=404, detail="Purchase order not found")

    # Permission check
    if (
        current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]
        and po.created_by_id != current_user.id
    ):
        raise HTTPException(
            status_code=403, detail="Not authorized to modify this purchase order"
        )

    # Status check - can only delete from DRAFT
    if po.status != PurchaseOrderStatus.DRAFT:
        raise HTTPException(
            status_code=400,
            detail="Can only delete items from purchase orders in DRAFT status",
        )

    # Get and delete item
    item_result = await db.execute(
        select(PurchaseOrderItem).where(
            PurchaseOrderItem.id == item_id,
            PurchaseOrderItem.purchase_order_id == po_id,
        )
    )
    item = item_result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Line item not found")

    await db.delete(item)

    # Recalculate total
    items_result = await db.execute(
        select(PurchaseOrderItem).where(
            PurchaseOrderItem.purchase_order_id == po_id,
            PurchaseOrderItem.id != item_id,
        )
    )
    remaining_items = items_result.scalars().all()
    po.total_amount = sum(
        Decimal(str(i.quantity)) * i.unit_price for i in remaining_items
    )

    await db.commit()
    return Response(status_code=204)


@router.patch("/purchase-orders/{po_id}/items/{item_id}", response_model=POItemResponse)
async def update_purchase_order_item(
    po_id: int,
    item_id: int,
    item_update: POItemUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update line item in DRAFT purchase order only"""
    require_staff(current_user)

    # Get and verify purchase order
    result = await db.execute(select(PurchaseOrder).where(PurchaseOrder.id == po_id))
    po = result.scalar_one_or_none()
    if not po:
        raise HTTPException(status_code=404, detail="Purchase order not found")

    # Permission check
    if (
        current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]
        and po.created_by_id != current_user.id
    ):
        raise HTTPException(
            status_code=403, detail="Not authorized to modify this purchase order"
        )

    # Status check - can only update in DRAFT
    if po.status != PurchaseOrderStatus.DRAFT:
        raise HTTPException(
            status_code=400,
            detail="Can only update items in purchase orders in DRAFT status",
        )

    # Get item
    item_result = await db.execute(
        select(PurchaseOrderItem).where(
            PurchaseOrderItem.id == item_id,
            PurchaseOrderItem.purchase_order_id == po_id,
        )
    )
    item = item_result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Line item not found")

    # Update fields
    update_data = item_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(item, field, value)

    # Recalculate PO total
    items_result = await db.execute(
        select(PurchaseOrderItem).where(PurchaseOrderItem.purchase_order_id == po_id)
    )
    all_items = items_result.scalars().all()
    po.total_amount = sum(Decimal(str(i.quantity)) * i.unit_price for i in all_items)

    await db.commit()
    await db.refresh(item)
    return item


# ============ PDF Generation ============


@router.get("/purchase-orders/{po_id}/pdf")
async def download_purchase_order_pdf(
    po_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Download PO as PDF"""
    from io import BytesIO

    from fastapi.responses import StreamingResponse

    from ...services.po_pdf import generate_po_pdf

    require_staff(current_user)

    # Get PO with relationships
    result = await db.execute(
        select(PurchaseOrder)
        .where(PurchaseOrder.id == po_id)
        .options(
            selectinload(PurchaseOrder.vendor),
            selectinload(PurchaseOrder.fund),
            selectinload(PurchaseOrder.items),
        )
    )
    po = result.scalar_one_or_none()

    if not po:
        raise HTTPException(status_code=404, detail="Purchase order not found")

    # Permission check - creator or admin can view
    if (
        current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]
        and po.created_by_id != current_user.id
    ):
        raise HTTPException(
            status_code=403, detail="Not authorized to view this purchase order"
        )

    # Generate PDF
    pdf_bytes = generate_po_pdf(po)

    return StreamingResponse(
        BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=PO_{po.po_number}.pdf"},
    )


@router.patch("/purchase-orders/{po_id}/submit", response_model=PurchaseOrderResponse)
async def submit_to_vendor(
    po_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Submit approved order to vendor (encumbers budget)"""
    require_staff(current_user)

    result = await db.execute(
        select(PurchaseOrder)
        .where(PurchaseOrder.id == po_id)
        .options(selectinload(PurchaseOrder.fund))
    )
    po = result.scalar_one_or_none()
    if not po:
        raise HTTPException(status_code=404, detail="Purchase order not found")

    if po.status != PurchaseOrderStatus.APPROVED:
        raise HTTPException(status_code=400, detail="Order must be approved first")

    # Encumber budget
    fund = po.fund
    if fund.available_amount < po.total_amount:
        raise HTTPException(status_code=400, detail="Insufficient funds available")

    fund.encumbered_amount = (
        fund.encumbered_amount or Decimal("0.00")
    ) + po.total_amount
    po.status = PurchaseOrderStatus.SUBMITTED

    await db.commit()
    await db.refresh(po)
    return po


@router.patch("/purchase-orders/{po_id}/receive", response_model=PurchaseOrderResponse)
async def receive_order(
    po_id: int,
    request: ReceiveItemsRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Receive items from vendor (creates catalog items, moves budget to spent)"""
    require_staff(current_user)

    result = await db.execute(
        select(PurchaseOrder)
        .where(PurchaseOrder.id == po_id)
        .options(
            selectinload(PurchaseOrder.items),
            selectinload(PurchaseOrder.fund),
            selectinload(PurchaseOrder.vendor),
        )
    )
    po = result.scalar_one_or_none()
    if not po:
        raise HTTPException(status_code=404, detail="Purchase order not found")

    if po.status not in [
        PurchaseOrderStatus.SUBMITTED,
        PurchaseOrderStatus.PARTIALLY_RECEIVED,
    ]:
        raise HTTPException(
            status_code=400, detail="Order must be submitted to receive items"
        )

    try:
        received_value = Decimal("0.00")
        all_received = True

        for recv in request.items:
            item_id = recv.get("item_id")
            qty = recv.get("received_quantity", 0)

            # Find PO item
            po_item = next((i for i in po.items if i.id == item_id), None)
            if not po_item:
                continue

            po_item.received_quantity = (po_item.received_quantity or 0) + qty
            received_value += Decimal(str(qty)) * po_item.unit_price

            # Find or create catalog item (bibliographic record)
            catalog_item = None
            if po_item.catalog_item_id:
                # Catalog item already exists from previous partial receipt
                result = await db.execute(
                    select(CatalogItem).where(CatalogItem.id == po_item.catalog_item_id)
                )
                catalog_item = result.scalar_one_or_none()

            if not catalog_item:
                # Create new catalog item (bibliographic record)
                catalog_item = CatalogItem(
                    title=po_item.title,
                    author=po_item.author,
                    isbn=po_item.isbn,
                )
                db.add(catalog_item)
                await db.flush()
                po_item.catalog_item_id = catalog_item.id

            # Create item copies for each physical book received
            for copy_num in range(qty):
                # Generate unique barcode
                barcode = generate_barcode()

                # Determine copy number for this catalog item
                count_result = await db.execute(
                    select(func.count(ItemCopy.id)).where(
                        ItemCopy.catalog_item_id == catalog_item.id
                    )
                )
                copy_number = (count_result.scalar() or 0) + 1

                # Create the physical item copy
                item_copy = ItemCopy(
                    catalog_item_id=catalog_item.id,
                    barcode=barcode,
                    copy_number=copy_number,
                    condition=ItemCondition.NEW,
                    acquisition_source=AcquisitionSource.PURCHASE,
                    purchase_order_item_id=po_item.id,
                    replacement_cost=po_item.unit_price,
                )
                db.add(item_copy)
                await db.flush()

                # Create ORDERED lifecycle event
                await create_lifecycle_event(
                    db=db,
                    item_copy_id=item_copy.id,
                    event_type=LifecycleEventType.ORDERED,
                    description=f"Ordered from {po.vendor.name if po.vendor else 'vendor'} via {po.po_number}",
                    metadata={
                        "po_number": po.po_number,
                        "po_id": po.id,
                        "vendor_id": po.vendor_id,
                        "vendor_name": po.vendor.name if po.vendor else None,
                        "unit_price": float(po_item.unit_price),
                        "fund_code": po.fund.code if po.fund else None,
                    },
                    performed_by_id=current_user.id,
                    related_po_id=po.id,
                )

                # Create RECEIVED lifecycle event
                await create_lifecycle_event(
                    db=db,
                    item_copy_id=item_copy.id,
                    event_type=LifecycleEventType.RECEIVED,
                    description=f"Received from {po.vendor.name if po.vendor else 'vendor'}",
                    metadata={
                        "po_number": po.po_number,
                        "received_date": date.today().isoformat(),
                        "condition": ItemCondition.NEW.value,
                    },
                    performed_by_id=current_user.id,
                    related_po_id=po.id,
                )

            if not po_item.is_fully_received:
                all_received = False

        # Update fund - move from encumbered to spent
        fund = po.fund
        fund.encumbered_amount = (
            fund.encumbered_amount or Decimal("0.00")
        ) - received_value
        fund.spent_amount = (fund.spent_amount or Decimal("0.00")) + received_value

        # Update PO status
        po.status = (
            PurchaseOrderStatus.RECEIVED
            if all_received
            else PurchaseOrderStatus.PARTIALLY_RECEIVED
        )
        if all_received:
            po.actual_delivery = date.today()

        await db.commit()
        await db.refresh(po)
        return po
    except Exception as e:
        await db.rollback()
        raise HTTPException(
            status_code=500, detail=f"Failed to receive order: {str(e)}"
        )
