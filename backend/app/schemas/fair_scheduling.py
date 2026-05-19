# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Fair Scheduling System Pydantic Schemas

Request/response schemas for:
- Constraint solver schedule generation
- Schedule transparency / explanations
- Preference learning
- Call-out coverage
- Exhaustion / fatigue tracking
- Payroll integration
- Staff scheduling profiles
- Dashboard aggregations
"""

from datetime import date, datetime, time
from typing import Dict, List, Optional, Any
from enum import Enum

from pydantic import BaseModel, Field

from app.schemas._base import StrictInputSchema


# =============================================================================
# Enums
# =============================================================================

class ScheduleGenerationStatus(str, Enum):
    PENDING = "pending"
    RUNNING = "running"
    OPTIMAL = "optimal"
    FEASIBLE = "feasible"
    INFEASIBLE = "infeasible"
    TIMEOUT = "timeout"
    FAILED = "failed"


class FatigueLevel(str, Enum):
    LOW = "low"
    MODERATE = "moderate"
    HIGH = "high"
    CRITICAL = "critical"


class CalloutStatus(str, Enum):
    OPEN = "open"
    SEARCHING = "searching"
    COVERED = "covered"
    PARTIAL = "partial"
    UNCOVERED = "uncovered"
    CANCELLED = "cancelled"


class CalloutUrgency(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    EMERGENCY = "emergency"


class PayrollExportStatus(str, Enum):
    PENDING = "pending"
    EXPORTED = "exported"
    CONFIRMED = "confirmed"
    ERROR = "error"


class EmploymentType(str, Enum):
    FULL_TIME = "full_time"
    PART_TIME = "part_time"
    TEMPORARY = "temporary"
    SEASONAL = "seasonal"


# =============================================================================
# Schedule Generation (Constraint Solver)
# =============================================================================

class ScheduleGenerationCreate(StrictInputSchema):
    """Request to generate a new schedule."""
    branch_id: int
    period_start: date
    period_end: date
    solver_config: Optional[Dict[str, Any]] = None


class ScheduleGenerationResponse(BaseModel):
    """Response from schedule generation."""
    id: int
    branch_id: int
    period_start: date
    period_end: date
    status: ScheduleGenerationStatus
    objective_value: Optional[float]
    solve_time_seconds: Optional[float]
    total_shifts_assigned: int
    total_violations: int
    fairness_score: Optional[float]
    constraint_summary: Optional[Dict[str, Any]]
    is_published: bool
    created_at: datetime | None = None
    class Config:
        from_attributes = True


class SchedulePublishRequest(StrictInputSchema):
    """Request to publish a generated schedule."""
    generation_id: int


# =============================================================================
# Schedule Explanations (Transparency)
# =============================================================================

class ScheduleExplanationResponse(BaseModel):
    """Why a particular shift was assigned to a staff member."""
    id: int
    generation_id: int
    shift_id: int
    staff_id: int
    explanation_type: str
    explanation_text: str
    contributing_factors: List[Dict[str, Any]]
    fairness_impact: float
    created_at: datetime | None = None
    class Config:
        from_attributes = True


class StaffScheduleExplanation(BaseModel):
    """All explanations for a staff member's schedule."""
    staff_id: int
    staff_name: str
    total_shifts: int
    total_hours: float
    fairness_score: float
    explanations: List[ScheduleExplanationResponse]
    preference_honor_rate: float
    top_factors: List[str]


# =============================================================================
# Preference Learning
# =============================================================================

class LearnedPreferenceResponse(BaseModel):
    """A learned preference for a staff member."""
    id: int
    staff_id: int
    preference_category: str
    preference_value: str
    preference_strength: float = Field(ge=-1.0, le=1.0)
    confidence: float = Field(ge=0.0, le=1.0)
    evidence: List[Dict[str, Any]]
    sample_size: int
    is_confirmed: Optional[bool]
    confirmed_at: Optional[datetime]
    calculated_at: datetime

    class Config:
        from_attributes = True


class PreferenceLearningRequest(StrictInputSchema):
    """Request to run preference learning for a staff member."""
    staff_id: int
    lookback_days: int = Field(default=180, ge=30, le=365)


