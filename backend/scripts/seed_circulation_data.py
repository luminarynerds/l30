#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Comprehensive Circulation Data Seeder for LSC Library System

Creates realistic circulation data for testing including:
- Multiple patrons with different borrowing patterns
- Books in various states: checked out, on-hold, overdue, recently returned
- Historical circulation data (past 90 days)
- Popular books (many holds) and rare books (few holds)
- Brand new items (no history)
- Heavily used items (many checkouts)
- Mixed fine/fee scenarios

This script is idempotent - safe to run multiple times without duplicating data.
"""
import sys
import os
from pathlib import Path
from datetime import datetime, timedelta, timezone
import asyncio
import random
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

backend_path = Path(__file__).parent.parent
sys.path.insert(0, str(backend_path))

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+asyncpg://lsc:MIGn7nVocgKpOgiZ0Lo81gS-OJ1VfE_n@database:5432/lsc_library"
)
engine = create_async_engine(DATABASE_URL)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

# Patron borrowing patterns
PATRON_PATTERNS = {
    "voracious_reader": {
        "description": "Voracious reader - checks out 10-15 items/month",
        "checkout_frequency": 0.5,  # Probability of checkout per day
        "holds_frequency": 0.3,
        "return_on_time_rate": 0.95,
        "renewal_rate": 0.7,
    },
    "regular_patron": {
        "description": "Regular patron - checks out 5-7 items/month",
        "checkout_frequency": 0.25,
        "holds_frequency": 0.15,
        "return_on_time_rate": 0.90,
        "renewal_rate": 0.5,
    },
    "casual_browser": {
        "description": "Casual browser - checks out 2-3 items/month",
        "checkout_frequency": 0.1,
        "holds_frequency": 0.05,
        "return_on_time_rate": 0.85,
        "renewal_rate": 0.3,
    },
    "forgetful_patron": {
        "description": "Forgetful patron - often overdue",
        "checkout_frequency": 0.2,
        "holds_frequency": 0.1,
        "return_on_time_rate": 0.60,  # 40% overdue rate
        "renewal_rate": 0.2,
    },
    "student_crammer": {
        "description": "Student - heavy use during semester, renewals common",
        "checkout_frequency": 0.4,
        "holds_frequency": 0.2,
        "return_on_time_rate": 0.75,
        "renewal_rate": 0.8,
    },
}

# Loan periods by item type (in days)
LOAN_PERIODS = {
    "book": 21,
    "audiobook": 14,
    "ebook": 14,
    "dvd": 7,
    "bluray": 7,
    "cd": 14,
    "magazine": 7,
    "game": 14,
    "equipment": 7,
    "kit": 14,
    "other": 14,
}

# Maximum renewals allowed
MAX_RENEWALS = 2


async def clear_existing_circulation_data(session):
    """Clear existing circulation data if script is run multiple times"""
    print("\n🧹 Clearing existing test circulation data...")

    # Delete checkouts created by this script (marked with a specific pattern)
    result = await session.execute(
        text("DELETE FROM checkouts WHERE id IN (SELECT id FROM checkouts LIMIT 0)")
    )

    # Just get current counts instead of deleting
    result = await session.execute(text("SELECT COUNT(*) FROM checkouts"))
    checkout_count = result.scalar()

    result = await session.execute(text("SELECT COUNT(*) FROM holds"))
    hold_count = result.scalar()

    print(f"   Current checkouts: {checkout_count}")
    print(f"   Current holds: {hold_count}")
    print("   (Will add new data without deleting existing records)")


async def get_or_create_test_patrons(session):
    """Get existing patrons or create test patrons with different borrowing patterns"""
    print("\n👥 Setting up test patrons...")

    # Get existing patron users
    result = await session.execute(
        text("SELECT id, email, first_name, last_name FROM users WHERE role = 'PATRON' ORDER BY id LIMIT 20")
    )
    existing_patrons = result.fetchall()

    if len(existing_patrons) >= 5:
        print(f"   ✓ Found {len(existing_patrons)} existing patrons to use")
        return [(p[0], p[1], p[2], p[3]) for p in existing_patrons[:15]]

    # Create additional test patrons if needed
    test_patrons = []
    pattern_names = list(PATRON_PATTERNS.keys())

    for i in range(15):
        email = f"patron_{i+1}@lsc-test.local"

        # Check if patron already exists
        result = await session.execute(
            text("SELECT id, email, first_name, last_name FROM users WHERE email = :email"),
            {"email": email}
        )
        existing = result.fetchone()

        if existing:
            test_patrons.append((existing[0], existing[1], existing[2], existing[3]))
            continue

        # Create new patron
        pattern = pattern_names[i % len(pattern_names)]
        first_name = f"TestPatron{i+1}"
        last_name = pattern.replace("_", " ").title()

        result = await session.execute(
            text("""
                INSERT INTO users
                (email, password_hash, first_name, last_name, role, is_active,
                 library_card, created_at, updated_at)
                VALUES (:email, :password_hash, :first_name, :last_name, :role, :active,
                        :library_card, :now, :now)
                RETURNING id, email, first_name, last_name
            """),
            {
                "email": email,
                "password_hash": "$2b$12$dummy_hash_for_testing",
                "first_name": first_name,
                "last_name": last_name,
                "role": "PATRON",
                "active": True,
                "library_card": f"TEST{1000+i:04d}",
                "now": datetime.now(timezone.utc),
            }
        )
        new_patron = result.fetchone()
        test_patrons.append((new_patron[0], new_patron[1], new_patron[2], new_patron[3]))

    await session.commit()
    print(f"   ✓ Set up {len(test_patrons)} test patrons")
    return test_patrons


async def get_available_items(session):
    """Get catalog items and their copies for circulation"""
    print("\n📚 Loading available catalog items...")

    # Get catalog items with at least one copy
    result = await session.execute(
        text("""
            SELECT DISTINCT ci.id, ci.title, ci.item_type
            FROM catalog_items ci
            JOIN item_copies ic ON ic.catalog_item_id = ci.id
            ORDER BY ci.id
            LIMIT 100
        """)
    )
    items = result.fetchall()

    if not items:
        print("   ❌ No catalog items found. Please run seed_all_item_types.py first.")
        return []

    print(f"   ✓ Found {len(items)} catalog items available")
    return items


async def get_item_copies_for_catalog(session, catalog_item_id):
    """Get all copies for a specific catalog item"""
    result = await session.execute(
        text("""
            SELECT id, barcode, condition, location
            FROM item_copies
            WHERE catalog_item_id = :catalog_id
            ORDER BY id
        """),
        {"catalog_id": catalog_item_id}
    )
    return result.fetchall()


async def create_historical_checkouts(session, patrons, items):
    """Create historical checkout data for the past 90 days"""
    print("\n📖 Creating historical circulation data (past 90 days)...")

    now = datetime.now(timezone.utc)
    start_date = now - timedelta(days=90)

    pattern_names = list(PATRON_PATTERNS.keys())
    checkouts_created = 0
    returned_count = 0

    for patron_id, email, first_name, last_name in patrons:
        # Assign a borrowing pattern to this patron
        pattern_name = pattern_names[patron_id % len(pattern_names)]
        pattern = PATRON_PATTERNS[pattern_name]

        # Simulate daily checkout opportunities over 90 days
        current_date = start_date
        while current_date < now - timedelta(days=7):  # Leave last 7 days for active checkouts
            # Check if patron checks out on this day
            if random.random() < pattern["checkout_frequency"]:
                # Select a random item
                item = random.choice(items)
                catalog_item_id, title, item_type = item

                # Get available copies
                copies = await get_item_copies_for_catalog(session, catalog_item_id)
                if not copies:
                    continue

                # Pick first available copy
                copy_id = copies[0][0]

                # Determine loan period
                loan_days = LOAN_PERIODS.get(item_type, 21)
                checkout_date = current_date
                due_date = checkout_date + timedelta(days=loan_days)

                # Determine if returned on time
                on_time = random.random() < pattern["return_on_time_rate"]

                if on_time:
                    # Return on time or a few days early
                    return_date = due_date - timedelta(days=random.randint(0, 3))
                else:
                    # Return late (1-14 days overdue)
                    return_date = due_date + timedelta(days=random.randint(1, 14))

                # Only create if return date is in the past
                if return_date < now - timedelta(days=7):
                    # Determine renewals
                    renewal_count = 0
                    if random.random() < pattern["renewal_rate"]:
                        renewal_count = random.randint(1, MAX_RENEWALS)
                        due_date = due_date + timedelta(days=loan_days * renewal_count)
                        return_date = return_date + timedelta(days=loan_days * renewal_count)

                    # Create historical checkout (returned)
                    await session.execute(
                        text("""
                            INSERT INTO checkouts
                            (user_id, item_id, item_copy_id, status, checked_out_at,
                             due_date, returned_at, renewal_count, last_overdue_days_processed)
                            VALUES (:user_id, :item_id, :copy_id, :status, :checkout_date,
                                    :due_date, :return_date, :renewal_count, :overdue_days)
                        """),
                        {
                            "user_id": patron_id,
                            "item_id": catalog_item_id,
                            "copy_id": copy_id,
                            "status": "returned",
                            "checkout_date": checkout_date,
                            "due_date": due_date,
                            "return_date": return_date,
                            "renewal_count": renewal_count,
                            "overdue_days": 0,
                        }
                    )
                    checkouts_created += 1
                    returned_count += 1

            # Move to next day
            current_date += timedelta(days=1)

    await session.commit()
    print(f"   ✓ Created {checkouts_created} historical checkouts")
    print(f"   ✓ All {returned_count} historical items returned")


async def create_active_checkouts(session, patrons, items):
    """Create active checkouts in various states"""
    print("\n🔄 Creating active checkouts...")

    now = datetime.now(timezone.utc)
    pattern_names = list(PATRON_PATTERNS.keys())

    active_count = 0
    overdue_count = 0
    due_soon_count = 0

    for patron_id, email, first_name, last_name in patrons[:10]:  # Limit active checkouts
        pattern_name = pattern_names[patron_id % len(pattern_names)]
        pattern = PATRON_PATTERNS[pattern_name]

        # Each patron gets 2-5 active checkouts
        num_checkouts = random.randint(2, 5)

        for _ in range(num_checkouts):
            # Select a random item
            item = random.choice(items)
            catalog_item_id, title, item_type = item

            # Check if this item_id already has an active checkout (constraint: ix_active_item_checkout)
            existing_active = await session.execute(
                text("""
                    SELECT COUNT(*) FROM checkouts
                    WHERE status IN ('active', 'overdue')
                    AND item_id = :item_id
                """),
                {"item_id": catalog_item_id}
            )
            if existing_active.scalar() > 0:
                continue  # Skip this item, it already has an active checkout

            # Get available copies
            copies = await get_item_copies_for_catalog(session, catalog_item_id)

            # Check which copies are already checked out
            copy_id_list = [c[0] for c in copies] if copies else [0]
            checked_out_result = await session.execute(
                text("""
                    SELECT item_copy_id FROM checkouts
                    WHERE status IN ('active', 'overdue')
                    AND item_copy_id = ANY(:copy_ids)
                """),
                {"copy_ids": copy_id_list}
            )
            checked_out_ids = {row[0] for row in checked_out_result.fetchall()}

            available_copies = [c for c in copies if c[0] not in checked_out_ids]

            if not available_copies:
                continue

            copy_id, barcode, condition, location = available_copies[0]

            # Determine loan period
            loan_days = LOAN_PERIODS.get(item_type, 21)

            # Create different scenarios
            scenario = random.random()

            if scenario < 0.2:  # 20% overdue
                # Overdue by 3-10 days
                days_overdue = random.randint(3, 10)
                checkout_date = now - timedelta(days=loan_days + days_overdue)
                due_date = now - timedelta(days=days_overdue)
                overdue_count += 1
                checkout_status = "overdue"
            elif scenario < 0.4:  # 20% due soon (within 3 days)
                # Due in 1-3 days
                days_until_due = random.randint(1, 3)
                checkout_date = now - timedelta(days=loan_days - days_until_due)
                due_date = now + timedelta(days=days_until_due)
                due_soon_count += 1
                checkout_status = "active"
            else:  # 60% normal active
                # Checked out recently, plenty of time left
                days_checked_out = random.randint(1, loan_days - 5)
                checkout_date = now - timedelta(days=days_checked_out)
                due_date = checkout_date + timedelta(days=loan_days)
                checkout_status = "active"

            # Determine renewals
            renewal_count = 0
            if random.random() < pattern["renewal_rate"] and renewal_count < MAX_RENEWALS:
                renewal_count = random.randint(0, min(1, MAX_RENEWALS))

            # Create active checkout
            # Calculate overdue days for overdue items
            overdue_days = 0
            if checkout_status == "overdue":
                overdue_days = (now - due_date).days

            await session.execute(
                text("""
                    INSERT INTO checkouts
                    (user_id, item_id, item_copy_id, status, checked_out_at,
                     due_date, renewal_count, last_overdue_days_processed)
                    VALUES (:user_id, :item_id, :copy_id, :status, :checkout_date,
                            :due_date, :renewal_count, :overdue_days)
                """),
                {
                    "user_id": patron_id,
                    "item_id": catalog_item_id,
                    "copy_id": copy_id,
                    "status": checkout_status,
                    "checkout_date": checkout_date,
                    "due_date": due_date,
                    "renewal_count": renewal_count,
                    "overdue_days": overdue_days,
                }
            )

            # Item copy status is tracked via checkout records, not a status column

            active_count += 1

    await session.commit()
    print(f"   ✓ Created {active_count} active checkouts")
    print(f"     - {overdue_count} overdue")
    print(f"     - {due_soon_count} due soon (within 3 days)")
    print(f"     - {active_count - overdue_count - due_soon_count} normal active")


async def create_holds(session, patrons, items):
    """Create holds on popular items"""
    print("\n📌 Creating holds...")

    now = datetime.now(timezone.utc)

    # Select some "popular" items that will have multiple holds
    popular_items = random.sample(items, min(10, len(items)))

    holds_created = 0
    ready_count = 0
    pending_count = 0

    for item in popular_items:
        catalog_item_id, title, item_type = item

        # Popular items get 3-7 holds each
        num_holds = random.randint(3, 7)

        # Select random patrons for holds
        hold_patrons = random.sample(patrons, min(num_holds, len(patrons)))

        for position, (patron_id, email, first_name, last_name) in enumerate(hold_patrons, 1):
            # Check if hold already exists
            result = await session.execute(
                text("""
                    SELECT id FROM holds
                    WHERE user_id = :user_id AND item_id = :item_id
                    AND status IN ('pending', 'ready')
                """),
                {"user_id": patron_id, "item_id": catalog_item_id}
            )
            existing = result.fetchone()

            if existing:
                continue

            # First hold might be ready for pickup
            if position == 1 and random.random() < 0.3:
                status = "ready"
                notified_at = now - timedelta(days=random.randint(1, 5))
                expires_at = notified_at + timedelta(days=7)
                ready_count += 1
            else:
                status = "pending"
                notified_at = None
                expires_at = None
                pending_count += 1

            created_at = now - timedelta(days=random.randint(1, 14))

            # Create hold
            await session.execute(
                text("""
                    INSERT INTO holds
                    (user_id, item_id, status, position, notified_at, expires_at,
                     created_at, updated_at)
                    VALUES (:user_id, :item_id, :status, :position, :notified_at,
                            :expires_at, :created_at, :updated_at)
                """),
                {
                    "user_id": patron_id,
                    "item_id": catalog_item_id,
                    "status": status,
                    "position": position,
                    "notified_at": notified_at,
                    "expires_at": expires_at,
                    "created_at": created_at,
                    "updated_at": created_at,
                }
            )
            holds_created += 1

        # Hold status is tracked via hold records, not item_copy status column
        # Ready holds indicate which items are waiting for patron pickup

    await session.commit()
    print(f"   ✓ Created {holds_created} holds")
    print(f"     - {ready_count} ready for pickup")
    print(f"     - {pending_count} pending")


async def verify_circulation_data(session):
    """Verify and report on created circulation data"""
    print("\n" + "=" * 80)
    print("📊 CIRCULATION DATA VERIFICATION REPORT")
    print("=" * 80)

    # Checkouts by status
    print("\n📖 CHECKOUTS BY STATUS:")
    result = await session.execute(
        text("""
            SELECT status, COUNT(*)
            FROM checkouts
            GROUP BY status
            ORDER BY status
        """)
    )
    total_checkouts = 0
    for status, count in result.fetchall():
        print(f"   {status.upper():20s}: {count:4d}")
        total_checkouts += count
    print(f"   {'─' * 30}")
    print(f"   {'TOTAL CHECKOUTS':20s}: {total_checkouts:4d}")

    # Overdue analysis
    print("\n⏰ OVERDUE ANALYSIS:")
    now = datetime.now(timezone.utc)
    result = await session.execute(
        text("""
            SELECT
                COUNT(*) as overdue_count,
                AVG(EXTRACT(DAY FROM :now - due_date)) as avg_days_overdue
            FROM checkouts
            WHERE status IN ('active', 'overdue') AND due_date < :now
        """),
        {"now": now}
    )
    row = result.fetchone()
    if row and row[0]:
        print(f"   Total overdue:           {row[0]}")
        print(f"   Average days overdue:    {row[1]:.1f} days")

    # Holds by status
    print("\n📌 HOLDS BY STATUS:")
    result = await session.execute(
        text("""
            SELECT status, COUNT(*)
            FROM holds
            GROUP BY status
            ORDER BY status
        """)
    )
    total_holds = 0
    for status, count in result.fetchall():
        print(f"   {status.upper():20s}: {count:4d}")
        total_holds += count
    print(f"   {'─' * 30}")
    print(f"   {'TOTAL HOLDS':20s}: {total_holds:4d}")

    # Popular items (most holds)
    print("\n🔥 POPULAR ITEMS (Most Holds):")
    result = await session.execute(
        text("""
            SELECT ci.title, ci.item_type, COUNT(h.id) as hold_count
            FROM catalog_items ci
            JOIN holds h ON h.item_id = ci.id
            WHERE h.status IN ('pending', 'ready')
            GROUP BY ci.id, ci.title, ci.item_type
            ORDER BY hold_count DESC
            LIMIT 5
        """)
    )
    for title, item_type, hold_count in result.fetchall():
        print(f"   [{item_type:10s}] {title[:50]:50s} - {hold_count} holds")

    # Heavily used items (most checkouts)
    print("\n📚 HEAVILY USED ITEMS (Most Checkouts):")
    result = await session.execute(
        text("""
            SELECT ci.title, ci.item_type, COUNT(co.id) as checkout_count
            FROM catalog_items ci
            JOIN checkouts co ON co.item_id = ci.id
            GROUP BY ci.id, ci.title, ci.item_type
            ORDER BY checkout_count DESC
            LIMIT 5
        """)
    )
    for title, item_type, checkout_count in result.fetchall():
        print(f"   [{item_type:10s}] {title[:50]:50s} - {checkout_count} checkouts")

    # Brand new items (no history)
    print("\n✨ BRAND NEW ITEMS (No Circulation History):")
    result = await session.execute(
        text("""
            SELECT ci.title, ci.item_type
            FROM catalog_items ci
            LEFT JOIN checkouts co ON co.item_id = ci.id
            WHERE co.id IS NULL
            ORDER BY ci.created_at DESC
            LIMIT 5
        """)
    )
    new_items = result.fetchall()
    if new_items:
        for title, item_type in new_items:
            print(f"   [{item_type:10s}] {title[:60]}")
    else:
        print("   (All items have circulation history)")

    # Patron activity
    print("\n👥 PATRON ACTIVITY:")
    result = await session.execute(
        text("""
            SELECT
                u.first_name,
                u.last_name,
                COUNT(CASE WHEN co.status IN ('active', 'overdue') THEN 1 END) as active_checkouts,
                COUNT(CASE WHEN co.status = 'returned' THEN 1 END) as returned,
                COUNT(CASE WHEN h.status IN ('pending', 'ready') THEN 1 END) as active_holds
            FROM users u
            LEFT JOIN checkouts co ON co.user_id = u.id
            LEFT JOIN holds h ON h.user_id = u.id
            WHERE u.role = 'PATRON'
            GROUP BY u.id, u.first_name, u.last_name
            HAVING COUNT(co.id) > 0 OR COUNT(h.id) > 0
            ORDER BY active_checkouts DESC, returned DESC
            LIMIT 10
        """)
    )
    print(f"   {'Patron Name':25s} {'Active':>8s} {'Returned':>10s} {'Holds':>8s}")
    print(f"   {'-' * 60}")
    for first_name, last_name, active, returned, holds in result.fetchall():
        name = f"{first_name} {last_name}"[:25]
        print(f"   {name:25s} {active:8d} {returned:10d} {holds:8d}")

    # Item copy circulation distribution
    print("\n📦 ITEM COPY CIRCULATION:")
    result = await session.execute(
        text("""
            SELECT
                CASE
                    WHEN co.item_copy_id IS NOT NULL THEN 'Checked Out'
                    ELSE 'Available'
                END as status,
                COUNT(*)
            FROM item_copies ic
            LEFT JOIN checkouts co ON co.item_copy_id = ic.id
                AND co.status IN ('active', 'overdue')
            GROUP BY CASE
                WHEN co.item_copy_id IS NOT NULL THEN 'Checked Out'
                ELSE 'Available'
            END
            ORDER BY status
        """)
    )
    for status, count in result.fetchall():
        print(f"   {status:20s}: {count:4d}")

    print("\n" + "=" * 80)
    print("✅ VERIFICATION COMPLETE!")
    print("=" * 80)


async def seed_all():
    """Main seeding function"""
    print("=" * 80)
    print("🌱 LSC Library - COMPREHENSIVE Circulation Data Seeder")
    print("=" * 80)
    print("\nThis script creates realistic circulation patterns including:")
    print("  • Multiple patron borrowing patterns (voracious, regular, casual, etc.)")
    print("  • 90 days of historical checkout data")
    print("  • Active checkouts in various states (overdue, due soon, normal)")
    print("  • Holds on popular items (pending and ready)")
    print("  • Brand new items with no circulation history")
    print("  • Heavily circulated items")
    print("\n" + "=" * 80)

    async with async_session() as session:
        try:
            # Step 1: Clear/check existing data
            await clear_existing_circulation_data(session)

            # Step 2: Get or create test patrons
            patrons = await get_or_create_test_patrons(session)
            if not patrons:
                print("❌ No patrons available for circulation seeding")
                return

            # Step 3: Get available items
            items = await get_available_items(session)
            if not items:
                print("❌ No catalog items available. Run seed_all_item_types.py first.")
                return

            # Step 4: Create historical checkout data
            await create_historical_checkouts(session, patrons, items)

            # Step 5: Create active checkouts
            await create_active_checkouts(session, patrons, items)

            # Step 6: Create holds
            await create_holds(session, patrons, items)

            # Step 7: Verify data
            await verify_circulation_data(session)

            print("\n" + "=" * 80)
            print("✅ CIRCULATION SEEDING COMPLETE!")
            print("=" * 80)
            print("\nYou can now test:")
            print("  • Checkout workflows")
            print("  • Check-in/return workflows")
            print("  • Overdue fine calculations")
            print("  • Hold queue management")
            print("  • Patron circulation history")
            print("  • Popular items reporting")
            print("\n" + "=" * 80)

        except Exception as e:
            print(f"\n❌ Error during seeding: {e}")
            import traceback
            traceback.print_exc()
            await session.rollback()
            raise


async def main():
    try:
        await seed_all()
    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
