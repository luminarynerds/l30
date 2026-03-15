import logging
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.pagination_config import PaginationDefaults
from ....core.rate_limit import limiter
from ....models.room import *
from ....models.user import User, UserRole
from ....schemas.room import *
from ....services import room_service
from ..auth import get_current_user, get_current_user_optional

logger = logging.getLogger(__name__)

router = APIRouter()

# ============================================================================

@router.post("/waitlist", response_model=WaitlistResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("30/minute")
async def join_waitlist(
    request: Request,
    waitlist_data: WaitlistCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Join the waitlist for a room at a specific time."""
    # Verify room exists and is active
    room_result = await db.execute(
        select(Room).where(Room.id == waitlist_data.room_id).where(Room.is_active == True)
    )
    room = room_result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Room not found or inactive")

    # Validate time range
    if waitlist_data.desired_end_time <= waitlist_data.desired_start_time:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid time range")

    # Check if patron already has a confirmed reservation at that time
    conflict_result = await db.execute(
        select(RoomReservation)
        .where(RoomReservation.room_id == waitlist_data.room_id)
        .where(RoomReservation.patron_id == current_user.id)
        .where(RoomReservation.status.in_([ReservationStatus.confirmed, ReservationStatus.checked_in]))
        .where(
            RoomReservation.start_time < waitlist_data.desired_end_time,
            RoomReservation.end_time > waitlist_data.desired_start_time,
        )
    )
    if conflict_result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="You already have a confirmed reservation at this time")

    # Create waitlist entry
    waitlist_entry = await room_service.add_to_waitlist(
        db,
        room,
        current_user,
        waitlist_data.desired_start_time,
        waitlist_data.desired_end_time,
    )

    await db.commit()
    await db.refresh(waitlist_entry)

    # Calculate position in queue
    position = await room_service.get_waitlist_position(db, waitlist_entry)

    logger.info(
        "Patron added to waitlist",
        extra={"room_id": room.id, "patron_id": current_user.id, "position": position}
    )

    response_data = WaitlistResponse.model_validate(waitlist_entry)
    response_data.position = position
    return response_data


@router.get("/my/waitlist", response_model=WaitlistListResponse)
@limiter.limit("60/minute")
async def get_my_waitlist(
    request: Request,
    page: int = Query(1, ge=1),
    per_page: int = Query(PaginationDefaults.DEFAULT_PAGE_SIZE, ge=1, le=PaginationDefaults.MAX_PAGE_SIZE),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get current user's waitlist entries."""
    query = select(RoomWaitlist).where(RoomWaitlist.patron_id == current_user.id)

    # Count total
    count_result = await db.execute(
        select(func.count(RoomWaitlist.id)).where(RoomWaitlist.patron_id == current_user.id)
    )
    total = count_result.scalar() or 0

    # Get paginated results (only pending and notified)
    query = (query
        .where(RoomWaitlist.status.in_(["pending", "notified"]))
        .order_by(RoomWaitlist.created_at.desc())
        .limit(per_page)
        .offset((page - 1) * per_page)
    )
    result = await db.execute(query)
    waitlist_entries = list(result.scalars().all())

    # Build response items with positions
    items = []
    for entry in waitlist_entries:
        response_data = WaitlistResponse.model_validate(entry)
        # Only calculate position for pending entries
        if entry.status == "pending":
            position = await room_service.get_waitlist_position(db, entry)
            response_data.position = position
        items.append(response_data)

    return WaitlistListResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
    )


@router.delete("/my/waitlist/{waitlist_id}", status_code=status.HTTP_204_NO_CONTENT)
@limiter.limit("30/minute")
async def remove_from_waitlist(
    request: Request,
    waitlist_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Remove self from waitlist."""
    result = await db.execute(
        select(RoomWaitlist)
        .where(RoomWaitlist.id == waitlist_id)
        .where(RoomWaitlist.patron_id == current_user.id)
    )
    waitlist_entry = result.scalar_one_or_none()
    if not waitlist_entry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Waitlist entry not found")

    await db.delete(waitlist_entry)
    await db.commit()

    logger.info(
        "Patron removed from waitlist",
        extra={"room_id": waitlist_entry.room_id, "patron_id": current_user.id}
    )

@router.get("/{room_id}/availability/range", response_model=list[RoomAvailabilityResponse])
@limiter.limit("30/minute")
async def get_room_availability_range(
    request: Request,
    room_id: int,
    start_date: str = Query(..., description="Start date in YYYY-MM-DD format"),
    end_date: str = Query(..., description="End date in YYYY-MM-DD format"),
    db: AsyncSession = Depends(get_db),
):
    """
    Get availability calendar for a room across a date range.

    Returns available time slots for each day in the range, excluding already-booked slots.
    """
    try:
        start = datetime.strptime(start_date, "%Y-%m-%d").replace(tzinfo=timezone.utc)
        end = datetime.strptime(end_date, "%Y-%m-%d").replace(tzinfo=timezone.utc)
    except ValueError:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid date format. Use YYYY-MM-DD")

    if end <= start:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="end_date must be after start_date")

    # Validate date range is not too large (max 90 days)
    date_diff = (end - start).days
    if date_diff > 90:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Date range cannot exceed 90 days"
        )

    today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)

    # Get room
    result = await db.execute(
        select(Room).where(Room.id == room_id).where(Room.is_active == True)
    )
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Room not found")

    # Validate dates are within advance booking limit
    if start < today:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot check availability for past dates")

    max_date = today + timedelta(days=room.advance_booking_days)
    if start > max_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot check availability more than {room.advance_booking_days} days in advance"
        )

    availability_list = []
    current_date = start

    while current_date < end:
        # Skip dates beyond advance booking limit
        max_date = today + timedelta(days=room.advance_booking_days)
        if current_date > max_date:
            break

        # Get available slots
        slots = await room_service.get_room_availability_slots(db, room, current_date)

        # Get reservations for this date (for display)
        day_start = current_date
        day_end = current_date + timedelta(days=1)

        reservations_result = await db.execute(
            select(RoomReservation)
            .where(RoomReservation.room_id == room_id)
            .where(
                RoomReservation.status.in_([
                    ReservationStatus.pending,
                    ReservationStatus.confirmed,
                    ReservationStatus.checked_in,
                ])
            )
            .where(RoomReservation.start_time >= day_start)
            .where(RoomReservation.start_time < day_end)
            .order_by(RoomReservation.start_time)
        )
        reservations = reservations_result.scalars().all()

        availability_list.append(
            RoomAvailabilityResponse(
                room_id=room.id,
                room_name=room.name,
                date=current_date.strftime("%Y-%m-%d"),
                available_slots=[
                    RoomAvailabilitySlot(
                        start_time=s["start_time"],
                        end_time=s["end_time"],
                        duration_minutes=s["duration_minutes"],
                    )
                    for s in slots
                ],
                reservations=[
                    ReservationBriefResponse(
                        id=r.id,
                        start_time=r.start_time,
                        end_time=r.end_time,
                        status=r.status.value,
                    )
                    for r in reservations
                ],
            )
        )

        current_date += timedelta(days=1)

    return availability_list


