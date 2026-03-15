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


@router.post("/{event_id}/reviews", response_model=EventReviewResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("10/minute")
async def submit_event_review(
    request: Request,
    event_id: int,
    review: EventReviewCreate,
    db: AsyncSession = Depends(get_db),
):
    """
    Submit a review for a past event.
    Only allows reviews from people who registered (confirmed) for the event.

    Reviews are automatically analyzed for:
    - Spam/advertising
    - Hate speech
    - Excessive caps/punctuation
    - Suspicious patterns
    - Off-topic content
    - Duplicates

    Flagged reviews (score > 70) are queued for staff review.
    """
    # Check event exists
    event = await get_or_404(db, Event, event_id, "Event not found")

    # Check event has ended
    now = datetime.now(timezone.utc)
    if event.start_time > now:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot review an event that hasn't happened yet"
        )

    # Normalize email
    normalized_email = normalize_email(review.patron_email)

    # Check user attended the event (had a confirmed registration)
    reg_result = await db.execute(
        select(EventRegistration)
        .where(EventRegistration.event_id == event_id)
        .where(func.lower(EventRegistration.patron_email) == normalized_email)
        .where(EventRegistration.status == RegistrationStatus.CONFIRMED.value)
    )
    registration = reg_result.scalar_one_or_none()
    if not registration:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You must have attended this event to leave a review"
        )

    # Check for existing review
    existing_review = await db.execute(
        select(EventReview)
        .where(EventReview.event_id == event_id)
        .where(func.lower(EventReview.patron_email) == normalized_email)
    )
    if existing_review.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You have already reviewed this event"
        )

    # Create review
    new_review = EventReview(
        event_id=event_id,
        patron_email=normalized_email,
        rating=review.rating,
        comment=review.comment,
    )
    db.add(new_review)
    await db.commit()
    await db.refresh(new_review)

    # Run content flagging analysis if comment exists
    if review.comment:
        try:
            from ...services.content_flagging_service import ContentFlaggingService

            analysis_result = await ContentFlaggingService.analyze_review(
                db=db,
                text=review.comment,
                user_email=normalized_email,
                review_id=new_review.id,
                review_type="event_review"
            )

            # Save flags to database
            if analysis_result.should_flag:
                await ContentFlaggingService.save_flags(
                    db=db,
                    review_id=new_review.id,
                    review_type="event_review",
                    analysis_result=analysis_result
                )

                logger.info(
                    f"Event review flagged for moderation: event={event_id}, "
                    f"score={analysis_result.overall_score}, review_id={new_review.id}"
                )
        except Exception as e:
            # Log error but don't fail the review submission
            logger.error(f"Error running content flagging for review {new_review.id}: {e}")

    logger.info(f"Event review submitted: event={event_id}, rating={review.rating}")

    return new_review


@router.get("/{event_id}/reviews", response_model=PaginatedResponse[EventReviewResponse])
@limiter.limit("60/minute")
async def get_event_reviews(
    request: Request,
    event_id: int,
    pagination: PaginationParams = Depends(),
    db: AsyncSession = Depends(get_db),
):
    """Get all approved reviews for an event. Only shows approved reviews to patrons."""
    # Check event exists
    await get_or_404(db, Event, event_id, "Event not found")

    # Base filters for approved, non-removed reviews
    base_filters = [
        EventReview.event_id == event_id,
        EventReview.moderation_status == ReviewModerationStatus.APPROVED.value,
        EventReview.is_removed == 0,
    ]

    # Count query
    count_result = await db.execute(
        select(func.count(EventReview.id)).where(*base_filters)
    )
    total = count_result.scalar() or 0

    # Data query
    reviews_result = await db.execute(
        select(EventReview)
        .where(*base_filters)
        .order_by(EventReview.created_at.desc())
        .offset(pagination.offset)
        .limit(pagination.limit)
    )
    reviews = reviews_result.scalars().all()

    total_pages = calculate_total_pages(total, pagination.page_size)
    return PaginatedResponse(
        data=[EventReviewResponse.model_validate(r) for r in reviews],
        pagination=PaginationInfo(
            page=pagination.page,
            per_page=pagination.page_size,
            total=total,
            total_pages=total_pages,
            has_next=pagination.page < total_pages,
            has_previous=pagination.page > 1,
        ),
    )


@router.get("/{event_id}/reviews/summary", response_model=EventReviewSummary)
@limiter.limit("60/minute")
async def get_event_review_summary(
    request: Request,
    event_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get review summary (average rating, distribution) for an event. Only counts approved reviews."""
    # Check event exists
    await get_or_404(db, Event, event_id, "Event not found")

    # Get average rating and total count (only approved, non-removed reviews)
    stats_result = await db.execute(
        select(
            func.avg(EventReview.rating),
            func.count(EventReview.id)
        )
        .where(EventReview.event_id == event_id)
        .where(EventReview.moderation_status == ReviewModerationStatus.APPROVED.value)
        .where(EventReview.is_removed == 0)
    )
    stats_row = stats_result.one()
    average_rating = round(float(stats_row[0]), 1) if stats_row[0] else None
    total_reviews = stats_row[1] or 0

    # Get rating distribution (only approved, non-removed reviews)
    distribution_result = await db.execute(
        select(EventReview.rating, func.count(EventReview.id))
        .where(EventReview.event_id == event_id)
        .where(EventReview.moderation_status == ReviewModerationStatus.APPROVED.value)
        .where(EventReview.is_removed == 0)
        .group_by(EventReview.rating)
    )
    rating_distribution = {i: 0 for i in range(1, 6)}
    for row in distribution_result.all():
        rating_distribution[row[0]] = row[1]

    return EventReviewSummary(
        event_id=event_id,
        average_rating=average_rating,
        total_reviews=total_reviews,
        rating_distribution=rating_distribution,
    )


