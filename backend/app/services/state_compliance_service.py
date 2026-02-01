"""
State Compliance Service.

Provides business logic for state-specific compliance requirements including:
- Patron confidentiality law enforcement
- Data retention period management
- Law enforcement request validation
- State library reporting
- ID verification requirements

Usage:
    service = StateComplianceService(db)
    config = await service.get_state_config("CA")

    # Check if disclosure is allowed
    can_disclose = await service.validate_disclosure_request(
        state_code="CA",
        request_type="subpoena",
        record_type="circulation"
    )
"""

import logging
from datetime import date, datetime, timedelta, timezone
from typing import Any, Optional

from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.state_compliance import (
    ConfidentialityStrength,
    DEFAULT_STATE_CONFIGS,
    StateComplianceConfig,
    StateConfidentialityException,
    StateReportTemplate,
)

logger = logging.getLogger(__name__)


class StateComplianceService:
    """Service for managing state-specific compliance requirements."""

    def __init__(self, db: AsyncSession):
        self.db = db
        self._config_cache: dict[str, StateComplianceConfig] = {}

    # =========================================================================
    # Configuration Management
    # =========================================================================

    async def get_state_config(self, state_code: str) -> Optional[StateComplianceConfig]:
        """
        Get compliance configuration for a state.

        Args:
            state_code: Two-letter state code (e.g., "CA", "NY")

        Returns:
            StateComplianceConfig or None if not found
        """
        state_code = state_code.upper()

        # Check cache
        if state_code in self._config_cache:
            return self._config_cache[state_code]

        result = await self.db.execute(
            select(StateComplianceConfig).where(
                and_(
                    StateComplianceConfig.state_code == state_code,
                    StateComplianceConfig.is_active == True,
                )
            )
        )
        config = result.scalar_one_or_none()

        if config:
            self._config_cache[state_code] = config

        return config

    async def get_all_state_configs(self) -> list[StateComplianceConfig]:
        """Get all active state compliance configurations."""
        result = await self.db.execute(
            select(StateComplianceConfig)
            .where(StateComplianceConfig.is_active == True)
            .order_by(StateComplianceConfig.state_name)
        )
        return list(result.scalars().all())

    async def initialize_default_configs(self) -> int:
        """
        Initialize default state configurations.

        Call this during database setup to populate base configurations.

        Returns:
            Number of configurations created
        """
        created = 0

        for config_data in DEFAULT_STATE_CONFIGS:
            # Check if already exists
            existing = await self.get_state_config(config_data["state_code"])
            if existing:
                continue

            config = StateComplianceConfig(**config_data)
            self.db.add(config)
            created += 1

        if created > 0:
            await self.db.commit()
            logger.info(f"Initialized {created} default state compliance configurations")

        return created

    # =========================================================================
    # Patron Confidentiality
    # =========================================================================

    async def validate_disclosure_request(
        self,
        state_code: str,
        request_type: str,
        record_type: str = "circulation",
        has_court_order: bool = False,
        has_subpoena: bool = False,
        has_warrant: bool = False,
        is_grand_jury: bool = False,
    ) -> dict[str, Any]:
        """
        Validate whether a disclosure request meets state requirements.

        Args:
            state_code: Two-letter state code
            request_type: Type of request (subpoena, warrant, court_order, informal)
            record_type: Type of record requested (circulation, registration, internet)
            has_court_order: Whether a court order is present
            has_subpoena: Whether a subpoena is present
            has_warrant: Whether a warrant is present
            is_grand_jury: Whether this is a grand jury subpoena

        Returns:
            Dictionary with validation result and requirements
        """
        config = await self.get_state_config(state_code)

        if not config:
            # Default to strictest interpretation if no config
            return {
                "valid": False,
                "reason": f"No compliance configuration for state {state_code}",
                "requires_court_order": True,
                "patron_notification_required": True,
                "patron_notification_allowed": True,
            }

        # Check if record type is protected
        record_protected = True
        if record_type == "circulation" and not config.circulation_records_protected:
            record_protected = False
        elif record_type == "registration" and not config.registration_records_protected:
            record_protected = False
        elif record_type == "internet" and not config.internet_usage_protected:
            record_protected = False
        elif record_type == "programs" and not config.program_attendance_protected:
            record_protected = False

        if not record_protected:
            return {
                "valid": True,
                "reason": f"{record_type} records are not protected under {config.confidentiality_statute}",
                "record_protected": False,
                "patron_notification_required": False,
                "patron_notification_allowed": True,
            }

        # Check legal process requirements
        valid = False
        reason = ""

        if config.requires_court_order:
            if has_court_order or has_warrant:
                valid = True
                reason = "Court order or warrant provided"
            elif config.grand_jury_subpoena_required and is_grand_jury and has_subpoena:
                valid = True
                reason = "Grand jury subpoena provided"
            else:
                reason = f"Court order required under {config.confidentiality_statute}"
        elif config.subpoena_sufficient:
            if has_subpoena or has_court_order or has_warrant:
                valid = True
                reason = "Valid legal process provided"
            else:
                reason = "Valid subpoena, court order, or warrant required"
        else:
            # Most permissive - still need some legal process
            if has_subpoena or has_court_order or has_warrant:
                valid = True
                reason = "Legal process provided"
            else:
                reason = "Some form of legal process required"

        # Check for exceptions
        exceptions = await self._get_applicable_exceptions(state_code, record_type)

        return {
            "valid": valid,
            "reason": reason,
            "state_code": state_code,
            "confidentiality_statute": config.confidentiality_statute,
            "confidentiality_strength": config.confidentiality_strength.value,
            "record_protected": True,
            "requires_court_order": config.requires_court_order,
            "subpoena_sufficient": config.subpoena_sufficient,
            "grand_jury_subpoena_required": config.grand_jury_subpoena_required,
            "patron_notification_required": config.patron_notification_required,
            "patron_notification_allowed": config.patron_notification_allowed,
            "notification_delay_days": config.notification_delay_days,
            "applicable_exceptions": exceptions,
        }

    async def _get_applicable_exceptions(
        self, state_code: str, record_type: str
    ) -> list[dict]:
        """Get confidentiality exceptions applicable to a record type."""
        result = await self.db.execute(
            select(StateConfidentialityException).where(
                and_(
                    StateConfidentialityException.state_code == state_code,
                    StateConfidentialityException.is_active == True,
                    (
                        StateConfidentialityException.applies_to_record_type.is_(None)
                        | (StateConfidentialityException.applies_to_record_type == record_type)
                    ),
                )
            )
        )
        exceptions = result.scalars().all()

        return [
            {
                "name": e.exception_name,
                "description": e.exception_description,
                "agency_type": e.applies_to_agency_type,
                "requires_emergency": e.requires_emergency,
                "requires_minor_involved": e.requires_minor_involved,
                "statute_reference": e.statute_reference,
            }
            for e in exceptions
        ]

    async def get_patron_notification_requirements(
        self, state_code: str
    ) -> dict[str, Any]:
        """
        Get patron notification requirements for a state.

        Returns:
            Dictionary with notification requirements
        """
        config = await self.get_state_config(state_code)

        if not config:
            return {
                "notification_required": True,
                "notification_allowed": True,
                "delay_days": 0,
            }

        return {
            "notification_required": config.patron_notification_required,
            "notification_allowed": config.patron_notification_allowed,
            "delay_days": config.notification_delay_days,
            "state_code": state_code,
            "confidentiality_strength": config.confidentiality_strength.value,
        }

    # =========================================================================
    # Data Retention
    # =========================================================================

    async def get_retention_periods(self, state_code: str) -> dict[str, int]:
        """
        Get data retention periods for a state.

        Returns state-specific overrides or system defaults.

        Args:
            state_code: Two-letter state code

        Returns:
            Dictionary of retention periods in days/years
        """
        # System defaults
        defaults = {
            "checkout_record_retention_years": 7,
            "financial_record_retention_years": 7,
            "patron_data_retention_after_closure_days": 30,
            "system_log_retention_days": 365,
        }

        config = await self.get_state_config(state_code)

        if config:
            if config.checkout_record_retention_years is not None:
                defaults["checkout_record_retention_years"] = config.checkout_record_retention_years
            if config.financial_record_retention_years is not None:
                defaults["financial_record_retention_years"] = config.financial_record_retention_years
            if config.patron_data_retention_after_closure_days is not None:
                defaults["patron_data_retention_after_closure_days"] = config.patron_data_retention_after_closure_days
            if config.system_log_retention_days is not None:
                defaults["system_log_retention_days"] = config.system_log_retention_days

            # Ensure minimum financial retention
            defaults["financial_record_retention_years"] = max(
                defaults["financial_record_retention_years"],
                config.minimum_financial_retention_years
            )

        return defaults

    async def get_record_deletion_date(
        self,
        state_code: str,
        record_type: str,
        record_created_at: datetime,
    ) -> datetime:
        """
        Calculate when a record should be deleted based on state requirements.

        Args:
            state_code: Two-letter state code
            record_type: Type of record (checkout, financial, patron)
            record_created_at: When the record was created

        Returns:
            Datetime when the record should be deleted/anonymized
        """
        periods = await self.get_retention_periods(state_code)

        if record_type == "checkout":
            years = periods["checkout_record_retention_years"]
        elif record_type == "financial":
            years = periods["financial_record_retention_years"]
        elif record_type == "patron":
            days = periods["patron_data_retention_after_closure_days"]
            return record_created_at + timedelta(days=days)
        elif record_type == "log":
            days = periods["system_log_retention_days"]
            return record_created_at + timedelta(days=days)
        else:
            years = 7  # Default fallback

        return record_created_at.replace(year=record_created_at.year + years)

    # =========================================================================
    # Law Enforcement Response
    # =========================================================================

    async def get_le_response_requirements(self, state_code: str) -> dict[str, Any]:
        """
        Get law enforcement response requirements for a state.

        Returns:
            Dictionary with response requirements
        """
        config = await self.get_state_config(state_code)

        if not config:
            return {
                "response_deadline_days": 30,
                "extension_allowed": True,
                "extension_max_days": 30,
                "legal_review_required": True,
                "director_approval_required": True,
                "scope_narrowing_required": True,
                "response_template": None,
            }

        return {
            "response_deadline_days": config.le_response_deadline_days,
            "extension_allowed": config.le_extension_allowed,
            "extension_max_days": config.le_extension_max_days,
            "legal_review_required": config.le_legal_review_required,
            "director_approval_required": config.le_director_approval_required,
            "scope_narrowing_required": config.le_scope_narrowing_required,
            "response_template": config.le_response_template_name,
            "state_code": state_code,
            "confidentiality_statute": config.confidentiality_statute,
        }

    async def calculate_le_response_deadline(
        self,
        state_code: str,
        received_date: datetime,
        extension_requested: bool = False,
    ) -> datetime:
        """
        Calculate the deadline for responding to a law enforcement request.

        Args:
            state_code: Two-letter state code
            received_date: When the request was received
            extension_requested: Whether an extension has been requested

        Returns:
            Deadline datetime
        """
        config = await self.get_state_config(state_code)

        base_days = config.le_response_deadline_days if config else 30
        extension_days = 0

        if extension_requested and config and config.le_extension_allowed:
            extension_days = config.le_extension_max_days or 30

        return received_date + timedelta(days=base_days + extension_days)

    # =========================================================================
    # State Library Reporting
    # =========================================================================

    async def get_reporting_requirements(self, state_code: str) -> dict[str, Any]:
        """
        Get state library reporting requirements.

        Returns:
            Dictionary with reporting requirements and deadlines
        """
        config = await self.get_state_config(state_code)

        if not config:
            return {
                "state_library_name": None,
                "state_library_id": None,
                "annual_report_due": None,
                "required_statistics": [],
                "report_template": None,
            }

        # Calculate next due date
        due_date = None
        if config.annual_report_due_month and config.annual_report_due_day:
            today = date.today()
            due_date = date(today.year, config.annual_report_due_month, config.annual_report_due_day)
            if due_date < today:
                due_date = due_date.replace(year=today.year + 1)

        return {
            "state_library_name": config.state_library_name,
            "state_library_id": config.state_library_id,
            "annual_report_due": due_date.isoformat() if due_date else None,
            "required_statistics": config.required_statistics or [],
            "report_template": config.state_report_template,
            "state_code": state_code,
        }

    async def get_report_template(self, template_name: str) -> Optional[StateReportTemplate]:
        """Get a state report template by name."""
        result = await self.db.execute(
            select(StateReportTemplate).where(
                and_(
                    StateReportTemplate.template_name == template_name,
                    StateReportTemplate.is_active == True,
                )
            )
        )
        return result.scalar_one_or_none()

    async def get_upcoming_report_deadlines(self, days_ahead: int = 90) -> list[dict]:
        """
        Get upcoming state report deadlines.

        Args:
            days_ahead: Number of days to look ahead

        Returns:
            List of upcoming deadlines
        """
        today = date.today()
        cutoff = today + timedelta(days=days_ahead)

        configs = await self.get_all_state_configs()
        deadlines = []

        for config in configs:
            if config.annual_report_due_month and config.annual_report_due_day:
                due_date = date(today.year, config.annual_report_due_month, config.annual_report_due_day)
                if due_date < today:
                    due_date = due_date.replace(year=today.year + 1)

                if due_date <= cutoff:
                    deadlines.append({
                        "state_code": config.state_code,
                        "state_name": config.state_name,
                        "state_library_name": config.state_library_name,
                        "due_date": due_date.isoformat(),
                        "days_until_due": (due_date - today).days,
                        "report_template": config.state_report_template,
                    })

        # Sort by due date
        deadlines.sort(key=lambda x: x["due_date"])
        return deadlines

    # =========================================================================
    # ID Verification
    # =========================================================================

    async def get_id_verification_requirements(self, state_code: str) -> dict[str, Any]:
        """
        Get ID verification requirements for library card registration.

        Returns:
            Dictionary with ID verification requirements
        """
        config = await self.get_state_config(state_code)

        if not config:
            return {
                "require_photo_id_adult": False,
                "require_photo_id_minor": False,
                "require_residency_proof": True,
                "accepted_id_types": ["drivers_license", "state_id", "passport"],
                "residency_proof_types": ["utility_bill", "lease", "bank_statement"],
                "adult_age_threshold": 18,
                "teen_age_threshold": 13,
                "default_card_validity_years": 3,
            }

        return {
            "require_photo_id_adult": config.require_photo_id_for_adult_registration,
            "require_photo_id_minor": config.require_photo_id_for_minor_registration,
            "require_residency_proof": config.require_residency_proof,
            "accepted_id_types": config.accepted_id_types or ["drivers_license", "state_id", "passport"],
            "residency_proof_types": config.residency_proof_types or ["utility_bill", "lease", "bank_statement"],
            "adult_age_threshold": config.adult_age_threshold,
            "teen_age_threshold": config.teen_age_threshold,
            "default_card_validity_years": config.default_card_validity_years,
            "state_code": state_code,
        }

    async def validate_registration_documents(
        self,
        state_code: str,
        age: int,
        has_photo_id: bool = False,
        photo_id_type: Optional[str] = None,
        has_residency_proof: bool = False,
        residency_proof_type: Optional[str] = None,
    ) -> dict[str, Any]:
        """
        Validate registration documents against state requirements.

        Returns:
            Dictionary with validation result and any missing requirements
        """
        requirements = await self.get_id_verification_requirements(state_code)
        missing = []
        valid = True

        # Determine if adult or minor
        is_adult = age >= requirements["adult_age_threshold"]

        # Check photo ID requirement
        if is_adult and requirements["require_photo_id_adult"]:
            if not has_photo_id:
                missing.append("Photo ID required for adult registration")
                valid = False
            elif photo_id_type and photo_id_type not in requirements["accepted_id_types"]:
                missing.append(f"Photo ID type '{photo_id_type}' not accepted. Accepted types: {requirements['accepted_id_types']}")
                valid = False

        if not is_adult and requirements["require_photo_id_minor"]:
            if not has_photo_id:
                missing.append("Photo ID required for minor registration")
                valid = False

        # Check residency proof
        if requirements["require_residency_proof"]:
            if not has_residency_proof:
                missing.append("Proof of residency required")
                valid = False
            elif residency_proof_type and residency_proof_type not in requirements["residency_proof_types"]:
                missing.append(f"Residency proof type '{residency_proof_type}' not accepted. Accepted types: {requirements['residency_proof_types']}")
                valid = False

        return {
            "valid": valid,
            "missing_requirements": missing,
            "is_adult": is_adult,
            "state_code": state_code,
            "card_validity_years": requirements["default_card_validity_years"],
        }

    # =========================================================================
    # Accessibility
    # =========================================================================

    async def get_accessibility_requirements(self, state_code: str) -> dict[str, Any]:
        """
        Get state-specific accessibility requirements beyond federal ADA.

        Returns:
            Dictionary with accessibility requirements
        """
        config = await self.get_state_config(state_code)

        result = {
            "federal_requirements": "ADA, Section 508, WCAG 2.1 AA",
            "state_statute": None,
            "notes": None,
            "state_code": state_code,
        }

        if config:
            result["state_statute"] = config.additional_accessibility_statute
            result["notes"] = config.accessibility_notes

        return result

    # =========================================================================
    # Compliance Summary
    # =========================================================================

    async def get_full_compliance_summary(self, state_code: str) -> dict[str, Any]:
        """
        Get a complete compliance summary for a state.

        Returns all compliance requirements in one call.
        """
        config = await self.get_state_config(state_code)

        if not config:
            return {
                "state_code": state_code,
                "configured": False,
                "message": f"No compliance configuration found for state {state_code}. Using system defaults.",
            }

        return {
            "state_code": state_code,
            "state_name": config.state_name,
            "configured": True,
            "last_reviewed": config.last_reviewed_at.isoformat() if config.last_reviewed_at else None,
            "confidentiality": {
                "statute": config.confidentiality_statute,
                "strength": config.confidentiality_strength.value,
                "requires_court_order": config.requires_court_order,
                "patron_notification_required": config.patron_notification_required,
            },
            "retention": await self.get_retention_periods(state_code),
            "law_enforcement": await self.get_le_response_requirements(state_code),
            "reporting": await self.get_reporting_requirements(state_code),
            "id_verification": await self.get_id_verification_requirements(state_code),
            "accessibility": await self.get_accessibility_requirements(state_code),
        }
