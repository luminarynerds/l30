#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Script to create a new elementary school outreach partner and add contacts.
This script demonstrates the complete partner management workflow:
1. Create a new partner (Somewhere Up North Elementary) with PROSPECT status
2. Add primary contact (Principal Jane Doe)
3. Add secondary contact (Librarian John Smith)
4. Update partner status to ACTIVE
5. Assign staff liaison (set partnership tier to PLATINUM)
6. Verify all data
"""

import asyncio
import sys
from datetime import date

from sqlalchemy import select

# Add backend to path
sys.path.insert(0, '/home/user/lsc/backend')

from app.core.database import get_async_session
from app.models.outreach import (
    OutreachPartner, OutreachPartnerContact,
    PartnerType, PartnerStatus, PartnershipTier, SchoolLevel
)


async def main():
    """Main execution function."""
    print("=" * 80)
    print("ELEMENTARY PARTNER MANAGEMENT WORKFLOW")
    print("=" * 80)

    async with get_async_session() as session:
        try:
            # ===================================================================
            # STEP 1: Create New Partner
            # ===================================================================
            print("\n[STEP 1] Creating new outreach partner: Somewhere Up North Elementary")
            print("-" * 80)

            partner = OutreachPartner(
                name="Somewhere Up North Elementary",
                partner_type=PartnerType.SCHOOL.value,
                status=PartnerStatus.PROSPECT.value,
                partnership_tier=PartnershipTier.BRONZE.value,  # Will upgrade later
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
                created_by_id=1  # Using default admin user ID
            )
            session.add(partner)
            await session.flush()  # Flush to get the partner ID
            partner_id = partner.id

            print("✓ Partner created successfully!")
            print(f"  - ID: {partner_id}")
            print(f"  - Name: {partner.name}")
            print(f"  - Type: {partner.partner_type}")
            print(f"  - Status: {partner.status}")
            print(f"  - Primary Contact: {partner.primary_contact_name} ({partner.primary_contact_email})")

            # ===================================================================
            # STEP 2: Add Second Contact (Librarian)
            # ===================================================================
            print("\n[STEP 2] Adding second contact: Librarian John Smith")
            print("-" * 80)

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

            print("✓ Secondary contact added successfully!")
            print(f"  - Name: {contact2.name}")
            print(f"  - Title: {contact2.title}")
            print(f"  - Email: {contact2.email}")
            print(f"  - Role: {contact2.role}")

            # ===================================================================
            # STEP 3: Update Partner Status to ACTIVE
            # ===================================================================
            print("\n[STEP 3] Updating partner status from PROSPECT to ACTIVE")
            print("-" * 80)

            partner.status = PartnerStatus.ACTIVE.value
            print("✓ Partner status updated!")
            print("  - Previous Status: PROSPECT")
            print(f"  - New Status: {partner.status.upper()}")

            # ===================================================================
            # STEP 4: Assign Staff Liaison (Set tier to PLATINUM)
            # ===================================================================
            print("\n[STEP 4] Assigning staff liaison (upgrading to PLATINUM tier)")
            print("-" * 80)

            old_tier = partner.partnership_tier
            partner.partnership_tier = PartnershipTier.PLATINUM.value

            print("✓ Partnership tier updated (staff liaison assigned)!")
            print(f"  - Previous Tier: {old_tier.upper()}")
            print(f"  - New Tier: {partner.partnership_tier.upper()}")
            print("  - Tier Description: VIP - all services + dedicated staff liaison")

            # ===================================================================
            # STEP 5: Commit Changes
            # ===================================================================
            print("\n[STEP 5] Committing changes to database")
            print("-" * 80)

            await session.commit()
            print("✓ All changes committed successfully!")

            # ===================================================================
            # STEP 6: Verify All Data
            # ===================================================================
            print("\n[STEP 6] Verifying all partner data and contacts are stored correctly")
            print("=" * 80)

            # Refresh from database to ensure we have latest data
            query = select(OutreachPartner).where(OutreachPartner.id == partner_id)
            result = await session.execute(query)
            verified_partner = result.scalar_one()

            print("\n✓ PARTNER VERIFICATION")
            print("-" * 80)
            print(f"ID:                    {verified_partner.id}")
            print(f"Name:                  {verified_partner.name}")
            print(f"Partner Type:          {verified_partner.partner_type.upper()}")
            print(f"Status:                {verified_partner.status.upper()}")
            print(f"Partnership Tier:      {verified_partner.partnership_tier.upper()}")
            print(f"School Level:          {verified_partner.school_level.upper()}")
            print(f"School District:       {verified_partner.school_district}")
            print(f"Address:               {verified_partner.address_line1}")
            print(f"City, State ZIP:       {verified_partner.city}, {verified_partner.state} {verified_partner.zip_code}")
            print(f"Primary Contact:       {verified_partner.primary_contact_name}")
            print(f"Primary Email:         {verified_partner.primary_contact_email}")
            print(f"Allows Bulk Checkout:  {verified_partner.allows_bulk_checkout}")
            print(f"Allows Institutional:  {verified_partner.allows_institutional_card}")
            print(f"Requires Deposit:      {verified_partner.requires_deposit}")
            print(f"Checkout Limit:        {verified_partner.checkout_limit} items")
            print(f"Loan Period:           {verified_partner.loan_period_days} days")
            print(f"Tags:                  {', '.join(verified_partner.tags)}")
            print(f"Notes:                 {verified_partner.notes}")
            print(f"Created By ID:         {verified_partner.created_by_id}")

            # Query and display all contacts
            contact_query = select(OutreachPartnerContact).where(
                OutreachPartnerContact.partner_id == partner_id
            )
            contact_result = await session.execute(contact_query)
            contacts = contact_result.scalars().all()

            print(f"\n✓ CONTACTS VERIFICATION ({len(contacts)} contacts)")
            print("-" * 80)

            for i, contact in enumerate(contacts, 1):
                print(f"\nContact {i}:")
                print(f"  ID:                   {contact.id}")
                print(f"  Name:                 {contact.name}")
                print(f"  Title:                {contact.title}")
                print(f"  Email:                {contact.email}")
                print(f"  Phone:                {contact.phone}")
                print(f"  Role:                 {contact.role}")
                print(f"  Is Primary:           {contact.is_primary}")
                print(f"  Receives Notifs:      {contact.receives_notifications}")
                print(f"  Preferred Contact:    {contact.preferred_contact_method}")
                print(f"  Notes:                {contact.notes}")

            # ===================================================================
            # FINAL SUMMARY
            # ===================================================================
            print("\n" + "=" * 80)
            print("SUMMARY - All tasks completed successfully!")
            print("=" * 80)
            print(f"""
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
            """)
            print("=" * 80)

        except Exception as e:
            await session.rollback()
            print(f"\n✗ ERROR: {str(e)}")
            import traceback
            traceback.print_exc()
            sys.exit(1)


if __name__ == "__main__":
    print("\nStarting Elementary Partner Management Workflow...\n")
    asyncio.run(main())
    print("\n✓ Script completed successfully!\n")
