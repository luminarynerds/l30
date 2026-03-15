"""Bulk patron operations: block, waive fines, notify."""

from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....core.rate_limit import limiter
from ....models.catalog import CatalogItem
from ....models.multi_branch import Branch
from ....models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ....models.fine import Fine, FineStatus
from ....models.user import User, UserRole
from ....schemas.circulation import CheckoutResponse, HoldResponse
from ....schemas.fine import FineResponse
from ....schemas.user import UserResponse, UserUpdate
from ....services.bulk_operations_service import (
    bulk_block_patrons as svc_bulk_block,
    bulk_send_notification as svc_bulk_notify,
    bulk_waive_fines as svc_bulk_waive,
    validate_bulk_request,
)
from ....services.unified_circulation_service import checkout_item
from ....services.patron_query_builder import PatronQueryBuilder
from ...dependencies import require_staff
from .patrons_schemas import (
    AtRiskCounts, AtRiskPatron,
    BulkBlockRequest, BulkBlockResponse,
    BulkNotificationRequest, BulkNotificationResponse,
    BulkWaiveFinesRequest, BulkWaiveFinesResponse,
    LinkedAccountInfo, OverdueFilter,
    PatronActivityListResponse, PatronActivityResponse,
    PatronBlock, PatronDetailResponse,
    PatronExportData, PatronExportResponse,
    PatronFamilyResponse, PatronListResponse,
    PatronPhotoResponse, PatronPhotoUpload,
    PatronSortField, PatronStatisticsResponse,
    PatronStatusUpdate,
    PlaceHoldForPatronRequest, PlaceHoldForPatronResponse,
    QuickCheckoutRequest, QuickCheckoutResponse,
    RenewAllResponse, ReturnAllResponse,
    SortDirection, StaffListResponse,
)


router = APIRouter()

@router.get("/patrons/bulk-block", response_model=BulkBlockResponse)
@router.post("/patrons/bulk-block", response_model=BulkBlockResponse)
@limiter.limit("10/minute")
async def bulk_block_patrons(
    request: Request,
    block_data: BulkBlockRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Block or unblock multiple patron accounts at once.

    SECURITY: Rate limited to 10 requests/minute to prevent abuse.
    """
    try:
        validate_bulk_request(block_data.patron_ids)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    result = await svc_bulk_block(
        db=db,
        patron_ids=block_data.patron_ids,
        blocked=block_data.blocked,
        reason=block_data.reason,
    )
    return BulkBlockResponse(**result)


@router.get("/patrons/bulk-waive-fines", response_model=BulkWaiveFinesResponse)
@router.post("/patrons/bulk-waive-fines", response_model=BulkWaiveFinesResponse)
@limiter.limit("10/minute")
async def bulk_waive_fines(
    request: Request,
    waive_data: BulkWaiveFinesRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Waive all outstanding fines for multiple patrons (e.g., amnesty day).

    SECURITY: Rate limited to 10 requests/minute to prevent abuse.
    """
    try:
        validate_bulk_request(waive_data.patron_ids)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    result = await svc_bulk_waive(
        db=db,
        patron_ids=waive_data.patron_ids,
        staff_user_id=staff_user.id,
        reason=waive_data.reason,
    )
    return BulkWaiveFinesResponse(**result)


@router.get("/patrons/bulk-notify", response_model=BulkNotificationResponse)
@router.post("/patrons/bulk-notify", response_model=BulkNotificationResponse)
@limiter.limit("5/minute")
async def bulk_send_notification(
    request: Request,
    notify_data: BulkNotificationRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Send a notification/email to multiple patrons.

    SECURITY: Rate limited to 5 requests/minute to prevent spam.
    """
    try:
        validate_bulk_request(notify_data.patron_ids)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    if not notify_data.subject or not notify_data.message:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Subject and message are required")

    result = await svc_bulk_notify(
        db=db,
        patron_ids=notify_data.patron_ids,
        subject=notify_data.subject,
        message=notify_data.message,
        notification_type=notify_data.notification_type,
    )
    return BulkNotificationResponse(**result)


