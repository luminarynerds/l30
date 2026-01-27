"""
Acquisition - Purchase Order API Endpoints

Provides endpoints for:
- Purchase order CRUD
- PO workflow (submit, approve, reject)
- PO item management
- Receiving orders
- PDF generation and vendor email
"""
import asyncio
import uuid
from datetime import date, datetime, timezone
from decimal import Decimal
from io import BytesIO

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, Response
from fastapi.responses import StreamingResponse
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ...core.database import get_db
from ...core.email import send_email
from ...core.input_validation import input_validator
from ...models.acquisition import (
    Fund, PurchaseOrder, PurchaseOrderItem, PurchaseOrderStatus
)
from ...models.catalog import CatalogItem
from ...models.inventory import AcquisitionSource, ItemCondition, ItemCopy
from ...models.lifecycle import LifecycleEventType
from ...models.user import User, UserRole
from ...schemas.acquisition import (
    ApprovalRequest, POItemCreate, POItemResponse, POItemUpdate,
    PurchaseOrderCreate, PurchaseOrderDetail, PurchaseOrderResponse,
    PurchaseOrderUpdate, ReceiveItemsRequest, RejectionRequest
)
from ...services.email_templates import (
    render_po_approved_email, render_po_rejected_email,
    render_po_submitted_email, render_vendor_email
)
from ...services.po_pdf import generate_po_pdf
from .auth import get_current_user
from .lifecycle import create_lifecycle_event

router = APIRouter(prefix="/acquisition", tags=["acquisition-po"])


def generate_barcode() -> str:
    """Generate a unique barcode for item copies"""
    return f"LSC-{uuid.uuid4().hex[:8].upper()}"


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


# ============ Purchase Order CRUD ============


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

    # Validate fund exists and is active
    from ...models.acquisition import Fund, FundStatus
    fund_result = await db.execute(select(Fund).where(Fund.id == po_in.fund_id))
    fund = fund_result.scalar_one_or_none()
    if not fund:
        raise HTTPException(status_code=404, detail="Fund not found")
    if fund.status != FundStatus.ACTIVE:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot create PO against fund '{fund.code}' - fund is {fund.status.value}"
        )

    # Validate order date matches fund fiscal year
    order_date = po_in.order_date or date.today()
    if order_date.year != fund.fiscal_year:
        raise HTTPException(
            status_code=400,
            detail=f"Order date year ({order_date.year}) does not match fund fiscal year ({fund.fiscal_year})"
        )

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
        order_date=order_date,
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


# ============ PO Items ============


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


