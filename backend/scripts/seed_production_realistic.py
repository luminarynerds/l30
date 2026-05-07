#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Master Seeding Script - Production-Realistic Database
======================================================
Makes the database look like a library that's been operating for months.

Seeds:
- 100+ patron accounts with varied activity levels
- 500+ catalog items across all types
- 6 months of circulation history (checkouts, returns, renewals, holds)
- Realistic fine patterns with payments
- 3-6 months of program history with registrations
- Events, announcements, and community features
- Staff accounts and roles
- Vendor data for acquisitions

Run this once to go from empty database to production-realistic data.
"""

import sys
import os
import asyncio
from pathlib import Path
from datetime import datetime

# Add backend to path
backend_path = Path(__file__).parent.parent
sys.path.insert(0, str(backend_path))

from sqlalchemy import text
from app.core.database import async_session_maker


async def run_seed_script(script_name: str, description: str):
    """Run a seed script and report results."""
    print(f"\n{'='*70}")
    print(f"  {description}")
    print(f"  Script: {script_name}")
    print(f"{'='*70}")

    script_path = backend_path / "scripts" / script_name

    if not script_path.exists():
        print(f"  ⚠️  Script not found: {script_path}")
        return False

    try:
        # Import and run the script
        import importlib.util
        spec = importlib.util.spec_from_file_location("seed_module", script_path)
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)

        # Most seed scripts have a main() or seed() function
        if hasattr(module, 'main'):
            if asyncio.iscoroutinefunction(module.main):
                await module.main()
            else:
                module.main()
        elif hasattr(module, 'seed_all'):
            if asyncio.iscoroutinefunction(module.seed_all):
                await module.seed_all()
            else:
                module.seed_all()
        else:
            print(f"  ⚠️  No main() or seed_all() function found in {script_name}")
            return False

        print(f"  ✅ {script_name} completed successfully")
        return True

    except Exception as e:
        print(f"  ❌ Error running {script_name}: {e}")
        import traceback
        traceback.print_exc()
        return False


async def check_database_state():
    """Check current database state."""
    print(f"\n{'='*70}")
    print("  CURRENT DATABASE STATE")
    print(f"{'='*70}\n")

    async with async_session_maker() as session:
        # Check counts
        counts = await session.execute(text("""
            SELECT
                (SELECT COUNT(*) FROM users) as users,
                (SELECT COUNT(*) FROM catalog_items) as catalog_items,
                (SELECT COUNT(*) FROM checkouts) as checkouts,
                (SELECT COUNT(*) FROM holds) as holds,
                (SELECT COUNT(*) FROM fines) as fines,
                (SELECT COUNT(*) FROM programs) as programs,
                (SELECT COUNT(*) FROM events) as events
        """))

        row = counts.fetchone()

        print(f"  Users: {row[0]}")
        print(f"  Catalog Items: {row[1]}")
        print(f"  Checkouts: {row[2]}")
        print(f"  Holds: {row[3]}")
        print(f"  Fines: {row[4]}")
        print(f"  Programs: {row[5]}")
        print(f"  Events: {row[6]}")
        print()

        return dict(
            users=row[0],
            catalog_items=row[1],
            checkouts=row[2],
            holds=row[3],
            fines=row[4],
            programs=row[5],
            events=row[6]
        )


async def seed_test_accounts():
    """Create 100+ patron accounts with varied characteristics."""
    print(f"\n{'='*70}")
    print("  SEEDING USER ACCOUNTS")
    print(f"{'='*70}")

    async with async_session_maker() as session:
        # Check existing patron count
        result = await session.execute(text(
            "SELECT COUNT(*) FROM users WHERE role = 'PATRON'"
        ))
        existing_patrons = result.scalar()

        if existing_patrons >= 100:
            print(f"  ℹ️  Already have {existing_patrons} patrons, skipping")
            return

        print(f"  Creating {100 - existing_patrons} patron accounts...")

        import random

        # Common first and last names
        first_names = [
            "James", "Mary", "John", "Patricia", "Robert", "Jennifer", "Michael", "Linda",
            "William", "Barbara", "David", "Elizabeth", "Richard", "Susan", "Joseph", "Jessica",
            "Thomas", "Sarah", "Charles", "Karen", "Christopher", "Nancy", "Daniel", "Lisa",
            "Matthew", "Betty", "Anthony", "Margaret", "Mark", "Sandra", "Donald", "Ashley",
            "Steven", "Kimberly", "Paul", "Emily", "Andrew", "Donna", "Joshua", "Michelle",
            "Kenneth", "Dorothy", "Kevin", "Carol", "Brian", "Amanda", "George", "Melissa",
            "Edward", "Deborah", "Ronald", "Stephanie", "Timothy", "Rebecca", "Jason", "Sharon",
            "Jeffrey", "Laura", "Ryan", "Cynthia", "Jacob", "Kathleen", "Gary", "Amy",
            "Nicholas", "Shirley", "Eric", "Angela", "Jonathan", "Helen", "Stephen", "Anna"
        ]

        last_names = [
            "Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis",
            "Rodriguez", "Martinez", "Hernandez", "Lopez", "Gonzalez", "Wilson", "Anderson", "Thomas",
            "Taylor", "Moore", "Jackson", "Martin", "Lee", "Perez", "Thompson", "White",
            "Harris", "Sanchez", "Clark", "Ramirez", "Lewis", "Robinson", "Walker", "Young",
            "Allen", "King", "Wright", "Scott", "Torres", "Nguyen", "Hill", "Flores",
            "Green", "Adams", "Nelson", "Baker", "Hall", "Rivera", "Campbell", "Mitchell",
            "Carter", "Roberts", "Gomez", "Phillips", "Evans", "Turner", "Diaz", "Parker",
            "Cruz", "Edwards", "Collins", "Reyes", "Stewart", "Morris", "Morales", "Murphy"
        ]

        created = 0
        for i in range(100 - existing_patrons):
            first = random.choice(first_names)
            last = random.choice(last_names)
            email = f"{first.lower()}.{last.lower()}.{random.randint(1,999)}@example.com"

            # Varied activity levels
            _ = random.choice([
                'active',  # 40% - regular users
                'active',
                'active',
                'active',
                'moderate',  # 30% - occasional users
                'moderate',
                'moderate',
                'inactive',  # 20% - rare users
                'inactive',
                'dormant'  # 10% - haven't used in months
            ])

            # Create account with proper schema
            await session.execute(text("""
                INSERT INTO users (
                    email, first_name, last_name, password_hash, role,
                    is_active, patron_status, notice_preference, address_status,
                    estate_followup_required, address_returned_mail_count,
                    reading_minutes_owed, reading_minutes_logged, failed_login_attempts,
                    email_verified, track_reading_history, discreet_receipts,
                    allow_staff_access_to_history, notification_frequency,
                    onboarding_skipped, show_tooltips, show_feature_highlights,
                    parental_consent_given, created_at
                ) VALUES (
                    :email, :first_name, :last_name, :password_hash, 'PATRON',
                    true, 'ACTIVE', 'EMAIL', 'VALID',
                    false, 0,
                    0, 0, 0,
                    true, true, false,
                    true, 'daily',
                    false, true, true,
                    true, NOW() - INTERVAL '6 months' * RANDOM()
                )
            """), {
                "email": email,
                "first_name": first,
                "last_name": last,
                "password_hash": "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5NU6bfLZCl6fe"  # "password" hashed
            })

            created += 1

        await session.commit()
        print(f"  ✅ Created {created} patron accounts")


async def seed_catalog_comprehensive():
    """Seed 500+ catalog items across all types."""
    print(f"\n{'='*70}")
    print("  SEEDING CATALOG ITEMS")
    print(f"{'='*70}")

    async with async_session_maker() as session:
        result = await session.execute(text("SELECT COUNT(*) FROM catalog_items"))
        existing = result.scalar()

        if existing >= 500:
            print(f"  ℹ️  Already have {existing} catalog items, skipping")
            return

        print(f"  Creating {500 - existing} catalog items...")

        import random

        # Sample titles for different types
        book_titles = [
            "The Silent Patient", "Where the Crawdads Sing", "Educated", "Becoming",
            "The Midnight Library", "The Four Winds", "The Vanishing Half", "Circe",
            "Normal People", "Little Fires Everywhere", "The Overstory", "The Testaments",
            "The Nickel Boys", "The Water Dancer", "Such a Fun Age", "The Dutch House",
            "The Institute", "The Outsider", "A Gentleman in Moscow", "Eleanor Oliphant",
            "All the Light We Cannot See", "The Book Thief", "The Nightingale", "Life After Life"
        ]

        authors = [
            "Alex Michaelides", "Delia Owens", "Tara Westover", "Michelle Obama",
            "Matt Haig", "Kristin Hannah", "Brit Bennett", "Madeline Miller",
            "Sally Rooney", "Celeste Ng", "Richard Powers", "Margaret Atwood",
            "Colson Whitehead", "Ta-Nehisi Coates", "Kiley Reid", "Ann Patchett",
            "Stephen King", "Fredrik Backman", "Amor Towles", "Gail Honeyman",
            "Anthony Doerr", "Markus Zusak", "Jacqueline Woodson"
        ]

        item_types = ['book', 'audiobook', 'dvd', 'cd', 'magazine', 'game']
        statuses = [
            'available',  # 70%
            'available',
            'available',
            'available',
            'available',
            'available',
            'available',
            'checked_out',  # 20%
            'checked_out',
            'on_hold',  # 5%
            'in_processing',  # 3%
            'damaged',  # 1%
            'lost'  # 1%
        ]

        created = 0
        for i in range(500 - existing):
            item_type = random.choice(item_types)
            status = random.choice(statuses)

            if item_type in ['book', 'audiobook']:
                title = random.choice(book_titles)
                author = random.choice(authors)
            else:
                title = f"{random.choice(['The', 'A', 'An'])} {random.choice(['Great', 'Amazing', 'Incredible', 'Fantastic'])} {random.choice(['Story', 'Adventure', 'Journey', 'Collection'])}"
                author = None

            # Generate simple ISBN-like number
            isbn = f"978-{random.randint(0, 9)}-{random.randint(100000, 999999)}-{random.randint(10, 99)}-{random.randint(0, 9)}" if item_type in ['book', 'audiobook'] else None

            await session.execute(text("""
                INSERT INTO catalog_items (
                    title, author, item_type, status,
                    isbn, publication_year, location,
                    barcode, cataloging_status, share_count,
                    sensitivity_level, created_at
                ) VALUES (
                    :title, :author, :item_type, :status,
                    :isbn, :year, 'Main Branch',
                    :barcode, 'CATALOGED', 0,
                    'PUBLIC', NOW() - INTERVAL '12 months' * RANDOM()
                )
            """), {
                "title": title,
                "author": author,
                "item_type": item_type,
                "status": status,
                "isbn": isbn,
                "year": random.randint(2010, 2025),
                "barcode": f"LSC{1000000 + existing + i:07d}"
            })

            created += 1

        await session.commit()
        print(f"  ✅ Created {created} catalog items")


async def seed_circulation_history():
    """Create 6 months of realistic circulation history."""
    print(f"\n{'='*70}")
    print("  SEEDING CIRCULATION HISTORY")
    print(f"{'='*70}")

    async with async_session_maker() as session:
        # Get patrons and items
        patrons_result = await session.execute(text(
            "SELECT id FROM users WHERE role = 'PATRON' LIMIT 100"
        ))
        patron_ids = [row[0] for row in patrons_result.fetchall()]

        items_result = await session.execute(text(
            "SELECT id FROM catalog_items WHERE item_type IN ('book', 'audiobook', 'dvd') LIMIT 500"
        ))
        item_ids = [row[0] for row in items_result.fetchall()]

        if not patron_ids or not item_ids:
            print("  ⚠️  Need patrons and items first. Run seed_test_accounts and seed_catalog_comprehensive")
            return

        print(f"  Creating circulation history for {len(patron_ids)} patrons and {len(item_ids)} items...")

        import random
        from datetime import timedelta

        checkouts_created = 0
        holds_created = 0

        # Active patrons check out regularly
        for patron_id in patron_ids[:60]:  # 60% active patrons
            num_checkouts = random.randint(5, 20)  # 5-20 checkouts over 6 months

            for _ in range(num_checkouts):
                item_id = random.choice(item_ids)
                checkout_date = datetime.now() - timedelta(days=random.randint(0, 180))
                due_date = checkout_date + timedelta(days=21)

                # 80% returned on time, 15% late, 5% still out
                rand = random.random()
                if rand < 0.80:
                    # Returned on time
                    return_date = checkout_date + timedelta(days=random.randint(1, 21))
                    status = 'returned'
                elif rand < 0.95:
                    # Returned late
                    return_date = due_date + timedelta(days=random.randint(1, 14))
                    status = 'returned'
                else:
                    # Still checked out
                    return_date = None
                    status = 'active'

                await session.execute(text("""
                    INSERT INTO checkouts (
                        user_id, item_id, checkout_date, due_date,
                        return_date, status, renewal_count
                    ) VALUES (
                        :user_id, :item_id, :checkout_date, :due_date,
                        :return_date, :status, :renewals
                    ) ON CONFLICT DO NOTHING
                """), {
                    "user_id": patron_id,
                    "item_id": item_id,
                    "checkout_date": checkout_date,
                    "due_date": due_date,
                    "return_date": return_date,
                    "status": status,
                    "renewals": random.randint(0, 2) if status == 'active' else 0
                })

                checkouts_created += 1

        # Create holds (some filled, some waiting)
        for patron_id in random.sample(patron_ids, 40):
            num_holds = random.randint(1, 3)

            for _ in range(num_holds):
                item_id = random.choice(item_ids)
                placed_date = datetime.now() - timedelta(days=random.randint(0, 60))

                # 60% filled, 40% still waiting
                if random.random() < 0.6:
                    status = 'filled'
                    filled_date = placed_date + timedelta(days=random.randint(1, 14))
                else:
                    status = 'pending'
                    filled_date = None

                await session.execute(text("""
                    INSERT INTO holds (
                        user_id, item_id, placed_date, status,
                        filled_date, expiration_date
                    ) VALUES (
                        :user_id, :item_id, :placed_date, :status,
                        :filled_date, :placed_date + INTERVAL '90 days'
                    ) ON CONFLICT DO NOTHING
                """), {
                    "user_id": patron_id,
                    "item_id": item_id,
                    "placed_date": placed_date,
                    "status": status,
                    "filled_date": filled_date
                })

                holds_created += 1

        await session.commit()
        print(f"  ✅ Created {checkouts_created} checkouts and {holds_created} holds")


async def seed_fines_and_payments():
    """Create realistic fine patterns with payments."""
    print(f"\n{'='*70}")
    print("  SEEDING FINES AND PAYMENTS")
    print(f"{'='*70}")

    async with async_session_maker() as session:
        # Find late checkouts
        late_checkouts = await session.execute(text("""
            SELECT id, user_id, item_id, due_date, return_date
            FROM checkouts
            WHERE return_date > due_date OR (status = 'active' AND due_date < NOW())
        """))

        fines_created = 0
        _ = 0

        for checkout_id, user_id, item_id, due_date, return_date in late_checkouts.fetchall():
            # Calculate days late
            if return_date:
                days_late = (return_date - due_date).days
            else:
                days_late = (datetime.now() - due_date).days

            if days_late <= 0:
                continue

            # $0.25 per day
            amount = min(days_late * 0.25, 10.00)  # Cap at $10

            # Create fine
            await session.execute(text("""
                INSERT INTO fines (
                    user_id, item_id, checkout_id,
                    fine_type, amount, amount_paid,
                    status, assessed_date, reason
                ) VALUES (
                    :user_id, :item_id, :checkout_id,
                    'overdue', :amount, :amount_paid,
                    :status, :due_date, :reason
                ) ON CONFLICT DO NOTHING
            """), {
                "user_id": user_id,
                "item_id": item_id,
                "checkout_id": checkout_id,
                "amount": amount,
                "amount_paid": amount if return_date and random.random() < 0.7 else 0,
                "status": 'paid' if return_date and random.random() < 0.7 else 'unpaid',
                "due_date": due_date,
                "reason": f"{days_late} days overdue"
            })

            fines_created += 1

        await session.commit()
        print(f"  ✅ Created {fines_created} fines")


async def main():
    """Run all seeding in correct order."""
    print(f"\n{'#'*70}")
    print("  PRODUCTION-REALISTIC DATABASE SEEDING")
    print(f"  {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print(f"{'#'*70}")

    # 1. Check current state
    initial_state = await check_database_state()

    # 2. Seed users (patrons, staff, admins)
    await seed_test_accounts()

    # 3. Seed catalog items
    await seed_catalog_comprehensive()

    # 4. Seed base content (events, announcements, courses)
    await run_seed_script(
        "seed_comprehensive.py",
        "📚 Seeding base library content (catalog, events, announcements)"
    )

    # 5. Seed circulation history
    await seed_circulation_history()

    # 6. Seed fines
    await seed_fines_and_payments()

    # 7. Seed programs
    await run_seed_script(
        "seed_programs_sql.py",
        "📅 Seeding 3-6 months of programs and registrations"
    )

    # 8. Seed reading programs
    await run_seed_script(
        "seed_reading_programs.py",
        "📖 Seeding reading programs and challenges"
    )

    # 9. Check final state
    print(f"\n{'='*70}")
    print("  FINAL DATABASE STATE")
    print(f"{'='*70}\n")

    final_state = await check_database_state()

    print(f"\n{'='*70}")
    print("  SEEDING SUMMARY")
    print(f"{'='*70}\n")

    print(f"  Users: {initial_state['users']} → {final_state['users']} (+{final_state['users'] - initial_state['users']})")
    print(f"  Catalog Items: {initial_state['catalog_items']} → {final_state['catalog_items']} (+{final_state['catalog_items'] - initial_state['catalog_items']})")
    print(f"  Checkouts: {initial_state['checkouts']} → {final_state['checkouts']} (+{final_state['checkouts'] - initial_state['checkouts']})")
    print(f"  Holds: {initial_state['holds']} → {final_state['holds']} (+{final_state['holds'] - initial_state['holds']})")
    print(f"  Fines: {initial_state['fines']} → {final_state['fines']} (+{final_state['fines'] - initial_state['fines']})")
    print(f"  Programs: {initial_state['programs']} → {final_state['programs']} (+{final_state['programs'] - initial_state['programs']})")
    print(f"  Events: {initial_state['events']} → {final_state['events']} (+{final_state['events'] - initial_state['events']})")

    print(f"\n{'#'*70}")
    print("  ✅ PRODUCTION-REALISTIC SEEDING COMPLETE!")
    print(f"{'#'*70}\n")

    print("Your database now looks like a library that's been operating for months! 🎉")
    print()


if __name__ == "__main__":
    asyncio.run(main())
