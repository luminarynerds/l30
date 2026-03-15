"""Family / linked accounts endpoint."""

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

@router.get("/patrons/{patron_id}/family", response_model=PatronFamilyResponse)
async def get_patron_family(
    patron_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get family/linked accounts for a patron.

    Returns:
    - Parent/guardian info if the patron is a minor with a linked parent
    - Children accounts if the patron has children linked to them
    """
    patron = await get_or_404(db, User, patron_id, "Patron not found")

    parent_guardian = None
    if patron.parent_guardian_id:
        parent_result = await db.execute(
            select(User).where(User.id == patron.parent_guardian_id)
        )
        parent = parent_result.scalar_one_or_none()
        if parent:
            parent_guardian = LinkedAccountInfo(
                id=parent.id,
                first_name=parent.first_name,
                last_name=parent.last_name,
                email=parent.email,
                library_card=parent.library_card,
                is_active=parent.is_active,
            )

    children_result = await db.execute(
        select(User).where(User.parent_guardian_id == patron_id)
    )
    children_list = children_result.scalars().all()
    children = [
        LinkedAccountInfo(
            id=child.id,
            first_name=child.first_name,
            last_name=child.last_name,
            email=child.email,
            library_card=child.library_card,
            is_active=child.is_active,
        )
        for child in children_list
    ]

    return PatronFamilyResponse(
        patron_id=patron_id,
        parent_guardian=parent_guardian,
        children=children,
    )
