"""
Unified Compliance Audit Service

Consolidates all compliance operations into a single service layer:
- Automated compliance scanning and violation detection
- Tamper-evident audit trail management
- Retention policy enforcement
- Staff access tracking and anomaly detection
- Report generation (CIPA, COPPA, FERPA, board executive, etc.)
- Incident workflow management
- Compliance requirement verification
"""

import logging
import uuid
from datetime import date, datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

from sqlalchemy import and_, case, delete, desc, func, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.audit_log import AuditAction, AuditLog
from ..models.cipa_compliance import (
    CIPAComplianceReport, ComputerSession, FilterBypassRequest,
    InternetPolicyAcceptance,
)
from ..models.compliance_tracking import (
    ADACompliance, AuditReadinessChecklist, CIPACompliance, COPPACompliance,
    ComplianceDeadlineAlert, InsurancePolicy, PCICompliance, PolicyReview,
    SafetyInspection, StaffCertification, StateLibraryRequirement,
)
from ..models.law_enforcement_request import LawEnforcementRequest
from ..models.unified_compliance_audit import (
    AccessType, ComplianceIncident, ComplianceReport, UnifiedComplianceRequirement,
    ComplianceViolation, DataCategory, ImmutableAuditEntry, IncidentCategory,
    IncidentSeverity, IncidentStatus, RegulationType, ReportStatus, ReportType,
    RequirementStatus, RetentionAction, RetentionPolicyRule, StaffAccessLog,
    VerificationMethod, ViolationSeverity, ViolationStatus,
)
from ..models.user import User, UserRole

logger = logging.getLogger(__name__)


GENESIS_HASH = "0" * 64



# ============================================================================
# Private Report Builders
# ============================================================================

async def _build_board_executive_report(
    db: AsyncSession, org_id: int, start: datetime, end: datetime
) -> Dict[str, Any]:
    """Build board executive compliance summary."""
    # Requirement status snapshot
    req_result = await db.execute(
        select(
            UnifiedComplianceRequirement.regulation_type,
            UnifiedComplianceRequirement.status,
            func.count(UnifiedComplianceRequirement.id),
        )
        .where(
            and_(
                UnifiedComplianceRequirement.organization_id == org_id,
                UnifiedComplianceRequirement.is_active == True,
            )
        )
        .group_by(UnifiedComplianceRequirement.regulation_type, UnifiedComplianceRequirement.status)
    )
    regulation_status = {}
    for row in req_result.all():
        reg = row[0].value
        status = row[1].value
        if reg not in regulation_status:
            regulation_status[reg] = {}
        regulation_status[reg][status] = row[2]

    # Violation trend
    violation_result = await db.execute(
        select(
            ComplianceViolation.severity,
            func.count(ComplianceViolation.id),
        )
        .where(
            and_(
                ComplianceViolation.organization_id == org_id,
                ComplianceViolation.detected_at >= start,
                ComplianceViolation.detected_at <= end,
            )
        )
        .group_by(ComplianceViolation.severity)
    )
    violations_by_severity = {
        row[0].value: row[1] for row in violation_result.all()
    }

    # Incident summary
    incident_result = await db.execute(
        select(
            ComplianceIncident.category,
            func.count(ComplianceIncident.id),
        )
        .where(
            and_(
                ComplianceIncident.organization_id == org_id,
                ComplianceIncident.reported_at >= start,
                ComplianceIncident.reported_at <= end,
            )
        )
        .group_by(ComplianceIncident.category)
    )
    incidents_by_category = {
        row[0].value: row[1] for row in incident_result.all()
    }

    return {
        "regulation_status": regulation_status,
        "violations_by_severity": violations_by_severity,
        "incidents_by_category": incidents_by_category,
    }


async def _build_cipa_report(
    db: AsyncSession, org_id: int, start: datetime, end: datetime
) -> Dict[str, Any]:
    """Build CIPA E-Rate compliance report data."""
    # Session statistics
    session_result = await db.execute(
        select(
            func.count(ComputerSession.id).label("total"),
            func.count(
                case((ComputerSession.is_minor == True, ComputerSession.id))
            ).label("minor"),
            func.count(
                case((ComputerSession.is_minor == False, ComputerSession.id))
            ).label("adult"),
            func.count(
                case((ComputerSession.patron_id.is_(None), ComputerSession.id))
            ).label("guest"),
        ).where(
            and_(
                ComputerSession.started_at >= start,
                ComputerSession.started_at <= end,
            )
        )
    )
    sessions = session_result.first()

    # Policy acceptances
    acceptance_result = await db.execute(
        select(
            func.count(InternetPolicyAcceptance.id).label("total"),
            func.count(
                case(
                    (InternetPolicyAcceptance.is_minor == True,
                     InternetPolicyAcceptance.id)
                )
            ).label("minor"),
        ).where(
            and_(
                InternetPolicyAcceptance.accepted_at >= start,
                InternetPolicyAcceptance.accepted_at <= end,
            )
        )
    )
    acceptances = acceptance_result.first()

    # Filter bypasses
    bypass_result = await db.execute(
        select(
            func.count(FilterBypassRequest.id).label("total"),
            FilterBypassRequest.reason,
        )
        .where(
            and_(
                FilterBypassRequest.created_at >= start,
                FilterBypassRequest.created_at <= end,
            )
        )
        .group_by(FilterBypassRequest.reason)
    )
    bypasses = {
        row[1].value if row[1] else "unknown": row[0]
        for row in bypass_result.all()
    }

    return {
        "sessions": {
            "total": sessions[0] if sessions else 0,
            "minor": sessions[1] if sessions else 0,
            "adult": sessions[2] if sessions else 0,
            "guest": sessions[3] if sessions else 0,
        },
        "policy_acceptances": {
            "total": acceptances[0] if acceptances else 0,
            "minor": acceptances[1] if acceptances else 0,
        },
        "filter_bypasses": bypasses,
        "filtering_active": True,
    }


