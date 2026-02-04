#!/usr/bin/env python3
"""
Reading Programs Seeder for Little Schitt Creek Regional Library
Seeds reading programs data for the public reading programs pages
"""
import sys
import os
from pathlib import Path
from datetime import datetime, date, timedelta, timezone
import asyncio
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

backend_path = Path(__file__).parent.parent
sys.path.insert(0, str(backend_path))

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+asyncpg://lsc:MIGn7nVocgKpOgiZ0Lo81gS-OJ1VfE_n@database:5432/lsc_library")
engine = create_async_engine(DATABASE_URL)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


def get_reading_programs():
    """Generate reading programs for different audiences and seasons."""
    today = date.today()
    current_year = today.year

    programs = [
        # Summer Reading Programs
        {
            "name": "Summer Reading Challenge 2026 - Kids",
            "description": "Read your way through summer! Log books and minutes to earn prizes and badges. Perfect for children ages 0-12. Read 20 books or 1,000 minutes to complete the challenge and earn your certificate!",
            "program_type": "summer",
            "age_group": "Children",
            "target_age_min": 0,
            "target_age_max": 12,
            "start_date": date(current_year, 6, 1),
            "end_date": date(current_year, 8, 15),
            "reading_goal_type": "books",
            "reading_goal_value": 20,
            "is_active": True,
        },
        {
            "name": "Summer Reading Challenge 2026 - Teens",
            "description": "Level up your summer with books! Track your reading, unlock achievements, and compete with friends. For teens ages 13-18. Goal: Read 10 books or 2,000 minutes.",
            "program_type": "summer",
            "age_group": "Teens",
            "target_age_min": 13,
            "target_age_max": 18,
            "start_date": date(current_year, 6, 1),
            "end_date": date(current_year, 8, 15),
            "reading_goal_type": "books",
            "reading_goal_value": 10,
            "is_active": True,
        },
        {
            "name": "Summer Reading Challenge 2026 - Adults",
            "description": "Rediscover the joy of reading this summer! Join our adult summer reading program and explore new genres, participate in book discussions, and win prizes. Goal: Read 5 books.",
            "program_type": "summer",
            "age_group": "Adults",
            "target_age_min": 18,
            "target_age_max": None,
            "start_date": date(current_year, 6, 1),
            "end_date": date(current_year, 8, 15),
            "reading_goal_type": "books",
            "reading_goal_value": 5,
            "is_active": True,
        },
        # Winter Reading Program
        {
            "name": "Cozy Winter Reading Challenge 2026",
            "description": "Beat the winter blues with books! Track your reading during the cold months and earn cozy rewards. Open to all ages. Goal: 500 minutes of reading.",
            "program_type": "winter",
            "age_group": "All Ages",
            "target_age_min": None,
            "target_age_max": None,
            "start_date": date(current_year, 1, 1),
            "end_date": date(current_year, 2, 28),
            "reading_goal_type": "minutes",
            "reading_goal_value": 500,
            "is_active": True,
        },
        # Year-Round Programs
        {
            "name": "1000 Books Before Kindergarten",
            "description": "Start your child's reading journey early! Track 1,000 books read aloud to your child before they start kindergarten. It's easier than you think - just 3 books a day gets you there in about a year!",
            "program_type": "year_round",
            "age_group": "Children",
            "target_age_min": 0,
            "target_age_max": 5,
            "start_date": date(current_year, 1, 1),
            "end_date": date(current_year + 2, 12, 31),
            "reading_goal_type": "books",
            "reading_goal_value": 1000,
            "is_active": True,
        },
        {
            "name": "Read to Reduce",
            "description": "Our signature program for school-age children! Log reading minutes to 'pay down' a virtual reading balance. Great for building reading habits and tracking progress. Contact us to set up your balance.",
            "program_type": "year_round",
            "age_group": "Children",
            "target_age_min": 5,
            "target_age_max": 14,
            "start_date": date(current_year, 1, 1),
            "end_date": date(current_year, 12, 31),
            "reading_goal_type": "minutes",
            "reading_goal_value": 1200,
            "is_active": True,
        },
        {
            "name": "Adult Book Bingo 2026",
            "description": "Challenge yourself to read outside your comfort zone! Complete rows on your bingo card by reading books that fit different categories. Each bingo earns an entry into our quarterly prize drawing.",
            "program_type": "year_round",
            "age_group": "Adults",
            "target_age_min": 18,
            "target_age_max": None,
            "start_date": date(current_year, 1, 1),
            "end_date": date(current_year, 12, 31),
            "reading_goal_type": "books",
            "reading_goal_value": 25,
            "is_active": True,
        },
        # Special Programs
        {
            "name": "March is Reading Month Challenge",
            "description": "Celebrate National Reading Month with us! A special month-long reading challenge for families. Read together 15 minutes a day and track your progress.",
            "program_type": "special",
            "age_group": "All Ages",
            "target_age_min": None,
            "target_age_max": None,
            "start_date": date(current_year, 3, 1),
            "end_date": date(current_year, 3, 31),
            "reading_goal_type": "minutes",
            "reading_goal_value": 450,
            "is_active": True,
        },
        {
            "name": "Indigenous Authors Spotlight",
            "description": "Join us in celebrating Indigenous authors and stories. Read books by Indigenous authors and participate in special programs and discussions throughout November.",
            "program_type": "special",
            "age_group": "All Ages",
            "target_age_min": None,
            "target_age_max": None,
            "start_date": date(current_year, 11, 1),
            "end_date": date(current_year, 11, 30),
            "reading_goal_type": "books",
            "reading_goal_value": 3,
            "is_active": True,
        },
        {
            "name": "Spooky Season Reading Challenge",
            "description": "Get into the Halloween spirit with spooky reads! Mystery, horror, thrillers, or just cozy autumn vibes - whatever gives you chills. Open to teens and adults.",
            "program_type": "special",
            "age_group": "Teens",
            "target_age_min": 13,
            "target_age_max": None,
            "start_date": date(current_year, 10, 1),
            "end_date": date(current_year, 10, 31),
            "reading_goal_type": "books",
            "reading_goal_value": 4,
            "is_active": True,
        },
    ]

    return programs


