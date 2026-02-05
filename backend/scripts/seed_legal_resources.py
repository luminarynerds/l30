#!/usr/bin/env python3
"""
Seed script for Legal Resources featuring LA County resources.

This script populates:
- Legal topics (family, housing, etc.)
- LA County Law Library as a provider
- LASC (LA Superior Court) common forms
- Legal guides
- Legal clinics
"""
import asyncio
import sys
from pathlib import Path

# Add parent directory to path for imports
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.core.database import AsyncSessionLocal
from app.models.legal import (
    LegalTopic, LegalForm, LegalGuide, LegalServiceProvider,
    LegalClinic, CourtLocation, FormDifficulty, FormStatus,
    GuideReadingLevel, ProviderType, ClinicStatus, CourtType
)
from app.models.user import User
from datetime import date, datetime, timedelta


async def get_or_create_admin_user(db: AsyncSession) -> User:
    """Get or create admin user for created_by references."""
    result = await db.execute(
        select(User).where(User.email == "admin@lsc.org").limit(1)
    )
    admin = result.scalar_one_or_none()

    if not admin:
        # Try to get any admin user
        result = await db.execute(
            select(User).where(User.role == "ADMIN").limit(1)
        )
        admin = result.scalar_one_or_none()

    if not admin:
        # Try to get super admin user
        result = await db.execute(
            select(User).where(User.role == "SUPER_ADMIN").limit(1)
        )
        admin = result.scalar_one_or_none()

    return admin


async def seed_legal_topics(db: AsyncSession, admin_id: int) -> dict:
    """Create legal topics taxonomy."""
    print("Seeding legal topics...")

    topics_data = [
        {
            "name": "Family Law",
            "slug": "family",
            "description": "Divorce, custody, child support, domestic violence restraining orders, adoption, guardianship",
            "icon": "heart",
            "color": "#E91E63",
            "is_featured": True,
            "keywords": ["divorce", "custody", "child support", "restraining order", "domestic violence", "adoption"],
        },
        {
            "name": "Housing & Eviction",
            "slug": "housing",
            "description": "Eviction defense, unlawful detainer, tenant rights, habitability issues, security deposits",
            "icon": "home",
            "color": "#2196F3",
            "is_featured": True,
            "keywords": ["eviction", "unlawful detainer", "tenant", "landlord", "rent", "security deposit"],
        },
        {
            "name": "Employment",
            "slug": "employment",
            "description": "Wrongful termination, wage claims, discrimination, workplace harassment, unemployment benefits",
            "icon": "briefcase",
            "color": "#4CAF50",
            "keywords": ["employment", "wrongful termination", "wage", "discrimination", "harassment"],
        },
        {
            "name": "Consumer & Debt",
            "slug": "consumer",
            "description": "Debt collection, bankruptcy, small claims, consumer protection, credit repair",
            "icon": "credit-card",
            "color": "#FF9800",
            "keywords": ["debt", "bankruptcy", "small claims", "consumer", "collection"],
        },
        {
            "name": "Immigration",
            "slug": "immigration",
            "description": "Green cards, citizenship, DACA, asylum, deportation defense",
            "icon": "globe",
            "color": "#9C27B0",
            "keywords": ["immigration", "citizenship", "daca", "asylum", "deportation", "visa"],
        },
        {
            "name": "Name Change",
            "slug": "name-change",
            "description": "Adult name change, minor name change, gender marker change",
            "icon": "user",
            "color": "#00BCD4",
            "keywords": ["name change", "gender marker", "legal name"],
        },
        {
            "name": "Small Claims",
            "slug": "small-claims",
            "description": "File a small claims case, defend a small claims case, collect a judgment",
            "icon": "gavel",
            "color": "#795548",
            "keywords": ["small claims", "sue", "judgment", "dispute"],
        },
    ]

    topic_map = {}
    for topic_data in topics_data:
        # Check if topic already exists
        result = await db.execute(
            select(LegalTopic).where(LegalTopic.slug == topic_data["slug"])
        )
        existing = result.scalar_one_or_none()

        if not existing:
            topic = LegalTopic(
                **topic_data,
                created_by_id=admin_id,
                is_active=True
            )
            db.add(topic)
            await db.flush()
            topic_map[topic_data["slug"]] = topic.id
            print(f"  Created topic: {topic_data['name']}")
        else:
            topic_map[topic_data["slug"]] = existing.id
            print(f"  Topic already exists: {topic_data['name']}")

    await db.commit()
    return topic_map


