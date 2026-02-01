"""
State Compliance API Endpoints.

Provides access to state-specific compliance requirements including:
- Patron confidentiality laws
- Data retention periods
- Law enforcement response requirements
- State library reporting
- ID verification requirements
"""

import logging
from datetime import date
from typing import Any, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.user import User, UserRole
from ...services.state_compliance_service import StateComplianceService
from .auth import get_current_user

router = APIRouter(prefix="/state-compliance", tags=["state-compliance"])
logger = logging.getLogger(__name__)


# =============================================================================
# Pydantic Schemas
# =============================================================================


class StateComplianceSummary(BaseModel):
    """Summary of state compliance configuration."""
    state_code: str
    state_name: str
    configured: bool
    last_reviewed: Optional[str] = None
    confidentiality: Optional[dict] = None
    retention: Optional[dict] = None
    law_enforcement: Optional[dict] = None
    reporting: Optional[dict] = None
    id_verification: Optional[dict] = None
    accessibility: Optional[dict] = None


class DisclosureValidationRequest(BaseModel):
    """Request to validate a disclosure request."""
    state_code: str = Field(..., min_length=2, max_length=2)
    request_type: str = Field(..., description="Type of request: subpoena, warrant, court_order, informal")
    record_type: str = Field(default="circulation", description="Type of record: circulation, registration, internet, programs")
    has_court_order: bool = False
    has_subpoena: bool = False
    has_warrant: bool = False
    is_grand_jury: bool = False


class DisclosureValidationResponse(BaseModel):
    """Response from disclosure validation."""
    valid: bool
    reason: str
    state_code: str
    confidentiality_statute: Optional[str] = None
    confidentiality_strength: Optional[str] = None
    record_protected: bool = True
    requires_court_order: bool = True
    patron_notification_required: bool = True
    patron_notification_allowed: bool = True
    notification_delay_days: int = 0
    applicable_exceptions: List[dict] = []


class RegistrationValidationRequest(BaseModel):
    """Request to validate registration documents."""
    state_code: str = Field(..., min_length=2, max_length=2)
    age: int = Field(..., ge=0, le=150)
    has_photo_id: bool = False
    photo_id_type: Optional[str] = None
    has_residency_proof: bool = False
    residency_proof_type: Optional[str] = None


class RegistrationValidationResponse(BaseModel):
    """Response from registration document validation."""
    valid: bool
    missing_requirements: List[str]
    is_adult: bool
    state_code: str
    card_validity_years: int


class RetentionPeriods(BaseModel):
    """Data retention periods for a state."""
    checkout_record_retention_years: int
    financial_record_retention_years: int
    patron_data_retention_after_closure_days: int
    system_log_retention_days: int


class ReportingRequirements(BaseModel):
    """State library reporting requirements."""
    state_library_name: Optional[str] = None
    state_library_id: Optional[str] = None
    annual_report_due: Optional[str] = None
    required_statistics: List[str] = []
    report_template: Optional[str] = None
    state_code: str


class UpcomingDeadline(BaseModel):
    """Upcoming report deadline."""
    state_code: str
    state_name: str
    state_library_name: Optional[str] = None
    due_date: str
    days_until_due: int
    report_template: Optional[str] = None


class PatronNotificationRequirements(BaseModel):
    """Patron notification requirements for a state."""
    notification_required: bool
    notification_allowed: bool
    delay_days: int
    state_code: Optional[str] = None
    confidentiality_strength: Optional[str] = None


# =============================================================================
# Helper Functions
# =============================================================================


