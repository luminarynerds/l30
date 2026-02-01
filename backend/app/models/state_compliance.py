"""
State-Specific Compliance Configuration Models.

Supports:
- Patron confidentiality laws (varies by state)
- Data retention periods (state-specific overrides)
- Law enforcement response requirements
- State library reporting requirements
- ID verification requirements

Each state has unique library regulations. This model allows
per-state configuration of compliance requirements.
"""

from enum import Enum
from typing import Optional

from sqlalchemy import Boolean, Column, Date, DateTime, Integer, String, Text
from sqlalchemy import Enum as SQLEnum
from sqlalchemy import JSON
from sqlalchemy.sql import func

from ..core.database import Base


class ConfidentialityStrength(str, Enum):
    """
    Classification of state confidentiality law strength.

    STRICT: Court order required for any disclosure, patron must be notified
    STANDARD: Court order required, notification at library discretion
    LIMITED: Subpoena sufficient, limited notification requirements
    """
    STRICT = "strict"
    STANDARD = "standard"
    LIMITED = "limited"


class StateComplianceConfig(Base):
    """
    State-specific compliance configuration.

    Each state (and DC) can have unique requirements for:
    - Patron confidentiality
    - Data retention periods
    - Law enforcement response procedures
    - Library card issuance
    - Statistical reporting
    """
    __tablename__ = "state_compliance_configs"

    id = Column(Integer, primary_key=True, index=True)

    # State identification
    state_code = Column(String(2), unique=True, nullable=False, index=True)  # e.g., "CA", "NY"
    state_name = Column(String(100), nullable=False)  # e.g., "California"

    # =========================================================================
    # Patron Confidentiality Laws
    # =========================================================================

    # Reference to state law
    confidentiality_statute = Column(String(255), nullable=True)  # e.g., "Cal. Gov. Code § 6267"
    confidentiality_strength = Column(
        SQLEnum(ConfidentialityStrength, name="confidentialitystrength", create_type=False),
        default=ConfidentialityStrength.STANDARD,
        nullable=False
    )

    # What constitutes valid legal process for disclosure
    requires_court_order = Column(Boolean, default=True, nullable=False)
    subpoena_sufficient = Column(Boolean, default=False, nullable=False)
    grand_jury_subpoena_required = Column(Boolean, default=False, nullable=False)

    # Patron notification requirements
    patron_notification_required = Column(Boolean, default=True, nullable=False)
    patron_notification_allowed = Column(Boolean, default=True, nullable=False)  # Some gag orders override
    notification_delay_days = Column(Integer, default=0, nullable=False)  # Days to wait before notifying

    # What records are protected
    circulation_records_protected = Column(Boolean, default=True, nullable=False)
    registration_records_protected = Column(Boolean, default=True, nullable=False)
    internet_usage_protected = Column(Boolean, default=True, nullable=False)
    program_attendance_protected = Column(Boolean, default=False, nullable=False)

    # =========================================================================
    # Data Retention Periods
    # =========================================================================

    # Override default retention periods (in years, null = use system default)
    checkout_record_retention_years = Column(Integer, nullable=True)
    financial_record_retention_years = Column(Integer, nullable=True)
    patron_data_retention_after_closure_days = Column(Integer, nullable=True)
    system_log_retention_days = Column(Integer, nullable=True)

    # Minimum retention required by state law
    minimum_financial_retention_years = Column(Integer, default=7, nullable=False)

    # =========================================================================
    # Law Enforcement Response Requirements
    # =========================================================================

    # Response timeline
    le_response_deadline_days = Column(Integer, default=30, nullable=False)
    le_extension_allowed = Column(Boolean, default=True, nullable=False)
    le_extension_max_days = Column(Integer, default=30, nullable=True)

    # Required steps
    le_legal_review_required = Column(Boolean, default=True, nullable=False)
    le_director_approval_required = Column(Boolean, default=True, nullable=False)
    le_scope_narrowing_required = Column(Boolean, default=True, nullable=False)

    # State-specific response template
    le_response_template_name = Column(String(100), nullable=True)

    # =========================================================================
    # State Library Reporting
    # =========================================================================

    # State library commission info
    state_library_name = Column(String(255), nullable=True)  # e.g., "California State Library"
    state_library_id = Column(String(50), nullable=True)  # Library's ID with state commission

    # Annual report requirements
    annual_report_due_month = Column(Integer, nullable=True)  # 1-12
    annual_report_due_day = Column(Integer, nullable=True)  # 1-31

    # Required statistics (JSON array of required stat types)
    required_statistics = Column(JSON, nullable=True)
    # e.g., ["circulation", "visits", "programs", "internet_sessions", "reference"]

    # State report template
    state_report_template = Column(String(100), nullable=True)

    # =========================================================================
    # ID Verification Requirements
    # =========================================================================

    # Registration requirements
    require_photo_id_for_adult_registration = Column(Boolean, default=False, nullable=False)
    require_photo_id_for_minor_registration = Column(Boolean, default=False, nullable=False)
    require_residency_proof = Column(Boolean, default=True, nullable=False)

    # Accepted ID types (JSON array)
    accepted_id_types = Column(JSON, nullable=True)
    # e.g., ["drivers_license", "state_id", "passport", "military_id", "student_id"]

    # Residency proof types (JSON array)
    residency_proof_types = Column(JSON, nullable=True)
    # e.g., ["utility_bill", "lease", "bank_statement", "government_mail"]

    # Age thresholds
    adult_age_threshold = Column(Integer, default=18, nullable=False)
    teen_age_threshold = Column(Integer, default=13, nullable=False)  # For separate teen policies

    # Card expiration
    default_card_validity_years = Column(Integer, default=3, nullable=False)

    # =========================================================================
    # Accessibility Requirements
    # =========================================================================

    # State-specific accessibility laws beyond federal ADA
    additional_accessibility_statute = Column(String(255), nullable=True)
    accessibility_notes = Column(Text, nullable=True)

    # =========================================================================
    # Metadata
    # =========================================================================

    is_active = Column(Boolean, default=True, nullable=False)
    notes = Column(Text, nullable=True)

    # When the configuration was last reviewed
    last_reviewed_at = Column(DateTime(timezone=True), nullable=True)
    last_reviewed_by_id = Column(Integer, nullable=True)

    # Audit fields
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


