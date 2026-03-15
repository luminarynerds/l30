"""Patron checkouts and holds listing endpoints."""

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

@router.get("/patrons/{patron_id}/checkouts", response_model=List[CheckoutResponse])
async def get_patron_checkouts(
    patron_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get all active checkouts for a patron."""
    patron = await get_or_404(db, User, patron_id, "Patron not found")
    result = await db.execute(
        select(Checkout)
        .where(
            Checkout.user_id == patron_id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
        .order_by(Checkout.due_date.asc())
    )
    checkouts = result.scalars().all()
    items_map = {}
    if checkouts:
        item_ids = [c.item_id for c in checkouts]
        items_result = await db.execute(select(CatalogItem).where(CatalogItem.id.in_(item_ids)))
        items_map = {i.id: i for i in items_result.scalars().all()}
    return [
        CheckoutResponse(
            id=c.id,
            user_id=c.user_id,
            item_id=c.item_id,
            status=c.status,
            checked_out_at=c.checked_out_at,
            due_date=c.due_date,
            returned_at=c.returned_at,
            renewal_count=c.renewal_count,
            item_title=items_map.get(c.item_id, None) and items_map[c.item_id].title,
            item_author=items_map.get(c.item_id, None) and items_map[c.item_id].author,
        )
        for c in checkouts
    ]


@router.get("/patrons/{patron_id}/holds", response_model=List[HoldResponse])
async def get_patron_holds(
    patron_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get all active holds for a patron."""
    patron = await get_or_404(db, User, patron_id, "Patron not found")
    result = await db.execute(
        select(Hold)
        .where(
            Hold.user_id == patron_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
        .order_by(Hold.created_at.desc())
    )
    holds = result.scalars().all()
    items_map = {}
    if holds:
        item_ids = [h.item_id for h in holds]
        items_result = await db.execute(select(CatalogItem).where(CatalogItem.id.in_(item_ids)))
        items_map = {i.id: i for i in items_result.scalars().all()}
    return [
        HoldResponse(
            id=h.id,
            user_id=h.user_id,
            item_id=h.item_id,
            status=h.status,
            created_at=h.created_at,
            expires_at=h.expires_at,
            position=h.position,
            item_title=items_map.get(h.item_id, None) and items_map[h.item_id].title,
            item_author=items_map.get(h.item_id, None) and items_map[h.item_id].author,
        )
        for h in holds
    ]

