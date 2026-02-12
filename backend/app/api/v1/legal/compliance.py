"""
API endpoints for legal compliance tracking and calculations.

This module handles court locations, deadline calculations,
fee waiver eligibility, and expungement eligibility checks.
"""

from datetime import date, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.exceptions import ResourceNotFoundError
from ....core.error_codes import ErrorCode
from ....models.user import User
from ....schemas.legal import (
    CourtLocationCreate, CourtLocationUpdate, CourtLocationResponse,
    CourtLocationSummaryResponse, CourtLocationListResponse,
    DeadlineRuleResponse, DeadlineCalculationRequest, DeadlineCalculationResponse,
    FeeWaiverEligibilityCheckRequest, FeeWaiverEligibilityResponse,
    ExpungementEligibilityCheckRequest, ExpungementEligibilityResponse,
)
from ....services import legal_service
from .dependencies import get_current_user, get_current_user_optional

router = APIRouter()


# ============================================================================
# Court Locations
# ============================================================================

@router.get("/courts", response_model=CourtLocationListResponse)
async def list_courts(
    court_type: Optional[str] = Query(None),
    jurisdiction: Optional[str] = Query(None),
    city: Optional[str] = Query(None),
    state: Optional[str] = Query(None),
    has_self_help: Optional[bool] = Query(None),
    e_filing: Optional[bool] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db)
):
    """
    List court locations.

    Includes hours, self-help center information, and e-filing availability.
    """
    courts, total = await legal_service.list_courts(
        db, court_type=court_type, jurisdiction=jurisdiction,
        city=city, state=state, has_self_help=has_self_help,
        e_filing=e_filing, skip=offset, limit=limit
    )
    return {
        "courts": [_court_to_summary(c) for c in courts],
        "total": total,
        "limit": limit,
        "offset": offset
    }


@router.get("/courts/{court_id}", response_model=CourtLocationResponse)
async def get_court(
    court_id: int,
    db: AsyncSession = Depends(get_db)
):
    """
    Get detailed court location information.

    Includes filing hours, what to bring, dress code, parking,
    and remote hearing information.
    """
    court = await legal_service.get_court_by_id(db, court_id)
    if not court:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Court location not found"
        )
    return _court_to_response(court)


