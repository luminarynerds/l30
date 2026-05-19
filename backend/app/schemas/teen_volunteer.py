# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Pydantic schemas for teen volunteer features.

Provides validation schemas for:
- Teen volunteer registration and profile management
- Service hour logging and tracking
- Task assignment and completion
- Parent/guardian consent
- Mentorship pairings
- College application support
- Achievements and recognition
- Summer reading helper assignments
"""

from datetime import date, datetime
from typing import List, Optional

from pydantic import BaseModel, Field, EmailStr, field_validator

from app.schemas._base import StrictInputSchema


# ============================================================================
# Enums (referenced from models)
# ============================================================================

class ParentGuardianConsentCreate(StrictInputSchema):
    """Create/update parent guardian consent."""
    status: str = Field(..., description="Consent status")
    consent_form_version: str
    acknowledges_health_risks: bool = False
    acknowledges_background_check: bool = False
    authorizes_transportation: bool = False
    authorizes_photo_use: bool = False
    authorizes_media_mention: bool = False
    special_restrictions: Optional[str] = None
    task_restrictions: List[str] = []
    contact_frequency: str = "monthly"
    preferred_contact_method: str = "email"


class ParentGuardianConsentResponse(BaseModel):
    """Parent guardian consent response."""
    id: int
    volunteer_id: int
    status: str
    consent_form_version: str
    consent_signed_date: Optional[datetime] = None
    acknowledges_health_risks: bool
    authorizes_transportation: bool
    authorizes_photo_use: bool
    created_at: datetime | None = None
    updated_at: datetime | None = None
    class Config:
        from_attributes = True


# ============================================================================
# Teen Volunteer Registration and Profile
# ============================================================================

class TeenVolunteerRegister(BaseModel):
    """Registration for new teen volunteers."""
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=8)
    date_of_birth: date

    # School info
    school_name: Optional[str] = None
    school_district: Optional[str] = None
    grade_level: Optional[str] = None

    # Guardian info
    guardian_name: str = Field(..., min_length=1)
    guardian_email: EmailStr
    guardian_phone: str = Field(..., min_length=10)
    guardian_relationship: Optional[str] = None

    # Emergency contact
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None

    # Interests and availability
    interests: List[str] = []
    available_days: List[str] = []
    available_time_start: Optional[str] = None
    available_time_end: Optional[str] = None
    max_hours_per_week: int = Field(10, ge=1, le=40)

    @field_validator('date_of_birth')
    @classmethod
    def validate_age(cls, v):
        """Ensure teen is 13-18 years old."""
        from datetime import datetime
        today = datetime.now().date()
        age = (today - v).days // 365
        if age < 13:
            raise ValueError("Must be at least 13 years old")
        if age > 18:
            raise ValueError("Teen volunteer program is for ages 13-18")
        return v


class TeenVolunteerProfile(BaseModel):
    """Teen volunteer profile response."""
    id: int
    user_id: int
    status: str
    date_of_birth: date
    age_at_registration: int

    # School
    school_name: Optional[str] = None
    grade_level: Optional[str] = None

    # Guardian
    guardian_name: str
    guardian_email: str
    guardian_phone: str

    # Stats
    total_service_hours: float
    total_verified_hours: float
    total_tasks_completed: int

    # Recognition
    current_recognition_level: str
    total_achievements: int
    is_teen_board_member: bool

    # Status
    status: str
    background_check_completed: bool
    training_completed: bool
    safety_acknowledgment: bool

    # Dates
    approved_at: Optional[datetime] = None
    created_at: datetime | None = None
    updated_at: datetime | None = None
    class Config:
        from_attributes = True


class TeenVolunteerUpdate(StrictInputSchema):
    """Update teen volunteer profile."""
    interests: Optional[List[str]] = None
    preferred_task_types: Optional[List[str]] = None
    available_days: Optional[List[str]] = None
    available_time_start: Optional[str] = None
    available_time_end: Optional[str] = None
    max_hours_per_week: Optional[int] = Field(None, ge=1, le=40)
    has_health_restrictions: Optional[bool] = None
    health_restrictions_notes: Optional[str] = None


# ============================================================================
# Service Hour Logging
# ============================================================================

class TeenVolunteerHourLogCreate(StrictInputSchema):
    """Log service hours."""
    service_date: date
    hours: float = Field(..., gt=0, le=24)
    minutes: int = Field(0, ge=0, le=59)
    task_type: str
    task_description: Optional[str] = None
    task_id: Optional[int] = None
    location_notes: Optional[str] = None

    # Impact metrics
    items_shelved: int = Field(0, ge=0)
    programs_assisted: int = Field(0, ge=0)
    patrons_helped: int = Field(0, ge=0)
    books_cataloged: int = Field(0, ge=0)

    volunteer_notes: Optional[str] = None


class TeenVolunteerHourLogResponse(BaseModel):
    """Service hour log response."""
    id: int
    volunteer_id: int
    service_date: date
    hours: float
    minutes: int
    task_type: str
    task_description: Optional[str]
    verified: bool
    verified_at: Optional[datetime] = None
    items_shelved: int
    programs_assisted: int
    patrons_helped: int
    books_cataloged: int
    created_at: datetime | None = None
    class Config:
        from_attributes = True


class TeenVolunteerHourLogList(BaseModel):
    """List of service hour logs with summary."""
    logs: List[TeenVolunteerHourLogResponse]
    total_hours: float
    total_verified_hours: float
    verification_pending: int
    period_start: Optional[date] = None
    period_end: Optional[date] = None


# ============================================================================
# Task Assignments
# ============================================================================

class TeenVolunteerTaskCreate(StrictInputSchema):
    """Create a task assignment."""
    title: str = Field(..., min_length=1, max_length=200)
    description: str = Field(..., min_length=10)
    task_type: str
    difficulty: str = "beginner"
    min_age_required: int = 13
    max_age_recommended: Optional[int] = None
    estimated_hours: float = Field(..., gt=0)
    skills_required: List[str] = []
    requires_training: bool = False
    hazards: Optional[str] = None
    safety_precautions: Optional[str] = None


class TeenVolunteerTaskAssign(BaseModel):
    """Assign a task to a volunteer."""
    task_id: int
    volunteer_id: int
    due_date: Optional[date] = None
    notes: Optional[str] = None


class TeenVolunteerTaskResponse(BaseModel):
    """Task assignment response."""
    id: int
    volunteer_id: int
    title: str
    description: str
    task_type: str
    difficulty: str
    status: str
    estimated_hours: float
    assigned_date: datetime
    due_date: Optional[date]
    completed_date: Optional[datetime] = None
    difficulty_rating: Optional[int] = None

    class Config:
        from_attributes = True


class TeenVolunteerTaskComplete(BaseModel):
    """Complete a task assignment."""
    volunteer_feedback: Optional[str] = None
    difficulty_rating: int = Field(..., ge=1, le=5)


# ============================================================================
# School Verification Letters
# ============================================================================

class SchoolVerificationLetterRequest(StrictInputSchema):
    """Request a school verification letter."""
    service_period_start: date
    service_period_end: date
    school_email: Optional[str] = None
    school_contact_person: Optional[str] = None
    special_notes: Optional[str] = None


class SchoolVerificationLetterResponse(BaseModel):
    """School verification letter response."""
    id: int
    volunteer_id: int
    request_date: datetime
    service_period_start: date
    service_period_end: date
    total_service_hours: float
    status: str
    generated_date: Optional[datetime] = None
    sent_date: Optional[datetime] = None
    picked_up_date: Optional[datetime] = None

    class Config:
        from_attributes = True


# ============================================================================
# Mentorship Pairings
# ============================================================================

class MentorshipPairingCreate(StrictInputSchema):
    """Create a mentorship pairing."""
    mentor_id: int
    mentee_id: int
    pairing_reason: Optional[str] = None
    goals: List[str] = []
    expected_duration: Optional[str] = None
    focus_areas: List[str] = []
    meeting_frequency: str = "weekly"
    preferred_meeting_time: Optional[str] = None
    meeting_location: Optional[str] = None


class MentorshipPairingResponse(BaseModel):
    """Mentorship pairing response."""
    id: int
    mentor_id: int
    mentee_id: int
    status: str
    paired_date: Optional[datetime] = None
    goals: List[str]
    expected_duration: Optional[str]
    focus_areas: List[str]
    meeting_frequency: str
    completed_date: Optional[datetime] = None

    class Config:
        from_attributes = True


class MentorshipPairingUpdate(StrictInputSchema):
    """Update mentorship pairing."""
    goals: Optional[List[str]] = None
    focus_areas: Optional[List[str]] = None
    meeting_frequency: Optional[str] = None
    preferred_meeting_time: Optional[str] = None
    status: Optional[str] = None
    mentor_feedback: Optional[str] = None
    mentee_feedback: Optional[str] = None


# ============================================================================
# College Application Support
# ============================================================================

class CollegeApplicationSupportResponse(BaseModel):
    """College application support response."""
    id: int
    volunteer_id: int
    has_letter_of_recommendation: bool
    certified_hours: float
    essay_feedback_provided: bool
    interview_prep_completed: bool
    interview_prep_sessions: int
    college_counselor_contacted: bool
    target_colleges: List[str]
    college_interests: List[str]
    created_at: datetime | None = None
    updated_at: datetime | None = None
    class Config:
        from_attributes = True


class CollegeApplicationSupportUpdate(StrictInputSchema):
    """Update college application support."""
    has_letter_of_recommendation: Optional[bool] = None
    certified_hours: Optional[float] = None
    essay_feedback_provided: Optional[bool] = None
    interview_prep_completed: Optional[bool] = None
    interview_prep_sessions: Optional[int] = None
    college_counselor_contacted: Optional[bool] = None
    target_colleges: Optional[List[str]] = None
    college_interests: Optional[List[str]] = None
    leadership_summary: Optional[str] = None
    impact_statement: Optional[str] = None


# ============================================================================
# Teen Advisory Board
# ============================================================================

class TeenAdvisoryBoardMemberResponse(BaseModel):
    """Teen advisory board member response."""
    id: int
    volunteer_id: int
    joined_date: datetime
    term_start: date
    term_end: Optional[date]
    position: Optional[str]
    total_meetings_attended: int
    attendance_percentage: float
    initiatives_proposed: int
    initiatives_approved: int
    is_active: bool

    class Config:
        from_attributes = True


class TeenAdvisoryBoardMemberUpdate(StrictInputSchema):
    """Update teen advisory board member."""
    position: Optional[str] = None
    term_end: Optional[date] = None
    is_active: Optional[bool] = None
    performance_notes: Optional[str] = None
    leadership_rating: Optional[int] = Field(None, ge=1, le=5)


# ============================================================================
# Achievements and Recognition
# ============================================================================

class TeenAchievementResponse(BaseModel):
    """Achievement/badge response."""
    id: int
    volunteer_id: int
    achievement_type: str
    title: str
    description: str
    badge_icon_url: Optional[str]
    earned_date: datetime
    milestone_number: Optional[int]
    associated_hours: Optional[float]
    is_public: bool
    recognition_level: Optional[str]

    class Config:
        from_attributes = True


class TeenVolunteerStatsResponse(BaseModel):
    """Teen volunteer statistics response."""
    total_service_hours: float
    total_verified_hours: float
    total_tasks_completed: int
    total_achievements: int
    current_recognition_level: str
    hours_until_next_level: float
    recent_achievements: List[TeenAchievementResponse]
    tasks_in_progress: int
    average_task_rating: Optional[float]
    last_active: Optional[datetime]


# ============================================================================
# Summer Reading Helper Program
# ============================================================================

class SummerReadingHelperAssignmentCreate(StrictInputSchema):
    """Create summer reading helper assignment."""
    summer_year: int
    responsibilities: List[str] = []
    age_groups_assigned: List[str] = []
    branch_assignments: List[int] = []


class SummerReadingHelperAssignmentResponse(BaseModel):
    """Summer reading helper assignment response."""
    id: int
    volunteer_id: int
    summer_year: int
    assignment_date: datetime
    responsibilities: List[str]
    age_groups_assigned: List[str]
    status: str
    total_hours: float
    children_helped: int
    sessions_led: int
    completion_date: Optional[datetime]

    class Config:
        from_attributes = True


class SummerReadingHelperAssignmentUpdate(StrictInputSchema):
    """Update summer reading helper assignment."""
    status: Optional[str] = None
    total_hours: Optional[float] = None
    children_helped: Optional[int] = None
    sessions_led: Optional[int] = None
    program_rating: Optional[int] = Field(None, ge=1, le=5)
    staff_evaluation: Optional[str] = None


# ============================================================================
# Admin/Staff Endpoints
# ============================================================================

class TeenVolunteerApprove(BaseModel):
    """Approve a teen volunteer application."""
    approval_notes: Optional[str] = None
    background_check_date: Optional[date] = None
    training_date: Optional[date] = None


class TeenVolunteerHourVerify(BaseModel):
    """Verify service hours."""
    verified: bool = True
    verification_notes: Optional[str] = None
