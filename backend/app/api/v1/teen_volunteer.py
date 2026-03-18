"""
Teen Volunteer Program API Endpoints

Provides endpoints for:
- Teen volunteer registration and profile management
- Service hour tracking and verification
- Task assignment and completion
- Parent/guardian consent
- Mentorship pairings
- College application support
- Achievements and recognition
- Summer reading helper assignments
- Teen advisory board management
"""

from datetime import date, datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.shortcuts import get_or_404
from ...core.security import hash_password
from .auth import get_current_user
from ...models.user import User, UserRole
from ...schemas.teen_volunteer import (
    TeenVolunteerRegister, TeenVolunteerProfile, TeenVolunteerUpdate,
    TeenVolunteerApprove, TeenVolunteerHourLogCreate, TeenVolunteerHourLogResponse,
    TeenVolunteerHourLogList, TeenVolunteerTaskCreate, TeenVolunteerTaskAssign,
    TeenVolunteerTaskResponse, TeenVolunteerTaskComplete,
    SchoolVerificationLetterRequest, SchoolVerificationLetterResponse,
    MentorshipPairingCreate, MentorshipPairingResponse, MentorshipPairingUpdate,
    CollegeApplicationSupportResponse, CollegeApplicationSupportUpdate,
    TeenAdvisoryBoardMemberResponse, TeenAdvisoryBoardMemberUpdate,
    TeenAchievementResponse, TeenVolunteerStatsResponse,
    SummerReadingHelperAssignmentCreate, SummerReadingHelperAssignmentResponse,
    SummerReadingHelperAssignmentUpdate, ParentGuardianConsentResponse,
    ParentGuardianConsentCreate, TeenVolunteerHourVerify
)
from ...services.teen_volunteer_service import (
    TeenVolunteerService, ParentGuardianConsentService, TeenVolunteerHourService,
    TeenVolunteerTaskService, SchoolVerificationLetterService, MentorshipService,
    TeenAchievementService, TeenAdvisoryBoardService, SummerReadingHelperService
)

router = APIRouter(prefix="/teen-volunteer", tags=["teen-volunteer"])


# ============================================================================
# Registration and Profile Management
# ============================================================================

@router.post("/register", response_model=TeenVolunteerProfile, status_code=status.HTTP_201_CREATED)
async def register_teen_volunteer(
    data: TeenVolunteerRegister,
    db: AsyncSession = Depends(get_db)
):
    """Register a new teen volunteer."""
    # Check if email already exists
    result = await db.execute(select(User).where(User.email == data.email))
    if result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )

    # Create user account first
    user = User(
        email=data.email,
        password_hash=hash_password(data.password),
        first_name=data.first_name,
        last_name=data.last_name,
        role=UserRole.PATRON,
        is_active=True,
        patron_type="teen"
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)

    # Create teen volunteer profile
    volunteer_data = {
        "date_of_birth": data.date_of_birth,
        "school_name": data.school_name,
        "school_district": data.school_district,
        "grade_level": data.grade_level,
        "guardian_name": data.guardian_name,
        "guardian_email": data.guardian_email,
        "guardian_phone": data.guardian_phone,
        "guardian_relationship": data.guardian_relationship,
        "emergency_contact_name": data.emergency_contact_name,
        "emergency_contact_phone": data.emergency_contact_phone,
        "interests": data.interests,
        "available_days": data.available_days,
        "available_time_start": data.available_time_start,
        "available_time_end": data.available_time_end,
        "max_hours_per_week": data.max_hours_per_week,
    }

    volunteer = await TeenVolunteerService.create_teen_volunteer(
        db, user.id, volunteer_data
    )

    return volunteer


@router.get("/me/profile", response_model=TeenVolunteerProfile)
async def get_my_profile(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get current user's teen volunteer profile."""
    if not current_user.teen_volunteer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No teen volunteer profile found for current user"
        )

    volunteer = await TeenVolunteerService.get_teen_volunteer(
        db, current_user.teen_volunteer.id
    )
    return volunteer


@router.get("/{volunteer_id}", response_model=TeenVolunteerProfile)
async def get_teen_volunteer(
    volunteer_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get teen volunteer profile. Staff can view any; others only their own."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        # Non-staff: check if this is their own profile
        from ...models.teen_volunteer import TeenVolunteer as TeenVolunteerModel
        own_result = await db.execute(
            select(TeenVolunteerModel).where(TeenVolunteerModel.user_id == current_user.id)
        )
        own_volunteer = own_result.scalar_one_or_none()
        if not own_volunteer or own_volunteer.id != volunteer_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to view this profile"
            )
    volunteer = await TeenVolunteerService.get_teen_volunteer(db, volunteer_id)
    if not volunteer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teen volunteer not found"
        )
    return volunteer