async def seed_la_county_providers(db: AsyncSession, topic_map: dict, admin_id: int):
    """Create LA County legal service providers."""
    print("Seeding LA County legal service providers...")

    providers_data = [
        {
            "name": "Los Angeles County Law Library",
            "slug": "la-county-law-library",
            "provider_type": ProviderType.court_self_help,
            "description": "The LA County Law Library provides free access to legal research materials, "
                          "self-help resources, and research assistance. With locations throughout LA County, "
                          "the library serves self-represented litigants, attorneys, and the public.",
            "services": [
                {
                    "service": "Legal Research Assistance",
                    "description": "Reference librarians help locate legal materials and research strategies"
                },
                {
                    "service": "Self-Help Forms",
                    "description": "Access to California Judicial Council forms and local court forms"
                },
                {
                    "service": "Online Resources",
                    "description": "Free access to legal databases and research tools"
                },
                {
                    "service": "How-To Guides",
                    "description": "Step-by-step guides for common legal procedures"
                }
            ],
            "eligibility_criteria": "Free and open to the public. No library card or residency requirement.",
            "phone": "213-785-2529",
            "email": "lawlibrary@lalawlibrary.org",
            "website": "https://lalawlibrary.org/",
            "address_line1": "301 W 1st Street",
            "city": "Los Angeles",
            "state": "CA",
            "zip_code": "90012",
            "hours": {
                "monday": {"open": "08:30", "close": "17:00"},
                "tuesday": {"open": "08:30", "close": "17:00"},
                "wednesday": {"open": "08:30", "close": "17:00"},
                "thursday": {"open": "08:30", "close": "17:00"},
                "friday": {"open": "08:30", "close": "17:00"},
                "saturday": {"open": "10:00", "close": "17:00"},
            },
            "hours_notes": "Main library hours. Branch locations may vary. Holiday closures apply.",
            "languages_spoken": ["English", "Spanish"],
            "accepts_walkins": True,
            "appointment_required": False,
            "wheelchair_accessible": True,
            "virtual_services": True,
            "specializations": ["Self-Help Resources", "Legal Research", "Forms Assistance"],
            "is_active": True,
            "is_verified": True,
        },
        {
            "name": "Legal Aid Foundation of Los Angeles (LAFLA)",
            "slug": "lafla",
            "provider_type": ProviderType.legal_aid,
            "description": "Free civil legal services for low-income residents of Los Angeles County.",
            "services": [
                {"service": "Housing Law", "description": "Eviction defense and habitability issues"},
                {"service": "Family Law", "description": "Domestic violence, divorce, custody"},
                {"service": "Consumer Law", "description": "Debt collection defense"},
            ],
            "eligibility_criteria": "Must meet income guidelines (generally at or below 125% of federal poverty level)",
            "income_limit_percentage": 125,
            "phone": "800-399-4529",
            "website": "https://lafla.org/",
            "address_line1": "1102 S Crenshaw Blvd",
            "city": "Los Angeles",
            "state": "CA",
            "zip_code": "90019",
            "languages_spoken": ["English", "Spanish", "Korean", "Vietnamese", "Tagalog"],
            "accepts_walkins": False,
            "appointment_required": True,
            "wheelchair_accessible": True,
            "virtual_services": True,
            "special_populations": ["Domestic Violence Survivors", "Seniors", "Veterans"],
            "is_active": True,
            "is_verified": True,
        },
        {
            "name": "Neighborhood Legal Services of Los Angeles County",
            "slug": "nlsla",
            "provider_type": ProviderType.legal_aid,
            "description": "Free legal services for low-income residents in housing, consumer, and public benefits matters.",
            "services": [
                {"service": "Housing", "description": "Eviction defense and tenant rights"},
                {"service": "Consumer Rights", "description": "Debt and consumer protection"},
                {"service": "Public Benefits", "description": "SSI, SSDI, CalWORKs appeals"},
            ],
            "eligibility_criteria": "Low-income residents of LA County",
            "income_limit_percentage": 125,
            "phone": "800-433-6251",
            "website": "https://nlsla.org/",
            "address_line1": "13327 Van Nuys Blvd",
            "city": "Pacoima",
            "state": "CA",
            "zip_code": "91331",
            "languages_spoken": ["English", "Spanish", "Armenian"],
            "accepts_walkins": True,
            "appointment_required": False,
            "wheelchair_accessible": True,
            "virtual_services": True,
            "is_active": True,
            "is_verified": True,
        },
    ]

    for provider_data in providers_data:
        # Check if provider exists
        result = await db.execute(
            select(LegalServiceProvider).where(
                LegalServiceProvider.slug == provider_data["slug"]
            )
        )
        existing = result.scalar_one_or_none()

        if not existing:
            provider = LegalServiceProvider(
                **provider_data,
                created_by_id=admin_id,
                verified_at=datetime.utcnow()
            )
            db.add(provider)
            print(f"  Created provider: {provider_data['name']}")
        else:
            print(f"  Provider already exists: {provider_data['name']}")

    await db.commit()


