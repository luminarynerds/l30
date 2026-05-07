# DEPRECATED — do not import
# RETIRED 2026-05-07: This router is a lean duplicate of `app.api.v1.rooms`
# and `app.api.v1.staff.rooms`. Its mounts in registry.py are commented out
# (lines ~576-578 and ~991-992). See docs/audit-rooms-route-mapping.md for
# the coverage matrix. Kept on disk for rollback safety only — do not import
# or extend.
"""Meeting Room Booking API endpoints."""

import logging
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, and_, func
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.room import (
    Room, RoomReservation, RoomType, ReservationStatus,
)
from ...models.user import User
from ...schemas.meeting_rooms import (
    RoomResponse, RoomListResponse,
    RoomAvailabilitySlot, RoomAvailabilityResponse,
    BookingCreateRequest, BookingResponse, BookingListResponse,
    BookingApprovalRequest, BookingDenyRequest,
)
from ...services import room_service
from .dependencies import get_current_user, require_staff

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/rooms", tags=["meeting-rooms"])


@router.get("", response_model=RoomListResponse)
async def list_rooms(
    room_type: Optional[str] = Query(None),
    min_capacity: Optional[int] = Query(None, ge=1),
    branch_id: Optional[int] = Query(None),
    db: AsyncSession = Depends(get_db),
):
    """List available rooms with optional filters."""
    query = select(Room).where(Room.is_active == True)

    if room_type:
        query = query.where(Room.room_type == room_type)
    if min_capacity:
        query = query.where(Room.capacity >= min_capacity)
    if branch_id:
        query = query.where(Room.branch_id == branch_id)

    result = await db.execute(query)
    rooms = list(result.scalars().all())

    return RoomListResponse(
        items=[RoomResponse.model_validate(r) for r in rooms],
        total=len(rooms),
    )


@router.get("/{room_id}/availability", response_model=RoomAvailabilityResponse)
async def get_room_availability(
    room_id: int,
    date: str = Query(..., description="Date in YYYY-MM-DD format"),
    db: AsyncSession = Depends(get_db),
):
    """Get availability calendar for a room on a specific date."""
    room = await db.get(Room, room_id)
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")

    target_date = datetime.strptime(date, "%Y-%m-%d").date()
    start_of_day = datetime.combine(target_date, datetime.min.time()).replace(tzinfo=timezone.utc)
    end_of_day = start_of_day + timedelta(days=1)

    # Get existing reservations for the day
    result = await db.execute(
        select(RoomReservation).where(
            and_(
                RoomReservation.room_id == room_id,
                RoomReservation.status.in_([
                    ReservationStatus.pending,
                    ReservationStatus.confirmed,
                    ReservationStatus.checked_in,
                ]),
                RoomReservation.start_time < end_of_day,
                RoomReservation.end_time > start_of_day,
            )
        ).order_by(RoomReservation.start_time)
    )
    reservations = list(result.scalars().all())

    # Generate hourly slots (9am to 9pm)
    slots = []
    for hour in range(9, 21):
        slot_start = start_of_day.replace(hour=hour)
        slot_end = slot_start + timedelta(hours=1)

        is_available = not any(
            r.start_time < slot_end and r.end_time > slot_start
            for r in reservations
        )

        slots.append(RoomAvailabilitySlot(
            start_time=slot_start,
            end_time=slot_end,
            is_available=is_available,
        ))

    return RoomAvailabilityResponse(
        room_id=room_id,
        date=date,
        slots=slots,
    )


