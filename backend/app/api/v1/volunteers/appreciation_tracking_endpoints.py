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


@router.post("/{volunteer_id}/appreciation", dependencies=[Depends(require_staff)])
async def record_appreciation(
    volunteer_id: int,
    appreciation_type: str,
    description: str,
    reason: Optional[str] = None,
    occasion: Optional[str] = None,
    made_public: bool = False,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Record appreciation for volunteer."""
    try:
        record = await AppreciationService.record_appreciation(
            db=db,
            volunteer_id=volunteer_id,
            appreciation_type=appreciation_type,
            description=description,
            given_by_id=current_user.id,
            reason=reason,
            occasion=occasion,
            made_public=made_public
        )
        return {
            "id": record.id,
            "volunteer_id": volunteer_id,
            "appreciation_type": appreciation_type,
            "given_at": record.given_at,
            "message": "Appreciation recorded"
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/{volunteer_id}/appreciation")
async def get_volunteer_appreciation(
    volunteer_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get appreciation history for volunteer."""
    result = await db.execute(
        select(AppreciationRecord)
        .where(AppreciationRecord.volunteer_id == volunteer_id)
        .order_by(AppreciationRecord.given_at.desc())
    )
    records = result.scalars().all()

    return [
        {
            "id": record.id,
            "appreciation_type": record.appreciation_type,
            "description": record.description,
            "reason": record.reason,
            "given_at": record.given_at,
            "made_public": record.made_public
        }
        for record in records
    ]


