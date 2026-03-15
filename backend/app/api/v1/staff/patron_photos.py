"""Patron photo upload and deletion endpoints."""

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

@router.get("/patrons/{patron_id}/photo", response_model=PatronPhotoResponse)
@router.post("/patrons/{patron_id}/photo", response_model=PatronPhotoResponse)
@limiter.limit("10/minute")
async def upload_patron_photo(
    request: Request,
    patron_id: int,
    photo_data: PatronPhotoUpload,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Upload a photo for a patron.

    The photo should be base64 encoded. Supported formats: JPEG, PNG.
    Maximum size: 5MB after base64 encoding.
    """
    import base64

    patron = await get_or_404(db, User, patron_id, "Patron not found")

    try:
        photo_str = photo_data.photo_data
        if "," in photo_str:
            photo_str = photo_str.split(",")[1]

        decoded = base64.b64decode(photo_str)

        if len(decoded) > 5 * 1024 * 1024:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Photo size exceeds 5MB limit")

        if photo_data.content_type not in ["image/jpeg", "image/png", "image/gif", "image/webp"]:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid image format. Supported: JPEG, PNG, GIF, WebP")

        photo_url = f"data:{photo_data.content_type};base64,{photo_str}"

    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid photo data")

    patron.photo_url = photo_url
    await db.commit()
    await db.refresh(patron)

    return PatronPhotoResponse(
        photo_url=photo_url,
        message="Photo uploaded successfully",
    )


@router.delete("/patrons/{patron_id}/photo", status_code=status.HTTP_204_NO_CONTENT)
@limiter.limit("10/minute")
async def delete_patron_photo(
    request: Request,
    patron_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Delete a patron's photo."""
    patron = await get_or_404(db, User, patron_id, "Patron not found")

    patron.photo_url = None
    await db.commit()