@router.post("/bookings", response_model=BookingResponse, status_code=status.HTTP_201_CREATED)
async def create_booking(
    request: BookingCreateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Request a room booking."""
    room = await db.get(Room, request.room_id)
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")

    if not room.is_active:
        raise HTTPException(status_code=400, detail="Room is not available for booking")

    # Validate duration
    duration_minutes = (request.end_time - request.start_time).total_seconds() / 60
    if duration_minutes < room.min_duration_minutes or duration_minutes > room.max_duration_minutes:
        raise HTTPException(
            status_code=400,
            detail=f"Booking duration must be between {room.min_duration_minutes} and {room.max_duration_minutes} minutes"
        )

    # Validate advance booking
    now = datetime.now(timezone.utc)
    days_ahead = (request.start_time.date() - now.date()).days
    if days_ahead > room.advance_booking_days:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot book more than {room.advance_booking_days} days in advance"
        )

    # Check capacity
    if request.attendee_count > room.capacity:
        raise HTTPException(
            status_code=400,
            detail=f"Room capacity is {room.capacity}"
        )

    # Check availability
    is_available = await room_service.check_room_availability(
        db, request.room_id, request.start_time, request.end_time
    )
    if not is_available:
        raise HTTPException(status_code=409, detail="Room is not available for the requested time")

    # Determine initial status
    initial_status = ReservationStatus.confirmed
    if room.requires_approval:
        initial_status = ReservationStatus.pending

    reservation = RoomReservation(
        room_id=request.room_id,
        patron_id=current_user.id,
        start_time=request.start_time,
        end_time=request.end_time,
        status=initial_status,
        purpose=request.purpose,
        attendee_count=request.attendee_count,
        equipment_requested=request.equipment_requested,
        contact_name=request.contact_name,
        contact_email=request.contact_email,
        contact_phone=request.contact_phone,
    )

    db.add(reservation)
    await db.commit()
    await db.refresh(reservation)

    return BookingResponse.model_validate(reservation)


@router.get("/bookings", response_model=BookingListResponse)
async def list_bookings(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    status_filter: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get patron's room bookings."""
    query = select(RoomReservation).where(
        RoomReservation.patron_id == current_user.id
    )

    if status_filter:
        query = query.where(RoomReservation.status == status_filter)

    # Count
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Fetch
    query = query.order_by(RoomReservation.start_time.desc())
    query = query.offset((page - 1) * per_page).limit(per_page)
    result = await db.execute(query)
    bookings = list(result.scalars().all())

    return BookingListResponse(
        items=[BookingResponse.model_validate(b) for b in bookings],
        total=total,
        page=page,
        per_page=per_page,
    )


@router.delete("/bookings/{booking_id}", status_code=status.HTTP_204_NO_CONTENT)
async def cancel_booking(
    booking_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Cancel a room booking."""
    reservation = await db.get(RoomReservation, booking_id)
    if not reservation:
        raise HTTPException(status_code=404, detail="Booking not found")
    if reservation.patron_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not your booking")
    if reservation.status in (ReservationStatus.completed, ReservationStatus.cancelled):
        raise HTTPException(status_code=400, detail="Booking cannot be cancelled")

    reservation.status = ReservationStatus.cancelled
    reservation.cancelled_at = datetime.now(timezone.utc)
    reservation.cancelled_by = current_user.id

    await db.commit()


# Staff approval endpoints
staff_router = APIRouter(prefix="/staff/rooms", tags=["staff-room-bookings"])


@staff_router.get("/bookings/pending", response_model=BookingListResponse)
async def list_pending_bookings(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff: list all pending room bookings awaiting approval."""
    query = select(RoomReservation).where(
        RoomReservation.status == ReservationStatus.pending
    )

    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    query = query.order_by(RoomReservation.start_time.asc())
    query = query.offset((page - 1) * per_page).limit(per_page)
    result = await db.execute(query)
    bookings = list(result.scalars().all())

    return BookingListResponse(
        items=[BookingResponse.model_validate(b) for b in bookings],
        total=total,
        page=page,
        per_page=per_page,
    )


@staff_router.post("/bookings/{booking_id}/approve", response_model=BookingResponse)
async def approve_booking(
    booking_id: int,
    request: BookingApprovalRequest,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff: approve a pending room booking."""
    reservation = await db.get(RoomReservation, booking_id)
    if not reservation:
        raise HTTPException(status_code=404, detail="Booking not found")
    if reservation.status != ReservationStatus.pending:
        raise HTTPException(status_code=400, detail="Booking is not pending approval")

    reservation.status = ReservationStatus.confirmed
    reservation.approved_by = current_user.id
    reservation.approved_at = datetime.now(timezone.utc)
    if request.notes:
        reservation.internal_notes = request.notes

    await db.commit()
    await db.refresh(reservation)

    return BookingResponse.model_validate(reservation)


@staff_router.post("/bookings/{booking_id}/deny", response_model=BookingResponse)
async def deny_booking(
    booking_id: int,
    request: BookingDenyRequest,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff: deny a pending room booking."""
    reservation = await db.get(RoomReservation, booking_id)
    if not reservation:
        raise HTTPException(status_code=404, detail="Booking not found")
    if reservation.status != ReservationStatus.pending:
        raise HTTPException(status_code=400, detail="Booking is not pending approval")

    reservation.status = ReservationStatus.rejected
    reservation.rejection_reason = request.reason

    await db.commit()
    await db.refresh(reservation)

    return BookingResponse.model_validate(reservation)
