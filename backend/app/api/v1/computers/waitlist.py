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

@router.post("/waitlist", response_model=WaitlistResponse, status_code=201)
async def join_waitlist(
    computer_id: int = Query(...),
    desired_start_time: datetime = Query(...),
    duration_minutes: int = Query(..., gt=0),
    is_guest: bool = Query(False),
    guest_phone: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user),
) -> WaitlistResponse:
    """Add to the waitlist for a computer."""
    patron_id = current_user.id if current_user else None

    waitlist_entry = await computer_service.add_to_waitlist(
        db,
        computer_id=computer_id,
        patron_id=patron_id,
        desired_start_time=desired_start_time,
        duration_minutes=duration_minutes,
        is_guest=is_guest,
        guest_phone=guest_phone,
    )

    if not waitlist_entry:
        raise HTTPException(status_code=404, detail="Computer not found")

    await db.commit()
    return WaitlistResponse.model_validate(waitlist_entry)


@router.get("/computers/{computer_id}/waitlist", response_model=dict)
async def get_waitlist(
    computer_id: int,
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Get the waitlist queue for a computer."""
    queue = await computer_service.get_waitlist_queue(db, computer_id)

    return {
        "computer_id": computer_id,
        "queue_length": len(queue),
        "queue": [WaitlistResponse.model_validate(w) for w in queue],
    }


# Usage Statistics Endpoints

@router.get("/computers/{computer_id}/stats", response_model=dict)
async def get_computer_stats(
    computer_id: int,
    days: int = Query(7, ge=1, le=90),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    """Get usage statistics for a computer (staff only)."""
    if not current_user.role in _STAFF_ROLES:
        raise HTTPException(status_code=403, detail="Staff access required")

    from sqlalchemy import select
    from datetime import timedelta

    computer = await db.get(Computer, computer_id)
    if not computer:
        raise HTTPException(status_code=404, detail="Computer not found")

    # Get stats for the requested period
    date_from = datetime.now() - timedelta(days=days)

    query = (
        select(ComputerUsageStats)
        .where(ComputerUsageStats.computer_id == computer_id)
        .where(ComputerUsageStats.date >= date_from)
        .order_by(ComputerUsageStats.date.desc())
    )

    result = await db.execute(query)
