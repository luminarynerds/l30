# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Staff - Patron Management API Endpoints

This module provides endpoints for:
- Patron listing and search
- Patron details view
- Patron profile updates
- Patron blocking/unblocking
- Bulk operations (block, waive fines, notify)
- Patron activity timeline
- Quick circulation operations
- Family / linked accounts
- Patron export

Related modules:
- staff_circulation.py: Checkout/checkin operations
- staff_fines.py: Fines management
- staff_catalog.py: Catalog CRUD
- staff_reports.py: Reporting
- staff_dashboard.py: Dashboard statistics

Schemas are defined in patrons_schemas.py.
Bulk operation logic is in services/bulk_operations_service.py.
Query building logic is in services/patron_query_builder.py.
"""
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....core.rate_limit import limiter
from ....models.catalog import CatalogItem
from ....models.inventory import ItemCopy
from ....models.multi_branch import Branch
from ....models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ....models.fine import Fine, FineStatus
from ....models.user import User, UserRole
from ....models.patron_communication import MessageChannel, MessageStatus, PatronMessage
from ....schemas.circulation import CheckoutResponse, HoldResponse
from ....schemas.fine import FineResponse
from ....schemas.user import UserResponse
from ....models.audit_log import AuditAction, AuditLog
from ....models.outreach import OutreachPartner
from pydantic import BaseModel
from ....services.bulk_operations_service import (
    bulk_block_patrons as svc_bulk_block,
    bulk_send_notification as svc_bulk_notify,
    bulk_waive_fines as svc_bulk_waive,
    validate_bulk_request,
)
from ....services.unified_circulation_service import checkout_item
from ....services.patron_query_builder import PatronQueryBuilder
from ..dependencies import require_staff
from .patrons_schemas import (
    AtRiskCounts,
    AtRiskPatron,
    BulkBlockRequest,
    BulkBlockResponse,
    BulkNotificationRequest,
    BulkNotificationResponse,
    BulkWaiveFinesRequest,
    BulkWaiveFinesResponse,
    LinkedAccountInfo,
    OverdueFilter,
    PatronActivityListResponse,
    PatronActivityResponse,
    PatronBlock,
    PatronDetailResponse,
    PatronExportData,
    PatronExportResponse,
    PatronFamilyResponse,
    PatronListResponse,
    PatronPhotoResponse,
    PatronPhotoUpload,
    PatronSortField,
    PatronStatisticsResponse,
    PatronStatusUpdate,
    PlaceHoldForPatronRequest,
    PlaceHoldForPatronResponse,
    QuickCheckoutRequest,
    QuickCheckoutResponse,
    RenewAllResponse,
    ReturnAllResponse,
    SortDirection,
    StaffListResponse,
)

router = APIRouter(prefix="/staff", tags=["staff-patrons"])


# =============================================================================
# Patron Statistics Endpoint
# =============================================================================


@router.get("/patrons/statistics", response_model=PatronStatisticsResponse)
async def get_patron_statistics(
    range_start: Optional[date] = Query(
        None,
        description="Anchor date for new_this_week/new_this_month counts. "
                    "Both range_start and range_end must be provided together. "
                    "When omitted, behavior is relative to now (this week / this month).",
    ),
    range_end: Optional[date] = Query(
        None,
        description="End-of-range anchor (inclusive). See range_start.",
    ),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get aggregated patron statistics for the dashboard.

    Returns:
    - Total patron counts (active vs blocked)
    - New patrons in the week/month ending at range_end (or now)
    - Total outstanding fines
    - Total overdue items count
    - At-risk patron counts and lists

    If range_start and range_end are both provided, the new_this_week and
    new_this_month windows are anchored at range_end (last 7 / 30 days
    ending range_end, clipped at range_start). When omitted, the anchor
    is now.
    """
    if (range_start is None) != (range_end is None):
        raise HTTPException(
            status_code=400,
            detail="range_start and range_end must be provided together",
        )
    if range_start is not None and range_end is not None and range_start > range_end:
        raise HTTPException(
            status_code=400,
            detail="range_start must be on or before range_end",
        )

    now = datetime.now(timezone.utc)
    if range_end is not None:
        anchor = datetime.combine(range_end, datetime.max.time(), tzinfo=timezone.utc)
    else:
        anchor = now
    week_ago = anchor - timedelta(days=7)
    month_ago = anchor - timedelta(days=30)
    ninety_days_ago = now - timedelta(days=90)

    if range_start is not None:
        range_floor = datetime.combine(range_start, datetime.min.time(), tzinfo=timezone.utc)
        if week_ago < range_floor:
            week_ago = range_floor
        if month_ago < range_floor:
            month_ago = range_floor

    # Total patrons count
    total_result = await db.execute(
        select(func.count(User.id)).where(User.role == UserRole.PATRON)
    )
    total_patrons = total_result.scalar() or 0

    # Active patrons count
    active_result = await db.execute(
        select(func.count(User.id)).where(
            User.role == UserRole.PATRON,
            User.is_active == True
        )
    )
    active_patrons = active_result.scalar() or 0

    # Blocked patrons count
    blocked_patrons = total_patrons - active_patrons

    # New patrons in the 7-day window ending at anchor
    new_week_result = await db.execute(
        select(func.count(User.id)).where(
            User.role == UserRole.PATRON,
            User.created_at >= week_ago,
            User.created_at <= anchor,
        )
    )
    new_this_week = new_week_result.scalar() or 0

    # New patrons in the 30-day window ending at anchor
    new_month_result = await db.execute(
        select(func.count(User.id)).where(
            User.role == UserRole.PATRON,
            User.created_at >= month_ago,
            User.created_at <= anchor,
        )
    )
    new_this_month = new_month_result.scalar() or 0

    # Total outstanding fines
    fines_result = await db.execute(
        select(func.coalesce(func.sum(Fine.amount - Fine.amount_paid), Decimal("0.00"))).where(
            Fine.status.in_([FineStatus.unpaid, FineStatus.partial])
        )
    )
    total_fines_outstanding = fines_result.scalar() or Decimal("0.00")

    # Total overdue items count
    overdue_result = await db.execute(
        select(func.count(Checkout.id)).where(
            Checkout.status == CheckoutStatus.overdue,
            Checkout.returned_at.is_(None)
        )
    )
    total_overdue_items = overdue_result.scalar() or 0

    # At-risk: Patrons with 3+ overdue items
    overdue_subquery = (
        select(
            Checkout.user_id,
            func.count(Checkout.id).label("overdue_count")
        )
        .where(
            Checkout.status == CheckoutStatus.overdue,
            Checkout.returned_at.is_(None)
        )
        .group_by(Checkout.user_id)
        .having(func.count(Checkout.id) >= 3)
        .subquery()
    )

    many_overdue_result = await db.execute(
        select(User, overdue_subquery.c.overdue_count)
        .join(overdue_subquery, User.id == overdue_subquery.c.user_id)
        .where(User.role == UserRole.PATRON)
        .order_by(overdue_subquery.c.overdue_count.desc())
        .limit(10)
    )
    patrons_with_many_overdue_rows = many_overdue_result.all()

    many_overdue_count_result = await db.execute(
        select(func.count()).select_from(overdue_subquery)
    )
    patrons_with_many_overdue_count = many_overdue_count_result.scalar() or 0

    # At-risk: Patrons with fines over $25
    high_fines_subquery = (
        select(
            Fine.user_id,
            func.sum(Fine.amount - Fine.amount_paid).label("fines_balance")
        )
        .where(Fine.status.in_([FineStatus.unpaid, FineStatus.partial]))
        .group_by(Fine.user_id)
        .having(func.sum(Fine.amount - Fine.amount_paid) > Decimal("25.00"))
        .subquery()
    )

    high_fines_result = await db.execute(
        select(User, high_fines_subquery.c.fines_balance)
        .join(high_fines_subquery, User.id == high_fines_subquery.c.user_id)
        .where(User.role == UserRole.PATRON)
        .order_by(high_fines_subquery.c.fines_balance.desc())
        .limit(10)
    )
    patrons_with_high_fines_rows = high_fines_result.all()

    high_fines_count_result = await db.execute(
        select(func.count()).select_from(high_fines_subquery)
    )
    patrons_with_high_fines_count = high_fines_count_result.scalar() or 0

    # At-risk: Inactive patrons (no activity in 90+ days).
    # Uses the materialized users.last_activity_at column (backfilled +
    # trigger-maintained from checkouts/holds/patron_messages/last_login).
    # Falls back to created_at if the column is NULL (very new accounts).
    last_activity_expr = func.coalesce(User.last_activity_at, User.created_at)

    inactive_result = await db.execute(
        select(User, last_activity_expr.label("last_activity"))
        .where(
            User.role == UserRole.PATRON,
            User.is_active == True,
            last_activity_expr < ninety_days_ago,
        )
        .order_by(last_activity_expr.asc())
        .limit(10)
    )
    inactive_patrons_rows = inactive_result.all()

    inactive_count_result = await db.execute(
        select(func.count(User.id))
        .where(
            User.role == UserRole.PATRON,
            User.is_active == True,
            last_activity_expr < ninety_days_ago,
        )
    )
    inactive_patrons_count = inactive_count_result.scalar() or 0

    # Build response
    return PatronStatisticsResponse(
        total_patrons=total_patrons,
        active_patrons=active_patrons,
        blocked_patrons=blocked_patrons,
        new_this_week=new_this_week,
        new_this_month=new_this_month,
        total_fines_outstanding=total_fines_outstanding,
        total_overdue_items=total_overdue_items,
        at_risk_counts=AtRiskCounts(
            patrons_with_many_overdue=patrons_with_many_overdue_count,
            patrons_with_high_fines=patrons_with_high_fines_count,
            inactive_patrons=inactive_patrons_count,
        ),
        patrons_with_many_overdue=[
            AtRiskPatron(
                id=patron.id,
                first_name=patron.first_name,
                last_name=patron.last_name,
                email=patron.email,
                library_card=patron.library_card,
                overdue_count=overdue_count,
            )
            for patron, overdue_count in patrons_with_many_overdue_rows
        ],
        patrons_with_high_fines=[
            AtRiskPatron(
                id=patron.id,
                first_name=patron.first_name,
                last_name=patron.last_name,
                email=patron.email,
                library_card=patron.library_card,
                fines_balance=fines_balance or Decimal("0.00"),
            )
            for patron, fines_balance in patrons_with_high_fines_rows
        ],
        inactive_patrons=[
            AtRiskPatron(
                id=patron.id,
                first_name=patron.first_name,
                last_name=patron.last_name,
                email=patron.email,
                library_card=patron.library_card,
                last_activity_date=last_activity,
            )
            for patron, last_activity in inactive_patrons_rows
        ],
    )


