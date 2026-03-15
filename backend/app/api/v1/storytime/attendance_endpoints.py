"""
API endpoints for storytime program management.

Provides endpoints for:
- Storytime series management
- Session scheduling
- Attendance tracking
- Theme and book management
- Craft supply planning
- Caregiver communication
- Sub leader scheduling
- Annual planning
"""

from datetime import datetime, date, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ..dependencies import get_current_user
from ....models import (
    User, StorytimeSeries, StorytimeSession, StorytimeAttendance, RepeatAttendee,
    StorytimeTheme, StorytimeBook, StorytimeSong, StorytimeRhyme, StorytimeCraft,
    CraftSupplyInventory, CaregiverContact, CaregiverCommunication,
    StorytimeSubLeader, SubLeaderAssignment, StorytimeAnnualPlan,
    StorytimeMonthlyPlan, WeatherAlert
)
from ....schemas import (
    StorytimeSeriesCreate, StorytimeSeriesUpdate, StorytimeSeriesResponse,
    StorytimeSessionCreate, StorytimeSessionUpdate, StorytimeSessionResponse,
    StorytimeAttendanceCreate, StorytimeAttendanceResponse,
    StorytimeThemeCreate, StorytimeThemeUpdate, StorytimeThemeResponse,
    StorytimeBookCreate, StorytimeBookUpdate, StorytimeBookResponse,
    StorytimeSongCreate, StorytimeSongResponse,
    StorytimeRhymeCreate, StorytimeRhymeResponse,
    StorytimeCraftCreate, StorytimeCraftResponse,
    CraftSupplyInventoryCreate, CraftSupplyInventoryResponse,
    CaregiverContactCreate, CaregiverContactUpdate, CaregiverContactResponse,
    CaregiverCommunicationCreate, CaregiverCommunicationResponse,
    StorytimeSubLeaderCreate, StorytimeSubLeaderUpdate, StorytimeSubLeaderResponse,
    SubLeaderAssignmentCreate, SubLeaderAssignmentResponse,
    StorytimeAnnualPlanCreate, StorytimeAnnualPlanResponse,
    StorytimeMonthlyPlanCreate, StorytimeMonthlyPlanResponse,
    WeatherAlertCreate, WeatherAlertResponse, WeatherCancellationApplyRequest,
    RepeatAttendeeResponse,
)


router = APIRouter()

from .common import *


@router.post("/attendance", response_model=StorytimeAttendanceResponse)
async def record_attendance(
    attendance: StorytimeAttendanceCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Record attendance for a storytime session (walk-in)."""
    db_attendance = StorytimeAttendance(**attendance.dict())
    db.add(db_attendance)

    # Update session actual attendance
    result = await db.execute(
        select(StorytimeSession).where(
            StorytimeSession.id == attendance.session_id
        )
    )
    session = result.scalars().first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    session.actual_attendance = (session.actual_attendance or 0) + 1

    # Track repeat attendees for recognition workflows
    caregiver_identifier = _build_caregiver_identifier(attendance)
    if caregiver_identifier:
        repeat_result = await db.execute(
            select(RepeatAttendee).where(RepeatAttendee.caregiver_identifier == caregiver_identifier)
        )
        repeat_attendee = repeat_result.scalars().first()

        if repeat_attendee:
            repeat_attendee.total_sessions_attended += 1
            repeat_attendee.last_attended_date = session.session_date
        else:
            repeat_attendee = RepeatAttendee(
                session_id=session.id,
                caregiver_identifier=caregiver_identifier,
                caregiver_name=attendance.caregiver_name,
                caregiver_email=attendance.caregiver_email,
                first_attended_date=session.session_date,
                last_attended_date=session.session_date,
                total_sessions_attended=1,
                prefers_contact=bool(attendance.caregiver_email or attendance.caregiver_phone),
            )
            db.add(repeat_attendee)

        recognition_status, recognition_badges = _recognition_from_total_sessions(
            repeat_attendee.total_sessions_attended
        )
        repeat_attendee.recognition_status = recognition_status
        repeat_attendee.recognition_badges = recognition_badges

    await db.flush()
    await db.refresh(db_attendance)
    return db_attendance


@router.get("/attendance/{session_id}", response_model=List[StorytimeAttendanceResponse])
async def get_session_attendance(
    session_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get attendance records for a session."""
    result = await db.execute(
        select(StorytimeAttendance)
        .where(StorytimeAttendance.session_id == session_id)
        .offset(skip).limit(limit)
    )
    return result.scalars().all()


@router.get("/repeat-attendees", response_model=List[RepeatAttendeeResponse])
async def list_repeat_attendees(
    recognition_status: Optional[str] = None,
    minimum_sessions: int = Query(1, ge=1),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List repeat attendees for recognition and caregiver follow-up workflows."""
    stmt = select(RepeatAttendee).where(RepeatAttendee.total_sessions_attended >= minimum_sessions)
    if recognition_status:
        stmt = stmt.where(RepeatAttendee.recognition_status == recognition_status)
    stmt = stmt.order_by(RepeatAttendee.total_sessions_attended.desc()).offset(skip).limit(limit)
    result = await db.execute(stmt)
    return result.scalars().all()