async def seed_lasc_forms(db: AsyncSession, topic_map: dict, admin_id: int):
    """Create LASC (LA Superior Court) common forms."""
    print("Seeding LASC common forms...")

    forms_data = [
        {
            "title": "Petition for Dissolution (Divorce) of Marriage",
            "form_number": "FL-100",
            "plain_language_title": "Divorce Petition",
            "topic_id": topic_map.get("family"),
            "jurisdiction": "California",
            "jurisdiction_code": "CA",
            "court_type": "Superior Court",
            "description": "This form starts the legal process of ending your marriage or domestic partnership.",
            "when_to_use": "Use this form when you want to file for divorce or legal separation in California.",
            "who_should_use": "Either spouse/partner who wants to end the marriage or domestic partnership",
            "form_url": "https://www.courts.ca.gov/documents/fl100.pdf",
            "instructions_url": "https://www.courts.ca.gov/1282.htm",
            "difficulty_level": FormDifficulty.complex,
            "estimated_completion_time": 60,
            "filing_fee": 435.00,
            "status": FormStatus.active,
            "languages_available": ["English", "Spanish", "Chinese", "Korean", "Vietnamese"],
            "fillable_pdf": True,
            "page_count": 2,
        },
        {
            "title": "Response to Petition for Dissolution",
            "form_number": "FL-120",
            "plain_language_title": "Divorce Response",
            "topic_id": topic_map.get("family"),
            "jurisdiction": "California",
            "jurisdiction_code": "CA",
            "court_type": "Superior Court",
            "description": "This form is your official response to a divorce or legal separation petition.",
            "when_to_use": "Use this form when your spouse has filed for divorce and you've been served with papers.",
            "who_should_use": "The person who was served with divorce papers (the Respondent)",
            "form_url": "https://www.courts.ca.gov/documents/fl120.pdf",
            "instructions_url": "https://www.courts.ca.gov/1282.htm",
            "difficulty_level": FormDifficulty.complex,
            "estimated_completion_time": 45,
            "filing_fee": 435.00,
            "status": FormStatus.active,
            "languages_available": ["English", "Spanish", "Chinese", "Korean", "Vietnamese"],
            "fillable_pdf": True,
            "page_count": 2,
        },
        {
            "title": "Request for Domestic Violence Restraining Order",
            "form_number": "DV-100",
            "plain_language_title": "Domestic Violence Restraining Order Request",
            "topic_id": topic_map.get("family"),
            "jurisdiction": "California",
            "jurisdiction_code": "CA",
            "court_type": "Superior Court",
            "description": "Request court protection from abuse by a spouse, partner, or family member.",
            "when_to_use": "Use when you need legal protection from domestic violence, abuse, or threats.",
            "who_should_use": "Anyone experiencing abuse from a spouse, partner, or close family member",
            "form_url": "https://www.courts.ca.gov/documents/dv100.pdf",
            "instructions_url": "https://www.courts.ca.gov/1260.htm",
            "difficulty_level": FormDifficulty.moderate,
            "estimated_completion_time": 30,
            "filing_fee": 0.00,
            "status": FormStatus.active,
            "languages_available": ["English", "Spanish", "Chinese", "Korean", "Vietnamese", "Tagalog"],
            "fillable_pdf": True,
            "page_count": 6,
        },
        {
            "title": "Complaint - Unlawful Detainer (Eviction)",
            "form_number": "UD-100",
            "plain_language_title": "Eviction Answer",
            "topic_id": topic_map.get("housing"),
            "jurisdiction": "California",
            "jurisdiction_code": "CA",
            "court_type": "Superior Court",
            "description": "This is the form landlords use to start an eviction case.",
            "when_to_use": "You'll receive this if your landlord is trying to evict you. You need to respond within 5 days.",
            "who_should_use": "Tenants who have been served with an eviction lawsuit",
            "form_url": "https://www.courts.ca.gov/documents/ud100.pdf",
            "instructions_url": "https://selfhelp.courts.ca.gov/eviction",
            "difficulty_level": FormDifficulty.complex,
            "estimated_completion_time": 40,
            "filing_fee": 225.00,
            "status": FormStatus.active,
            "languages_available": ["English", "Spanish"],
            "fillable_pdf": True,
            "page_count": 2,
        },
        {
            "title": "Answer - Unlawful Detainer",
            "form_number": "UD-105",
            "plain_language_title": "Eviction Response",
            "topic_id": topic_map.get("housing"),
            "jurisdiction": "California",
            "jurisdiction_code": "CA",
            "court_type": "Superior Court",
            "description": "Your response to an eviction lawsuit. Must be filed within 5 calendar days.",
            "when_to_use": "Use this form to respond to an eviction (unlawful detainer) lawsuit.",
            "who_should_use": "Tenants defending against eviction",
            "form_url": "https://www.courts.ca.gov/documents/ud105.pdf",
            "instructions_url": "https://selfhelp.courts.ca.gov/eviction/file-answer",
            "difficulty_level": FormDifficulty.complex,
            "estimated_completion_time": 45,
            "filing_fee": 0.00,
            "status": FormStatus.active,
            "languages_available": ["English", "Spanish"],
            "fillable_pdf": True,
            "page_count": 2,
        },
        {
            "title": "Small Claims Plaintiff's Claim",
            "form_number": "SC-100",
            "plain_language_title": "Sue in Small Claims Court",
            "topic_id": topic_map.get("small-claims"),
            "jurisdiction": "California",
            "jurisdiction_code": "CA",
            "court_type": "Small Claims",
            "description": "Start a small claims case to collect money owed to you (up to $10,000).",
            "when_to_use": "Use when someone owes you $10,000 or less and won't pay.",
            "who_should_use": "Anyone suing for $10,000 or less",
            "form_url": "https://www.courts.ca.gov/documents/sc100.pdf",
            "instructions_url": "https://www.courts.ca.gov/selfhelp-smallclaims.htm",
            "difficulty_level": FormDifficulty.moderate,
            "estimated_completion_time": 20,
            "filing_fee": 75.00,
            "status": FormStatus.active,
            "languages_available": ["English", "Spanish", "Chinese"],
            "fillable_pdf": True,
            "page_count": 1,
        },
        {
            "title": "Small Claims Defendant's Claim",
            "form_number": "SC-120",
            "plain_language_title": "Respond to Small Claims",
            "topic_id": topic_map.get("small-claims"),
            "jurisdiction": "California",
            "jurisdiction_code": "CA",
            "court_type": "Small Claims",
            "description": "File a counterclaim against the person suing you in small claims court.",
            "when_to_use": "Use if you've been sued in small claims and you want to sue them back.",
            "who_should_use": "Small claims defendants filing a counterclaim",
            "form_url": "https://www.courts.ca.gov/documents/sc120.pdf",
            "instructions_url": "https://www.courts.ca.gov/selfhelp-smallclaims.htm",
            "difficulty_level": FormDifficulty.moderate,
            "estimated_completion_time": 20,
            "filing_fee": 0.00,
            "status": FormStatus.active,
            "languages_available": ["English", "Spanish", "Chinese"],
            "fillable_pdf": True,
            "page_count": 1,
        },
        {
            "title": "Petition for Change of Name",
            "form_number": "NC-100",
            "plain_language_title": "Name Change Petition",
            "topic_id": topic_map.get("name-change"),
            "jurisdiction": "California",
            "jurisdiction_code": "CA",
            "court_type": "Superior Court",
            "description": "Petition the court to legally change your name.",
            "when_to_use": "Use when you want to change your legal name (adult or child).",
            "who_should_use": "Adults changing their own name, or parents changing a child's name",
            "form_url": "https://www.courts.ca.gov/documents/nc100.pdf",
            "instructions_url": "https://www.courts.ca.gov/selfhelp-namechange.htm",
            "difficulty_level": FormDifficulty.moderate,
            "estimated_completion_time": 25,
            "filing_fee": 435.00,
            "status": FormStatus.active,
            "languages_available": ["English", "Spanish"],
            "fillable_pdf": True,
            "page_count": 2,
        },
        {
            "title": "Fee Waiver Request",
            "form_number": "FW-001",
            "plain_language_title": "Request to Waive Court Fees",
            "topic_id": None,
            "jurisdiction": "California",
            "jurisdiction_code": "CA",
            "court_type": "All Courts",
            "description": "Request that the court waive your filing fees if you can't afford them.",
            "when_to_use": "Use when you can't afford court filing fees and meet income guidelines.",
            "who_should_use": "Anyone who can't afford court fees (receives public benefits or low income)",
            "form_url": "https://www.courts.ca.gov/documents/fw001.pdf",
            "instructions_url": "https://www.courts.ca.gov/selfhelp-feewaiver.htm",
            "difficulty_level": FormDifficulty.moderate,
            "estimated_completion_time": 30,
            "filing_fee": 0.00,
            "status": FormStatus.active,
            "languages_available": ["English", "Spanish", "Chinese", "Korean", "Vietnamese"],
            "fillable_pdf": True,
            "page_count": 5,
        },
    ]

    for form_data in forms_data:
        # Check if form exists
        result = await db.execute(
            select(LegalForm).where(LegalForm.form_number == form_data["form_number"])
        )
        existing = result.scalar_one_or_none()

        if not existing:
            form = LegalForm(
                **form_data,
                created_by_id=admin_id,
                effective_date=date.today(),
                last_updated=date.today(),
            )
            db.add(form)
            print(f"  Created form: {form_data['form_number']} - {form_data['plain_language_title']}")
        else:
            print(f"  Form already exists: {form_data['form_number']}")

    await db.commit()


