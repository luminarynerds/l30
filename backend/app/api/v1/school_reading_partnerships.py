# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
School Reading Partnerships API.
Manages reading programs tied to schools, shared reading lists, and teacher dashboards.
"""

import logging
from datetime import datetime, timezone

logger = logging.getLogger(__name__)
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel
from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ...core.database import get_db
from ...core.shortcuts import get_or_404
from ...core.rate_limit import limiter
from ...models.outreach import OutreachPartner, BulkCheckout, PartnershipTier, OutreachPartnerStatus
from ...models.reading import (
    ReadingLogEntry,
    ReadingProgram,
    ReadingRegistration,
    SchoolBadge,
    SchoolBadgeEarned,
    SharedReadingList,
    SharedReadingListItem,
    FamilyReadingChallenge,
    FamilyChallengeRegistration,
    TakeHomeReadingBundle,
    BundleDistribution,
    TeacherTrainingModule,
    TrainingCompletion,
    LibraryVisitRequest,
    ReadingListRequest,
    ReadingAmbassadorCertification,
    LibrarianConsultationSlot,
    ConsultationAttendee,
)
from ...models.user import User, UserRole
from ...schemas.reading import (
    SchoolBadgeCreate,
    SchoolBadgeResponse,
    SharedReadingListCreate,
    SharedReadingListItemCreate,
    SharedReadingListItemResponse,
    SharedReadingListResponse,
    FamilyReadingChallengeCreate,
    FamilyReadingChallengeResponse,
    FamilyChallengeRegistrationCreate,
    FamilyChallengeRegistrationResponse,
    TakeHomeReadingBundleCreate,
    TakeHomeReadingBundleResponse,
    TeacherTrainingModuleCreate,
    TeacherTrainingModuleResponse,
    TrainingCompletionResponse,
    ReadingAmbassadorCertificationCreate,
    ReadingAmbassadorCertificationResponse,
    ReadingAmbassadorCertificationListResponse,
    ReadingAmbassadorCertificationListItem,
    ReadingAmbassadorCertificationUpdate,
    LibrarianConsultationSlotCreate,
    LibrarianConsultationSlotResponse,
    LibraryVisitRequestCreate,
    LibraryVisitRequestResponse,
    LibraryVisitApprove,
    LibraryVisitReject,
    ReadingListRequestCreate,
    ReadingListRequestResponse,
    ReadingListRequestReject,
)
from .auth import get_current_user
from .dependencies import check_staff_access
from .feature_guards import require_for_teachers_enabled

router = APIRouter(prefix="/school-partnerships", tags=["school-partnerships"])




def require_teacher_or_staff(user: User):
    """Allow teachers (real role) and elevated staff roles."""
    if user.role in (
        UserRole.STAFF,
        UserRole.ADMIN,
        UserRole.SUPER_ADMIN,
        UserRole.DIRECTOR,
        UserRole.TEACHER,
    ):
        return
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Teacher or staff access required",
    )


# --------------------------------------------------------------------------
# Data isolation boundary for student/patron data.
# Teachers see aggregate metrics only.  Any dict returned to a teacher-facing
# endpoint MUST pass through _strip_patron_identifiers() so that individual
# student records can never leak, even if the upstream query or serialization
# changes.  This is a defense-in-depth measure -- do not rely on the query or
# Pydantic schema alone to enforce this.
# --------------------------------------------------------------------------

_PATRON_ID_FIELDS = frozenset({
    "user_id", "patron_id", "patron_name", "email", "library_card",
    "barcode", "parent_user_id", "child_user_id", "requestor_email",
    "requestor_phone",
})


def _strip_patron_identifiers(data):
    """Remove patron-identifying fields from a dict or list of dicts.

    Operates recursively on nested dicts/lists so that no patron PII can
    survive serialization regardless of nesting depth.
    """
    if isinstance(data, dict):
        return {
            k: _strip_patron_identifiers(v)
            for k, v in data.items()
            if k not in _PATRON_ID_FIELDS
        }
    if isinstance(data, list):
        return [_strip_patron_identifiers(item) for item in data]
    return data


# ============================================================================
# Shared Reading Lists - for librarian/teacher collaboration
# ============================================================================


@router.post(
    "/schools/{school_id}/reading-lists", response_model=SharedReadingListResponse, status_code=status.HTTP_201_CREATED
)
@limiter.limit("60/minute")
async def create_shared_reading_list(
    request: Request,
    school_id: int,
    list_data: SharedReadingListCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a shared reading list for a school. Staff only."""
    check_staff_access(current_user)

    # Verify school exists
    await get_or_404(db, OutreachPartner, school_id, "School not found")

    # Create reading list
    reading_list = SharedReadingList(
        name=list_data.name,
        description=list_data.description,
        partner_id=school_id,
        program_id=list_data.program_id,
        curriculum_alignment=list_data.curriculum_alignment,
        grade_levels=list_data.grade_levels,
        reading_levels=list_data.reading_levels,
        topics=list_data.topics,
        is_active=list_data.is_active,
        created_by_id=current_user.id,
    )

    db.add(reading_list)
    await db.commit()
    await db.refresh(reading_list)

    return reading_list


@router.get(
    "/schools/{school_id}/reading-lists",
    response_model=List[SharedReadingListResponse],
    dependencies=[Depends(require_for_teachers_enabled)],
)
@limiter.limit("120/minute")
async def list_school_reading_lists(
    request: Request,
    school_id: int,
    active_only: bool = Query(False),
    db: AsyncSession = Depends(get_db),
):
    """List all reading lists for a school."""
    # Verify school exists
    await get_or_404(db, OutreachPartner, school_id, "School not found")

    # Fetch reading lists
    conditions = [SharedReadingList.partner_id == school_id]
    if active_only:
        conditions.append(SharedReadingList.is_active == True)

    query = (
        select(SharedReadingList)
        .where(*conditions)
        .options(selectinload(SharedReadingList.items))
        .order_by(SharedReadingList.created_at.desc())
    )

    result = await db.execute(query)
    reading_lists = result.scalars().unique().all()

    return reading_lists


