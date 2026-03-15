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

# ============ Shipment Notices ============


@router.get("/shipment-notices", response_model=EDIShipmentNoticeListResponse)
async def list_shipment_notices(
    vendor_id: int | None = Query(None),
    purchase_order_id: int | None = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(PaginationDefaults.DEFAULT_PAGE_SIZE, ge=1, le=PaginationDefaults.MAX_PAGE_SIZE),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List shipment notices (DESADV)"""
    require_staff(current_user)

    query = (
        select(EDIShipmentNotice)
        .options(
            selectinload(EDIShipmentNotice.vendor),
            selectinload(EDIShipmentNotice.purchase_order)
        )
        .order_by(EDIShipmentNotice.created_at.desc())
    )

    if vendor_id:
        query = query.where(EDIShipmentNotice.vendor_id == vendor_id)

    if purchase_order_id:
        query = query.where(EDIShipmentNotice.purchase_order_id == purchase_order_id)

    # Count total
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Apply pagination
    offset = (page - 1) * per_page
    query = query.offset(offset).limit(per_page)

    result = await db.execute(query)
    notices = result.scalars().all()

    items = [
        EDIShipmentNoticeResponse(
            id=n.id,
            edi_transaction_id=n.edi_transaction_id,
            purchase_order_id=n.purchase_order_id,
            vendor_id=n.vendor_id,
            shipment_number=n.shipment_number,
            ship_date=n.ship_date,
            expected_delivery_date=n.expected_delivery_date,
            carrier_name=n.carrier_name,
            carrier_code=n.carrier_code,
            tracking_number=n.tracking_number,
            package_count=n.package_count,
            total_weight=n.total_weight,
            weight_unit=n.weight_unit,
            total_items_shipped=n.total_items_shipped,
            is_processed=n.is_processed,
            processed_at=n.processed_at,
            created_at=n.created_at,
            vendor_name=n.vendor.name if n.vendor else None,
            po_number=n.purchase_order.po_number if n.purchase_order else None
        )
        for n in notices
    ]

    return EDIShipmentNoticeListResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
        pages=(total + per_page - 1) // per_page
    )


# ============ Statistics ============


@router.get("/statistics", response_model=EDIStatistics)
async def get_statistics(
    vendor_id: int | None = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get EDI statistics"""
    require_staff(current_user)

    processor = EDIProcessor(db)
    stats = await processor.get_statistics(vendor_id)

    return EDIStatistics(
        total_transactions=stats["total_transactions"],
        pending_transactions=stats["pending_transactions"],
        failed_transactions=stats["failed_transactions"],
        successful_transactions=stats["successful_transactions"],
        pending_invoices=stats["pending_invoices"],
        disputed_invoices=stats["disputed_invoices"],
        total_invoice_amount=Decimal(stats["total_invoice_amount"]),
        last_24h_transactions=stats["last_24h_transactions"],
        by_message_type=stats["by_message_type"]
    )


@router.get("/invoices/batch-reconcile")
async def get_invoices_batch_reconcile_status(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get status of /invoices/batch-reconcile operation."""
    return {"status": "pending", "processed": 0, "total": 0}




