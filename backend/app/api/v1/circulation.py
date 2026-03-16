import logging
from datetime import datetime, timedelta, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, func, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from app.core.datetime_utils import utc_now

logger = logging.getLogger(__name__)

from ...core.pagination_config import PaginationDefaults
from ...core.pagination import PaginationParams, calculate_total_pages
from ...schemas.common import PaginatedResponse, PaginationInfo
from ...core.service_error_handler import handle_service_errors
from ...core.authorization import check_fine_block, get_user_role_settings
from ...core.cache import invalidate_catalog_cache
from ...core.database import get_db
from ...core.exceptions import InternalServerError
from ...core.error_codes import ErrorCode
from ...core.shortcuts import get_or_404
from ...core.error_responses import server_error
from ...models.catalog import CatalogItem, ItemStatus
from ...models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ...models.fine import Fine, FineStatus, FineType
from ...models.multi_branch import Branch
from ...models.user import User, UserRole
from ...schemas.circulation import (
    CheckoutCreate,
    CheckoutResponse,
    ExpiringHoldItem,
    ExpiringHoldsResponse,
    HoldCancel,
    HoldCreate,
    HoldResponse,
    HoldAgingBracket,
    HoldAgingReport,
    HoldShelfCapacityAlert,
    HoldShelfSlipData,
    LocationGroup,
    NoShowRecord,
    OnWayCancelResponse,
    PatronOnWayRequest,
    PatronOnWayResponse,
    PatronOnWayStatusItem,
    PatronOnWayStatusResponse,
    PullListItem,
    PullListResponse,
    ProblemResolutionRequest,
    ProblemResolutionResponse,
    QrPickupRequest,
    QrPickupResponse,
    ReQueueResult,
    ShelfSlotAssignment,
)
from ...schemas.common import JobResponse
from ...schemas.fine import FineResponse, FineSummary
from ...services.checkout_service import (
    create_checkout,
    return_checkout,
    renew_checkout,
    check_checkout_limit,
    get_user_loan_period,
)
from ...services.hold_service import (
    check_and_expire_hold,
    process_expired_holds,
    get_next_hold_position,
    promote_next_hold,
)
from ...services.collection_alert_service import (
    check_high_demand_hold_alert,
    check_long_hold_queue_alert,
)
from ...services.hold_jobs import _send_hold_ready_notification
from ...services.smart_hold_shelf_service import (
    assign_shelf_slot,
    auto_assign_slot_and_qr,
    ensure_qr_code,
    generate_hold_shelf_slip_data,
    get_expiring_holds_sorted,
    get_patron_no_show_stats,
    get_shelf_capacity_with_expiring,
    mark_patron_on_way,
    record_no_show,
    requeue_hold_after_no_show,
    validate_qr_pickup,
)
from ...services.fine_service import (
    check_and_create_overdue_fine,
    get_user_fines_summary,
)
from .auth import get_current_user
from .dependencies import require_staff
from .lifecycle import create_lifecycle_event


def require_admin_for_jobs(current_user: User = Depends(get_current_user)) -> User:
    """Dependency that requires admin role for background job endpoints."""
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(
            status_code=403,
            detail="Admin role required for background job endpoints",
        )
    return current_user

router = APIRouter(prefix="/circulation", tags=["circulation"])

# Re-export utility functions from services for backward compatibility
HOLD_EXPIRY_DAYS = 7


async def get_user_hold_expiry(user, db):
    """Get hold expiry in days for a user based on their role."""
    settings = await get_user_role_settings(user, db)
    return settings.hold_duration_days if settings else HOLD_EXPIRY_DAYS


async def check_hold_limit(user, db):
    """Raise exception if user has reached hold limit.

    Uses SELECT FOR UPDATE on user's active holds to prevent TOCTOU race
    where concurrent hold placements could exceed the limit.
    """
    settings = await get_user_role_settings(user, db)
    max_holds = settings.max_holds if settings else 5

    # Lock the user's active holds to prevent race condition
    result = await db.execute(
        select(Hold.id)
        .where(
            Hold.user_id == user.id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
        .with_for_update()
    )
    holds = result.scalars().all()
    current_count = len(holds)

    if current_count >= max_holds:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"You have {current_count} items on hold, which is your maximum of {max_holds}. To place a new hold, cancel at least 1 existing hold first. Go to My Account > Holds to manage your holds.",
        )


async def validate_pickup_location(db: AsyncSession, pickup_location_id: int | None) -> None:
    """Ensure pickup location points at a valid branch when provided."""
    if pickup_location_id is None:
        return

    branch_result = await db.execute(
        select(Branch.id).where(Branch.id == pickup_location_id)
    )
    if branch_result.scalar_one_or_none() is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid pickup_location_id: {pickup_location_id}",
        )


@router.post("/holds/process-expired", response_model=JobResponse, status_code=status.HTTP_200_OK)
async def process_expired_holds_endpoint(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Process all expired holds - staff/admin only.

    This endpoint transitions expired holds to 'expired' status and
    advances the hold queue for each affected item.
    """
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN", "DIRECTOR"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    expired_count = await process_expired_holds(db)
    await db.commit()

    # Invalidate catalog cache since item statuses may have changed
    if expired_count > 0:
        await invalidate_catalog_cache()

    return JobResponse(
        status="completed",
        message=f"Processed {expired_count} expired hold(s)",
        result={"expired_count": expired_count},
    )


@router.post("/checkout", response_model=CheckoutResponse, status_code=status.HTTP_201_CREATED)
async def checkout_item(
    checkout_in: CheckoutCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Checkout an item from the library."""
    # Check fine balance
    can_proceed, balance = await check_fine_block(current_user, db)
    if not can_proceed:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Outstanding fines (${balance:.2f}) exceed limit. Please pay fines before checking out.",
        )

    # Delegate to service layer
    checkout = await create_checkout(current_user, checkout_in.item_id, db)

    # Get item for response
    result = await db.execute(select(CatalogItem).where(CatalogItem.id == checkout.item_id))
    item = result.scalar_one_or_none()

    await db.commit()
    await db.refresh(checkout)

    # Invalidate catalog cache since item status changed
    await invalidate_catalog_cache()

    return CheckoutResponse(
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
    )


