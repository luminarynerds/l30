"""
Staff - Circulation Operations API Endpoints

Provides endpoints for:
- Staff checkout/checkin
- Checkout listing
- Override renewal
"""
import logging
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.authorization import get_checkout_duration, get_checkout_limit, get_user_role_settings
from ...core.cache import invalidate_catalog_cache
from ...core.config import get_settings
from ...core.database import get_db
from ...core.email import send_hold_ready_notification
from ...models.catalog import CatalogItem, ItemStatus
from ...models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ...models.user import User
from ...schemas.circulation import CheckoutResponse
from ...services.lost_item_service import (
    get_lost_item_candidates_count,
    get_overdue_items_for_lost_processing,
    process_lost_items,
)
from .auth import get_current_user
from .circulation import check_and_create_overdue_fine, process_expired_holds
from .dependencies import require_staff

settings = get_settings()
logger = logging.getLogger(__name__)

router = APIRouter(prefix="/staff", tags=["staff-circulation"])

LOAN_PERIOD_DAYS = 21
HOLD_EXPIRY_DAYS = 7


def utc_now() -> datetime:
    """Get current UTC time as timezone-aware datetime."""
    return datetime.now(timezone.utc)


async def get_user_hold_expiry(user: User, db: AsyncSession) -> int:
    """Get hold expiry in days for a user based on their role."""
    settings = await get_user_role_settings(user, db)
    return settings.hold_duration_days if settings else HOLD_EXPIRY_DAYS


async def notify_hold_ready(
    hold: Hold,
    item: CatalogItem,
    db: AsyncSession,
) -> bool:
    """Send notification to patron when their hold becomes ready.

    Args:
        hold: The Hold object that is now ready
        item: The CatalogItem that is being held
        db: Database session to fetch patron info

    Returns:
        True if notification was sent successfully, False otherwise
    """
    # Fetch the patron who placed the hold
    patron_result = await db.execute(select(User).where(User.id == hold.user_id))
    patron = patron_result.scalar_one_or_none()

    if not patron or not patron.email:
        return False

    # Format expiration date for display
    expires_at_formatted = hold.expires_at.strftime("%B %d, %Y") if hold.expires_at else "7 days from now"

    try:
        return await send_hold_ready_notification(
            to_email=patron.email,
            first_name=patron.first_name,
            book_title=item.title,
            book_author=item.author,
            pickup_location=item.location,
            expires_at=expires_at_formatted,
        )
    except Exception as e:
        # Log the error but don't fail the check-in operation
        logger.error(f"Failed to send hold ready notification: {e}", exc_info=True)
        return False


class StaffCheckout(BaseModel):
    patron_id: int
    barcode: str


class StaffCheckin(BaseModel):
    barcode: str


class CheckoutListResponse(BaseModel):
    checkouts: list[CheckoutResponse]
    total_count: int


