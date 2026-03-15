import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.pagination import PaginationParams, calculate_total_pages
from ....core.exceptions import InternalServerError
from ....core.error_codes import ErrorCode
from ....core.shortcuts import get_or_404
from ....core.rate_limit import limiter
from ....models.event import Event
from ....models.event_registration import EventRegistration, RegistrationStatus
from ....models.event_review import EventReview, ReviewModerationStatus
from ....models.user import User, UserRole
from ....schemas.common import PaginatedResponse, PaginationInfo
from ....schemas.event import *
from ....schemas.event_registration import *
from ....schemas.event_review import *
from ..auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter()

# ============================================================================


@router.get("/moderation/queue", response_model=PaginatedResponse[ReviewModerationQueue])
async def get_moderation_queue(
    pagination: PaginationParams = Depends(),
    status_filter: str = Query("PENDING", description="Filter by status: PENDING, APPROVED, REJECTED"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """
    Get moderation queue for staff to review pending reviews.
    Requires staff or admin role.
    """
    # Build base count query
    count_query = select(func.count(EventReview.id)).join(
        Event, EventReview.event_id == Event.id
    )

    # Build base data query
    query = select(EventReview, Event.title).join(
        Event, EventReview.event_id == Event.id
    )

    # Filter by status
    if status_filter in ["PENDING", "APPROVED", "REJECTED"]:
        query = query.where(EventReview.moderation_status == status_filter)
        count_query = count_query.where(EventReview.moderation_status == status_filter)

    # Count
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Order by created_at descending (newest first)
    query = query.order_by(EventReview.created_at.desc()).offset(pagination.offset).limit(pagination.limit)

    result = await db.execute(query)
    rows = result.all()

    # Convert rows to ReviewModerationQueue responses
    items = []
    for review, event_title in rows:
        items.append(ReviewModerationQueue(
            id=review.id,
            event_id=review.event_id,
            event_title=event_title,
            patron_email=review.patron_email,
            rating=review.rating,
            comment=review.comment,
            created_at=review.created_at,
            moderation_status=review.moderation_status
        ))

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


@router.get("/reviews/{review_id}/moderate", response_model=EventReviewDetailResponse)
@router.post("/reviews/{review_id}/moderate", response_model=EventReviewDetailResponse)
async def moderate_review(
    review_id: int,
    action: ReviewModerationAction,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """
    Perform moderation action on a review (approve/reject/remove).
    Requires staff or admin role.

    Actions:
    - approve: Approve the review for display
    - reject: Reject the review (don't display, but keep record)
    - remove: Remove inappropriate content (set is_removed flag)
    """
    # Get the review
    review = await get_or_404(db, EventReview, review_id, "Review not found")

    now = datetime.now(timezone.utc)
    action_lower = action.action.lower()

    if action_lower == "approve":
        review.moderation_status = ReviewModerationStatus.APPROVED.value
        review.moderated_by = current_user.email
        review.moderated_at = now
        review.moderation_reason = action.reason
        logger.info(f"Review {review_id} approved by {current_user.email}")

    elif action_lower == "reject":
        review.moderation_status = ReviewModerationStatus.REJECTED.value
        review.moderated_by = current_user.email
        review.moderated_at = now
        review.moderation_reason = action.reason
        logger.info(f"Review {review_id} rejected by {current_user.email}: {action.reason}")

    elif action_lower == "remove":
        review.is_removed = 1
        review.removed_by = current_user.email
        review.removed_at = now
        review.removal_reason = action.reason
        logger.warning(f"Review {review_id} removed by {current_user.email}: {action.reason}")

    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid action. Must be 'approve', 'reject', or 'remove'"
        )

    await db.commit()
    await db.refresh(review)

    return EventReviewDetailResponse.model_validate(review)


@router.get("/reviews/{review_id}/edit", response_model=EventReviewDetailResponse)
@router.patch("/reviews/{review_id}/edit", response_model=EventReviewDetailResponse)
async def edit_review_by_staff(
    review_id: int,
    edit: EventReviewEditRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """
    Edit a review comment as part of moderation workflow.
    This action approves the review after edits unless removed separately.
    """
    review = await get_or_404(db, EventReview, review_id, "Review not found")

    now = datetime.now(timezone.utc)

    review.comment = edit.comment
    review.moderation_status = ReviewModerationStatus.APPROVED.value
    review.moderated_by = current_user.email
    review.moderated_at = now
    if edit.reason:
        review.moderation_reason = f"Edited by staff: {edit.reason}"
    else:
        review.moderation_reason = "Edited by staff"

    review.is_removed = 0
    review.removal_reason = None
    review.removed_by = None
    review.removed_at = None

    await db.commit()
    await db.refresh(review)

    logger.info(f"Review {review_id} edited by {current_user.email}")

    return EventReviewDetailResponse.model_validate(review)


@router.get("/reviews/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
@router.delete("/reviews/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_review_by_staff(
    review_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """
    Permanently delete a review. Requires staff or admin role.
    Use moderate endpoint with 'remove' action to flag as removed instead.
    """
    # Get the review
    review = await get_or_404(db, EventReview, review_id, "Review not found")

    await db.delete(review)
    await db.commit()

    logger.warning(f"Review {review_id} permanently deleted by {current_user.email}")

    return {"message": "Review deleted successfully"}


@router.get("/reviews/stats", response_model=dict)
async def get_moderation_stats(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """
    Get moderation statistics for staff dashboard.
    Requires staff or admin role.
    """
    # Count reviews by status
    stats_result = await db.execute(
        select(
            EventReview.moderation_status,
            func.count(EventReview.id)
        )
        .group_by(EventReview.moderation_status)
    )
    stats = {}
    for mod_status, count in stats_result.all():
        stats[mod_status] = count

    # Count removed reviews
    removed_result = await db.execute(
        select(func.count(EventReview.id))
        .where(EventReview.is_removed == 1)
    )
    removed_count = removed_result.scalar() or 0

    return {
        "by_status": stats,
        "removed_count": removed_count,
        "total": sum(stats.values()),
        "pending": stats.get("PENDING", 0),
        "approved": stats.get("APPROVED", 0),
        "rejected": stats.get("REJECTED", 0),
    }
