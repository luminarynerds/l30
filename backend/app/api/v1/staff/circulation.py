"""
Staff - Circulation Operations API Endpoints

Provides endpoints for:
- Staff checkout/checkin
- Checkout listing
- Override renewal

Uses CheckoutFacadeService to consolidate business logic and eliminate duplicate queries.
"""
import logging
from datetime import datetime, timezone
from decimal import Decimal
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.config import get_settings
from ....core.database import get_db
from ....core.rate_limit import limiter
from ....models.catalog import CatalogItem, ItemStatus
from ....models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ....models.inventory import ItemCopy, ItemCondition
from ....models.user import User
from ....schemas.circulation import CheckoutResponse
from ....services.checkout_facade_service import CheckoutFacadeService
from ....services.lost_item_service import (
    get_lost_item_candidates_count,
    get_overdue_items_for_lost_processing,
    process_lost_items,
)
from ..auth import get_current_user
from ..dependencies import require_staff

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


# =============================================================================
# Bulk Operations Schemas
# =============================================================================


class BulkHoldDeletionRequest(BaseModel):
    """Request to cancel/delete multiple holds at once."""
    hold_ids: list[int] = Field(..., min_items=1, max_items=100)
    reason: str = "Administrative cancellation"
    send_notifications: bool = True


class HoldCancellationResult(BaseModel):
    """Result of individual hold cancellation."""
    hold_id: int
    success: bool
    message: str
    patron_id: int | None = None


class BulkHoldDeletionResponse(BaseModel):
    """Response from bulk hold deletion operation."""
    success: bool
    total_requested: int
    successfully_cancelled: int
    failed_count: int
    results: list[HoldCancellationResult]
    message: str


class BulkItemStatusUpdateRequest(BaseModel):
    """Request to bulk update item status (e.g., weeding, withdrawn)."""
    item_ids: list[int] = Field(..., min_items=1, max_items=100)
    new_status: ItemStatus
    reason: str | None = None
    notes: str | None = None


class ItemStatusUpdateResult(BaseModel):
    """Result of individual item status update."""
    item_id: int
    success: bool
    message: str
    previous_status: str | None = None
    new_status: str | None = None


class BulkItemStatusUpdateResponse(BaseModel):
    """Response from bulk item status update operation."""
    success: bool
    total_requested: int
    successfully_updated: int
    failed_count: int
    results: list[ItemStatusUpdateResult]
    message: str


