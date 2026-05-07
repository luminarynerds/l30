# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Comprehensive seed data for reading programs in L30.

Creates:
1. All required reading programs (summer, winter, upcoming, completed, by age group)
2. Sample user registrations across programs
3. Reading log entries with varied progress levels (just started, halfway, completed)
4. Badge/achievement definitions and unlocks
5. Progress tracking data
"""

import asyncio
import logging
from datetime import datetime, date, timedelta
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import AsyncSessionLocal

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


async def seed_reading_programs_complete(session: AsyncSession):
    """Seed complete reading program ecosystem with sample data."""

    try:
        # Get or create users for data
        result = await session.execute(text("SELECT id FROM users LIMIT 1"))
        admin_user_id = result.scalar_one_or_none()

        if not admin_user_id:
            logger.error("❌ No users found. Run bootstrap seed first.")
            return False

        # Check if already seeded
        programs_count = await session.execute(text("SELECT COUNT(*) FROM reading_programs"))
        if programs_count.scalar() > 0:
            logger.info("  → Reading programs already seeded. Skipping.")
            return True

        logger.info("🌱 Starting comprehensive reading program seeding...")

        # ===== 1. READING PROGRAMS =====
        logger.info("Creating comprehensive reading programs...")

        today = date.today()
        program_data = [
            # Active Programs
            (
                "Summer Reading Challenge 2026",
                "Read 10 books this summer and win prizes! For elementary ages.",
                "summer",
                "Elementary",
                6,
                12,
                (today.replace(month=6, day=15)),
                (today.replace(month=8, day=31)),
                "books",
                10,
                True,
            ),
            (
                "Winter Reading Adventure",
                "Cozy up with great books this winter! Read 6 books.",
                "winter",
                "All Ages",
                5,
                99,
                (today.replace(month=12, day=1)),
                ((today + timedelta(days=90)).replace(month=2, day=28)),
                "books",
                6,
                True,
            ),
            (
                "Teen Summer Tech Readers 2026",
                "Read about technology and science! For teens 13-18.",
                "summer",
                "Teen",
                13,
                18,
                (today.replace(month=6, day=1)),
                (today.replace(month=8, day=31)),
                "books",
                8,
                True,
            ),
            (
                "Adult Book Club Challenge 2026",
                "Join our summer book club! Read and discuss with other adults.",
                "summer",
                "Adult",
                19,
                64,
                (today.replace(month=6, day=1)),
                (today.replace(month=8, day=31)),
                "books",
                5,
                True,
            ),
            (
                "Family Reading Bonding",
                "Read together as a family! All ages welcome.",
                "year_round",
                "All Ages",
                0,
                99,
                (today.replace(month=1, day=1)),
                (today.replace(month=12, day=31)),
                "minutes",
                500,
                True,
            ),
            # Upcoming Programs
            (
                "Spring Reading Marathon 2026",
                "Upcoming spring challenge - sign up now!",
                "special",
                "All Ages",
                5,
                99,
                (today.replace(month=3, day=21)),
                (today.replace(month=5, day=20)),
                "books",
                7,
                False,  # Not yet active
            ),
            (
                "Summer Reading for Seniors 2026",
                "Large print and audiobook reading challenge for seniors (65+).",
                "summer",
                "Senior",
                65,
                120,
                (today.replace(month=6, day=15)),
                (today.replace(month=8, day=31)),
                "books",
                4,
                False,  # Upcoming
            ),
            # Completed Programs
            (
                "Fall Reading Challenge 2025",
                "Completed fall challenge - results available in library.",
                "special",
                "Children",
                6,
                12,
                (date(2025, 9, 1)),
                (date(2025, 11, 30)),
                "books",
                6,
                False,  # Completed
            ),
            (
                "Winter Reading Adventure 2024-2025",
                "Last year's winter challenge - now closed.",
                "winter",
                "All Ages",
                5,
                99,
                (date(2024, 12, 1)),
                (date(2025, 2, 28)),
                "books",
                6,
                False,  # Completed
            ),
            # School Partnership
            (
                "Elementary School Reading Partnership",
                "Year-round reading program for Somewhere Up North Elementary students.",
                "year_round",
                "Elementary",
                5,
                11,
                (date(2024, 9, 1)),
                (date(2025, 6, 30)),
                "minutes",
                1000,
                True,
            ),
        ]

        # Insert programs
        for prog_data in program_data:
            await session.execute(
                text("""
                INSERT INTO reading_programs
                (name, description, program_type, age_group, target_age_min, target_age_max,
                 start_date, end_date, reading_goal_type, reading_goal_value, is_active,
                 is_school_program, created_by_id, grade_levels, reading_levels)
                VALUES (:name, :desc, :ptype, :age_group, :age_min, :age_max, :start, :end,
                        :goal_type, :goal_value, :is_active, false, :user_id, '[]'::json, '[]'::json)
            """),
                {
                    "name": prog_data[0],
                    "desc": prog_data[1],
                    "ptype": prog_data[2],
                    "age_group": prog_data[3],
                    "age_min": prog_data[4],
                    "age_max": prog_data[5],
                    "start": prog_data[6],
                    "end": prog_data[7],
                    "goal_type": prog_data[8],
                    "goal_value": prog_data[9],
                    "is_active": prog_data[10],
                    "user_id": admin_user_id,
                },
            )

        logger.info("✅ Created 10 reading programs")

        # ===== 2. BADGE/ACHIEVEMENT DEFINITIONS =====
        logger.info("Creating badge definitions...")

        badge_data = [
            ("first-book", "First Book Read", "Completed your first book!"),
            ("bookworm", "Bookworm", "Read 5 books"),
            ("speed-reader", "Speed Reader", "Read 10 books"),
            ("streak-7", "Week Warrior", "Logged reading 7 days in a row"),
            ("streak-30", "Monthly Master", "Logged reading 30 days in a row"),
            ("page-turner", "Page Turner", "Read 1000 pages"),
            ("genre-explorer", "Genre Explorer", "Read books from 5 different genres"),
            ("night-owl", "Night Owl", "Logged reading late at night 10 times"),
            ("early-bird", "Early Bird", "Logged reading in the morning 10 times"),
        ]

        for badge_id, badge_name, badge_desc in badge_data:
            await session.execute(
                text("""
                INSERT INTO reading_achievements_metadata
                (badge_id, badge_name, badge_description, created_at)
                VALUES (:bid, :name, :desc, NOW())
                ON CONFLICT (badge_id) DO NOTHING
            """),
                {"bid": badge_id, "name": badge_name, "desc": badge_desc},
            )

        logger.info("✅ Created 9 badge definitions")

        # ===== 3. CREATE SAMPLE USERS WITH REGISTRATIONS AND LOGS =====
        logger.info("Creating sample user registrations and reading logs...")

        # Get first few users (or create test users if needed)
        result = await session.execute(
            text("SELECT id, first_name FROM users WHERE patron_status = 'active' LIMIT 5")
        )
        sample_users = result.fetchall()

        if len(sample_users) < 5:
            logger.warning(f"⚠️  Only {len(sample_users)} active users found, using for sample data")

        # Get programs created
        result = await session.execute(
            text("""
            SELECT id, name, program_type, start_date, end_date, reading_goal_value, reading_goal_type
            FROM reading_programs
            WHERE is_active = true
            ORDER BY created_at DESC
            LIMIT 5
        """)
        )
        active_programs = result.fetchall()

        for user_id, user_name in sample_users[:3]:
            for program in active_programs[:2]:  # Register each user in 2-3 programs
                prog_id = program[0]
                prog_start = program[3]
                prog_end = program[4]
                goal_value = program[5]
                goal_type = program[6]

                # Create registration
                result = await session.execute(
                    text("""
                    INSERT INTO reading_registrations (user_id, program_id, registered_at, goal_target)
                    VALUES (:uid, :pid, NOW(), :goal)
                    RETURNING id
                """),
                    {"uid": user_id, "pid": prog_id, "goal": goal_value},
                )
                reg_id = result.scalar()

                # Create varied progress logs
                days_elapsed = (today - prog_start).days if prog_start < today else 0

                if days_elapsed > 0:
                    # Calculate progress scenarios
                    if days_elapsed > 60:
                        # Completed scenario
                        log_entries = [
                            (goal_value * 0.25, 1),  # 25% progress
                            (goal_value * 0.50, 2),  # 50% progress
                            (goal_value * 0.75, 3),  # 75% progress
                            (goal_value, 5),  # Completed (might exceed goal)
                        ]
                    elif days_elapsed > 30:
                        # Halfway scenario
                        log_entries = [(goal_value * 0.25, 1), (goal_value * 0.50, 2)]
                    else:
                        # Just started scenario
                        log_entries = [(goal_value * 0.10, 1)]

                    for idx, (progress, books) in enumerate(log_entries):
                        log_date = prog_start + timedelta(
                            days=int((idx + 1) * days_elapsed / (len(log_entries) + 1))
                        )
                        minutes = int(progress * 6) if goal_type == "minutes" else int(progress * 30)

                        await session.execute(
                            text("""
                            INSERT INTO reading_log_entries
                            (registration_id, logged_at, books_read, minutes_read, pages_read,
                             title, author, notes, rating)
                            VALUES (:reg, :logged, :books, :mins, :pages, :title, :author, :notes, :rating)
                        """),
                            {
                                "reg": reg_id,
                                "logged": log_date,
                                "books": books,
                                "mins": minutes,
                                "pages": int(minutes / 2),  # Rough estimate: 1 page per 2 minutes
                                "title": f"Sample Book {idx + 1}",
                                "author": f"Author Name",
                                "notes": "Sample reading log entry for verification",
                                "rating": 4,
                            },
                        )

        logger.info("✅ Created registrations and reading logs for sample users")

        # ===== 4. CREATE BADGE UNLOCKS =====
        logger.info("Creating sample badge unlocks...")

        result = await session.execute(
            text("""
            SELECT DISTINCT rr.user_id, rp.id
            FROM reading_registrations rr
            JOIN reading_programs rp ON rr.program_id = rp.id
            LIMIT 3
        """)
        )
        user_program_pairs = result.fetchall()

        badges_to_assign = [
            ("first-book", "Completed your first book!"),
            ("bookworm", "Read 5 books"),
            ("speed-reader", "Read 10 books"),
        ]

        for idx, (user_id, prog_id) in enumerate(user_program_pairs[:5]):
            badge = badges_to_assign[idx % len(badges_to_assign)]
            await session.execute(
                text("""
                INSERT INTO reading_achievements (user_id, program_id, badge_id, badge_name, badge_description, unlocked_at)
                VALUES (:uid, :pid, :bid, :name, :desc, NOW())
                ON CONFLICT DO NOTHING
            """),
                {
                    "uid": user_id,
                    "pid": prog_id,
                    "bid": badge[0],
                    "name": badge[1],
                    "desc": badge[1],
                },
            )

        logger.info("✅ Created sample badge unlocks")

        # ===== 5. COMMIT ALL CHANGES =====
        await session.commit()
        logger.info("\n✅ All reading program seed data committed successfully!\n")
        return True

    except Exception as e:
        logger.error(f"❌ Error: {e}", exc_info=True)
        await session.rollback()
        return False


async def main():
    async with AsyncSessionLocal() as session:
        await seed_reading_programs_complete(session)


if __name__ == "__main__":
    asyncio.run(main())
