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

@router.get("", response_model=RoomListResponse)
@limiter.limit("60/minute")
async def list_rooms(
    request: Request,
    room_type: str | None = Query(None, description="Filter by room type"),
    branch_id: int | None = Query(None, description="Filter by branch"),
    min_capacity: int | None = Query(None, ge=1, description="Minimum capacity"),
    amenity: str | None = Query(None, description="Required amenity"),
    page: int = Query(1, ge=1),
    per_page: int = Query(PaginationDefaults.DEFAULT_PAGE_SIZE, ge=1, le=PaginationDefaults.MAX_PAGE_SIZE),
    db: AsyncSession = Depends(get_db),
):
    """
    List all available rooms with optional filtering.

    This is the public room browser showing all active rooms.
    """
    query = select(Room).where(Room.is_active == True)
    count_query = select(func.count(Room.id)).where(Room.is_active == True)

    if room_type:
        try:
            rt = RoomType(room_type)
            query = query.where(Room.room_type == rt)
            count_query = count_query.where(Room.room_type == rt)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid room_type. Valid values: {[t.value for t in RoomType]}"
            )

    if branch_id:
        query = query.where(Room.branch_id == branch_id)
        count_query = count_query.where(Room.branch_id == branch_id)

    if min_capacity:
        query = query.where(Room.capacity >= min_capacity)
        count_query = count_query.where(Room.capacity >= min_capacity)

    if amenity:
        query = query.where(Room.amenities.any(amenity))
        count_query = count_query.where(Room.amenities.any(amenity))

    # Get total count
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Get paginated results
    offset = (page - 1) * per_page
    query = query.offset(offset).limit(per_page).order_by(Room.name)

    result = await db.execute(query)
    rooms = result.scalars().all()

    return {
        "items": [RoomResponse.model_validate(r) for r in rooms],
        "total": total,
        "page": page,
        "per_page": per_page,
    }


@router.get("/room-types", response_model=list[dict])
@limiter.limit("60/minute")
async def list_room_types(request: Request):
    """Get all available room types with descriptions."""
    return [
        {
            "value": RoomType.study_room.value,
            "name": "Study Room",
            "description": "Individual or small group study rooms. Auto-approved.",
            "requires_approval": False,
        },
        {
            "value": RoomType.meeting_room.value,
            "name": "Meeting Room",
            "description": "Larger rooms for meetings and presentations. Requires staff approval.",
            "requires_approval": True,
        },
        {
            "value": RoomType.computer_lab.value,
            "name": "Computer Lab",
            "description": "Rooms with computers for digital work. Auto-approved.",
            "requires_approval": False,
        },
        {
            "value": RoomType.event_space.value,
            "name": "Event Space",
            "description": "Large spaces for events and programs. Requires staff approval.",
            "requires_approval": True,
        },
    ]