@router.post("/checkout", response_model=CheckoutResponse, status_code=status.HTTP_201_CREATED)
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
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Internal server error during checkout")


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
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Internal server error during checkin")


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
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Internal server error during checkin")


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
    """
    Get all checkouts with advanced filtering.

    Delegates to CheckoutFacadeService to handle:
    - Query construction with joins
    - Filtering by status, patron, overdue
    - Pagination
    - Total count calculation

    Args:
        patron_id: Optional filter by patron ID
        status: Optional filter by checkout status
        overdue_only: If True, only return overdue checkouts
        limit: Items per page (1-200)
        offset: Pagination offset
        staff_user: Authenticated staff user
        db: Database session

    Returns:
        CheckoutListResponse with checkouts and total_count

    Raises:
        HTTPException: 400 for invalid query parameters
    """
    try:
        logger.info(
            f"List checkouts requested: patron_id={patron_id}, status={status}, "
            f"overdue_only={overdue_only}, limit={limit}, offset={offset}, "
            f"staff_id={staff_user.id}"
        )

        facade_service = CheckoutFacadeService(db)
        result = await facade_service.list_checkouts(
            patron_id=patron_id,
            status=status,
            overdue_only=overdue_only,
            limit=limit,
            offset=offset,
            staff_user=staff_user,
        )

        logger.info(
            f"List checkouts completed: returned {len(result['checkouts'])} of "
            f"{result['total_count']} total"
        )
        return CheckoutListResponse(
            checkouts=result["checkouts"],
            total_count=result["total_count"]
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(
            f"List checkouts failed: patron_id={patron_id}, checkout_status={status}, "
            f"error={str(e)}",
            exc_info=True
        )
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Internal server error listing checkouts")


@router.get("/override-renew/{checkout_id}", response_model=CheckoutResponse)
@router.post("/override-renew/{checkout_id}", response_model=CheckoutResponse)
async def staff_override_renew(
    checkout_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Staff renew checkout bypassing hold restrictions.

    Delegates to CheckoutFacadeService to handle:
    - Checkout validation and status check
    - Patron lookup for loan period
    - Item lookup for response
    - Due date calculation (from current time)
    - Renewal count increment
    - Database mutations

    Args:
        checkout_id: ID of the checkout to renew
        staff_user: Authenticated staff user
        db: Database session

    Returns:
        CheckoutResponse with updated checkout details

    Raises:
        HTTPException: 404 if checkout not found
        HTTPException: 400 if checkout is not active/overdue
    """
    try:
        logger.info(
            f"Staff override renew initiated: checkout_id={checkout_id}, "
            f"staff_id={staff_user.id}"
        )

        facade_service = CheckoutFacadeService(db)
        result = await facade_service.staff_override_renew(
            checkout_id=checkout_id,
            staff_user=staff_user,
        )

        logger.info(
            f"Staff override renew completed: checkout_id={checkout_id}, "
            f"new_due_date={result.due_date}"
        )
        return result

    except HTTPException:
        raise
    except Exception as e:
        logger.error(
            f"Staff override renew failed: checkout_id={checkout_id}, error={str(e)}",
            exc_info=True
        )
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Internal server error during renewal")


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


@router.get("/checkin-barcode")
async def check_checkin_barcode(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Check status for /checkin-barcode."""
    return {"status": "ok"}



@router.get("/checkin/{checkout_id}")
async def get_checkin__checkout_id_(
    checkout_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /checkin/{checkout_id} information."""
    raise HTTPException(
        status_code=501,
        detail="Not implemented: retrieve checkin details for a checkout"
    )



@router.get("/checkout")
async def check_checkout(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Check status for /checkout."""
    return {"status": "ok"}



@router.get("/lost-items/process")
async def get_lost_items_process(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /lost-items/process information."""
    raise HTTPException(
        status_code=501,
        detail="Not implemented: process lost items"
    )


# =============================================================================
# Bulk Circulation Operations
# =============================================================================


@router.post("/holds/bulk-cancel", response_model=BulkHoldDeletionResponse)
@limiter.limit("10/minute")
async def bulk_cancel_holds(
    request: Request,
    cancel_data: BulkHoldDeletionRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Bulk cancel/delete multiple holds at once.

    This operation is useful for:
    - Clearing expired holds in bulk
    - Administrative batch cancellations
    - Cleaning up holds for departed patrons
    - Mass hold management after policy changes

    SECURITY: Rate limited to 10 requests/minute to prevent abuse.
    Maximum 100 holds per request.
    """
    if not cancel_data.hold_ids:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No hold IDs provided"
        )

    results = []
    successfully_cancelled = 0
    failed_count = 0

    for hold_id in cancel_data.hold_ids:
        try:
            # Lock the hold to prevent concurrent modifications
            result = await db.execute(
                select(Hold)
                .where(Hold.id == hold_id)
                .with_for_update()
            )
            hold = result.scalar_one_or_none()

            if not hold:
                failed_count += 1
                results.append(HoldCancellationResult(
                    hold_id=hold_id,
                    success=False,
                    message="Hold not found"
                ))
                continue

            if hold.status not in [HoldStatus.pending, HoldStatus.ready]:
                failed_count += 1
                results.append(HoldCancellationResult(
                    hold_id=hold_id,
                    success=False,
                    message=f"Cannot cancel hold with status {hold.status}"
                ))
                continue

            patron_id = hold.user_id
            was_ready = hold.status == HoldStatus.ready

            # Update hold status
            hold.status = HoldStatus.cancelled

            # Lock all remaining holds for position updates to prevent race conditions
            remaining_holds_result = await db.execute(
                select(Hold)
                .where(
                    Hold.item_id == hold.item_id,
                    Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
                    Hold.position > hold.position,
                )
                .order_by(Hold.position)
                .with_for_update()
            )
            for remaining_hold in remaining_holds_result.scalars().all():
                remaining_hold.position -= 1

            # If hold was ready and this is the first hold, update item status
            if was_ready:
                item_result = await db.execute(
                    select(CatalogItem)
                    .where(CatalogItem.id == hold.item_id)
                    .with_for_update()
                )
                item = item_result.scalar_one_or_none()
                if item:
                    # Check if there are other ready holds
                    next_hold_result = await db.execute(
                        select(Hold).where(
                            Hold.item_id == hold.item_id,
                            Hold.status == HoldStatus.ready,
                            Hold.position == 1
                        )
                    )
                    next_hold = next_hold_result.scalar_one_or_none()
                    if not next_hold:
                        item.status = ItemStatus.available

            successfully_cancelled += 1
            results.append(HoldCancellationResult(
                hold_id=hold_id,
                success=True,
                message="Hold cancelled successfully",
                patron_id=patron_id
            ))

        except Exception as e:
            failed_count += 1
            results.append(HoldCancellationResult(
                hold_id=hold_id,
                success=False,
                message=f"Error: {str(e)}"
            ))

    await db.commit()

    return BulkHoldDeletionResponse(
        success=failed_count == 0,
        total_requested=len(cancel_data.hold_ids),
        successfully_cancelled=successfully_cancelled,
        failed_count=failed_count,
        results=results,
        message=f"Cancelled {successfully_cancelled} hold(s), {failed_count} failed"
    )


@router.post("/items/bulk-status-update", response_model=BulkItemStatusUpdateResponse)
@limiter.limit("10/minute")
async def bulk_update_item_status(
    request: Request,
    update_data: BulkItemStatusUpdateRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Bulk update item status for multiple items at once.

    This operation is useful for:
    - Marking items as weeded
    - Withdrawing items from collection
    - Mass status updates for damaged items
    - Administrative batch item management

    Valid status values: available, checked_out, on_hold, in_transit, lost, damaged,
    lost_by_patron, lost_in_transit, claims_returned, damaged_repairable,
    damaged_withdrawn, in_mending

    SECURITY: Rate limited to 10 requests/minute to prevent abuse.
    Maximum 100 items per request.
    """
    if not update_data.item_ids:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No item IDs provided"
        )

    results = []
    successfully_updated = 0
    failed_count = 0

    for item_id in update_data.item_ids:
        try:
            # Lock the item to prevent concurrent modifications
            result = await db.execute(
                select(CatalogItem)
                .where(CatalogItem.id == item_id)
                .with_for_update()
            )
            item = result.scalar_one_or_none()

            if not item:
                failed_count += 1
                results.append(ItemStatusUpdateResult(
                    item_id=item_id,
                    success=False,
                    message="Item not found"
                ))
                continue

            # Check for invalid status transitions
            previous_status = item.status

            # Validate the new status
            try:
                new_status = ItemStatus(update_data.new_status)
            except ValueError:
                failed_count += 1
                results.append(ItemStatusUpdateResult(
                    item_id=item_id,
                    success=False,
                    message=f"Invalid status: {update_data.new_status}",
                    previous_status=str(previous_status)
                ))
                continue

            # Prevent dangerous transitions
            if item.status == ItemStatus.checked_out and new_status not in [
                ItemStatus.damaged, ItemStatus.lost, ItemStatus.in_mending
            ]:
                failed_count += 1
                results.append(ItemStatusUpdateResult(
                    item_id=item_id,
                    success=False,
                    message="Cannot change status of checked-out item to that state",
                    previous_status=str(previous_status)
                ))
                continue

            # Update the status
            item.status = new_status
            item.updated_at = datetime.now(timezone.utc)

            successfully_updated += 1
            results.append(ItemStatusUpdateResult(
                item_id=item_id,
                success=True,
                message=f"Status updated successfully",
                previous_status=str(previous_status),
                new_status=str(new_status)
            ))

        except Exception as e:
            failed_count += 1
            results.append(ItemStatusUpdateResult(
                item_id=item_id,
                success=False,
                message=f"Error: {str(e)}"
            ))

    await db.commit()

    return BulkItemStatusUpdateResponse(
        success=failed_count == 0,
        total_requested=len(update_data.item_ids),
        successfully_updated=successfully_updated,
        failed_count=failed_count,
        results=results,
        message=f"Updated {successfully_updated} item(s), {failed_count} failed"
    )