# =============================================================================
# Patron Management Endpoints
# =============================================================================


@router.get("/patrons", response_model=PatronListResponse)
async def list_patrons(
    search: Optional[str] = Query(
        None, description="Search by name, email, or card number"
    ),
    is_active: Optional[bool] = Query(None, description="Filter by active status"),
    # Advanced filters
    member_since_from: Optional[date] = Query(
        None, description="Filter patrons who joined on or after this date"
    ),
    member_since_to: Optional[date] = Query(
        None, description="Filter patrons who joined on or before this date"
    ),
    fines_min: Optional[float] = Query(
        None, ge=0, description="Minimum fines balance"
    ),
    fines_max: Optional[float] = Query(
        None, ge=0, description="Maximum fines balance"
    ),
    checkout_count_min: Optional[int] = Query(
        None, ge=0, description="Minimum total checkout count"
    ),
    has_overdue: Optional[OverdueFilter] = Query(
        None, description="Filter by overdue items status"
    ),
    # Sorting
    sort_by: PatronSortField = Query(
        PatronSortField.name, description="Field to sort by"
    ),
    sort_direction: SortDirection = Query(
        SortDirection.asc, description="Sort direction"
    ),
    # Pagination
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Search and list all patrons with advanced filtering and sorting.

    Supports:
    - Text search by name, email, or library card
    - Date range filter for membership date
    - Fines balance range filter
    - Minimum checkout count filter
    - Overdue items filter
    - Multiple sort options with direction control
    """
    builder = (
        PatronQueryBuilder()
        .search(search)
        .filter_active(is_active)
        .filter_member_since(member_since_from, member_since_to)
        .filter_fines_range(fines_min, fines_max)
        .filter_checkout_count(checkout_count_min)
        .filter_overdue(has_overdue.value if has_overdue else None)
        .sort_by(sort_by.value, sort_direction.value)
    )
    query, count_query = builder.build()

    # Execute count query
    total_result = await db.execute(count_query)
    total_count = total_result.scalar() or 0

    # Execute main query with pagination
    result = await db.execute(query.offset(offset).limit(limit))
    patrons = result.scalars().all()

    return PatronListResponse(
        patrons=[UserResponse.model_validate(p) for p in patrons],
        total_count=total_count,
    )


@router.get("/patrons/{patron_id}", response_model=PatronDetailResponse)
async def get_patron_detail(
    patron_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get detailed patron info including checkouts, holds, and fines."""
    patron = await get_or_404(db, User, patron_id, "Patron not found")

    checkouts_result = await db.execute(
        select(Checkout, CatalogItem)
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(
            Checkout.user_id == patron_id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
        .order_by(Checkout.due_date)
    )
    checkouts = [
        CheckoutResponse(
            id=c.id,
            user_id=c.user_id,
            item_id=c.item_id,
            status=c.status,
            checked_out_at=c.checked_out_at,
            due_date=c.due_date,
            returned_at=c.returned_at,
            renewal_count=c.renewal_count,
            item_title=item.title,
            item_author=item.author,
        )
        for c, item in checkouts_result.all()
    ]

    holds_result = await db.execute(
        select(Hold, CatalogItem)
        .join(CatalogItem, Hold.item_id == CatalogItem.id)
        .where(
            Hold.user_id == patron_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
        .order_by(Hold.created_at)
    )
    holds = [
        HoldResponse(
            id=h.id,
            user_id=h.user_id,
            item_id=h.item_id,
            status=h.status,
            position=h.position,
            created_at=h.created_at,
            notified_at=h.notified_at,
            expires_at=h.expires_at,
            item_title=item.title,
            item_author=item.author,
        )
        for h, item in holds_result.all()
    ]

    fines_result = await db.execute(
        select(Fine)
        .where(
            Fine.user_id == patron_id,
            Fine.status.in_([FineStatus.unpaid, FineStatus.partial]),
        )
        .order_by(Fine.created_at.desc())
    )
    fines_list = fines_result.scalars().all()
    fines = [
        FineResponse(
            id=f.id,
            user_id=f.user_id,
            checkout_id=f.checkout_id,
            fine_type=f.fine_type,
            status=f.status,
            amount=f.amount,
            amount_paid=f.amount_paid,
            balance=f.amount - f.amount_paid,
            description=f.description,
            notes=f.notes,
            created_at=f.created_at,
            paid_at=f.paid_at,
            waived_at=f.waived_at,
            waived_by_id=f.waived_by_id,
        )
        for f in fines_list
    ]

    total_owed = sum(f.balance for f in fines)

    return PatronDetailResponse(
        id=patron.id,
        email=patron.email,
        first_name=patron.first_name,
        last_name=patron.last_name,
        role=patron.role,
        is_active=patron.is_active,
        library_card=patron.library_card,
        phone=patron.phone,
        address=patron.address,
        email_verified=patron.email_verified,
        track_reading_history=patron.track_reading_history,
        created_at=patron.created_at,
        checkouts=checkouts,
        holds=holds,
        fines=fines,
        total_fines_owed=total_owed,
    )



@router.post("/patrons/{patron_id}/block", response_model=UserResponse)
@limiter.limit("10/minute")
async def block_unblock_patron(
    request: Request,
    patron_id: int,
    block_data: PatronBlock,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Block or unblock a patron account (legacy endpoint).

    For more granular control including suspension, use POST /patrons/{patron_id}/status instead.
    """
    from ....services.suspension_service import block_patron, unblock_patron

    patron = await get_or_404(db, User, patron_id, "Patron not found")

    try:
        if block_data.blocked:
            await block_patron(
                patron=patron,
                db=db,
                reason=block_data.reason or "Blocked by staff",
                blocked_by_id=staff_user.id,
            )
        else:
            await unblock_patron(
                patron=patron,
                db=db,
                unblocked_by_id=staff_user.id,
            )

        await db.commit()
        await db.refresh(patron)
        return patron
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.post("/patrons/{patron_id}/status", response_model=UserResponse)
@limiter.limit("10/minute")
async def update_patron_status(
    request: Request,
    patron_id: int,
    status_data: PatronStatusUpdate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Update patron account status (block/unblock/suspend/unsuspend).

    Actions:
    - **block**: Administrative block. Requires staff to manually unblock. Use for policy violations.
    - **unblock**: Remove any block or suspension. Restores account to active status.
    - **suspend**: Temporary suspension. Can include a suspended_until date for auto-lift.
                   Use for overdue items, unpaid fines, or other temporary issues.
    - **unsuspend**: Remove a suspension. Restores account to active status.

    Note: Deceased patrons cannot be blocked, suspended, or have their status changed.
    """
    from ....services.suspension_service import (
        block_patron,
        unblock_patron,
        suspend_patron,
        lift_suspension,
    )

    patron = await get_or_404(db, User, patron_id, "Patron not found")

    try:
        if status_data.action == "block":
            if not status_data.reason:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Reason is required for blocking a patron"
                )
            await block_patron(
                patron=patron,
                db=db,
                reason=status_data.reason,
                blocked_by_id=staff_user.id,
            )

        elif status_data.action == "unblock":
            await unblock_patron(
                patron=patron,
                db=db,
                unblocked_by_id=staff_user.id,
            )

        elif status_data.action == "suspend":
            if not status_data.reason:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Reason is required for suspending a patron"
                )
            await suspend_patron(
                patron=patron,
                db=db,
                reason=status_data.reason,
                suspended_by_id=staff_user.id,
                suspended_until=status_data.suspended_until,
            )

        elif status_data.action == "unsuspend":
            await lift_suspension(
                patron=patron,
                db=db,
                lifted_by_id=staff_user.id,
            )

        await db.commit()
        await db.refresh(patron)
        return patron

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


# =============================================================================
# Staff User Management Endpoints
# =============================================================================


@router.get("", response_model=StaffListResponse)
async def list_staff(
    search: Optional[str] = Query(None, description="Search by name or email"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List all staff members (STAFF, ADMIN, SUPER_ADMIN roles)."""
    query = select(User).where(User.role.in_([UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]))
    count_query = select(func.count(User.id)).where(User.role.in_([UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]))

    if search:
        safe_search = search.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        search_filter = or_(
            User.first_name.ilike(f"%{safe_search}%"),
            User.last_name.ilike(f"%{safe_search}%"),
            User.email.ilike(f"%{safe_search}%"),
        )
        query = query.where(search_filter)
        count_query = count_query.where(search_filter)

    total_result = await db.execute(count_query)
    total_count = total_result.scalar() or 0

    result = await db.execute(
        query.order_by(User.last_name, User.first_name).offset(offset).limit(limit)
    )
    staff = result.scalars().all()

    return StaffListResponse(
        staff=[UserResponse.model_validate(s) for s in staff],
        total_count=total_count,
    )


@router.get("/{staff_id:int}", response_model=UserResponse)
async def get_staff_member(
    staff_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get specific staff member information."""
    result = await db.execute(
        select(User).where(
            User.id == staff_id,
            User.role.in_([UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN])
        )
    )
    staff = result.scalar_one_or_none()

    if not staff:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Staff member not found")

    return staff


# =============================================================================
# Bulk Operations Endpoints
# =============================================================================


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


# =============================================================================
# Patron Export Endpoint
# =============================================================================


@router.get("/patrons/export", response_model=PatronExportResponse)
async def export_patrons(
    patron_ids: Optional[str] = Query(
        None, description="Comma-separated patron IDs to export (exports all if not provided)"
    ),
    status_filter: Optional[str] = Query(
        None, description="Filter by status: active, blocked, or all"
    ),
    format: str = Query("json", description="Export format: json, csv"),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Export patron data for reporting purposes.

    Returns patron data that can be used for CSV or PDF generation on the frontend.
    """
    from fastapi.responses import Response
    import csv
    import io

    query = select(User).where(User.role == UserRole.PATRON)

    # Filter by specific IDs if provided
    if patron_ids:
        try:
            ids = [int(id.strip()) for id in patron_ids.split(",") if id.strip()]
            if ids:
                query = query.where(User.id.in_(ids))
        except ValueError:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid patron IDs format")

    # Filter by status
    if status_filter == "active":
        query = query.where(User.is_active == True)
    elif status_filter == "blocked":
        query = query.where(User.is_active == False)

    # Build subqueries for stats to avoid N+1 (was 4 queries per patron)
    current_checkouts_sq = (
        select(Checkout.user_id, func.count(Checkout.id).label("cnt"))
        .where(Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]))
        .group_by(Checkout.user_id)
    ).subquery()

    total_checkouts_sq = (
        select(Checkout.user_id, func.count(Checkout.id).label("cnt"))
        .group_by(Checkout.user_id)
    ).subquery()

    current_holds_sq = (
        select(Hold.user_id, func.count(Hold.id).label("cnt"))
        .where(Hold.status.in_([HoldStatus.pending, HoldStatus.ready]))
        .group_by(Hold.user_id)
    ).subquery()

    fines_balance_sq = (
        select(Fine.user_id, func.sum(Fine.amount - Fine.amount_paid).label("balance"))
        .where(Fine.status.in_([FineStatus.unpaid, FineStatus.partial]))
        .group_by(Fine.user_id)
    ).subquery()

    # Single query with LEFT JOINs to subqueries
    export_query = (
        query.outerjoin(current_checkouts_sq, User.id == current_checkouts_sq.c.user_id)
        .outerjoin(total_checkouts_sq, User.id == total_checkouts_sq.c.user_id)
        .outerjoin(current_holds_sq, User.id == current_holds_sq.c.user_id)
        .outerjoin(fines_balance_sq, User.id == fines_balance_sq.c.user_id)
        .add_columns(
            func.coalesce(current_checkouts_sq.c.cnt, 0).label("current_checkouts"),
            func.coalesce(total_checkouts_sq.c.cnt, 0).label("total_checkouts"),
            func.coalesce(current_holds_sq.c.cnt, 0).label("current_holds"),
            func.coalesce(fines_balance_sq.c.balance, Decimal("0.00")).label("fines_balance"),
        )
        .order_by(User.last_name, User.first_name)
    )

    result = await db.execute(export_query)
    rows = result.all()

    patron_data = []
    for row in rows:
        patron = row[0]
        patron_data.append(PatronExportData(
            id=patron.id,
            first_name=patron.first_name,
            last_name=patron.last_name,
            email=patron.email,
            library_card=patron.library_card,
            phone=patron.phone,
            address=patron.address,
            is_active=patron.is_active,
            created_at=patron.created_at.isoformat(),
            fines_balance=row.fines_balance,
            current_checkouts=row.current_checkouts,
            current_holds=row.current_holds,
            total_checkouts=row.total_checkouts,
        ))

    # If CSV format requested, return CSV directly
    if format == "csv":
        output = io.StringIO()
        writer = csv.writer(output)

        # Write header
        writer.writerow([
            "ID", "First Name", "Last Name", "Email", "Library Card",
            "Phone", "Address", "Status", "Member Since", "Fines Balance",
            "Current Checkouts", "Current Holds", "Total Checkouts"
        ])

        # Write data rows
        for p in patron_data:
            writer.writerow([
                p.id, p.first_name, p.last_name, p.email, p.library_card or "",
                p.phone or "", p.address or "", "Active" if p.is_active else "Blocked",
                p.created_at, f"${p.fines_balance:.2f}", p.current_checkouts,
                p.current_holds, p.total_checkouts
            ])

        csv_content = output.getvalue()
        return Response(
            content=csv_content,
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=patrons_export.csv"}
        )

    return PatronExportResponse(
        patrons=patron_data,
        total_count=len(patron_data),
        exported_at=datetime.now(timezone.utc).isoformat()
    )


# =============================================================================
# Patron Activity Timeline Endpoint
# =============================================================================


@router.get("/patrons/{patron_id}/activity", response_model=PatronActivityListResponse)
async def get_patron_activity(
    patron_id: int,
    activity_type: Optional[str] = Query(None, description="Filter by activity type"),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get activity timeline for a patron.

    Returns a chronological list of patron activities including:
    - Checkouts and returns
    - Fines created, paid, or waived
    - Holds placed, fulfilled, cancelled, or expired
    - Account blocks and unblocks
    - Profile updates
    """
    patron = await get_or_404(db, User, patron_id, "Patron not found")

    activities: list[PatronActivityResponse] = []

    # -- Checkout activities --
    checkouts_result = await db.execute(
        select(Checkout, CatalogItem)
        .outerjoin(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(Checkout.user_id == patron_id)
        .order_by(Checkout.checked_out_at.desc())
    )
    for checkout, item in checkouts_result.all():
        title = item.title if item else "Unknown Item"
        author = item.author if item else None

        activities.append(PatronActivityResponse(
            id=checkout.id * 10000,
            patron_id=patron_id,
            activity_type="checkout",
            description=f"Checked out: {title}",
            item_id=checkout.item_id,
            item_title=item.title if item else None,
            item_author=author,
            checkout_id=checkout.id,
            created_at=checkout.checked_out_at,
        ))
        if checkout.returned_at:
            activities.append(PatronActivityResponse(
                id=checkout.id * 10000 + 1,
                patron_id=patron_id,
                activity_type="return",
                description=f"Returned: {title}",
                item_id=checkout.item_id,
                item_title=item.title if item else None,
                item_author=author,
                checkout_id=checkout.id,
                created_at=checkout.returned_at,
            ))
        if checkout.renewal_count > 0:
            activities.append(PatronActivityResponse(
                id=checkout.id * 10000 + 2,
                patron_id=patron_id,
                activity_type="renewal",
                description=f"Renewed ({checkout.renewal_count}x): {title}",
                item_id=checkout.item_id,
                item_title=item.title if item else None,
                item_author=author,
                checkout_id=checkout.id,
                created_at=checkout.due_date - timedelta(days=14 * checkout.renewal_count),
            ))

    # -- Hold activities --
    holds_result = await db.execute(
        select(Hold, CatalogItem)
        .outerjoin(CatalogItem, Hold.item_id == CatalogItem.id)
        .where(Hold.user_id == patron_id)
        .order_by(Hold.created_at.desc())
    )
    for hold, item in holds_result.all():
        title = item.title if item else "Unknown Item"
        author = item.author if item else None

        activities.append(PatronActivityResponse(
            id=hold.id * 10000 + 5000,
            patron_id=patron_id,
            activity_type="hold_placed",
            description=f"Placed hold: {title}",
            item_id=hold.item_id,
            item_title=item.title if item else None,
            item_author=author,
            hold_id=hold.id,
            created_at=hold.created_at,
        ))

        _hold_status_map = {
            HoldStatus.fulfilled: ("hold_fulfilled", "Hold fulfilled", hold.notified_at),
            HoldStatus.cancelled: ("hold_cancelled", "Hold cancelled", hold.expires_at),
            HoldStatus.expired: ("hold_expired", "Hold expired", hold.expires_at),
        }
        if hold.status in _hold_status_map:
            act_type, act_desc, fallback_date = _hold_status_map[hold.status]
            activities.append(PatronActivityResponse(
                id=hold.id * 10000 + 5001 + list(_hold_status_map.keys()).index(hold.status),
                patron_id=patron_id,
                activity_type=act_type,
                description=f"{act_desc}: {title}",
                item_id=hold.item_id,
                item_title=item.title if item else None,
                item_author=author,
                hold_id=hold.id,
                created_at=fallback_date or hold.created_at,
            ))

    # -- Fine activities --
    fines_result = await db.execute(
        select(Fine)
        .where(Fine.user_id == patron_id)
        .order_by(Fine.created_at.desc())
    )
    for fine in fines_result.scalars().all():
        activities.append(PatronActivityResponse(
            id=fine.id * 10000 + 8000,
            patron_id=patron_id,
            activity_type="fine_created",
            description=f"Fine assessed: ${fine.amount:.2f} - {fine.description or fine.fine_type}",
            fine_id=fine.id,
            fine_amount=str(fine.amount),
            checkout_id=fine.checkout_id,
            created_at=fine.created_at,
        ))
        if fine.paid_at:
            activities.append(PatronActivityResponse(
                id=fine.id * 10000 + 8001,
                patron_id=patron_id,
                activity_type="fine_paid",
                description=f"Fine paid: ${fine.amount_paid:.2f}",
                fine_id=fine.id,
                fine_amount=str(fine.amount_paid),
                created_at=fine.paid_at,
            ))
        if fine.waived_at:
            activities.append(PatronActivityResponse(
                id=fine.id * 10000 + 8002,
                patron_id=patron_id,
                activity_type="fine_waived",
                description=f"Fine waived: ${fine.amount - fine.amount_paid:.2f}",
                fine_id=fine.id,
                fine_amount=str(fine.amount - fine.amount_paid),
                staff_id=fine.waived_by_id,
                created_at=fine.waived_at,
            ))

    # Account created activity
    activities.append(PatronActivityResponse(
        id=patron_id * 10000 + 9000,
        patron_id=patron_id,
        activity_type="account_created",
        description="Account created",
        created_at=patron.created_at,
    ))

    # Filter by activity type if specified
    if activity_type:
        activities = [a for a in activities if a.activity_type == activity_type]

    # Sort by date descending
    activities.sort(key=lambda x: x.created_at, reverse=True)

    # Pagination
    total = len(activities)
    offset = (page - 1) * per_page
    paginated_activities = activities[offset:offset + per_page]
    has_more = offset + per_page < total

    return PatronActivityListResponse(
        activities=paginated_activities,
        total=total,
        page=page,
        per_page=per_page,
        has_more=has_more,
    )


# =============================================================================
# Patron Photo Endpoints
# =============================================================================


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


# =============================================================================
# Quick Circulation Endpoints
# =============================================================================


@router.post("/patrons/{patron_id}/quick-checkout", response_model=QuickCheckoutResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("60/minute")
async def quick_checkout_for_patron(
    request: Request,
    patron_id: int,
    checkout_data: QuickCheckoutRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Quick checkout an item for a patron by barcode.

    Used from the patron detail view for fast circulation.
    Delegates to the unified circulation service for consistent validation
    (checkout limits, hold handling, role-based loan periods, problem resolution).
    """
    patron = await get_or_404(db, User, patron_id, "Patron not found")

    # Look up item copy by barcode, then fall back to catalog item barcode/ISBN
    normalized = checkout_data.barcode.replace("-", "")
    result = await db.execute(select(ItemCopy).where(
        (ItemCopy.barcode == checkout_data.barcode) | (ItemCopy.barcode == normalized)
    ))
    copy = result.scalar_one_or_none()
    if copy:
        item_result = await db.execute(select(CatalogItem).where(CatalogItem.id == copy.catalog_item_id))
        item = item_result.scalar_one_or_none()
    else:
        # Fall back to catalog item barcode/ISBN
        result = await db.execute(select(CatalogItem).where(
            (CatalogItem.barcode == checkout_data.barcode) | (CatalogItem.barcode == normalized)
        ))
        item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found with that barcode")

    # Delegate to unified circulation service (handles checkout limits, holds,
    # card expiration, fine checks, role-based loan periods, and problem resolution)
    checkout_response, checked_out_item = await checkout_item(
        patron=patron,
        item_id=item.id,
        db=db,
        is_staff_operation=True,
    )

    return QuickCheckoutResponse(
        checkout=checkout_response,
        message=f"Checked out '{checked_out_item.title}' to {patron.first_name} {patron.last_name}",
    )


@router.post("/patrons/{patron_id}/renew-all", response_model=RenewAllResponse)
@limiter.limit("10/minute")
async def renew_all_eligible_for_patron(
    request: Request,
    patron_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Renew all eligible checkouts for a patron.

    Items with holds or at max renewals will be skipped.
    Uses role-based settings for renewal limits and loan periods.
    """
    from ....core.authorization import get_max_renewals
    from ....services.checkout_service import get_user_loan_period
    from ....services.circulation_policy import get_loan_period_days

    patron = await get_or_404(db, User, patron_id, "Patron not found")
    MAX_RENEWALS = await get_max_renewals(patron, db)
    # Default fallback for checkouts missing their catalog item row.
    DEFAULT_RENEWAL_PERIOD_DAYS = await get_user_loan_period(patron, db)

    checkouts_result = await db.execute(
        select(Checkout, CatalogItem)
        .outerjoin(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(
            Checkout.user_id == patron_id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
    )

    renewals: list[CheckoutResponse] = []
    failures: list[dict] = []

    for checkout, item in checkouts_result.all():
        if checkout.renewal_count >= MAX_RENEWALS:
            failures.append({
                "item_id": checkout.item_id,
                "item_title": item.title if item else "Unknown",
                "reason": f"Maximum renewals ({MAX_RENEWALS}) reached",
            })
            continue

        holds_result = await db.execute(
            select(func.count(Hold.id)).where(
                Hold.item_id == checkout.item_id,
                Hold.status.in_([HoldStatus.pending, HoldStatus.ready])
            )
        )
        if (holds_result.scalar() or 0) > 0:
            failures.append({
                "item_id": checkout.item_id,
                "item_title": item.title if item else "Unknown",
                "reason": "Item has pending holds",
            })
            continue

        from ....services import operations_audit_service as ops_audit
        from app.core.datetime_utils import utc_now

        old_due_date = checkout.due_date
        renewal_period = (
            await get_loan_period_days(patron, item, db)
            if item is not None
            else DEFAULT_RENEWAL_PERIOD_DAYS
        )
        checkout.due_date = utc_now() + timedelta(days=renewal_period)
        checkout.renewal_count += 1
        checkout.status = CheckoutStatus.active

        # Audit: record the renewal
        await ops_audit.log_checkout_renewed(
            db, patron=patron, checkout=checkout,
            previous_due_date=old_due_date, new_due_date=checkout.due_date,
        )

        renewals.append(CheckoutResponse(
            id=checkout.id,
            user_id=checkout.user_id,
            item_id=checkout.item_id,
            status=checkout.status,
            checked_out_at=checkout.checked_out_at,
            due_date=checkout.due_date,
            returned_at=checkout.returned_at,
            renewal_count=checkout.renewal_count,
            item_title=item.title if item else None,
            item_author=item.author if item else None,
        ))

    # Try to commit all renewals at once. If a unique constraint fails
    # (item already checked out to another patron), retry individually
    # so we can report which items failed and why.
    try:
        await db.commit()
    except Exception as e:
        await db.rollback()
        error_msg = str(e).lower()

        # Check if this is the "item already checked out" constraint violation
        if "ix_active_item_checkout" in error_msg or "duplicate key" in error_msg:
            # Retry each renewal individually to find the ones that fail
            successful_renewals = []
            for renewal in renewals:
                try:
                    # Fetch the checkout again
                    result = await db.execute(
                        select(Checkout).where(Checkout.id == renewal.id)
                    )
                    checkout = result.scalar_one()
                    checkout.due_date = renewal.due_date
                    checkout.renewal_count = renewal.renewal_count
                    checkout.status = CheckoutStatus.active
                    await db.commit()
                    successful_renewals.append(renewal)
                except Exception:
                    await db.rollback()
                    # This item is likely already checked out to another patron
                    failures.append({
                        "item_id": renewal.item_id,
                        "item_title": renewal.item_title or "Unknown",
                        "reason": "Item is currently checked out to another patron",
                    })
            renewals = successful_renewals
        else:
            # Some other database error - re-raise it
            raise

    return RenewAllResponse(
        renewed_count=len(renewals),
        failed_count=len(failures),
        renewals=renewals,
        failures=failures,
        message=f"Renewed {len(renewals)} items, {len(failures)} failed",
    )


@router.post("/patrons/{patron_id}/return-all", response_model=ReturnAllResponse)
@limiter.limit("10/minute")
async def return_all_for_patron(
    request: Request,
    patron_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Return all checked out items for a patron.

    Useful for bulk returns when patron is closing account or returning everything.
    Delegates each return to checkout_service.return_checkout() for consistent
    fine creation, hold promotion, audit logging, and suspension checks.
    """
    from ....services.checkout_service import return_checkout, send_pending_hold_notification
    from ....services.suspension_service import check_and_lift_on_return
    from ....core.cache import invalidate_catalog_cache
    from ..lifecycle import create_lifecycle_event

    patron = await get_or_404(db, User, patron_id, "Patron not found")

    checkouts_result = await db.execute(
        select(Checkout, CatalogItem)
        .outerjoin(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(
            Checkout.user_id == patron_id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
    )

    returns: list[CheckoutResponse] = []
    pending_notifications = []

    for checkout, item in checkouts_result.all():
        # Delegate to service layer: handles fines, hold promotion, audit log
        ret_result = await return_checkout(checkout, db, patron, create_lifecycle_event)

        if ret_result.pending_notification:
            pending_notifications.append(ret_result.pending_notification)

        display_item = ret_result.item or item
        returns.append(CheckoutResponse(
            id=checkout.id,
            user_id=checkout.user_id,
            item_id=checkout.item_id,
            status=checkout.status,
            checked_out_at=checkout.checked_out_at,
            due_date=checkout.due_date,
            returned_at=checkout.returned_at,
            renewal_count=checkout.renewal_count,
            item_title=display_item.title if display_item else None,
            item_author=display_item.author if display_item else None,
        ))

    # Check if returning items should lift a suspension
    await check_and_lift_on_return(patron_id, db)

    await db.commit()

    # Send hold-ready notifications AFTER commit
    for notification in pending_notifications:
        await send_pending_hold_notification(notification)

    await invalidate_catalog_cache()

    return ReturnAllResponse(
        returned_count=len(returns),
        returns=returns,
        message=f"Returned {len(returns)} items for {patron.first_name} {patron.last_name}",
    )


@router.post("/patrons/{patron_id}/place-hold", response_model=PlaceHoldForPatronResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("30/minute")
async def place_hold_for_patron(
    request: Request,
    patron_id: int,
    hold_data: PlaceHoldForPatronRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Place a hold on an item for a patron.

    Used from the patron detail view for staff-assisted hold placement.
    """
    patron = await get_or_404(db, User, patron_id, "Patron not found")
    if not patron.is_active:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Patron account is blocked")

    item = await get_or_404(db, CatalogItem, hold_data.item_id, "Item not found")

    existing_hold = await db.execute(
        select(Hold).where(
            Hold.user_id == patron_id,
            Hold.item_id == hold_data.item_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready])
        )
    )
    if existing_hold.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Patron already has a hold on this item")

    position_result = await db.execute(
        select(func.count(Hold.id)).where(
            Hold.item_id == hold_data.item_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready])
        )
    )
    position = (position_result.scalar() or 0) + 1

    pickup_location_id = patron.home_branch_id
    if pickup_location_id is not None:
        branch = await db.scalar(
            select(Branch.id).where(Branch.id == pickup_location_id)
        )
        if branch is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid pickup_location_id: {pickup_location_id}",
            )

    hold = Hold(
        user_id=patron_id,
        item_id=hold_data.item_id,
        pickup_location_id=pickup_location_id,
        status=HoldStatus.pending,
        position=position,
    )
    db.add(hold)
    await db.commit()
    await db.refresh(hold)

    return PlaceHoldForPatronResponse(
        hold=HoldResponse(
            id=hold.id,
            user_id=hold.user_id,
            item_id=hold.item_id,
            status=hold.status,
            position=hold.position,
            pickup_location_id=hold.pickup_location_id,
            created_at=hold.created_at,
            notified_at=hold.notified_at,
            expires_at=hold.expires_at,
            item_title=item.title,
            item_author=item.author,
        ),
        message=f"Hold placed for '{item.title}' - Position {position} in queue",
    )



# =============================================================================
# Patron Checkouts & Holds Endpoints
# =============================================================================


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

# =============================================================================
# Family / Linked Accounts Endpoints
# =============================================================================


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


@router.post("/checkin-barcode")
@limiter.limit("60/minute")
async def staff_checkin_by_barcode(
    request: Request,
    barcode: str = Query(..., description="Item barcode to check in"),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Check in an item by scanning its barcode."""
    from ....services.unified_circulation_service import checkin_by_barcode
    
    try:
        checkout_response, item = await checkin_by_barcode(barcode=barcode, db=db)
        await db.commit()
        return {"message": f"Checked in {item.title}", "checkout": checkout_response}
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/checkin-condition-report")
@limiter.limit("30/minute")
async def staff_checkin_condition_report(
    request: Request,
    checkout_id: int = Query(..., description="Checkout ID from the checkin"),
    condition_type: str = Query(..., description="One of: damaged, lost_by_patron, claims_returned, returned_damaged"),
    notes: str = Query("", description="Staff notes about the condition"),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Report a condition issue for an item that was just checked in.

    Called after staff checkin when the returned item has damage,
    was previously reported lost by the patron, or is a claims-returned situation.
    """
    valid_types = {"damaged", "lost_by_patron", "claims_returned", "returned_damaged"}
    if condition_type not in valid_types:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid condition_type. Must be one of: {sorted(valid_types)}",
        )

    result = await db.execute(
        select(Checkout).where(Checkout.id == checkout_id)
    )
    checkout = result.scalar_one_or_none()
    if not checkout:
        raise HTTPException(status_code=404, detail="Checkout not found")

    if condition_type == "claims_returned":
        from ....services.claims_returned_service import ClaimsReturnedService
        service = ClaimsReturnedService(db)
        claim_result = await service.file_claim(
            checkout_id=checkout_id,
            patron_statement=notes or "Reported at checkin",
            filed_by=staff_user,
            send_notification=False,
        )
        if not claim_result.success:
            raise HTTPException(status_code=400, detail=claim_result.message)
        await db.commit()
        return {"success": True, "message": "Claims returned dispute filed", "condition_type": condition_type}

    if condition_type in ("damaged", "returned_damaged"):
        item_copy_id = checkout.item_copy_id
        if not item_copy_id:
            copy_result = await db.execute(
                select(ItemCopy).where(ItemCopy.catalog_item_id == checkout.item_id).limit(1)
            )
            copy = copy_result.scalar_one_or_none()
            if copy:
                item_copy_id = copy.id
        if not item_copy_id:
            raise HTTPException(status_code=400, detail="No item copy found for this checkout")

        from ....services.damaged_item_workflow_service import DamagedItemWorkflowService
        from ....models.lost_damaged import DamageSeverity
        from ....models.inventory import DamageType
        service = DamagedItemWorkflowService(db)
        damage_result = await service.report_damage(
            item_copy_id=item_copy_id,
            damage_types=[DamageType.other],
            damage_description=notes or "Damage noted at checkin",
            severity=DamageSeverity.moderate,
            reported_by=staff_user,
            checkout_id=checkout_id,
            patron_id=checkout.user_id,
            is_patron_responsible=True,
            send_notification=False,
        )
        if not damage_result.success:
            raise HTTPException(status_code=400, detail=damage_result.message)
        await db.commit()
        return {"success": True, "message": "Damage report filed", "condition_type": condition_type}

    if condition_type == "lost_by_patron":
        from ....services.lost_item_workflow_service import LostItemWorkflowService
        from ....models.lost_damaged import LostItemType
        service = LostItemWorkflowService(db)
        lost_result = await service.mark_item_lost(
            checkout_id=checkout_id,
            lost_type=LostItemType.lost_by_patron,
            reported_by=staff_user,
            report_notes=notes or "Reported at checkin",
            send_notification=False,
            commit=False,
        )
        if not lost_result.success:
            raise HTTPException(status_code=400, detail=lost_result.message)
        await db.commit()
        return {"success": True, "message": "Lost item report filed", "condition_type": condition_type}


# =============================================================================
# Print Queue Endpoints
# =============================================================================
# Backs librarian-agent print_only / email_or_print delivery modes. Messages
# written with channel=PRINT land here in status=QUEUED; staff fetch the
# queue, run print, then POST mark-printed to flip status to PRINTED.

from pydantic import BaseModel as _BaseModel


class PrintQueueMessage(_BaseModel):
    """A patron message awaiting print delivery."""
    id: int
    patron_id: int
    patron_name: str
    patron_card: Optional[str] = None
    patron_address_line1: Optional[str] = None
    patron_address_line2: Optional[str] = None
    patron_city: Optional[str] = None
    patron_state: Optional[str] = None
    patron_zip_code: Optional[str] = None
    message_type: str
    subject: str
    body: str
    sent_at: datetime
    status: str


class PrintQueueResponse(_BaseModel):
    """Paginated print-queue view."""
    items: list[PrintQueueMessage]
    total: int


@router.get("/messages/print-queue", response_model=PrintQueueResponse)
async def list_print_queue(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Patron messages queued for print delivery (channel=print, status=queued)."""
    count_q = await db.execute(
        select(func.count(PatronMessage.id)).where(
            PatronMessage.channel == MessageChannel.PRINT,
            PatronMessage.status == MessageStatus.QUEUED,
        )
    )
    total = count_q.scalar() or 0

    rows_q = await db.execute(
        select(PatronMessage, User)
        .join(User, User.id == PatronMessage.patron_id)
        .where(
            PatronMessage.channel == MessageChannel.PRINT,
            PatronMessage.status == MessageStatus.QUEUED,
        )
        .order_by(PatronMessage.sent_at.asc())
        .limit(limit)
        .offset(offset)
    )

    items = [
        PrintQueueMessage(
            id=msg.id,
            patron_id=patron.id,
            patron_name=f"{patron.first_name} {patron.last_name}".strip(),
            patron_card=patron.library_card,
            patron_address_line1=patron.address_line1,
            patron_address_line2=patron.address_line2,
            patron_city=patron.city,
            patron_state=patron.state,
            patron_zip_code=patron.zip_code,
            message_type=str(msg.message_type),
            subject=msg.subject,
            body=msg.body,
            sent_at=msg.sent_at,
            status=str(msg.status),
        )
        for msg, patron in rows_q.all()
    ]
    return PrintQueueResponse(items=items, total=total)


@router.post("/messages/{message_id}/mark-printed")
async def mark_message_printed(
    message_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Mark a queued print message as printed. No-op if already printed."""
    msg = await get_or_404(db, PatronMessage, message_id, "Message not found")

    if msg.channel != MessageChannel.PRINT:
        raise HTTPException(
            status_code=400,
            detail=f"Message {message_id} is not on the print channel "
                   f"(channel={msg.channel.value})",
        )

    if msg.status == MessageStatus.PRINTED:
        return {"id": msg.id, "status": msg.status.value, "already_printed": True}

    if msg.status != MessageStatus.QUEUED:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot mark printed from status={msg.status.value}; "
                   f"must be queued",
        )

    msg.status = MessageStatus.PRINTED
    await db.flush()
    return {"id": msg.id, "status": msg.status.value, "already_printed": False}


# =============================================================================
# Active Holds Endpoints
# =============================================================================
# Backs librarian-agent outreach templates that want {{ hold_title }} — i.e.
# "your hold for <Title> is ready" notifications. Reads from the
# patron_active_holds view (status IN pending, ready) so we don't pay the
# N+1 cost of patron -> holds -> catalog_items at render time.


class PatronActiveHold(_BaseModel):
    """A single active hold for a patron, flattened with bib title/author."""
    hold_id: int
    hold_status: str
    queue_position: Optional[int] = None
    hold_created_at: datetime
    hold_notified_at: Optional[datetime] = None
    hold_expires_at: Optional[datetime] = None
    pickup_location_id: Optional[int] = None
    pickup_branch_name: Optional[str] = None
    catalog_item_id: int
    hold_title: str
    hold_author: Optional[str] = None
    hold_item_type: Optional[str] = None
    hold_cover_url: Optional[str] = None


class PatronActiveHoldsResponse(_BaseModel):
    """Active holds for a single patron."""
    patron_id: int
    holds: list[PatronActiveHold]


@router.get(
    "/patrons/{patron_id}/active-holds",
    response_model=PatronActiveHoldsResponse,
)
async def list_patron_active_holds(
    patron_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Active holds (pending or ready) for one patron, flattened with bib title."""
    from sqlalchemy import text

    rows = (await db.execute(
        text(
            "SELECT hold_id, hold_status, queue_position, hold_created_at, "
            "       hold_notified_at, hold_expires_at, pickup_location_id, "
            "       pickup_branch_name, catalog_item_id, hold_title, "
            "       hold_author, hold_item_type, hold_cover_url "
            "FROM patron_active_holds "
            "WHERE user_id = :uid "
            "ORDER BY hold_created_at ASC"
        ),
        {"uid": patron_id},
    )).mappings().all()

    holds = [
        PatronActiveHold(
            hold_id=row["hold_id"],
            hold_status=str(row["hold_status"]),
            queue_position=row["queue_position"],
            hold_created_at=row["hold_created_at"],
            hold_notified_at=row["hold_notified_at"],
            hold_expires_at=row["hold_expires_at"],
            pickup_location_id=row["pickup_location_id"],
            pickup_branch_name=row["pickup_branch_name"],
            catalog_item_id=row["catalog_item_id"],
            hold_title=row["hold_title"],
            hold_author=row["hold_author"],
            hold_item_type=row["hold_item_type"],
            hold_cover_url=row["hold_cover_url"],
        )
        for row in rows
    ]
    return PatronActiveHoldsResponse(patron_id=patron_id, holds=holds)


# ---------------------------------------------------------------------------
# Teacher card management
# ---------------------------------------------------------------------------


class TeacherCardUpdate(BaseModel):
    """Body for PATCH /staff/patrons/{patron_id}/teacher-card.

    school_id == null revokes the teacher card and restores role=PATRON.
    school_id == int grants the teacher card and links the user to that school.
    """
    school_id: int | None = None


@router.patch("/patrons/{patron_id}/teacher-card", response_model=UserResponse)
@limiter.limit("20/minute")
async def update_teacher_card(
    request: Request,
    patron_id: int,
    body: TeacherCardUpdate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Grant or revoke a patron's teacher card.

    - Setting ``school_id`` to a valid OutreachPartner id promotes the user
      to ``UserRole.TEACHER`` and links them to that school.
    - Setting ``school_id`` to ``None`` revokes: role becomes ``PATRON`` and
      the school link is cleared.

    Audited via AuditAction.CHANGE_ROLE. Returns the updated user shape used
    by the staff patron UI.
    """
    patron = await get_or_404(db, User, patron_id, "Patron not found")

    previous_role = patron.role
    previous_school_id = patron.school_id

    if body.school_id is not None:
        # Validate that the referenced school exists.
        school = await db.get(OutreachPartner, body.school_id)
        if school is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="School (outreach partner) not found",
            )
        patron.role = UserRole.TEACHER
        patron.school_id = body.school_id
        action_detail = "grant"
    else:
        patron.role = UserRole.PATRON
        patron.school_id = None
        action_detail = "revoke"

    db.add(
        AuditLog(
            admin_id=staff_user.id,
            target_user_id=patron.id,
            action=AuditAction.CHANGE_ROLE,
            details={
                "feature": "teacher_card",
                "action": action_detail,
                "previous_role": str(previous_role),
                "new_role": str(patron.role),
                "previous_school_id": previous_school_id,
                "new_school_id": patron.school_id,
            },
        )
    )

    await db.commit()
    await db.refresh(patron)
    return patron

