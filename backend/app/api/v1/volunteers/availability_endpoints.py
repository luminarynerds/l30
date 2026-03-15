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


@router.post("/{volunteer_id}/availability")
async def set_availability(
    volunteer_id: int,
    availability_data: dict,
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """Set volunteer availability preferences."""
    try:
        preference = await AvailabilityService.set_availability(
            db=db,
            volunteer_id=volunteer_id,
            availability_data=availability_data
        )
        return {
            "volunteer_id": volunteer_id,
            "availability_type": preference.availability_type,
            "available_days": preference.available_days,
            "max_hours_per_week": preference.max_hours_per_week,
            "message": "Availability preferences updated"
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