def require_staff_or_higher(current_user: User = Depends(get_current_user)) -> User:
    """Require STAFF, ADMIN, or SUPER_ADMIN role."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR, UserRole.LEGAL]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Staff access required"
        )
    return current_user


def require_director_or_higher(current_user: User = Depends(get_current_user)) -> User:
    """Require DIRECTOR, ADMIN, or SUPER_ADMIN role."""
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Director access required"
        )
    return current_user


# =============================================================================
# Endpoints
# =============================================================================


@router.get("/states", response_model=List[dict])
async def list_configured_states(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_or_higher),
):
    """
    List all configured states.

    Returns basic info about each state's compliance configuration.
    """
    service = StateComplianceService(db)
    configs = await service.get_all_state_configs()

    return [
        {
            "state_code": c.state_code,
            "state_name": c.state_name,
            "confidentiality_strength": c.confidentiality_strength.value,
            "confidentiality_statute": c.confidentiality_statute,
            "last_reviewed": c.last_reviewed_at.isoformat() if c.last_reviewed_at else None,
        }
        for c in configs
    ]


@router.get("/states/{state_code}", response_model=StateComplianceSummary)
async def get_state_compliance_summary(
    state_code: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_or_higher),
):
    """
    Get complete compliance summary for a state.

    Returns all compliance requirements including confidentiality,
    retention, law enforcement, reporting, ID verification, and accessibility.
    """
    service = StateComplianceService(db)
    summary = await service.get_full_compliance_summary(state_code.upper())

    if not summary.get("configured"):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No compliance configuration for state {state_code.upper()}"
        )

    return StateComplianceSummary(**summary)


@router.post("/validate-disclosure", response_model=DisclosureValidationResponse)
async def validate_disclosure_request(
    request: DisclosureValidationRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_director_or_higher),
):
    """
    Validate whether a disclosure request meets state requirements.

    This endpoint should be called when processing law enforcement requests
    to verify that the request meets the state's legal requirements.

    Requires DIRECTOR or higher access.
    """
    service = StateComplianceService(db)
    result = await service.validate_disclosure_request(
        state_code=request.state_code.upper(),
        request_type=request.request_type,
        record_type=request.record_type,
        has_court_order=request.has_court_order,
        has_subpoena=request.has_subpoena,
        has_warrant=request.has_warrant,
        is_grand_jury=request.is_grand_jury,
    )

    return DisclosureValidationResponse(**result)


@router.get("/states/{state_code}/retention", response_model=RetentionPeriods)
async def get_retention_periods(
    state_code: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_or_higher),
):
    """
    Get data retention periods for a state.

    Returns state-specific overrides or system defaults.
    """
    service = StateComplianceService(db)
    periods = await service.get_retention_periods(state_code.upper())
    return RetentionPeriods(**periods)


@router.get("/states/{state_code}/law-enforcement", response_model=dict)
async def get_law_enforcement_requirements(
    state_code: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_director_or_higher),
):
    """
    Get law enforcement response requirements for a state.

    Requires DIRECTOR or higher access.
    """
    service = StateComplianceService(db)
    return await service.get_le_response_requirements(state_code.upper())


@router.get("/states/{state_code}/notification", response_model=PatronNotificationRequirements)
async def get_patron_notification_requirements(
    state_code: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_director_or_higher),
):
    """
    Get patron notification requirements for a state.

    Determines whether patrons must or can be notified when their
    records are disclosed to law enforcement.

    Requires DIRECTOR or higher access.
    """
    service = StateComplianceService(db)
    result = await service.get_patron_notification_requirements(state_code.upper())
    return PatronNotificationRequirements(**result)


@router.get("/states/{state_code}/reporting", response_model=ReportingRequirements)
async def get_reporting_requirements(
    state_code: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_or_higher),
):
    """
    Get state library reporting requirements.

    Returns information about required reports, deadlines, and templates.
    """
    service = StateComplianceService(db)
    result = await service.get_reporting_requirements(state_code.upper())
    return ReportingRequirements(**result)


@router.get("/deadlines", response_model=List[UpcomingDeadline])
async def get_upcoming_report_deadlines(
    days_ahead: int = Query(90, ge=1, le=365, description="Number of days to look ahead"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_or_higher),
):
    """
    Get upcoming state library report deadlines.

    Returns a list of upcoming deadlines sorted by due date.
    """
    service = StateComplianceService(db)
    deadlines = await service.get_upcoming_report_deadlines(days_ahead)
    return [UpcomingDeadline(**d) for d in deadlines]


@router.get("/states/{state_code}/id-verification", response_model=dict)
async def get_id_verification_requirements(
    state_code: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_or_higher),
):
    """
    Get ID verification requirements for library card registration.

    Returns requirements for photo ID, residency proof, and accepted document types.
    """
    service = StateComplianceService(db)
    return await service.get_id_verification_requirements(state_code.upper())


@router.post("/validate-registration", response_model=RegistrationValidationResponse)
async def validate_registration_documents(
    request: RegistrationValidationRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_or_higher),
):
    """
    Validate registration documents against state requirements.

    Call this when processing new patron registrations to verify
    that all required documents have been provided.
    """
    service = StateComplianceService(db)
    result = await service.validate_registration_documents(
        state_code=request.state_code.upper(),
        age=request.age,
        has_photo_id=request.has_photo_id,
        photo_id_type=request.photo_id_type,
        has_residency_proof=request.has_residency_proof,
        residency_proof_type=request.residency_proof_type,
    )
    return RegistrationValidationResponse(**result)


@router.get("/states/{state_code}/accessibility", response_model=dict)
async def get_accessibility_requirements(
    state_code: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_or_higher),
):
    """
    Get state-specific accessibility requirements beyond federal ADA.

    Returns any additional state-level accessibility laws and notes.
    """
    service = StateComplianceService(db)
    return await service.get_accessibility_requirements(state_code.upper())


@router.post("/initialize-defaults", status_code=status.HTTP_201_CREATED)
async def initialize_default_configurations(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_director_or_higher),
):
    """
    Initialize default state compliance configurations.

    Creates default configurations for major states (CA, TX, NY, FL, IL).
    Only creates configurations that don't already exist.

    Requires DIRECTOR or higher access.
    """
    service = StateComplianceService(db)
    created = await service.initialize_default_configs()

    return {
        "message": f"Initialized {created} state compliance configurations",
        "created_count": created,
    }
