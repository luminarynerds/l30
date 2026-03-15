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

                                           RegistrationListResponse,
                                           RegistrationResponse)
from ...schemas.event_review import (EventReviewCreate, EventReviewResponse,
                                     EventReviewSummary, EventReviewDetailResponse,
                                     ReviewModerationAction, ReviewModerationQueue,
                                     EventReviewEditRequest)
from .auth import get_current_user

router = APIRouter(prefix="/events", tags=["events"])


async def require_staff_role(current_user: User = Depends(get_current_user)) -> User:
    """Dependency that requires the user to have staff or admin role."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Staff or admin role required"
        )
    return current_user


def normalize_email(email: str) -> str:
    """Normalize email to lowercase for consistent comparison."""
    return email.lower().strip()


@router.get("/tags", response_model=list[str])
@limiter.limit("60/minute")
async def list_event_tags(
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """Get all unique tags used across published events."""
    # Get all unique tags from published events using PostgreSQL unnest
    result = await db.execute(
        select(func.unnest(Event.tags))
        .where(Event.is_published == True)
        .where(Event.tags.isnot(None))
        .distinct()
    )
    tags = [row[0] for row in result.all() if row[0]]
    return sorted(tags)


@router.get("/categories", response_model=list[str])
@limiter.limit("60/minute")
async def list_event_categories(
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """Get all unique categories used across published events."""
    result = await db.execute(
        select(Event.category)
        .where(Event.is_published == True)
        .where(Event.category.isnot(None))
        .distinct()
    )
    categories = [row[0] for row in result.all() if row[0]]
    return sorted(categories)


@router.get("/audiences", response_model=list[str])
@limiter.limit("60/minute")
async def list_event_audiences(
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """Get all unique audiences used across published events."""
    result = await db.execute(
        select(Event.audience)
        .where(Event.is_published == True)
        .where(Event.audience.isnot(None))
        .distinct()
    )
    audiences = [row[0] for row in result.all() if row[0]]
    return sorted(audiences)


@router.get("", response_model=PaginatedResponse[EventWithStats])
@limiter.limit("60/minute")
async def list_events(
    request: Request,
    upcoming: bool = Query(True, description="Only show upcoming events"),
    category: str | None = Query(None),
    audience: str | None = Query(None),
    tag: str | None = Query(None, description="Filter by tag"),
    featured_only: bool = Query(False, description="Only show featured events"),
    series_id: str | None = Query(None, description="Filter by series ID"),
    search: str | None = Query(None, description="Search in title and description"),
    pagination: PaginationParams = Depends(),
    db: AsyncSession = Depends(get_db),
) -> PaginatedResponse[EventWithStats]:
    query = select(Event).where(Event.is_published == True)
    count_query = select(func.count(Event.id)).where(Event.is_published == True)

    if upcoming:
        now = datetime.now(timezone.utc)
        query = query.where(Event.start_time >= now)
        count_query = count_query.where(Event.start_time >= now)

    if category:
        query = query.where(Event.category == category)
        count_query = count_query.where(Event.category == category)

    if audience:
        query = query.where(Event.audience == audience)
        count_query = count_query.where(Event.audience == audience)

    if tag:
        # Filter by tag - uses PostgreSQL array contains operator
        query = query.where(Event.tags.any(tag))
        count_query = count_query.where(Event.tags.any(tag))

    if featured_only:
        query = query.where(Event.is_featured == True)
        count_query = count_query.where(Event.is_featured == True)

    if series_id:
        query = query.where(Event.series_id == series_id)
        count_query = count_query.where(Event.series_id == series_id)

    if search:
        # Case-insensitive search in title and description
        search_pattern = f"%{search}%"
        search_filter = or_(
            Event.title.ilike(search_pattern),
            Event.description.ilike(search_pattern)
        )
        query = query.where(search_filter)
        count_query = count_query.where(search_filter)

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Sort by featured status first (featured events come first), then by start time
    query = query.offset(pagination.offset).limit(pagination.limit).order_by(
        Event.is_featured.desc(), Event.start_time
    )

    result = await db.execute(query)
    events = result.scalars().all()

    # Get registration counts for each event
    event_ids = [e.id for e in events]
    reg_counts = {}
    if event_ids:
        count_result = await db.execute(
            select(EventRegistration.event_id, func.count(EventRegistration.id))
            .where(EventRegistration.event_id.in_(event_ids))
            .where(EventRegistration.status == RegistrationStatus.CONFIRMED.value)
            .group_by(EventRegistration.event_id)
        )
        reg_counts = dict(count_result.all())

    # Get average ratings for past events (only approved, non-removed reviews)
    now = datetime.now(timezone.utc)
    past_event_ids = [e.id for e in events if e.start_time < now]
    avg_ratings = {}
    review_counts = {}
    if past_event_ids:
        rating_result = await db.execute(
            select(
                EventReview.event_id,
                func.avg(EventReview.rating),
                func.count(EventReview.id)
            )
            .where(EventReview.event_id.in_(past_event_ids))
            .where(EventReview.moderation_status == ReviewModerationStatus.APPROVED.value)
            .where(EventReview.is_removed == 0)
            .group_by(EventReview.event_id)
        )
        for row in rating_result.all():
            avg_ratings[row[0]] = round(float(row[1]), 1)
            review_counts[row[0]] = row[2]

    items: list[EventWithStats] = []
    for e in events:
        reg_count = reg_counts.get(e.id, 0)
        spots_remaining = None
        if e.max_attendees:
            spots_remaining = max(0, e.max_attendees - reg_count)

        event_with_stats = EventWithStats(
            **EventResponse.model_validate(e).model_dump(),
            registration_count=reg_count,
            spots_remaining=spots_remaining,
            average_rating=avg_ratings.get(e.id),
            review_count=review_counts.get(e.id, 0),
        )
        items.append(event_with_stats)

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


@router.get("/my-registrations")
async def get_my_registrations(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get current user's event registrations."""
    result = await db.execute(
        select(
            EventRegistration.id,
            EventRegistration.event_id,
            EventRegistration.status,
            Event.title,
            Event.start_time,
        )
        .join(Event, Event.id == EventRegistration.event_id)
        .where(EventRegistration.patron_email == current_user.email)
        .where(EventRegistration.status != RegistrationStatus.CANCELLED.value)
        .order_by(Event.start_time.desc())
    )
    rows = result.all()
    return [
        {
            "id": row.id,
            "event_id": row.event_id,
            "event_title": row.title or "Unknown Event",
            "event_date": row.start_time.isoformat() if row.start_time else None,
            "status": row.status,
        }
        for row in rows
    ]


