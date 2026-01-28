"""
Acquisition - Purchase Order API Endpoints

Provides endpoints for:
- Purchase order CRUD
- PO workflow (submit, approve, reject)
- PO item management
- Receiving orders
- PDF generation and vendor email

Refactored to use POFacadeService for business logic encapsulation.
Separates HTTP concerns from database operations and business rules.
"""
import asyncio
import logging
from io import BytesIO

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, Response
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.email import send_email
from ...models.user import User, UserRole
from ...schemas.acquisition import (
    POItemCreate, POItemResponse, POItemUpdate,
    PurchaseOrderCreate, PurchaseOrderDetail, PurchaseOrderResponse,
    PurchaseOrderUpdate, ReceiveItemsRequest, RejectionRequest,
    PurchaseOrderStatus
)
from ...services.email_templates import (
    render_po_approved_email, render_po_rejected_email,
    render_po_submitted_email, render_vendor_email
)
from ...services.po_facade_service import POFacadeService
from ...services.po_pdf import generate_po_pdf
from .auth import get_current_user
from .lifecycle import create_lifecycle_event

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/acquisition", tags=["acquisition-po"])


def require_staff(user: User) -> None:
    """Require user to be staff or higher"""
    if user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(status_code=403, detail="Staff access required")


def require_director(user: User) -> None:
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
    """List purchase orders with optional filters and pagination"""
    try:
        require_staff(current_user)

        facade = POFacadeService(db)
        result = await facade.list_purchase_orders(
            status=status,
            vendor_id=vendor_id,
            fund_id=fund_id,
            page=page,
            per_page=per_page,
            current_user=current_user,
        )
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.exception(f"Error listing purchase orders: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to list purchase orders")


@router.post("/purchase-orders", response_model=PurchaseOrderResponse)
async def create_purchase_order(
    po_in: PurchaseOrderCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new purchase order with items and budget validation"""
    try:
        require_staff(current_user)

        facade = POFacadeService(db)
        po = await facade.create_purchase_order(po_in, current_user)
        logger.info(f"Created PO {po.po_number} by user {current_user.id}")
        return po
    except HTTPException:
        raise
    except Exception as e:
        logger.exception(f"Error creating purchase order: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to create purchase order")


@router.get("/purchase-orders/{po_id}", response_model=PurchaseOrderDetail)
async def get_purchase_order(
    po_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get purchase order details with items and relationships"""
    try:
        require_staff(current_user)

        facade = POFacadeService(db)
        po = await facade.get_purchase_order(po_id, current_user)
        return po
    except HTTPException:
        raise
    except Exception as e:
        logger.exception(f"Error retrieving purchase order {po_id}: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to retrieve purchase order")


@router.patch("/purchase-orders/{po_id}", response_model=PurchaseOrderResponse)
async def update_purchase_order(
    po_id: int,
    po_in: PurchaseOrderUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a purchase order (draft status only)"""
    try:
        require_staff(current_user)

        facade = POFacadeService(db)
        po = await facade.update_purchase_order(po_id, po_in, current_user)
        logger.info(f"Updated PO {po.po_number} by user {current_user.id}")
        return po
    except HTTPException:
        raise
    except Exception as e:
        logger.exception(f"Error updating purchase order {po_id}: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to update purchase order")


# ============ PO Items ============


@router.post("/purchase-orders/{po_id}/items", response_model=POItemResponse)
async def add_po_item(
    po_id: int,
    item_in: POItemCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Add line item to purchase order (draft only)"""
    try:
        require_staff(current_user)

        facade = POFacadeService(db)
        po_item = await facade.add_po_item(po_id, item_in, current_user)
        logger.info(f"Added item to PO {po_id} by user {current_user.id}")
        return po_item
    except HTTPException:
        raise
    except Exception as e:
        logger.exception(f"Error adding item to PO {po_id}: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to add item to purchase order")


@router.delete("/purchase-orders/{po_id}/items/{item_id}", status_code=204)
async def delete_purchase_order_item(
    po_id: int,
    item_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete line item from DRAFT purchase order only"""
    try:
        require_staff(current_user)

        facade = POFacadeService(db)
        await facade.delete_po_item(po_id, item_id, current_user)
        logger.info(f"Deleted item {item_id} from PO {po_id} by user {current_user.id}")
        return Response(status_code=204)
    except HTTPException:
        raise
    except Exception as e:
        logger.exception(f"Error deleting item {item_id} from PO {po_id}: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to delete item from purchase order")


@router.patch("/purchase-orders/{po_id}/items/{item_id}", response_model=POItemResponse)
async def update_purchase_order_item(
    po_id: int,
    item_id: int,
    item_update: POItemUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update line item in DRAFT purchase order only"""
    try:
        require_staff(current_user)

        facade = POFacadeService(db)
        po_item = await facade.update_po_item(po_id, item_id, item_update, current_user)
        logger.info(f"Updated item {item_id} in PO {po_id} by user {current_user.id}")
        return po_item
    except HTTPException:
        raise
    except Exception as e:
        logger.exception(f"Error updating item {item_id} in PO {po_id}: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to update purchase order item")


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