@router.post("/checkout", response_model=CheckoutResponse)
async def staff_checkout(
    checkout_data: StaffCheckout,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff checkout an item FOR a patron."""
    patron_result = await db.execute(
        select(User).where(User.id == checkout_data.patron_id)
    )
    patron = patron_result.scalar_one_or_none()

    if not patron:
        raise HTTPException(status_code=404, detail="Patron not found")
    if not patron.is_active:
        raise HTTPException(status_code=400, detail="Patron account is blocked")

    # Check patron checkout limit based on role settings
    # Use SELECT FOR UPDATE to prevent TOCTOU race where concurrent checkouts
    # could exceed the limit
    max_checkouts = await get_checkout_limit(patron, db)
    current_count_result = await db.execute(
        select(func.count())
        .select_from(Checkout)
        .where(
            Checkout.user_id == patron.id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
        .with_for_update()
    )
    current_count = current_count_result.scalar() or 0
    if current_count >= max_checkouts:
        raise HTTPException(
            status_code=400,
            detail=f"Patron checkout limit reached ({current_count}/{max_checkouts}). Return some items first.",
        )

    # Use FOR UPDATE to prevent race conditions where two staff checkout same item
    item_result = await db.execute(
        select(CatalogItem)
        .where(CatalogItem.barcode == checkout_data.barcode)
        .with_for_update()
    )
    item = item_result.scalar_one_or_none()

    if not item:
        raise HTTPException(status_code=404, detail="Item not found with that barcode")

    # Process any expired holds on this item first
    await process_expired_holds(db, item_id=item.id)

    if item.status == ItemStatus.on_hold:
        hold_result = await db.execute(
            select(Hold).where(
                Hold.item_id == item.id,
                Hold.user_id == checkout_data.patron_id,
                Hold.status == HoldStatus.ready,
            )
        )
        ready_hold = hold_result.scalar_one_or_none()
        if ready_hold:
            ready_hold.status = HoldStatus.fulfilled
        else:
            raise HTTPException(
                status_code=400, detail="Item is on hold for another patron"
            )
    elif item.status != ItemStatus.available:
        raise HTTPException(
            status_code=400,
            detail=f"Item is not available for checkout (status: {item.status})",
        )

    existing = await db.execute(
        select(Checkout).where(
            Checkout.user_id == checkout_data.patron_id,
            Checkout.item_id == item.id,
            Checkout.status == CheckoutStatus.active,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=400, detail="Patron already has this item checked out"
        )

    loan_period = await get_checkout_duration(patron, db)
    due_date = utc_now() + timedelta(days=loan_period)
    checkout = Checkout(
        user_id=checkout_data.patron_id,
        item_id=item.id,
        due_date=due_date,
        status=CheckoutStatus.active,
    )
    db.add(checkout)

    item.status = ItemStatus.checked_out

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
        item_title=item.title,
        item_author=item.author,
    )


@router.post("/checkin/{checkout_id}", response_model=CheckoutResponse)
async def staff_checkin(
    checkout_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff check-in any item."""
    result = await db.execute(select(Checkout).where(Checkout.id == checkout_id))
    checkout = result.scalar_one_or_none()

    if not checkout:
        raise HTTPException(status_code=404, detail="Checkout not found")

    if checkout.status not in [CheckoutStatus.active, CheckoutStatus.overdue]:
        raise HTTPException(status_code=400, detail="This checkout is not active")

    item_result = await db.execute(
        select(CatalogItem).where(CatalogItem.id == checkout.item_id)
    )
    item = item_result.scalar_one_or_none()

    checkout.status = CheckoutStatus.returned
    checkout.returned_at = utc_now()

    # Process any expired holds first
    await process_expired_holds(db, item_id=checkout.item_id)

    hold_result = await db.execute(
        select(Hold)
        .where(Hold.item_id == checkout.item_id, Hold.status == HoldStatus.pending)
        .order_by(Hold.position)
    )
    next_hold = hold_result.scalar_one_or_none()

    if next_hold:
        item.status = ItemStatus.on_hold
        next_hold.status = HoldStatus.ready
        next_hold.notified_at = utc_now()
        # Fetch user for hold expiry calculation
        hold_user_result = await db.execute(select(User).where(User.id == next_hold.user_id))
        hold_user = hold_user_result.scalar_one_or_none()
        hold_expiry = await get_user_hold_expiry(hold_user, db) if hold_user else HOLD_EXPIRY_DAYS
        next_hold.expires_at = utc_now() + timedelta(days=hold_expiry)
    else:
        item.status = ItemStatus.available

    await db.commit()
    await db.refresh(checkout)

    # Invalidate catalog cache since item status changed
    await invalidate_catalog_cache()

    # Send notification to patron if a hold became ready
    if next_hold and item:
        await notify_hold_ready(next_hold, item, db)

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


@router.post("/checkin-barcode")
async def staff_checkin_barcode(
    checkin_data: StaffCheckin,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff check-in item by barcode."""
    item_result = await db.execute(
        select(CatalogItem).where(CatalogItem.barcode == checkin_data.barcode)
    )
    item = item_result.scalar_one_or_none()

    if not item:
        raise HTTPException(status_code=404, detail="Item not found with that barcode")

    checkout_result = await db.execute(
        select(Checkout).where(
            Checkout.item_id == item.id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
    )
    checkout = checkout_result.scalar_one_or_none()

    if not checkout:
        raise HTTPException(
            status_code=404, detail="No active checkout found for this item"
        )

    # Check and create overdue fine before marking as returned
    # (must be done while status is still active/overdue)
    await check_and_create_overdue_fine(checkout, db)

    checkout.status = CheckoutStatus.returned
    checkout.returned_at = utc_now()

    # Process any expired holds first
    await process_expired_holds(db, item_id=item.id)

    hold_result = await db.execute(
        select(Hold)
        .where(Hold.item_id == item.id, Hold.status == HoldStatus.pending)
        .order_by(Hold.position)
    )
    next_hold = hold_result.scalar_one_or_none()

    if next_hold:
        item.status = ItemStatus.on_hold
        next_hold.status = HoldStatus.ready
        next_hold.notified_at = utc_now()
        # Fetch user for hold expiry calculation
        hold_user_result = await db.execute(select(User).where(User.id == next_hold.user_id))
        hold_user = hold_user_result.scalar_one_or_none()
        hold_expiry = await get_user_hold_expiry(hold_user, db) if hold_user else HOLD_EXPIRY_DAYS
        next_hold.expires_at = utc_now() + timedelta(days=hold_expiry)
    else:
        item.status = ItemStatus.available

    await db.commit()
    await db.refresh(checkout)

    # Invalidate catalog cache since item status changed
    await invalidate_catalog_cache()

    # Send notification to patron if a hold became ready
    if next_hold:
        await notify_hold_ready(next_hold, item, db)

    return {
        "message": "Item checked in successfully",
        "checkout": CheckoutResponse(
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
        ),
    }


@router.get("/checkouts", response_model=CheckoutListResponse)
async def list_all_checkouts(
    patron_id: Optional[int] = Query(None, description="Filter by patron ID"),
    status: Optional[CheckoutStatus] = Query(None, description="Filter by status"),
    overdue_only: bool = Query(False, description="Show only overdue checkouts"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get all active checkouts with filters."""
    query = (
        select(Checkout, CatalogItem, User)
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .join(User, Checkout.user_id == User.id)
    )
    count_query = select(func.count(Checkout.id))

    if status:
        query = query.where(Checkout.status == status)
        count_query = count_query.where(Checkout.status == status)
    else:
        query = query.where(
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue])
        )
        count_query = count_query.where(
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue])
        )

    if patron_id:
        query = query.where(Checkout.user_id == patron_id)
        count_query = count_query.where(Checkout.user_id == patron_id)

    if overdue_only:
        now = utc_now()
        query = query.where(Checkout.due_date < now)
        count_query = count_query.where(Checkout.due_date < now)

    total_result = await db.execute(count_query)
    total_count = total_result.scalar() or 0

    result = await db.execute(
        query.order_by(Checkout.due_date).offset(offset).limit(limit)
    )
    rows = result.all()

    checkouts = [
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
        for checkout, item, user in rows
    ]

    return CheckoutListResponse(checkouts=checkouts, total_count=total_count)