@router.put("/me/profile", response_model=TeenVolunteerProfile)
async def update_my_profile(
    data: TeenVolunteerUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Update current user's teen volunteer profile."""
    if not current_user.teen_volunteer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No teen volunteer profile found"
        )

    volunteer = await TeenVolunteerService.update_teen_volunteer(
        db, current_user.teen_volunteer.id, data.model_dump(exclude_unset=True)
    )
    return volunteer


@router.get("", response_model=dict)
async def list_teen_volunteers(
    status: Optional[str] = Query(None),
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """List teen volunteers (staff only)."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only staff can list teen volunteers"
        )

    volunteers, total = await TeenVolunteerService.list_teen_volunteers(
        db, status=status, limit=limit, offset=offset
    )
    return {
        "items": volunteers,
        "total": total,
        "limit": limit,
        "offset": offset
    }


# ============================================================================
# Parent/Guardian Consent
# ============================================================================

@router.post("/me/parent-consent", response_model=ParentGuardianConsentResponse)
async def create_parent_consent(
    data: ParentGuardianConsentCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Create or update parent guardian consent."""
    if not current_user.teen_volunteer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No teen volunteer profile found"
        )

    consent = await ParentGuardianConsentService.create_or_update_consent(
        db, current_user.teen_volunteer.id, data.model_dump()
    )
    return consent


@router.get("/me/parent-consent", response_model=ParentGuardianConsentResponse)
async def get_parent_consent(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get parent guardian consent status."""
    if not current_user.teen_volunteer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No teen volunteer profile found"
        )

    consent = await ParentGuardianConsentService.get_consent(
        db, current_user.teen_volunteer.id
    )
    if not consent:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No parent/guardian consent found"
        )
    return consent


# ============================================================================
# Service Hour Tracking
# ============================================================================

@router.post("/me/hours", response_model=TeenVolunteerHourLogResponse)
async def log_service_hours(
    data: TeenVolunteerHourLogCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Log service hours."""
    if not current_user.teen_volunteer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No teen volunteer profile found"
        )

    hour_log = await TeenVolunteerHourService.log_service_hours(
        db, current_user.teen_volunteer.id, data.model_dump()
    )
    return hour_log


@router.get("/me/hours", response_model=TeenVolunteerHourLogList)
async def get_my_hours(
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get service hours for current user."""
    if not current_user.teen_volunteer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No teen volunteer profile found"
        )

    logs = await TeenVolunteerHourService.get_volunteer_hours(
        db, current_user.teen_volunteer.id, start_date, end_date
    )

    total_hours = sum(log.hours for log in logs)
    total_verified = sum(log.hours for log in logs if log.verified)
    pending = sum(1 for log in logs if not log.verified)

    return {
        "logs": logs,
        "total_hours": total_hours,
        "total_verified_hours": total_verified,
        "verification_pending": pending,
        "period_start": start_date,
        "period_end": end_date
    }


@router.post("/hours/{hour_log_id}/verify", response_model=TeenVolunteerHourLogResponse)
async def verify_hours(
    hour_log_id: int,
    data: TeenVolunteerHourVerify,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Verify service hours (staff only)."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only staff can verify hours"
        )

    hour_log = await TeenVolunteerHourService.verify_service_hours(
        db, hour_log_id, current_user.id, data.verification_notes
    )
    return hour_log


# ============================================================================
# Task Assignments
# ============================================================================

@router.post("/me/tasks", response_model=TeenVolunteerTaskResponse)
async def assign_task_to_me(
    data: TeenVolunteerTaskCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Assign a task (staff only)."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only staff can assign tasks"
        )

    if not current_user.teen_volunteer:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current user is not a teen volunteer"
        )

    task = await TeenVolunteerTaskService.create_task(
        db, current_user.teen_volunteer.id, data.model_dump()
    )
    return task


@router.get("/me/tasks", response_model=List[TeenVolunteerTaskResponse])
async def get_my_tasks(
    status: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get current user's tasks."""
    if not current_user.teen_volunteer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No teen volunteer profile found"
        )

    tasks = await TeenVolunteerTaskService.get_volunteer_tasks(
        db, current_user.teen_volunteer.id, status
    )
    return tasks


