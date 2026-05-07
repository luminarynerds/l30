#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Complete Activity Seeding - Circulation, Fines, Programs, Events
================================================================
Adds 6 months of realistic library activity to make database production-ready.

Creates:
- Checkout history (active, returned, overdue)
- Hold queues and fulfilled holds
- Overdue fines with payment patterns
- 3-6 months of programs with registrations
- Upcoming events and announcements

Uses direct SQL to avoid ORM relationship issues.
"""

import sys
import asyncio
from pathlib import Path
from datetime import datetime, timedelta, time, timezone
import random

backend_path = Path(__file__).parent.parent
sys.path.insert(0, str(backend_path))

from sqlalchemy import text
from app.core.database import async_session_maker


async def seed_circulation_history():
    """Create 6 months of checkout history."""
    print(f"\n{'='*70}")
    print("  SEEDING CIRCULATION HISTORY")
    print(f"{'='*70}")

    async with async_session_maker() as session:
        # Get patrons and available items
        patrons = await session.execute(text(
            "SELECT id FROM users WHERE role = 'PATRON' ORDER BY RANDOM() LIMIT 100"
        ))
        patron_ids = [row[0] for row in patrons.fetchall()]

        items = await session.execute(text(
            "SELECT id FROM catalog_items WHERE item_type IN ('book', 'audiobook', 'dvd') LIMIT 400"
        ))
        item_ids = [row[0] for row in items.fetchall()]

        if not patron_ids or not item_ids:
            print("  ⚠️  Need patrons and items first")
            return

        print(f"  Creating circulation history for {len(patron_ids)} patrons...")

        checkouts_created = 0
        now = datetime.now()

        # Active patrons (60%) - regular borrowers
        for patron_id in patron_ids[:60]:
            num_checkouts = random.randint(8, 25)  # 8-25 checkouts over 6 months

            for _ in range(num_checkouts):
                item_id = random.choice(item_ids)

                # Checkout date in past 6 months
                days_ago = random.randint(0, 180)
                checked_out_at = now - timedelta(days=days_ago)
                due_date = checked_out_at + timedelta(days=21)

                # Determine status
                # Most should be returned to avoid unique constraint on active checkouts
                if days_ago < 21 and random.random() < 0.15:  # Only 15% still active
                    # Recent checkout - still active
                    status = 'active'
                    returned_at = None
                    renewal_count = random.randint(0, 2)
                elif random.random() < 0.85:
                    # 85% returned on time or slightly late
                    days_late = random.randint(-5, 7)
                    returned_at = due_date + timedelta(days=days_late)
                    status = 'returned'
                    renewal_count = 0
                else:
                    # 15% returned very late or overdue
                    if random.random() < 0.7:
                        days_late = random.randint(8, 30)
                        returned_at = due_date + timedelta(days=days_late)
                        status = 'returned'
                    else:
                        returned_at = None
                        status = 'overdue'
                    renewal_count = random.randint(0, 1)

                try:
                    await session.execute(text("""
                        INSERT INTO checkouts (
                            user_id, item_id, status,
                            checked_out_at, due_date, returned_at,
                            renewal_count, last_overdue_days_processed
                        ) VALUES (
                            :user_id, :item_id, :status,
                            :checked_out_at, :due_date, :returned_at,
                            :renewal_count, 0
                        ) ON CONFLICT DO NOTHING
                    """), {
                        "user_id": patron_id,
                        "item_id": item_id,
                        "status": status,
                        "checked_out_at": checked_out_at,
                        "due_date": due_date,
                        "returned_at": returned_at,
                        "renewal_count": renewal_count
                    })
                    checkouts_created += 1
                except Exception:
                    # Skip on error
                    continue

        # Moderate users (30%) - occasional borrowers
        for patron_id in patron_ids[60:90]:
            num_checkouts = random.randint(3, 8)

            for _ in range(num_checkouts):
                item_id = random.choice(item_ids)
                days_ago = random.randint(0, 180)
                checked_out_at = now - timedelta(days=days_ago)
                due_date = checked_out_at + timedelta(days=21)

                if days_ago >= 21:
                    returned_at = due_date + timedelta(days=random.randint(-2, 5))
                    status = 'returned'
                else:
                    returned_at = None
                    status = 'active'

                try:
                    await session.execute(text("""
                        INSERT INTO checkouts (
                            user_id, item_id, status,
                            checked_out_at, due_date, returned_at,
                            renewal_count, last_overdue_days_processed
                        ) VALUES (
                            :user_id, :item_id, :status,
                            :checked_out_at, :due_date, :returned_at,
                            :renewal_count, 0
                        ) ON CONFLICT DO NOTHING
                    """), {
                        "user_id": patron_id,
                        "item_id": item_id,
                        "status": status,
                        "checked_out_at": checked_out_at,
                        "due_date": due_date,
                        "returned_at": returned_at,
                        "renewal_count": 0
                    })
                    checkouts_created += 1
                except Exception:
                    continue

        await session.commit()
        print(f"  ✅ Created {checkouts_created} checkout records")


async def seed_holds():
    """Create hold queues."""
    print(f"\n{'='*70}")
    print("  SEEDING HOLD QUEUES")
    print(f"{'='*70}")

    async with async_session_maker() as session:
        patrons = await session.execute(text(
            "SELECT id FROM users WHERE role = 'PATRON' ORDER BY RANDOM() LIMIT 50"
        ))
        patron_ids = [row[0] for row in patrons.fetchall()]

        # Get popular items (those checked out)
        items = await session.execute(text(
            "SELECT DISTINCT item_id FROM checkouts WHERE status = 'active' LIMIT 30"
        ))
        item_ids = [row[0] for row in items.fetchall()]

        if not item_ids:
            print("  ℹ️  No checked out items for holds")
            return

        holds_created = 0
        now = datetime.now()

        for patron_id in patron_ids:
            # 40% of patrons have holds
            if random.random() < 0.4:
                num_holds = random.randint(1, 3)

                for _ in range(num_holds):
                    item_id = random.choice(item_ids)
                    days_ago = random.randint(1, 60)
                    placed_date = now - timedelta(days=days_ago)

                    # 30% filled, 70% still pending
                    if random.random() < 0.3:
                        status = 'filled'
                        filled_date = placed_date + timedelta(days=random.randint(1, 14))
                        expiration_date = filled_date + timedelta(days=7)
                    else:
                        status = 'pending'
                        filled_date = None
                        expiration_date = placed_date + timedelta(days=90)

                    try:
                        await session.execute(text("""
                            INSERT INTO holds (
                                user_id, item_id, status,
                                placed_date, filled_date, expiration_date
                            ) VALUES (
                                :user_id, :item_id, :status,
                                :placed_date, :filled_date, :expiration_date
                            )
                        """), {
                            "user_id": patron_id,
                            "item_id": item_id,
                            "status": status,
                            "placed_date": placed_date,
                            "filled_date": filled_date,
                            "expiration_date": expiration_date
                        })
                        holds_created += 1
                    except Exception:
                        continue

        await session.commit()
        print(f"  ✅ Created {holds_created} holds")


async def seed_fines():
    """Create overdue fines with payment patterns."""
    print(f"\n{'='*70}")
    print("  SEEDING FINES & PAYMENTS")
    print(f"{'='*70}")

    async with async_session_maker() as session:
        # Find late returns
        late_checkouts = await session.execute(text("""
            SELECT id, user_id, item_id, due_date, returned_at
            FROM checkouts
            WHERE (returned_at > due_date) OR (status = 'overdue' AND due_date < NOW())
            LIMIT 200
        """))

        fines_created = 0

        for checkout_id, user_id, item_id, due_date, returned_at in late_checkouts.fetchall():
            # Calculate days late
            now_tz = datetime.now(timezone.utc)
            if returned_at:
                days_late = (returned_at - due_date).days
            else:
                days_late = (now_tz - due_date).days

            if days_late <= 0:
                continue

            # $0.25 per day, cap at $10
            amount = min(days_late * 0.25, 10.00)

            # Payment patterns: 70% paid, 20% partial, 10% unpaid
            rand = random.random()
            if rand < 0.70:
                amount_paid = amount
                status = 'paid'
            elif rand < 0.90:
                amount_paid = round(amount * random.uniform(0.3, 0.8), 2)
                status = 'partial'
            else:
                amount_paid = 0.00
                status = 'unpaid'

            try:
                await session.execute(text("""
                    INSERT INTO fines (
                        user_id, item_id, checkout_id,
                        fine_type, amount, amount_paid,
                        status, assessed_date, reason
                    ) VALUES (
                        :user_id, :item_id, :checkout_id,
                        'overdue', :amount, :amount_paid,
                        :status, :due_date, :reason
                    )
                """), {
                    "user_id": user_id,
                    "item_id": item_id,
                    "checkout_id": checkout_id,
                    "amount": amount,
                    "amount_paid": amount_paid,
                    "status": status,
                    "due_date": due_date,
                    "reason": f"{days_late} days overdue"
                })
                fines_created += 1
            except Exception:
                continue

        await session.commit()
        print(f"  ✅ Created {fines_created} fines")


async def seed_programs():
    """Create 3-6 months of library programs."""
    print(f"\n{'='*70}")
    print("  SEEDING LIBRARY PROGRAMS")
    print(f"{'='*70}")

    async with async_session_maker() as session:
        # Get patron IDs for registrations
        patrons = await session.execute(text(
            "SELECT id FROM users WHERE role = 'PATRON' LIMIT 100"
        ))
        patron_ids = [row[0] for row in patrons.fetchall()]

        programs_data = [
            # Children's programs
            ("Toddler Time", "storytime", "children", "Interactive storytime for ages 0-3"),
            ("LEGO Building", "arts_crafts", "children", "Creative construction challenges"),
            ("Science Explorers", "stem", "children", "Hands-on science experiments"),

            # Teen programs
            ("YA Book Club", "book_club", "teen", "Young adult fiction discussion"),
            ("Teen Art Studio", "arts_crafts", "teen", "Painting and mixed media"),
            ("Robotics Workshop", "stem", "teen", "Build and program robots"),

            # Adult programs
            ("Mystery Book Club", "book_club", "adult", "Monthly mystery novels"),
            ("Smartphone Basics", "technology", "adult", "Learn your smartphone"),
            ("Resume Workshop", "workshop", "adult", "Build professional resumes"),

            # Senior programs
            ("Tech Help Tuesday", "technology", "senior", "One-on-one tech help"),
            ("Silver Readers", "book_club", "senior", "Book club with large print"),

            # All ages
            ("Family Storytime", "storytime", "all_ages", "Stories for everyone"),
            ("Game Night", "recreational", "all_ages", "Board games and fun"),
        ]

        facilitators = ["Sarah Johnson", "Michael Chen", "Emily Rodriguez", "David Kim"]
        locations = ["Community Room A", "Children's Area", "Teen Zone", "Computer Lab", "Main Room"]

        programs_created = 0
        registrations_created = 0
        now = datetime.now()

        # Create programs over 6 month span
        for weeks_offset in range(-12, 12):  # -12 weeks ago to +12 weeks future
            program_date = now.date() + timedelta(weeks=weeks_offset)

            # Skip most weekends
            if program_date.weekday() >= 5 and random.random() < 0.7:
                continue

            # 1-2 programs per week
            for _ in range(random.randint(1, 2)):
                title, prog_type, audience, description = random.choice(programs_data)

                # Time slots
                hour = random.choice([10, 14, 18])
                start_time = time(hour=hour, minute=random.choice([0, 30]))
                end_time = time(hour=hour + 1, minute=random.choice([0, 30]))

                # Capacity
                max_capacity = random.randint(15, 30)

                # Status based on date
                if program_date < now.date():
                    status = 'completed'
                elif program_date == now.date():
                    status = 'in_progress'
                else:
                    status = 'scheduled'

                try:
                    result = await session.execute(text("""
                        INSERT INTO programs (
                            title, description, program_type, audience,
                            program_date, start_time, end_time,
                            location_name, is_virtual, max_capacity,
                            registration_required, expected_attendance,
                            actual_attendance, status, facilitator_name,
                            registered_count, attended_count
                        ) VALUES (
                            :title, :desc, :type, :audience,
                            :date, :start, :end,
                            :location, false, :capacity,
                            :reg_req, :expected,
                            0, :status, :facilitator,
                            0, 0
                        ) RETURNING id
                    """), {
                        "title": title,
                        "desc": description,
                        "type": prog_type,
                        "audience": audience,
                        "date": program_date,
                        "start": start_time,
                        "end": end_time,
                        "location": random.choice(locations),
                        "capacity": max_capacity,
                        "reg_req": prog_type != 'storytime',
                        "expected": random.randint(int(max_capacity * 0.6), max_capacity),
                        "status": status,
                        "facilitator": random.choice(facilitators)
                    })

                    program_id = result.scalar_one()
                    programs_created += 1

                    # Add registrations for completed programs
                    if status == 'completed' and prog_type != 'storytime' and patron_ids:
                        num_registered = random.randint(int(max_capacity * 0.5), min(max_capacity, len(patron_ids)))
                        selected_patrons = random.sample(patron_ids, min(num_registered, len(patron_ids)))

                        attended_count = 0
                        for patron_id in selected_patrons:
                            attended = random.choice([True, True, True, False])  # 75% attendance

                            await session.execute(text("""
                                INSERT INTO program_registrations (
                                    program_id, patron_id, status, attended,
                                    attended_at, age_group, resident_status,
                                    registered_at
                                ) VALUES (
                                    :prog_id, :patron_id, :status, :attended,
                                    :attended_at, :age_group, :resident,
                                    :reg_at
                                )
                            """), {
                                "prog_id": program_id,
                                "patron_id": patron_id,
                                "status": 'attended' if attended else 'no_show',
                                "attended": attended,
                                "attended_at": datetime.combine(program_date, start_time) if attended else None,
                                "age_group": random.choice(['child_0_5', 'child_6_12', 'teen_13_18', 'adult_19_64', 'senior_65_plus']),
                                "resident": random.choice(['resident', 'non_resident']),
                                "reg_at": program_date - timedelta(days=random.randint(1, 14))
                            })

                            registrations_created += 1
                            if attended:
                                attended_count += 1

                        # Update program counts
                        await session.execute(text("""
                            UPDATE programs
                            SET registered_count = :reg, attended_count = :att, actual_attendance = :att
                            WHERE id = :id
                        """), {
                            "reg": len(selected_patrons),
                            "att": attended_count,
                            "id": program_id
                        })

                except Exception as e:
                    if "duplicate" not in str(e).lower():
                        print(f"    Warning: {e}")
                    continue

        await session.commit()
        print(f"  ✅ Created {programs_created} programs")
        print(f"  ✅ Created {registrations_created} registrations")


async def main():
    """Run all activity seeding."""
    print(f"\n{'#'*70}")
    print("  COMPLETE ACTIVITY SEEDING")
    print(f"  {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print(f"{'#'*70}")

    await seed_circulation_history()
    await seed_holds()
    await seed_fines()
    await seed_programs()

    # Final summary
    async with async_session_maker() as session:
        summary = await session.execute(text("""
            SELECT
                'Checkouts' as entity, COUNT(*)::text as count FROM checkouts
            UNION ALL SELECT 'Holds', COUNT(*)::text FROM holds
            UNION ALL SELECT 'Fines', COUNT(*)::text FROM fines
            UNION ALL SELECT 'Programs', COUNT(*)::text FROM programs
            UNION ALL SELECT 'Program Registrations', COUNT(*)::text FROM program_registrations
        """))

        print(f"\n{'='*70}")
        print("  ACTIVITY SEEDING SUMMARY")
        print(f"{'='*70}\n")

        for entity, count in summary.fetchall():
            print(f"  {entity}: {count}")

    print(f"\n{'#'*70}")
    print("  ✅ ACTIVITY SEEDING COMPLETE!")
    print(f"{'#'*70}\n")


if __name__ == "__main__":
    asyncio.run(main())
