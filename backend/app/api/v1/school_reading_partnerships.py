"""
School Reading Partnerships API.
Manages reading programs tied to schools, shared reading lists, and teacher dashboards.
"""

from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel
from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ...core.database import get_db
from ...core.rate_limit import limiter
from ...models.outreach import OutreachPartner, BulkCheckout, PartnershipTier
from ...models.reading import (
    ReadingLogEntry,
    ReadingProgram,
    ReadingRegistration,
    SchoolBadge,
    SchoolBadgeEarned,
    SharedReadingList,
    SharedReadingListItem,
)
from ...models.user import User, UserRole
from ...schemas.reading import (
    SchoolBadgeCreate,
    SchoolBadgeResponse,
    SharedReadingListCreate,
    SharedReadingListItemCreate,
    SharedReadingListItemResponse,
    SharedReadingListResponse,
)
from .auth import get_current_user

router = APIRouter(prefix="/school-partnerships", tags=["school-partnerships"])


def require_staff(user: User):
    """Require staff access."""
    if user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Staff access required")


def require_teacher_or_staff(user: User):
    """Require teacher or staff access."""
    if user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        # Check if user is associated with a school as a teacher
        if not user.metadata or "school_id" not in user.metadata:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN, detail="Teacher or staff access required"
            )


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
    require_staff(current_user)

    # Verify school exists
    school_result = await db.execute(select(OutreachPartner).where(OutreachPartner.id == school_id))
    school = school_result.scalar_one_or_none()
    if not school:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="School not found")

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


@router.get("/schools/{school_id}/reading-lists", response_model=List[SharedReadingListResponse])
@limiter.limit("120/minute")
async def list_school_reading_lists(
    request: Request,
    school_id: int,
    active_only: bool = Query(False),
    db: AsyncSession = Depends(get_db),
):
    """List all reading lists for a school."""
    # Verify school exists
    school_result = await db.execute(select(OutreachPartner).where(OutreachPartner.id == school_id))
    school = school_result.scalar_one_or_none()
    if not school:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="School not found")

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


@router.get("/reading-lists/{list_id}", response_model=SharedReadingListResponse)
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
    list_result = await db.execute(select(SharedReadingList).where(SharedReadingList.id == list_id))
    reading_list = list_result.scalar_one_or_none()
    if not reading_list:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reading list not found")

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
    require_staff(current_user)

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
    require_staff(current_user)

    # Verify school exists
    school_result = await db.execute(select(OutreachPartner).where(OutreachPartner.id == school_id))
    school = school_result.scalar_one_or_none()
    if not school:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="School not found")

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


@router.get("/schools/{school_id}/badges", response_model=List[SchoolBadgeResponse])
@limiter.limit("120/minute")
async def list_school_badges(
    request: Request,
    school_id: int,
    active_only: bool = Query(False),
    db: AsyncSession = Depends(get_db),
):
    """List all badges for a school."""
    # Verify school exists
    school_result = await db.execute(select(OutreachPartner).where(OutreachPartner.id == school_id))
    school = school_result.scalar_one_or_none()
    if not school:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="School not found")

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
    school_result = await db.execute(select(OutreachPartner).where(OutreachPartner.id == school_id))
    school = school_result.scalar_one_or_none()
    if not school:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="School not found")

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
    require_staff(current_user)

    # Verify school exists
    school_result = await db.execute(select(OutreachPartner).where(OutreachPartner.id == school_id))
    school = school_result.scalar_one_or_none()
    if not school:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="School not found")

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


@router.get("/schools/{school_id}/programs", response_model=List[dict])
@limiter.limit("120/minute")
async def list_school_programs(
    request: Request,
    school_id: int,
    active_only: bool = Query(False),
    db: AsyncSession = Depends(get_db),
):
    """List all reading programs for a school."""
    # Verify school exists
    school_result = await db.execute(select(OutreachPartner).where(OutreachPartner.id == school_id))
    school = school_result.scalar_one_or_none()
    if not school:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="School not found")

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
    require_staff(current_user)

    # Verify school exists
    school_result = await db.execute(select(OutreachPartner).where(OutreachPartner.id == school_id))
    school = school_result.scalar_one_or_none()
    if not school:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="School not found")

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
    school_result = await db.execute(select(OutreachPartner).where(OutreachPartner.id == school_id))
    school = school_result.scalar_one_or_none()
    if not school:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="School not found")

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
        checkout_name=checkout_data.get("checkout_name", f"Reading Program Collection"),
        requestor_name=current_user.name or current_user.email,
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
    school_result = await db.execute(select(OutreachPartner).where(OutreachPartner.id == school_id))
    school = school_result.scalar_one_or_none()
    if not school:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="School not found")

    # Fetch bulk checkouts
    conditions = [BulkCheckout.partner_id == school_id]
    if status_filter != "all":
        conditions.append(BulkCheckout.status == status_filter)

    query = select(BulkCheckout).where(*conditions).order_by(BulkCheckout.checkout_date.desc())

    result = await db.execute(query)
    checkouts = result.scalars().all()

    return [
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
    ]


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
    checkout_result = await db.execute(
        select(BulkCheckout).where(BulkCheckout.id == checkout_id)
    )
    checkout = checkout_result.scalar_one_or_none()
    if not checkout:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bulk checkout not found")

    # Extract program ID from notes (if present)
    # In real implementation, you might want a foreign key relationship
    program_id = None
    if checkout.notes and "Reading Program ID:" in checkout.notes:
        try:
            program_id = int(checkout.notes.split("Reading Program ID: ")[1].split(".")[0])
        except (IndexError, ValueError):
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
    school_result = await db.execute(select(OutreachPartner).where(OutreachPartner.id == school_id))
    school = school_result.scalar_one_or_none()
    if not school:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="School not found")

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
    require_staff(current_user)

    # Verify valid tier
    valid_tiers = ["bronze", "silver", "gold", "platinum"]
    if new_tier not in valid_tiers:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid tier")

    # Verify school exists
    school_result = await db.execute(select(OutreachPartner).where(OutreachPartner.id == school_id))
    school = school_result.scalar_one_or_none()
    if not school:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="School not found")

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
    school_result = await db.execute(select(OutreachPartner).where(OutreachPartner.id == school_id))
    school = school_result.scalar_one_or_none()
    if not school:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="School not found")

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
