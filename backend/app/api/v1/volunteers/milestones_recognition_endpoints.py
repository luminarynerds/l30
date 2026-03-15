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


@router.get("/{volunteer_id}/milestones")
async def get_volunteer_milestones(
    volunteer_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get volunteer milestone achievements."""
    result = await db.execute(
        select(VolunteerMilestone)
        .where(VolunteerMilestone.volunteer_id == volunteer_id)
        .order_by(VolunteerMilestone.achieved_at.desc())
    )
    milestones = result.scalars().all()

    return [
        {
            "id": milestone.id,
            "milestone_type": milestone.milestone_type,
            "achievement_value": milestone.achievement_value,
            "achieved_at": milestone.achieved_at,
            "celebration_message": milestone.celebration_message
        }
        for milestone in milestones
    ]


@router.post("/{volunteer_id}/recognition", dependencies=[Depends(require_staff)])
async def record_recognition(
    volunteer_id: int,
    recognition_data: dict,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Record recognition/award for volunteer."""
    try:
        award = await RecognitionAward(
            volunteer_id=volunteer_id,
            awarded_by_id=current_user.id,
            **recognition_data
        )
        db.add(award)
        await db.commit()
        return {
            "id": award.id,
            "award_name": award.award_name,
            "award_type": award.award_type,
            "message": "Recognition recorded"
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


