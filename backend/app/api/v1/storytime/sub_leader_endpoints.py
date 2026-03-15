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


@router.post("/sub-leaders", response_model=StorytimeSubLeaderResponse)
async def create_sub_leader(
    leader: StorytimeSubLeaderCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new sub storytime leader."""
    db_leader = StorytimeSubLeader(**leader.dict())
    db.add(db_leader)
    await db.flush()
    await db.refresh(db_leader)
    return db_leader


@router.get("/sub-leaders", response_model=List[StorytimeSubLeaderResponse])
async def list_sub_leaders(
    status: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List sub storytime leaders."""
    stmt = select(StorytimeSubLeader)
    if status:
        stmt = stmt.where(StorytimeSubLeader.status == status)
    stmt = stmt.offset(skip).limit(limit)
    result = await db.execute(stmt)
    return result.scalars().all()


@router.patch("/sub-leaders/{leader_id}", response_model=StorytimeSubLeaderResponse)
async def update_sub_leader(
    leader_id: int,
    leader_update: StorytimeSubLeaderUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a sub storytime leader."""
    result = await db.execute(
        select(StorytimeSubLeader).where(StorytimeSubLeader.id == leader_id)
    )
    leader = result.scalars().first()
    if not leader:
        raise HTTPException(status_code=404, detail="Sub leader not found")

    update_data = leader_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(leader, field, value)

    await db.flush()
    await db.refresh(leader)
    return leader


@router.post("/sub-leader-assignments", response_model=SubLeaderAssignmentResponse)
async def create_assignment(
    assignment: SubLeaderAssignmentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a sub leader assignment."""
    db_assignment = SubLeaderAssignment(**assignment.dict())
    db.add(db_assignment)
    await db.flush()
    await db.refresh(db_assignment)
    return db_assignment


@router.get("/sub-leader-assignments/{session_id}", response_model=List[SubLeaderAssignmentResponse])
async def get_session_assignments(
    session_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get sub leader assignments for a session."""
    result = await db.execute(
        select(SubLeaderAssignment).where(
            SubLeaderAssignment.session_id == session_id
        )
    )
    return result.scalars().all()