@router.get("/{event_id}", response_model=EventWithStats)
@limiter.limit("120/minute")
async def get_event(
    request: Request, event_id: int, db: AsyncSession = Depends(get_db)
) -> EventWithStats:
    result = await db.execute(
        select(Event).where(Event.id == event_id).where(Event.is_published == True)
    )
    event = result.scalar_one_or_none()
    if not event:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")

    # Get registration count
    count_result = await db.execute(
        select(func.count(EventRegistration.id))
        .where(EventRegistration.event_id == event_id)
        .where(EventRegistration.status == RegistrationStatus.CONFIRMED.value)
    )
    reg_count = count_result.scalar() or 0

    spots_remaining = None
    if event.max_attendees:
        spots_remaining = max(0, event.max_attendees - reg_count)

    # Include average rating for past events (only approved, non-removed reviews)
    average_rating = None
    review_count = 0
    now = datetime.now(timezone.utc)
    if event.start_time < now:
        rating_result = await db.execute(
            select(
                func.avg(EventReview.rating),
                func.count(EventReview.id)
            )
            .where(EventReview.event_id == event_id)
            .where(EventReview.moderation_status == ReviewModerationStatus.APPROVED.value)
            .where(EventReview.is_removed == 0)
        )
        rating_row = rating_result.one()
        average_rating = round(float(rating_row[0]), 1) if rating_row[0] else None
        review_count = rating_row[1] or 0

    return EventWithStats(
        **EventResponse.model_validate(event).model_dump(),
        registration_count=reg_count,
        spots_remaining=spots_remaining,
        average_rating=average_rating,
        review_count=review_count,
    )


