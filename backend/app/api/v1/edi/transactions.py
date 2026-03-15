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

@router.get("/transactions", response_model=EDITransactionListResponse)
async def list_transactions(
    vendor_id: int | None = Query(None),
    purchase_order_id: int | None = Query(None),
    message_type: EDIMessageType | None = Query(None),
    status: EDITransactionStatus | None = Query(None),
    direction: str | None = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(PaginationDefaults.DEFAULT_PAGE_SIZE, ge=1, le=PaginationDefaults.MAX_PAGE_SIZE),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List EDI transactions with filters"""
    require_staff(current_user)

    query = (
        select(EDITransaction)
        .options(
            selectinload(EDITransaction.vendor_edi_profile).selectinload(VendorEDIProfile.vendor),
            selectinload(EDITransaction.purchase_order)
        )
        .order_by(EDITransaction.created_at.desc())
    )

    if vendor_id:
        query = query.join(VendorEDIProfile).where(VendorEDIProfile.vendor_id == vendor_id)

    if purchase_order_id:
        query = query.where(EDITransaction.purchase_order_id == purchase_order_id)

    if message_type:
        query = query.where(EDITransaction.message_type == message_type)

    if status:
        query = query.where(EDITransaction.status == status)

    if direction:
        query = query.where(EDITransaction.direction == direction)

    # Count total
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Apply pagination
    offset = (page - 1) * per_page
    query = query.offset(offset).limit(per_page)

    result = await db.execute(query)
    transactions = result.scalars().all()

    items = []
    for t in transactions:
        vendor_name = None
        if t.vendor_edi_profile and t.vendor_edi_profile.vendor:
            vendor_name = t.vendor_edi_profile.vendor.name

        items.append(EDITransactionResponse(
            id=t.id,
            vendor_edi_profile_id=t.vendor_edi_profile_id,
            purchase_order_id=t.purchase_order_id,
            message_type=t.message_type,
            direction=t.direction,
            interchange_control_number=t.interchange_control_number,
            message_reference_number=t.message_reference_number,
            status=t.status,
            filename=t.filename,
            retry_count=t.retry_count,
            next_retry_at=t.next_retry_at,
            last_error=t.last_error,
            created_at=t.created_at,
            sent_at=t.sent_at,
            received_at=t.received_at,
            processed_at=t.processed_at,
            vendor_name=vendor_name,
            po_number=t.purchase_order.po_number if t.purchase_order else None
        ))

    return EDITransactionListResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
        pages=(total + per_page - 1) // per_page
    )


@router.get("/transactions/{transaction_id}", response_model=EDITransactionDetail)
async def get_transaction(
    transaction_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get transaction details including raw message"""
    require_staff(current_user)

    result = await db.execute(
        select(EDITransaction)
        .where(EDITransaction.id == transaction_id)
        .options(
            selectinload(EDITransaction.vendor_edi_profile).selectinload(VendorEDIProfile.vendor),
            selectinload(EDITransaction.purchase_order)
        )
    )
    t = result.scalar_one_or_none()

    if not t:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transaction not found")

    parsed_data = None
    if t.parsed_data:
        try:
            parsed_data = json.loads(t.parsed_data)
        except json.JSONDecodeError:
            logger.warning(
                "Failed to parse parsed_data JSON for EDI transaction %s",
                t.id,
            )

    vendor_name = None
    if t.vendor_edi_profile and t.vendor_edi_profile.vendor:
        vendor_name = t.vendor_edi_profile.vendor.name

    return EDITransactionDetail(
        id=t.id,
        vendor_edi_profile_id=t.vendor_edi_profile_id,
        purchase_order_id=t.purchase_order_id,
        message_type=t.message_type,
        direction=t.direction,
        interchange_control_number=t.interchange_control_number,
        message_reference_number=t.message_reference_number,
        status=t.status,
        filename=t.filename,
        retry_count=t.retry_count,
        next_retry_at=t.next_retry_at,
        last_error=t.last_error,
        created_at=t.created_at,
        sent_at=t.sent_at,
        received_at=t.received_at,
        processed_at=t.processed_at,
        vendor_name=vendor_name,
        po_number=t.purchase_order.po_number if t.purchase_order else None,
        raw_message=t.raw_message,
        parsed_data=parsed_data
    )


@router.get("/transactions/{transaction_id}/retry", response_model=RetryTransactionResponse)
@router.post("/transactions/{transaction_id}/retry", response_model=RetryTransactionResponse)
async def retry_transaction(
    transaction_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retry a failed transaction"""
    require_staff(current_user)

    processor = EDIProcessor(db)
    success, message = await processor.retry_failed_transaction(transaction_id)

    # Get updated transaction
    result = await db.execute(
        select(EDITransaction).where(EDITransaction.id == transaction_id)
    )
    t = result.scalar_one_or_none()

    return RetryTransactionResponse(
        success=success,
        transaction_id=transaction_id,
        new_status=t.status if t else EDITransactionStatus.FAILED,
        message=message,
        error=message if not success else None
    )


