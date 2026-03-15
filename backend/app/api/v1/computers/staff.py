"""API endpoints for public computer management."""

import logging
from datetime import datetime, timedelta, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func as sqlfunc

from ....core.database import get_db
from ..dependencies import get_current_user
from ....models.computer import (
    Computer, ComputerReservation, ComputerSession, ComputerWaitlist,
    GuestPass, SessionExtensionRequest, ComputerUsageStats,
    ComputerType, ComputerStatus, ReservationStatus, WaitlistStatus, ExtensionStatus
)
from ....models.user import User, UserRole

_STAFF_ROLES = (UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN)
from ....services import computer_service
from ....services import session_manager, waitlist_service
from ....schemas.computer import (
    ComputerResponse, ComputerListResponse,
    ReservationCreateRequest, ReservationResponse,
    SessionResponse, GuestPassCreateRequest, GuestPassResponse,
    WaitlistResponse, ExtensionRequestResponse,
    UsageStatsResponse
)
from ....schemas.computer_booking import (
    StationResponse, StationListResponse,
    AvailabilitySlot, AvailabilityResponse,
    ReservationCreateRequest as BookingReservationCreateRequest,
    ReservationResponse as BookingReservationResponse,
    ReservationListResponse,
    SessionStartRequest, SessionExtendRequest,
    SessionResponse as BookingSessionResponse,
    WaitlistJoinRequest, WaitlistPositionResponse,
)

logger = logging.getLogger(__name__)

router = APIRouter()

    stats = list(result.scalars())

    return {
        "computer_id": computer_id,
        "computer_name": computer.name,
        "period_days": days,
        "stats": [UsageStatsResponse.model_validate(s) for s in stats],
    }