@router.get(
    "/reading-lists/{list_id}",
    response_model=SharedReadingListResponse,
    dependencies=[Depends(require_for_teachers_enabled)],
)
@limiter.limit("120/minute")
async def get_reading_list(
    request: Request,
    list_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get a specific reading list with all items."""
    query = select(SharedReadingList).where(SharedReadingList.id == list_id).options(selectinload(SharedReadingList.items))

    result = await db.execute(query)
    reading_list = result.scalar_one_or_none()

    if not reading_list:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reading list not found")

    return reading_list


@router.post("/reading-lists/{list_id}/items", response_model=SharedReadingListItemResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("60/minute")
async def add_item_to_reading_list(
    request: Request,
    list_id: int,
    item_data: SharedReadingListItemCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Add a book item to a reading list. Staff or teacher."""
    require_teacher_or_staff(current_user)

    # Verify reading list exists
    await get_or_404(db, SharedReadingList, list_id, "Reading list not found")

    # Create list item
    list_item = SharedReadingListItem(
        reading_list_id=list_id,
        isbn=item_data.isbn,
        title=item_data.title,
        author=item_data.author,
        reading_level=item_data.reading_level,
        description=item_data.description,
        book_cover_url=item_data.book_cover_url,
        tags=item_data.tags,
        librarian_notes=item_data.librarian_notes,
        teacher_notes=item_data.teacher_notes,
        suggested_by_id=current_user.id,
    )

    db.add(list_item)
    await db.commit()
    await db.refresh(list_item)

    return list_item


@router.delete("/reading-lists/{list_id}/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
@limiter.limit("60/minute")
async def remove_item_from_reading_list(
    request: Request,
    list_id: int,
    item_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Remove an item from a reading list. Staff only."""
    check_staff_access(current_user)

    # Verify list item exists
    item_result = await db.execute(
        select(SharedReadingListItem).where(
            and_(SharedReadingListItem.id == item_id, SharedReadingListItem.reading_list_id == list_id)
        )
    )
    list_item = item_result.scalar_one_or_none()
    if not list_item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="List item not found")

    await db.delete(list_item)
    await db.commit()


# ============================================================================
# School Badges - school-specific achievements
# ============================================================================


@router.post(
    "/schools/{school_id}/badges", response_model=SchoolBadgeResponse, status_code=status.HTTP_201_CREATED
)
@limiter.limit("60/minute")
async def create_school_badge(
    request: Request,
    school_id: int,
    badge_data: SchoolBadgeCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a school-specific badge. Staff only."""
    check_staff_access(current_user)

    # Verify school exists
    await get_or_404(db, OutreachPartner, school_id, "School not found")

    # Create badge
    badge = SchoolBadge(
        partner_id=school_id,
        badge_name=badge_data.badge_name,
        badge_description=badge_data.badge_description,
        badge_icon_url=badge_data.badge_icon_url,
        threshold_type=badge_data.threshold_type,
        threshold_value=badge_data.threshold_value,
        is_active=badge_data.is_active,
    )

    db.add(badge)
    await db.commit()
    await db.refresh(badge)

    return badge


@router.get(
    "/schools/{school_id}/badges",
    response_model=List[SchoolBadgeResponse],
    dependencies=[Depends(require_for_teachers_enabled)],
)
@limiter.limit("120/minute")
async def list_school_badges(
    request: Request,
    school_id: int,
    active_only: bool = Query(False),
    db: AsyncSession = Depends(get_db),
):
    """List all badges for a school."""
    # Verify school exists
    await get_or_404(db, OutreachPartner, school_id, "School not found")

    # Fetch badges
    conditions = [SchoolBadge.partner_id == school_id]
    if active_only:
        conditions.append(SchoolBadge.is_active == True)

    query = select(SchoolBadge).where(*conditions).order_by(SchoolBadge.created_at.desc())

    result = await db.execute(query)
    badges = result.scalars().all()

    return badges


# ============================================================================
# Teacher Dashboard Data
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


@router.get(
    "/teacher-dashboard/{school_id}",
    response_model=dict,
    dependencies=[Depends(require_for_teachers_enabled)],
)
@limiter.limit("120/minute")
async def get_teacher_dashboard(
    request: Request,
    school_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get teacher dashboard data for a school."""
    require_teacher_or_staff(current_user)

    # Teachers are scoped to their own school. Staff/admin/director see any school.
    if current_user.role == UserRole.TEACHER and current_user.school_id != school_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Teachers can only view their assigned school",
        )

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

    dashboard = {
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
    # Explicit isolation: strip any patron identifiers before returning
    return _strip_patron_identifiers(dashboard)


# ============================================================================
# School Programs Management
# ============================================================================


@router.post("/schools/{school_id}/programs", status_code=status.HTTP_201_CREATED)
@limiter.limit("60/minute")
async def create_school_reading_program(
    request: Request,
    school_id: int,
    program_data: dict,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a reading program for a school. Staff only."""
    check_staff_access(current_user)

    # Verify school exists
    await get_or_404(db, OutreachPartner, school_id, "School not found")

    # Create reading program tied to school
    program = ReadingProgram(
        name=program_data.get("name"),
        description=program_data.get("description"),
        program_type=program_data.get("program_type", "special"),
        start_date=program_data.get("start_date"),
        end_date=program_data.get("end_date"),
        reading_goal_type=program_data.get("reading_goal_type"),
        reading_goal_value=program_data.get("reading_goal_value"),
        is_active=program_data.get("is_active", True),
        is_school_program=True,
        partner_id=school_id,
        curriculum_alignment=program_data.get("curriculum_alignment"),
        grade_levels=program_data.get("grade_levels", []),
        reading_levels=program_data.get("reading_levels", []),
        created_by_id=current_user.id,
    )

    db.add(program)
    await db.commit()
    await db.refresh(program)

    return program


@router.get(
    "/schools/{school_id}/programs",
    response_model=List[dict],
    dependencies=[Depends(require_for_teachers_enabled)],
)
@limiter.limit("120/minute")
async def list_school_programs(
    request: Request,
    school_id: int,
    active_only: bool = Query(False),
    db: AsyncSession = Depends(get_db),
):
    """List all reading programs for a school."""
    # Verify school exists
    await get_or_404(db, OutreachPartner, school_id, "School not found")

    # Fetch programs
    conditions = [ReadingProgram.partner_id == school_id]
    if active_only:
        conditions.append(ReadingProgram.is_active == True)

    query = select(ReadingProgram).where(*conditions).order_by(ReadingProgram.created_at.desc())

    result = await db.execute(query)
    programs = result.scalars().all()

    return [
        {
            "id": p.id,
            "name": p.name,
            "description": p.description,
            "program_type": p.program_type,
            "curriculum_alignment": p.curriculum_alignment,
            "grade_levels": p.grade_levels,
            "reading_levels": p.reading_levels,
            "start_date": p.start_date,
            "end_date": p.end_date,
            "is_active": p.is_active,
        }
        for p in programs
    ]


# ============================================================================
# Enhanced Reporting - School-Program Correlation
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
    check_staff_access(current_user)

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
    check_staff_access(current_user)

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


# ============================================================================
# Teacher Bulk Checkout Requests - Tied to Reading Programs
# ============================================================================


@router.post("/schools/{school_id}/bulk-checkout-request", status_code=status.HTTP_201_CREATED)
@limiter.limit("60/minute")
async def create_bulk_checkout_request_for_reading_program(
    request: Request,
    school_id: int,
    checkout_data: dict,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Create a bulk checkout request tied to a reading program.
    Teachers can request collections of books for their class aligned with a reading program.
    """
    require_teacher_or_staff(current_user)

    # Verify school exists
    await get_or_404(db, OutreachPartner, school_id, "School not found")

    # If reading program specified, verify it exists
    program_id = checkout_data.get("program_id")
    if program_id:
        program_result = await db.execute(
            select(ReadingProgram).where(ReadingProgram.id == program_id)
        )
        if not program_result.scalar_one_or_none():
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reading program not found")

    # Create bulk checkout request
    bulk_checkout = BulkCheckout(
        partner_id=school_id,
        checkout_name=checkout_data.get("checkout_name", "Reading Program Collection"),
        requestor_name=current_user.full_name or current_user.email,
        requestor_email=current_user.email,
        classroom_name=checkout_data.get("classroom_name"),
        grade_level=checkout_data.get("grade_level"),
        checkout_date=checkout_data.get("checkout_date"),
        due_date=checkout_data.get("due_date"),
        topic_requests=checkout_data.get("topic_requests", []),
        reading_level_min=checkout_data.get("reading_level_min"),
        reading_level_max=checkout_data.get("reading_level_max"),
        format_preferences=checkout_data.get("format_preferences", []),
        delivery_method=checkout_data.get("delivery_method", "pickup"),
        notes=f"Reading Program ID: {program_id}. {checkout_data.get('notes', '')}",
    )

    db.add(bulk_checkout)
    await db.commit()
    await db.refresh(bulk_checkout)

    return {
        "id": bulk_checkout.id,
        "checkout_name": bulk_checkout.checkout_name,
        "classroom_name": bulk_checkout.classroom_name,
        "checkout_date": bulk_checkout.checkout_date,
        "due_date": bulk_checkout.due_date,
        "status": bulk_checkout.status,
        "program_reference": program_id,
    }


@router.get("/schools/{school_id}/bulk-checkouts", response_model=List[dict])
@limiter.limit("120/minute")
async def list_school_bulk_checkouts(
    request: Request,
    school_id: int,
    status_filter: str = Query("all", description="Filter by status: all, active, returned"),
    db: AsyncSession = Depends(get_db),
):
    """List all bulk checkout requests for a school."""
    # Verify school exists
    await get_or_404(db, OutreachPartner, school_id, "School not found")

    # Fetch bulk checkouts
    conditions = [BulkCheckout.partner_id == school_id]
    if status_filter != "all":
        conditions.append(BulkCheckout.status == status_filter)

    query = select(BulkCheckout).where(*conditions).order_by(BulkCheckout.checkout_date.desc())

    result = await db.execute(query)
    checkouts = result.scalars().all()

    # Explicit isolation: strip patron identifiers from bulk checkout list
    return _strip_patron_identifiers([
        {
            "id": c.id,
            "checkout_name": c.checkout_name,
            "classroom_name": c.classroom_name,
            "checkout_date": c.checkout_date,
            "due_date": c.due_date,
            "returned_date": c.returned_date,
            "status": c.status,
            "total_items": c.total_items,
            "items_returned": c.items_returned,
            "requestor_name": c.requestor_name,
        }
        for c in checkouts
    ])


@router.get("/bulk-checkout/{checkout_id}/program-recommendations", response_model=dict)
@limiter.limit("120/minute")
async def get_program_book_recommendations(
    request: Request,
    checkout_id: int,
    db: AsyncSession = Depends(get_db),
):
    """
    Get recommended books for a bulk checkout based on the linked reading program.
    Integrates reading program info with shared reading lists.
    """
    # Get the bulk checkout
    checkout = await get_or_404(db, BulkCheckout, checkout_id, "Bulk checkout not found")

    # Extract program ID from notes (if present)
    # In real implementation, you might want a foreign key relationship
    program_id = None
    if checkout.notes and "Reading Program ID:" in checkout.notes:
        try:
            program_id = int(checkout.notes.split("Reading Program ID: ")[1].split(".")[0])
        except (IndexError, ValueError) as e:
            logger.warning("Failed to extract program ID from checkout notes: %s", e)
            pass

    # Get shared reading lists that might be relevant
    conditions = [SharedReadingList.partner_id == checkout.partner_id]
    if program_id:
        conditions.append(SharedReadingList.program_id == program_id)

    lists_result = await db.execute(
        select(SharedReadingList)
        .where(*conditions)
        .options(selectinload(SharedReadingList.items))
        .limit(5)
    )
    lists = lists_result.scalars().unique().all()

    # Aggregate book recommendations
    all_books = []
    for reading_list in lists:
        for item in reading_list.items:
            all_books.append(
                {
                    "title": item.title,
                    "author": item.author,
                    "reading_level": item.reading_level,
                    "description": item.description,
                    "book_cover_url": item.book_cover_url,
                    "source_list": reading_list.name,
                }
            )

    return {
        "checkout_id": checkout_id,
        "classroom_name": checkout.classroom_name,
        "grade_level": checkout.grade_level,
        "reading_lists_found": len(lists),
        "recommended_books": all_books[:25],  # Limit to 25 recommendations
        "total_recommendations": len(all_books),
    }


# ============================================================================
# Partnership Tier Management
# ============================================================================

TIER_BENEFITS = {
    "bronze": {
        "name": "Bronze Partnership",
        "color": "#CD7F32",
        "features": [
            "Monthly outreach visits",
            "Standard bulk checkouts (50 items max)",
            "Email support",
            "Basic reporting",
        ],
        "reading_programs_max": 2,
        "monthly_visits": 1,
        "checkout_limit": 50,
    },
    "silver": {
        "name": "Silver Partnership",
        "color": "#C0C0C0",
        "features": [
            "All Bronze features",
            "Bi-weekly outreach visits",
            "Enhanced bulk checkouts (100 items max)",
            "Dedicated reading programs",
            "Shared reading lists",
            "Priority email support",
            "Monthly progress reports",
        ],
        "reading_programs_max": 5,
        "monthly_visits": 2,
        "checkout_limit": 100,
    },
    "gold": {
        "name": "Gold Partnership",
        "color": "#FFD700",
        "features": [
            "All Silver features",
            "Weekly outreach visits",
            "Premium bulk checkouts (200 items max)",
            "Custom reading programs (Librarian designed)",
            "Quarterly librarian consultations",
            "School-specific badge creation",
            "Teacher professional development",
            "Weekly progress reports",
            "Priority phone support",
        ],
        "reading_programs_max": 10,
        "monthly_visits": 4,
        "checkout_limit": 200,
    },
    "platinum": {
        "name": "Platinum Partnership",
        "color": "#E5E4E2",
        "features": [
            "All Gold features",
            "Twice-weekly visits (customizable)",
            "Unlimited bulk checkouts",
            "Unlimited custom reading programs",
            "Monthly librarian consultations",
            "Reading ambassador training",
            "Student leadership roles",
            "Daily progress tracking",
            "Dedicated staff liaison",
            "Custom curriculum integration",
            "24/7 support with dedicated contact",
        ],
        "reading_programs_max": 999,
        "monthly_visits": 8,
        "checkout_limit": 999,
    },
}


@router.get("/partnership-tiers", response_model=dict)
@limiter.limit("120/minute")
async def get_all_partnership_tiers(request: Request):
    """Get all available partnership tiers and their benefits."""
    return {
        "tiers": [
            {
                "tier": tier_key,
                "details": tier_details,
            }
            for tier_key, tier_details in TIER_BENEFITS.items()
        ]
    }


@router.get("/schools/{school_id}/partnership-tier", response_model=dict)
@limiter.limit("120/minute")
async def get_school_partnership_tier(
    request: Request,
    school_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get partnership tier info for a school."""
    # Verify school exists
    school = await get_or_404(db, OutreachPartner, school_id, "School not found")

    tier = school.partnership_tier
    tier_details = TIER_BENEFITS.get(tier, TIER_BENEFITS["bronze"])

    return {
        "school_id": school_id,
        "school_name": school.name,
        "current_tier": tier,
        "tier_details": tier_details,
        "available_upgrades": [
            t for t in ["silver", "gold", "platinum"] if TIER_BENEFITS.get(t)
        ],
    }


@router.post("/schools/{school_id}/upgrade-tier/{new_tier}")
@limiter.limit("60/minute")
async def upgrade_partnership_tier(
    request: Request,
    school_id: int,
    new_tier: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Upgrade a school's partnership tier. Staff only."""
    check_staff_access(current_user)

    # Verify valid tier
    valid_tiers = ["bronze", "silver", "gold", "platinum"]
    if new_tier not in valid_tiers:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid tier")

    # Verify school exists
    school = await get_or_404(db, OutreachPartner, school_id, "School not found")

    # Update tier
    school.partnership_tier = new_tier
    await db.commit()
    await db.refresh(school)

    return {
        "school_id": school_id,
        "school_name": school.name,
        "previous_tier": school.partnership_tier,
        "new_tier": new_tier,
        "tier_details": TIER_BENEFITS.get(new_tier),
        "message": f"Partnership upgraded to {new_tier.title()}!",
    }


@router.get("/schools/{school_id}/tier-benefits", response_model=dict)
@limiter.limit("120/minute")
async def get_school_tier_benefits(
    request: Request,
    school_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get details on benefits available at school's current tier."""
    # Verify school exists
    school = await get_or_404(db, OutreachPartner, school_id, "School not found")

    tier = school.partnership_tier
    tier_details = TIER_BENEFITS.get(tier, TIER_BENEFITS["bronze"])

    # Get current usage stats
    programs_result = await db.execute(
        select(func.count(ReadingProgram.id)).where(ReadingProgram.partner_id == school_id)
    )
    current_programs = programs_result.scalar() or 0

    checkouts_result = await db.execute(
        select(func.count(BulkCheckout.id)).where(BulkCheckout.partner_id == school_id)
    )
    current_checkouts = checkouts_result.scalar() or 0

    return {
        "school_id": school_id,
        "school_name": school.name,
        "tier": tier,
        "tier_details": tier_details,
        "current_usage": {
            "reading_programs": current_programs,
            "programs_limit": tier_details["reading_programs_max"],
            "bulk_checkouts": current_checkouts,
            "checkout_limit": tier_details["checkout_limit"],
        },
        "usage_percentage": {
            "programs": round((current_programs / tier_details["reading_programs_max"]) * 100, 1)
            if tier_details["reading_programs_max"] > 0
            else 0,
        },
    }


# ============================================================================
# Family Engagement Endpoints
# ============================================================================


@router.post("/family-challenges", response_model=FamilyReadingChallengeResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("60/minute")
async def create_family_reading_challenge(
    request: Request,
    challenge_data: FamilyReadingChallengeCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a family reading challenge. Staff only."""
    check_staff_access(current_user)

    # Verify program exists
    program_result = await db.execute(select(ReadingProgram).where(ReadingProgram.id == challenge_data.program_id))
    if not program_result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reading program not found")

    challenge = FamilyReadingChallenge(
        program_id=challenge_data.program_id,
        name=challenge_data.name,
        description=challenge_data.description,
        challenge_type=challenge_data.challenge_type,
        goal_type=challenge_data.goal_type,
        goal_value=challenge_data.goal_value,
        start_date=challenge_data.start_date,
        end_date=challenge_data.end_date,
        parent_reward_description=challenge_data.parent_reward_description,
        child_reward_description=challenge_data.child_reward_description,
    )

    db.add(challenge)
    await db.commit()
    await db.refresh(challenge)

    return challenge


@router.get("/family-challenges/by-id/{challenge_id}", response_model=FamilyReadingChallengeResponse)
@limiter.limit("120/minute")
async def get_family_challenge(
    request: Request,
    challenge_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get family reading challenge details by challenge id.

    Note: previously mounted at ``/family-challenges/{challenge_id}``. Renamed
    to ``/family-challenges/by-id/{challenge_id}`` to disambiguate from
    ``/family-challenges/{school_id}`` (list challenges for a school). No
    frontend caller used the old path at the time of the rename.
    """
    challenge = await get_or_404(db, FamilyReadingChallenge, challenge_id, "Challenge not found")

    return challenge


def _serialize_challenge_for_school(c: FamilyReadingChallenge, participant_count: int, school_id: int) -> dict:
    """Shape a FamilyReadingChallenge to the frontend ReadingChallenge interface."""
    goal_type = (c.goal_type or "").lower()
    goal_minutes = c.goal_value if goal_type == "minutes" else 0
    goal_books = c.goal_value if goal_type == "books" else 0
    prizes = c.parent_reward_description or c.child_reward_description or None
    return {
        "id": str(c.id),
        "title": c.name,
        "description": c.description or "",
        "startDate": c.start_date.isoformat() if c.start_date else "",
        "endDate": c.end_date.isoformat() if c.end_date else "",
        "goalMinutes": goal_minutes,
        "goalBooks": goal_books,
        "targetAgeGroup": c.challenge_type or "",
        "theme": c.challenge_type or "",
        "prizes": prizes,
        "participantCount": participant_count,
        "schoolId": str(school_id),
    }


@router.get("/family-challenges/{school_id}/registrations", response_model=dict)
@limiter.limit("120/minute")
async def list_family_challenge_registrations_for_school(
    request: Request,
    school_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List the current user's family-challenge registrations for a given school.

    Scoped to challenges whose underlying ReadingProgram belongs to this school
    (partner_id == school_id) and to rows where the current user is the parent.
    """
    await get_or_404(db, OutreachPartner, school_id, "School not found")

    query = (
        select(FamilyChallengeRegistration)
        .options(selectinload(FamilyChallengeRegistration.challenge))
        .join(FamilyReadingChallenge, FamilyChallengeRegistration.challenge_id == FamilyReadingChallenge.id)
        .join(ReadingProgram, FamilyReadingChallenge.program_id == ReadingProgram.id)
        .where(
            and_(
                ReadingProgram.partner_id == school_id,
                FamilyChallengeRegistration.parent_user_id == current_user.id,
            )
        )
        .order_by(FamilyChallengeRegistration.registered_at.desc())
    )
    result = await db.execute(query)
    regs = result.scalars().all()

    today = datetime.now(timezone.utc).date()
    registrations = []
    for r in regs:
        c = r.challenge
        goal_type = (c.goal_type or "").lower() if c else ""
        goal_value = c.goal_value if c else 0
        goal_minutes = goal_value if goal_type == "minutes" else 0
        goal_books = goal_value if goal_type == "books" else 0
        combined = r.combined_progress or ((r.parent_progress or 0) + (r.child_progress or 0))
        minutes_read = combined if goal_type == "minutes" else 0
        books_read = combined if goal_type == "books" else 0
        progress_pct = 0.0
        if goal_value > 0:
            progress_pct = min(100.0, (combined / goal_value) * 100.0)
        if progress_pct >= 100.0:
            reg_status = "completed"
        elif c and c.end_date and today > c.end_date:
            reg_status = "abandoned"
        else:
            reg_status = "active"
        registrations.append(
            {
                "id": str(r.id),
                "challengeId": str(r.challenge_id),
                "challengeTitle": c.name if c else "",
                "familyName": "",
                "studentAge": 0,
                "registrationDate": r.registered_at.isoformat() if r.registered_at else "",
                "minutesRead": minutes_read,
                "booksRead": books_read,
                "goalMinutes": goal_minutes,
                "goalBooks": goal_books,
                "progressPercentage": progress_pct,
                "status": reg_status,
            }
        )

    return {"registrations": registrations}


@router.get("/family-challenges/{school_id}", response_model=dict)
@limiter.limit("120/minute")
async def list_family_challenges_for_school(
    request: Request,
    school_id: int,
    db: AsyncSession = Depends(get_db),
):
    """List family reading challenges for a school.

    A FamilyReadingChallenge is linked to a school via its ReadingProgram
    (program.partner_id == school_id), mirroring the take-home-bundles and
    training-modules patterns.
    """
    await get_or_404(db, OutreachPartner, school_id, "School not found")

    query = (
        select(FamilyReadingChallenge)
        .join(ReadingProgram, FamilyReadingChallenge.program_id == ReadingProgram.id)
        .where(
            and_(
                ReadingProgram.partner_id == school_id,
                FamilyReadingChallenge.is_active == True,
            )
        )
        .order_by(FamilyReadingChallenge.start_date.desc())
    )
    result = await db.execute(query)
    challenges = result.scalars().all()

    if not challenges:
        return {"challenges": []}

    challenge_ids = [c.id for c in challenges]
    count_query = (
        select(
            FamilyChallengeRegistration.challenge_id,
            func.count(FamilyChallengeRegistration.id),
        )
        .where(FamilyChallengeRegistration.challenge_id.in_(challenge_ids))
        .group_by(FamilyChallengeRegistration.challenge_id)
    )
    count_result = await db.execute(count_query)
    counts = {cid: cnt for cid, cnt in count_result.all()}

    return {
        "challenges": [
            _serialize_challenge_for_school(c, counts.get(c.id, 0), school_id)
            for c in challenges
        ]
    }


@router.post(
    "/family-challenges/{challenge_id}/register",
    response_model=FamilyChallengeRegistrationResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_for_teachers_enabled)],
)
@limiter.limit("60/minute")
async def register_family_in_challenge(
    request: Request,
    challenge_id: int,
    registration_data: FamilyChallengeRegistrationCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Register a family in a reading challenge.

    Accepts two shapes (see FamilyChallengeRegistrationCreate):

    - Page shape: ``{schoolId, familyName, studentAge}`` -- the registering
      user (teacher/staff) is recorded as ``parent_user_id``.  ``schoolId``
      must match the challenge's program partner_id so a teacher cannot
      register a family against another school's challenge.
    - Linked-account shape: ``{parent_user_id, child_user_id, parent_goal?,
      child_goal?}`` -- used when both parent and child have user accounts.
    """
    # Fetch challenge with its program so we can scope-check schoolId.
    challenge_result = await db.execute(
        select(FamilyReadingChallenge)
        .options(selectinload(FamilyReadingChallenge.program))
        .where(FamilyReadingChallenge.id == challenge_id)
    )
    challenge = challenge_result.scalar_one_or_none()
    if not challenge:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Challenge not found")

    page_shape = (
        registration_data.schoolId is not None
        or registration_data.familyName is not None
        or registration_data.studentAge is not None
    )

    if page_shape:
        # Page-shape registration.  schoolId must match the challenge's
        # program partner_id; otherwise teachers could register families
        # against challenges that don't belong to their school.
        program_partner_id = getattr(challenge.program, "partner_id", None) if challenge.program else None
        if registration_data.schoolId is not None and program_partner_id is not None:
            if registration_data.schoolId != program_partner_id:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Challenge does not belong to the specified school",
                )

        registration = FamilyChallengeRegistration(
            challenge_id=challenge_id,
            parent_user_id=current_user.id,
            child_user_id=None,
            family_name=registration_data.familyName,
            student_age=registration_data.studentAge,
            parent_goal=registration_data.parent_goal,
            child_goal=registration_data.child_goal,
        )
    else:
        # Linked-account shape (legacy).
        if registration_data.parent_user_id is None or registration_data.child_user_id is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Either page shape (schoolId/familyName/studentAge) or linked-account shape (parent_user_id/child_user_id) is required",
            )
        registration = FamilyChallengeRegistration(
            challenge_id=challenge_id,
            parent_user_id=registration_data.parent_user_id,
            child_user_id=registration_data.child_user_id,
            parent_goal=registration_data.parent_goal,
            child_goal=registration_data.child_goal,
        )

    db.add(registration)
    await db.commit()
    await db.refresh(registration)

    return registration


@router.post(
    "/take-home-bundles", response_model=TakeHomeReadingBundleResponse, status_code=status.HTTP_201_CREATED
)
@limiter.limit("60/minute")
async def create_take_home_bundle(
    request: Request,
    bundle_data: TakeHomeReadingBundleCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a take-home reading bundle for family engagement. Staff only."""
    check_staff_access(current_user)

    # Verify school exists
    school_result = await db.execute(select(OutreachPartner).where(OutreachPartner.id == bundle_data.partner_id))
    if not school_result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="School not found")

    bundle = TakeHomeReadingBundle(
        partner_id=bundle_data.partner_id,
        name=bundle_data.name,
        description=bundle_data.description,
        bundle_theme=bundle_data.bundle_theme,
        book_count=bundle_data.book_count,
        grade_levels=bundle_data.grade_levels,
        reading_levels=bundle_data.reading_levels,
        copies_available=bundle_data.copies_available,
    )

    db.add(bundle)
    await db.commit()
    await db.refresh(bundle)

    return bundle


@router.get("/take-home-bundles/{school_id}", response_model=dict)
@limiter.limit("120/minute")
async def list_take_home_bundles(
    request: Request,
    school_id: int,
    db: AsyncSession = Depends(get_db),
):
    """List take-home reading bundles for a school. Staff only."""

    await get_or_404(db, OutreachPartner, school_id, "School not found")

    query = (
        select(TakeHomeReadingBundle)
        .where(
            and_(
                TakeHomeReadingBundle.partner_id == school_id,
                TakeHomeReadingBundle.is_active == True,
            )
        )
        .order_by(TakeHomeReadingBundle.created_at.desc())
    )

    result = await db.execute(query)
    bundles = result.scalars().all()

    return {
        "bundles": [
            {
                "id": str(b.id),
                "title": b.name,
                "description": b.description or "",
                "themeOrGradeLevel": b.bundle_theme or "",
                "numberOfBooks": b.book_count,
                "readingLevels": b.reading_levels or [],
                "totalCopiesAvailable": max(0, b.copies_available - b.copies_distributed),
                "copiesTomorrow": max(0, b.copies_available - b.copies_distributed),
                "bundles": [],
            }
            for b in bundles
        ]
    }


@router.get("/take-home-bundles/{school_id}/distributions", response_model=dict)
@limiter.limit("120/minute")
async def list_bundle_distributions(
    request: Request,
    school_id: int,
    db: AsyncSession = Depends(get_db),
):
    """List bundle distributions for a school. Staff only."""

    await get_or_404(db, OutreachPartner, school_id, "School not found")

    query = (
        select(BundleDistribution)
        .join(TakeHomeReadingBundle)
        .where(TakeHomeReadingBundle.partner_id == school_id)
        .options(selectinload(BundleDistribution.bundle))
        .order_by(BundleDistribution.distributed_at.desc())
    )

    result = await db.execute(query)
    distributions = result.scalars().all()

    # Explicit isolation: strip patron identifiers from distribution records
    return _strip_patron_identifiers({
        "distributions": [
            {
                "id": str(d.id),
                "bundleId": str(d.bundle_id),
                "bundleTitle": d.bundle.name if d.bundle else "",
                "studentName": "",
                "className": "",
                "distributedDate": d.distributed_at.isoformat() if d.distributed_at else "",
                "returnedDate": d.returned_at.isoformat() if d.returned_at else None,
                "status": d.status or "distributed",
                "feedback": d.family_feedback,
            }
            for d in distributions
        ]
    })


@router.post("/take-home-bundles/{bundle_id}/distribute", status_code=status.HTTP_201_CREATED)
@limiter.limit("60/minute")
async def distribute_take_home_bundle(
    request: Request,
    bundle_id: int,
    user_id: int = Query(..., description="User ID to distribute bundle to"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Distribute a take-home bundle to a family. Staff only."""
    check_staff_access(current_user)

    # Verify bundle exists
    bundle = await get_or_404(db, TakeHomeReadingBundle, bundle_id, "Bundle not found")

    if bundle.copies_distributed >= bundle.copies_available:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No copies available for distribution")

    # Create distribution
    distribution = BundleDistribution(
        bundle_id=bundle_id,
        user_id=user_id,
    )

    bundle.copies_distributed += 1
    bundle.last_distributed_date = datetime.now(timezone.utc).date()

    db.add(distribution)
    await db.commit()
    await db.refresh(distribution)

    return {"message": "Bundle distributed successfully", "distribution_id": distribution.id}


# ============================================================================
# Professional Development Endpoints
# ============================================================================


@router.post(
    "/training-modules", response_model=TeacherTrainingModuleResponse, status_code=status.HTTP_201_CREATED
)
@limiter.limit("60/minute")
async def create_training_module(
    request: Request,
    module_data: TeacherTrainingModuleCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a professional development training module. Staff only."""
    check_staff_access(current_user)

    # Verify school exists
    school_result = await db.execute(select(OutreachPartner).where(OutreachPartner.id == module_data.partner_id))
    if not school_result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="School not found")

    module = TeacherTrainingModule(
        partner_id=module_data.partner_id,
        title=module_data.title,
        description=module_data.description,
        content_url=module_data.content_url,
        duration_minutes=module_data.duration_minutes,
        category=module_data.category,
        level=module_data.level,
    )

    db.add(module)
    await db.commit()
    await db.refresh(module)

    return module


@router.get(
    "/training-modules/{school_id}",
    response_model=List[TeacherTrainingModuleResponse],
    dependencies=[Depends(require_for_teachers_enabled)],
)
@limiter.limit("120/minute")
async def list_training_modules(
    request: Request,
    school_id: int,
    category: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
):
    """List training modules for a school."""
    conditions = [TeacherTrainingModule.partner_id == school_id, TeacherTrainingModule.is_active == True]
    if category:
        conditions.append(TeacherTrainingModule.category == category)

    query = select(TeacherTrainingModule).where(*conditions)
    result = await db.execute(query)
    modules = result.scalars().all()

    return modules


@router.post(
    "/training-modules/{module_id}/start",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_for_teachers_enabled)],
)
@limiter.limit("60/minute")
async def start_training_module(
    request: Request,
    module_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Start a training module. Teacher enrollment."""
    # Verify module exists
    module_result = await db.execute(select(TeacherTrainingModule).where(TeacherTrainingModule.id == module_id))
    if not module_result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Module not found")

    # Create or update completion record
    completion_result = await db.execute(
        select(TrainingCompletion).where(
            and_(TrainingCompletion.module_id == module_id, TrainingCompletion.user_id == current_user.id)
        )
    )
    completion = completion_result.scalar_one_or_none()

    if not completion:
        completion = TrainingCompletion(
            module_id=module_id,
            user_id=current_user.id,
            status="in_progress",
            started_at=datetime.now(timezone.utc),
        )
        db.add(completion)
    else:
        completion.status = "in_progress"
        completion.started_at = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(completion)

    return completion


@router.get(
    "/training-modules/{school_id}/completions",
    dependencies=[Depends(require_for_teachers_enabled)],
)
@limiter.limit("120/minute")
async def list_training_completions(
    request: Request,
    school_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List the current user's training completions for modules belonging to a school."""
    result = await db.execute(
        select(TrainingCompletion)
        .options(selectinload(TrainingCompletion.module))
        .join(TeacherTrainingModule, TrainingCompletion.module_id == TeacherTrainingModule.id)
        .where(
            and_(
                TrainingCompletion.user_id == current_user.id,
                TeacherTrainingModule.partner_id == school_id,
            )
        )
    )
    completions = result.scalars().all()

    return {
        "completions": [
            {
                "module_id": c.module_id,
                "module_title": c.module.title if c.module else None,
                "status": c.status,
                "started_at": c.started_at,
                "completed_at": c.completed_at,
                "quiz_score": c.quiz_score,
                "passed_assessment": c.passed_assessment,
            }
            for c in completions
        ]
    }


@router.get(
    "/training-modules/{school_id}/certificates",
    dependencies=[Depends(require_for_teachers_enabled)],
)
@limiter.limit("120/minute")
async def list_training_certificates(
    request: Request,
    school_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List the current user's reading-ambassador certifications for a school."""
    result = await db.execute(
        select(ReadingAmbassadorCertification).where(
            and_(
                ReadingAmbassadorCertification.user_id == current_user.id,
                ReadingAmbassadorCertification.partner_id == school_id,
            )
        )
    )
    certifications = result.scalars().all()

    return {
        "certificates": [
            {
                "id": cert.id,
                "certification_name": cert.certification_name,
                "certification_level": cert.certification_level,
                "certification_number": cert.certification_number,
                "issued_at": cert.certified_at,
                "expires_at": cert.expires_at,
            }
            for cert in certifications
        ]
    }


class CompleteTrainingModuleRequest(BaseModel):
    partnerId: Optional[int] = None
    assessmentScore: float
    answers: Optional[List[str]] = None


@router.post(
    "/training-modules/{module_id}/complete",
    response_model=TrainingCompletionResponse,
    dependencies=[Depends(require_for_teachers_enabled)],
)
@limiter.limit("60/minute")
async def complete_training_module(
    request: Request,
    module_id: int,
    body: CompleteTrainingModuleRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Mark a training module completed for the current user. Records quiz score and pass/fail."""
    module_result = await db.execute(
        select(TeacherTrainingModule).where(TeacherTrainingModule.id == module_id)
    )
    if not module_result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Module not found")

    completion_result = await db.execute(
        select(TrainingCompletion).where(
            and_(
                TrainingCompletion.module_id == module_id,
                TrainingCompletion.user_id == current_user.id,
            )
        )
    )
    completion = completion_result.scalar_one_or_none()
    if not completion:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No in-progress completion found for this module; start the module first",
        )

    score = int(body.assessmentScore)
    completion.status = "completed"
    completion.completed_at = datetime.now(timezone.utc)
    completion.quiz_score = score
    completion.passed_assessment = body.assessmentScore >= 70

    await db.commit()
    await db.refresh(completion)

    return completion


@router.post("/ambassador-certifications", response_model=ReadingAmbassadorCertificationResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("60/minute")
async def create_ambassador_certification(
    request: Request,
    cert_data: ReadingAmbassadorCertificationCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a reading ambassador certification. Staff only."""
    check_staff_access(current_user)

    # Verify school exists
    school_result = await db.execute(select(OutreachPartner).where(OutreachPartner.id == cert_data.partner_id))
    if not school_result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="School not found")

    certification = ReadingAmbassadorCertification(
        user_id=cert_data.user_id,
        partner_id=cert_data.partner_id,
        certification_level=cert_data.certification_level,
        certification_name=cert_data.certification_name,
    )

    db.add(certification)
    await db.commit()
    await db.refresh(certification)

    # Generate certification number
    certification.certification_number = f"RA-{certification.partner_id:03d}-{certification.id:06d}"
    await db.commit()
    await db.refresh(certification)

    return certification


@router.get("/ambassador-certifications/{school_id}", response_model=ReadingAmbassadorCertificationListResponse)
@limiter.limit("120/minute")
async def list_ambassador_certifications(
    request: Request,
    school_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List reading ambassador certifications for a school. Staff only."""
    check_staff_access(current_user)

    school_result = await db.execute(
        select(OutreachPartner).where(OutreachPartner.id == school_id)
    )
    school = school_result.scalar_one_or_none()
    if not school:
        raise HTTPException(status_code=404, detail="School not found")

    query = (
        select(ReadingAmbassadorCertification)
        .options(
            selectinload(ReadingAmbassadorCertification.user),
            selectinload(ReadingAmbassadorCertification.partner),
        )
        .where(ReadingAmbassadorCertification.partner_id == school_id)
        .order_by(ReadingAmbassadorCertification.created_at.desc())
    )

    result = await db.execute(query)
    certs = result.scalars().all()

    now = datetime.now(timezone.utc)
    items = []
    for cert in certs:
        if cert.certified_at is None:
            computed_status = "pending"
        elif cert.expires_at and cert.expires_at < now:
            computed_status = "expired"
        elif cert.is_active:
            computed_status = "active"
        else:
            computed_status = "expired"

        cert_number = cert.certification_number
        if not cert_number:
            cert_number = f"RA-{cert.partner_id:03d}-{cert.id:06d}"

        user = cert.user
        teacher_name = f"{user.first_name or ''} {user.last_name or ''}".strip() or user.email

        items.append({
            "id": cert.id,
            "teacher_name": teacher_name,
            "school_name": cert.partner.name if cert.partner else "Unknown",
            "certification_level": cert.certification_level,
            "certification_name": cert.certification_name,
            "certification_number": cert_number,
            "date_earned": cert.certified_at,
            "expires_at": cert.expires_at,
            "required_modules_completed": cert.required_modules_completed,
            "total_modules_required": cert.total_modules_required,
            "status": computed_status,
        })

    return {"certifications": items}


@router.get("/ambassador-certifications/{cert_id}/download")
@limiter.limit("30/minute")
async def download_ambassador_certificate(
    request: Request,
    cert_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Download a reading ambassador certificate as PDF. Staff only."""
    import re
    from io import BytesIO

    from fastapi.responses import StreamingResponse
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import letter
    from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
    from reportlab.lib.units import inch
    from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer

    check_staff_access(current_user)

    cert_result = await db.execute(
        select(ReadingAmbassadorCertification)
        .options(
            selectinload(ReadingAmbassadorCertification.user),
            selectinload(ReadingAmbassadorCertification.partner),
        )
        .where(ReadingAmbassadorCertification.id == cert_id)
    )
    cert = cert_result.scalar_one_or_none()
    if not cert:
        raise HTTPException(status_code=404, detail="Certification not found")

    user = cert.user
    teacher_name = f"{user.first_name or ''} {user.last_name or ''}".strip() or user.email
    school_name = cert.partner.name if cert.partner else "Unknown"
    cert_number = cert.certification_number or f"RA-{cert.partner_id:03d}-{cert.id:06d}"
    date_earned = cert.certified_at.strftime("%B %d, %Y") if cert.certified_at else "Pending"
    level = cert.certification_level.capitalize()

    teacher_name = re.sub(r"[^\w\s\-']", "", teacher_name)[:100]
    school_name = re.sub(r"[^\w\s\-&']", "", school_name)[:100]

    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter,
                            topMargin=1*inch, bottomMargin=1*inch,
                            leftMargin=1*inch, rightMargin=1*inch)
    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        "CertTitle", parent=styles["Heading1"],
        fontSize=32, spaceAfter=20, alignment=1,
        textColor=colors.HexColor("#2C1810"),
    )
    subtitle_style = ParagraphStyle(
        "CertSubtitle", parent=styles["Normal"],
        fontSize=16, spaceAfter=30, alignment=1,
        textColor=colors.HexColor("#5C4F3D"),
    )
    body_style = ParagraphStyle(
        "CertBody", parent=styles["Normal"],
        fontSize=14, spaceAfter=12, alignment=1,
        textColor=colors.HexColor("#333333"),
    )
    name_style = ParagraphStyle(
        "CertName", parent=styles["Heading2"],
        fontSize=24, spaceAfter=20, alignment=1,
        textColor=colors.HexColor("#2C1810"),
    )
    small_style = ParagraphStyle(
        "CertSmall", parent=styles["Normal"],
        fontSize=10, spaceAfter=6, alignment=1,
        textColor=colors.HexColor("#666666"),
    )

    elements = [
        Spacer(1, 0.5 * inch),
        Paragraph("Reading Ambassador Certificate", title_style),
        Paragraph("Little Schitt Creek Public Library", subtitle_style),
        Spacer(1, 0.3 * inch),
        Paragraph("This certifies that", body_style),
        Paragraph(teacher_name, name_style),
        Paragraph("has achieved the status of", body_style),
        Paragraph(f"{level} Reading Ambassador", name_style),
        Spacer(1, 0.2 * inch),
        Paragraph(f"for exceptional service to reading programs at {school_name}", body_style),
        Spacer(1, 0.3 * inch),
        Paragraph(f"Date Earned: {date_earned}", body_style),
        Paragraph(f"Certificate Number: {cert_number}", small_style),
    ]

    doc.build(elements)
    buffer.seek(0)

    safe_name = re.sub(r"[^\w\-]", "_", teacher_name)
    filename = f"reading-ambassador-{safe_name}-{cert_number}.pdf"

    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.put("/ambassador-certifications/{cert_id}", response_model=ReadingAmbassadorCertificationResponse)
@limiter.limit("60/minute")
async def update_ambassador_certification(
    request: Request,
    cert_id: int,
    update_data: ReadingAmbassadorCertificationUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update a reading ambassador certification. Staff only."""
    check_staff_access(current_user)

    cert_result = await db.execute(
        select(ReadingAmbassadorCertification)
        .where(ReadingAmbassadorCertification.id == cert_id)
    )
    cert = cert_result.scalar_one_or_none()
    if not cert:
        raise HTTPException(status_code=404, detail="Certification not found")

    update_fields = update_data.model_dump(exclude_unset=True)
    for field, value in update_fields.items():
        setattr(cert, field, value)

    await db.commit()
    await db.refresh(cert)
    return cert


@router.delete("/ambassador-certifications/{cert_id}", status_code=status.HTTP_204_NO_CONTENT)
@limiter.limit("30/minute")
async def revoke_ambassador_certification(
    request: Request,
    cert_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Revoke (soft-delete) a reading ambassador certification. Staff only."""
    check_staff_access(current_user)

    cert_result = await db.execute(
        select(ReadingAmbassadorCertification)
        .where(ReadingAmbassadorCertification.id == cert_id)
    )
    cert = cert_result.scalar_one_or_none()
    if not cert:
        raise HTTPException(status_code=404, detail="Certification not found")

    cert.is_active = False
    await db.commit()


@router.post("/ambassador-certifications/{cert_id}/renew", response_model=ReadingAmbassadorCertificationResponse)
@limiter.limit("30/minute")
async def renew_ambassador_certification(
    request: Request,
    cert_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Renew an expired reading ambassador certification. Staff only."""
    from datetime import timedelta

    check_staff_access(current_user)

    cert_result = await db.execute(
        select(ReadingAmbassadorCertification)
        .where(ReadingAmbassadorCertification.id == cert_id)
    )
    cert = cert_result.scalar_one_or_none()
    if not cert:
        raise HTTPException(status_code=404, detail="Certification not found")

    now = datetime.now(timezone.utc)
    cert.certified_at = now
    cert.expires_at = now + timedelta(days=365)
    cert.renewal_eligible_at = now + timedelta(days=270)
    cert.is_active = True
    await db.commit()
    await db.refresh(cert)
    return cert


@router.get(
    "/consultation-slots/{school_id}",
    response_model=List[LibrarianConsultationSlotResponse],
    dependencies=[Depends(require_for_teachers_enabled)],
)
@limiter.limit("120/minute")
async def list_consultation_slots(
    request: Request,
    school_id: int,
    db: AsyncSession = Depends(get_db),
):
    """List available librarian consultation slots for a school."""
    query = (
        select(LibrarianConsultationSlot)
        .where(
            and_(
                LibrarianConsultationSlot.partner_id == school_id,
                LibrarianConsultationSlot.is_completed == False,
            )
        )
        .order_by(LibrarianConsultationSlot.scheduled_date)
    )

    result = await db.execute(query)
    slots = result.scalars().all()

    return slots


@router.post("/consultation-slots", response_model=LibrarianConsultationSlotResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("60/minute")
async def create_consultation_slot(
    request: Request,
    slot_data: LibrarianConsultationSlotCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a librarian consultation slot. Staff only."""
    check_staff_access(current_user)

    # Verify school exists
    school_result = await db.execute(select(OutreachPartner).where(OutreachPartner.id == slot_data.partner_id))
    if not school_result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="School not found")

    slot = LibrarianConsultationSlot(
        partner_id=slot_data.partner_id,
        librarian_id=slot_data.librarian_id,
        title=slot_data.title,
        description=slot_data.description,
        consultation_type=slot_data.consultation_type,
        scheduled_date=slot_data.scheduled_date,
        start_time=slot_data.start_time,
        end_time=slot_data.end_time,
        duration_minutes=slot_data.duration_minutes,
        max_participants=slot_data.max_participants,
    )

    db.add(slot)
    await db.commit()
    await db.refresh(slot)

    return slot


@router.post(
    "/consultation-slots/{slot_id}/register",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_for_teachers_enabled)],
)
@limiter.limit("60/minute")
async def register_for_consultation(
    request: Request,
    slot_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Register for a librarian consultation slot. Teacher enrollment."""
    # Verify slot exists
    slot = await get_or_404(db, LibrarianConsultationSlot, slot_id, "Slot not found")

    if slot.current_participants >= slot.max_participants:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Slot is full")

    # Check if already registered
    attendee_result = await db.execute(
        select(ConsultationAttendee).where(
            and_(ConsultationAttendee.slot_id == slot_id, ConsultationAttendee.user_id == current_user.id)
        )
    )
    if attendee_result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Already registered for this slot")

    # Create attendee record
    attendee = ConsultationAttendee(
        slot_id=slot_id,
        user_id=current_user.id,
    )

    slot.current_participants += 1
    slot.is_booked = True

    db.add(attendee)
    await db.commit()
    await db.refresh(attendee)

    return {"message": "Successfully registered for consultation", "attendee_id": attendee.id}


# ============================================================================
# Librarian Consultation - User-Facing Endpoints
# ============================================================================


@router.get(
    "/schools",
    response_model=List[dict],
    dependencies=[Depends(require_for_teachers_enabled)],
)
@limiter.limit("120/minute")
async def list_active_schools(
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """List all active school partners. Public endpoint."""
    query = (
        select(OutreachPartner)
        .where(
            and_(
                OutreachPartner.partner_type == "school",
                OutreachPartner.status == OutreachPartnerStatus.ACTIVE.value,
            )
        )
        .order_by(OutreachPartner.name)
    )

    result = await db.execute(query)
    schools = result.scalars().all()

    return [
        {
            "id": school.id,
            "name": school.name,
            "address": school.address_line1,
            "city": school.city,
            "state": school.state,
            "partnership_tier": school.partnership_tier,
        }
        for school in schools
    ]


@router.get(
    "/consultation-slots/{school_id}/my-registrations",
    dependencies=[Depends(require_for_teachers_enabled)],
)
@limiter.limit("120/minute")
async def get_user_consultation_registrations(
    request: Request,
    school_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get current user's consultation registrations for a specific school."""
    # Verify school exists
    await get_or_404(db, OutreachPartner, school_id, "School not found")

    # Get all slots for this school
    query = (
        select(LibrarianConsultationSlot)
        .where(
            and_(
                LibrarianConsultationSlot.partner_id == school_id,
                LibrarianConsultationSlot.is_completed == False,
            )
        )
        .order_by(LibrarianConsultationSlot.scheduled_date)
    )

    result = await db.execute(query)
    slots = result.scalars().all()

    # Find which slots current user is registered for
    slot_ids = [slot.id for slot in slots]
    if not slot_ids:
        return {"registrations": []}

    attendees_result = await db.execute(
        select(ConsultationAttendee, LibrarianConsultationSlot)
        .join(LibrarianConsultationSlot)
        .where(
            and_(
                ConsultationAttendee.user_id == current_user.id,
                ConsultationAttendee.slot_id.in_(slot_ids),
            )
        )
        .order_by(LibrarianConsultationSlot.scheduled_date)
    )
    attendee_records = attendees_result.all()

    registrations = []
    for attendee, slot in attendee_records:
        registrations.append(
            {
                "attendee_id": attendee.id,
                "slot_id": slot.id,
                "title": slot.title,
                "librarian_id": slot.librarian_id,
                "description": slot.description,
                "consultation_type": slot.consultation_type,
                "scheduled_date": slot.scheduled_date.isoformat() if slot.scheduled_date else None,
                "start_time": slot.start_time,
                "end_time": slot.end_time,
                "duration_minutes": slot.duration_minutes,
                "current_participants": slot.current_participants,
                "max_participants": slot.max_participants,
                "registered_at": attendee.registered_at.isoformat() if attendee.registered_at else None,
            }
        )

    return {"registrations": registrations}


@router.delete(
    "/consultation-slots/{slot_id}/unregister",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_for_teachers_enabled)],
)
@limiter.limit("60/minute")
async def unregister_from_consultation(
    request: Request,
    slot_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Unregister (cancel) a consultation registration. User must be the attendee."""
    # Verify slot exists
    slot = await get_or_404(db, LibrarianConsultationSlot, slot_id, "Slot not found")

    # Find attendee record for current user
    attendee_result = await db.execute(
        select(ConsultationAttendee).where(
            and_(
                ConsultationAttendee.slot_id == slot_id,
                ConsultationAttendee.user_id == current_user.id,
            )
        )
    )
    attendee = attendee_result.scalar_one_or_none()

    if not attendee:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Registration not found for this user"
        )

    # Prevent cancellation if consultation already completed
    if slot.is_completed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot cancel a completed consultation"
        )

    # Delete attendee record and decrement participant count
    await db.delete(attendee)
    slot.current_participants = max(0, slot.current_participants - 1)

    # Reset is_booked if no more participants
    if slot.current_participants == 0:
        slot.is_booked = False

    await db.commit()

    # No response body for 204 NO_CONTENT


# ============================================================================
# Library Visit Scheduling
# Teacher-facing visit requests + scheduled visits at the school's library.
# Single table - status discriminates pending/scheduled/rejected/cancelled.
#
# Registration order matters (see feedback_l30_fastapi_router_shadowing):
#   1. POST   /library-visits/request                          (literal)
#   2. GET    /library-visits/requests/{school_id}             (param)
#   3. DELETE /library-visits/requests/{request_id}            (param, same path)
#   4. POST   /library-visits/requests/{request_id}/approve    (param + literal)
#   5. POST   /library-visits/requests/{request_id}/reject     (param + literal)
#   6. GET    /library-visits/{school_id}                      (param at top - LAST)
# ============================================================================


def _serialize_visit(row: LibraryVisitRequest) -> dict:
    """Build the response dict for a visit row, including school_name and a
    legacy `requestDate` field the frontend reads when listing requests."""
    return {
        "id": row.id,
        "school_id": row.school_id,
        "school_name": row.school.name if row.school is not None else None,
        "teacher_user_id": row.teacher_user_id,
        "teacher_name": row.teacher_name,
        "requested_date": row.requested_date,
        "scheduled_date": row.scheduled_date,
        "number_of_students": row.number_of_students,
        "grade_level": row.grade_level,
        "purpose": row.purpose,
        "status": row.status,
        "approved_by_user_id": row.approved_by_user_id,
        "approved_at": row.approved_at,
        "rejection_reason": row.rejection_reason,
        "created_at": row.created_at,
        "request_date": row.created_at,
    }


@router.post(
    "/library-visits/request",
    response_model=LibraryVisitRequestResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_for_teachers_enabled)],
)
@limiter.limit("60/minute")
async def create_library_visit_request(
    request: Request,
    payload: LibraryVisitRequestCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Teacher submits a request for a library visit at their school."""
    await get_or_404(db, OutreachPartner, payload.school_id, "School not found")

    row = LibraryVisitRequest(
        school_id=payload.school_id,
        teacher_user_id=current_user.id,
        teacher_name=payload.teacher_name,
        requested_date=payload.requested_date,
        number_of_students=payload.number_of_students,
        grade_level=payload.grade_level,
        purpose=payload.purpose,
        status="pending",
    )
    db.add(row)
    await db.commit()

    # Reload with school relationship eagerly populated so serialization doesn't
    # trigger a lazy load on the async session (see feedback_l30_async_property_landmine).
    result = await db.execute(
        select(LibraryVisitRequest)
        .options(selectinload(LibraryVisitRequest.school))
        .where(LibraryVisitRequest.id == row.id)
    )
    row = result.scalar_one()
    return _serialize_visit(row)


@router.get(
    "/library-visits/requests/{school_id}",
    dependencies=[Depends(require_for_teachers_enabled)],
)
@limiter.limit("120/minute")
async def list_library_visit_requests(
    request: Request,
    school_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List the current teacher's pending/rejected requests for a school.

    Returns {"requests": [...]}. Scheduled visits are surfaced separately by
    GET /library-visits/{school_id}.
    """
    await get_or_404(db, OutreachPartner, school_id, "School not found")

    result = await db.execute(
        select(LibraryVisitRequest)
        .options(selectinload(LibraryVisitRequest.school))
        .where(
            and_(
                LibraryVisitRequest.school_id == school_id,
                LibraryVisitRequest.teacher_user_id == current_user.id,
                LibraryVisitRequest.status.in_(["pending", "rejected"]),
            )
        )
        .order_by(LibraryVisitRequest.created_at.desc())
    )
    rows = result.scalars().all()
    return {"requests": [_serialize_visit(r) for r in rows]}


@router.delete(
    "/library-visits/requests/{request_id}",
    status_code=status.HTTP_200_OK,
    dependencies=[Depends(require_for_teachers_enabled)],
)
@limiter.limit("60/minute")
async def cancel_library_visit_request(
    request: Request,
    request_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Soft-cancel: teacher cancels their own pending request."""
    row = await get_or_404(db, LibraryVisitRequest, request_id, "Visit request not found")

    if row.teacher_user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only cancel your own visit requests",
        )

    row.status = "cancelled"
    await db.commit()
    return {"status": "cancelled", "id": request_id}


@router.post(
    "/library-visits/requests/{request_id}/approve",
    response_model=LibraryVisitRequestResponse,
)
@limiter.limit("60/minute")
async def approve_library_visit_request(
    request: Request,
    request_id: int,
    payload: LibraryVisitApprove,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Staff approves a pending request, transitioning it to scheduled."""
    check_staff_access(current_user)

    result = await db.execute(
        select(LibraryVisitRequest)
        .options(selectinload(LibraryVisitRequest.school))
        .where(LibraryVisitRequest.id == request_id)
    )
    row = result.scalar_one_or_none()
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Visit request not found"
        )

    if row.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Only pending requests can be approved (current status: {row.status})",
        )

    row.status = "scheduled"
    row.scheduled_date = payload.scheduled_date
    row.approved_by_user_id = current_user.id
    row.approved_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(row)
    return _serialize_visit(row)


@router.post(
    "/library-visits/requests/{request_id}/reject",
    response_model=LibraryVisitRequestResponse,
)
@limiter.limit("60/minute")
async def reject_library_visit_request(
    request: Request,
    request_id: int,
    payload: LibraryVisitReject,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Staff rejects a pending request."""
    check_staff_access(current_user)

    result = await db.execute(
        select(LibraryVisitRequest)
        .options(selectinload(LibraryVisitRequest.school))
        .where(LibraryVisitRequest.id == request_id)
    )
    row = result.scalar_one_or_none()
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Visit request not found"
        )

    if row.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Only pending requests can be rejected (current status: {row.status})",
        )

    row.status = "rejected"
    row.rejection_reason = payload.reason
    await db.commit()
    await db.refresh(row)
    return _serialize_visit(row)


@router.get(
    "/library-visits/{school_id}",
    dependencies=[Depends(require_for_teachers_enabled)],
)
@limiter.limit("120/minute")
async def list_scheduled_library_visits(
    request: Request,
    school_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all scheduled visits at the given school. No teacher filter -
    everyone at the school sees the same scheduled-visits calendar.
    """
    await get_or_404(db, OutreachPartner, school_id, "School not found")

    result = await db.execute(
        select(LibraryVisitRequest)
        .options(selectinload(LibraryVisitRequest.school))
        .where(
            and_(
                LibraryVisitRequest.school_id == school_id,
                LibraryVisitRequest.status == "scheduled",
            )
        )
        .order_by(LibraryVisitRequest.scheduled_date.asc())
    )
    rows = result.scalars().all()
    return {"visits": [_serialize_visit(r) for r in rows]}



# ============================================================================
# Reading List Requests
# Teacher requests copies of a SharedReadingList for their classroom.
# Single table - status discriminates pending/approved/fulfilled/rejected/cancelled.
#
# Registration order (literal segments first, then params) to avoid the
# /{id} shadowing trap (see feedback_l30_fastapi_router_shadowing):
#   1. POST   /schools/{school_id}/reading-lists/{list_id}/request   (create)
#   2. GET    /schools/{school_id}/reading-list-requests             (teacher list)
#   3. POST   /reading-list-requests/{request_id}/approve            (staff)
#   4. POST   /reading-list-requests/{request_id}/fulfill            (staff)
#   5. POST   /reading-list-requests/{request_id}/reject             (staff)
#   6. DELETE /reading-list-requests/{request_id}                    (teacher cancel)
# ============================================================================


def _serialize_reading_list_request(row: ReadingListRequest) -> dict:
    """Build the response dict for a reading-list request row, including the
    parent reading-list title which the page's request table renders."""
    return {
        "id": row.id,
        "school_id": row.school_id,
        "list_id": row.reading_list_id,
        "list_title": row.reading_list.name if row.reading_list is not None else "",
        "teacher_user_id": row.teacher_user_id,
        "copies": row.copies,
        "notes": row.notes,
        "status": row.status,
        "request_date": row.created_at,
        "fulfilled_by_user_id": row.fulfilled_by_user_id,
        "fulfilled_at": row.fulfilled_at,
        "rejection_reason": row.rejection_reason,
        "updated_at": row.updated_at,
    }


@router.post(
    "/schools/{school_id}/reading-lists/{list_id}/request",
    response_model=ReadingListRequestResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_for_teachers_enabled)],
)
@limiter.limit("60/minute")
async def create_reading_list_request(
    request: Request,
    school_id: int,
    list_id: int,
    payload: ReadingListRequestCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Teacher requests copies of a reading list for their classroom."""
    await get_or_404(db, OutreachPartner, school_id, "School not found")

    # Verify the reading list exists and belongs to this school
    rl_result = await db.execute(
        select(SharedReadingList).where(
            and_(
                SharedReadingList.id == list_id,
                SharedReadingList.partner_id == school_id,
            )
        )
    )
    reading_list = rl_result.scalar_one_or_none()
    if reading_list is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Reading list not found for this school",
        )

    row = ReadingListRequest(
        school_id=school_id,
        reading_list_id=list_id,
        teacher_user_id=current_user.id,
        copies=payload.copies,
        notes=payload.notes,
        status="pending",
    )
    db.add(row)
    await db.commit()

    # Reload with reading_list eagerly populated so serialization doesn't
    # lazy-load on the async session (see feedback_l30_async_property_landmine).
    result = await db.execute(
        select(ReadingListRequest)
        .options(selectinload(ReadingListRequest.reading_list))
        .where(ReadingListRequest.id == row.id)
    )
    row = result.scalar_one()
    return _serialize_reading_list_request(row)


@router.get(
    "/schools/{school_id}/reading-list-requests",
    dependencies=[Depends(require_for_teachers_enabled)],
)
@limiter.limit("120/minute")
async def list_reading_list_requests(
    request: Request,
    school_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List the current teacher's reading-list requests for a school.

    Excludes cancelled requests. Returns {"requests": [...]} with each row in
    camelCase to match the page's ListRequest interface.
    """
    await get_or_404(db, OutreachPartner, school_id, "School not found")

    result = await db.execute(
        select(ReadingListRequest)
        .options(selectinload(ReadingListRequest.reading_list))
        .where(
            and_(
                ReadingListRequest.school_id == school_id,
                ReadingListRequest.teacher_user_id == current_user.id,
                ReadingListRequest.status != "cancelled",
            )
        )
        .order_by(ReadingListRequest.created_at.desc())
    )
    rows = result.scalars().all()
    # Run each row through the Pydantic response model so the keys come out
    # camelCase (matching POST /request and the page's TS interface), rather
    # than the snake_case _serialize_reading_list_request() emits directly.
    return {
        "requests": [
            ReadingListRequestResponse.model_validate(
                _serialize_reading_list_request(r)
            ).model_dump(by_alias=True, mode="json")
            for r in rows
        ]
    }


@router.post(
    "/reading-list-requests/{request_id}/approve",
    response_model=ReadingListRequestResponse,
)
@limiter.limit("60/minute")
async def approve_reading_list_request(
    request: Request,
    request_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Staff approves a pending reading-list request (queued for fulfillment)."""
    check_staff_access(current_user)

    result = await db.execute(
        select(ReadingListRequest)
        .options(selectinload(ReadingListRequest.reading_list))
        .where(ReadingListRequest.id == request_id)
    )
    row = result.scalar_one_or_none()
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Reading list request not found"
        )

    if row.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Only pending requests can be approved (current status: {row.status})",
        )

    row.status = "approved"
    await db.commit()
    await db.refresh(row)
    return _serialize_reading_list_request(row)


@router.post(
    "/reading-list-requests/{request_id}/fulfill",
    response_model=ReadingListRequestResponse,
)
@limiter.limit("60/minute")
async def fulfill_reading_list_request(
    request: Request,
    request_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Staff marks an approved request as fulfilled (copies delivered)."""
    check_staff_access(current_user)

    result = await db.execute(
        select(ReadingListRequest)
        .options(selectinload(ReadingListRequest.reading_list))
        .where(ReadingListRequest.id == request_id)
    )
    row = result.scalar_one_or_none()
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Reading list request not found"
        )

    if row.status not in ("pending", "approved"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Only pending or approved requests can be fulfilled (current status: {row.status})",
        )

    row.status = "fulfilled"
    row.fulfilled_by_user_id = current_user.id
    row.fulfilled_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(row)
    return _serialize_reading_list_request(row)


@router.post(
    "/reading-list-requests/{request_id}/reject",
    response_model=ReadingListRequestResponse,
)
@limiter.limit("60/minute")
async def reject_reading_list_request(
    request: Request,
    request_id: int,
    payload: ReadingListRequestReject,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Staff rejects a pending request."""
    check_staff_access(current_user)

    result = await db.execute(
        select(ReadingListRequest)
        .options(selectinload(ReadingListRequest.reading_list))
        .where(ReadingListRequest.id == request_id)
    )
    row = result.scalar_one_or_none()
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Reading list request not found"
        )

    if row.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Only pending requests can be rejected (current status: {row.status})",
        )

    row.status = "rejected"
    row.rejection_reason = payload.reason
    await db.commit()
    await db.refresh(row)
    return _serialize_reading_list_request(row)


@router.delete(
    "/reading-list-requests/{request_id}",
    status_code=status.HTTP_200_OK,
    dependencies=[Depends(require_for_teachers_enabled)],
)
@limiter.limit("60/minute")
async def cancel_reading_list_request(
    request: Request,
    request_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Soft-cancel: teacher cancels their own pending request."""
    row = await get_or_404(db, ReadingListRequest, request_id, "Reading list request not found")

    if row.teacher_user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only cancel your own reading list requests",
        )

    if row.status not in ("pending", "approved"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot cancel a request in status: {row.status}",
        )

    row.status = "cancelled"
    await db.commit()
    return {"status": "cancelled", "id": request_id}
