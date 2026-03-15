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


@router.post("/apply", status_code=status.HTTP_201_CREATED)
async def apply_as_volunteer(
    application_data: dict,
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """Submit a volunteer application."""
    try:
        application = await VolunteerApplicationService.submit_application(
            db=db,
            user_id=current_user.id,
            application_data=application_data
        )
        return {
            "id": application.id,
            "status": application.status,
            "submitted_at": application.submitted_at,
            "message": "Application started. Complete and submit when ready."
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.post("/apply/submit/{application_id}")
async def submit_application_for_review(
    application_id: int,
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """Submit volunteer application for review."""
    try:
        # Verify user owns the application
        result = await db.execute(
            select(VolunteerApplication)
            .where(VolunteerApplication.id == application_id)
        )
        application = result.scalar_one_or_none()
        if not application or application.user_id != current_user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your application")

        application = await VolunteerApplicationService.submit_application_for_review(
            db=db,
            application_id=application_id
        )
        return {
            "id": application.id,
            "status": application.status,
            "submitted_at": application.submitted_at,
            "message": "Application submitted for review"
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/me")
async def get_my_volunteer_profile(
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """Get current user's volunteer profile."""
    volunteer = await VolunteerProfileService.get_volunteer_by_user(
        db=db,
        user_id=current_user.id
    )

    if not volunteer:
        return {"message": "No volunteer profile found"}

    result = await db.execute(
        select(Volunteer)
        .where(Volunteer.id == volunteer.id)
    )
    volunteer = result.scalar_one_or_none()

    return {
        "id": volunteer.id,
        "status": volunteer.status,
        "primary_role_category": volunteer.primary_role_category,
        "total_hours": volunteer.total_hours,
        "total_shifts": volunteer.total_shifts,
        "last_active_at": volunteer.last_active_at,
        "phone": volunteer.phone,
        "max_hours_per_week": volunteer.max_hours_per_week
    }


