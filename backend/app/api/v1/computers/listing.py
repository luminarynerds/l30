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

@router.get("", response_model=ComputerListResponse)
async def list_computers(
    db: AsyncSession = Depends(get_db),
    computer_type: Optional[str] = Query(None),
    branch_id: Optional[int] = Query(None),
    is_active: Optional[bool] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
) -> ComputerListResponse:
    """List available public computers with optional filtering."""
    from sqlalchemy import select

    query = select(Computer)

    if is_active is not None:
        query = query.where(Computer.is_active == is_active)

    if computer_type:
        query = query.where(Computer.computer_type == computer_type)

    if branch_id:
        query = query.where(Computer.branch_id == branch_id)

    query = query.offset(skip).limit(limit)

    result = await db.execute(query)
    computers = list(result.scalars())

    total_count_result = await db.execute(select(sqlfunc.count(Computer.id)))
    total_count = total_count_result.scalar() or 0

    return ComputerListResponse(
        total=total_count,
        skip=skip,
        limit=limit,
        items=[ComputerResponse.model_validate(c) for c in computers],
    )


@router.get("/available")
async def get_available_computers(
    start_time: datetime = Query(...),
    duration_minutes: int = Query(..., gt=0),
    computer_type: Optional[str] = Query(None),
    branch_id: Optional[int] = Query(None),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Get list of available computers for a given time slot."""
    computers = await computer_service.get_available_computers(
        db, start_time, duration_minutes, computer_type, branch_id
    )

    return {
        "available_count": len(computers),
        "computers": [ComputerResponse.model_validate(c) for c in computers],
    }


# Reservation Endpoints

