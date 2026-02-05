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

from datetime import date
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
# from ...core.security import get_current_user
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
    # TODO: Create user account first
    # For now, this is a placeholder that shows the schema
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="Teen volunteer registration requires user account creation"
    )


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
    """Get teen volunteer profile (public info)."""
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

    # TODO: Implement get consent
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="Not yet implemented"
    )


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
    # TODO: Implement get letters
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="Not yet implemented"
    )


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
    # TODO: Implement get mentorship
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="Not yet implemented"
    )


@router.put("/mentorship-pairings/{pairing_id}", response_model=MentorshipPairingResponse)
async def update_mentorship_pairing(
    pairing_id: int,
    data: MentorshipPairingUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Update a mentorship pairing."""
    # TODO: Implement update
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="Not yet implemented"
    )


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

    # TODO: Implement get support
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="Not yet implemented"
    )


@router.put("/me/college-support", response_model=CollegeApplicationSupportResponse)
async def update_college_support(
    data: CollegeApplicationSupportUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Update college application support info."""
    # TODO: Implement update
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="Not yet implemented"
    )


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

    # TODO: Implement get achievements
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="Not yet implemented"
    )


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

    # TODO: Implement stats
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="Not yet implemented"
    )


# ============================================================================
# Teen Advisory Board
# ============================================================================

@router.get("/board-members", response_model=List[TeenAdvisoryBoardMemberResponse])
async def list_board_members(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """List teen advisory board members."""
    # TODO: Implement list
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="Not yet implemented"
    )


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

    # TODO: Implement add
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="Not yet implemented"
    )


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

    # TODO: Get volunteer ID from request or current user
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="Not yet implemented"
    )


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

    # TODO: Implement get
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="Not yet implemented"
    )
