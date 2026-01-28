"""
Staff - Circulation Operations API Endpoints

Provides endpoints for:
- Staff checkout/checkin
- Checkout listing
- Override renewal

Uses CheckoutFacadeService to consolidate business logic and eliminate duplicate queries.
"""
import logging
from decimal import Decimal
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.config import get_settings
from ...core.database import get_db
from ...models.circulation import CheckoutStatus
from ...models.user import User
from ...schemas.circulation import CheckoutResponse
from ...services.checkout_facade_service import CheckoutFacadeService
from ...services.lost_item_service import (
    get_lost_item_candidates_count,
    get_overdue_items_for_lost_processing,
    process_lost_items,
)
from .auth import get_current_user
from .dependencies import require_staff

settings = get_settings()
logger = logging.getLogger(__name__)

router = APIRouter(prefix="/staff", tags=["staff-circulation"])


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
    """
    Staff checkout an item FOR a patron.

    Delegates to CheckoutFacadeService to handle:
    - Patron validation and status check
    - Item lookup by barcode
    - Checkout limit validation
    - Hold processing
    - Database mutations
    - Cache invalidation

    Args:
        checkout_data: Contains patron_id and item barcode
        staff_user: Authenticated staff user
        db: Database session

    Returns:
        CheckoutResponse with checkout details

    Raises:
        HTTPException: 404 if patron or item not found
        HTTPException: 400 if patron is blocked, item unavailable, or checkout fails
    """
    try:
        logger.info(
            f"Staff checkout initiated: patron_id={checkout_data.patron_id}, "
            f"barcode={checkout_data.barcode}, staff_id={staff_user.id}"
        )

        facade_service = CheckoutFacadeService(db)
        result = await facade_service.staff_checkout(
            patron_id=checkout_data.patron_id,
            barcode=checkout_data.barcode,
            staff_user=staff_user,
        )

        logger.info(
            f"Staff checkout completed: checkout_id={result.id}, "
            f"patron_id={checkout_data.patron_id}"
        )
        return result

    except HTTPException:
        raise
    except Exception as e:
        logger.error(
            f"Staff checkout failed: patron_id={checkout_data.patron_id}, "
            f"barcode={checkout_data.barcode}, error={str(e)}",
            exc_info=True
        )
        raise HTTPException(status_code=500, detail="Internal server error during checkout")


@router.post("/checkin/{checkout_id}", response_model=CheckoutResponse)
async def staff_checkin(
    checkout_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Staff check-in any item by checkout ID.

    Delegates to CheckoutFacadeService to handle:
    - Checkout validation
    - Item lookup
    - Hold processing and expiry
    - Notification sending
    - Database mutations
    - Cache invalidation

    Args:
        checkout_id: ID of the checkout to return
        staff_user: Authenticated staff user
        db: Database session

    Returns:
        CheckoutResponse with updated checkout details

    Raises:
        HTTPException: 404 if checkout not found
        HTTPException: 400 if checkout is not in active/overdue status
    """
    try:
        logger.info(
            f"Staff checkin initiated: checkout_id={checkout_id}, staff_id={staff_user.id}"
        )

        facade_service = CheckoutFacadeService(db)
        result = await facade_service.staff_checkin(
            checkout_id=checkout_id,
            staff_user=staff_user,
        )

        logger.info(
            f"Staff checkin completed: checkout_id={checkout_id}, "
            f"patron_id={result['checkout'].user_id}"
        )
        return result["checkout"]

    except HTTPException:
        raise
    except Exception as e:
        logger.error(
            f"Staff checkin failed: checkout_id={checkout_id}, error={str(e)}",
            exc_info=True
        )
        raise HTTPException(status_code=500, detail="Internal server error during checkin")


@router.post("/checkin-barcode")
async def staff_checkin_barcode(
    checkin_data: StaffCheckin,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Staff check-in item by barcode.

    Delegates to CheckoutFacadeService to handle:
    - Item lookup by barcode
    - Active checkout retrieval
    - Overdue fine creation
    - Hold processing and expiry
    - Notification sending
    - Database mutations
    - Cache invalidation

    Args:
        checkin_data: Contains item barcode
        staff_user: Authenticated staff user
        db: Database session

    Returns:
        Dictionary with message and CheckoutResponse

    Raises:
        HTTPException: 404 if item or checkout not found
    """
    try:
        logger.info(
            f"Staff checkin by barcode initiated: barcode={checkin_data.barcode}, "
            f"staff_id={staff_user.id}"
        )

        facade_service = CheckoutFacadeService(db)
        result = await facade_service.staff_checkin_barcode(
            barcode=checkin_data.barcode,
            staff_user=staff_user,
        )

        logger.info(
            f"Staff checkin by barcode completed: barcode={checkin_data.barcode}, "
            f"checkout_id={result['checkout'].id}"
        )
        return result

    except HTTPException:
        raise
    except Exception as e:
        logger.error(
            f"Staff checkin by barcode failed: barcode={checkin_data.barcode}, "
            f"error={str(e)}",
            exc_info=True
        )
        raise HTTPException(status_code=500, detail="Internal server error during checkin")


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
