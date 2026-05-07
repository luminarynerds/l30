# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Seed script for legal collections.

Creates example scenario-based collections for testing and demonstration.
Run with: python -m scripts.seed_legal_collections
"""
import asyncio
import sys
from pathlib import Path

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from datetime import datetime, timezone
from sqlalchemy import select
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

from app.models.legal import LegalCollection
from app.core.config import get_settings
from app.core.database import Base


# Example collections data
# Note: related_collection_slugs are used for demo linking
COLLECTIONS_DATA = [
    {
        "title": "I'm Facing Eviction",
        "slug": "facing-eviction",
        "description": "Step-by-step guidance for renters facing eviction. Learn your rights, understand the eviction process, find legal help, and access forms you may need.",
        "situation": "eviction",
        "related_collection_slugs": ["small-claims-court", "employment-wages"],
        "guide_ids": [],  # Will be populated with actual guide IDs
        "form_ids": [],  # Will be populated with actual form IDs
        "clinic_ids": [],
        "provider_ids": [],
        "glossary_term_ids": [],
        "estimated_time_minutes": 45,
        "complexity_level": "intermediate",
        "success_outcomes": [
            "Understand your legal rights as a renter",
            "Learn the eviction timeline and process",
            "Gather required documents and forms",
            "Find local legal assistance resources",
            "Prepare a response to an eviction notice"
        ],
        "reading_level": "high_school",
        # Librarian recommendations - Priority 1
        "estimated_cost_min": 0,
        "estimated_cost_max": 300,
        "cost_description": "Court filing and service fees vary by county; fee waivers available based on income",
        "fee_waiver_available": True,
        "last_reviewed_date": datetime(2026, 1, 20, tzinfo=timezone.utc),
        "step_by_step_summary": [
            {"step": 1, "title": "Know Your Rights", "description": "Learn what rights you have as a tenant"},
            {"step": 2, "title": "Review the Notice", "description": "Understand what type of eviction notice you received"},
            {"step": 3, "title": "Gather Documents", "description": "Collect evidence of rent payments and lease agreements"},
            {"step": 4, "title": "Find Legal Help", "description": "Connect with legal aid or pro bono services"},
            {"step": 5, "title": "File Your Response", "description": "File required court documents before the deadline"}
        ],
        "icon": "🏠",
        "color_code": "red",
        "available_languages": ["English", "Spanish"],
        "is_published": True,
        "is_featured": True,
        "display_order": 1,
    },
    {
        "title": "Immigration Help & Forms",
        "slug": "immigration-help",
        "description": "Navigate immigration legal issues with guidance on visa applications, green cards, citizenship, and your rights. Access forms and connect with immigration legal services.",
        "situation": "immigration",
        "related_collection_slugs": ["employment-wages"],
        "guide_ids": [],
        "form_ids": [],
        "clinic_ids": [],
        "provider_ids": [],
        "glossary_term_ids": [],
        "estimated_time_minutes": 60,
        "complexity_level": "advanced",
        "success_outcomes": [
            "Understand your immigration status and options",
            "Learn about visa and green card processes",
            "Access immigration-specific legal forms",
            "Find immigration attorneys and legal services",
            "Know your rights in interactions with authorities"
        ],
        "reading_level": "college",
        "estimated_cost_min": 500,
        "estimated_cost_max": 5000,
        "cost_description": "Government filing fees ($100-500+); attorney fees vary; fee waivers may be available",
        "fee_waiver_available": True,
        "last_reviewed_date": datetime(2026, 1, 15, tzinfo=timezone.utc),
        "step_by_step_summary": [
            {"step": 1, "title": "Determine Your Status", "description": "Understand your current immigration status"},
            {"step": 2, "title": "Explore Options", "description": "Learn about available visa and status change options"},
            {"step": 3, "title": "Gather Requirements", "description": "Collect necessary documents for your case"},
            {"step": 4, "title": "Understand Costs", "description": "Learn about fees and fee waivers"},
            {"step": 5, "title": "Get Professional Help", "description": "Connect with qualified immigration attorneys"}
        ],
        "icon": "🌍",
        "color_code": "red",
        "available_languages": ["English", "Spanish"],
        "is_published": True,
        "is_featured": True,
        "display_order": 2,
    },
    {
        "title": "Custody & Family Law",
        "slug": "custody-family-law",
        "description": "Navigate family law matters including custody, visitation, child support, and divorce. Get plain-language guidance and access forms for family court proceedings.",
        "situation": "family",
        "related_collection_slugs": ["small-claims-court"],
        "guide_ids": [],
        "form_ids": [],
        "clinic_ids": [],
        "provider_ids": [],
        "glossary_term_ids": [],
        "estimated_time_minutes": 75,
        "complexity_level": "advanced",
        "success_outcomes": [
            "Understand custody and visitation concepts",
            "Learn about child support calculations",
            "Access custody-related legal forms",
            "Prepare for family court proceedings",
            "Find family law legal assistance"
        ],
        "reading_level": "high_school",
        "estimated_cost_min": 200,
        "estimated_cost_max": 2000,
        "cost_description": "Court filing fees ($100-300); attorney fees vary; fee waivers available for low-income families",
        "fee_waiver_available": True,
        "last_reviewed_date": datetime(2026, 1, 18, tzinfo=timezone.utc),
        "step_by_step_summary": [
            {"step": 1, "title": "Understand Custody Types", "description": "Learn about legal and physical custody"},
            {"step": 2, "title": "Calculate Child Support", "description": "Understand how support amounts are determined"},
            {"step": 3, "title": "Prepare Documents", "description": "Gather required forms and evidence"},
            {"step": 4, "title": "Plan Court Strategy", "description": "Prepare for your court hearing"},
            {"step": 5, "title": "File Paperwork", "description": "Submit forms by required deadlines"}
        ],
        "icon": "👨‍👩‍👧",
        "color_code": "red",
        "available_languages": ["English", "Spanish"],
        "is_published": True,
        "is_featured": True,
        "display_order": 3,
    },
    {
        "title": "Employment & Wage Issues",
        "slug": "employment-wages",
        "description": "Understand your employment rights, wage theft, wrongful termination, and workplace discrimination. Access resources and guides for employment disputes.",
        "situation": "employment",
        "related_collection_slugs": ["small-claims-court", "facing-eviction"],
        "guide_ids": [],
        "form_ids": [],
        "clinic_ids": [],
        "provider_ids": [],
        "glossary_term_ids": [],
        "estimated_time_minutes": 30,
        "complexity_level": "intermediate",
        "success_outcomes": [
            "Know your employment rights",
            "Understand wage and hour laws",
            "Recognize discrimination and harassment",
            "Learn about wrongful termination",
            "Find employment law resources"
        ],
        "reading_level": "high_school",
        "estimated_cost_min": 0,
        "estimated_cost_max": 500,
        "cost_description": "Filing claims with labor board is free; attorney representation varies; many work on contingency",
        "fee_waiver_available": True,
        "last_reviewed_date": datetime(2026, 1, 22, tzinfo=timezone.utc),
        "step_by_step_summary": [
            {"step": 1, "title": "Know Your Rights", "description": "Learn about employee protections"},
            {"step": 2, "title": "Document Issues", "description": "Keep records of work problems"},
            {"step": 3, "title": "Report or Complain", "description": "Understand complaint procedures"},
            {"step": 4, "title": "Get Legal Advice", "description": "Consult with employment attorney"},
            {"step": 5, "title": "File a Claim", "description": "Pursue legal remedies if needed"}
        ],
        "icon": "💼",
        "color_code": "red",
        "available_languages": ["English", "Spanish"],
        "is_published": True,
        "is_featured": False,
        "display_order": 4,
    },
    {
        "title": "Small Claims Court",
        "slug": "small-claims-court",
        "description": "Use small claims court to recover money for disputes under your jurisdiction's limit. Step-by-step guidance on filing and presenting your case.",
        "situation": "small_claims",
        "related_collection_slugs": ["employment-wages", "facing-eviction"],
        "guide_ids": [],
        "form_ids": [],
        "clinic_ids": [],
        "provider_ids": [],
        "glossary_term_ids": [],
        "estimated_time_minutes": 40,
        "complexity_level": "beginner",
        "success_outcomes": [
            "Determine if small claims is appropriate",
            "Calculate damages correctly",
            "Complete small claims forms",
            "Prepare evidence and documentation",
            "Present your case in court"
        ],
        "reading_level": "high_school",
        "estimated_cost_min": 30,
        "estimated_cost_max": 300,
        "cost_description": "Small claims filing fees ($30-300 depending on claim amount); no attorney needed",
        "fee_waiver_available": True,
        "last_reviewed_date": datetime(2026, 1, 25, tzinfo=timezone.utc),
        "step_by_step_summary": [
            {"step": 1, "title": "Evaluate Your Claim", "description": "Ensure amount is within small claims limits"},
            {"step": 2, "title": "Try Mediation", "description": "Attempt to resolve before court"},
            {"step": 3, "title": "Calculate Damages", "description": "Determine how much to claim"},
            {"step": 4, "title": "File Complaint", "description": "Complete and file small claims form"},
            {"step": 5, "title": "Prepare for Trial", "description": "Organize evidence and practice your case"}
        ],
        "icon": "⚖️",
        "color_code": "red",
        "available_languages": ["English", "Spanish"],
        "is_published": True,
        "is_featured": False,
        "display_order": 5,
    },
]


async def seed_collections():
    """Create legal collections in the database."""
    # Get settings
    settings = get_settings()

    # Create async engine
    engine = create_async_engine(
        settings.database_url,
        echo=False,
        future=True,
    )

    # Create async session
    async_session = sessionmaker(
        engine, class_=AsyncSession, expire_on_commit=False
    )

    async with async_session() as session:
        # Check if collections already exist
        result = await session.execute(
            select(LegalCollection).limit(1)
        )
        existing = result.scalars().first()
        if existing:
            print("Collections already exist in database. Skipping seed.")
            return

        # Create collections - filter out extra fields not in model
        valid_fields = {
            'title', 'slug', 'description', 'situation', 'guide_ids', 'form_ids',
            'clinic_ids', 'provider_ids', 'glossary_term_ids', 'estimated_time_minutes',
            'complexity_level', 'success_outcomes', 'reading_level', 'estimated_cost_min',
            'estimated_cost_max', 'cost_description', 'fee_waiver_available', 'icon',
            'color_code', 'available_languages', 'last_reviewed_date', 'is_published',
            'is_featured', 'display_order', 'step_by_step_summary'
        }

        for collection_data in COLLECTIONS_DATA:
            # Filter to only include valid model fields
            filtered_data = {k: v for k, v in collection_data.items() if k in valid_fields}
            collection = LegalCollection(**filtered_data)
            session.add(collection)

        await session.commit()
        print(f"✓ Created {len(COLLECTIONS_DATA)} legal collections")

        # Display created collections
        result = await session.execute(select(LegalCollection))
        collections = result.scalars().all()
        print("\nCreated Collections:")
        for coll in collections:
            print(f"  - {coll.title} ({coll.slug})")


async def main():
    """Main entry point."""
    try:
        await seed_collections()
        print("\n✓ Legal collections seed completed successfully!")
    except Exception as e:
        print(f"\n✗ Error seeding collections: {e}", file=sys.stderr)
        raise


if __name__ == "__main__":
    asyncio.run(main())
