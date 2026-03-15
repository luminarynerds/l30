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


class VolunteerRoleOption(BaseModel):
    """Volunteer role configuration option."""
    key: str
    label: str
    description: str


class SkillLevelOption(BaseModel):
    """Skill proficiency level option."""
    key: str
    label: str
    description: str


@router.get("/config/roles", response_model=List[VolunteerRoleOption])
async def get_volunteer_roles(
    current_user: User = Depends(require_authenticated),
):
    """Get list of available volunteer role options for form population."""
    role_descriptions = {
        "delivery": "Deliver library materials to home delivery patrons",
        "programming": "Assist with library programs and events",
        "tech_support": "Help patrons with technology and digital resources",
        "shelving": "Shelve returned materials and maintain collection organization",
        "reader_advisory": "Provide reading recommendations and book suggestions",
        "administrative": "Assist with office tasks and administrative support",
        "patron_services": "Help patrons at service desks and answer questions",
        "community_outreach": "Engage with the community and promote library services",
        "cataloging": "Help catalog and process new materials",
        "makerspace": "Assist patrons in makerspaces and with creative technology",
        "other": "Other volunteer opportunities"
    }

    return [
        VolunteerRoleOption(
            key=role.value,
            label=role.value.replace("_", " ").title(),
            description=role_descriptions.get(role.value, "")
        )
        for role in VolunteerRoleCategory
    ]


@router.get("/config/skill-levels", response_model=List[SkillLevelOption])
async def get_skill_levels(
    current_user: User = Depends(require_authenticated),
):
    """Get list of available skill proficiency levels for form population."""
    levels = [
        SkillLevelOption(
            key="beginner",
            label="Beginner",
            description="Just starting out, learning the basics"
        ),
        SkillLevelOption(
            key="intermediate",
            label="Intermediate",
            description="Comfortable with fundamentals, growing experience"
        ),
        SkillLevelOption(
            key="advanced",
            label="Advanced",
            description="Strong proficiency, can work independently"
        ),
        SkillLevelOption(
            key="expert",
            label="Expert",
            description="Mastery level, can mentor others"
        ),
    ]

    return levels