@router.put("/tasks/{task_id}/complete", response_model=TeenVolunteerTaskResponse)
async def complete_task(
    task_id: int,
    data: TeenVolunteerTaskComplete,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Mark a task as completed."""
    # Non-staff must own the task
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        from ...models.teen_volunteer import TeenVolunteer as TeenVolunteerModel, TeenVolunteerTask as TeenVolunteerTaskModel
        own_result = await db.execute(
            select(TeenVolunteerModel).where(TeenVolunteerModel.user_id == current_user.id)
        )
        own_volunteer = own_result.scalar_one_or_none()
        task_result = await db.execute(
            select(TeenVolunteerTaskModel).where(TeenVolunteerTaskModel.id == task_id)
        )
        task_record = task_result.scalar_one_or_none()
        if not own_volunteer or not task_record or task_record.volunteer_id != own_volunteer.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to complete this task"
            )
    task = await TeenVolunteerTaskService.complete_task(
        db, task_id, data.model_dump()
    )
    return task


# ============================================================================
# School Verification Letters
# ============================================================================

@router.post("/me/verification-letters", response_model=SchoolVerificationLetterResponse)
async def request_verification_letter(
    data: SchoolVerificationLetterRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Request a school verification letter."""
    if not current_user.teen_volunteer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No teen volunteer profile found"
        )

    letter = await SchoolVerificationLetterService.request_letter(
        db, current_user.teen_volunteer.id, data.model_dump()
    )
    return letter


@router.get("/me/verification-letters", response_model=List[SchoolVerificationLetterResponse])
async def get_my_verification_letters(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get verification letters for current user."""
    if not current_user.teen_volunteer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No teen volunteer profile found"
        )

    letters = await SchoolVerificationLetterService.get_volunteer_letters(
        db, current_user.teen_volunteer.id
    )
    return letters


# ============================================================================
# Mentorship Pairings
# ============================================================================

@router.post("/mentorship-pairings", response_model=MentorshipPairingResponse)
async def create_mentorship_pairing(
    data: MentorshipPairingCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Create a mentorship pairing (staff only)."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only staff can create mentorship pairings"
        )

    pairing = await MentorshipService.create_pairing(db, data.model_dump())
    return pairing


@router.get("/me/mentorship", response_model=dict)
async def get_my_mentorship(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get current user's mentorship pairings."""
    if not current_user.teen_volunteer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No teen volunteer profile found"
        )

    pairings = await MentorshipService.get_volunteer_pairings(
        db, current_user.teen_volunteer.id
    )
    return {
        "mentorships": pairings,
        "total": len(pairings)
    }


@router.put("/mentorship-pairings/{pairing_id}", response_model=MentorshipPairingResponse)
async def update_mentorship_pairing(
    pairing_id: int,
    data: MentorshipPairingUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Update a mentorship pairing."""
    # Get the pairing to check authorization
    from ...models.teen_volunteer import MentorshipPairing as MentorshipPairingModel
    pairing_model = await get_or_404(db, MentorshipPairingModel, pairing_id, "Mentorship pairing not found")

    # Check authorization: must be staff/admin or involved in the pairing
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.DIRECTOR]:
        if not current_user.teen_volunteer:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to update this pairing"
            )
        if (pairing_model.mentor_id != current_user.teen_volunteer.id and
            pairing_model.mentee_id != current_user.teen_volunteer.id):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to update this pairing"
            )

    pairing = await MentorshipService.update_pairing(
        db, pairing_id, data.model_dump(exclude_unset=True)
    )
    return pairing


# ============================================================================
# College Application Support
# ============================================================================

@router.get("/me/college-support", response_model=CollegeApplicationSupportResponse)
async def get_college_support(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get college application support."""
    if not current_user.teen_volunteer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No teen volunteer profile found"
        )

    from ...models.teen_volunteer import CollegeApplicationSupport
    result = await db.execute(
        select(CollegeApplicationSupport).where(
            CollegeApplicationSupport.volunteer_id == current_user.teen_volunteer.id
        )
    )
    support = result.scalar_one_or_none()

    if not support:
        # Create default support record if it doesn't exist
        support = CollegeApplicationSupport(
            volunteer_id=current_user.teen_volunteer.id
        )
        db.add(support)
        await db.commit()
        await db.refresh(support)

    return support


@router.put("/me/college-support", response_model=CollegeApplicationSupportResponse)
async def update_college_support(
    data: CollegeApplicationSupportUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Update college application support info."""
    if not current_user.teen_volunteer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No teen volunteer profile found"
        )

    from ...models.teen_volunteer import CollegeApplicationSupport
    result = await db.execute(
        select(CollegeApplicationSupport).where(
            CollegeApplicationSupport.volunteer_id == current_user.teen_volunteer.id
        )
    )
    support = result.scalar_one_or_none()

    if not support:
        # Create if it doesn't exist
        support = CollegeApplicationSupport(
            volunteer_id=current_user.teen_volunteer.id
        )
        db.add(support)

    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        if value is not None:
            setattr(support, key, value)

    support.updated_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(support)

    return support


# ============================================================================
# Achievements and Recognition
# ============================================================================

@router.get("/me/achievements", response_model=List[TeenAchievementResponse])
async def get_my_achievements(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get current user's achievements."""
    if not current_user.teen_volunteer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No teen volunteer profile found"
        )

    achievements = await TeenAchievementService.get_volunteer_achievements(
        db, current_user.teen_volunteer.id
    )
    return achievements


