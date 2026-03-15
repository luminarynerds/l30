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


@router.post("/{volunteer_id}/training/{training_type_id}", dependencies=[Depends(require_staff)])
async def assign_training(
    volunteer_id: int,
    training_type_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Assign training to volunteer."""
    try:
        training = await TrainingService.assign_training(
            db=db,
            volunteer_id=volunteer_id,
            training_type_id=training_type_id
        )
        return {
            "id": training.id,
            "volunteer_id": volunteer_id,
            "training_type_id": training_type_id,
            "status": training.status,
            "message": "Training assigned"
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.post("/{volunteer_id}/training/{training_id}/complete", dependencies=[Depends(require_staff)])
async def mark_training_complete(
    volunteer_id: int,
    training_id: int,
    trainer_id: Optional[int] = None,
    completion_notes: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
):
    """Mark training as completed."""
    try:
        training = await TrainingService.complete_training(
            db=db,
            training_id=training_id,
            trainer_id=trainer_id,
            completion_notes=completion_notes
        )
        return {
            "id": training.id,
            "status": training.status,
            "completed_at": training.completed_at,
            "message": "Training marked complete"
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/{volunteer_id}/training")
async def get_volunteer_training(
    volunteer_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get volunteer's training records."""
    result = await db.execute(
        select(TrainingRecord)
        .where(TrainingRecord.volunteer_id == volunteer_id)
    )
    records = result.scalars().all()

    return [
        {
            "id": record.id,
            "training_type_id": record.training_type_id,
            "status": record.status,
            "completed_at": record.completed_at,
            "expires_at": record.expires_at
        }
        for record in records
    ]