@router.get("/{event_id}/related", response_model=RelatedEventsResponse)
@limiter.limit("60/minute")
async def get_related_events(
    request: Request,
    event_id: int,
    limit: int = Query(3, ge=1, le=10, description="Maximum number of related events"),
    db: AsyncSession = Depends(get_db),
) -> RelatedEventsResponse:
    """
    Get related events based on category and audience.
    Returns up to 'limit' events that share the same category or audience.
    """
    # Get the source event
    result = await db.execute(
        select(Event).where(Event.id == event_id).where(Event.is_published == True)
    )
    event = result.scalar_one_or_none()
    if not event:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")

    now = datetime.now(timezone.utc)

    # Build query for related events
    # Match by category OR audience, exclude the current event, only upcoming
    conditions = []
    if event.category:
        conditions.append(Event.category == event.category)
    if event.audience:
        conditions.append(Event.audience == event.audience)

    if not conditions:
        # No category or audience to match on
        return RelatedEventsResponse(items=[], source_event_id=event_id)

    query = (
        select(Event)
        .where(Event.is_published == True)
        .where(Event.id != event_id)
        .where(Event.start_time >= now)
        .where(or_(*conditions))
        .order_by(Event.start_time)
        .limit(limit)
    )

    result = await db.execute(query)
    related_events = result.scalars().all()

    # Get registration counts
    event_ids = [e.id for e in related_events]
    reg_counts = {}
    if event_ids:
        count_result = await db.execute(
            select(EventRegistration.event_id, func.count(EventRegistration.id))
            .where(EventRegistration.event_id.in_(event_ids))
            .where(EventRegistration.status == RegistrationStatus.CONFIRMED.value)
            .group_by(EventRegistration.event_id)
        )
        reg_counts = dict(count_result.all())

    items: list[EventWithStats] = []
    for e in related_events:
        reg_count = reg_counts.get(e.id, 0)
        spots_remaining = None
        if e.max_attendees:
            spots_remaining = max(0, e.max_attendees - reg_count)

        event_with_stats = EventWithStats(
            **EventResponse.model_validate(e).model_dump(),
            registration_count=reg_count,
            spots_remaining=spots_remaining,
            average_rating=None,  # Related events don't include ratings
            review_count=0,
        )
        items.append(event_with_stats)

    return RelatedEventsResponse(items=items, source_event_id=event_id)