@router.get("/stats/system")
async def get_system_stats(
    days: int = Query(7, ge=1, le=90),
    branch_id: Optional[int] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    """Get system-wide computer usage statistics (staff only)."""
    if not current_user.role in _STAFF_ROLES:
        raise HTTPException(status_code=403, detail="Staff access required")

    from sqlalchemy import select, func
    from datetime import timedelta

    date_from = datetime.now() - timedelta(days=days)

    # Get stats for all computers or filtered by branch
    query = (
        select(ComputerUsageStats)
        .where(ComputerUsageStats.date >= date_from)
    )

    if branch_id:
        query = query.join(Computer).where(Computer.branch_id == branch_id)

    result = await db.execute(query)
    all_stats = list(result.scalars())

    # Aggregate statistics
    total_reservations = sum(s.total_reservations for s in all_stats)
    total_sessions = sum(s.completed_sessions for s in all_stats)
    total_minutes = sum(s.total_minutes_used for s in all_stats)
    guest_sessions = sum(s.guest_sessions for s in all_stats)
    cancellations = sum(s.cancelled_reservations for s in all_stats)
    no_shows = sum(s.no_show_count for s in all_stats)

    return {
        "period_days": days,
        "total_reservations": total_reservations,
        "total_completed_sessions": total_sessions,
        "total_minutes_used": total_minutes,
        "guest_sessions": guest_sessions,
        "cardholders_sessions": total_sessions - guest_sessions,
        "cancelled_reservations": cancellations,
        "no_show_count": no_shows,
        "average_session_minutes": total_minutes // total_sessions if total_sessions > 0 else 0,
    }


# =========================================================================
# Enhanced Booking Endpoints
# =========================================================================


@router.get("/stations", response_model=StationListResponse)
async def list_stations(
    computer_type: Optional[str] = Query(None),
    branch_id: Optional[int] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    db: AsyncSession = Depends(get_db),
) -> StationListResponse:
    """List computer stations with real-time availability status."""
    from sqlalchemy import select

    query = select(Computer).where(Computer.is_active == True)

    if computer_type:
        query = query.where(Computer.computer_type == computer_type)

    if branch_id:
        query = query.where(Computer.branch_id == branch_id)

    if status_filter:
        query = query.where(Computer.status == status_filter)

    result = await db.execute(query.order_by(Computer.name))
    computers = list(result.scalars())

    return StationListResponse(
        items=[StationResponse.model_validate(c) for c in computers],
        total=len(computers),
    )


@router.get("/availability", response_model=AvailabilityResponse)
async def get_availability_slots(
    computer_id: int = Query(...),
    date: str = Query(..., description="Date in YYYY-MM-DD format"),
    db: AsyncSession = Depends(get_db),
) -> AvailabilityResponse:
    """Get availability time slots for a computer on a given date."""
    from sqlalchemy import select

    computer = await db.get(Computer, computer_id)
    if not computer:
        raise HTTPException(status_code=404, detail="Computer not found")

    # Parse date and build hourly slots for the day
    try:
        target_date = datetime.strptime(date, "%Y-%m-%d").replace(tzinfo=timezone.utc)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format, use YYYY-MM-DD")

    # Get all reservations for this computer on the given date
    day_start = target_date
    day_end = target_date + timedelta(days=1)

    result = await db.execute(
        select(ComputerReservation).where(
            ComputerReservation.computer_id == computer_id,
            ComputerReservation.status.in_([
                ReservationStatus.confirmed,
                ReservationStatus.in_session,
            ]),
            ComputerReservation.reserved_start_time < day_end,
            ComputerReservation.reserved_end_time > day_start,
        )
    )
    reservations = list(result.scalars())

    # Build hourly slots (e.g. 9am-9pm, 12 slots)
    slots = []
    slot_start = day_start.replace(hour=9, minute=0, second=0)
    slot_end_of_day = day_start.replace(hour=21, minute=0, second=0)

    while slot_start < slot_end_of_day:
        slot_end = slot_start + timedelta(hours=1)
        # Check if any reservation overlaps this slot
        is_available = not any(
            r.reserved_start_time < slot_end and r.reserved_end_time > slot_start
            for r in reservations
        )
        slots.append(AvailabilitySlot(
            start_time=slot_start,
            end_time=slot_end,
            is_available=is_available,
        ))
        slot_start = slot_end

    return AvailabilityResponse(
        computer_id=computer_id,
        date=date,
        slots=slots,
    )


@router.delete("/reservations/{reservation_id}", status_code=200)
async def delete_reservation(
    reservation_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    """Cancel a reservation via DELETE."""
    reservation = await db.get(ComputerReservation, reservation_id)
    if not reservation:
        raise HTTPException(status_code=404, detail="Reservation not found")

    if reservation.patron_id != current_user.id and not current_user.role in _STAFF_ROLES:
        raise HTTPException(status_code=403, detail="Access denied")

    if reservation.status in (ReservationStatus.completed, ReservationStatus.cancelled):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Reservation is already completed or cancelled"
        )

    reservation.status = ReservationStatus.cancelled
    reservation.cancelled_by = current_user.id
    reservation.cancellation_reason = "Cancelled by patron"
    reservation.cancelled_at = datetime.now(timezone.utc)

    # Free up computer if it was reserved
    computer = await db.get(Computer, reservation.computer_id)
    if computer and computer.status == ComputerStatus.reserved:
        computer.status = ComputerStatus.available

    await db.commit()
    return {"message": "Reservation cancelled successfully", "reservation_id": reservation_id}


@router.post("/reservations/{reservation_id}/check-in/walk-in", response_model=BookingReservationResponse)
async def check_in_reservation(
    reservation_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> BookingReservationResponse:
    """Check in for an existing reservation."""
    reservation = await db.get(ComputerReservation, reservation_id)
    if not reservation:
        raise HTTPException(status_code=404, detail="Reservation not found")

    if reservation.patron_id != current_user.id and not current_user.role in _STAFF_ROLES:
        raise HTTPException(status_code=403, detail="Access denied")

    if reservation.status != ReservationStatus.confirmed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot check in: reservation status is {reservation.status.value}"
        )

    now = datetime.now(timezone.utc)
    reservation.status = ReservationStatus.in_session
    reservation.checked_in_at = now
    reservation.actual_start_time = now

    computer = await db.get(Computer, reservation.computer_id)
    if computer:
        computer.status = ComputerStatus.in_use

    await db.commit()
    await db.refresh(reservation)
    return BookingReservationResponse.model_validate(reservation)


# Enhanced Waitlist Endpoints (using waitlist_service)

@router.post("/waitlist/join", response_model=WaitlistPositionResponse, status_code=201)
async def join_computer_waitlist(
    request: WaitlistJoinRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> WaitlistPositionResponse:
    """Join the waitlist queue for a computer."""
    entry = await waitlist_service.join_waitlist(
        db,
        patron_id=current_user.id,
        computer_id=request.computer_id,
        desired_duration_minutes=request.desired_duration_minutes,
    )
    return WaitlistPositionResponse.model_validate(entry)


@router.get("/waitlist/position", response_model=WaitlistPositionResponse)
async def get_waitlist_position(
    computer_id: Optional[int] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> WaitlistPositionResponse:
    """Get current patron's waitlist position."""
    entry = await waitlist_service.get_position(
        db,
        patron_id=current_user.id,
        computer_id=computer_id,
    )
    if not entry:
        raise HTTPException(status_code=404, detail="Not on any waitlist")
    return WaitlistPositionResponse.model_validate(entry)


# ── Single-computer lookup (must be after all /specific routes) ──────

@router.get("/{computer_id}", response_model=ComputerResponse)
async def get_computer(
    computer_id: int,
    db: AsyncSession = Depends(get_db),
) -> Computer:
    """Get details for a specific computer."""
    computer = await db.get(Computer, computer_id)
    if not computer:
        raise HTTPException(status_code=404, detail="Computer not found")
    return computer


@router.get("/{computer_id}/availability")
async def check_computer_availability(
    computer_id: int,
    start_time: datetime = Query(...),
    duration_minutes: int = Query(..., gt=0),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Check if a computer is available for a given time slot."""
    computer = await db.get(Computer, computer_id)
    if not computer:
        raise HTTPException(status_code=404, detail="Computer not found")

    is_available = await computer_service.check_computer_availability(
        db, computer_id, start_time, duration_minutes
    )

    return {"computer_id": computer_id, "is_available": is_available}
