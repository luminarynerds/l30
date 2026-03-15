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


@router.post("/{volunteer_id}/hours/log")
async def log_volunteer_hours(
    volunteer_id: int,
    log_data: dict,
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """Log volunteer hours."""
    try:
        # Verify permission (volunteer or staff)
        volunteer = await VolunteerProfileService.get_volunteer_profile(db, volunteer_id)
        if not volunteer or (volunteer.user_id != current_user.id and current_user.role != UserRole.STAFF):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")

        hour_log = await HourLogService.log_hours(
            db=db,
            volunteer_id=volunteer_id,
            **log_data
        )
        return {
            "id": hour_log.id,
            "volunteer_id": volunteer_id,
            "hours": hour_log.hours,
            "status": hour_log.status,
            "message": "Hours logged successfully"
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.post("/hour-logs/{log_id}/verify", dependencies=[Depends(require_staff)])
async def verify_hours(
    log_id: int,
    verification_notes: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Verify volunteer hours."""
    try:
        hour_log = await HourLogService.verify_hours(
            db=db,
            log_id=log_id,
            verifier_id=current_user.id,
            verification_notes=verification_notes
        )
        return {
            "id": hour_log.id,
            "status": hour_log.status,
            "verified_at": hour_log.verified_at,
            "message": "Hours verified successfully"
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/{volunteer_id}/hours")
async def get_volunteer_hours(
    volunteer_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get volunteer hour logs."""
    result = await db.execute(
        select(GeneralVolunteerHourLog)
        .where(GeneralVolunteerHourLog.volunteer_id == volunteer_id)
        .order_by(GeneralVolunteerHourLog.log_date.desc())
    )
    logs = result.scalars().all()

    total_hours = sum(log.hours for log in logs if log.status == "verified")
    pending_hours = sum(log.hours for log in logs if log.status == "submitted")

    return {
        "logs": [
            {
                "id": log.id,
                "date": log.log_date,
                "hours": log.hours,
                "activity_type": log.activity_type,
                "status": log.status
            }
            for log in logs
        ],
        "total_verified_hours": total_hours,
        "pending_hours": pending_hours
    }