@router.post("", response_model=EventResponse, status_code=status.HTTP_201_CREATED)
async def create_event(
    event_in: EventCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Create a new event. Requires staff or admin role."""
    event = Event(**event_in.model_dump())
    db.add(event)
    try:
        await db.commit()
        await db.refresh(event)
    except Exception:
        await db.rollback()
        logger.exception("Failed to create event")
        raise InternalServerError(code=ErrorCode.DATABASE_ERROR)
    return event


@router.put("/{event_id}", response_model=EventResponse)
async def update_event(
    event_id: int,
    event_in: EventUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Update an event. Requires staff or admin role."""
    event = await get_or_404(db, Event, event_id, "Event not found")

    # Check if reducing max_attendees below current confirmed count
    if event_in.max_attendees is not None:
        count_result = await db.execute(
            select(func.count(EventRegistration.id))
            .where(EventRegistration.event_id == event_id)
            .where(EventRegistration.status == RegistrationStatus.CONFIRMED.value)
        )
        current_count = count_result.scalar() or 0
        if event_in.max_attendees < current_count:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot reduce capacity below current registration count ({current_count})",
            )

    update_fields = event_in.model_dump(exclude_unset=True)

    # Validate partial time updates against existing event data
    proposed_start_time = update_fields.get("start_time", event.start_time)
    proposed_end_time = update_fields.get("end_time", event.end_time)
    if proposed_end_time is not None and proposed_end_time <= proposed_start_time:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="end_time must be after start_time",
        )

    for field, value in update_fields.items():
        setattr(event, field, value)

    await db.commit()
    await db.refresh(event)
    return event


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_event(
    event_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Delete an event. Requires staff or admin role."""
    event = await get_or_404(db, Event, event_id, "Event not found")

    await db.delete(event)
    await db.commit()
    return {"message": "Event deleted successfully"}


@router.get("/{event_id}/register", response_model=RegistrationResponse, status_code=status.HTTP_201_CREATED)
@router.post("/{event_id}/register", response_model=RegistrationResponse, status_code=status.HTTP_201_CREATED)
async def register_for_event(
    event_id: int, registration: RegistrationCreate, db: AsyncSession = Depends(get_db)
):
    # Check event exists and is published (with row lock to prevent race conditions)
    result = await db.execute(
        select(Event)
        .where(Event.id == event_id)
        .where(Event.is_published == True)
        .with_for_update()
    )
    event = result.scalar_one_or_none()
    if not event:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")

    # Check if event has already started
    now = datetime.now(timezone.utc)
    if event.start_time <= now:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot register for an event that has already started"
        )

    # Check if event requires registration
    if not event.registration_required:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="This event does not require registration"
        )

    # Normalize email for consistent comparison and storage
    normalized_email = normalize_email(registration.patron_email)

    # Check for duplicate registration (confirmed or waitlisted)
    existing = await db.execute(
        select(EventRegistration)
        .where(EventRegistration.event_id == event_id)
        .where(func.lower(EventRegistration.patron_email) == normalized_email)
        .where(
            EventRegistration.status.in_([
                RegistrationStatus.CONFIRMED.value,
                RegistrationStatus.WAITLISTED.value,
            ])
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="You are already registered for this event"
        )

    # Check capacity (lock already held on event row)
    reg_status = RegistrationStatus.CONFIRMED.value
    if event.max_attendees:
        count_result = await db.execute(
            select(func.count(EventRegistration.id))
            .where(EventRegistration.event_id == event_id)
            .where(EventRegistration.status == RegistrationStatus.CONFIRMED.value)
        )
        current_count = count_result.scalar() or 0
        if current_count >= event.max_attendees:
            reg_status = RegistrationStatus.WAITLISTED.value

    new_registration = EventRegistration(
        event_id=event_id,
        patron_name=registration.patron_name,
        patron_email=normalized_email,
        patron_phone=registration.patron_phone,
        status=reg_status,
        reminder_requested=registration.reminder_requested,
    )
    db.add(new_registration)
    await db.commit()
    await db.refresh(new_registration)

    # Calculate waitlist position if waitlisted
    waitlist_position = None
    if reg_status == RegistrationStatus.WAITLISTED.value:
        # Get all waitlisted registrations ordered by registration time
        waitlist_result = await db.execute(
            select(EventRegistration.id)
            .where(EventRegistration.event_id == event_id)
            .where(EventRegistration.status == RegistrationStatus.WAITLISTED.value)
            .order_by(EventRegistration.registered_at)
        )
        waitlist_ids = [row[0] for row in waitlist_result.all()]
        try:
            waitlist_position = waitlist_ids.index(new_registration.id) + 1
        except ValueError:
            waitlist_position = len(waitlist_ids)

    # Send event registration confirmation email
    if reg_status != RegistrationStatus.WAITLISTED.value and normalized_email:
        try:
            from app.services.notifications.email_sender import EmailSenderService
            from app.services.notifications.types import NotificationType as NType
            email_service = EmailSenderService()
            await email_service.send_templated(
                notification_type=NType.EVENT_REGISTRATION_CONFIRMATION,
                recipient_email=normalized_email,
                context_data={
                    "patron_name": registration.patron_name,
                    "event_title": event.title,
                    "event_date": event.start_time.strftime("%B %d, %Y"),
                    "event_time": event.start_time.strftime("%I:%M %p"),
                    "event_location": event.location or "See event details",
                },
                db=db,
            )
        except Exception as e:
            logger.warning(f"Failed to send event registration confirmation: {e}")

    # Build response with waitlist_position
    response_dict = RegistrationResponse.model_validate(new_registration).model_dump()
    response_dict["waitlist_position"] = waitlist_position

    return response_dict


@router.get("/{event_id}/registrations", response_model=RegistrationListResponse)
async def get_event_registrations(
    event_id: int,
    include_waitlist: bool = Query(False, description="Include waitlisted registrations"),
    pagination: PaginationParams = Depends(),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Get all registrations for an event. Requires staff or admin role."""
    # Check event exists
    event = await get_or_404(db, Event, event_id, "Event not found")

    # Build status filter
    statuses = [RegistrationStatus.CONFIRMED.value]
    if include_waitlist:
        statuses.append(RegistrationStatus.WAITLISTED.value)

    # Count confirmed registrations (always needed for spots_remaining)
    confirmed_count_result = await db.execute(
        select(func.count(EventRegistration.id))
        .where(EventRegistration.event_id == event_id)
        .where(EventRegistration.status == RegistrationStatus.CONFIRMED.value)
    )
    confirmed_count = confirmed_count_result.scalar() or 0

    # Count waitlisted registrations
    waitlist_count = 0
    if include_waitlist:
        waitlist_count_result = await db.execute(
            select(func.count(EventRegistration.id))
            .where(EventRegistration.event_id == event_id)
            .where(EventRegistration.status == RegistrationStatus.WAITLISTED.value)
        )
        waitlist_count = waitlist_count_result.scalar() or 0

    # Paginated data query
    reg_result = await db.execute(
        select(EventRegistration)
        .where(EventRegistration.event_id == event_id)
        .where(EventRegistration.status.in_(statuses))
        .order_by(EventRegistration.registered_at)
        .offset(pagination.offset)
        .limit(pagination.limit)
    )
    registrations = reg_result.scalars().all()

    spots_remaining = None
    if event.max_attendees:
        spots_remaining = max(0, event.max_attendees - confirmed_count)

    return {
        "registrations": [
            RegistrationResponse.model_validate(r) for r in registrations
        ],
        "total": confirmed_count,
        "waitlist_count": waitlist_count,
        "spots_remaining": spots_remaining,
    }


@router.get("/{event_id}/register/{registration_id}", status_code=status.HTTP_204_NO_CONTENT)
@router.delete("/{event_id}/register/{registration_id}", status_code=status.HTTP_204_NO_CONTENT)
async def cancel_registration(
    event_id: int,
    registration_id: int,
    patron_email: str = Query(..., description="Email for verification"),
    db: AsyncSession = Depends(get_db),
):
    # Lock the event row to prevent race conditions during waitlist promotion
    event_result = await db.execute(
        select(Event).where(Event.id == event_id).with_for_update()
    )
    event = event_result.scalar_one_or_none()
    if not event:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")

    result = await db.execute(
        select(EventRegistration)
        .where(EventRegistration.id == registration_id)
        .where(EventRegistration.event_id == event_id)
    )
    registration = result.scalar_one_or_none()
    if not registration:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Registration not found")

    # Verify the requester owns this registration
    if registration.patron_email.lower() != patron_email.lower():
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Email does not match registration"
        )

    # Check if already cancelled
    if registration.status == RegistrationStatus.CANCELLED.value:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Registration already cancelled")

    was_confirmed = registration.status == RegistrationStatus.CONFIRMED.value
    registration.status = RegistrationStatus.CANCELLED.value

    # Promote first waitlisted person if a confirmed spot was freed
    promoted_registration = None
    if was_confirmed and event.max_attendees:
        waitlist_result = await db.execute(
            select(EventRegistration)
            .where(EventRegistration.event_id == event_id)
            .where(EventRegistration.status == RegistrationStatus.WAITLISTED.value)
            .order_by(EventRegistration.registered_at)
            .limit(1)
        )
        next_in_line = waitlist_result.scalar_one_or_none()
        if next_in_line:
            next_in_line.status = RegistrationStatus.CONFIRMED.value
            promoted_registration = next_in_line

    await db.commit()

    response = {"message": "Registration cancelled successfully"}
    if promoted_registration:
        response["promoted_email"] = promoted_registration.patron_email

    return response