@router.delete("/purchase-orders/{po_id}/items/{item_id}", status_code=204)
async def delete_purchase_order_item(
    po_id: int,
    item_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete line item from DRAFT purchase order only"""
    require_staff(current_user)

    result = await db.execute(select(PurchaseOrder).where(PurchaseOrder.id == po_id))
    po = result.scalar_one_or_none()
    if not po:
        raise HTTPException(status_code=404, detail="Purchase order not found")

    if (
        current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]
        and po.created_by_id != current_user.id
    ):
        raise HTTPException(
            status_code=403, detail="Not authorized to modify this purchase order"
        )

    if po.status != PurchaseOrderStatus.DRAFT:
        raise HTTPException(
            status_code=400,
            detail="Can only delete items from purchase orders in DRAFT status",
        )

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

    result = await db.execute(select(PurchaseOrder).where(PurchaseOrder.id == po_id))
    po = result.scalar_one_or_none()
    if not po:
        raise HTTPException(status_code=404, detail="Purchase order not found")

    if (
        current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]
        and po.created_by_id != current_user.id
    ):
        raise HTTPException(
            status_code=403, detail="Not authorized to modify this purchase order"
        )

    if po.status != PurchaseOrderStatus.DRAFT:
        raise HTTPException(
            status_code=400,
            detail="Can only update items in purchase orders in DRAFT status",
        )

    item_result = await db.execute(
        select(PurchaseOrderItem).where(
            PurchaseOrderItem.id == item_id,
            PurchaseOrderItem.purchase_order_id == po_id,
        )
    )
    item = item_result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Line item not found")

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


# ============ PO Workflow ============


@router.patch(
    "/purchase-orders/{po_id}/submit-for-approval", response_model=PurchaseOrderResponse
)
async def submit_for_approval(
    po_id: int,
    background_tasks: BackgroundTasks,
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

    # Notify all directors in parallel using background task
    directors_result = await db.execute(
        select(User).where(User.role.in_([UserRole.ADMIN, UserRole.SUPER_ADMIN]))
    )
    directors = directors_result.scalars().all()
    director_emails = [d.email for d in directors if d.email]
    po_number = po.po_number
    email_content = render_po_submitted_email(po)

    async def _notify_directors():
        from ...core.logging import get_logger
        logger = get_logger(__name__)
        # Send all emails in parallel
        tasks = [
            send_email(
                to_email=email,
                subject=f"PO {po_number} Awaiting Approval",
                html_content=email_content,
            )
            for email in director_emails
        ]
        results = await asyncio.gather(*tasks, return_exceptions=True)
        for email, result in zip(director_emails, results):
            if isinstance(result, Exception):
                logger.error(f"Failed to notify director {email}: {result}")

    background_tasks.add_task(asyncio.create_task, _notify_directors())

    return po


@router.patch("/purchase-orders/{po_id}/approve", response_model=PurchaseOrderResponse)
async def approve_purchase_order(
    po_id: int,
    background_tasks: BackgroundTasks,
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
    po.approved_at = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(po)

    # Load relationships for email
    await db.refresh(po, ["vendor", "fund", "created_by"])

    # Notify PO creator in background
    creator_email = po.created_by.email
    po_number = po.po_number
    approved_by_name = f"{current_user.first_name} {current_user.last_name}"
    email_content = render_po_approved_email(po, approved_by_name)

    async def _notify_creator():
        from ...core.logging import get_logger
        logger = get_logger(__name__)
        try:
            await send_email(
                to_email=creator_email,
                subject=f"PO {po_number} Approved",
                html_content=email_content,
            )
        except Exception as e:
            logger.error(f"Failed to notify creator about PO approval: {e}")

    background_tasks.add_task(asyncio.create_task, _notify_creator())

    return po


@router.patch("/purchase-orders/{po_id}/reject", response_model=PurchaseOrderResponse)
async def reject_purchase_order(
    po_id: int,
    request: RejectionRequest,
    background_tasks: BackgroundTasks,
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

    # Notify PO creator in background
    creator_email = po.created_by.email
    po_number = po.po_number
    rejected_by_name = f"{current_user.first_name} {current_user.last_name}"
    email_content = render_po_rejected_email(po, rejected_by_name)

    async def _notify_creator():
        from ...core.logging import get_logger
        logger = get_logger(__name__)
        try:
            await send_email(
                to_email=creator_email,
                subject=f"PO {po_number} Rejected",
                html_content=email_content,
            )
        except Exception as e:
            logger.error(f"Failed to notify creator about PO rejection: {e}")

    background_tasks.add_task(asyncio.create_task, _notify_creator())

    return po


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

    # Validate fund is active
    from ...models.acquisition import FundStatus
    fund = po.fund
    if fund.status != FundStatus.ACTIVE:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot submit PO - fund '{fund.code}' is {fund.status.value}"
        )

    # Encumber budget
    if fund.available_amount < po.total_amount:
        raise HTTPException(status_code=400, detail="Insufficient funds available")

    fund.encumbered_amount = (
        fund.encumbered_amount or Decimal("0.00")
    ) + po.total_amount
    po.status = PurchaseOrderStatus.SUBMITTED

    await db.commit()
    await db.refresh(po)
    return po


# ============ Receiving ============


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

    # Validate fund is not closed
    from ...models.acquisition import FundStatus
    if po.fund and po.fund.status == FundStatus.CLOSED:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot receive items - fund '{po.fund.code}' is closed. "
                   "Reopen the fund first or transfer the PO to an active fund."
        )

    try:
        received_value = Decimal("0.00")
        all_received = True

        for recv in request.items:
            item_id = recv.get("item_id")
            qty = recv.get("received_quantity", 0)

            po_item = next((i for i in po.items if i.id == item_id), None)
            if not po_item:
                continue

            po_item.received_quantity = (po_item.received_quantity or 0) + qty
            received_value += Decimal(str(qty)) * po_item.unit_price

            # Find or create catalog item
            catalog_item = None
            if po_item.catalog_item_id:
                result = await db.execute(
                    select(CatalogItem).where(CatalogItem.id == po_item.catalog_item_id)
                )
                catalog_item = result.scalar_one_or_none()

            if not catalog_item:
                catalog_item = CatalogItem(
                    title=po_item.title,
                    author=po_item.author,
                    isbn=po_item.isbn,
                )
                db.add(catalog_item)
                await db.flush()
                po_item.catalog_item_id = catalog_item.id

            # Create item copies
            for copy_num in range(qty):
                barcode = generate_barcode()

                count_result = await db.execute(
                    select(func.count(ItemCopy.id)).where(
                        ItemCopy.catalog_item_id == catalog_item.id
                    )
                )
                copy_number = (count_result.scalar() or 0) + 1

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

                # Lifecycle events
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

        # Update fund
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


# ============ PDF and Email ============


@router.get("/purchase-orders/{po_id}/pdf")
async def download_purchase_order_pdf(
    po_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Download PO as PDF"""
    require_staff(current_user)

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

    if (
        current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]
        and po.created_by_id != current_user.id
    ):
        raise HTTPException(
            status_code=403, detail="Not authorized to view this purchase order"
        )

    # Run PDF generation in thread executor to avoid blocking event loop
    pdf_bytes = await asyncio.to_thread(generate_po_pdf, po)

    return StreamingResponse(
        BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=PO_{po.po_number}.pdf"},
    )


@router.post("/purchase-orders/{po_id}/email-vendor")
async def email_purchase_order_to_vendor(
    po_id: int,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Email approved purchase order to vendor with PDF attachment"""
    require_staff(current_user)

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

    if (
        current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]
        and po.created_by_id != current_user.id
    ):
        raise HTTPException(
            status_code=403, detail="Not authorized to email this purchase order"
        )

    if po.status != PurchaseOrderStatus.APPROVED:
        raise HTTPException(
            status_code=400, detail="Can only email approved purchase orders"
        )

    if not po.vendor or not po.vendor.email:
        raise HTTPException(status_code=400, detail="Vendor email address not set")

    # Run PDF generation in thread executor to avoid blocking event loop
    pdf_bytes = await asyncio.to_thread(generate_po_pdf, po)

    # Queue email sending in background to return response faster
    async def _send_vendor_email():
        try:
            await send_email(
                to_email=po.vendor.email,
                subject=f"Purchase Order {po.po_number} from Little Schitt Creek Library",
                html_content=render_vendor_email(po),
                attachment_data=pdf_bytes,
                attachment_filename=f"PO_{po.po_number}.pdf",
            )
        except Exception as e:
            from ...core.logging import get_logger
            logger = get_logger(__name__)
            logger.error(f"Failed to email PO {po.po_number} to vendor: {e}")

    background_tasks.add_task(asyncio.create_task, _send_vendor_email())

    return {"message": f"Purchase order being emailed to {po.vendor.email}"}