async def seed_reading_programs():
    """Seed reading programs for public pages."""
    print("=" * 70)
    print("📚 LSC Library Reading Programs Seeder")
    print("=" * 70)

    programs = get_reading_programs()

    try:
        async with async_session() as session:
            # Get a user ID for created_by_id (optional field but good to have)
            result = await session.execute(
                text("SELECT id FROM users WHERE role IN ('ADMIN', 'STAFF') LIMIT 1")
            )
            row = result.fetchone()
            created_by_id = row[0] if row else None

            added = 0
            for program in programs:
                # Check if program already exists
                result = await session.execute(
                    text("SELECT id FROM reading_programs WHERE name = :name"),
                    {"name": program["name"]}
                )
                if result.fetchone():
                    print(f"  ℹ️  '{program['name']}' already exists, skipping")
                    continue

                # Insert program
                await session.execute(
                    text("""
                        INSERT INTO reading_programs
                        (name, description, program_type, age_group, target_age_min, target_age_max,
                         start_date, end_date, reading_goal_type, reading_goal_value, is_active,
                         created_by_id)
                        VALUES
                        (:name, :description, :program_type, :age_group, :target_age_min, :target_age_max,
                         :start_date, :end_date, :reading_goal_type, :reading_goal_value, :is_active,
                         :created_by_id)
                    """),
                    {
                        "name": program["name"],
                        "description": program["description"],
                        "program_type": program["program_type"],
                        "age_group": program["age_group"],
                        "target_age_min": program["target_age_min"],
                        "target_age_max": program["target_age_max"],
                        "start_date": program["start_date"],
                        "end_date": program["end_date"],
                        "reading_goal_type": program["reading_goal_type"],
                        "reading_goal_value": program["reading_goal_value"],
                        "is_active": program["is_active"],
                        "created_by_id": created_by_id,
                    }
                )
                added += 1
                goal_display = f"{program['reading_goal_value']} {program['reading_goal_type']}"
                print(f"  ✅ Added '{program['name']}' [{program['program_type'].upper()}] - Goal: {goal_display}")

            await session.commit()
            print(f"\n{'=' * 70}")
            print(f"✅ Seeding Complete! Added {added} reading programs")
            print(f"{'=' * 70}")
            print(f"""
Summary by type:
  🌞 Summer programs: 3
  ❄️  Winter programs: 1
  📅 Year-round programs: 3
  ⭐ Special programs: 3

Programs cover all age groups:
  👶 Children (0-12)
  🧑 Teens (13-18)
  👤 Adults (18+)
  👨‍👩‍👧‍👦 All Ages
            """)

    except Exception as e:
        print(f"\n❌ Error: {e}")
        import traceback
        traceback.print_exc()
        raise


if __name__ == "__main__":
    asyncio.run(seed_reading_programs())
