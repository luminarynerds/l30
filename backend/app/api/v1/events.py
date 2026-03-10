from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from datetime import datetime, timezone
from typing import Optional
from ...core.database import get_db
from ...models.event import Event
from ...models.event_registration import EventRegistration, RegistrationStatus
from ...models.user import User
from ...schemas.event import EventCreate, EventResponse
from ...schemas.event_registration import (
    RegistrationCreate,
    RegistrationResponse,
    RegistrationListResponse,
    MyEventRegistrationResponse,
)
from .auth import get_current_user, get_optional_user

router = APIRouter(prefix="/events", tags=["events"])


@router.get("", response_model=dict)
async def list_events(
    upcoming: bool = Query(True, description="Only show upcoming events"),
    category: str | None = Query(None),
    audience: str | None = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db)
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
            select(
                EventRegistration.event_id,
                func.count(EventRegistration.id)
            )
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
            event_dict["spots_remaining"] = max(0, e.max_attendees - reg_counts.get(e.id, 0))
        else:
            event_dict["spots_remaining"] = None
        items.append(event_dict)
    
    return {
        "items": items,
        "total": total,
        "page": page,
        "per_page": per_page,
    }


# ==================== My Events (Patron) ====================

@router.get("/me/registrations", response_model=list[MyEventRegistrationResponse])
async def get_my_event_registrations(
    status_filter: str | None = Query(None, description="Filter by status: confirmed, waitlisted, cancelled"),
    upcoming_only: bool = Query(True, description="Only show future events"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get all event registrations for the current authenticated user."""
    query = (
        select(EventRegistration)
        .where(EventRegistration.user_id == current_user.id)
        .options(selectinload(EventRegistration.event))
        .order_by(EventRegistration.registered_at.desc())
    )

    if status_filter:
        query = query.where(EventRegistration.status == status_filter)
    else:
        # Exclude cancelled by default
        query = query.where(EventRegistration.status != RegistrationStatus.CANCELLED.value)

    result = await db.execute(query)
    registrations = result.scalars().all()

    items = []
    now = datetime.now(timezone.utc)
    for reg in registrations:
        event = reg.event
        if not event:
            continue
        if upcoming_only and event.start_time < now:
            continue
        items.append(MyEventRegistrationResponse(
            id=reg.id,
            event_id=reg.event_id,
            status=reg.status,
            registered_at=reg.registered_at,
            reminder_requested=reg.reminder_requested,
            event_title=event.title,
            event_start_time=event.start_time,
            event_end_time=getattr(event, 'end_time', None),
            event_location=getattr(event, 'location', None),
            event_category=getattr(event, 'category', None),
        ))

    return items


@router.get("/{event_id}", response_model=dict)
async def get_event(event_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Event).where(Event.id == event_id))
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
async def create_event(event_in: EventCreate, db: AsyncSession = Depends(get_db)):
    event = Event(**event_in.model_dump())
    db.add(event)
    await db.commit()
    await db.refresh(event)
    return event


@router.put("/{event_id}", response_model=EventResponse)
async def update_event(event_id: int, event_in: EventCreate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Event).where(Event.id == event_id))
    event = result.scalar_one_or_none()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    for field, value in event_in.model_dump().items():
        setattr(event, field, value)
    
    await db.commit()
    await db.refresh(event)
    return event


@router.delete("/{event_id}")
async def delete_event(event_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Event).where(Event.id == event_id))
    event = result.scalar_one_or_none()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    await db.delete(event)
    await db.commit()
    return {"message": "Event deleted successfully"}


@router.post("/{event_id}/register", response_model=RegistrationResponse)
async def register_for_event(
    event_id: int,
    registration: RegistrationCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User | None = Depends(get_optional_user),
):
    # Check event exists
    result = await db.execute(select(Event).where(Event.id == event_id))
    event = result.scalar_one_or_none()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    # Check if event requires registration
    if not event.registration_required:
        raise HTTPException(status_code=400, detail="This event does not require registration")
    
    # Check for duplicate registration
    existing = await db.execute(
        select(EventRegistration)
        .where(EventRegistration.event_id == event_id)
        .where(EventRegistration.patron_email == registration.patron_email)
        .where(EventRegistration.status == RegistrationStatus.CONFIRMED.value)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="You are already registered for this event")
    
    # Check capacity
    status = RegistrationStatus.CONFIRMED.value
    if event.max_attendees:
        count_result = await db.execute(
            select(func.count(EventRegistration.id))
            .where(EventRegistration.event_id == event_id)
            .where(EventRegistration.status == RegistrationStatus.CONFIRMED.value)
        )
        current_count = count_result.scalar() or 0
        if current_count >= event.max_attendees:
            status = RegistrationStatus.WAITLISTED.value
    
    new_registration = EventRegistration(
        event_id=event_id,
        user_id=current_user.id if current_user else None,
        patron_name=registration.patron_name,
        patron_email=registration.patron_email,
        patron_phone=registration.patron_phone,
        status=status,
    )
    db.add(new_registration)
    await db.commit()
    await db.refresh(new_registration)
    
    return new_registration


@router.get("/{event_id}/registrations", response_model=RegistrationListResponse)
async def get_event_registrations(
    event_id: int,
    db: AsyncSession = Depends(get_db)
):
    # Check event exists
    result = await db.execute(select(Event).where(Event.id == event_id))
    event = result.scalar_one_or_none()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    # Get all confirmed registrations
    reg_result = await db.execute(
        select(EventRegistration)
        .where(EventRegistration.event_id == event_id)
        .where(EventRegistration.status == RegistrationStatus.CONFIRMED.value)
        .order_by(EventRegistration.registered_at)
    )
    registrations = reg_result.scalars().all()
    
    spots_remaining = None
    if event.max_attendees:
        spots_remaining = max(0, event.max_attendees - len(registrations))
    
    return {
        "registrations": [RegistrationResponse.model_validate(r) for r in registrations],
        "total": len(registrations),
        "spots_remaining": spots_remaining,
    }


@router.delete("/{event_id}/register/{registration_id}")
async def cancel_registration(
    event_id: int,
    registration_id: int,
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(EventRegistration)
        .where(EventRegistration.id == registration_id)
        .where(EventRegistration.event_id == event_id)
    )
    registration = result.scalar_one_or_none()
    if not registration:
        raise HTTPException(status_code=404, detail="Registration not found")
    
    registration.status = RegistrationStatus.CANCELLED.value
    await db.commit()
    
    return {"message": "Registration cancelled successfully"}
