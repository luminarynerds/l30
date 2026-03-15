"""School reading partnerships module."""
import json
import logging
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel
from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....core.rate_limit import limiter
from ....models.outreach import OutreachPartner, BulkCheckout, PartnershipTier, PartnerStatus
from ....models.reading import (
    ReadingLogEntry, ReadingProgram, ReadingRegistration,
    SchoolBadge, SchoolBadgeEarned, SharedReadingList, SharedReadingListItem,
    FamilyReadingChallenge, FamilyChallenggeRegistration,
    TakeHomeReadingBundle, BundleDistribution,
    TeacherTrainingModule, TrainingCompletion,
    ReadingAmbassadorCertification,
    LibrarianConsultationSlot, ConsultationAttendee,
)
from ....models.user import User, UserRole
from ....schemas.reading import (
    SchoolBadgeCreate, SchoolBadgeResponse,
    SharedReadingListCreate, SharedReadingListItemCreate,
    SharedReadingListItemResponse, SharedReadingListResponse,
    FamilyReadingChallengeCreate, FamilyReadingChallengeResponse,
    FamilyChallengRegistrationCreate, FamilyChallengRegistrationResponse,
    TakeHomeReadingBundleCreate, TakeHomeReadingBundleResponse,
    TeacherTrainingModuleCreate, TeacherTrainingModuleResponse,
    TrainingCompletionResponse,
    ReadingAmbassadorCertificationCreate, ReadingAmbassadorCertificationResponse,
    LibrarianConsultationSlotCreate, LibrarianConsultationSlotResponse,
)
from ..auth import get_current_user

logger = logging.getLogger(__name__)

from .common import require_staff, require_teacher_or_staff

router = APIRouter()

# ============================================================================


class TeacherDashboardData(BaseModel):
    """Teacher dashboard data model."""
    school_id: int
    school_name: str
    active_reading_programs: List[dict]
    student_registration_count: int
    recent_reading_activity: List[dict]
    class_progress_summary: dict
    school_badges_available: List[SchoolBadgeResponse]


@router.get("/teacher-dashboard/{school_id}", response_model=dict)
@limiter.limit("120/minute")
async def get_teacher_dashboard(
    request: Request,
    school_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get teacher dashboard data for a school."""
    require_teacher_or_staff(current_user)

    # Get school
    school = await get_or_404(db, OutreachPartner, school_id, "School not found")

    # Get reading programs for this school
    programs_result = await db.execute(
        select(ReadingProgram).where(
            and_(ReadingProgram.partner_id == school_id, ReadingProgram.is_active == True)
        )
    )
    programs = programs_result.scalars().all()

    # Count student registrations
    reg_count_result = await db.execute(
        select(func.count(ReadingRegistration.id)).where(ReadingRegistration.program_id.in_([p.id for p in programs]))
    )
    student_count = reg_count_result.scalar() or 0

    # Get recent reading activity
    activity_result = await db.execute(
        select(ReadingLogEntry)
        .join(ReadingRegistration)
        .where(ReadingRegistration.program_id.in_([p.id for p in programs]))
        .order_by(ReadingLogEntry.logged_at.desc())
        .limit(10)
    )
    recent_activity = activity_result.scalars().all()

    # Get school badges
    badges_result = await db.execute(select(SchoolBadge).where(SchoolBadge.partner_id == school_id))
    badges = badges_result.scalars().all()

    # Calculate class progress
    total_minutes = 0
    total_books = 0
    for log in recent_activity:
        total_minutes += log.minutes_read
        total_books += log.books_read

    return {
        "school_id": school_id,
        "school_name": school.name,
        "active_programs_count": len(programs),
        "student_registration_count": student_count,
        "total_reading_activity": len(recent_activity),
        "total_minutes_read": total_minutes,
        "total_books_read": total_books,
        "school_badges": badges,
        "recent_activity_count": len(recent_activity),
    }