@router.post("/checkin", response_model=CheckoutResponse)
async def checkin_item(
    checkout_id: int = Query(..., description="ID of the checkout to return"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Return a checked out item using checkout ID.

    This is an alternative endpoint to POST /return/{checkout_id} for checkins.
    """
    # Use FOR UPDATE to lock checkout
    result = await db.execute(
        select(Checkout)
        .where(Checkout.id == checkout_id, Checkout.user_id == current_user.id)
        .with_for_update()
    )
    checkout = result.scalar_one_or_none()

    if not checkout:
        raise HTTPException(status_code=404, detail="Checkout not found")

    if checkout.status not in [CheckoutStatus.active, CheckoutStatus.overdue]:
        raise HTTPException(status_code=400, detail="This checkout is not active")

    # Delegate to service layer
    item = await return_checkout(checkout, db, current_user, create_lifecycle_event)

    await db.commit()
    await db.refresh(checkout)

    # Invalidate catalog cache
    await invalidate_catalog_cache()

    return CheckoutResponse(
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
    )


@router.get("/return/{checkout_id}", response_model=CheckoutResponse)
@router.post("/return/{checkout_id}", response_model=CheckoutResponse)
async def return_item(
    checkout_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Return a checked out item."""
    # Use FOR UPDATE to lock checkout
    result = await db.execute(
        select(Checkout)
        .where(Checkout.id == checkout_id, Checkout.user_id == current_user.id)
        .with_for_update()
    )
    checkout = result.scalar_one_or_none()

    if not checkout:
        raise HTTPException(status_code=404, detail="Checkout not found")

    if checkout.status not in [CheckoutStatus.active, CheckoutStatus.overdue]:
        raise HTTPException(status_code=400, detail="This checkout is not active")

    # Delegate to service layer
    item = await return_checkout(checkout, db, current_user, create_lifecycle_event)

    await db.commit()
    await db.refresh(checkout)

    # Invalidate catalog cache since item status changed
    await invalidate_catalog_cache()

    return CheckoutResponse(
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
    )


@router.get("/checkouts/active", response_model=PaginatedResponse[CheckoutResponse])
@handle_service_errors("Failed to retrieve active checkouts")
async def get_active_checkouts(
    pagination: PaginationParams = Depends(),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get current user's active checkouts with pagination.

    This endpoint returns only active and overdue items.
    """
    base_filters = [
        Checkout.user_id == current_user.id,
        Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
    ]

    # Count query
    count_result = await db.execute(
        select(func.count(Checkout.id)).where(*base_filters)
    )
    total = count_result.scalar() or 0

    # Data query
    result = await db.execute(
        select(Checkout, CatalogItem)
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(*base_filters)
        .order_by(Checkout.due_date)
        .offset(pagination.offset)
        .limit(pagination.limit)
    )
    rows = result.all()

    for checkout, _ in rows:
        await check_and_create_overdue_fine(checkout, db)

    await db.commit()

    items = [
        CheckoutResponse(
            id=checkout.id,
            user_id=checkout.user_id,
            item_id=checkout.item_id,
            status=checkout.status,
            checked_out_at=checkout.checked_out_at,
            due_date=checkout.due_date,
            returned_at=checkout.returned_at,
            renewal_count=checkout.renewal_count,
            item_title=item.title,
            item_author=item.author,
        )
        for checkout, item in rows
    ]

    total_pages = calculate_total_pages(total, pagination.page_size)
    return PaginatedResponse(
        data=items,
        pagination=PaginationInfo(
            page=pagination.page,
            per_page=pagination.page_size,
            total=total,
            total_pages=total_pages,
            has_next=pagination.page < total_pages,
            has_previous=pagination.page > 1,
        ),
    )


@router.get("/checkouts", response_model=PaginatedResponse[CheckoutResponse])
@handle_service_errors("Failed to retrieve checkouts")
async def get_user_checkouts(
    pagination: PaginationParams = Depends(),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get current user's active checkouts with pagination."""
    base_filters = [
        Checkout.user_id == current_user.id,
        Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
    ]

    # Count query
    count_result = await db.execute(
        select(func.count(Checkout.id)).where(*base_filters)
    )
    total = count_result.scalar() or 0

    # Data query
    result = await db.execute(
        select(Checkout, CatalogItem)
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(*base_filters)
        .order_by(Checkout.due_date)
        .offset(pagination.offset)
        .limit(pagination.limit)
    )
    rows = result.all()

    for checkout, _ in rows:
        await check_and_create_overdue_fine(checkout, db)

    await db.commit()

    items = [
        CheckoutResponse(
            id=checkout.id,
            user_id=checkout.user_id,
            item_id=checkout.item_id,
            status=checkout.status,
            checked_out_at=checkout.checked_out_at,
            due_date=checkout.due_date,
            returned_at=checkout.returned_at,
            renewal_count=checkout.renewal_count,
            item_title=item.title,
            item_author=item.author,
        )
        for checkout, item in rows
    ]

    total_pages = calculate_total_pages(total, pagination.page_size)
    return PaginatedResponse(
        data=items,
        pagination=PaginationInfo(
            page=pagination.page,
            per_page=pagination.page_size,
            total=total,
            total_pages=total_pages,
            has_next=pagination.page < total_pages,
            has_previous=pagination.page > 1,
        ),
    )


@router.get("/history", response_model=PaginatedResponse[CheckoutResponse])
async def get_checkout_history(
    pagination: PaginationParams = Depends(),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get current user's checkout history (all past checkouts). Returns empty result if user has disabled history tracking."""
    # If user has disabled history tracking, return empty paginated response
    if not current_user.track_reading_history:
        return PaginatedResponse(
            data=[],
            pagination=PaginationInfo(
                page=pagination.page,
                per_page=pagination.page_size,
                total=0,
                total_pages=0,
                has_next=False,
                has_previous=False,
            ),
        )

    # Count query
    count_result = await db.execute(
        select(func.count(Checkout.id)).where(Checkout.user_id == current_user.id)
    )
    total = count_result.scalar() or 0

    # Data query
    result = await db.execute(
        select(Checkout, CatalogItem)
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(Checkout.user_id == current_user.id)
        .order_by(Checkout.checked_out_at.desc())
        .offset(pagination.offset)
        .limit(pagination.limit)
    )
    rows = result.all()

    items = [
        CheckoutResponse(
            id=checkout.id,
            user_id=checkout.user_id,
            item_id=checkout.item_id,
            status=checkout.status,
            checked_out_at=checkout.checked_out_at,
            due_date=checkout.due_date,
            returned_at=checkout.returned_at,
            renewal_count=checkout.renewal_count,
            item_title=item.title,
            item_author=item.author,
        )
        for checkout, item in rows
    ]

    total_pages = calculate_total_pages(total, pagination.page_size)
    return PaginatedResponse(
        data=items,
        pagination=PaginationInfo(
            page=pagination.page,
            per_page=pagination.page_size,
            total=total,
            total_pages=total_pages,
            has_next=pagination.page < total_pages,
            has_previous=pagination.page > 1,
        ),
    )


@router.get("/fines", response_model=PaginatedResponse[FineResponse])
@handle_service_errors("Failed to retrieve fines")
async def get_user_fines(
    include_paid: bool = True,
    pagination: PaginationParams = Depends(),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get current user's fines (unpaid and optionally paid) with pagination."""
    # First check active checkouts for overdue fines
    active_checkouts = await db.execute(
        select(Checkout).where(
            Checkout.user_id == current_user.id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
    )
    for checkout in active_checkouts.scalars().all():
        await check_and_create_overdue_fine(checkout, db)

    await db.commit()

    # Build count query
    count_query = select(func.count(Fine.id)).where(Fine.user_id == current_user.id)
    if not include_paid:
        count_query = count_query.where(Fine.status == FineStatus.unpaid)

    count_result = await db.execute(count_query)
    total = count_result.scalar() or 0

    # Build data query
    query = (
        select(Fine, Checkout, CatalogItem)
        .outerjoin(Checkout, Fine.checkout_id == Checkout.id)
        .outerjoin(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(Fine.user_id == current_user.id)
    )

    if not include_paid:
        query = query.where(Fine.status == FineStatus.unpaid)

    query = query.order_by(Fine.created_at.desc()).offset(pagination.offset).limit(pagination.limit)

    result = await db.execute(query)
    rows = result.all()

    items = [
        FineResponse(
            id=fine.id,
            user_id=fine.user_id,
            checkout_id=fine.checkout_id,
            fine_type=fine.fine_type,
            status=fine.status,
            amount=fine.amount,
            amount_paid=fine.amount_paid,
            description=fine.description,
            notes=fine.notes,
            created_at=fine.created_at,
            updated_at=fine.updated_at,
            paid_at=fine.paid_at,
            waived_at=fine.waived_at,
            waived_by_id=fine.waived_by_id,
            balance=fine.balance,
            item_title=item.title if item else None,
            item_author=item.author if item else None,
        )
        for fine, checkout, item in rows
    ]

    total_pages = calculate_total_pages(total, pagination.page_size)
    return PaginatedResponse(
        data=items,
        pagination=PaginationInfo(
            page=pagination.page,
            per_page=pagination.page_size,
            total=total,
            total_pages=total_pages,
            has_next=pagination.page < total_pages,
            has_previous=pagination.page > 1,
        ),
    )


@router.get("/fines/summary", response_model=FineSummary)
async def get_fines_summary(
    current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    """Get summary of user's fines."""
    # Delegate to service layer
    summary_data = await get_user_fines_summary(current_user.id, db)

    return FineSummary(
        total_outstanding=summary_data["total_outstanding"],
        total_paid=summary_data["total_paid"],
        outstanding_count=summary_data["outstanding_count"],
        paid_count=summary_data["paid_count"],
    )


@router.get("/holds/active", response_model=PaginatedResponse[HoldResponse])
async def get_active_holds(
    pagination: PaginationParams = Depends(),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get current user's active holds with pagination.

    Returns only pending and ready holds (actively waiting or ready for pickup).
    """
    base_filters = [
        Hold.user_id == current_user.id,
        Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
    ]

    result = await db.execute(
        select(Hold, CatalogItem)
        .join(CatalogItem, Hold.item_id == CatalogItem.id)
        .where(*base_filters)
        .order_by(Hold.created_at)
        .offset(pagination.offset)
        .limit(pagination.limit)
    )
    rows = result.all()

    # Check for and process any expired holds inline
    modified = False
    for hold, item in rows:
        if await check_and_expire_hold(hold, db):
            modified = True

    if modified:
        await db.commit()
        # Re-fetch after processing expired holds
        result = await db.execute(
            select(Hold, CatalogItem)
            .join(CatalogItem, Hold.item_id == CatalogItem.id)
            .where(*base_filters)
            .order_by(Hold.created_at)
            .offset(pagination.offset)
            .limit(pagination.limit)
        )
        rows = result.all()

    # Count query (after expiration processing for accurate count)
    count_result = await db.execute(
        select(func.count(Hold.id)).where(*base_filters)
    )
    total = count_result.scalar() or 0

    items = [
        HoldResponse(
            id=hold.id,
            user_id=hold.user_id,
            item_id=hold.item_id,
            status=hold.status,
            position=hold.position,
            created_at=hold.created_at,
            notified_at=hold.notified_at,
            expires_at=hold.expires_at,
            item_title=item.title,
            item_author=item.author,
        )
        for hold, item in rows
    ]

    total_pages = calculate_total_pages(total, pagination.page_size)
    return PaginatedResponse(
        data=items,
        pagination=PaginationInfo(
            page=pagination.page,
            per_page=pagination.page_size,
            total=total,
            total_pages=total_pages,
            has_next=pagination.page < total_pages,
            has_previous=pagination.page > 1,
        ),
    )


@router.post("/holds", response_model=HoldResponse, status_code=status.HTTP_201_CREATED)
async def place_hold(
    hold_in: HoldCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Place a hold on an item."""
    # Check user hold limit based on role settings
    await check_hold_limit(current_user, db)

    # Check fine balance
    can_proceed, balance = await check_fine_block(current_user, db)
    if not can_proceed:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Outstanding fines (${balance:.2f}) exceed limit. Please pay fines before placing holds.",
        )

    # Lock the item row to prevent race conditions on hold position
    result = await db.execute(
        select(CatalogItem)
        .where(CatalogItem.id == hold_in.item_id)
        .with_for_update()
    )
    item = result.scalar_one_or_none()

    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")

    # Process any expired holds on this item first
    await process_expired_holds(db, item_id=item.id)

    existing = await db.execute(
        select(Hold).where(
            Hold.user_id == current_user.id,
            Hold.item_id == hold_in.item_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="You already have a hold on this item"
        )

    checkout_existing = await db.execute(
        select(Checkout).where(
            Checkout.user_id == current_user.id,
            Checkout.item_id == hold_in.item_id,
            Checkout.status == CheckoutStatus.active,
        )
    )
    if checkout_existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="You already have this item checked out"
        )

    # Lock all existing holds for this item to prevent race condition on position assignment
    # We must lock the actual rows, not just query an aggregate (which doesn't lock rows)
    existing_holds_result = await db.execute(
        select(Hold)
        .where(
            Hold.item_id == hold_in.item_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
        .with_for_update()
    )
    existing_holds = existing_holds_result.scalars().all()
    max_position = max((h.position for h in existing_holds), default=0)

    # Default pickup location to user's home branch if not specified
    pickup_location_id = hold_in.pickup_location_id or current_user.home_branch_id
    await validate_pickup_location(db, pickup_location_id)

    hold = Hold(
        user_id=current_user.id,
        item_id=hold_in.item_id,
        pickup_location_id=pickup_location_id,
        position=max_position + 1,
        status=HoldStatus.pending,
    )
    db.add(hold)

    if item.status == ItemStatus.available:
        item.status = ItemStatus.on_hold
        hold.status = HoldStatus.ready
        hold.notified_at = utc_now()
        hold_expiry = await get_user_hold_expiry(current_user, db)
        hold.expires_at = utc_now() + timedelta(days=hold_expiry)
        # Auto-assign shelf slot and QR code for immediate pickup
        await auto_assign_slot_and_qr(hold, db)

    await db.commit()
    await db.refresh(hold)

    # Check for collection alerts after hold is created
    await check_high_demand_hold_alert(db, hold.item_id)
    await check_long_hold_queue_alert(db, hold.item_id)
    await db.commit()

    # Invalidate catalog cache since item status may have changed
    await invalidate_catalog_cache()

    return HoldResponse(
        id=hold.id,
        user_id=hold.user_id,
        item_id=hold.item_id,
        status=hold.status,
        position=hold.position,
        pickup_location_id=hold.pickup_location_id,
        created_at=hold.created_at,
        notified_at=hold.notified_at,
        expires_at=hold.expires_at,
        shelf_slot=hold.shelf_slot,
        patron_on_way=hold.patron_on_way,
        qr_pickup_code=hold.qr_pickup_code,
        no_show_count=hold.no_show_count,
        item_title=item.title,
        item_author=item.author,
    )


@router.get("/holds", response_model=PaginatedResponse[HoldResponse])
@handle_service_errors("Failed to retrieve holds")
async def get_user_holds(
    pagination: PaginationParams = Depends(),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get current user's active holds with pagination."""
    base_filters = [
        Hold.user_id == current_user.id,
        Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
    ]

    result = await db.execute(
        select(Hold, CatalogItem)
        .join(CatalogItem, Hold.item_id == CatalogItem.id)
        .where(*base_filters)
        .order_by(Hold.created_at)
        .offset(pagination.offset)
        .limit(pagination.limit)
    )
    rows = result.all()

    # Check for and process any expired holds inline
    modified = False
    for hold, item in rows:
        if await check_and_expire_hold(hold, db):
            modified = True

    if modified:
        await db.commit()
        # Re-fetch after processing expired holds
        result = await db.execute(
            select(Hold, CatalogItem)
            .join(CatalogItem, Hold.item_id == CatalogItem.id)
            .where(*base_filters)
            .order_by(Hold.created_at)
            .offset(pagination.offset)
            .limit(pagination.limit)
        )
        rows = result.all()

    # Count query (after expiration processing for accurate count)
    count_result = await db.execute(
        select(func.count(Hold.id)).where(*base_filters)
    )
    total = count_result.scalar() or 0

    items = [
        HoldResponse(
            id=hold.id,
            user_id=hold.user_id,
            item_id=hold.item_id,
            status=hold.status,
            position=hold.position,
            created_at=hold.created_at,
            notified_at=hold.notified_at,
            expires_at=hold.expires_at,
            item_title=item.title,
            item_author=item.author,
        )
        for hold, item in rows
    ]

    total_pages = calculate_total_pages(total, pagination.page_size)
    return PaginatedResponse(
        data=items,
        pagination=PaginationInfo(
            page=pagination.page,
            per_page=pagination.page_size,
            total=total,
            total_pages=total_pages,
            has_next=pagination.page < total_pages,
            has_previous=pagination.page > 1,
        ),
    )


@router.delete("/holds/{hold_id}", status_code=status.HTTP_204_NO_CONTENT)
async def cancel_hold(
    hold_id: int,
    cancel_in: HoldCancel | None = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Cancel a hold.

    Patrons can cancel their own holds. Staff/admins can cancel any hold.
    Only pending or ready holds can be cancelled.
    """
    # Lock the hold row to prevent concurrent modifications
    result = await db.execute(
        select(Hold)
        .where(Hold.id == hold_id)
        .with_for_update()
    )
    hold = result.scalar_one_or_none()

    if not hold:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Hold not found",
        )

    # Authorization: patrons can only cancel their own holds
    is_staff = current_user.role in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]
    if hold.user_id != current_user.id and not is_staff:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only cancel your own holds",
        )

    # Only pending or ready holds can be cancelled
    if hold.status not in (HoldStatus.pending, HoldStatus.ready):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot cancel hold with status '{hold.status.value}'",
        )

    # Determine who is cancelling
    if is_staff and hold.user_id != current_user.id:
        cancelled_by = "staff"
    else:
        cancelled_by = "patron"

    reason = cancel_in.reason if cancel_in else ""

    # Update hold status and cancellation metadata
    was_ready = hold.status == HoldStatus.ready
    item_id = hold.item_id

    hold.status = HoldStatus.cancelled
    hold.cancelled_at = utc_now()
    hold.cancelled_by = cancelled_by
    hold.cancellation_reason = reason

    # If the cancelled hold was ready, promote the next hold in queue
    if was_ready:
        await promote_next_hold(item_id, db)

    # Reposition remaining holds in the queue
    remaining_holds_result = await db.execute(
        select(Hold)
        .where(
            Hold.item_id == item_id,
            Hold.status == HoldStatus.pending,
        )
        .order_by(Hold.position)
        .with_for_update()
    )
    remaining_holds = remaining_holds_result.scalars().all()
    for idx, h in enumerate(remaining_holds, start=1):
        h.position = idx

    await db.commit()

    # Invalidate catalog cache since item status may have changed
    await invalidate_catalog_cache()


@router.get("/holds/aging-report", response_model=HoldAgingReport)
async def get_hold_aging_report(
    item_id: int | None = Query(None, description="Filter by item ID"),
    location: str | None = Query(None, description="Filter by item location"),
    date_from: datetime | None = Query(None, description="Filter holds created on or after this date"),
    date_to: datetime | None = Query(None, description="Filter holds created on or before this date"),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get aging report for pending holds - staff/admin only.

    Returns metrics about how long patrons have been waiting for holds:
    - Total count of pending holds
    - Average wait time in days
    - Longest wait time in days
    - Breakdown by age brackets (0-7, 7-14, 14-30, 30+ days)

    Supports filtering by:
    - item_id: Only holds for a specific item
    - location: Only holds for items at a specific location
    - date_from/date_to: Only holds created within a date range
    """
    now = utc_now()

    # Build base query for pending holds
    query = select(Hold).where(Hold.status == HoldStatus.pending)

    # Apply filters
    if item_id is not None:
        query = query.where(Hold.item_id == item_id)

    if location is not None:
        # Join with CatalogItem to filter by location
        query = query.join(CatalogItem, Hold.item_id == CatalogItem.id).where(
            CatalogItem.location == location
        )

    if date_from is not None:
        query = query.where(Hold.created_at >= date_from)

    if date_to is not None:
        query = query.where(Hold.created_at <= date_to)

    result = await db.execute(query)
    holds = result.scalars().all()

    # Calculate wait times in days for each hold
    wait_days_list = []
    for hold in holds:
        if hold.created_at:
            # Handle timezone-aware vs naive datetime
            created_at = hold.created_at
            if created_at.tzinfo is None:
                created_at = created_at.replace(tzinfo=timezone.utc)
            delta = now - created_at
            wait_days_list.append(delta.days)

    total_pending = len(wait_days_list)

    # Calculate metrics
    if total_pending > 0:
        average_wait = sum(wait_days_list) / total_pending
        longest_wait = max(wait_days_list)
    else:
        average_wait = 0.0
        longest_wait = 0

    # Calculate brackets
    brackets_config = [
        ("0-7 days", 0, 7),
        ("7-14 days", 7, 14),
        ("14-30 days", 14, 30),
        ("30+ days", 30, None),
    ]

    brackets = []
    for label, min_days, max_days in brackets_config:
        if max_days is None:
            count = sum(1 for d in wait_days_list if d >= min_days)
        else:
            count = sum(1 for d in wait_days_list if min_days <= d < max_days)

        brackets.append(
            HoldAgingBracket(
                bracket_label=label,
                min_days=min_days,
                max_days=max_days,
                count=count,
            )
        )

    return HoldAgingReport(
        total_pending_holds=total_pending,
        average_wait_days=round(average_wait, 2),
        longest_wait_days=longest_wait,
        brackets=brackets,
        filtered_by_item_id=item_id,
        filtered_by_location=location,
        filtered_by_date_from=date_from,
        filtered_by_date_to=date_to,
    )


@router.get("/renew/{checkout_id}", response_model=CheckoutResponse)
@router.post("/renew/{checkout_id}", response_model=CheckoutResponse)
async def renew_item(
    checkout_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Renew a checkout, extending the due date."""
    from ...core.authorization import get_max_renewals

    # Lock the checkout to prevent concurrent modifications
    result = await db.execute(
        select(Checkout)
        .where(Checkout.id == checkout_id, Checkout.user_id == current_user.id)
        .with_for_update()
    )
    checkout = result.scalar_one_or_none()

    if not checkout:
        raise HTTPException(status_code=404, detail="Checkout not found")

    # Check fine balance
    can_proceed, balance = await check_fine_block(current_user, db)
    if not can_proceed:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Outstanding fines (${balance:.2f}) exceed limit. Please pay fines before renewing.",
        )

    # Delegate to service layer
    await renew_checkout(checkout, current_user, db, create_lifecycle_event)

    # Get item for response
    item_result = await db.execute(
        select(CatalogItem).where(CatalogItem.id == checkout.item_id)
    )
    item = item_result.scalar_one_or_none()

    await db.commit()
    await db.refresh(checkout)

    # Calculate renewals remaining
    max_renewals = await get_max_renewals(current_user, db)
    renewals_remaining = max(0, max_renewals - checkout.renewal_count)

    return CheckoutResponse(
        id=checkout.id,
        user_id=checkout.user_id,
        item_id=checkout.item_id,
        status=checkout.status,
        checked_out_at=checkout.checked_out_at,
        due_date=checkout.due_date,
        returned_at=checkout.returned_at,
        renewal_count=checkout.renewal_count,
        renewals_remaining=renewals_remaining,
        item_title=item.title if item else None,
        item_author=item.author if item else None,
    )


# =============================================================================
# Staff Pull List Endpoint
# =============================================================================


@router.get("/holds/pull-list", response_model=PullListResponse)
async def get_holds_pull_list(
    location: str | None = Query(None, description="Filter by shelf location/branch"),
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Generate a pull list of items to retrieve from shelves for ready holds.

    Staff/Admin only endpoint.

    Returns all holds with status='ready' grouped by pickup location,
    sorted by pickup deadline (most urgent first) for efficient processing.

    Args:
        location: Optional filter by shelf location/branch

    Returns:
        Pull list with items grouped by location, sorted by expiration date
    """
    # Build query for ready holds with item and user info
    query = (
        select(Hold, CatalogItem)
        .options(selectinload(Hold.user))
        .join(CatalogItem, Hold.item_id == CatalogItem.id)
        .where(Hold.status == HoldStatus.ready)
    )

    # Apply location filter if provided
    if location:
        query = query.where(CatalogItem.location == location)

    # Sort by location, then by expiration date (most urgent first)
    query = query.order_by(
        CatalogItem.location.nulls_last(),
        Hold.expires_at.nulls_last(),  # Sort by deadline to prioritize urgent holds
        Hold.created_at,
    )

    result = await db.execute(query)
    rows = result.all()

    # Calculate days until expiry for each hold
    now = utc_now()

    # Group items by location
    location_groups: dict[str, list[PullListItem]] = {}

    for hold, item in rows:
        patron = hold.user
        # Use location or "Unassigned" for items without location
        loc = item.location or "Unassigned"

        # Calculate patron initials from first and last name
        patron_initials = ""
        if patron.first_name:
            patron_initials += patron.first_name[0].upper()
        if patron.last_name:
            patron_initials += patron.last_name[0].upper()
        patron_initials = patron_initials or "?"

        # Calculate days until expiry
        days_until_expiry = None
        if hold.expires_at:
            if hold.expires_at.tzinfo is None:
                expires_at = hold.expires_at.replace(tzinfo=timezone.utc)
            else:
                expires_at = hold.expires_at
            delta = expires_at - now
            days_until_expiry = delta.days

        pull_item = PullListItem(
            hold_id=hold.id,
            item_id=item.id,
            item_title=item.title,
            item_author=item.author,
            call_number=item.call_number,
            shelf_location=item.location,
            barcode=item.barcode,
            patron_name=patron.full_name,
            patron_initials=patron_initials,
            patron_library_card=patron.library_card,
            hold_expires_at=hold.expires_at,
            hold_created_at=hold.created_at,
            days_until_expiry=days_until_expiry,
            shelf_slot=hold.shelf_slot,
            patron_on_way=hold.patron_on_way,
            qr_pickup_code=hold.qr_pickup_code,
            no_show_count=hold.no_show_count,
        )

        if loc not in location_groups:
            location_groups[loc] = []
        location_groups[loc].append(pull_item)

    # Convert to response format
    locations = [
        LocationGroup(
            location=loc,
            items=items,
            item_count=len(items),
        )
        for loc, items in sorted(location_groups.items())
    ]

    return PullListResponse(
        locations=locations,
        total_items=len(rows),
        generated_at=utc_now(),
    )


@router.get("/holds/shelf-capacity/{branch_id}")
async def get_hold_shelf_capacity(
    branch_id: int,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get hold shelf capacity status for a specific branch.

    Staff/Admin only endpoint.

    Returns:
    - Current ready holds count
    - Hold shelf capacity limit
    - Capacity percentage
    - Warning status if near capacity
    """
    from ...models.multi_branch import Branch, BranchSettings

    # Get branch and its settings
    branch = await get_or_404(db, Branch, branch_id, "Branch not found")

    # Get branch settings or use defaults
    settings_result = await db.execute(
        select(BranchSettings).where(BranchSettings.branch_id == branch_id)
    )
    settings = settings_result.scalar_one_or_none()

    # Get count of ready holds for this branch
    count_result = await db.execute(
        select(func.count(Hold.id))
        .join(CatalogItem, Hold.item_id == CatalogItem.id)
        .where(
            and_(
                Hold.status == HoldStatus.ready,
                CatalogItem.location == branch.code,  # Match by branch code
            )
        )
    )
    ready_holds_count = count_result.scalar() or 0

    # Calculate capacity metrics
    capacity_limit = settings.hold_shelf_capacity if settings else 500
    warning_threshold = settings.hold_shelf_warning_threshold if settings else 80
    capacity_percentage = (ready_holds_count / capacity_limit * 100) if capacity_limit > 0 else 0
    is_at_capacity = ready_holds_count >= capacity_limit
    is_over_warning = capacity_percentage >= warning_threshold

    return {
        "branch_id": branch_id,
        "branch_name": branch.name,
        "ready_holds_count": ready_holds_count,
        "capacity_limit": capacity_limit,
        "capacity_percentage": round(capacity_percentage, 2),
        "is_at_capacity": is_at_capacity,
        "is_over_warning": is_over_warning,
        "warning_threshold_percentage": warning_threshold,
        "available_slots": max(0, capacity_limit - ready_holds_count),
    }


# =============================================================================
# Background Job Endpoints (for cron/scheduler integration)
# =============================================================================


@router.post("/jobs/process-expired-holds")
async def job_process_expired_holds(
    admin_user: User = Depends(require_admin_for_jobs),
    db: AsyncSession = Depends(get_db),
):
    """Background job endpoint to process all expired holds system-wide.

    Requires admin authentication.

    This should be called periodically by a scheduler (e.g., cron, celery beat)
    to ensure expired holds are processed even when no user operations trigger them.

    Recommended frequency: every 15-60 minutes.

    Returns count of expired holds processed and items made available.
    """
    processed_count = await process_expired_holds(db)
    await db.commit()

    # Invalidate catalog cache since item statuses may have changed
    if processed_count > 0:
        await invalidate_catalog_cache()

    return {
        "ok": True,
        "message": f"Processed {processed_count} expired hold(s)",
        "expired_holds_processed": processed_count,
        "triggered_by": admin_user.email,
    }


@router.post("/jobs/process-overdue-fines")
async def job_process_overdue_fines(
    admin_user: User = Depends(require_admin_for_jobs),
    db: AsyncSession = Depends(get_db),
):
    """Background job endpoint to update fines for all overdue checkouts.

    Requires admin authentication.

    This should be called periodically by a scheduler to ensure fines
    are updated as items become more overdue, and reading minutes are
    added incrementally.

    Recommended frequency: once daily (e.g., at midnight).

    Returns count of checkouts processed and fines created/updated.
    """
    # Find all overdue checkouts with eager-loaded users to avoid N+1 queries
    now = utc_now()
    result = await db.execute(
        select(Checkout)
        .options(selectinload(Checkout.user))
        .where(
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
            Checkout.due_date < now,
        )
    )
    overdue_checkouts = result.scalars().all()

    fines_created = 0
    fines_updated = 0
    reading_minutes_added = 0
    errors = []

    for checkout in overdue_checkouts:
        # User is already loaded via selectinload
        user = checkout.user

        if not user:
            continue

        try:
            # Track reading minutes before
            old_minutes = user.reading_minutes_owed

            # Check for existing fine
            existing_fine_result = await db.execute(
                select(Fine).where(
                    Fine.checkout_id == checkout.id,
                    Fine.fine_type == FineType.overdue,
                )
            )
            existing_fine = existing_fine_result.scalar_one_or_none()
            old_fine_amount = existing_fine.amount if existing_fine else None

            # Process the checkout
            fine = await check_and_create_overdue_fine(checkout, db, user)

            # Track what changed
            if fine:
                if old_fine_amount is None:
                    fines_created += 1
                elif fine.amount > old_fine_amount:
                    fines_updated += 1

            if user.reading_minutes_owed > old_minutes:
                reading_minutes_added += user.reading_minutes_owed - old_minutes
        except Exception as e:
            logger.error(
                f"Failed to process overdue fine for checkout {checkout.id} "
                f"(user {user.id}): {e}"
            )
            errors.append({
                "checkout_id": checkout.id,
                "user_id": user.id,
                "error": str(e),
            })

    try:
        await db.commit()
    except Exception:
        await db.rollback()
        logger.exception("Failed to commit overdue fine batch processing")
        raise InternalServerError(code=ErrorCode.DATABASE_ERROR)

    result = {
        "ok": len(errors) == 0,
        "message": f"Processed {len(overdue_checkouts)} overdue checkout(s)",
        "checkouts_processed": len(overdue_checkouts),
        "fines_created": fines_created,
        "fines_updated": fines_updated,
        "reading_minutes_added": reading_minutes_added,
        "triggered_by": admin_user.email,
    }

    if errors:
        result["message"] = (
            f"Processed {len(overdue_checkouts)} overdue checkout(s) "
            f"with {len(errors)} error(s)"
        )
        result["errors"] = errors

    return result


@router.post("/resolve-problem")
async def resolve_checkout_problem(
    request: ProblemResolutionRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Execute a one-click resolution for a checkout problem.

    Staff endpoint to resolve checkout issues like:
    - Override holds, expired cards, fines, checkout limits
    - Waive outstanding fines
    - Record fine payments
    - Swap items (return one, checkout new)
    - Renew patron's library card
    - Update item status

    Args:
        request: ProblemResolutionRequest with problem_type, action_type, and input_data
        staff_user: The staff user performing the action
        db: Database session

    Returns:
        ProblemResolutionResponse with success status and message
    """
    from ...services.checkout_resolution_actions import ResolutionActionHandler

    # Get patron_id from input_data (frontend sends it)
    patron_id = request.input_data.get("patron_id") if request.input_data else None
    if not patron_id:
        raise HTTPException(status_code=400, detail="patron_id required in input_data")

    patron = await get_or_404(db, User, patron_id, "Patron not found")

    handler = ResolutionActionHandler(db)
    success, message, additional_data = await handler.execute_action(
        problem_type=request.problem_type,
        action_type=request.action_type,
        patron=patron,
        input_data=request.input_data,
    )

    return ProblemResolutionResponse(
        success=success,
        message=message,
        action_type=request.action_type,
        problem_type=request.problem_type,
        additional_data=additional_data,
    )




# =============================================================================
# Smart Hold Shelf Management Endpoints
# =============================================================================


@router.post("/holds/{hold_id}/assign-shelf-slot", response_model=ShelfSlotAssignment)
async def assign_hold_shelf_slot(
    hold_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Assign an optimal shelf slot to a ready hold and generate a QR code.

    Staff only. Automatically picks the lowest available slot for the
    hold's pickup branch and generates a unique QR code for patron
    self-pickup.
    """
    hold = await get_or_404(db, Hold, hold_id, "Hold not found")

    if hold.status != HoldStatus.ready:
        raise HTTPException(
            status_code=400,
            detail="Only ready holds can be assigned a shelf slot",
        )

    slot, qr_code = await auto_assign_slot_and_qr(hold, db)
    await db.commit()

    return ShelfSlotAssignment(
        hold_id=hold.id,
        shelf_slot=slot,
        qr_pickup_code=qr_code,
    )


@router.get("/holds/expiring", response_model=ExpiringHoldsResponse)
async def get_expiring_holds(
    branch_id: int | None = Query(None, description="Filter by branch"),
    hours: int = Query(48, ge=1, le=168, description="Hours threshold for expiring"),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get holds expiring within the given timeframe, sorted soonest-first.

    Staff only. This is the daily "holds expiring" pull list.
    Holds are sorted by expiration time so staff can prioritize
    the most urgent ones.
    """
    now = utc_now()
    holds = await get_expiring_holds_sorted(db, branch_id=branch_id, hours_threshold=hours)

    items = []
    for hold in holds:
        patron = hold.user
        patron_initials = ""
        if patron and patron.first_name:
            patron_initials += patron.first_name[0].upper()
        if patron and patron.last_name:
            patron_initials += patron.last_name[0].upper()

        hours_left = None
        if hold.expires_at:
            exp = hold.expires_at
            if exp.tzinfo is None:
                exp = exp.replace(tzinfo=timezone.utc)
            hours_left = round((exp - now).total_seconds() / 3600, 1)

        items.append(ExpiringHoldItem(
            hold_id=hold.id,
            item_id=hold.item_id,
            item_title=hold.item.title if hold.item else "Unknown",
            item_author=hold.item.author if hold.item else None,
            patron_name=patron.full_name if patron else "Unknown",
            patron_initials=patron_initials or "?",
            shelf_slot=hold.shelf_slot,
            expires_at=hold.expires_at,
            hours_until_expiry=hours_left,
            patron_on_way=hold.patron_on_way,
            patron_library_card=patron.library_card if patron else None,
        ))

    return ExpiringHoldsResponse(
        holds=items,
        total_expiring=len(items),
        generated_at=now,
    )


@router.post("/holds/{hold_id}/patron-on-way", response_model=PatronOnWayResponse)
async def patron_on_way(
    hold_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Patron indicates they are on their way to pick up a hold.

    If the hold is expiring soon, the expiration is extended by a few hours
    to give the patron time to arrive. Available to the hold's patron or staff.
    """
    hold = await get_or_404(db, Hold, hold_id, "Hold not found")

    if hold.status != HoldStatus.ready:
        raise HTTPException(status_code=400, detail="Hold is not ready for pickup")

    # Only the patron or staff can mark on-way
    if hold.user_id != current_user.id and current_user.role == UserRole.PATRON:
        raise HTTPException(status_code=403, detail="Not authorized for this hold")

    extended = await mark_patron_on_way(hold, db)
    await db.commit()

    if extended:
        msg = f"Hold extended until {extended.strftime('%I:%M %p')}. See you soon!"
    else:
        msg = "Got it! We'll keep your hold ready."

    return PatronOnWayResponse(
        hold_id=hold.id,
        patron_on_way=True,
        extended_expires_at=extended,
        message=msg,
    )


@router.post("/patron-on-way", response_model=PatronOnWayResponse)
async def signal_patron_on_way(
    request: PatronOnWayRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Unified endpoint for patron to signal they are on their way to pick up a hold.

    Accepts a hold_id in the request body and marks the hold as on-way.
    Returns PatronOnWayResponse with estimated arrival information.
    """
    hold = await get_or_404(db, Hold, request.hold_id, "Hold not found")

    if hold.status != HoldStatus.ready:
        raise HTTPException(status_code=400, detail="Hold is not ready for pickup")

    # Only the patron or staff can mark on-way
    if hold.user_id != current_user.id and current_user.role == UserRole.PATRON:
        raise HTTPException(status_code=403, detail="Not authorized for this hold")

    extended = await mark_patron_on_way(hold, db)
    await db.commit()

    if extended:
        msg = f"Hold extended until {extended.strftime('%I:%M %p')}. See you soon!"
    else:
        msg = "Got it! We'll keep your hold ready."

    return PatronOnWayResponse(
        hold_id=hold.id,
        patron_on_way=True,
        extended_expires_at=extended,
        message=msg,
    )


@router.get("/patron-on-way/status", response_model=PatronOnWayStatusResponse)
async def get_patron_on_way_status(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get real-time shelf readiness status for all patron's on-way holds.

    Returns information about all holds the patron has signaled they are coming for,
    including shelf readiness, item location, and estimated wait times.
    """
    # Get all on-way holds for the current user
    result = await db.execute(
        select(Hold)
        .options(selectinload(Hold.item), selectinload(Hold.pickup_location))
        .where(
            and_(
                Hold.user_id == current_user.id,
                Hold.patron_on_way == True,
                Hold.status == HoldStatus.ready,
            )
        )
    )
    holds = result.unique().scalars().all()

    on_way_items = []
    now = utc_now()

    for hold in holds:
        # Calculate if hold is ready (has shelf slot assigned)
        is_ready = hold.shelf_slot is not None

        # Calculate estimated wait time (conservative estimate: 5 minutes for shelf lookup)
        estimated_wait_time_minutes = 5 if is_ready else 15

        # Check if hold is expiring soon
        if hold.expires_at:
            expires_utc = hold.expires_at
            if expires_utc.tzinfo is None:
                expires_utc = expires_utc.replace(tzinfo=timezone.utc)
            time_until_expiration = (expires_utc - now).total_seconds() / 60
            # If expiring in less than 15 minutes, increase estimated wait
            if time_until_expiration < 15:
                estimated_wait_time_minutes = min(int(time_until_expiration), 5)

        on_way_items.append(
            PatronOnWayStatusItem(
                hold_id=hold.id,
                item_title=hold.item.title if hold.item else None,
                item_author=hold.item.author if hold.item else None,
                shelf_slot=hold.shelf_slot,
                expires_at=hold.expires_at,
                qr_pickup_code=hold.qr_pickup_code,
                is_ready=is_ready,
                estimated_wait_time_minutes=estimated_wait_time_minutes,
            )
        )

    all_items_ready = all(item.is_ready for item in on_way_items)

    return PatronOnWayStatusResponse(
        on_way_holds=on_way_items,
        total_on_way_count=len(on_way_items),
        all_items_ready=all_items_ready,
    )


@router.post("/patron-on-way/{hold_id}/cancel", response_model=OnWayCancelResponse)
async def cancel_patron_on_way(
    hold_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Cancel a patron's on-way signal for a specific hold.

    Removes the on-way signal, allowing the hold to be returned to the queue
    if not picked up. Only the patron or staff can cancel the signal.
    """
    hold = await get_or_404(db, Hold, hold_id, "Hold not found")

    # Only the patron or staff can cancel on-way
    if hold.user_id != current_user.id and current_user.role == UserRole.PATRON:
        raise HTTPException(status_code=403, detail="Not authorized for this hold")

    if not hold.patron_on_way:
        raise HTTPException(
            status_code=400, detail="Hold is not marked as patron on-way"
        )

    # Cancel the on-way signal
    hold.patron_on_way = False
    hold.patron_on_way_at = None
    await db.commit()

    return OnWayCancelResponse(
        hold_id=hold.id,
        patron_on_way=False,
        message="On-way signal cancelled. Hold will be returned to the queue if not picked up soon.",
    )


@router.post("/holds/{hold_id}/requeue", response_model=ReQueueResult)
async def requeue_hold(
    hold_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Re-queue a hold after the pickup window expires (staff action).

    Moves the hold back to the end of the queue, records a no-show,
    clears the shelf slot, and promotes the next patron in line.
    """
    hold_result = await db.execute(
        select(Hold).where(Hold.id == hold_id).with_for_update()
    )
    hold = hold_result.scalar_one_or_none()
    if not hold:
        raise HTTPException(status_code=404, detail="Hold not found")

    if hold.status != HoldStatus.ready:
        raise HTTPException(status_code=400, detail="Only ready holds can be re-queued")

    new_position = await requeue_hold_after_no_show(hold, db)
    await db.commit()

    await invalidate_catalog_cache()

    return ReQueueResult(
        hold_id=hold.id,
        new_position=new_position,
        no_show_count=hold.no_show_count,
        message=f"Hold re-queued at position {new_position}. No-show count: {hold.no_show_count}",
    )


@router.post("/holds/{hold_id}/mark-not-picked-up")
async def mark_hold_not_picked_up(
    hold_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Mark a hold as not picked up. Expires the hold and advances the queue.

    Records a no-show for the patron and promotes the next hold in line.
    """
    hold_result = await db.execute(
        select(Hold)
        .options(selectinload(Hold.user), selectinload(Hold.item))
        .where(Hold.id == hold_id)
        .with_for_update()
    )
    hold = hold_result.unique().scalar_one_or_none()
    if not hold:
        raise HTTPException(status_code=404, detail="Hold not found")

    if hold.status != HoldStatus.ready:
        raise HTTPException(status_code=400, detail="Hold is not in ready status")

    # Record no-show
    await record_no_show(hold, db)

    # Expire the hold
    hold.status = HoldStatus.expired
    hold.shelf_slot = None

    # Advance queue
    next_hold_result = await db.execute(
        select(Hold)
        .where(
            Hold.item_id == hold.item_id,
            Hold.status == HoldStatus.pending,
        )
        .order_by(Hold.position)
        .limit(1)
        .with_for_update()
    )
    next_hold = next_hold_result.scalar_one_or_none()

    response_data = {
        "hold_id": hold.id,
        "status": "expired",
        "no_show_count": hold.no_show_count,
        "next_hold_promoted": False,
    }

    if next_hold:
        next_hold.status = HoldStatus.ready
        next_hold.notified_at = utc_now()
        next_hold.expires_at = utc_now() + timedelta(days=HOLD_EXPIRY_DAYS)

        # Auto-assign slot and QR for promoted hold
        await auto_assign_slot_and_qr(next_hold, db)

        # Load next hold's user for notification
        if next_hold.user_id:
            user_result = await db.execute(
                select(User).where(User.id == next_hold.user_id)
            )
            next_user = user_result.scalar_one_or_none()
            if next_user and hold.item:
                await _send_hold_ready_notification(next_user, hold.item, db)

        response_data["next_hold_promoted"] = True
        response_data["next_hold"] = {
            "hold_id": next_hold.id,
            "patron_name": next_user.full_name if next_user else "Unknown",
            "shelf_slot": next_hold.shelf_slot,
        }
    else:
        # No more holds - release item
        if hold.item_id:
            item_result = await db.execute(
                select(CatalogItem)
                .where(CatalogItem.id == hold.item_id)
                .with_for_update()
            )
            item = item_result.scalar_one_or_none()
            if item and item.status == ItemStatus.on_hold:
                item.status = ItemStatus.available

    await db.commit()
    await invalidate_catalog_cache()

    return response_data


@router.get("/holds/{hold_id}/no-show-stats", response_model=NoShowRecord)
async def get_hold_no_show_stats(
    hold_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get no-show statistics for the patron of a specific hold."""
    hold = await get_or_404(db, Hold, hold_id, "Hold not found")

    if not hold.user_id:
        raise HTTPException(status_code=400, detail="Hold has no associated patron")

    # Get patron info
    user = await get_or_404(db, User, hold.user_id, "Patron not found")
    stats = await get_patron_no_show_stats(hold.user_id, db)

    return NoShowRecord(
        patron_id=hold.user_id,
        patron_name=user.full_name,
        total_no_shows=stats["total_no_shows"],
        recent_no_show_holds=stats["recent_no_show_holds"],
    )


@router.post("/holds/qr-pickup", response_model=QrPickupResponse)
async def qr_code_pickup(
    request: QrPickupRequest,
    db: AsyncSession = Depends(get_db),
):
    """Validate a QR code for patron self-pickup.

    Public endpoint (no auth required) - the QR code itself is the auth token.
    Scanned at a self-checkout kiosk or by staff at the desk.
    """
    hold = await validate_qr_pickup(request.qr_code, db)

    if not hold:
        return QrPickupResponse(
            valid=False,
            message="Invalid or expired QR code. Please see staff for assistance.",
        )

    return QrPickupResponse(
        valid=True,
        hold_id=hold.id,
        item_title=hold.item.title if hold.item else None,
        patron_name=hold.user.full_name if hold.user else None,
        shelf_slot=hold.shelf_slot,
        message=f"Hold found! Pick up from shelf slot {hold.shelf_slot or 'N/A'}.",
    )


@router.get("/holds/{hold_id}/slip", response_model=HoldShelfSlipData)
async def get_hold_shelf_slip(
    hold_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get data for printing a one-scan hold shelf slip.

    Returns all info needed for the slip: patron initials, item details,
    shelf slot, QR code, and expiration date.
    """
    hold = await get_or_404(db, Hold, hold_id, "Hold not found")

    if hold.status != HoldStatus.ready:
        raise HTTPException(status_code=400, detail="Only ready holds have shelf slips")

    # Auto-assign slot and QR if not already done
    if not hold.shelf_slot or not hold.qr_pickup_code:
        await auto_assign_slot_and_qr(hold, db)
        await db.commit()

    slip_data = await generate_hold_shelf_slip_data(hold, db)
    return HoldShelfSlipData(**slip_data)


@router.get(
    "/holds/shelf-capacity-alert/{branch_id}",
    response_model=HoldShelfCapacityAlert,
)
async def get_shelf_capacity_alert(
    branch_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get enhanced hold shelf capacity status with expiring-hold counts.

    Staff only. Returns capacity info plus counts of holds expiring
    today and tomorrow, to help staff plan shelf space.
    """
    result = await get_shelf_capacity_with_expiring(branch_id, db)
    if not result:
        raise HTTPException(status_code=404, detail="Branch not found")

    return HoldShelfCapacityAlert(**result)


@router.post("/holds/batch-assign-slots")
async def batch_assign_shelf_slots(
    branch_id: int = Query(..., description="Branch to assign slots for"),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Batch-assign shelf slots and QR codes to all ready holds at a branch.

    Staff only. Useful after processing a batch of holds or at start of day.
    Only assigns to holds that don't already have a shelf slot.
    """
    result = await db.execute(
        select(Hold)
        .where(
            Hold.status == HoldStatus.ready,
            Hold.pickup_location_id == branch_id,
            Hold.shelf_slot.is_(None),
        )
        .order_by(Hold.expires_at.nulls_last(), Hold.created_at)
    )
    holds = result.scalars().all()

    assigned = []
    for hold in holds:
        slot, qr = await auto_assign_slot_and_qr(hold, db)
        assigned.append({
            "hold_id": hold.id,
            "shelf_slot": slot,
            "qr_pickup_code": qr,
        })

    await db.commit()

    return {
        "assigned_count": len(assigned),
        "holds": assigned,
    }
