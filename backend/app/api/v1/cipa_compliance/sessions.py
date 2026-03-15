import logging
import secrets
from datetime import datetime, timedelta, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import and_, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....models.cipa_compliance import *
from ....models.user import User, UserRole
from ....schemas.cipa_compliance import *
from ..auth import get_current_user, get_current_user_optional
from ..dependencies import require_staff

logger = logging.getLogger(__name__)
router = APIRouter()

# =============================================================================


@router.get("/session/start", response_model=ComputerSessionResponse, status_code=status.HTTP_201_CREATED)
@router.post("/session/start", response_model=ComputerSessionResponse, status_code=status.HTTP_201_CREATED)
async def start_computer_session(
    request: Request,
    session_request: ComputerSessionStart,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """
    Start a new computer session.

    Records session start for usage tracking and CIPA compliance.
    Automatically applies appropriate content filtering based on patron type.
    """
    # Check for existing active session on this workstation
    existing = await db.execute(
        select(ComputerSession).where(
            and_(
                ComputerSession.workstation_id == session_request.workstation_id,
                ComputerSession.status == ComputerSessionStatus.ACTIVE,
            )
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Workstation already has an active session"
        )

    # Determine patron info
    patron_id = session_request.patron_id or (current_user.id if current_user else None)
    is_minor = False
    patron_type = None

    if patron_id:
        patron_result = await db.execute(select(User).where(User.id == patron_id))
        patron = patron_result.scalar_one_or_none()
        if patron:
            is_minor = patron.is_minor
            patron_type = patron.patron_type

    # Generate session token
    session_token = secrets.token_urlsafe(32)

    # Calculate scheduled end (2 hours default)
    now = datetime.now(timezone.utc)
    max_duration = 120  # minutes
    scheduled_end = now + timedelta(minutes=max_duration)

    # Check for active bypass on this workstation
    bypass_result = await db.execute(
        select(FilterBypassModel).where(
            and_(
                FilterBypassModel.workstation_id == session_request.workstation_id,
                FilterBypassModel.status == BypassStatus.ACTIVE,
                FilterBypassModel.bypass_start <= now,
                FilterBypassModel.bypass_end > now,
            )
        )
    )
    active_bypass = bypass_result.scalar_one_or_none()

    # Create session
    session = ComputerSession(
        patron_id=patron_id,
        session_token=session_token,
        status=ComputerSessionStatus.ACTIVE,
        is_minor=is_minor,
        patron_type=patron_type,
        workstation_id=session_request.workstation_id,
        policy_acceptance_id=session_request.policy_acceptance_id,
        active_bypass_id=active_bypass.id if active_bypass else None,
        content_filtering_enabled=active_bypass is None,  # Disabled if bypass active
        minor_filtering_enabled=is_minor,
        scheduled_end=scheduled_end,
        max_duration_minutes=max_duration,
        ip_address=request.client.host if request.client else None,
    )
    db.add(session)
    await db.commit()
    await db.refresh(session)

    logger.info(
        f"Computer session started: workstation={session_request.workstation_id}, "
        f"patron_id={patron_id}, is_minor={is_minor}"
    )

    return ComputerSessionResponse(
        id=session.id,
        session_token=session_token,
        patron_id=patron_id,
        patron_name=patron.full_name if patron_id and patron else None,
        workstation_id=session.workstation_id,
        branch_location=session.branch_location,
        status=session.status.value,
        is_minor=is_minor,
        content_filtering_enabled=session.content_filtering_enabled,
        minor_filtering_enabled=session.minor_filtering_enabled,
        started_at=session.started_at,
        scheduled_end=session.scheduled_end,
        ended_at=session.ended_at,
        duration_minutes=session.duration_minutes,
        max_duration_minutes=session.max_duration_minutes,
        extension_count=session.extension_count,
        is_overtime=session.is_overtime,
    )


@router.get("/session/{session_id}/end", response_model=ComputerSessionResponse)
@router.post("/session/{session_id}/end", response_model=ComputerSessionResponse)
async def end_computer_session(
    session_id: int,
    end_request: Optional[ComputerSessionEnd] = None,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """
    End a computer session.

    Records session end time for usage statistics and E-rate reporting.
    """
    session = await get_or_404(db, ComputerSession, session_id, "Session not found")

    if session.status != ComputerSessionStatus.ACTIVE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Session is not active (status: {session.status.value})"
        )

    # End the session
    session.status = ComputerSessionStatus.ENDED
    session.ended_at = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(session)

    # Get patron name for response
    patron_name = None
    if session.patron_id:
        patron_result = await db.execute(select(User).where(User.id == session.patron_id))
        patron = patron_result.scalar_one_or_none()
        patron_name = patron.full_name if patron else None

    logger.info(
        f"Computer session ended: session_id={session_id}, "
        f"duration={session.duration_minutes}min"
    )

    return ComputerSessionResponse(
        id=session.id,
        session_token=session.session_token,
        patron_id=session.patron_id,
        patron_name=patron_name,
        workstation_id=session.workstation_id,
        branch_location=session.branch_location,
        status=session.status.value,
        is_minor=session.is_minor,
        content_filtering_enabled=session.content_filtering_enabled,
        minor_filtering_enabled=session.minor_filtering_enabled,
        started_at=session.started_at,
        scheduled_end=session.scheduled_end,
        ended_at=session.ended_at,
        duration_minutes=session.duration_minutes,
        max_duration_minutes=session.max_duration_minutes,
        extension_count=session.extension_count,
        is_overtime=session.is_overtime,
    )


@router.get("/sessions/active", response_model=ActiveSessionsResponse)
async def get_active_sessions(
    branch_location: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    staff_user: User = Depends(require_staff),
):
    """
    Get all active computer sessions (staff only).

    Provides real-time view of computer lab usage for monitoring.
    """
    query = select(ComputerSession).where(
        ComputerSession.status == ComputerSessionStatus.ACTIVE
    )

    if branch_location:
        query = query.where(ComputerSession.branch_location == branch_location)

    result = await db.execute(query.order_by(ComputerSession.started_at))
    sessions = result.scalars().all()

    # Build response with patron names
    session_responses = []
    overtime_count = 0

    for session in sessions:
        patron_name = None
        if session.patron_id:
            patron_result = await db.execute(select(User).where(User.id == session.patron_id))
            patron = patron_result.scalar_one_or_none()
            patron_name = patron.full_name if patron else None

        if session.is_overtime:
            overtime_count += 1

        session_responses.append(ComputerSessionResponse(
            id=session.id,
            session_token=session.session_token,
            patron_id=session.patron_id,
            patron_name=patron_name,
            workstation_id=session.workstation_id,
            branch_location=session.branch_location,
            status=session.status.value,
            is_minor=session.is_minor,
            content_filtering_enabled=session.content_filtering_enabled,
            minor_filtering_enabled=session.minor_filtering_enabled,
            started_at=session.started_at,
            scheduled_end=session.scheduled_end,
            ended_at=session.ended_at,
            duration_minutes=session.duration_minutes,
            max_duration_minutes=session.max_duration_minutes,
            extension_count=session.extension_count,
            is_overtime=session.is_overtime,
        ))

    # Get unique workstations in use
    workstations_in_use = len(set(s.workstation_id for s in sessions))

    return ActiveSessionsResponse(
        sessions=session_responses,
        total_active=len(sessions),
        total_overtime=overtime_count,
        workstations_in_use=workstations_in_use,
        workstations_available=12 - workstations_in_use,  # Assuming 12 workstations
    )


