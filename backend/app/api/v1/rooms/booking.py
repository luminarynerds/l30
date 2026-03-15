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

@router.get("/{room_id}/reservations", response_model=ReservationResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("10/minute")
@router.post("/{room_id}/reservations", response_model=ReservationResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("10/minute")
async def create_reservation(
    request: Request,
    room_id: int,
    reservation_in: ReservationCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Create a new room reservation.

    Study rooms and computer labs are auto-approved.
    Meeting rooms and event spaces require staff approval.
    Recurring reservations always require staff approval.
    """
    # Override room_id from path
    if reservation_in.room_id != room_id:
        reservation_in.room_id = room_id

    # Get room with lock to prevent race conditions
    result = await db.execute(
        select(Room)
        .where(Room.id == room_id)
        .where(Room.is_active == True)
        .with_for_update()
    )
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Room not found")

    # Validate reservation rules
    validation_errors = await room_service.validate_reservation_rules(
        db, room, reservation_in.start_time, reservation_in.end_time, current_user
    )
    if validation_errors:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="; ".join(validation_errors))

    # Check attendee count
    if reservation_in.attendee_count > room.capacity:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Attendee count ({reservation_in.attendee_count}) exceeds room capacity ({room.capacity})"
        )

    # Check availability
    is_available = await room_service.check_room_availability(
        db, room_id, reservation_in.start_time, reservation_in.end_time
    )
    if not is_available:
        conflicts = await room_service.get_conflicting_reservations(
            db, room_id, reservation_in.start_time, reservation_in.end_time
        )
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Room is not available for the requested time. {len(conflicts)} conflicting reservation(s) found."
        )

    # Create reservation
    reservation = await room_service.create_reservation(
        db=db,
        room=room,
        patron=current_user,
        start_time=reservation_in.start_time,
        end_time=reservation_in.end_time,
        purpose=reservation_in.purpose,
        attendee_count=reservation_in.attendee_count,
        equipment_requested=reservation_in.equipment_requested,
        contact_name=reservation_in.contact_name,
        contact_email=reservation_in.contact_email or current_user.email,
        contact_phone=reservation_in.contact_phone,
        is_recurring=reservation_in.is_recurring,
        recurrence_pattern=reservation_in.recurrence_pattern,
        recurrence_end_date=reservation_in.recurrence_end_date,
    )

    # Create child reservations for recurring bookings
    if reservation_in.is_recurring:
        await room_service.create_recurring_reservations(db, reservation, room)

    await db.commit()
    await db.refresh(reservation)

    # Send confirmation email
    try:
        await room_service.send_reservation_confirmation(reservation, room, current_user)
        reservation.confirmation_sent_at = datetime.now(timezone.utc)
        await db.commit()
    except Exception as e:
        logger.error(f"Failed to send confirmation email: {e}")

    logger.info(
        "Room reservation created",
        extra={
            "reservation_id": reservation.id,
            "room_id": room_id,
            "patron_id": current_user.id,
            "status": reservation.status.value,
        }
    )

    return ReservationResponse(
        **{k: v for k, v in reservation.__dict__.items() if not k.startswith("_")},
        room_name=room.name,
        patron_name=f"{current_user.first_name} {current_user.last_name}",
    )


