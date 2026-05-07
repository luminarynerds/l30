#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Seed Staff Safety System Data

Loads initial policies, resources, and configurations for the staff safety system.
Must be run after database migration.

Usage:
    python scripts/seed_staff_safety.py
"""

import asyncio
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

from app.core.config import get_settings
from app.models.staff_safety import (
    RetaliationPreventionPolicy,
    StaffSupportResource,
    DataRetentionPolicy
)

settings = get_settings()


async def seed_retaliation_policies(db: AsyncSession):
    """Seed retaliation prevention policies."""
    print("Loading retaliation prevention policies...")

    policies = [
        {
            "name": "No-Retaliation Policy",
            "description": """
                All staff members are protected from retaliation, adverse employment action,
                or negative consequences for:
                - Activating panic alerts for genuine safety concerns
                - Filing incident reports in good faith
                - Providing witness information
                - Requesting support or protection measures
                - Working with union representatives
                - Participating in safety investigations

                Any adverse employment action taken within 90 days of these protected activities
                is presumed to be retaliatory unless proven otherwise by management through
                clear and convincing evidence of an independent, legitimate business reason.
                """,
            "policy_type": "no_retaliation",
            "is_active": True,
            "key_provisions": [
                "Complete protection from termination or discipline",
                "No reduction in hours, pay, or benefits",
                "No shift or location changes as punishment",
                "No exclusion from opportunities or assignments",
                "No harassment or intimidation",
                "90-day presumption of retaliation",
                "Burden on management to prove independent reason",
                "Violations result in termination"
            ],
            "applicable_to_roles": ["STAFF", "ADMIN", "DIRECTOR"],
            "violation_consequences": "Disciplinary action up to and including termination",
            "union_agreement_reference": "CBA § 8.2"
        },
        {
            "name": "Good-Faith Report Protection",
            "description": """
                Staff members are protected for filing incident reports or providing information
                in good faith. Good faith means the staff member reasonably believed at the time
                of reporting that the information was true and reported with sincere intention.

                No punishment, discipline, or negative consequences for:
                - Reports later found to be unfounded
                - Information based on misunderstanding
                - Reports unable to be substantiated
                - Good faith mistakes or errors

                The only exception is if investigation shows the staff member knowingly provided
                false information with intent to harm (high burden of proof, union involvement required).

                Good-faith reports remain on file but cannot be used against staff for promotion,
                advancement, raises, or evaluations.
                """,
            "policy_type": "good_faith_protection",
            "is_active": True,
            "key_provisions": [
                "No discipline for unfounded reports",
                "No punishment for honest mistakes",
                "No impact on employment decisions",
                "Good faith presumption applies",
                "High burden to prove bad faith",
                "Union involved in any discipline",
                "Separate from personnel file"
            ],
            "applicable_to_roles": ["STAFF", "ADMIN", "DIRECTOR"],
            "violation_consequences": "Disciplinary action up to and including termination",
            "union_agreement_reference": "CBA § 8.3"
        },
        {
            "name": "Confidentiality and Access Restrictions",
            "description": """
                All panic alerts and incident reports are confidential documents.

                Access is strictly limited to:
                - The staff member (can always view their own)
                - Responding/management personnel with legitimate need-to-know
                - Union representatives (with staff permission)
                - Investigation personnel during active investigation

                Every access is logged for audit trail. Unauthorized access triggers investigation
                and is grounds for termination.

                Information cannot be:
                - Shared with patrons
                - Discussed in public meetings
                - Disclosed to other staff without authorization
                - Used to profile or target staff
                - Referenced in public records without consent
                """,
            "policy_type": "confidentiality",
            "is_active": True,
            "key_provisions": [
                "Panic alerts marked as confidential in system",
                "Incident reports limited access only",
                "All access logged and auditable",
                "Unauthorized access triggers investigation",
                "Staff can review access log",
                "Patron access prohibited",
                "Public disclosure prohibited without consent",
                "Violation results in termination"
            ],
            "applicable_to_roles": ["ADMIN", "DIRECTOR"],
            "violation_consequences": "Investigation and termination for unauthorized access",
            "union_agreement_reference": "CBA § 8.4"
        },
        {
            "name": "Data Retention and Deletion Policy",
            "description": """
                Panic alerts and incident reports are retained for 3 years from date of occurrence.

                Retention period covers:
                - Statute of limitations for labor law claims (2 years)
                - Plus buffer for investigation and union review
                - Allows pattern analysis for systemic improvement

                After 3 years, records are soft-deleted (marked deleted, not searchable)
                After 6 months of soft-delete, records are hard-deleted (permanently removed)
                Deletion is automatic via scheduled job unless legal hold is active

                Exceptions extend retention if:
                - Litigation is filed or threatened
                - Union requests preservation
                - Government investigation is active

                Staff can request early deletion with union approval.
                """,
            "policy_type": "data_retention",
            "is_active": True,
            "key_provisions": [
                "3-year retention period",
                "2-year statute of limitations + buffer",
                "Allows pattern analysis for improvement",
                "Automatic soft-deletion after 3 years",
                "Automatic hard-deletion after 6 months",
                "Legal holds extend retention indefinitely",
                "Staff can request early deletion",
                "Certificates of destruction maintained"
            ],
            "applicable_to_roles": ["ADMIN", "DIRECTOR"],
            "violation_consequences": "Data retention violation investigation",
            "union_agreement_reference": "CBA § 8.5"
        }
    ]

    for policy_data in policies:
        # Check if policy already exists
        from sqlalchemy import select
        result = await db.execute(
            select(RetaliationPreventionPolicy).where(
                RetaliationPreventionPolicy.name == policy_data["name"]
            )
        )
        existing = result.scalar_one_or_none()

        if existing:
            print(f"  ✓ {policy_data['name']} (already exists)")
            continue

        policy = RetaliationPreventionPolicy(
            name=policy_data["name"],
            description=policy_data["description"],
            policy_type=policy_data["policy_type"],
            effective_date=datetime.now(timezone.utc),
            is_active=policy_data["is_active"],
            key_provisions=policy_data["key_provisions"],
            applicable_to_roles=policy_data["applicable_to_roles"],
            violation_consequences=policy_data["violation_consequences"],
            union_agreement_reference=policy_data["union_agreement_reference"]
        )
        db.add(policy)
        print(f"  + {policy_data['name']}")

    await db.commit()
    print("✓ Retaliation prevention policies loaded\n")


async def seed_support_resources(db: AsyncSession):
    """Seed staff support resources."""
    print("Loading support resources...")

    resources = [
        {
            "name": "Employee Assistance Program (EAP)",
            "description": "Confidential counseling and support services for personal or work-related issues. 24/7 crisis support and up to 6 free sessions per incident.",
            "resource_type": "mental_health",
            "phone": "1-800-XXX-XXXX",
            "website": "https://eap.provider.com",
            "is_available_24_7": True,
            "is_anonymous": True
        },
        {
            "name": "Union Legal Services",
            "description": "Free legal consultation and representation through union. Covers workplace issues, grievances, and labor law matters.",
            "resource_type": "legal",
            "phone": "[Union Legal Number]",
            "email": "legal@union.org",
            "is_available_24_7": True,
            "is_union_resource": True,
            "is_anonymous": False
        },
        {
            "name": "Crisis Hotline",
            "description": "24/7 confidential crisis support. Trained counselors available for immediate mental health, safety, or wellness concerns.",
            "resource_type": "crisis",
            "phone": "1-800-XXX-YYYY",
            "text_number": "TEXT HOME to 741741",
            "is_available_24_7": True,
            "is_anonymous": True
        },
        {
            "name": "Union Advocacy and Support",
            "description": "Union representatives available to assist with workplace issues, grievances, and protection from retaliation.",
            "resource_type": "union",
            "phone": "[Union Number]",
            "email": "support@union.org",
            "hours": "Monday-Friday 8am-6pm, Emergency: 24/7",
            "is_union_resource": True,
            "is_anonymous": False
        },
        {
            "name": "HR Department Support",
            "description": "Internal HR team available to discuss policies, accommodations, and support measures.",
            "resource_type": "internal",
            "email": "hr@library.org",
            "phone": "[HR Number]",
            "hours": "Monday-Friday 8am-5pm",
            "is_anonymous": False
        },
        {
            "name": "Safety and Incident Reporting",
            "description": "Report safety concerns, hazards, or incidents. Resources for emergency response and incident investigation support.",
            "resource_type": "safety",
            "phone": "911 (Emergency), [Non-Emergency Police Number]",
            "hours": "24/7 Emergency",
            "is_available_24_7": True,
            "is_anonymous": False
        },
        {
            "name": "Library Administration",
            "description": "Director and administration team available to address escalated safety concerns and implement protection measures.",
            "resource_type": "internal",
            "phone": "[Director Line]",
            "email": "director@library.org",
            "hours": "Monday-Friday 9am-5pm",
            "is_anonymous": False
        }
    ]

    for resource_data in resources:
        # Check if resource already exists
        from sqlalchemy import select
        result = await db.execute(
            select(StaffSupportResource).where(
                StaffSupportResource.name == resource_data["name"]
            )
        )
        existing = result.scalar_one_or_none()

        if existing:
            print(f"  ✓ {resource_data['name']} (already exists)")
            continue

        resource = StaffSupportResource(
            name=resource_data["name"],
            description=resource_data["description"],
            resource_type=resource_data["resource_type"],
            phone=resource_data.get("phone"),
            email=resource_data.get("email"),
            website=resource_data.get("website"),
            text_number=resource_data.get("text_number"),
            hours=resource_data.get("hours"),
            is_available_24_7=resource_data.get("is_available_24_7", False),
            is_anonymous=resource_data.get("is_anonymous", False),
            is_union_resource=resource_data.get("is_union_resource", False),
            is_active=True
        )
        db.add(resource)
        print(f"  + {resource_data['name']}")

    await db.commit()
    print("✓ Support resources loaded\n")


async def seed_data_retention_policies(db: AsyncSession):
    """Seed data retention policies."""
    print("Loading data retention policies...")

    policies = [
        {
            "name": "Panic Alert Retention Policy",
            "description": "Panic alerts are retained for 3 years to allow investigation of potential retaliation and pattern analysis for systemic improvement.",
            "data_type": "panic_alerts",
            "retention_years": 3,
            "retention_description": "3 years from activation date. Covers statute of limitations and investigation period.",
            "deletion_method": "soft_delete",
            "has_legal_hold_exception": True,
            "has_union_agreement_exception": True,
            "is_active": True
        },
        {
            "name": "Incident Report Retention Policy",
            "description": "Incident reports are retained for 3 years to prevent retaliation and enable pattern analysis for systemic improvement.",
            "data_type": "incident_reports",
            "retention_years": 3,
            "retention_description": "3 years from incident date. Covers statute of limitations and investigation period.",
            "deletion_method": "soft_delete",
            "has_legal_hold_exception": True,
            "has_union_agreement_exception": True,
            "is_active": True
        },
        {
            "name": "Access Audit Trail Retention Policy",
            "description": "Audit trails of who accessed incident reports and alerts are retained for 3 years for accountability and oversight.",
            "data_type": "access_logs",
            "retention_years": 3,
            "retention_description": "3 years from access date. Ensures accountability for data access.",
            "deletion_method": "soft_delete",
            "has_legal_hold_exception": True,
            "is_active": True
        },
        {
            "name": "Anonymous Pattern Retention Policy",
            "description": "Anonymous incident patterns are retained indefinitely as they contain no identifying information and are needed for ongoing systemic improvement.",
            "data_type": "anonymous_patterns",
            "retention_years": 999,  # Indefinite
            "retention_description": "Retained indefinitely. No identifying information.",
            "deletion_method": "soft_delete",
            "has_legal_hold_exception": False,
            "has_union_agreement_exception": False,
            "is_active": True
        }
    ]

    for policy_data in policies:
        # Check if policy already exists
        from sqlalchemy import select
        result = await db.execute(
            select(DataRetentionPolicy).where(
                DataRetentionPolicy.name == policy_data["name"]
            )
        )
        existing = result.scalar_one_or_none()

        if existing:
            print(f"  ✓ {policy_data['name']} (already exists)")
            continue

        policy = DataRetentionPolicy(
            name=policy_data["name"],
            description=policy_data["description"],
            data_type=policy_data["data_type"],
            retention_years=policy_data["retention_years"],
            retention_description=policy_data["retention_description"],
            deletion_method=policy_data["deletion_method"],
            has_legal_hold_exception=policy_data["has_legal_hold_exception"],
            has_union_agreement_exception=policy_data["has_union_agreement_exception"],
            effective_date=datetime.now(timezone.utc),
            is_active=policy_data["is_active"]
        )
        db.add(policy)
        print(f"  + {policy_data['name']}")

    await db.commit()
    print("✓ Data retention policies loaded\n")


async def main():
    """Main seeding function."""
    print("\n" + "="*60)
    print("STAFF SAFETY SYSTEM SEED DATA")
    print("="*60 + "\n")

    # Create async engine
    engine = create_async_engine(
        settings.database_url,
        echo=False
    )

    # Create session factory
    async_session = sessionmaker(
        engine, class_=AsyncSession, expire_on_commit=False
    )

    async with async_session() as db:
        try:
            # Load all seed data
            await seed_retaliation_policies(db)
            await seed_support_resources(db)
            await seed_data_retention_policies(db)

            print("="*60)
            print("✓ STAFF SAFETY SYSTEM SEED DATA LOADED SUCCESSFULLY")
            print("="*60)
            print("\nThe following are now available to staff:")
            print("  • Panic button system")
            print("  • Incident reporting with good-faith protection")
            print("  • No-retaliation policies")
            print("  • 24/7 support resources")
            print("  • Data confidentiality and retention policies")
            print("  • Anonymous reporting for patterns")
            print("  • Union notification automation")
            print("\nStaff can now trust the system to protect them.\n")

        except Exception as e:
            print(f"\n✗ ERROR: {e}")
            raise
        finally:
            await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