@router.post("/courts", response_model=CourtLocationResponse, status_code=status.HTTP_201_CREATED)
async def create_court(
    court_data: CourtLocationCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Create a new court location. Requires staff access."""
    court = await legal_service.create_court(
        db, court_data.model_dump(), created_by_id=current_user.id
    )
    return _court_to_response(court)


# ============================================================================
# Deadline Calculator
# ============================================================================

@router.get("/deadlines/rules", response_model=list[DeadlineRuleResponse])
async def list_deadline_rules(
    deadline_type: Optional[str] = Query(None),
    jurisdiction: Optional[str] = Query(None),
    topic_id: Optional[int] = Query(None),
    db: AsyncSession = Depends(get_db)
):
    """List available deadline calculation rules."""
    rules = await legal_service.list_deadline_rules(
        db, deadline_type=deadline_type, jurisdiction=jurisdiction, topic_id=topic_id
    )
    return [_deadline_rule_to_response(r) for r in rules]


@router.post("/deadlines/calculate", response_model=DeadlineCalculationResponse)
async def calculate_deadline(
    calculation_request: DeadlineCalculationRequest,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    """
    Calculate a legal deadline.

    Accounts for business days, court holidays, and provides reminder options.
    """
    patron_id = current_user.id if current_user else None
    calculation = await legal_service.calculate_deadline(
        db,
        rule_id=calculation_request.rule_id,
        rule_slug=calculation_request.rule_slug,
        start_date=calculation_request.start_date,
        patron_id=patron_id,
        reminder_email=calculation_request.reminder_email,
        reminder_phone=calculation_request.reminder_phone,
        enable_reminders=calculation_request.enable_reminders,
        user_notes=calculation_request.user_notes
    )

    rule = await legal_service.get_deadline_rule(db, rule_id=calculation.rule_id)

    # Calculate warning dates
    warning_dates = []
    for days_before in (rule.warning_days or [7, 3, 1]):
        warning_date = calculation.deadline_date - timedelta(days=days_before)
        if warning_date > calculation.start_date:
            warning_dates.append(warning_date)

    days_until = (calculation.deadline_date - date.today()).days

    return {
        "id": calculation.id,
        "rule_name": rule.name if rule else "Unknown",
        "start_date": calculation.start_date,
        "deadline_date": calculation.deadline_date,
        "days_until_deadline": days_until,
        "warning_dates": warning_dates,
        "reminders_enabled": calculation.reminders_enabled,
        "user_notes": calculation.user_notes
    }


# ============================================================================
# Fee Waiver Calculator
# ============================================================================

@router.post("/fee-waiver/check", response_model=FeeWaiverEligibilityResponse)
async def check_fee_waiver_eligibility(
    check_request: FeeWaiverEligibilityCheckRequest,
    db: AsyncSession = Depends(get_db)
):
    """
    Check if you may qualify for a fee waiver.

    Based on income, household size, and public benefits.
    This is an estimate - the court makes the final determination.
    """
    result = await legal_service.check_fee_waiver_eligibility(
        db,
        jurisdiction=check_request.jurisdiction,
        household_size=check_request.household_size,
        annual_income=check_request.annual_income,
        receives_public_benefits=check_request.receives_public_benefits
    )
    return result


# ============================================================================
# Expungement Eligibility
# ============================================================================

@router.post("/expungement/check", response_model=ExpungementEligibilityResponse)
async def check_expungement_eligibility(
    check_request: ExpungementEligibilityCheckRequest,
    db: AsyncSession = Depends(get_db)
):
    """
    Check basic expungement eligibility.

    This is a preliminary check only. Eligibility depends on many factors.
    Consult with an attorney for complex cases.
    """
    result = await legal_service.check_expungement_eligibility(
        db,
        jurisdiction=check_request.jurisdiction,
        offense_category=check_request.offense_category,
        offense_type=check_request.offense_type,
        conviction_date=check_request.conviction_date,
        sentence_completed_date=check_request.sentence_completed_date
    )
    return result


# ============================================================================
# Helper Functions
# ============================================================================

def _court_to_summary(court) -> dict:
    """Convert court model to summary response dict."""
    return {
        "id": court.id,
        "name": court.name,
        "court_type": court.court_type,
        "city": court.city,
        "state": court.state,
        "phone": court.phone,
        "has_self_help_center": court.has_self_help_center,
        "e_filing_available": court.e_filing_available,
        "is_active": court.is_active
    }


def _court_to_response(court) -> dict:
    """Convert court model to full response dict."""
    return {
        "id": court.id,
        "name": court.name,
        "code": court.code,
        "court_type": court.court_type,
        "jurisdiction": court.jurisdiction,
        "jurisdiction_code": court.jurisdiction_code,
        "address_line1": court.address_line1,
        "address_line2": court.address_line2,
        "city": court.city,
        "state": court.state,
        "zip_code": court.zip_code,
        "phone": court.phone,
        "phone_clerk": court.phone_clerk,
        "phone_self_help": court.phone_self_help,
        "fax": court.fax,
        "email": court.email,
        "website": court.website,
        "general_hours": court.general_hours or {},
        "filing_hours": court.filing_hours or {},
        "self_help_hours": court.self_help_hours or {},
        "holiday_closures": court.holiday_closures or [],
        "has_self_help_center": court.has_self_help_center,
        "self_help_services": court.self_help_services or [],
        "self_help_appointment_required": court.self_help_appointment_required,
        "self_help_appointment_url": court.self_help_appointment_url,
        "e_filing_available": court.e_filing_available,
        "e_filing_url": court.e_filing_url,
        "e_filing_instructions": court.e_filing_instructions,
        "what_to_bring": court.what_to_bring or [],
        "dress_code": court.dress_code,
        "prohibited_items": court.prohibited_items or [],
        "parking_info": court.parking_info,
        "parking_cost": court.parking_cost,
        "wheelchair_accessible": court.wheelchair_accessible,
        "accessibility_notes": court.accessibility_notes,
        "remote_hearings_available": court.remote_hearings_available,
        "remote_hearing_platform": court.remote_hearing_platform,
        "remote_hearing_instructions": court.remote_hearing_instructions,
        "latitude": court.latitude,
        "longitude": court.longitude,
        "directions_notes": court.directions_notes,
        "is_active": court.is_active,
        "created_at": court.created_at,
        "updated_at": court.updated_at,
        "created_by_id": court.created_by_id
    }


def _deadline_rule_to_response(rule) -> dict:
    """Convert deadline rule to response dict."""
    return {
        "id": rule.id,
        "name": rule.name,
        "slug": rule.slug,
        "description": rule.description,
        "deadline_type": rule.deadline_type,
        "days": rule.days,
        "use_business_days": rule.use_business_days,
        "exclude_holidays": rule.exclude_holidays,
        "start_event": rule.start_event,
        "legal_citation": rule.legal_citation,
        "jurisdiction": rule.jurisdiction,
        "court_type": rule.court_type
    }
