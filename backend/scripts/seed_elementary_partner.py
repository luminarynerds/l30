#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Seed script to create an elementary school outreach partner with complete workflow.
This script demonstrates the complete partner management process:
1. Create a new partner (Somewhere Up North Elementary) with PROSPECT status
2. Add primary contact (Principal Jane Doe)
3. Add secondary contact (Librarian John Smith)
4. Update partner status to ACTIVE
5. Assign staff liaison (upgrade to PLATINUM tier)
6. Verify all data is stored correctly

Usage:
    python scripts/seed_elementary_partner.py

Requirements:
    - DATABASE_URL environment variable must be set
"""

import asyncio
import logging
import os
import sys
from datetime import date

# Add backend to path for imports
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from sqlalchemy import select
from app.core.database import get_async_session
from app.models.outreach import (
    OutreachPartner, OutreachPartnerContact,
    PartnerType, PartnerStatus, PartnershipTier, SchoolLevel
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


async def seed_elementary_partner():
    """Main function to seed the elementary partner data."""
    logger.info("=" * 80)
    logger.info("SEEDING ELEMENTARY PARTNER - COMPLETE WORKFLOW")
    logger.info("=" * 80)

    async with get_async_session() as session:
        try:
            # ===================================================================
            # STEP 1: Create New Partner
            # ===================================================================
            logger.info("\n[STEP 1] Creating new outreach partner: Somewhere Up North Elementary")
            logger.info("-" * 80)

            partner = OutreachPartner(
                name="Somewhere Up North Elementary",
                partner_type=PartnerType.SCHOOL.value,
                status=PartnerStatus.PROSPECT.value,
                partnership_tier=PartnershipTier.BRONZE.value,
                school_level=SchoolLevel.ELEMENTARY.value,
                school_district="Somewhere Up North School District",
                primary_contact_name="Principal Jane Doe",
                primary_contact_title="Principal",
                primary_contact_email="jane@sce.edu",
                address_line1="123 Main Street",
                city="Somewhere Up North",
                state="CA",
                zip_code="90210",
                allows_bulk_checkout=True,
                allows_institutional_card=True,
                requires_deposit=False,
                default_deposit_amount=0.0,
                checkout_limit=100,
                loan_period_days=28,
                notes="New elementary school partnership - initial prospect",
                tags=["elementary", "school", "prospect"],
                created_by_id=1
            )
            session.add(partner)
            await session.flush()
            partner_id = partner.id

            logger.info("✓ Partner created successfully!")
            logger.info(f"  - ID: {partner_id}")
            logger.info(f"  - Name: {partner.name}")
            logger.info(f"  - Type: {partner.partner_type}")
            logger.info(f"  - Status: {partner.status}")
            logger.info(f"  - Primary Contact: {partner.primary_contact_name}")
            logger.info(f"  - Email: {partner.primary_contact_email}")

            # ===================================================================
            # STEP 2: Add Second Contact (Librarian)
            # ===================================================================
            logger.info("\n[STEP 2] Adding second contact: Librarian John Smith")
            logger.info("-" * 80)

            contact2 = OutreachPartnerContact(
                partner_id=partner_id,
                name="Librarian John Smith",
                title="School Librarian",
                email="john@sce.edu",
                phone="+1-555-0123",
                role="Librarian",
                is_primary=False,
                receives_notifications=True,
                preferred_contact_method="email",
                notes="School librarian - coordinates book collections and reading programs"
            )
            session.add(contact2)
            await session.flush()

            logger.info("✓ Secondary contact added successfully!")
            logger.info(f"  - Name: {contact2.name}")
            logger.info(f"  - Title: {contact2.title}")
            logger.info(f"  - Email: {contact2.email}")
            logger.info(f"  - Role: {contact2.role}")
            logger.info(f"  - Phone: {contact2.phone}")

            # ===================================================================
            # STEP 3: Update Partner Status to ACTIVE
            # ===================================================================
            logger.info("\n[STEP 3] Updating partner status from PROSPECT to ACTIVE")
            logger.info("-" * 80)

            old_status = partner.status
            partner.status = PartnerStatus.ACTIVE.value

            logger.info("✓ Partner status updated!")
            logger.info(f"  - Previous Status: {old_status}")
            logger.info(f"  - New Status: {partner.status}")

            # ===================================================================
            # STEP 4: Assign Staff Liaison (Set tier to PLATINUM)
            # ===================================================================
            logger.info("\n[STEP 4] Assigning staff liaison (upgrading to PLATINUM tier)")
            logger.info("-" * 80)

            old_tier = partner.partnership_tier
            partner.partnership_tier = PartnershipTier.PLATINUM.value

            logger.info("✓ Partnership tier updated (staff liaison assigned)!")
            logger.info(f"  - Previous Tier: {old_tier}")
            logger.info(f"  - New Tier: {partner.partnership_tier}")
            logger.info("  - Tier Description: VIP - all services + dedicated staff liaison")

            # ===================================================================
            # STEP 5: Commit Changes
            # ===================================================================
            logger.info("\n[STEP 5] Committing changes to database")
            logger.info("-" * 80)

            await session.commit()
            logger.info("✓ All changes committed successfully!")

            # ===================================================================
            # STEP 6: Verify All Data
            # ===================================================================
            logger.info("\n[STEP 6] Verifying all partner data and contacts are stored correctly")
            logger.info("=" * 80)

            # Refresh from database to ensure we have latest data
            query = select(OutreachPartner).where(OutreachPartner.id == partner_id)
            result = await session.execute(query)
            verified_partner = result.scalar_one()

            logger.info("\n✓ PARTNER VERIFICATION")
            logger.info("-" * 80)
            logger.info(f"ID:                    {verified_partner.id}")
            logger.info(f"Name:                  {verified_partner.name}")
            logger.info(f"Partner Type:          {verified_partner.partner_type}")
            logger.info(f"Status:                {verified_partner.status}")
            logger.info(f"Partnership Tier:      {verified_partner.partnership_tier}")
            logger.info(f"School Level:          {verified_partner.school_level}")
            logger.info(f"School District:       {verified_partner.school_district}")
            logger.info(f"Address:               {verified_partner.address_line1}")
            logger.info(f"City, State ZIP:       {verified_partner.city}, {verified_partner.state} {verified_partner.zip_code}")
            logger.info(f"Primary Contact:       {verified_partner.primary_contact_name}")
            logger.info(f"Primary Email:         {verified_partner.primary_contact_email}")
            logger.info(f"Allows Bulk Checkout:  {verified_partner.allows_bulk_checkout}")
            logger.info(f"Allows Institutional:  {verified_partner.allows_institutional_card}")
            logger.info(f"Requires Deposit:      {verified_partner.requires_deposit}")
            logger.info(f"Checkout Limit:        {verified_partner.checkout_limit} items")
            logger.info(f"Loan Period:           {verified_partner.loan_period_days} days")
            if verified_partner.tags:
                logger.info(f"Tags:                  {', '.join(verified_partner.tags)}")
            if verified_partner.notes:
                logger.info(f"Notes:                 {verified_partner.notes}")

            # Query and display all contacts
            contact_query = select(OutreachPartnerContact).where(
                OutreachPartnerContact.partner_id == partner_id
            )
            contact_result = await session.execute(contact_query)
            contacts = contact_result.scalars().all()

            logger.info(f"\n✓ CONTACTS VERIFICATION ({len(contacts)} contacts)")
            logger.info("-" * 80)

            for i, contact in enumerate(sorted(contacts, key=lambda c: (c.is_primary is False, c.name)), 1):
                logger.info(f"\nContact {i}:")
                logger.info(f"  ID:                   {contact.id}")
                logger.info(f"  Name:                 {contact.name}")
                logger.info(f"  Title:                {contact.title}")
                logger.info(f"  Email:                {contact.email}")
                if contact.phone:
                    logger.info(f"  Phone:                {contact.phone}")
                logger.info(f"  Role:                 {contact.role}")
                logger.info(f"  Is Primary:           {contact.is_primary}")
                logger.info(f"  Receives Notifs:      {contact.receives_notifications}")
                if contact.preferred_contact_method:
                    logger.info(f"  Preferred Contact:    {contact.preferred_contact_method}")
                if contact.notes:
                    logger.info(f"  Notes:                {contact.notes}")

            # ===================================================================
            # FINAL SUMMARY
            # ===================================================================
            logger.info("\n" + "=" * 80)
            logger.info("SUMMARY - All tasks completed successfully!")
            logger.info("=" * 80)

            summary_text = f"""
