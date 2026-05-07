# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Legal Compliance Seed Data Script

Seeds the database with:
- 10 legal documents with versions
- 15 compliance requirements
- 5 review cycles with reviews
- 20 compliance alerts
- Regulatory changes
- Dashboard metrics
"""
import asyncio
import sys
from datetime import date, datetime, timedelta
from pathlib import Path

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.core.database import async_session_maker
from app.models.legal_compliance import (
    LegalDocument, DocumentVersion, LegalComplianceRequirement,
    ComplianceDocumentLink, ComplianceChecklistItem, DocumentReviewCycle,
    DocumentReview, ComplianceAlert, RegulatoryChange,
    PolicyEnforcementTracking, ComplianceDashboardMetric,
    DocumentType, DocumentCategory, DocumentStatus, RequirementType,
    ComplianceStatus, ReviewFrequency, ReviewStatus, AlertSeverity,
    AlertStatus, ChangeType, EnforcementAction, AuditEventType
)
from app.models.user import User, UserRole


async def get_staff_user(db: AsyncSession) -> User:
    """Get or create a staff user for ownership."""
    result = await db.execute(
        select(User).where(User.role == UserRole.admin).limit(1)
    )
    user = result.scalar_one_or_none()

    if not user:
        # Create a default admin user
        user = User(
            email="legal@library.org",
            first_name="Legal",
            last_name="Administrator",
            role=UserRole.admin,
            hashed_password="placeholder"
        )
        db.add(user)
        await db.flush()

    return user


async def seed_legal_documents(db: AsyncSession, owner: User):
    """Seed legal documents."""
    print("Seeding legal documents...")

    documents_data = [
        {
            "title": "Library Patron Privacy Policy",
            "document_type": DocumentType.policy,
            "category": DocumentCategory.privacy_data,
            "description": "Comprehensive policy governing patron data collection, use, and protection",
            "purpose": "Ensure compliance with privacy laws and protect patron confidentiality",
            "scope": "All library staff, patrons, and third-party vendors",
            "authority_source": "State Privacy Act, ALA Code of Ethics",
            "effective_date": date(2024, 1, 1),
            "next_review_date": date(2025, 1, 1)
        },
        {
            "title": "Code of Conduct for Library Staff",
            "document_type": DocumentType.code_of_conduct,
            "category": DocumentCategory.hr_employment,
            "description": "Standards of professional behavior for all library employees",
            "purpose": "Establish clear expectations for professional conduct",
            "scope": "All library staff and volunteers",
            "effective_date": date(2023, 6, 1),
            "next_review_date": date(2024, 6, 1)
        },
        {
            "title": "Accessibility Services Policy",
            "document_type": DocumentType.policy,
            "category": DocumentCategory.accessibility,
            "description": "Policy ensuring equal access to library services for all patrons",
            "purpose": "Comply with ADA and ensure inclusive services",
            "scope": "All library locations and services",
            "authority_source": "Americans with Disabilities Act",
            "effective_date": date(2024, 3, 1),
            "next_review_date": date(2025, 3, 1)
        },
        {
            "title": "Youth Safety Protection Guidelines",
            "document_type": DocumentType.guideline,
            "category": DocumentCategory.youth_services,
            "description": "Guidelines for ensuring safety of minors in library programs",
            "purpose": "Protect children and comply with child safety regulations",
            "scope": "Youth services staff and programming",
            "effective_date": date(2024, 2, 1),
            "next_review_date": date(2025, 2, 1)
        },
        {
            "title": "Technology Use and Internet Safety Policy",
            "document_type": DocumentType.policy,
            "category": DocumentCategory.technology,
            "description": "Policy governing use of library technology resources",
            "purpose": "Ensure safe and appropriate use of technology",
            "scope": "All library patrons and staff",
            "authority_source": "CIPA Compliance",
            "effective_date": date(2023, 9, 1),
            "next_review_date": date.today() - timedelta(days=30)  # Overdue
        },
        {
            "title": "Collection Development and Intellectual Freedom Policy",
            "document_type": DocumentType.policy,
            "category": DocumentCategory.collections,
            "description": "Policy guiding acquisition and retention of library materials",
            "purpose": "Ensure diverse collection respecting intellectual freedom",
            "scope": "Collection development staff",
            "effective_date": date(2024, 1, 15),
            "next_review_date": date(2025, 1, 15)
        },
        {
            "title": "Emergency Operations and Business Continuity Plan",
            "document_type": DocumentType.procedure,
            "category": DocumentCategory.safety_security,
            "description": "Procedures for emergency response and continuity of operations",
            "purpose": "Ensure staff safety and service continuity during emergencies",
            "scope": "All library locations and staff",
            "effective_date": date(2024, 4, 1),
            "next_review_date": date(2024, 10, 1)
        },
        {
            "title": "Financial Controls and Audit Procedures",
            "document_type": DocumentType.procedure,
            "category": DocumentCategory.finance,
            "description": "Internal controls for financial management and auditing",
            "purpose": "Ensure fiscal responsibility and compliance",
            "scope": "Finance department and management",
            "effective_date": date(2024, 1, 1),
            "expiration_date": date(2025, 12, 31),
            "next_review_date": date(2024, 7, 1)
        },
        {
            "title": "Procurement and Vendor Management Policy",
            "document_type": DocumentType.policy,
            "category": DocumentCategory.procurement,
            "description": "Policy for ethical procurement and vendor relationships",
            "purpose": "Ensure fair procurement practices",
            "scope": "All staff involved in purchasing",
            "effective_date": date(2023, 11, 1),
            "next_review_date": date(2024, 11, 1)
        },
        {
            "title": "Volunteer Program Handbook",
            "document_type": DocumentType.handbook,
            "category": DocumentCategory.volunteer_management,
            "description": "Comprehensive handbook for library volunteers",
            "purpose": "Orient and guide library volunteers",
            "scope": "All library volunteers",
            "effective_date": date(2024, 5, 1),
            "next_review_date": date(2025, 5, 1)
        }
    ]

    documents = []
    for i, doc_data in enumerate(documents_data):
        doc = LegalDocument(
            document_number=f"DOC-{doc_data['category'].value.upper()[:3]}-{i+1:05d}",
            title=doc_data["title"],
            document_type=doc_data["document_type"],
            category=doc_data["category"],
            description=doc_data.get("description"),
            purpose=doc_data.get("purpose"),
            scope=doc_data.get("scope"),
            status=DocumentStatus.active,
            authority_source=doc_data.get("authority_source"),
            effective_date=doc_data.get("effective_date"),
            expiration_date=doc_data.get("expiration_date"),
            next_review_date=doc_data.get("next_review_date"),
            owner_id=owner.id,
            created_by_id=owner.id,
            approved_by_id=owner.id,
            approved_at=datetime.now(),
            tags=["policy", "compliance", doc_data["category"].value]
        )
        db.add(doc)
        documents.append(doc)

    await db.flush()

    # Add versions for each document
    for doc in documents:
        version = DocumentVersion(
            document_id=doc.id,
            version_number="1.0",
            major_version=1,
            minor_version=0,
            content=f"Full content of {doc.title}",
            change_summary="Initial version",
            is_current=True,
            created_by_id=owner.id
        )
        db.add(version)
        await db.flush()
        doc.current_version_id = version.id

    print(f"  Created {len(documents)} legal documents with versions")
    return documents


async def seed_compliance_requirements(db: AsyncSession, owner: User, documents: list):
    """Seed compliance requirements."""
    print("Seeding compliance requirements...")

    requirements_data = [
        {
            "title": "ADA Compliance for Physical Facilities",
            "requirement_type": RequirementType.federal_law,
            "description": "All library facilities must comply with ADA accessibility standards",
            "legal_citation": "Americans with Disabilities Act (42 U.S.C. § 12101)",
            "jurisdiction": "Federal",
            "risk_level": "Critical",
            "effective_date": date(1990, 7, 26),
            "compliance_status": ComplianceStatus.compliant
        },
        {
            "title": "CIPA Internet Safety Requirements",
            "requirement_type": RequirementType.federal_law,
            "description": "Internet safety measures for libraries receiving E-rate funding",
            "legal_citation": "Children's Internet Protection Act (47 U.S.C. § 254(h))",
            "jurisdiction": "Federal",
            "risk_level": "Critical",
            "effective_date": date(2001, 4, 20),
            "deadline_date": date.today() + timedelta(days=45),
            "compliance_status": ComplianceStatus.compliant
        },
        {
            "title": "State Public Records Retention",
            "requirement_type": RequirementType.state_law,
            "description": "Compliance with state records retention schedules",
            "jurisdiction": "State",
            "risk_level": "High",
            "effective_date": date(2023, 1, 1),
            "compliance_status": ComplianceStatus.partially_compliant
        },
        {
            "title": "Patron Data Privacy Protection",
            "requirement_type": RequirementType.state_law,
            "description": "Protection of patron borrowing records and personal information",
            "jurisdiction": "State",
            "risk_level": "Critical",
            "effective_date": date(2023, 6, 1),
            "compliance_status": ComplianceStatus.compliant
        },
        {
            "title": "Copyright Compliance for Reproductions",
            "requirement_type": RequirementType.federal_law,
            "description": "Compliance with copyright law for document reproduction services",
            "legal_citation": "Copyright Act (17 U.S.C. § 108)",
            "jurisdiction": "Federal",
            "risk_level": "High",
            "effective_date": date(1976, 1, 1),
            "compliance_status": ComplianceStatus.compliant
        },
        {
            "title": "Annual Financial Audit Requirement",
            "requirement_type": RequirementType.local_ordinance,
            "description": "Annual independent financial audit as required by local ordinance",
            "jurisdiction": "Local",
            "risk_level": "High",
            "effective_date": date(2024, 1, 1),
            "deadline_date": date(2024, 12, 31),
            "compliance_status": ComplianceStatus.under_review
        },
        {
            "title": "Staff Background Check Requirements",
            "requirement_type": RequirementType.state_law,
            "description": "Background checks for staff working with minors",
            "jurisdiction": "State",
            "risk_level": "Critical",
            "effective_date": date(2023, 7, 1),
            "compliance_status": ComplianceStatus.compliant
        },
        {
            "title": "OSHA Workplace Safety Standards",
            "requirement_type": RequirementType.federal_law,
            "description": "Compliance with OSHA workplace safety regulations",
            "legal_citation": "Occupational Safety and Health Act",
            "jurisdiction": "Federal",
            "risk_level": "High",
            "effective_date": date(1970, 12, 29),
            "compliance_status": ComplianceStatus.compliant
        },
        {
            "title": "Grant Reporting Requirements - LSTA",
            "requirement_type": RequirementType.grant_requirement,
            "description": "Reporting requirements for Library Services and Technology Act grants",
            "jurisdiction": "Federal",
            "risk_level": "Medium",
            "effective_date": date(2024, 1, 1),
            "deadline_date": date(2024, 9, 30),
            "compliance_status": ComplianceStatus.pending_action
        },
        {
            "title": "Public Library Association Accreditation",
            "requirement_type": RequirementType.accreditation,
            "description": "Maintain PLA accreditation standards",
            "jurisdiction": "National",
            "risk_level": "Medium",
            "effective_date": date(2023, 1, 1),
            "compliance_status": ComplianceStatus.compliant
        },
        {
            "title": "Equal Employment Opportunity Compliance",
            "requirement_type": RequirementType.federal_law,
            "description": "Compliance with EEO requirements in hiring and employment",
            "legal_citation": "Title VII of the Civil Rights Act",
            "jurisdiction": "Federal",
            "risk_level": "High",
            "effective_date": date(1964, 7, 2),
            "compliance_status": ComplianceStatus.compliant
        },
        {
            "title": "Open Meetings Act Compliance",
            "requirement_type": RequirementType.state_law,
            "description": "Compliance with state open meetings requirements for board",
            "jurisdiction": "State",
            "risk_level": "High",
            "effective_date": date(2023, 1, 1),
            "compliance_status": ComplianceStatus.compliant
        },
        {
            "title": "Data Breach Notification Requirements",
            "requirement_type": RequirementType.state_law,
            "description": "Requirements for notifying patrons of data breaches",
            "jurisdiction": "State",
            "risk_level": "Critical",
            "effective_date": date(2023, 7, 1),
            "deadline_date": date.today() + timedelta(days=15),
            "compliance_status": ComplianceStatus.non_compliant
        },
        {
            "title": "Minimum Wage and Overtime Compliance",
            "requirement_type": RequirementType.federal_law,
            "description": "Compliance with FLSA minimum wage and overtime requirements",
            "legal_citation": "Fair Labor Standards Act",
            "jurisdiction": "Federal",
            "risk_level": "High",
            "effective_date": date(1938, 6, 25),
            "compliance_status": ComplianceStatus.compliant
        },
        {
            "title": "Environmental Regulations for Building Operations",
            "requirement_type": RequirementType.local_ordinance,
            "description": "Compliance with local environmental regulations",
            "jurisdiction": "Local",
            "risk_level": "Medium",
            "effective_date": date(2024, 1, 1),
            "compliance_status": ComplianceStatus.compliant
        }
    ]

    requirements = []
    for i, req_data in enumerate(requirements_data):
        req = LegalComplianceRequirement(
            requirement_code=f"REQ-{req_data['requirement_type'].value.upper()[:3]}-{i+1:05d}",
            title=req_data["title"],
            requirement_type=req_data["requirement_type"],
            description=req_data["description"],
            legal_citation=req_data.get("legal_citation"),
            jurisdiction=req_data["jurisdiction"],
            risk_level=req_data["risk_level"],
            effective_date=req_data["effective_date"],
            deadline_date=req_data.get("deadline_date"),
            compliance_status=req_data["compliance_status"],
            compliance_officer_id=owner.id,
            created_by_id=owner.id,
            last_assessed_date=date.today() - timedelta(days=30),
            next_assessment_date=date.today() + timedelta(days=60)
        )
        db.add(req)
        requirements.append(req)

    await db.flush()

    # Link some requirements to documents
    links_count = 0
    for i, req in enumerate(requirements[:5]):
        if i < len(documents):
            link = ComplianceDocumentLink(
                requirement_id=req.id,
                document_id=documents[i].id,
                relationship_type="implements",
                notes=f"Document {documents[i].title} implements this requirement",
                created_by_id=owner.id
            )
            db.add(link)
            links_count += 1

    # Add checklist items to some requirements
    checklist_count = 0
    for req in requirements[:3]:
        for j in range(3):
            item = ComplianceChecklistItem(
                requirement_id=req.id,
                item_text=f"Checklist item {j+1} for {req.title}",
                item_order=j,
                is_completed=(j < 2),  # First 2 completed
                completed_date=date.today() if j < 2 else None,
                completed_by_id=owner.id if j < 2 else None
            )
            db.add(item)
            checklist_count += 1

    print(f"  Created {len(requirements)} compliance requirements")
    print(f"  Created {links_count} document-requirement links")
    print(f"  Created {checklist_count} checklist items")
    return requirements


async def seed_review_cycles(db: AsyncSession, owner: User, documents: list):
    """Seed review cycles."""
    print("Seeding review cycles...")

    cycles = []
    for i, doc in enumerate(documents[:5]):
        # Create a review cycle for each of first 5 documents
        scheduled_date = date.today() - timedelta(days=15)
        due_date = scheduled_date + timedelta(days=30)

        status = ReviewStatus.completed if i < 2 else ReviewStatus.in_progress if i < 3 else ReviewStatus.pending

        cycle = DocumentReviewCycle(
            document_id=doc.id,
            review_frequency=ReviewFrequency.annual,
            scheduled_date=scheduled_date,
            started_date=scheduled_date if i < 3 else None,
            completed_date=date.today() - timedelta(days=5) if i < 2 else None,
            due_date=due_date,
            status=status,
            assigned_to_id=owner.id,
            created_by_id=owner.id,
            outcome_summary="Review completed successfully" if i < 2 else None,
            recommendations=[
                {"recommendation": "Update section 3.2", "priority": "Medium"},
                {"recommendation": "Review annually", "priority": "Low"}
            ] if i < 2 else []
        )
        db.add(cycle)
        cycles.append(cycle)

    await db.flush()

    # Add reviews to completed cycles
    reviews_count = 0
    for cycle in cycles[:2]:  # First 2 are completed
        review = DocumentReview(
            review_cycle_id=cycle.id,
            reviewer_id=owner.id,
            review_date=date.today() - timedelta(days=7),
            status=ReviewStatus.completed,
            findings="Document reviewed and found to be accurate and current",
            recommendations="No major changes required",
            requires_update=False,
            approved=True,
            legal_accuracy_rating=5,
            clarity_rating=4,
            completeness_rating=5
        )
        db.add(review)
        reviews_count += 1

    print(f"  Created {len(cycles)} review cycles")
    print(f"  Created {reviews_count} reviews")
    return cycles


async def seed_alerts(db: AsyncSession, owner: User, documents: list, requirements: list):
    """Seed compliance alerts."""
    print("Seeding compliance alerts...")

    alerts = []

    # Review overdue alerts
    for i, doc in enumerate(documents[:3]):
        alert = ComplianceAlert(
            title=f"Review Overdue: {doc.title}",
            message="Document review is overdue. Please schedule immediately.",
            severity=AlertSeverity.high if i < 2 else AlertSeverity.critical,
            alert_type="review_overdue",
            status=AlertStatus.active if i < 2 else AlertStatus.acknowledged,
            document_id=doc.id,
            due_date=date.today() - timedelta(days=10),
            action_required=f"Complete review for document {doc.document_number}",
            assigned_to_id=owner.id,
            acknowledged_by_id=owner.id if i >= 2 else None,
            acknowledged_at=datetime.now() if i >= 2 else None
        )
        db.add(alert)
        alerts.append(alert)

    # Compliance deadline alerts
    for i, req in enumerate(requirements[:5]):
        if req.deadline_date:
            alert = ComplianceAlert(
                title=f"Compliance Deadline: {req.title}",
                message=f"Compliance deadline approaching on {req.deadline_date}",
                severity=AlertSeverity.high,
                alert_type="compliance_deadline",
                status=AlertStatus.active,
                requirement_id=req.id,
                due_date=req.deadline_date,
                action_required=f"Ensure compliance with {req.requirement_code}",
                assigned_to_id=owner.id
            )
            db.add(alert)
            alerts.append(alert)

    # Non-compliant alerts
    for req in requirements:
        if req.compliance_status == ComplianceStatus.non_compliant:
            alert = ComplianceAlert(
                title=f"Non-Compliant: {req.title}",
                message="Requirement is currently non-compliant. Immediate action required.",
                severity=AlertSeverity.critical,
                alert_type="non_compliant",
                status=AlertStatus.active,
                requirement_id=req.id,
                due_date=date.today() + timedelta(days=7),
                action_required=f"Remediate non-compliance for {req.requirement_code}",
                assigned_to_id=owner.id
            )
            db.add(alert)
            alerts.append(alert)

    # Expiring document alerts
    for doc in documents:
        if doc.expiration_date and doc.expiration_date > date.today():
            days_until = (doc.expiration_date - date.today()).days
            if days_until <= 60:
                alert = ComplianceAlert(
                    title=f"Document Expiring: {doc.title}",
                    message=f"Document expires in {days_until} days",
                    severity=AlertSeverity.medium if days_until > 30 else AlertSeverity.high,
                    alert_type="expiring_document",
                    status=AlertStatus.active,
                    document_id=doc.id,
                    due_date=doc.expiration_date,
                    action_required=f"Review and renew document {doc.document_number}",
                    assigned_to_id=owner.id
                )
                db.add(alert)
                alerts.append(alert)

    # General informational alerts
    for i in range(5):
        alert = ComplianceAlert(
            title="System Update: Legal Compliance Module",
            message=f"Informational update {i+1} about compliance tracking",
            severity=AlertSeverity.info,
            alert_type="system_notification",
            status=AlertStatus.resolved if i < 2 else AlertStatus.active,
            action_required="Review notification",
            assigned_to_id=owner.id,
            resolved_by_id=owner.id if i < 2 else None,
            resolved_at=datetime.now() if i < 2 else None,
            resolution_notes="Acknowledged and filed" if i < 2 else None
        )
        db.add(alert)
        alerts.append(alert)

    print(f"  Created {len(alerts)} compliance alerts")
    return alerts


async def seed_regulatory_changes(db: AsyncSession, owner: User):
    """Seed regulatory changes."""
    print("Seeding regulatory changes...")

    changes_data = [
        {
            "title": "Updated ADA Accessibility Standards",
            "change_type": ChangeType.amendment,
            "description": "New accessibility standards for digital content",
            "jurisdiction": "Federal",
            "issuing_authority": "Department of Justice",
            "announcement_date": date.today() - timedelta(days=90),
            "effective_date": date.today() + timedelta(days=180),
            "impact_level": "High"
        },
        {
            "title": "State Privacy Law Amendment",
            "change_type": ChangeType.amendment,
            "description": "Amendments to state privacy law affecting patron data",
            "jurisdiction": "State",
            "issuing_authority": "State Legislature",
            "announcement_date": date.today() - timedelta(days=60),
            "effective_date": date.today() + timedelta(days=120),
            "compliance_deadline": date.today() + timedelta(days=150),
            "impact_level": "Critical"
        },
        {
            "title": "New Copyright Fair Use Guidance",
            "change_type": ChangeType.interpretation,
            "description": "Updated guidance on fair use for libraries",
            "jurisdiction": "Federal",
            "issuing_authority": "U.S. Copyright Office",
            "announcement_date": date.today() - timedelta(days=30),
            "impact_level": "Medium"
        }
    ]

    changes = []
    for change_data in changes_data:
        change = RegulatoryChange(
            title=change_data["title"],
            change_type=change_data["change_type"],
            description=change_data["description"],
            jurisdiction=change_data["jurisdiction"],
            issuing_authority=change_data["issuing_authority"],
            announcement_date=change_data["announcement_date"],
            effective_date=change_data.get("effective_date"),
            compliance_deadline=change_data.get("compliance_deadline"),
            impact_level=change_data["impact_level"],
            is_reviewed=False,
            created_by_id=owner.id
        )
        db.add(change)
        changes.append(change)

    print(f"  Created {len(changes)} regulatory changes")
    return changes


async def seed_dashboard_metrics(db: AsyncSession):
    """Seed dashboard metrics for the last 30 days."""
    print("Seeding dashboard metrics...")

    from app.services.legal_compliance_service import LegalComplianceService

    # Generate metrics for last 30 days
    for days_ago in range(30, 0, -1):
        metric_date = date.today() - timedelta(days=days_ago)
        metrics_data = await LegalComplianceService.calculate_dashboard_metrics(db, metric_date)

        metric = ComplianceDashboardMetric(
            metric_date=metric_date,
            metric_type="daily",
            **metrics_data
        )
        db.add(metric)

    print("  Created 30 days of dashboard metrics")


async def verify_seed_data(db: AsyncSession):
    """Verify all seed data was created."""
    print("\n=== Verifying Seed Data ===")

    # Count documents
    result = await db.execute(select(func.count(LegalDocument.id)))
    doc_count = result.scalar()
    print(f"Legal Documents: {doc_count}")

    # Count versions
    result = await db.execute(select(func.count(DocumentVersion.id)))
    version_count = result.scalar()
    print(f"Document Versions: {version_count}")

    # Count requirements
    result = await db.execute(select(func.count(LegalComplianceRequirement.id)))
    req_count = result.scalar()
    print(f"Compliance Requirements: {req_count}")

    # Count links
    result = await db.execute(select(func.count(ComplianceDocumentLink.id)))
    link_count = result.scalar()
    print(f"Document-Requirement Links: {link_count}")

    # Count checklist items
    result = await db.execute(select(func.count(ComplianceChecklistItem.id)))
    checklist_count = result.scalar()
    print(f"Checklist Items: {checklist_count}")

    # Count review cycles
    result = await db.execute(select(func.count(DocumentReviewCycle.id)))
    cycle_count = result.scalar()
    print(f"Review Cycles: {cycle_count}")

    # Count reviews
    result = await db.execute(select(func.count(DocumentReview.id)))
    review_count = result.scalar()
    print(f"Document Reviews: {review_count}")

    # Count alerts
    result = await db.execute(select(func.count(ComplianceAlert.id)))
    alert_count = result.scalar()
    print(f"Compliance Alerts: {alert_count}")

    # Count regulatory changes
    result = await db.execute(select(func.count(RegulatoryChange.id)))
    change_count = result.scalar()
    print(f"Regulatory Changes: {change_count}")

    # Count dashboard metrics
    result = await db.execute(select(func.count(ComplianceDashboardMetric.id)))
    metric_count = result.scalar()
    print(f"Dashboard Metrics: {metric_count}")

    print("\n=== Verification Complete ===")

    return {
        "documents": doc_count,
        "versions": version_count,
        "requirements": req_count,
        "links": link_count,
        "checklist_items": checklist_count,
        "review_cycles": cycle_count,
        "reviews": review_count,
        "alerts": alert_count,
        "regulatory_changes": change_count,
        "dashboard_metrics": metric_count
    }


async def main():
    """Main seeding function."""
    print("=" * 60)
    print("Legal Compliance Module - Seed Data Script")
    print("=" * 60)

    async with async_session_maker() as db:
        try:
            # Get or create staff user
            owner = await get_staff_user(db)
            print(f"Using staff user: {owner.email}\n")

            # Seed all data
            documents = await seed_legal_documents(db, owner)
            requirements = await seed_compliance_requirements(db, owner, documents)
            _ = await seed_review_cycles(db, owner, documents)
            _ = await seed_alerts(db, owner, documents, requirements)
            _ = await seed_regulatory_changes(db, owner)
            await seed_dashboard_metrics(db)

            # Commit all changes
            await db.commit()
            print("\n✓ All data committed to database")

            # Verify
            _ = await verify_seed_data(db)

            print("\n" + "=" * 60)
            print("✓ Legal Compliance Seeding Complete!")
            print("=" * 60)

        except Exception as e:
            print(f"\n✗ Error during seeding: {e}")
            await db.rollback()
            raise


if __name__ == "__main__":
    asyncio.run(main())
