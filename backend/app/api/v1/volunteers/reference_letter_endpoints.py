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


@router.post("/{volunteer_id}/reference-letter", dependencies=[Depends(require_staff)])
async def generate_reference_letter(
    volunteer_id: int,
    purpose: str,
    recipient_name: Optional[str] = None,
    recipient_organization: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Generate reference letter for volunteer."""
    try:
        letter = await ReferenceLetterService.generate_reference_letter(
            db=db,
            volunteer_id=volunteer_id,
            purpose=purpose,
            generated_by_id=current_user.id,
            recipient_name=recipient_name,
            recipient_organization=recipient_organization
        )
        return {
            "id": letter.id,
            "volunteer_id": volunteer_id,
            "purpose": purpose,
            "title": letter.letter_title,
            "message": "Reference letter generated"
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/{volunteer_id}/reference-letters")
async def get_volunteer_reference_letters(
    volunteer_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get volunteer's reference letters."""
    result = await db.execute(
        select(ReferenceLetter)
        .where(ReferenceLetter.volunteer_id == volunteer_id)
    )
    letters = result.scalars().all()

    return [
        {
            "id": letter.id,
            "purpose": letter.purpose,
            "recipient_name": letter.recipient_name,
            "generated_at": letter.generated_at,
            "shared_with_volunteer_at": letter.shared_with_volunteer_at
        }
        for letter in letters
    ]


