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

from ....core.database import get_db
from ....models.user import User, UserRole
from ....services.state_compliance_service import StateComplianceService
from ..auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter()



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