async def seed_legal_guides(db: AsyncSession, topic_map: dict, admin_id: int):
    """Create helpful legal guides."""
    print("Seeding legal guides...")

    guides_data = [
        {
            "title": "How to File for Divorce in California",
            "slug": "how-to-file-divorce-california",
            "topic_id": topic_map.get("family"),
            "summary": "Step-by-step guide to filing for divorce in California, including required forms, fees, and timeline.",
            "content": """
# How to File for Divorce in California

## Overview
Filing for divorce in California is a legal process that typically takes at least 6 months. This guide walks you through the basic steps.

## Step 1: Determine Eligibility
- You or your spouse must have lived in California for at least 6 months
- You must have lived in the county where you're filing for at least 3 months

## Step 2: Gather Information
Before filing, collect:
- Marriage certificate
- Financial documents (bank statements, pay stubs, tax returns)
- List of all assets and debts
- Information about children (if applicable)

## Step 3: Complete the Forms
Required forms:
- FL-100: Petition for Dissolution
- FL-110: Summons
- FL-160: Property Declaration (if applicable)

## Step 4: File with the Court
- File at your county's Superior Court
- Pay filing fee ($435) or request fee waiver (FW-001)
- Get copies of filed documents

## Step 5: Serve Your Spouse
- Have someone over 18 (not you) serve your spouse
- Complete proof of service form

## Step 6: Wait for Response
- Spouse has 30 days to respond
- If no response, you may get a default judgment

## Timeline
The entire process takes at least 6 months from the date of service.
""",
            "reading_level": GuideReadingLevel.high_school,
            "is_published": True,
            "is_featured": True,
        },
        {
            "title": "Defending Against an Eviction",
            "slug": "defending-eviction",
            "topic_id": topic_map.get("housing"),
            "summary": "Your rights as a tenant facing eviction and how to respond to an unlawful detainer lawsuit.",
            "content": """
# Defending Against an Eviction

## You Have Rights
If you've received an eviction notice, don't panic. You have legal rights and options.

## Types of Eviction Notices
1. **3-Day Notice to Pay or Quit** - For unpaid rent
2. **3-Day Notice to Cure or Quit** - For lease violations
3. **30/60/90-Day Notice** - To end month-to-month tenancy

## Timeline is Critical
- You have only **5 CALENDAR DAYS** to respond to an unlawful detainer (eviction lawsuit)
- File your Answer (UD-105) immediately
- Don't wait to get legal help

## Common Defenses
- Landlord didn't give proper notice
- You paid the rent
- Landlord didn't maintain the property (habitability)
- Retaliation for complaining about repairs
- Discrimination

## Get Help
Contact a legal aid organization immediately. Free help is available for low-income tenants.
""",
            "reading_level": GuideReadingLevel.middle_school,
            "is_published": True,
            "is_featured": True,
        },
    ]

    for guide_data in guides_data:
        # Check if guide exists
        result = await db.execute(
            select(LegalGuide).where(LegalGuide.slug == guide_data["slug"])
        )
        existing = result.scalar_one_or_none()

        if not existing:
            guide = LegalGuide(
                **guide_data,
                created_by_id=admin_id,
                published_at=datetime.utcnow() if guide_data.get("is_published") else None,
            )
            db.add(guide)
            print(f"  Created guide: {guide_data['title']}")
        else:
            print(f"  Guide already exists: {guide_data['title']}")

    await db.commit()


async def main():
    """Main seed function."""
    print("=" * 60)
    print("Seeding Legal Resources with LA County Data")
    print("=" * 60)

    async with AsyncSessionLocal() as db:
        try:
            # Get admin user
            admin = await get_or_create_admin_user(db)
            if not admin:
                print("ERROR: No admin user found. Please create an admin user first.")
                return

            admin_id = admin.id
            print(f"Using admin user: {admin.email}\n")

            # Seed in order
            topic_map = await seed_legal_topics(db, admin_id)
            await seed_la_county_providers(db, topic_map, admin_id)
            await seed_lasc_forms(db, topic_map, admin_id)
            await seed_legal_guides(db, topic_map, admin_id)

            print("\n" + "=" * 60)
            print("Legal resources seeded successfully!")
            print("=" * 60)

        except Exception as e:
            print(f"\nERROR during seeding: {e}")
            import traceback
            traceback.print_exc()
            await db.rollback()
            raise


if __name__ == "__main__":
    asyncio.run(main())