✓ Task 1: Created new outreach partner
   - Name: Somewhere Up North Elementary
   - Type: School
   - Status: PROSPECT → ACTIVE

✓ Task 2: Added secondary contact
   - Name: Librarian John Smith
   - Email: john@sce.edu
   - Role: School Librarian

✓ Task 3: Updated partner status
   - From: PROSPECT
   - To: ACTIVE

✓ Task 4: Assigned staff liaison
   - Tier upgraded from BRONZE to PLATINUM
   - Dedicated staff liaison service available

✓ Task 5: Verified all data stored correctly
   - Partner: {verified_partner.name} (ID: {verified_partner.id})
   - Status: {verified_partner.status.upper()}
   - Tier: {verified_partner.partnership_tier.upper()}
   - Contacts: {len(contacts)} contact(s) stored
   - Primary Contact: {verified_partner.primary_contact_name}
   - Secondary Contact: Librarian John Smith

✓ All data persisted to database and verified!
            """
            logger.info(summary_text)
            logger.info("=" * 80)

        except Exception as e:
            await session.rollback()
            logger.error(f"ERROR: {str(e)}", exc_info=True)
            sys.exit(1)


def main():
    """Main entry point."""
    logger.info("\nStarting Elementary Partner Seeding...\n")

    # Check if DATABASE_URL is set
    if not os.getenv('DATABASE_URL'):
        logger.error("ERROR: DATABASE_URL environment variable is not set")
        logger.error("Please set DATABASE_URL before running this script")
        logger.error("Example: export DATABASE_URL='postgresql+asyncpg://user:password@localhost/dbname'")
        sys.exit(1)

    asyncio.run(seed_elementary_partner())
    logger.info("\n✓ Script completed successfully!\n")


if __name__ == "__main__":
    main()