@router.post("/override-renew/{checkout_id}", response_model=CheckoutResponse)
async def staff_override_renew(
    checkout_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff can renew a checkout even if there are holds on the item."""
    result = await db.execute(select(Checkout).where(Checkout.id == checkout_id))
    checkout = result.scalar_one_or_none()

    if not checkout:
        raise HTTPException(status_code=404, detail="Checkout not found")

    if checkout.status not in [CheckoutStatus.active, CheckoutStatus.overdue]:
        raise HTTPException(
            status_code=400, detail="Only active checkouts can be renewed"
        )

    patron_result = await db.execute(select(User).where(User.id == checkout.user_id))
    patron = patron_result.scalar_one_or_none()

    loan_period = await get_checkout_duration(patron, db) if patron else LOAN_PERIOD_DAYS

    item_result = await db.execute(
        select(CatalogItem).where(CatalogItem.id == checkout.item_id)
    )
    item = item_result.scalar_one_or_none()

    # Calculate new due date from NOW (not old due date) to handle overdue renewals correctly
    checkout.due_date = utc_now() + timedelta(days=loan_period)
    checkout.renewal_count += 1
    checkout.status = CheckoutStatus.active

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


# ============================================================================
# Lost Item Detection Endpoints
# ============================================================================


class LostItemCandidateResponse(BaseModel):
    """Response for a single lost item candidate."""
    checkout_id: int
    item_id: int
    item_title: str
    item_author: Optional[str]
    patron_id: int
    patron_name: str
    patron_email: Optional[str]
    days_overdue: int
    due_date: datetime


class LostItemPreviewResponse(BaseModel):
    """Preview of items that would be marked as lost."""
    candidate_count: int
    threshold_days: int
    default_replacement_cost: Decimal
    candidates: List[LostItemCandidateResponse]


class LostItemResultResponse(BaseModel):
    """Result of processing a single lost item."""
    checkout_id: int
    item_id: int
    item_title: str
    patron_id: int
    patron_name: str
    patron_email: Optional[str]
    days_overdue: int
    fine_amount: Decimal
    fine_id: int
    notification_sent: bool


class LostItemProcessingResponse(BaseModel):
    """Response from lost item processing operation."""
    processed_count: int
    total_fines_amount: Decimal
    notifications_sent: int
    notifications_failed: int
    items: List[LostItemResultResponse]
    errors: List[str]


class LostItemProcessRequest(BaseModel):
    """Request parameters for lost item processing."""
    threshold_days: Optional[int] = Field(
        None,
        description="Number of days overdue before marking as lost. Uses configured default if not specified.",
        ge=1,
        le=365,
    )
    replacement_cost: Optional[Decimal] = Field(
        None,
        description="Override replacement cost. Uses configured default if not specified.",
        gt=0,
    )
    send_notifications: bool = Field(
        True,
        description="Whether to send email notifications to patrons",
    )
    dry_run: bool = Field(
        False,
        description="If true, show what would happen without making changes",
    )


@router.get("/lost-items/preview", response_model=LostItemPreviewResponse)
async def preview_lost_items(
    threshold_days: Optional[int] = Query(
        None,
        description="Number of days overdue before marking as lost",
        ge=1,
        le=365,
    ),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Preview items that would be marked as lost.

    Shows all items that are overdue beyond the threshold days without
    actually making any changes. Use this to review before processing.
    """
    if threshold_days is None:
        threshold_days = settings.lost_item_threshold_days

    overdue_items = await get_overdue_items_for_lost_processing(db, threshold_days)

    candidates = []
    now = datetime.now(timezone.utc)

    for checkout, item, patron in overdue_items:
        if checkout.due_date.tzinfo:
            now = datetime.now(checkout.due_date.tzinfo)
        days_overdue = (now - checkout.due_date).days

        candidates.append(
            LostItemCandidateResponse(
                checkout_id=checkout.id,
                item_id=item.id,
                item_title=item.title,
                item_author=item.author,
                patron_id=patron.id,
                patron_name=f"{patron.first_name} {patron.last_name}",
                patron_email=patron.email,
                days_overdue=days_overdue,
                due_date=checkout.due_date,
            )
        )

    return LostItemPreviewResponse(
        candidate_count=len(candidates),
        threshold_days=threshold_days,
        default_replacement_cost=Decimal(str(settings.lost_item_default_replacement_cost)),
        candidates=candidates,
    )


@router.get("/lost-items/count")
async def get_lost_items_count(
    threshold_days: Optional[int] = Query(
        None,
        description="Number of days overdue before marking as lost",
        ge=1,
        le=365,
    ),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get the count of items that would be marked as lost.

    Quick check to see how many items are overdue beyond the threshold.
    """
    count = await get_lost_item_candidates_count(db, threshold_days)
    threshold = threshold_days or settings.lost_item_threshold_days

    return {
        "count": count,
        "threshold_days": threshold,
    }


@router.post("/lost-items/process", response_model=LostItemProcessingResponse)
async def process_lost_items_endpoint(
    request: LostItemProcessRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Process overdue items and mark them as lost.

    This endpoint:
    - Updates checkout status to "lost"
    - Updates catalog item status to "lost"
    - Creates a "lost item" fine for each patron (replacement cost)
    - Optionally sends email notifications to patrons

    Use dry_run=true to preview changes without actually making them.
    """
    report = await process_lost_items(
        db=db,
        threshold_days=request.threshold_days,
        replacement_cost=request.replacement_cost,
        send_notifications=request.send_notifications,
        dry_run=request.dry_run,
    )

    return LostItemProcessingResponse(
        processed_count=report.processed_count,
        total_fines_amount=report.total_fines_amount,
        notifications_sent=report.notifications_sent,
        notifications_failed=report.notifications_failed,
        items=[
            LostItemResultResponse(
                checkout_id=item.checkout_id,
                item_id=item.item_id,
                item_title=item.item_title,
                patron_id=item.patron_id,
                patron_name=item.patron_name,
                patron_email=item.patron_email,
                days_overdue=item.days_overdue,
                fine_amount=item.fine_amount,
                fine_id=item.fine_id,
                notification_sent=item.notification_sent,
            )
            for item in report.items
        ],
        errors=report.errors,
    )


@router.get("/lost-items/settings")
async def get_lost_item_settings(
    staff_user: User = Depends(require_staff),
):
    """
    Get the current lost item detection settings.

    Returns the configured threshold days and default replacement cost.
    """
    return {
        "threshold_days": settings.lost_item_threshold_days,
        "default_replacement_cost": settings.lost_item_default_replacement_cost,
    }
