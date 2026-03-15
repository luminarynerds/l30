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

@router.post("/extensions/{extension_id}/approve", response_model=ExtensionRequestResponse)
async def approve_extension(
    extension_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ExtensionRequestResponse:
    """Approve a session extension request (staff only)."""
    if not current_user.role in _STAFF_ROLES:
        raise HTTPException(status_code=403, detail="Staff access required")

    extension_request = await db.get(SessionExtensionRequest, extension_id)
    if not extension_request:
        raise HTTPException(status_code=404, detail="Extension request not found")

    approved = await computer_service.approve_extension(
        db, extension_id, current_user.id
    )

    await db.commit()
    return ExtensionRequestResponse.model_validate(approved)


# Guest Pass Endpoints

@router.post("/guest-passes", response_model=GuestPassResponse, status_code=201)
async def create_guest_pass(
    request: GuestPassCreateRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> GuestPassResponse:
    """Create a guest pass for non-cardholders (staff only)."""
    if not current_user.role in _STAFF_ROLES:
        raise HTTPException(status_code=403, detail="Staff access required")

    guest_pass = await computer_service.create_guest_pass(
        db,
        guest_name=request.guest_name,
        guest_email=request.guest_email,
        guest_phone=request.guest_phone,
        max_sessions=request.max_sessions,
        max_duration_minutes=request.max_duration_minutes_per_session,
        issued_by_staff_id=current_user.id,
        allowed_computer_types=request.allowed_computer_types,
    )

    await db.commit()
    return GuestPassResponse.model_validate(guest_pass)


@router.get("/guest-passes/{pass_code}", response_model=GuestPassResponse)
async def validate_guest_pass(
    pass_code: str,
    db: AsyncSession = Depends(get_db),
) -> GuestPassResponse:
    """Validate a guest pass code."""
    guest_pass = await computer_service.validate_guest_pass(db, pass_code)

    if not guest_pass:
        raise HTTPException(status_code=404, detail="Invalid guest pass")

    return GuestPassResponse.model_validate(guest_pass)


# Waitlist Endpoints

