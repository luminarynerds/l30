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


@router.post("/background-checks/{volunteer_id}", dependencies=[Depends(require_staff)])
async def initiate_background_check(
    volunteer_id: int,
    check_type: str = "criminal_record",
    provider_name: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
):
    """Initiate background check for volunteer."""
    try:
        bg_check = await BackgroundCheckService.create_background_check(
            db=db,
            volunteer_id=volunteer_id,
            check_type=check_type
        )

        if provider_name:
            bg_check = await BackgroundCheckService.mark_check_in_progress(
                db=db,
                check_id=bg_check.id,
                provider_name=provider_name,
                provider_reference_id=f"REF-{bg_check.id}"
            )

        return {
            "id": bg_check.id,
            "volunteer_id": volunteer_id,
            "status": bg_check.status,
            "message": "Background check initiated"
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/{volunteer_id}/background-check")
async def get_background_check(
    volunteer_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get background check status for volunteer."""
    result = await db.execute(
        select(BackgroundCheck)
        .where(BackgroundCheck.volunteer_id == volunteer_id)
    )
    bg_check = result.scalar_one_or_none()

    if not bg_check:
        return {"message": "No background check found"}

    return {
        "id": bg_check.id,
        "status": bg_check.status,
        "completed_at": bg_check.completed_at,
        "expires_at": bg_check.expires_at,
        "result_summary": bg_check.result_summary,
        "issues_found": bg_check.issues_found
    }


