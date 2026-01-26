import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

logger = logging.getLogger(__name__)

from ...core.database import get_db
from ...core.rate_limit import limiter
from ...models.event import Event
from ...models.event_registration import EventRegistration, RegistrationStatus
from ...models.user import User, UserRole
from ...schemas.event import EventCreate, EventResponse, EventUpdate
from ...schemas.event_registration import (RegistrationCreate,
                                           RegistrationListResponse,
                                           RegistrationResponse)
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


@router.get("", response_model=dict)
@limiter.limit("60/minute")
async def list_events(
    request: Request,
    upcoming: bool = Query(True, description="Only show upcoming events"),
    category: str | None = Query(None),
    audience: str | None = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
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

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    offset = (page - 1) * per_page
    query = query.offset(offset).limit(per_page).order_by(Event.start_time)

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

    items = []
    for e in events:
        event_dict = EventResponse.model_validate(e).model_dump()
        event_dict["registration_count"] = reg_counts.get(e.id, 0)
        if e.max_attendees:
            event_dict["spots_remaining"] = max(
                0, e.max_attendees - reg_counts.get(e.id, 0)
            )
        else:
            event_dict["spots_remaining"] = None
        items.append(event_dict)

    return {
        "items": items,
        "total": total,
        "page": page,
        "per_page": per_page,
    }


@router.get("/{event_id}", response_model=dict)
@limiter.limit("120/minute")
async def get_event(request: Request, event_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Event).where(Event.id == event_id).where(Event.is_published == True)
    )
    event = result.scalar_one_or_none()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    # Get registration count
    count_result = await db.execute(
        select(func.count(EventRegistration.id))
        .where(EventRegistration.event_id == event_id)
        .where(EventRegistration.status == RegistrationStatus.CONFIRMED.value)
    )
    reg_count = count_result.scalar() or 0

    event_dict = EventResponse.model_validate(event).model_dump()
    event_dict["registration_count"] = reg_count
    if event.max_attendees:
        event_dict["spots_remaining"] = max(0, event.max_attendees - reg_count)
    else:
        event_dict["spots_remaining"] = None

    return event_dict


@router.post("", response_model=EventResponse)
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
    except Exception as e:
        await db.rollback()
        logger.error(f"Failed to create event: {e}")
        raise HTTPException(status_code=500, detail="Failed to create event")
    return event


@router.put("/{event_id}", response_model=EventResponse)
async def update_event(
    event_id: int,
    event_in: EventUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Update an event. Requires staff or admin role."""
    result = await db.execute(select(Event).where(Event.id == event_id))
    event = result.scalar_one_or_none()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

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
                status_code=400,
                detail=f"Cannot reduce capacity below current registration count ({current_count})",
            )

    for field, value in event_in.model_dump().items():
        setattr(event, field, value)

    await db.commit()
    await db.refresh(event)
    return event


@router.delete("/{event_id}")
async def delete_event(
    event_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Delete an event. Requires staff or admin role."""
    result = await db.execute(select(Event).where(Event.id == event_id))
    event = result.scalar_one_or_none()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    await db.delete(event)
    await db.commit()
    return {"message": "Event deleted successfully"}


@router.post("/{event_id}/register", response_model=RegistrationResponse)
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
        raise HTTPException(status_code=404, detail="Event not found")

    # Check if event has already started
    now = datetime.now(timezone.utc)
    if event.start_time <= now:
        raise HTTPException(
            status_code=400, detail="Cannot register for an event that has already started"
        )

    # Check if event requires registration
    if not event.registration_required:
        raise HTTPException(
            status_code=400, detail="This event does not require registration"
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
            status_code=400, detail="You are already registered for this event"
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
    )
    db.add(new_registration)
    await db.commit()
    await db.refresh(new_registration)

    return new_registration


@router.get("/{event_id}/registrations", response_model=RegistrationListResponse)
async def get_event_registrations(
    event_id: int,
    include_waitlist: bool = Query(False, description="Include waitlisted registrations"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Get all registrations for an event. Requires staff or admin role."""
    # Check event exists
    result = await db.execute(select(Event).where(Event.id == event_id))
    event = result.scalar_one_or_none()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    # Get confirmed registrations
    reg_result = await db.execute(
        select(EventRegistration)
        .where(EventRegistration.event_id == event_id)
        .where(EventRegistration.status == RegistrationStatus.CONFIRMED.value)
        .order_by(EventRegistration.registered_at)
    )
    confirmed_registrations = reg_result.scalars().all()

    # Get waitlisted registrations if requested
    waitlisted_registrations = []
    if include_waitlist:
        waitlist_result = await db.execute(
            select(EventRegistration)
            .where(EventRegistration.event_id == event_id)
            .where(EventRegistration.status == RegistrationStatus.WAITLISTED.value)
            .order_by(EventRegistration.registered_at)
        )
        waitlisted_registrations = waitlist_result.scalars().all()

    all_registrations = confirmed_registrations + waitlisted_registrations

    spots_remaining = None
    if event.max_attendees:
        spots_remaining = max(0, event.max_attendees - len(confirmed_registrations))

    return {
        "registrations": [
            RegistrationResponse.model_validate(r) for r in all_registrations
        ],
        "total": len(confirmed_registrations),
        "waitlist_count": len(waitlisted_registrations),
        "spots_remaining": spots_remaining,
    }


@router.delete("/{event_id}/register/{registration_id}")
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
        raise HTTPException(status_code=404, detail="Event not found")

    result = await db.execute(
        select(EventRegistration)
        .where(EventRegistration.id == registration_id)
        .where(EventRegistration.event_id == event_id)
    )
    registration = result.scalar_one_or_none()
    if not registration:
        raise HTTPException(status_code=404, detail="Registration not found")

    # Verify the requester owns this registration
    if registration.patron_email.lower() != patron_email.lower():
        raise HTTPException(
            status_code=403, detail="Email does not match registration"
        )

    # Check if already cancelled
    if registration.status == RegistrationStatus.CANCELLED.value:
        raise HTTPException(status_code=400, detail="Registration already cancelled")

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


@router.delete("/{event_id}/registrations/{registration_id}/admin")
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
        raise HTTPException(status_code=404, detail="Event not found")

    result = await db.execute(
        select(EventRegistration)
        .where(EventRegistration.id == registration_id)
        .where(EventRegistration.event_id == event_id)
    )
    registration = result.scalar_one_or_none()
    if not registration:
        raise HTTPException(status_code=404, detail="Registration not found")

    # Check if already cancelled
    if registration.status == RegistrationStatus.CANCELLED.value:
        raise HTTPException(status_code=400, detail="Registration already cancelled")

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