async def _build_law_enforcement_report(
    db: AsyncSession, org_id: int, start: datetime, end: datetime
) -> Dict[str, Any]:
    """Build law enforcement transparency report."""
    le_result = await db.execute(
        select(
            LawEnforcementRequest.request_type,
            LawEnforcementRequest.workflow_status,
            func.count(LawEnforcementRequest.id),
        )
        .where(
            and_(
                LawEnforcementRequest.date_received >= start,
                LawEnforcementRequest.date_received <= end,
            )
        )
        .group_by(
            LawEnforcementRequest.request_type,
            LawEnforcementRequest.workflow_status,
        )
    )

    by_type = {}
    for row in le_result.all():
        rtype = row[0].value if row[0] else "unknown"
        status = row[1].value if row[1] else "unknown"
        if rtype not in by_type:
            by_type[rtype] = {}
        by_type[rtype][status] = row[2]

    total_result = await db.execute(
        select(func.count(LawEnforcementRequest.id)).where(
            and_(
                LawEnforcementRequest.date_received >= start,
                LawEnforcementRequest.date_received <= end,
            )
        )
    )
    total = total_result.scalar() or 0

    return {
        "total_requests": total,
        "by_type_and_status": by_type,
    }


async def _build_staff_access_report(
    db: AsyncSession, org_id: int, start: datetime, end: datetime
) -> Dict[str, Any]:
    """Build staff data access review report."""
    # Access by staff member
    staff_result = await db.execute(
        select(
            StaffAccessLog.staff_id,
            StaffAccessLog.data_category,
            func.count(StaffAccessLog.id),
        )
        .where(
            and_(
                StaffAccessLog.organization_id == org_id,
                StaffAccessLog.accessed_at >= start,
                StaffAccessLog.accessed_at <= end,
            )
        )
        .group_by(StaffAccessLog.staff_id, StaffAccessLog.data_category)
    )

    by_staff = {}
    for row in staff_result.all():
        sid = str(row[0])
        cat = row[1].value if row[1] else "unknown"
        if sid not in by_staff:
            by_staff[sid] = {}
        by_staff[sid][cat] = row[2]

    # Flagged accesses
    flagged_result = await db.execute(
        select(
            StaffAccessLog.staff_id,
            StaffAccessLog.flag_reason,
            func.count(StaffAccessLog.id),
        )
        .where(
            and_(
                StaffAccessLog.organization_id == org_id,
                StaffAccessLog.is_flagged == True,
                StaffAccessLog.accessed_at >= start,
                StaffAccessLog.accessed_at <= end,
            )
        )
        .group_by(StaffAccessLog.staff_id, StaffAccessLog.flag_reason)
    )
    flagged = [
        {"staff_id": row[0], "reason": row[1], "count": row[2]}
        for row in flagged_result.all()
    ]

    return {
        "access_by_staff": by_staff,
        "flagged_accesses": flagged,
    }


async def _build_incident_report(
    db: AsyncSession, org_id: int, start: datetime, end: datetime
) -> Dict[str, Any]:
    """Build compliance incident summary report."""
    result = await db.execute(
        select(
            ComplianceIncident.category,
            ComplianceIncident.severity,
            ComplianceIncident.status,
            func.count(ComplianceIncident.id),
        )
        .where(
            and_(
                ComplianceIncident.organization_id == org_id,
                ComplianceIncident.reported_at >= start,
                ComplianceIncident.reported_at <= end,
            )
        )
        .group_by(
            ComplianceIncident.category,
            ComplianceIncident.severity,
            ComplianceIncident.status,
        )
    )
    incidents = [
        {
            "category": row[0].value,
            "severity": row[1].value,
            "status": row[2].value,
            "count": row[3],
        }
        for row in result.all()
    ]

    return {"incidents": incidents}


async def _build_violation_report(
    db: AsyncSession, org_id: int, start: datetime, end: datetime
) -> Dict[str, Any]:
    """Build compliance violation summary report."""
    result = await db.execute(
        select(
            ComplianceViolation.severity,
            ComplianceViolation.status,
            func.count(ComplianceViolation.id),
        )
        .where(
            and_(
                ComplianceViolation.organization_id == org_id,
                ComplianceViolation.detected_at >= start,
                ComplianceViolation.detected_at <= end,
            )
        )
        .group_by(ComplianceViolation.severity, ComplianceViolation.status)
    )
    violations = [
        {
            "severity": row[0].value,
            "status": row[1].value,
            "count": row[2],
        }
        for row in result.all()
    ]

    return {"violations": violations}


async def _build_retention_report(
    db: AsyncSession, org_id: int, start: datetime, end: datetime
) -> Dict[str, Any]:
    """Build data retention compliance report."""
    rules_result = await db.execute(
        select(RetentionPolicyRule).where(
            RetentionPolicyRule.organization_id == org_id
        )
    )
    rules = [
        {
            "rule_name": rule.rule_name,
            "data_category": rule.data_category.value,
            "retention_days": rule.retention_days,
            "action": rule.expiry_action.value,
            "is_active": rule.is_active,
            "last_executed": (
                rule.last_executed_at.isoformat()
                if rule.last_executed_at else None
            ),
        }
        for rule in rules_result.scalars().all()
    ]

    return {"retention_rules": rules}
