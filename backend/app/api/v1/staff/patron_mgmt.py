"""Patron management: list, detail, update, block, status."""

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


@router.put("/patrons/{patron_id}", response_model=UserResponse)
@limiter.limit("30/minute")
async def update_patron(
    request: Request,
    patron_id: int,
    patron_update: UserUpdate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Update patron information."""
    patron = await get_or_404(db, User, patron_id, "Patron not found")

    update_data = patron_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(patron, field, value)

    await db.commit()
    await db.refresh(patron)
    return patron


@router.get("/patrons/{patron_id}/block", response_model=UserResponse)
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


@router.get("/patrons/{patron_id}/status", response_model=UserResponse)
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


