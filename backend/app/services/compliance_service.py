"""
Compliance Tracking Service

Handles all business logic for compliance management including:
- Deadline calculations and tracking
- Reminder notifications
- Compliance status updates
- Audit trail logging
"""
from datetime import datetime, date, timedelta
from typing import Optional, List, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_, func

from ..models.compliance_tracking import (
    ADACompliance, CIPACompliance, COPPACompliance, PCICompliance,
    StateLibraryRequirement, InsurancePolicy, LiabilityIncident,
    SafetyInspection, StaffCertification, PolicyReview, AuditReadinessChecklist,
    ComplianceDeadlineAlert, ADAStatus, CIPAStatus, COPPAStatus, PCIStatus,
    StateComplianceStatus, InsuranceType, SafetyInspectionType, CertificationType,
    PolicyReviewStatus, AuditItemStatus, ComplianceStatus
)
from ..models.user import User


class ComplianceService:
    """Service for managing compliance tracking and deadlines."""

    @staticmethod
    async def get_compliance_dashboard(
        db: AsyncSession,
        organization_id: int
    ) -> Dict[str, Any]:
        """
        Get comprehensive compliance dashboard overview.

        Returns high-level view of all compliance status and upcoming deadlines.
        """
        dashboard = {
            "organization_id": organization_id,
            "generated_at": datetime.now().__str__(),
            "summary": {},
            "upcoming_deadlines": [],
            "critical_items": [],
            "compliance_scores": {}
        }

        # ADA Compliance status
        ada_result = await db.execute(
            select(ADACompliance).where(ADACompliance.organization_id == organization_id)
        )
        ada = ada_result.scalar_one_or_none()
        if ada:
            dashboard["summary"]["ada_status"] = ada.status.value
            dashboard["compliance_scores"]["ada"] = _calculate_ada_score(ada)
            if ada.next_assessment_due:
                dashboard["upcoming_deadlines"].append({
                    "type": "ADA Assessment",
                    "due_date": ada.next_assessment_due.isoformat(),
                    "days_until": (ada.next_assessment_due - date.today()).days,
                    "priority": "high" if (ada.next_assessment_due - date.today()).days <= 30 else "normal"
                })

        # CIPA Compliance status
        cipa_result = await db.execute(
            select(CIPACompliance).where(CIPACompliance.organization_id == organization_id)
        )
        cipa = cipa_result.scalar_one_or_none()
        if cipa:
            dashboard["summary"]["cipa_status"] = cipa.status.value
            if cipa.next_check_due:
                dashboard["upcoming_deadlines"].append({
                    "type": "CIPA Compliance Check",
                    "due_date": cipa.next_check_due.isoformat(),
                    "days_until": (cipa.next_check_due - date.today()).days,
                    "priority": "high" if (cipa.next_check_due - date.today()).days <= 30 else "normal"
                })

        # COPPA Compliance status
        coppa_result = await db.execute(
            select(COPPACompliance).where(COPPACompliance.organization_id == organization_id)
        )
        coppa = coppa_result.scalar_one_or_none()
        if coppa:
            dashboard["summary"]["coppa_status"] = coppa.status.value
            if coppa.next_training_due:
                dashboard["upcoming_deadlines"].append({
                    "type": "COPPA Staff Training",
                    "due_date": coppa.next_training_due.isoformat(),
                    "days_until": (coppa.next_training_due - date.today()).days,
                    "priority": "high" if (coppa.next_training_due - date.today()).days <= 30 else "normal"
                })

        # PCI Compliance status
        pci_result = await db.execute(
            select(PCICompliance).where(PCICompliance.organization_id == organization_id)
        )
        pci = pci_result.scalar_one_or_none()
        if pci:
            dashboard["summary"]["pci_status"] = pci.status.value
            if pci.next_assessment_due:
                dashboard["upcoming_deadlines"].append({
                    "type": "PCI Assessment",
                    "due_date": pci.next_assessment_due.isoformat(),
                    "days_until": (pci.next_assessment_due - date.today()).days,
                    "priority": "critical" if (pci.next_assessment_due - date.today()).days <= 14 else "high"
                })

        # Insurance expiration tracking
        insurance_result = await db.execute(
            select(InsurancePolicy).where(
                and_(
                    InsurancePolicy.organization_id == organization_id,
                    InsurancePolicy.expiration_date >= date.today()
                )
            ).order_by(InsurancePolicy.expiration_date)
        )
        policies = insurance_result.scalars().all()
        for policy in policies:
            days_until = (policy.expiration_date - date.today()).days
            if days_until <= 90:  # Show if within 3 months
                dashboard["upcoming_deadlines"].append({
                    "type": f"{policy.policy_type.value} Insurance",
                    "policy_number": policy.policy_number,
                    "due_date": policy.expiration_date.isoformat(),
                    "days_until": days_until,
                    "priority": "critical" if days_until <= 30 else "high"
                })

        # Safety inspection tracking
        inspection_result = await db.execute(
            select(SafetyInspection).where(
                and_(
                    SafetyInspection.organization_id == organization_id,
                    SafetyInspection.next_inspection_due >= date.today()
                )
            ).order_by(SafetyInspection.next_inspection_due)
        )
        inspections = inspection_result.scalars().all()
        for inspection in inspections:
            days_until = (inspection.next_inspection_due - date.today()).days
            if days_until <= 60:  # Show if within 2 months
                dashboard["upcoming_deadlines"].append({
                    "type": f"{inspection.inspection_type.value} Inspection",
                    "location": inspection.location,
                    "due_date": inspection.next_inspection_due.isoformat(),
                    "days_until": days_until,
                    "priority": "critical" if days_until <= 14 else "high" if days_until <= 30 else "normal"
                })

        # Staff certification tracking
        cert_result = await db.execute(
            select(StaffCertification).where(
                and_(
                    StaffCertification.organization_id == organization_id,
                    StaffCertification.next_renewal_due.isnot(None),
                    StaffCertification.next_renewal_due >= date.today()
                )
            ).order_by(StaffCertification.next_renewal_due)
        )
        certs = cert_result.scalars().all()
        for cert in certs:
            if cert.next_renewal_due:
                days_until = (cert.next_renewal_due - date.today()).days
                if days_until <= 60:  # Show if within 2 months
                    dashboard["upcoming_deadlines"].append({
                        "type": f"Staff Certification Renewal",
                        "certification": cert.certification_name,
                        "user_id": cert.user_id,
                        "due_date": cert.next_renewal_due.isoformat(),
                        "days_until": days_until,
                        "priority": "high" if days_until <= 30 else "normal"
                    })

        # Policy review schedule
        policy_result = await db.execute(
            select(PolicyReview).where(
                and_(
                    PolicyReview.organization_id == organization_id,
                    PolicyReview.next_review_due >= date.today()
                )
            ).order_by(PolicyReview.next_review_due)
        )
        policies_review = policy_result.scalars().all()
        for policy in policies_review:
            days_until = (policy.next_review_due - date.today()).days
            if days_until <= 60:  # Show if within 2 months
                dashboard["upcoming_deadlines"].append({
                    "type": "Policy Review Due",
                    "policy": policy.policy_name,
                    "due_date": policy.next_review_due.isoformat(),
                    "days_until": days_until,
                    "priority": "high" if days_until <= 30 else "normal"
                })

        # Sort deadlines by days_until
        dashboard["upcoming_deadlines"] = sorted(
            dashboard["upcoming_deadlines"],
            key=lambda x: x["days_until"]
        )

        # Critical items (overdue or expiring within 7 days)
        dashboard["critical_items"] = [
            item for item in dashboard["upcoming_deadlines"]
            if item["days_until"] <= 7 or item["priority"] == "critical"
        ]

        return dashboard

    @staticmethod
    async def check_and_create_deadline_alerts(
        db: AsyncSession,
        organization_id: int
    ) -> List[ComplianceDeadlineAlert]:
        """
        Check all compliance items for upcoming deadlines and create alerts.
        Called periodically by a scheduled task.
        """
        alerts_created = []
        today = date.today()

        # Check insurance policies
        insurance_result = await db.execute(
            select(InsurancePolicy).where(
                and_(
                    InsurancePolicy.organization_id == organization_id,
                    InsurancePolicy.expiration_date >= today,
                    InsurancePolicy.expiration_date <= today + timedelta(days=90)
                )
            )
        )
        for policy in insurance_result.scalars().all():
            alert = await _create_or_update_alert(
                db=db,
                organization_id=organization_id,
                alert_type=f"insurance_expiration_{policy.policy_type.value}",
                source_model="InsurancePolicy",
                source_id=policy.id,
                deadline_date=policy.expiration_date,
                recipient_emails=[]  # Will be populated from org settings
            )
            alerts_created.append(alert)

        # Check safety inspections
        inspection_result = await db.execute(
            select(SafetyInspection).where(
                and_(
                    SafetyInspection.organization_id == organization_id,
                    SafetyInspection.next_inspection_due >= today,
                    SafetyInspection.next_inspection_due <= today + timedelta(days=60)
                )
            )
        )
        for inspection in inspection_result.scalars().all():
            alert = await _create_or_update_alert(
                db=db,
                organization_id=organization_id,
                alert_type=f"inspection_due_{inspection.inspection_type.value}",
                source_model="SafetyInspection",
                source_id=inspection.id,
                deadline_date=inspection.next_inspection_due,
                recipient_emails=[]
            )
            alerts_created.append(alert)

        # Check staff certifications
        cert_result = await db.execute(
            select(StaffCertification).where(
                and_(
                    StaffCertification.organization_id == organization_id,
                    StaffCertification.next_renewal_due.isnot(None),
                    StaffCertification.next_renewal_due >= today,
                    StaffCertification.next_renewal_due <= today + timedelta(days=60)
                )
            )
        )
        for cert in cert_result.scalars().all():
            alert = await _create_or_update_alert(
                db=db,
                organization_id=organization_id,
                alert_type=f"cert_renewal_{cert.certification_type.value}",
                source_model="StaffCertification",
                source_id=cert.id,
                deadline_date=cert.next_renewal_due,
                recipient_emails=[]
            )
            alerts_created.append(alert)

        # Check policy reviews
        policy_result = await db.execute(
            select(PolicyReview).where(
                and_(
                    PolicyReview.organization_id == organization_id,
                    PolicyReview.next_review_due >= today,
                    PolicyReview.next_review_due <= today + timedelta(days=60)
                )
            )
        )
        for policy in policy_result.scalars().all():
            alert = await _create_or_update_alert(
                db=db,
                organization_id=organization_id,
                alert_type="policy_review_due",
                source_model="PolicyReview",
                source_id=policy.id,
                deadline_date=policy.next_review_due,
                recipient_emails=[]
            )
            alerts_created.append(alert)

        await db.commit()
        return alerts_created

    @staticmethod
    async def update_certification_renewal_date(
        db: AsyncSession,
        certification_id: int
    ) -> StaffCertification:
        """Calculate and update next renewal date for a certification."""
        result = await db.execute(
            select(StaffCertification).where(StaffCertification.id == certification_id)
        )
        cert = result.scalar_one_or_none()
        if not cert:
            raise ValueError(f"Certification {certification_id} not found")

        if cert.renewal_frequency_months and cert.obtained_date:
            # Calculate next renewal from last renewal or obtained date
            last_renewal = cert.obtained_date
            if cert.expiration_date:
                last_renewal = cert.expiration_date - timedelta(days=1)

            cert.next_renewal_due = last_renewal + timedelta(
                days=30 * cert.renewal_frequency_months
            )

        await db.commit()
        return cert

    @staticmethod
    async def check_staff_certifications_expiring(
        db: AsyncSession,
        organization_id: int,
        days_until: int = 30
    ) -> List[StaffCertification]:
        """Get list of staff certifications expiring within X days."""
        today = date.today()
        deadline = today + timedelta(days=days_until)

        result = await db.execute(
            select(StaffCertification).where(
                and_(
                    StaffCertification.organization_id == organization_id,
                    StaffCertification.expiration_date.isnot(None),
                    StaffCertification.expiration_date >= today,
                    StaffCertification.expiration_date <= deadline,
                    StaffCertification.is_active == True
                )
            ).order_by(StaffCertification.expiration_date)
        )
        return result.scalars().all()

    @staticmethod
    async def check_policy_reviews_overdue(
        db: AsyncSession,
        organization_id: int
    ) -> List[PolicyReview]:
        """Get list of policies overdue for review."""
        today = date.today()

        result = await db.execute(
            select(PolicyReview).where(
                and_(
                    PolicyReview.organization_id == organization_id,
                    PolicyReview.next_review_due < today,
                    PolicyReview.status.in_([
                        PolicyReviewStatus.current,
                        PolicyReviewStatus.pending_review
                    ])
                )
            ).order_by(PolicyReview.next_review_due)
        )
        return result.scalars().all()

    @staticmethod
    async def check_safety_inspections_overdue(
        db: AsyncSession,
        organization_id: int
    ) -> List[SafetyInspection]:
        """Get list of safety inspections overdue."""
        today = date.today()

        result = await db.execute(
            select(SafetyInspection).where(
                and_(
                    SafetyInspection.organization_id == organization_id,
                    SafetyInspection.next_inspection_due < today
                )
            ).order_by(SafetyInspection.next_inspection_due)
        )
        return result.scalars().all()

    @staticmethod
    async def get_insurance_expiring_soon(
        db: AsyncSession,
        organization_id: int,
        days_until: int = 60
    ) -> List[InsurancePolicy]:
        """Get list of insurance policies expiring within X days."""
        today = date.today()
        deadline = today + timedelta(days=days_until)

        result = await db.execute(
            select(InsurancePolicy).where(
                and_(
                    InsurancePolicy.organization_id == organization_id,
                    InsurancePolicy.expiration_date >= today,
                    InsurancePolicy.expiration_date <= deadline
                )
            ).order_by(InsurancePolicy.expiration_date)
        )
        return result.scalars().all()

    @staticmethod
    async def get_audit_readiness_summary(
        db: AsyncSession,
        organization_id: int,
        audit_type: str
    ) -> Optional[AuditReadinessChecklist]:
        """Get audit readiness checklist for a specific audit type."""
        result = await db.execute(
            select(AuditReadinessChecklist).where(
                and_(
                    AuditReadinessChecklist.organization_id == organization_id,
                    AuditReadinessChecklist.audit_type == audit_type
                )
            ).order_by(AuditReadinessChecklist.created_for_audit_date.desc())
        )
        return result.scalars().first()

    @staticmethod
    async def update_audit_checklist_item(
        db: AsyncSession,
        checklist_id: int,
        item_id: str,
        status: str,
        notes: Optional[str] = None
    ) -> AuditReadinessChecklist:
        """Update status of an audit checklist item."""
        result = await db.execute(
            select(AuditReadinessChecklist).where(
                AuditReadinessChecklist.id == checklist_id
            )
        )
        checklist = result.scalar_one_or_none()
        if not checklist:
            raise ValueError(f"Audit checklist {checklist_id} not found")

        if checklist.items and item_id in checklist.items:
            checklist.items[item_id]["status"] = status
            if notes:
                checklist.items[item_id]["notes"] = notes

            # Recalculate completion percentage
            total = len(checklist.items)
            if total > 0:
                completed = sum(1 for item in checklist.items.values()
                               if item.get("status") == "ready")
                checklist.completion_percentage = (completed / total) * 100
                checklist.items_complete = completed
                checklist.items_total = total
                checklist.overall_ready = completed == total

        checklist.checklist_last_updated_date = datetime.now().date()
        await db.commit()
        return checklist

    @staticmethod
    async def create_liability_incident(
        db: AsyncSession,
        organization_id: int,
        incident_date: date,
        incident_type: str,
        incident_description: str,
        location: str,
        **kwargs
    ) -> LiabilityIncident:
        """Create a new liability incident record."""
        incident = LiabilityIncident(
            organization_id=organization_id,
            incident_date=incident_date,
            incident_type=incident_type,
            incident_description=incident_description,
            location=location,
            incident_reported_date=date.today(),
            **kwargs
        )
        db.add(incident)
        await db.commit()
        await db.refresh(incident)
        return incident


