import logging
from datetime import datetime, timedelta, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, func, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from app.core.datetime_utils import utc_now

logger = logging.getLogger(__name__)

from ...core.authorization import check_fine_block, get_user_role_settings
from ...core.cache import invalidate_catalog_cache
from ...core.database import get_db
from ...core.shortcuts import get_or_404
from ...models.catalog import CatalogItem, ItemStatus
from ...models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ...models.fine import Fine, FineStatus, FineType
from ...models.user import User, UserRole
from ...schemas.circulation import (
    CheckoutCreate,
    CheckoutResponse,
    HoldCreate,
    HoldResponse,
    HoldAgingBracket,
    HoldAgingReport,
    LocationGroup,
    PullListItem,
    PullListResponse,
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
)
from ...services.collection_alert_service import (
    check_high_demand_hold_alert,
    check_long_hold_queue_alert,
)
from ...services.hold_jobs import _send_hold_ready_notification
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
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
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


@router.get("/checkouts/active", response_model=List[CheckoutResponse])
async def get_active_checkouts(
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(50, ge=1, le=100, description="Items per page"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get current user's active checkouts with pagination.

    This endpoint returns only active and overdue items.
    PERFORMANCE OPTIMIZATION: Added pagination to prevent unbounded result sets
    for patrons with large checkout histories.
    """
    offset = (page - 1) * per_page

    result = await db.execute(
        select(Checkout, CatalogItem)
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(
            Checkout.user_id == current_user.id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
        .order_by(Checkout.due_date)
        .offset(offset)
        .limit(per_page)
    )
    rows = result.all()

    for checkout, _ in rows:
        await check_and_create_overdue_fine(checkout, db)

    try:
        await db.commit()
    except Exception as e:
        await db.rollback()
        logger.error(f"Failed to commit overdue fine updates: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to process checkout overdue fines. Please try again."
        )

    return [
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


@router.get("/checkouts", response_model=List[CheckoutResponse])
async def get_user_checkouts(
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(50, ge=1, le=100, description="Items per page"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get current user's active checkouts with pagination.

    PERFORMANCE OPTIMIZATION: Added pagination to prevent unbounded result sets
    for patrons with large checkout histories.
    """
    offset = (page - 1) * per_page

    result = await db.execute(
        select(Checkout, CatalogItem)
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(
            Checkout.user_id == current_user.id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
        .order_by(Checkout.due_date)
        .offset(offset)
        .limit(per_page)
    )
    rows = result.all()

    for checkout, _ in rows:
        await check_and_create_overdue_fine(checkout, db)

    try:
        await db.commit()
    except Exception as e:
        await db.rollback()
        logger.error(f"Failed to commit overdue fine updates: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to process checkout overdue fines. Please try again."
        )

    return [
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


@router.get("/history", response_model=List[CheckoutResponse])
async def get_checkout_history(
    limit: int = 50,
    offset: int = 0,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get current user's checkout history (all past checkouts). Returns empty list if user has disabled history tracking."""
    # If user has disabled history tracking, return empty list
    if not current_user.track_reading_history:
        return []

    result = await db.execute(
        select(Checkout, CatalogItem)
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(Checkout.user_id == current_user.id)
        .order_by(Checkout.checked_out_at.desc())
        .limit(limit)
        .offset(offset)
    )
    rows = result.all()

    return [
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


@router.get("/fines", response_model=List[FineResponse])
async def get_user_fines(
    include_paid: bool = True,
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(50, ge=1, le=100, description="Items per page"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get current user's fines (unpaid and optionally paid) with pagination.

    PERFORMANCE OPTIMIZATION: Added pagination to prevent unbounded result sets
    for patrons with extensive fine histories.
    """
    # First check active checkouts for overdue fines
    active_checkouts = await db.execute(
        select(Checkout).where(
            Checkout.user_id == current_user.id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
    )
    for checkout in active_checkouts.scalars().all():
        await check_and_create_overdue_fine(checkout, db)

    try:
        await db.commit()
    except Exception as e:
        await db.rollback()
        logger.error(f"Failed to commit overdue fine updates: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to process checkout overdue fines. Please try again."
        )

    # Build query for fines
    offset = (page - 1) * per_page

    query = (
        select(Fine, Checkout, CatalogItem)
        .outerjoin(Checkout, Fine.checkout_id == Checkout.id)
        .outerjoin(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(Fine.user_id == current_user.id)
    )

    if not include_paid:
        query = query.where(Fine.status == FineStatus.unpaid)

    query = query.order_by(Fine.created_at.desc()).offset(offset).limit(per_page)

    result = await db.execute(query)
    rows = result.all()

    return [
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


@router.get("/holds/active", response_model=List[HoldResponse])
async def get_active_holds(
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(50, ge=1, le=100, description="Items per page"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get current user's active holds with pagination.

    Returns only pending and ready holds (actively waiting or ready for pickup).

    PERFORMANCE OPTIMIZATION: Added pagination to prevent unbounded result sets
    for patrons with large hold histories.
    """
    offset = (page - 1) * per_page

    result = await db.execute(
        select(Hold, CatalogItem)
        .join(CatalogItem, Hold.item_id == CatalogItem.id)
        .where(
            Hold.user_id == current_user.id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
        .order_by(Hold.created_at)
        .offset(offset)
        .limit(per_page)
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
            .where(
                Hold.user_id == current_user.id,
                Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
            )
            .order_by(Hold.created_at)
            .offset(offset)
            .limit(per_page)
        )
        rows = result.all()

    return [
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
        item_title=item.title,
        item_author=item.author,
    )


@router.get("/holds", response_model=List[HoldResponse])
async def get_user_holds(
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(50, ge=1, le=100, description="Items per page"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get current user's active holds with pagination.

    PERFORMANCE OPTIMIZATION: Added pagination to prevent unbounded result sets
    for patrons with large hold histories.
    """
    offset = (page - 1) * per_page

    result = await db.execute(
        select(Hold, CatalogItem)
        .join(CatalogItem, Hold.item_id == CatalogItem.id)
        .where(
            Hold.user_id == current_user.id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
        .order_by(Hold.created_at)
        .offset(offset)
        .limit(per_page)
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
            .where(
                Hold.user_id == current_user.id,
                Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
            )
            .order_by(Hold.created_at)
            .offset(offset)
            .limit(per_page)
        )
        rows = result.all()

    return [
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


@router.delete("/holds/{hold_id}", status_code=status.HTTP_200_OK)
async def cancel_hold(
    hold_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Cancel a hold."""
    # Lock the hold to prevent concurrent modifications
    result = await db.execute(
        select(Hold)
        .where(Hold.id == hold_id, Hold.user_id == current_user.id)
        .with_for_update()
    )
    hold = result.scalar_one_or_none()

    if not hold:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hold not found")

    if hold.status not in [HoldStatus.pending, HoldStatus.ready]:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Hold cannot be cancelled")

    # Lock the item to prevent concurrent status changes
    item_result = await db.execute(
        select(CatalogItem)
        .where(CatalogItem.id == hold.item_id)
        .with_for_update()
    )
    item = item_result.scalar_one_or_none()

    was_ready = hold.status == HoldStatus.ready
    hold.status = HoldStatus.cancelled

    # Lock all remaining holds for position updates to prevent race conditions
    remaining_holds = await db.execute(
        select(Hold)
        .where(
            Hold.item_id == hold.item_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
            Hold.position > hold.position,
        )
        .order_by(Hold.position)
        .with_for_update()
    )
    for remaining_hold in remaining_holds.scalars().all():
        remaining_hold.position -= 1

    if was_ready:
        # Lock next pending hold to prevent concurrent promotion
        next_hold_result = await db.execute(
            select(Hold)
            .where(Hold.item_id == hold.item_id, Hold.status == HoldStatus.pending)
            .order_by(Hold.position)
            .with_for_update()
        )
        next_hold = next_hold_result.scalar_one_or_none()

        if next_hold:
            next_hold.status = HoldStatus.ready
            next_hold.notified_at = utc_now()
            hold_expiry = await get_user_hold_expiry(current_user, db)
            next_hold.expires_at = utc_now() + timedelta(days=hold_expiry)
        elif item:
            item.status = ItemStatus.available

    await db.commit()

    # Invalidate catalog cache since item status may have changed
    if was_ready:
        await invalidate_catalog_cache()

    return {"ok": True, "message": "Hold cancelled successfully"}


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
        select(Hold, CatalogItem, User)
        .join(CatalogItem, Hold.item_id == CatalogItem.id)
        .join(User, Hold.user_id == User.id)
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

    for hold, item, patron in rows:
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


@router.post("/holds/{hold_id}/mark-not-picked-up")
async def mark_hold_not_picked_up(
    hold_id: int,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Staff quick action to mark a hold as expired (not picked up).

    This immediately expires the hold and advances the queue to the next patron.
    Use this when staff confirms a patron will not pick up their ready hold.

    Staff/Admin only endpoint.

    Returns:
        Updated hold status and next hold info if queue advanced
    """
    # Lock the hold for update
    result = await db.execute(
        select(Hold)
        .where(Hold.id == hold_id)
        .with_for_update()
    )
    hold = result.scalar_one_or_none()

    if not hold:
        raise HTTPException(status_code=404, detail="Hold not found")

    if hold.status not in [HoldStatus.ready, HoldStatus.pending]:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot mark hold as not picked up - hold is {hold.status}",
        )

    # Mark hold as expired
    hold.status = HoldStatus.expired
    now = utc_now()

    # Try to advance next hold in queue
    next_hold_stmt = (
        select(Hold)
        .where(
            and_(
                Hold.item_id == hold.item_id,
                Hold.status == HoldStatus.pending,
            )
        )
        .order_by(Hold.position)
        .limit(1)
        .with_for_update()
    )
    next_hold_result = await db.execute(next_hold_stmt)
    next_hold = next_hold_result.scalar_one_or_none()

    next_hold_info = None
    if next_hold:
        # Promote next pending hold to ready
        next_hold.status = HoldStatus.ready
        next_hold.notified_at = now
        next_hold.expires_at = now + timedelta(
            days=await get_user_hold_expiry(next_hold.user, db)
        )

        # Load user and item for response
        user_result = await db.execute(
            select(User).where(User.id == next_hold.user_id)
        )
        next_user = user_result.scalar_one_or_none()

        item_result = await db.execute(
            select(CatalogItem).where(CatalogItem.id == next_hold.item_id)
        )
        next_item = item_result.scalar_one_or_none()

        next_hold_info = {
            "hold_id": next_hold.id,
            "patron_name": next_user.full_name if next_user else None,
            "item_title": next_item.title if next_item else None,
            "expires_at": next_hold.expires_at,
        }

        # Send notification to next patron
        if next_user and next_item:
            try:
                await _send_hold_ready_notification(next_user, next_item, db)
            except Exception as e:
                logger.warning(
                    f"Failed to send hold ready notification",
                    extra={
                        "user_id": next_user.id,
                        "hold_id": next_hold.id,
                        "error": str(e),
                    },
                )
    else:
        # No more holds - release item back to available
        if hold.item_id:
            item_stmt = (
                update(CatalogItem)
                .where(CatalogItem.id == hold.item_id)
                .values(status="available")
            )
            await db.execute(item_stmt)

    await db.commit()

    # Invalidate cache
    await invalidate_catalog_cache()

    return {
        "ok": True,
        "message": "Hold marked as not picked up",
        "expired_hold_id": hold_id,
        "next_hold_promoted": next_hold_info is not None,
        "next_hold": next_hold_info,
        "staff_user": current_user.email,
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

    for checkout in overdue_checkouts:
        # User is already loaded via selectinload
        user = checkout.user

        if not user:
            continue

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

    try:
        await db.commit()
    except Exception as e:
        await db.rollback()
        logger.error(f"Failed to commit overdue fine batch processing: {e}")
        raise HTTPException(status_code=500, detail="Failed to process overdue fines")

    return {
        "ok": True,
        "message": f"Processed {len(overdue_checkouts)} overdue checkout(s)",
        "checkouts_processed": len(overdue_checkouts),
        "fines_created": fines_created,
        "fines_updated": fines_updated,
        "reading_minutes_added": reading_minutes_added,
        "triggered_by": admin_user.email,
    }


@router.get("/checkin")
async def check_checkin(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Check status for /checkin."""
    return {"status": "ok"}


@router.get("/checkout")
async def check_checkout(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Check status for /checkout."""
    return {"status": "ok"}


@router.get("/holds/process-expired", response_model=JobResponse)
@router.post("/holds/process-expired", response_model=JobResponse)
async def process_expired_holds_endpoint(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Process expired holds for the current user or staff operation."""
    try:
        holds_processed = await process_expired_holds(db)
        await db.commit()

        return JobResponse(
            job_id="process-expired-holds",
            status="completed",
            result={
                "holds_processed": holds_processed,
                "message": f"Successfully processed {holds_processed} expired holds"
            }
        )
    except Exception as e:
        logger.error(f"Error processing expired holds: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to process expired holds"
        )


@router.get("/holds/{hold_id}", response_model=HoldResponse)
async def get_holds__hold_id_(
    hold_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get hold details by ID."""
    result = await db.execute(
        select(Hold, CatalogItem)
        .join(CatalogItem, Hold.item_id == CatalogItem.id)
        .where(Hold.id == hold_id, Hold.user_id == current_user.id)
    )
    row = result.one_or_none()

    if not row:
        raise HTTPException(status_code=404, detail="Hold not found")

    hold, item = row

    # Check if hold has expired and update if needed
    if await check_and_expire_hold(hold, db):
        await db.commit()
        await db.refresh(hold)

    return HoldResponse(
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


@router.get("/jobs/process-expired-holds", response_model=JobResponse)
@router.post("/jobs/process-expired-holds", response_model=JobResponse)
async def job_process_expired_holds(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin_for_jobs),
):
    """Background job to process expired holds."""
    try:
        holds_processed = await process_expired_holds(db)
        await db.commit()

        return JobResponse(
            job_id="process-expired-holds",
            status="completed",
            result={
                "holds_processed": holds_processed,
                "message": f"Job completed: {holds_processed} expired holds processed"
            }
        )
    except Exception as e:
        logger.error(f"Error in process-expired-holds job: {e}")
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to process expired holds job"
        )


@router.get("/jobs/process-overdue-fines", response_model=JobResponse)
@router.post("/jobs/process-overdue-fines", response_model=JobResponse)
async def job_process_overdue_fines(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin_for_jobs),
):
    """Background job to process and create fines for overdue checkouts."""
    try:
        # Get all active and overdue checkouts
        result = await db.execute(
            select(Checkout).where(
                Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue])
            )
        )
        checkouts = result.scalars().all()

        fines_created = 0
        for checkout in checkouts:
            if await check_and_create_overdue_fine(checkout, db):
                fines_created += 1

        await db.commit()

        return JobResponse(
            job_id="process-overdue-fines",
            status="completed",
            result={
                "fines_created": fines_created,
                "checkouts_processed": len(checkouts),
                "message": f"Job completed: {fines_created} overdue fines created for {len(checkouts)} checkouts"
            }
        )
    except Exception as e:
        logger.error(f"Error in process-overdue-fines job: {e}")
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to process overdue fines job"
        )