@router.get("/me/stats", response_model=TeenVolunteerStatsResponse)
async def get_my_stats(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get teen volunteer statistics."""
    if not current_user.teen_volunteer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No teen volunteer profile found"
        )

    volunteer = current_user.teen_volunteer

    # Get recent achievements (limit to 5)
    from sqlalchemy import func
    await db.execute(
        select(TeenAchievementResponse.__class__.__mro__[1])  # Get the actual model
        .where(TeenAchievementResponse.__class__.__mro__[1].volunteer_id == volunteer.id)
        .order_by(TeenAchievementResponse.__class__.__mro__[1].earned_date.desc())
        .limit(5)
    )
    # Simpler approach - just get achievements
    achievements = await TeenAchievementService.get_volunteer_achievements(
        db, volunteer.id
    )
    recent_achievements = achievements[:5]

    # Get tasks in progress
    from sqlalchemy import and_
    from ...models.teen_volunteer import TeenVolunteerTask
    tasks_result = await db.execute(
        select(func.count()).select_from(TeenVolunteerTask).where(
            and_(
                TeenVolunteerTask.volunteer_id == volunteer.id,
                TeenVolunteerTask.status != "completed"
            )
        )
    )
    tasks_in_progress = tasks_result.scalar() or 0

    # Calculate average task rating
    avg_rating_result = await db.execute(
        select(func.avg(TeenVolunteerTask.difficulty_rating)).where(
            and_(
                TeenVolunteerTask.volunteer_id == volunteer.id,
                TeenVolunteerTask.difficulty_rating.isnot(None)
            )
        )
    )
    average_task_rating = avg_rating_result.scalar()

    stats = {
        "total_service_hours": volunteer.total_service_hours,
        "total_verified_hours": volunteer.total_verified_hours,
        "total_tasks_completed": volunteer.total_tasks_completed,
        "total_achievements": volunteer.total_achievements,
        "current_recognition_level": volunteer.current_recognition_level,
        "hours_until_next_level": max(0, 100 - volunteer.total_verified_hours),  # Simplified
        "recent_achievements": recent_achievements,
        "tasks_in_progress": tasks_in_progress,
        "average_task_rating": average_task_rating,
        "last_active": volunteer.last_active_at
    }
    return stats


# ============================================================================
# Teen Advisory Board
# ============================================================================

@router.get("/board-members", response_model=List[TeenAdvisoryBoardMemberResponse])
async def list_board_members(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """List teen advisory board members."""
    members = await TeenAdvisoryBoardService.list_board_members(db)
    return members


@router.post("/board-members", response_model=TeenAdvisoryBoardMemberResponse)
async def add_board_member(
    volunteer_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Add volunteer to teen advisory board (director only)."""
    if current_user.role not in [UserRole.DIRECTOR, UserRole.ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only director can add board members"
        )

    # Get the date for term_start
    from datetime import date as dateclass
    member_data = {
        "term_start": dateclass.today()
    }

    member = await TeenAdvisoryBoardService.add_board_member(
        db, volunteer_id, member_data
    )
    return member


# ============================================================================
# Summer Reading Helper Program
# ============================================================================

@router.post("/summer-reading-assignment", response_model=SummerReadingHelperAssignmentResponse)
async def create_summer_assignment(
    data: SummerReadingHelperAssignmentCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Create summer reading helper assignment (staff only)."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only staff can create assignments"
        )

    # Use current user if they are a teen volunteer, otherwise require volunteer_id
    if current_user.teen_volunteer:
        volunteer_id = current_user.teen_volunteer.id
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current user is not a teen volunteer"
        )

    assignment_data = {
        **data.model_dump(),
        "assigned_by_id": current_user.id
    }

    assignment = await SummerReadingHelperService.create_assignment(
        db, volunteer_id, assignment_data
    )
    return assignment


@router.get("/me/summer-reading-assignments", response_model=List[SummerReadingHelperAssignmentResponse])
async def get_my_summer_assignments(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get current user's summer reading assignments."""
    if not current_user.teen_volunteer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No teen volunteer profile found"
        )

    assignments = await SummerReadingHelperService.get_volunteer_assignments(
        db, current_user.teen_volunteer.id
    )
    return assignments