class StateConfidentialityException(Base):
    """
    Exceptions to state confidentiality laws.

    Some states have specific exceptions (e.g., certain types of records,
    specific agencies, emergency situations). Track these separately.
    """
    __tablename__ = "state_confidentiality_exceptions"

    id = Column(Integer, primary_key=True, index=True)

    state_code = Column(String(2), nullable=False, index=True)

    # Exception details
    exception_name = Column(String(200), nullable=False)
    exception_description = Column(Text, nullable=True)

    # When this exception applies
    applies_to_agency_type = Column(String(100), nullable=True)  # e.g., "law_enforcement", "child_services"
    applies_to_record_type = Column(String(100), nullable=True)  # e.g., "internet_usage", "circulation"
    requires_emergency = Column(Boolean, default=False, nullable=False)
    requires_minor_involved = Column(Boolean, default=False, nullable=False)

    # Legal reference
    statute_reference = Column(String(255), nullable=True)

    is_active = Column(Boolean, default=True, nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())


class StateReportTemplate(Base):
    """
    State library reporting templates.

    Stores the field mappings and requirements for state library
    commission annual reports.
    """
    __tablename__ = "state_report_templates"

    id = Column(Integer, primary_key=True, index=True)

    state_code = Column(String(2), nullable=False, index=True)
    template_name = Column(String(100), nullable=False, unique=True)
    template_description = Column(Text, nullable=True)

    # Report structure (JSON)
    # Maps our internal fields to state report fields
    field_mappings = Column(JSON, nullable=False)
    # e.g., {"total_circulation": "Q1_Circulation", "visits": "Q2_DoorCount"}

    # Required fields (JSON array)
    required_fields = Column(JSON, nullable=True)

    # Optional calculated fields (JSON array of formulas)
    calculated_fields = Column(JSON, nullable=True)
    # e.g., [{"name": "per_capita_circulation", "formula": "total_circulation / population"}]

    # Output format
    output_format = Column(String(20), default="xlsx", nullable=False)  # xlsx, csv, xml

    # Submission info
    submission_portal_url = Column(String(500), nullable=True)
    submission_instructions = Column(Text, nullable=True)

    is_active = Column(Boolean, default=True, nullable=False)

    # Version tracking
    version = Column(String(20), nullable=True)  # e.g., "2025-2026"
    valid_from = Column(Date, nullable=True)
    valid_until = Column(Date, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


# Default configurations for common states
DEFAULT_STATE_CONFIGS = [
    {
        "state_code": "CA",
        "state_name": "California",
        "confidentiality_statute": "Cal. Gov. Code § 6267",
        "confidentiality_strength": ConfidentialityStrength.STRICT,
        "requires_court_order": True,
        "subpoena_sufficient": False,
        "patron_notification_required": True,
        "checkout_record_retention_years": 5,
        "require_photo_id_for_adult_registration": True,
        "state_library_name": "California State Library",
        "annual_report_due_month": 10,
        "annual_report_due_day": 15,
        "additional_accessibility_statute": "Unruh Civil Rights Act",
    },
    {
        "state_code": "TX",
        "state_name": "Texas",
        "confidentiality_statute": "Tex. Gov. Code § 552.124",
        "confidentiality_strength": ConfidentialityStrength.STANDARD,
        "requires_court_order": True,
        "grand_jury_subpoena_required": True,
        "patron_notification_required": True,
        "state_library_name": "Texas State Library and Archives Commission",
        "annual_report_due_month": 9,
        "annual_report_due_day": 30,
    },
    {
        "state_code": "NY",
        "state_name": "New York",
        "confidentiality_statute": "CPLR § 4509",
        "confidentiality_strength": ConfidentialityStrength.STRICT,
        "requires_court_order": True,
        "patron_notification_required": True,
        "state_library_name": "New York State Library",
        "annual_report_due_month": 12,
        "annual_report_due_day": 31,
    },
    {
        "state_code": "FL",
        "state_name": "Florida",
        "confidentiality_statute": "Fla. Stat. § 257.261",
        "confidentiality_strength": ConfidentialityStrength.STANDARD,
        "requires_court_order": True,
        "patron_notification_required": True,
        "state_library_name": "Florida Department of State, Division of Library and Information Services",
        "annual_report_due_month": 11,
        "annual_report_due_day": 1,
    },
    {
        "state_code": "IL",
        "state_name": "Illinois",
        "confidentiality_statute": "75 ILCS 70/1",
        "confidentiality_strength": ConfidentialityStrength.STRICT,
        "requires_court_order": True,
        "patron_notification_required": True,
        "patron_notification_allowed": True,
        "state_library_name": "Illinois State Library",
        "annual_report_due_month": 3,
        "annual_report_due_day": 1,
        "additional_accessibility_statute": "Illinois Human Rights Act",
    },
]