@router.get("/{event_id}/registrations/{registration_id}/admin", status_code=status.HTTP_204_NO_CONTENT)
@router.delete("/{event_id}/registrations/{registration_id}/admin", status_code=status.HTTP_204_NO_CONTENT)
async def staff_cancel_registration(
    event_id: int,
    registration_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Cancel a registration on behalf of a patron. Requires staff or admin role."""
    # Lock the event row to prevent race conditions during waitlist promotion
    event_result = await db.execute(
        select(Event).where(Event.id == event_id).with_for_update()
    )
    event = event_result.scalar_one_or_none()
    if not event:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")

    result = await db.execute(
        select(EventRegistration)
        .where(EventRegistration.id == registration_id)
        .where(EventRegistration.event_id == event_id)
    )
    registration = result.scalar_one_or_none()
    if not registration:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Registration not found")

    # Check if already cancelled
    if registration.status == RegistrationStatus.CANCELLED.value:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Registration already cancelled")

    was_confirmed = registration.status == RegistrationStatus.CONFIRMED.value
    registration.status = RegistrationStatus.CANCELLED.value

    # Promote first waitlisted person if a confirmed spot was freed
    promoted_registration = None
    if was_confirmed and event.max_attendees:
        waitlist_result = await db.execute(
            select(EventRegistration)
            .where(EventRegistration.event_id == event_id)
            .where(EventRegistration.status == RegistrationStatus.WAITLISTED.value)
            .order_by(EventRegistration.registered_at)
            .limit(1)
        )
        next_in_line = waitlist_result.scalar_one_or_none()
        if next_in_line:
            next_in_line.status = RegistrationStatus.CONFIRMED.value
            promoted_registration = next_in_line

    await db.commit()

    response = {
        "message": "Registration cancelled successfully",
        "cancelled_email": registration.patron_email,
    }
    if promoted_registration:
        response["promoted_email"] = promoted_registration.patron_email

    return response