# Helper functions

def _calculate_ada_score(ada: ADACompliance) -> float:
    """Calculate ADA compliance score (0-100)."""
    if ada.status == ADAStatus.compliant:
        return 100.0
    elif ada.status == ADAStatus.partial:
        # Count number of accessibility features implemented
        features = [
            ada.physical_accessibility,
            ada.adaptive_technology,
            ada.accessible_bathrooms,
            ada.accessible_parking,
            ada.service_animal_policy,
            ada.braille_materials,
            ada.large_print_available,
            ada.audio_formats_available,
            ada.accessible_website,
            ada.accessible_catalog
        ]
        completed = sum(features)
        return (completed / len(features)) * 70 + 30
    elif ada.status == ADAStatus.under_remediation:
        return 50.0
    else:
        return 0.0


async def _create_or_update_alert(
    db: AsyncSession,
    organization_id: int,
    alert_type: str,
    source_model: str,
    source_id: int,
    deadline_date: date,
    recipient_emails: List[str]
) -> ComplianceDeadlineAlert:
    """Create or update a compliance deadline alert."""
    # Check if alert already exists
    result = await db.execute(
        select(ComplianceDeadlineAlert).where(
            and_(
                ComplianceDeadlineAlert.organization_id == organization_id,
                ComplianceDeadlineAlert.alert_type == alert_type,
                ComplianceDeadlineAlert.source_id == source_id,
                ComplianceDeadlineAlert.item_completed == False
            )
        )
    )
    alert = result.scalar_one_or_none()

    if alert:
        # Update existing alert
        alert.days_until_deadline = (deadline_date - date.today()).days
        alert.updated_at = datetime.now(datetime.timezone.utc)
    else:
        # Create new alert
        alert = ComplianceDeadlineAlert(
            organization_id=organization_id,
            alert_type=alert_type,
            source_model=source_model,
            source_id=source_id,
            deadline_date=deadline_date,
            days_until_deadline=(deadline_date - date.today()).days,
            recipient_emails=recipient_emails,
            alert_triggered=True
        )
        db.add(alert)

    await db.commit()
    return alert