class PreferenceConfirmRequest(StrictInputSchema):
    """Staff confirms or rejects a learned preference."""
    confirmed: bool


class StaffPreferenceSummary(BaseModel):
    """Summary of all learned preferences for a staff member."""
    staff_id: int
    staff_name: str
    total_preferences: int
    confirmed_count: int
    top_likes: List[Dict[str, Any]]
    top_dislikes: List[Dict[str, Any]]
    last_updated: Optional[datetime]


# =============================================================================
# Call-Out Coverage
# =============================================================================

class CalloutCreateRequest(StrictInputSchema):
    """Request to record a staff call-out."""
    branch_id: int
    shift_id: int
    callout_staff_id: int
    callout_reason: Optional[str] = None


class CalloutCoverageResponse(BaseModel):
    """Response for a call-out coverage request."""
    id: int
    branch_id: int
    original_shift_id: int
    callout_staff_id: int
    callout_reason: Optional[str]
    callout_time: datetime
    shift_date: date
    shift_start: time
    shift_end: time
    status: CalloutStatus
    urgency: CalloutUrgency
    staff_contacted: List[Dict[str, Any]]
    staff_contacted_count: int
    covering_staff_id: Optional[int]
    resolved_at: Optional[datetime]
    resolution_notes: Optional[str]
    created_at: datetime | None = None
    class Config:
        from_attributes = True


class CoverageCandidate(BaseModel):
    """A ranked candidate for covering a call-out."""
    staff_id: int
    name: str
    score: float
    factors: List[str]
    employment_type: str
    weekly_hours: float
    headroom: float


class CoverageAssignRequest(StrictInputSchema):
    """Request to assign coverage to a staff member."""
    covering_staff_id: int
    notes: Optional[str] = None


class CoverageResponseRecord(BaseModel):
    """Record a staff response to a coverage request."""
    staff_id: int
    response: str = Field(description="accepted, declined, no_response")
    reason: Optional[str] = None


# =============================================================================
# Exhaustion / Fatigue Tracking
# =============================================================================

class FatigueRecordResponse(BaseModel):
    """Fatigue assessment for a staff member."""
    id: int
    staff_id: int
    record_date: date
    fatigue_level: FatigueLevel
    fatigue_score: float
    consecutive_days_worked: int
    hours_last_7_days: float
    hours_last_14_days: float
    closing_shifts_last_7_days: int
    short_turnarounds_last_14_days: int
    overtime_hours_last_30_days: float
    days_since_last_day_off: int
    weekend_shifts_last_30_days: int
    fatigue_trend: Optional[str]
    alert_triggered: bool
    alert_message: Optional[str]
    calculated_at: datetime

    class Config:
        from_attributes = True


class TeamFatigueResponse(BaseModel):
    """Fatigue summary for a team/branch."""
    branch_id: int
    as_of_date: date
    staff_fatigue: List[Dict[str, Any]]
    critical_count: int
    high_count: int
    moderate_count: int
    low_count: int
    average_score: float


# =============================================================================
# Payroll Integration
# =============================================================================

class PayrollRecordResponse(BaseModel):
    """A payroll record for a shift."""
    id: int
    staff_id: int
    shift_id: int
    pay_period_start: date
    pay_period_end: date
    regular_hours: float
    overtime_hours: float
    holiday_hours: float
    weekend_differential_hours: float
    evening_differential_hours: float
    overtime_multiplier: float
    holiday_multiplier: float
    weekend_differential: float
    evening_differential: float
    scheduled_hours: float
    actual_hours: Optional[float]
    discrepancy_notes: Optional[str]
    export_status: PayrollExportStatus
    is_approved: bool

    class Config:
        from_attributes = True


class PayrollExportRequest(StrictInputSchema):
    """Request to export payroll data."""
    branch_id: Optional[int] = None
    pay_period_start: date
    pay_period_end: date
    export_format: str = Field(default="csv", pattern="^(csv|json|adp|paychex)$")


class PayrollExportResponse(BaseModel):
    """Response from payroll export."""
    batch_id: str
    export_status: PayrollExportStatus
    total_records: int
    total_regular_hours: float
    total_overtime_hours: float
    total_holiday_hours: float
    export_format: str
    exported_at: Optional[datetime]
    error_message: Optional[str]