@router.get("/equipment", response_model=list[EquipmentResponse])
@limiter.limit("60/minute")
async def list_equipment(
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """Get all available equipment add-ons."""
    result = await db.execute(
        select(RoomEquipment)
        .where(RoomEquipment.is_active == True)
        .order_by(RoomEquipment.name)
    )
    equipment = result.scalars().all()
    return [EquipmentResponse.model_validate(e) for e in equipment]


@router.get("/amenities", response_model=list[str])
@limiter.limit("60/minute")
async def list_amenities(
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """Get all unique amenities across active rooms."""
    result = await db.execute(
        select(func.unnest(Room.amenities))
        .where(Room.is_active == True)
        .where(Room.amenities.isnot(None))
        .distinct()
    )
    amenities = [row[0] for row in result.all() if row[0]]
    return sorted(amenities)


@router.get("/{room_id}", response_model=RoomResponse)
@limiter.limit("120/minute")
async def get_room(
    request: Request,
    room_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get details for a specific room."""
    result = await db.execute(
        select(Room).where(Room.id == room_id).where(Room.is_active == True)
    )
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Room not found")

    return RoomResponse.model_validate(room)


@router.get("/{room_id}/availability", response_model=RoomAvailabilityResponse)
@limiter.limit("60/minute")
async def get_room_availability(
    request: Request,
    room_id: int,
    date: str = Query(..., description="Date in YYYY-MM-DD format"),
    db: AsyncSession = Depends(get_db),
):
    """
    Get availability calendar for a room on a specific date.

    Returns available time slots and existing reservations.
    """
    # Validate date format
    try:
        check_date = datetime.strptime(date, "%Y-%m-%d").replace(tzinfo=timezone.utc)
    except ValueError:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid date format. Use YYYY-MM-DD")

    # Check date is not in the past
    today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    if check_date < today:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot check availability for past dates")

    # Get room
    result = await db.execute(
        select(Room).where(Room.id == room_id).where(Room.is_active == True)
    )
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Room not found")

    # Check advance booking limit
    max_date = today + timedelta(days=room.advance_booking_days)
    if check_date > max_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot check availability more than {room.advance_booking_days} days in advance"
        )

    # Get available slots
    slots = await room_service.get_room_availability_slots(db, room, check_date)

    # Get reservations for this date (for display)
    day_start = check_date
    day_end = check_date + timedelta(days=1)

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

    return RoomAvailabilityResponse(
        room_id=room.id,
        room_name=room.name,
        date=date,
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


@router.get("/{room_id}/availability/week", response_model=list[RoomAvailabilityResponse])
@limiter.limit("30/minute")
async def get_room_availability_week(
    request: Request,
    room_id: int,
    start_date: str = Query(..., description="Start date in YYYY-MM-DD format"),
    db: AsyncSession = Depends(get_db),
):
    """
    Get availability calendar for a room for a week starting from the given date.
    """
    try:
        check_date = datetime.strptime(start_date, "%Y-%m-%d").replace(tzinfo=timezone.utc)
    except ValueError:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid date format. Use YYYY-MM-DD")

    today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    if check_date < today:
        check_date = today

    result = await db.execute(
        select(Room).where(Room.id == room_id).where(Room.is_active == True)
    )
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Room not found")

    availability_list = []
    for i in range(7):
        current_date = check_date + timedelta(days=i)

        # Skip dates beyond advance booking limit
        max_date = today + timedelta(days=room.advance_booking_days)
        if current_date > max_date:
            break

        slots = await room_service.get_room_availability_slots(db, room, current_date)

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

    return availability_list



@router.get("/availability/multi", response_model=dict[str, list[RoomAvailabilityResponse]])
@limiter.limit("30/minute")
async def get_multi_room_availability(
    request: Request,
    room_ids: str = Query(..., description="Comma-separated list of room IDs"),
    start_date: str = Query(..., description="Start date in YYYY-MM-DD format"),
    end_date: str = Query(..., description="End date in YYYY-MM-DD format"),
    db: AsyncSession = Depends(get_db),
):
    """
    Check availability across multiple rooms simultaneously.

    Returns availability for all specified rooms across the date range.
    Useful for group bookings or comparing room availability.
    """
    try:
        start = datetime.strptime(start_date, "%Y-%m-%d").replace(tzinfo=timezone.utc)
        end = datetime.strptime(end_date, "%Y-%m-%d").replace(tzinfo=timezone.utc)
    except ValueError:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid date format. Use YYYY-MM-DD")

    if end <= start:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="end_date must be after start_date")

    # Parse room IDs
    try:
        room_id_list = [int(rid.strip()) for rid in room_ids.split(",")]
    except ValueError:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid room IDs format")

    # Validate limit on number of rooms
    if len(room_id_list) > 20:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot check availability for more than 20 rooms at once"
        )

    # Validate date range (max 30 days for multi-room queries)
    date_diff = (end - start).days
    if date_diff > 30:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Date range cannot exceed 30 days for multi-room queries"
        )

    today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)

    # Validate dates
    if start < today:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot check availability for past dates")

    # Get all rooms
    rooms_result = await db.execute(
        select(Room)
        .where(Room.id.in_(room_id_list))
        .where(Room.is_active == True)
    )
    rooms = {r.id: r for r in rooms_result.scalars().all()}

    # Check which requested room IDs were found
    missing_rooms = set(room_id_list) - set(rooms.keys())
    if missing_rooms:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Rooms not found: {', '.join(map(str, missing_rooms))}"
        )

    result_data = {}

    # For each room, get availability for the date range
    for room_id in room_id_list:
        room = rooms[room_id]
        availability_list = []
        current_date = start

        # Check advance booking limit
        max_date = today + timedelta(days=room.advance_booking_days)
        if start > max_date:
            # Room not available for this date range
            result_data[str(room_id)] = []
            continue

        while current_date < end:
            # Skip dates beyond advance booking limit
            max_date = today + timedelta(days=room.advance_booking_days)
            if current_date > max_date:
                break

            # Get available slots
            slots = await room_service.get_room_availability_slots(db, room, current_date)

            # Get reservations for this date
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

        result_data[str(room_id)] = availability_list

    return result_data


