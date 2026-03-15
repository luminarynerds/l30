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


@router.get("/applications", dependencies=[Depends(require_staff)])
async def list_volunteer_applications(
    status: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
):
    """List volunteer applications for staff review."""
    query = select(VolunteerApplication)

    if status:
        query = query.where(VolunteerApplication.status == status)

    result = await db.execute(query)
    applications = result.scalars().all()

    return [
        {
            "id": app.id,
            "user_id": app.user_id,
            "status": app.status,
            "submitted_at": app.submitted_at,
            "preferred_roles": app.preferred_roles,
            "availability_hours_per_week": app.availability_hours_per_week
        }
        for app in applications
    ]


@router.post("/applications/{app_id}/review", dependencies=[Depends(require_staff)])
async def review_application(
    app_id: int,
    status: str,
    review_notes: Optional[str] = None,
    approval_data: Optional[dict] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Review volunteer application."""
    try:
        if status == "approved":
            application, volunteer = await VolunteerApplicationService.approve_and_create_profile(
                db=db,
                application_id=app_id,
                approver_id=current_user.id
            )
            return {
                "application_id": application.id,
                "volunteer_id": volunteer.id,
                "message": "Application approved and volunteer profile created"
            }
        else:
            application = await VolunteerApplicationService.review_application(
                db=db,
                application_id=app_id,
                reviewer_id=current_user.id,
                status=status,
                review_notes=review_notes
            )
            return {
                "application_id": application.id,
                "status": application.status,
                "message": f"Application status updated to {status}"
            }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


