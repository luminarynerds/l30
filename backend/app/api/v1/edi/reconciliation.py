import json
import logging
from decimal import Decimal
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, func, and_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from ....core.database import get_db
from ....core.pagination_config import PaginationDefaults
from ....core.shortcuts import get_or_404
from ....models.acquisition import PurchaseOrder, Vendor
from ....models.edi import *
from ....models.user import User, UserRole
from ....schemas.edi import *
from ....services.edi import EDIProcessor, EDIReconciliation, EDITransport
from ..auth import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter()

# ============ Invoice Management ============


@router.get("/invoices", response_model=EDIInvoiceListResponse)
async def list_invoices(
    vendor_id: int | None = Query(None),
    purchase_order_id: int | None = Query(None),
    status: EDIInvoiceStatus | None = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(PaginationDefaults.DEFAULT_PAGE_SIZE, ge=1, le=PaginationDefaults.MAX_PAGE_SIZE),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List EDI invoices with filters"""
    require_staff(current_user)

    query = (
        select(EDIInvoice)
        .options(
            selectinload(EDIInvoice.vendor),
            selectinload(EDIInvoice.purchase_order),
            selectinload(EDIInvoice.approved_by)
        )
        .order_by(EDIInvoice.created_at.desc())
    )

    if vendor_id:
        query = query.where(EDIInvoice.vendor_id == vendor_id)

    if purchase_order_id:
        query = query.where(EDIInvoice.purchase_order_id == purchase_order_id)

    if status:
        query = query.where(EDIInvoice.status == status)

    # Count total
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Apply pagination
    offset = (page - 1) * per_page
    query = query.offset(offset).limit(per_page)

    result = await db.execute(query)
    invoices = result.scalars().all()

    items = [_invoice_to_response(inv) for inv in invoices]

    return EDIInvoiceListResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
        pages=(total + per_page - 1) // per_page
    )


@router.get("/invoices/{invoice_id}", response_model=EDIInvoiceDetail)
async def get_invoice(
    invoice_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get invoice details including line items"""
    require_staff(current_user)

    result = await db.execute(
        select(EDIInvoice)
        .where(EDIInvoice.id == invoice_id)
        .options(
            selectinload(EDIInvoice.vendor),
            selectinload(EDIInvoice.purchase_order),
            selectinload(EDIInvoice.approved_by)
        )
    )
    inv = result.scalar_one_or_none()

    if not inv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invoice not found")

    return _invoice_to_detail(inv)


@router.post("/invoices/{invoice_id}/reconcile", response_model=ReconciliationResult)
async def reconcile_invoice(
    invoice_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Reconcile invoice against purchase order"""
    require_staff(current_user)

    reconciliation = EDIReconciliation(db)
    result = await reconciliation.reconcile_invoice(invoice_id)

    return ReconciliationResult(
        invoice_id=result.invoice_id,
        purchase_order_id=result.purchase_order_id,
        status=result.status,
        matched_items=result.matched_items,
        total_items=result.total_items,
        po_total=result.po_total,
        invoice_total=result.invoice_total,
        variance_amount=result.variance_amount,
        variance_percent=result.variance_percent,
        discrepancies=result.discrepancies,
        recommendations=result.recommendations
    )


@router.post("/invoices/batch-reconcile", response_model=BatchReconciliationResponse)
async def batch_reconcile(
    request: BatchReconciliationRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Reconcile multiple invoices"""
    require_staff(current_user)

    reconciliation = EDIReconciliation(db)
    results = await reconciliation.batch_reconcile(
        request.invoice_ids if request.invoice_ids else None
    )

    return BatchReconciliationResponse(
        total_processed=results["total_processed"],
        matched=results["matched"],
        partial_match=results["partial_match"],
        disputed=results["disputed"],
        errors=results["errors"],
        results=[
            ReconciliationResult(
                invoice_id=r["invoice_id"],
                purchase_order_id=r["purchase_order_id"],
                status=r["status"],
                matched_items=r["matched_items"],
                total_items=r["total_items"],
                po_total=None,
                invoice_total=None,
                variance_amount=Decimal(r["variance_amount"]) if r["variance_amount"] else None,
                variance_percent=None,
                discrepancies=[],
                recommendations=[]
            )
            for r in results["results"]
        ]
    )


@router.post("/invoices/{invoice_id}/approve")
async def approve_invoice(
    invoice_id: int,
    request: InvoiceApprovalRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Approve an invoice for payment"""
    require_admin(current_user)

    reconciliation = EDIReconciliation(db)
    success, message = await reconciliation.approve_invoice(
        invoice_id, current_user, request.notes
    )

    if not success:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=message)

    return {"message": message}


@router.post("/invoices/{invoice_id}/dispute")
async def dispute_invoice(
    invoice_id: int,
    request: InvoiceDisputeRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Mark an invoice as disputed"""
    require_staff(current_user)

    reconciliation = EDIReconciliation(db)
    success, message = await reconciliation.dispute_invoice(invoice_id, request.reason)

    if not success:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=message)

    return {"message": message}


@router.post("/invoices/auto-approve")
async def auto_approve_invoices(
    vendor_id: int | None = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Auto-approve invoices within tolerance"""
    require_admin(current_user)

    reconciliation = EDIReconciliation(db)
    results = await reconciliation.auto_approve_invoices(vendor_id)

    return results


def _invoice_to_response(inv: EDIInvoice) -> EDIInvoiceResponse:
    """Convert invoice model to response"""
    return EDIInvoiceResponse(
        id=inv.id,
        edi_transaction_id=inv.edi_transaction_id,
        purchase_order_id=inv.purchase_order_id,
        vendor_id=inv.vendor_id,
        invoice_number=inv.invoice_number,
        invoice_date=inv.invoice_date,
        due_date=inv.due_date,
        subtotal=inv.subtotal,
        tax_amount=inv.tax_amount,
        shipping_amount=inv.shipping_amount,
        discount_amount=inv.discount_amount,
        total_amount=inv.total_amount,
        currency_code=inv.currency_code,
        status=inv.status,
        po_total=inv.po_total,
        variance_amount=inv.variance_amount,
        variance_reason=inv.variance_reason,
        matched_line_items=inv.matched_line_items,
        total_line_items=inv.total_line_items,
        approved_by_id=inv.approved_by_id,
        approved_at=inv.approved_at,
        rejection_reason=inv.rejection_reason,
        notes=inv.notes,
        created_at=inv.created_at,
        updated_at=inv.updated_at,
        vendor_name=inv.vendor.name if inv.vendor else None,
        po_number=inv.purchase_order.po_number if inv.purchase_order else None,
        approved_by_name=inv.approved_by.display_name if inv.approved_by else None
    )


def _invoice_to_detail(inv: EDIInvoice) -> EDIInvoiceDetail:
    """Convert invoice model to detail response"""
    from ...schemas.edi import EDIInvoiceLineItem

    line_items = []
    if inv.line_items:
        try:
            items_data = json.loads(inv.line_items)
            for item in items_data:
                line_items.append(EDIInvoiceLineItem(
                    line_number=item.get("line_number", 0),
                    isbn=item.get("isbn"),
                    title=item.get("title"),
                    quantity=item.get("quantity", 0),
                    unit_price=Decimal(str(item.get("unit_price", 0))) if item.get("unit_price") else Decimal("0"),
                    line_total=Decimal(str(item.get("line_total", 0))) if item.get("line_total") else Decimal("0"),
                    po_item_id=item.get("po_item_id"),
                    match_status=item.get("match_status")
                ))
        except json.JSONDecodeError:
            logger.warning(
                "Failed to parse line_items JSON for EDI invoice %s",
                inv.id,
            )

    return EDIInvoiceDetail(
        id=inv.id,
        edi_transaction_id=inv.edi_transaction_id,
        purchase_order_id=inv.purchase_order_id,
        vendor_id=inv.vendor_id,
        invoice_number=inv.invoice_number,
        invoice_date=inv.invoice_date,
        due_date=inv.due_date,
        subtotal=inv.subtotal,
        tax_amount=inv.tax_amount,
        shipping_amount=inv.shipping_amount,
        discount_amount=inv.discount_amount,
        total_amount=inv.total_amount,
        currency_code=inv.currency_code,
        status=inv.status,
        po_total=inv.po_total,
        variance_amount=inv.variance_amount,
        variance_reason=inv.variance_reason,
        matched_line_items=inv.matched_line_items,
        total_line_items=inv.total_line_items,
        approved_by_id=inv.approved_by_id,
        approved_at=inv.approved_at,
        rejection_reason=inv.rejection_reason,
        notes=inv.notes,
        created_at=inv.created_at,
        updated_at=inv.updated_at,
        vendor_name=inv.vendor.name if inv.vendor else None,
        po_number=inv.purchase_order.po_number if inv.purchase_order else None,
        approved_by_name=inv.approved_by.display_name if inv.approved_by else None,
        line_items=line_items
    )


# ============ Order Responses ============


@router.get("/order-responses", response_model=EDIOrderResponseListResponse)
async def list_order_responses(
    vendor_id: int | None = Query(None),
    purchase_order_id: int | None = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(PaginationDefaults.DEFAULT_PAGE_SIZE, ge=1, le=PaginationDefaults.MAX_PAGE_SIZE),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List order responses (ORDRSP)"""
    require_staff(current_user)

    query = (
        select(EDIOrderResponse)
        .options(
            selectinload(EDIOrderResponse.vendor),
            selectinload(EDIOrderResponse.purchase_order)
        )
        .order_by(EDIOrderResponse.created_at.desc())
    )

    if vendor_id:
        query = query.where(EDIOrderResponse.vendor_id == vendor_id)

    if purchase_order_id:
        query = query.where(EDIOrderResponse.purchase_order_id == purchase_order_id)

    # Count total
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Apply pagination
    offset = (page - 1) * per_page
    query = query.offset(offset).limit(per_page)

    result = await db.execute(query)
    responses = result.scalars().all()

    items = [
        EDIOrderResponseResponse(
            id=r.id,
            edi_transaction_id=r.edi_transaction_id,
            purchase_order_id=r.purchase_order_id,
            vendor_id=r.vendor_id,
            vendor_order_number=r.vendor_order_number,
            response_date=r.response_date,
            response_code=r.response_code,
            response_description=r.response_description,
            items_accepted=r.items_accepted,
            items_rejected=r.items_rejected,
            items_backordered=r.items_backordered,
            items_substituted=r.items_substituted,
            expected_ship_date=r.expected_ship_date,
            expected_delivery_date=r.expected_delivery_date,
            is_processed=r.is_processed,
            processed_at=r.processed_at,
            created_at=r.created_at,
            vendor_name=r.vendor.name if r.vendor else None,
            po_number=r.purchase_order.po_number if r.purchase_order else None
        )
        for r in responses
    ]

    return EDIOrderResponseListResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
        pages=(total + per_page - 1) // per_page
    )