class PayrollSummaryResponse(BaseModel):
    """Summary of payroll for a pay period."""
    pay_period_start: str
    pay_period_end: str
    total_records: int
    total_regular_hours: float
    total_overtime_hours: float
    total_holiday_hours: float
    staff_details: List[Dict[str, Any]]
    records_with_discrepancy: int
    pending_approval: int


class PayrollApproveRequest(StrictInputSchema):
    """Request to approve payroll records."""
    pay_period_start: date
    pay_period_end: date
    staff_id: Optional[int] = None


# =============================================================================
# Staff Scheduling Profile
# =============================================================================

class StaffSchedulingProfileCreate(StrictInputSchema):
    """Create a scheduling profile for a staff member."""
    staff_id: int
    branch_id: Optional[int] = None
    employment_type: EmploymentType
    contracted_hours_per_week: float = Field(ge=0, le=60)
    min_hours_per_week: float = Field(ge=0, le=60)
    max_hours_per_week: float = Field(ge=0, le=60)
    skills: List[str] = []
    hire_date: Optional[date] = None
    seniority_level: int = Field(default=1, ge=1, le=20)
    max_consecutive_days: int = Field(default=5, ge=1, le=7)
    min_hours_between_shifts: float = Field(default=10.0, ge=8.0, le=24.0)
    max_weekend_shifts_per_month: int = Field(default=4, ge=0, le=10)
    max_closing_shifts_per_week: int = Field(default=3, ge=0, le=7)


class StaffSchedulingProfileUpdate(StrictInputSchema):
    """Update a scheduling profile."""
    employment_type: Optional[EmploymentType] = None
    contracted_hours_per_week: Optional[float] = None
    min_hours_per_week: Optional[float] = None
    max_hours_per_week: Optional[float] = None
    skills: Optional[List[str]] = None
    hire_date: Optional[date] = None
    seniority_level: Optional[int] = None
    max_consecutive_days: Optional[int] = None
    min_hours_between_shifts: Optional[float] = None
    max_weekend_shifts_per_month: Optional[int] = None
    max_closing_shifts_per_week: Optional[int] = None
    is_active: Optional[bool] = None


class StaffSchedulingProfileResponse(BaseModel):
    """Response for a scheduling profile."""
    id: int
    staff_id: int
    branch_id: Optional[int]
    employment_type: EmploymentType
    contracted_hours_per_week: float
    min_hours_per_week: float
    max_hours_per_week: float
    skills: List[str]
    hire_date: Optional[date]
    seniority_level: int
    max_consecutive_days: int
    min_hours_between_shifts: float
    max_weekend_shifts_per_month: int
    max_closing_shifts_per_week: int
    desirable_shift_score: float
    is_active: bool
    created_at: datetime | None = None
    class Config:
        from_attributes = True


# =============================================================================
# Dashboard
# =============================================================================

class FairSchedulingDashboardResponse(BaseModel):
    """Comprehensive fair scheduling dashboard."""
    # Current period overview
    current_generation: Optional[ScheduleGenerationResponse]
    overall_fairness_score: float

    # Staff fairness breakdown
    staff_fairness: List[Dict[str, Any]]

    # Fatigue overview
    fatigue_summary: Dict[str, Any]

    # Open call-outs
    open_callouts: List[CalloutCoverageResponse]

    # Preference insights
    preference_insights: Dict[str, Any]

    # Payroll status
    payroll_status: Dict[str, Any]

    # Upcoming schedule highlights
    upcoming_highlights: List[Dict[str, Any]]


# =============================================================================
# My Shifts (per-staff dashboard tile)
# =============================================================================

class MyShiftResponse(BaseModel):
    """A single upcoming or in-progress shift for the current staff member."""
    shift_id: int
    branch_id: int
    shift_date: date
    shift_type: str
    status: str
    scheduled_start: time
    scheduled_end: time
    scheduled_hours: float
    is_holiday: bool
    is_weekend: bool
    has_open_swap: bool = False
    has_open_callout: bool = False

    class Config:
        from_attributes = True


class MyShiftsResponse(BaseModel):
    """List of upcoming shifts for the current staff member."""
    shifts: List[MyShiftResponse]
    range_start: date
    range_end: date
