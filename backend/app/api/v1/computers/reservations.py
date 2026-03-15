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

@router.post("/reservations", response_model=ReservationResponse, status_code=201)
async def create_reservation(
    request: ReservationCreateRequest,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user),
) -> ReservationResponse:
    """Create a new computer reservation."""
    # Determine patron ID based on authentication
    patron_id = current_user.id if current_user else None

    # For guest passes, need at least a name
    if request.is_guest_pass and not request.guest_name:
        raise HTTPException(
            status_code=400,
            detail="Guest name required for guest pass reservations"
        )

    reservation = await computer_service.create_reservation(
        db,
        computer_id=request.computer_id,
        patron_id=patron_id,
        start_time=request.start_time,
        duration_minutes=request.duration_minutes,
        is_guest_pass=request.is_guest_pass,
        guest_name=request.guest_name,
        guest_email=request.guest_email,
        guest_phone=request.guest_phone,
    )

    if not reservation:
        raise HTTPException(
            status_code=409,
            detail="Computer not available for requested time"
        )

    await db.commit()
    return ReservationResponse.model_validate(reservation)


@router.post("/reservations/book", response_model=BookingReservationResponse, status_code=201)
async def book_reservation(
    request: BookingReservationCreateRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> BookingReservationResponse:
    """Book a computer reservation ahead of time."""
    reservation = await computer_service.create_reservation(
        db,
        computer_id=request.computer_id,
        patron_id=current_user.id,
        start_time=request.start_time,
        duration_minutes=request.duration_minutes,
    )

    if not reservation:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Computer not available for requested time"
        )

    await db.commit()
    return BookingReservationResponse.model_validate(reservation)


@router.get("/reservations/mine", response_model=ReservationListResponse)
async def list_my_reservations(
    status_filter: Optional[str] = Query(None, alias="status"),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ReservationListResponse:
    """Get the current patron's computer reservations."""
    from sqlalchemy import select, func as sqlfunc

    query = select(ComputerReservation).where(
        ComputerReservation.patron_id == current_user.id
    )

    if status_filter:
        query = query.where(ComputerReservation.status == status_filter)

    count_query = select(sqlfunc.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    query = query.order_by(ComputerReservation.reserved_start_time.desc())
    query = query.offset(skip).limit(limit)

    result = await db.execute(query)
    reservations = list(result.scalars())

    return ReservationListResponse(
        items=[BookingReservationResponse.model_validate(r) for r in reservations],
        total=total,
    )


@router.get("/reservations/{reservation_id}", response_model=ReservationResponse)
async def get_reservation(
    reservation_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ReservationResponse:
    """Get details for a specific reservation."""
    reservation = await db.get(ComputerReservation, reservation_id)
    if not reservation:
        raise HTTPException(status_code=404, detail="Reservation not found")

    # Check access
    if reservation.patron_id != current_user.id and not current_user.role in _STAFF_ROLES:
        raise HTTPException(status_code=403, detail="Access denied")

    return ReservationResponse.model_validate(reservation)


@router.post("/reservations/{reservation_id}/check-in", response_model=SessionResponse, status_code=201)
async def check_in(
    reservation_id: int,
    guest_pass_code: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
) -> SessionResponse:
    """Check in for a reservation and start a session."""
    reservation = await db.get(ComputerReservation, reservation_id)
    if not reservation:
        raise HTTPException(status_code=404, detail="Reservation not found")

    session = await computer_service.check_in_reservation(
        db, reservation_id, guest_pass_code
    )

    if not session:
        raise HTTPException(
            status_code=400,
            detail="Invalid guest pass code or reservation status"
        )

    await db.commit()
    return SessionResponse.model_validate(session)


@router.post("/reservations/{reservation_id}/cancel", response_model=dict)
async def cancel_reservation(
    reservation_id: int,
    reason: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    """Cancel a reservation."""
    reservation = await db.get(ComputerReservation, reservation_id)
    if not reservation:
        raise HTTPException(status_code=404, detail="Reservation not found")

    # Check access
    if reservation.patron_id != current_user.id and not current_user.role in _STAFF_ROLES:
        raise HTTPException(status_code=403, detail="Access denied")

    reservation.status = ReservationStatus.cancelled
    reservation.cancelled_by = current_user.id
    reservation.cancellation_reason = reason or "User cancelled"

    await db.commit()

    return {"message": "Reservation cancelled successfully"}


# Session Endpoints (literal routes before parameterized)

