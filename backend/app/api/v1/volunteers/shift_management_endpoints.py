"""
Comprehensive Volunteer Management API Endpoints

Provides endpoints for:
- Volunteer application and onboarding
- Background check tracking
- Training completion records
- Shift scheduling and sign-up
- Hour logging and verification
- Recognition milestones
- Skill matching to opportunities
- Availability preferences
- Communication tools
- Reference letter generation
- Volunteer appreciation tracking
"""
from datetime import date, datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....models.user import User, UserRole
from ....models.volunteer import (
    AppreciationRecord, AvailabilityPreference, BackgroundCheck,
    ReferenceLetter, RecognitionAward, ShiftSignup, SkillMatch,
    SkillOpportunity, TrainingRecord, TrainingType, Volunteer,
    VolunteerApplication, VolunteerCommunication, GeneralVolunteerHourLog,
    VolunteerMilestone, VolunteerShift, VolunteerSkill, VolunteerRoleCategory
)
from ....services.volunteer_service import (
    AppreciationService, AvailabilityService, BackgroundCheckService,
    CommunicationService, HourLogService, MilestoneService,
    ReferenceLetterService, ShiftService, SkillMatchingService,
    TrainingService, VolunteerApplicationService,
    VolunteerProfileService
)
from ..auth import get_current_user
from ..dependencies import require_authenticated, require_staff


router = APIRouter()


@router.post("/shifts", dependencies=[Depends(require_staff)])
async def create_shift(
    shift_data: dict,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a volunteer shift."""
    try:
        shift = await ShiftService.create_shift(
            db=db,
            shift_data=shift_data,
            created_by_id=current_user.id
        )
        return {
            "id": shift.id,
            "title": shift.title,
            "shift_date": shift.shift_date,
            "volunteers_needed": shift.volunteers_needed,
            "message": "Shift created"
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/shifts")
async def list_available_shifts(
    role_category: Optional[str] = Query(None),
    from_date: Optional[date] = Query(None),
    db: AsyncSession = Depends(get_db),
):
    """List available volunteer shifts."""
    query = select(VolunteerShift).where(VolunteerShift.cancelled == False)

    if role_category:
        query = query.where(VolunteerShift.role_category == role_category)

    if from_date:
        query = query.where(VolunteerShift.shift_date >= from_date)

    query = query.order_by(VolunteerShift.shift_date)

    result = await db.execute(query)
    shifts = result.scalars().all()

    return [
        {
            "id": shift.id,
            "title": shift.title,
            "description": shift.description,
            "shift_date": shift.shift_date,
            "start_time": shift.start_time,
            "end_time": shift.end_time,
            "location": shift.location,
            "volunteers_needed": shift.volunteers_needed,
            "volunteers_signed_up": shift.volunteers_signed_up,
            "spots_available": max(0, shift.volunteers_needed - shift.volunteers_signed_up)
        }
        for shift in shifts
    ]


@router.post("/shifts/{shift_id}/signup")
async def signup_for_shift(
    shift_id: int,
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """Sign up for a volunteer shift."""
    try:
        # Get volunteer profile
        volunteer = await get_or_404(db, Volunteer, current_user.id, "Volunteer profile not found")

        signup = await ShiftService.signup_for_shift(
            db=db,
            shift_id=shift_id,
            volunteer_id=volunteer.id
        )
        return {
            "signup_id": signup.id,
            "shift_id": shift_id,
            "status": signup.status,
            "message": "Successfully signed up for shift"
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.post("/signups/{signup_id}/confirm", dependencies=[Depends(require_staff)])
async def confirm_shift_signup(
    signup_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Confirm a shift signup."""
    try:
        signup = await ShiftService.confirm_signup(
            db=db,
            signup_id=signup_id
        )
        return {
            "signup_id": signup.id,
            "status": signup.status,
            "confirmed_at": signup.confirmed_at,
            "message": "Shift signup confirmed"
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


