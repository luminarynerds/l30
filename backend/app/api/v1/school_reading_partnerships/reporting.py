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


@router.get("/reports/school-program-impact/{school_id}", response_model=dict)
@limiter.limit("60/minute")
async def get_school_program_impact_report(
    request: Request,
    school_id: int,
    start_date: str = Query("2024-01-01", description="Start date (YYYY-MM-DD)"),
    end_date: str = Query("2024-12-31", description="End date (YYYY-MM-DD)"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get school-program correlation and impact metrics. Staff only."""
    require_staff(current_user)

    # Verify school exists
    school = await get_or_404(db, OutreachPartner, school_id, "School not found")

    # Get all programs for the school
    programs_result = await db.execute(
        select(ReadingProgram).where(ReadingProgram.partner_id == school_id)
    )
    programs = programs_result.scalars().all()
    program_ids = [p.id for p in programs]

    if not program_ids:
        return {
            "school_id": school_id,
            "school_name": school.name,
            "period": f"{start_date} to {end_date}",
            "programs": [],
            "aggregate_metrics": {
                "total_students": 0,
                "total_minutes_read": 0,
                "total_books_read": 0,
                "average_minutes_per_student": 0,
                "programs_with_high_engagement": 0,
            },
            "recommendations": ["Create reading programs to engage students"],
        }

    # Get registrations for all programs
    registrations_result = await db.execute(
        select(func.count(ReadingRegistration.id).label("count"), ReadingRegistration.program_id)
        .where(ReadingRegistration.program_id.in_(program_ids))
        .group_by(ReadingRegistration.program_id)
    )
    registration_counts = {row[1]: row[0] for row in registrations_result.all()}

    # Get reading activity for all programs
    activity_result = await db.execute(
        select(
            func.sum(ReadingLogEntry.minutes_read).label("total_minutes"),
            func.sum(ReadingLogEntry.books_read).label("total_books"),
            ReadingLogEntry.registration_id,
        )
        .join(ReadingRegistration)
        .where(ReadingRegistration.program_id.in_(program_ids))
        .group_by(ReadingLogEntry.registration_id)
    )
    activities = activity_result.all()

    total_minutes = sum((a[0] or 0) for a in activities)
    total_books = sum((a[1] or 0) for a in activities)
    total_students = sum(registration_counts.values())

    # Build program details
    program_details = []
    high_engagement_count = 0

    for program in programs:
        prog_reg_count = registration_counts.get(program.id, 0)
        prog_activities = [a for a in activities if a[0] or a[1]]  # Filter non-zero activities
        prog_minutes = sum((a[0] or 0) for a in prog_activities)
        prog_books = sum((a[1] or 0) for a in prog_activities)

        engagement_rate = (prog_reg_count / total_students * 100) if total_students > 0 else 0
        if engagement_rate > 50:
            high_engagement_count += 1

        program_details.append(
            {
                "program_id": program.id,
                "program_name": program.name,
                "registrations": prog_reg_count,
                "total_minutes_read": prog_minutes,
                "total_books_read": prog_books,
                "engagement_rate": round(engagement_rate, 1),
                "curriculum_alignment": program.curriculum_alignment,
                "grade_levels": program.grade_levels,
            }
        )

    average_minutes_per_student = (total_minutes / total_students) if total_students > 0 else 0

    # Generate recommendations
    recommendations = []
    if high_engagement_count == 0:
        recommendations.append("Launch targeted campaigns to increase program awareness")
    elif high_engagement_count < len(programs) / 2:
        recommendations.append("Focus on underperforming programs to boost participation")
    else:
        recommendations.append("Excellent program engagement! Consider expanding successful models")

    if total_minutes < total_students * 100:  # Arbitrary threshold
        recommendations.append("Consider adding incentives to encourage more reading")

    return {
        "school_id": school_id,
        "school_name": school.name,
        "period": f"{start_date} to {end_date}",
        "programs": program_details,
        "aggregate_metrics": {
            "total_students": total_students,
            "total_minutes_read": total_minutes,
            "total_books_read": total_books,
            "average_minutes_per_student": round(average_minutes_per_student, 1),
            "programs_with_high_engagement": high_engagement_count,
        },
        "recommendations": recommendations,
    }


@router.get("/reports/school-comparison", response_model=dict)
@limiter.limit("60/minute")
async def get_school_comparison_report(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Compare reading program engagement across all schools. Staff only."""
    require_staff(current_user)

    # Get all schools
    schools_result = await db.execute(
        select(OutreachPartner).where(OutreachPartner.partner_type == "school")
    )
    schools = schools_result.scalars().all()

    school_stats = []

    for school in schools:
        # Get programs for this school
        programs_result = await db.execute(
            select(ReadingProgram).where(ReadingProgram.partner_id == school.id)
        )
        programs = programs_result.scalars().all()

        if not programs:
            continue

        program_ids = [p.id for p in programs]

        # Count registrations
        reg_count_result = await db.execute(
            select(func.count(ReadingRegistration.id)).where(
                ReadingRegistration.program_id.in_(program_ids)
            )
        )
        reg_count = reg_count_result.scalar() or 0

        # Sum activity
        activity_result = await db.execute(
            select(
                func.sum(ReadingLogEntry.minutes_read).label("minutes"),
                func.sum(ReadingLogEntry.books_read).label("books"),
            )
            .join(ReadingRegistration)
            .where(ReadingRegistration.program_id.in_(program_ids))
        )
        activity = activity_result.one()
        total_minutes = activity[0] or 0
        total_books = activity[1] or 0

        school_stats.append(
            {
                "school_id": school.id,
                "school_name": school.name,
                "program_count": len(programs),
                "student_registrations": reg_count,
                "total_minutes": total_minutes,
                "total_books": total_books,
                "average_minutes_per_student": (total_minutes / reg_count) if reg_count > 0 else 0,
            }
        )

    # Sort by engagement
    school_stats.sort(key=lambda x: x["total_minutes"], reverse=True)

    return {
        "total_schools": len(school_stats),
        "schools": school_stats,
        "insights": {
            "top_school": school_stats[0] if school_stats else None,
            "average_minutes_across_schools": round(
                sum(s["total_minutes"] for s in school_stats) / len(school_stats), 1
            )
            if school_stats
            else 0,
        },
    }


