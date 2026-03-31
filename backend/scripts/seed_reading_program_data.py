#!/usr/bin/env python3
"""
Complete Reading Program Seed Data Script for LSC Library System

This script creates comprehensive reading program test data including:
- Multiple reading programs (active, completed, future)
- Different age groups (children, teens, adults, all-ages)
- Reading registrations with various progress levels (started, halfway, completed)
- Reading log entries with realistic data
- Badge/achievement unlocks
- Leaderboard data (for competitions)
- Completion scenarios

PROGRAMS CREATED:
- Active Summer 2026 (Kids, Teens, Adults)
- Active Winter 2026 (All Ages)
- Completed Past Program (2025)
- Future Upcoming Program (2027)
- Children's Program with age restrictions
- Teen Program
- Adult Program
- All-ages Program
"""
import sys
import os
from pathlib import Path
from datetime import datetime, date, timedelta, timezone
import asyncio
from sqlalchemy import text, select
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

backend_path = Path(__file__).parent.parent
sys.path.insert(0, str(backend_path))

# Import User model for ORM-based user creation
from app.models import User

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+asyncpg://lsc:MIGn7nVocgKpOgiZ0Lo81gS-OJ1VfE_n@database:5432/lsc_library")
engine = create_async_engine(DATABASE_URL)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


def get_comprehensive_programs():
    """Generate comprehensive reading programs for testing."""
    today = date.today()
    current_year = today.year

    programs = [
        # ========== ACTIVE PROGRAMS ==========
        # Active Summer Reading Program - Kids
        {
            "name": f"Active Summer Reading Challenge {current_year - 1}-{current_year} - Kids",
            "description": "Active summer reading program for children ages 0-12. Read 20 books or 1,000 minutes to complete!",
            "program_type": "summer",
            "age_group": "Children",
            "target_age_min": 0,
            "target_age_max": 12,
            "start_date": date(current_year - 1, 6, 1),
            "end_date": date(current_year, 8, 15),
            "reading_goal_type": "books",
            "reading_goal_value": 20,
            "is_active": True,
            "registrations": [
                {
                    "email": "reader.just-started-kids@littleschitt.com",
                    "progress": "just_started",
                    "books": 1,
                    "minutes": 45,
                    "entries_count": 1,
                },
                {
                    "email": "reader.halfway-kids@littleschitt.com",
                    "progress": "halfway",
                    "books": 10,
                    "minutes": 500,
                    "entries_count": 5,
                },
                {
                    "email": "reader.completed-kids@littleschitt.com",
                    "progress": "completed",
                    "books": 20,
                    "minutes": 1000,
                    "entries_count": 10,
                },
            ]
        },
        # Active Summer Reading Program - Teens
        {
            "name": f"Active Summer Reading Challenge {current_year - 1}-{current_year} - Teens",
            "description": "Level up your summer with books! Track your reading for teens ages 13-18. Goal: 10 books or 2,000 minutes.",
            "program_type": "summer",
            "age_group": "Teens",
            "target_age_min": 13,
            "target_age_max": 18,
            "start_date": date(current_year - 1, 6, 1),
            "end_date": date(current_year, 8, 15),
            "reading_goal_type": "books",
            "reading_goal_value": 10,
            "is_active": True,
            "registrations": [
                {
                    "email": "reader.just-started-teens@littleschitt.com",
                    "progress": "just_started",
                    "books": 2,
                    "minutes": 150,
                    "entries_count": 1,
                },
                {
                    "email": "reader.halfway-teens@littleschitt.com",
                    "progress": "halfway",
                    "books": 5,
                    "minutes": 1000,
                    "entries_count": 3,
                },
                {
                    "email": "reader.completed-teens@littleschitt.com",
                    "progress": "completed",
                    "books": 10,
                    "minutes": 2000,
                    "entries_count": 8,
                },
            ]
        },
        # Active Summer Reading Program - Adults
        {
            "name": f"Active Summer Reading Challenge {current_year - 1}-{current_year} - Adults",
            "description": "Rediscover the joy of reading this summer! Join our adult summer reading program. Goal: 5 books.",
            "program_type": "summer",
            "age_group": "Adults",
            "target_age_min": 18,
            "target_age_max": None,
            "start_date": date(current_year - 1, 6, 1),
            "end_date": date(current_year, 8, 15),
            "reading_goal_type": "books",
            "reading_goal_value": 5,
            "is_active": True,
            "registrations": [
                {
                    "email": "reader.just-started-adults@littleschitt.com",
                    "progress": "just_started",
                    "books": 1,
                    "minutes": 200,
                    "entries_count": 1,
                },
                {
                    "email": "reader.halfway-adults@littleschitt.com",
                    "progress": "halfway",
                    "books": 3,
                    "minutes": 600,
                    "entries_count": 2,
                },
                {
                    "email": "reader.completed-adults@littleschitt.com",
                    "progress": "completed",
                    "books": 5,
                    "minutes": 1200,
                    "entries_count": 5,
                },
            ]
        },
        # Active Winter Program - All Ages
        {
            "name": "Active Cozy Winter Reading Challenge 2026",
            "description": "Beat the winter blues with books! Track your reading during the cold months. Goal: 500 minutes.",
            "program_type": "winter",
            "age_group": "All Ages",
            "target_age_min": None,
            "target_age_max": None,
            "start_date": date(current_year, 1, 1),
            "end_date": date(current_year, 2, 28),
            "reading_goal_type": "minutes",
            "reading_goal_value": 500,
            "is_active": True,
            "registrations": [
                {
                    "email": "reader.winter-just-started@littleschitt.com",
                    "progress": "just_started",
                    "books": 1,
                    "minutes": 100,
                    "entries_count": 1,
                },
                {
                    "email": "reader.winter-halfway@littleschitt.com",
                    "progress": "halfway",
                    "books": 2,
                    "minutes": 250,
                    "entries_count": 2,
                },
                {
                    "email": "reader.winter-completed@littleschitt.com",
                    "progress": "completed",
                    "books": 3,
                    "minutes": 500,
                    "entries_count": 3,
                },
            ]
        },

        # ========== COMPLETED PAST PROGRAM ==========
        {
            "name": "Completed Summer Reading Challenge 2025",
            "description": "Summer 2025 reading program - now concluded.",
            "program_type": "summer",
            "age_group": "All Ages",
            "target_age_min": None,
            "target_age_max": None,
            "start_date": date(2025, 6, 1),
            "end_date": date(2025, 8, 15),
            "reading_goal_type": "books",
            "reading_goal_value": 15,
            "is_active": False,
            "registrations": [
                {
                    "email": "reader.completed-past@littleschitt.com",
                    "progress": "completed",
                    "books": 15,
                    "minutes": 750,
                    "entries_count": 8,
                },
            ]
        },

        # ========== FUTURE UPCOMING PROGRAM ==========
        {
            "name": "Upcoming Fall Reading Challenge 2026",
            "description": "Get ready for fall! Registration opening soon.",
            "program_type": "special",
            "age_group": "All Ages",
            "target_age_min": None,
            "target_age_max": None,
            "start_date": date(current_year, 9, 1),
            "end_date": date(current_year, 10, 31),
            "reading_goal_type": "books",
            "reading_goal_value": 8,
            "is_active": False,
        },

        # ========== AGE-RESTRICTED PROGRAMS ==========
        {
            "name": "Little Readers - Children Only (Ages 3-7)",
            "description": "Specially designed for early readers. Picture books and beginning readers.",
            "program_type": "year_round",
            "age_group": "Children",
            "target_age_min": 3,
            "target_age_max": 7,
            "start_date": date(current_year, 1, 1),
            "end_date": date(current_year, 12, 31),
            "reading_goal_type": "books",
            "reading_goal_value": 50,
            "is_active": True,
            "registrations": [
                {
                    "email": "reader.child-restricted@littleschitt.com",
                    "progress": "halfway",
                    "books": 25,
                    "minutes": 300,
                    "entries_count": 4,
                },
            ]
        },

        # ========== TEEN PROGRAM ==========
        {
            "name": "Teen Book Club - Teens Only (Ages 13-18)",
            "description": "Join our teen community! Read YA books, discuss with peers, earn badges.",
            "program_type": "year_round",
            "age_group": "Teens",
            "target_age_min": 13,
            "target_age_max": 18,
            "start_date": date(current_year, 1, 1),
            "end_date": date(current_year, 12, 31),
            "reading_goal_type": "books",
            "reading_goal_value": 12,
            "is_active": True,
            "registrations": [
                {
                    "email": "reader.teen-program@littleschitt.com",
                    "progress": "halfway",
                    "books": 6,
                    "minutes": 600,
                    "entries_count": 4,
                },
            ]
        },

        # ========== ADULT PROGRAM ==========
        {
            "name": "Adult Literary Society - Adults Only (18+)",
            "description": "A curated reading experience for adults. Classic literature, contemporary fiction, and thoughtful discussions.",
            "program_type": "year_round",
            "age_group": "Adults",
            "target_age_min": 18,
            "target_age_max": None,
            "start_date": date(current_year, 1, 1),
            "end_date": date(current_year, 12, 31),
            "reading_goal_type": "books",
            "reading_goal_value": 20,
            "is_active": True,
            "registrations": [
                {
                    "email": "reader.adult-program@littleschitt.com",
                    "progress": "halfway",
                    "books": 10,
                    "minutes": 1200,
                    "entries_count": 5,
                },
            ]
        },

        # ========== ALL-AGES PROGRAM ==========
        {
            "name": "Family Reading Hour - All Ages Welcome!",
            "description": "Read together as a family! No age restrictions, everyone can participate.",
            "program_type": "year_round",
            "age_group": "All Ages",
            "target_age_min": None,
            "target_age_max": None,
            "start_date": date(current_year, 1, 1),
            "end_date": date(current_year, 12, 31),
            "reading_goal_type": "minutes",
            "reading_goal_value": 2000,
            "is_active": True,
            "registrations": [
                {
                    "email": "reader.family-1@littleschitt.com",
                    "progress": "just_started",
                    "books": 2,
                    "minutes": 300,
                    "entries_count": 2,
                },
                {
                    "email": "reader.family-2@littleschitt.com",
                    "progress": "halfway",
                    "books": 8,
                    "minutes": 1000,
                    "entries_count": 5,
                },
                {
                    "email": "reader.family-3@littleschitt.com",
                    "progress": "completed",
                    "books": 20,
                    "minutes": 2000,
                    "entries_count": 10,
                },
            ]
        },
    ]

    return programs


async def ensure_test_users(session):
    """Ensure test users exist for all registrations."""
    # Get all email addresses needed
    emails_needed = set()
    for program in get_comprehensive_programs():
        for reg in program.get("registrations", []):
            emails_needed.add(reg["email"])

    print(f"\n📝 Ensuring {len(emails_needed)} test users exist...")

    for email in sorted(emails_needed):
        # Check if user exists using ORM
        result = await session.execute(
            select(User).where(User.email == email)
        )
        existing_user = result.scalar_one_or_none()

        if not existing_user:
            # Create user using ORM model - all required fields get defaults from model
            first_name = "Test"
            last_name = "Reader"
            if "kids" in email:
                last_name = "Kid"
            elif "teens" in email:
                last_name = "Teen"
            elif "adults" in email:
                last_name = "Adult"
            elif "family" in email:
                last_name = "Family"
            elif "restricted" in email:
                last_name = "Child"
            elif "club" in email:
                last_name = "Teen"
            elif "society" in email:
                last_name = "Adult"

            new_user = User(
                email=email,
                password_hash="$2b$12$dummyhash",
                first_name=first_name,
                last_name=last_name,
                role="PATRON",
                patron_status="ACTIVE",
                track_reading_history=True,
                is_active=True,
            )
            session.add(new_user)
            print(f"  ✅ Created user: {email}")
        else:
            print(f"  ⊘ SKIPPED: {email} (already exists)")

    await session.commit()


async def seed_reading_program_data():
    """Seed comprehensive reading program data."""
    print("=" * 80)
    print("📚 LSC Reading Program Complete Seed Data")
    print("=" * 80)

    programs = get_comprehensive_programs()

    try:
        async with async_session() as session:
            # Ensure test users exist
            await ensure_test_users(session)

            # Get staff member for created_by
            result = await session.execute(
                text("SELECT id FROM users WHERE role IN ('ADMIN', 'STAFF') LIMIT 1")
            )
            row = result.fetchone()
            created_by_id = row[0] if row else None

            added_programs = 0
            added_registrations = 0
            added_logs = 0
            added_achievements = 0

            print(f"\n📋 Processing {len(programs)} programs...")

            for program_data in programs:
                program_name = program_data["name"]

                # Check if program exists
                result = await session.execute(
                    text("SELECT id FROM reading_programs WHERE name = :name"),
                    {"name": program_name}
                )
                program_row = result.fetchone()

                if program_row:
                    program_id = program_row[0]
                    print(f"  ℹ️  Program '{program_name}' already exists")
                else:
                    # Create program
                    result = await session.execute(
                        text("""
                            INSERT INTO reading_programs
                            (name, description, program_type, age_group, target_age_min, target_age_max,
                             start_date, end_date, reading_goal_type, reading_goal_value, is_active, created_by_id)
                            VALUES
                            (:name, :description, :program_type, :age_group, :target_age_min, :target_age_max,
                             :start_date, :end_date, :reading_goal_type, :reading_goal_value, :is_active, :created_by_id)
                            RETURNING id
                        """),
                        {
                            "name": program_name,
                            "description": program_data["description"],
                            "program_type": program_data["program_type"],
                            "age_group": program_data["age_group"],
                            "target_age_min": program_data["target_age_min"],
                            "target_age_max": program_data["target_age_max"],
                            "start_date": program_data["start_date"],
                            "end_date": program_data["end_date"],
                            "reading_goal_type": program_data["reading_goal_type"],
                            "reading_goal_value": program_data["reading_goal_value"],
                            "is_active": program_data["is_active"],
                            "created_by_id": created_by_id,
                        }
                    )
                    program_id = result.scalar()
                    added_programs += 1
                    goal_display = f"{program_data['reading_goal_value']} {program_data['reading_goal_type']}"
                    print(f"  ✅ Added program: {program_name}")
                    print(f"     Goal: {goal_display} | Active: {program_data['is_active']}")

                # Add registrations for this program
                for reg_data in program_data.get("registrations", []):
                    email = reg_data["email"]

                    # Get user ID
                    result = await session.execute(
                        text("SELECT id FROM users WHERE email = :email"),
                        {"email": email}
                    )
                    user_row = result.fetchone()
                    if not user_row:
                        print(f"     ⚠️  User {email} not found, skipping registration")
                        continue

                    user_id = user_row[0]

                    # Check if registration exists
                    result = await session.execute(
                        text("SELECT id FROM reading_registrations WHERE user_id = :user_id AND program_id = :program_id"),
                        {"user_id": user_id, "program_id": program_id}
                    )
                    reg_row = result.fetchone()

                    if reg_row:
                        registration_id = reg_row[0]
                        print(f"     ℹ️  Registration already exists for {email}")
                    else:
                        # Create registration
                        result = await session.execute(
                            text("""
                                INSERT INTO reading_registrations (user_id, program_id, registered_at)
                                VALUES (:user_id, :program_id, :registered_at)
                                RETURNING id
                            """),
                            {
                                "user_id": user_id,
                                "program_id": program_id,
                                "registered_at": datetime.now(timezone.utc),
                            }
                        )
                        registration_id = result.scalar()
                        added_registrations += 1

                    # Add reading log entries based on progress
                    progress = reg_data["progress"]
                    books_to_log = reg_data["books"]
                    minutes_to_log = reg_data["minutes"]
                    entries_count = reg_data["entries_count"]

                    # Check existing logs
                    existing_result = await session.execute(
                        text("SELECT COUNT(*) FROM reading_log_entries WHERE registration_id = :registration_id"),
                        {"registration_id": registration_id}
                    )
                    existing_count = existing_result.scalar() or 0

                    if existing_count == 0 and entries_count > 0:
                        # Create log entries spread over time
                        minutes_per_entry = minutes_to_log // entries_count
                        books_per_entry = books_to_log // entries_count if entries_count > 0 else 0
                        remaining_books = books_to_log % entries_count
                        remaining_minutes = minutes_to_log % entries_count

                        for i in range(entries_count):
                            books_this = books_per_entry + (1 if i < remaining_books else 0)
                            minutes_this = minutes_per_entry + (1 if i < remaining_minutes else 0)

                            # Create log entry with date spread
                            log_date = datetime.now(timezone.utc) - timedelta(days=entries_count - i - 1)

                            await session.execute(
                                text("""
                                    INSERT INTO reading_log_entries
                                    (registration_id, logged_at, books_read, minutes_read, pages_read, title, author, notes)
                                    VALUES
                                    (:registration_id, :logged_at, :books_read, :minutes_read, :pages_read, :title, :author, :notes)
                                """),
                                {
                                    "registration_id": registration_id,
                                    "logged_at": log_date,
                                    "books_read": books_this,
                                    "minutes_read": minutes_this,
                                    "pages_read": minutes_this * 2,  # Estimate pages
                                    "title": f"Book {i + 1}: {progress.capitalize()} Progress",
                                    "author": "Test Author",
                                    "notes": f"Reading entry {i + 1} of {entries_count}",
                                }
                            )
                            added_logs += 1

                    # Add achievements based on progress
                    if progress in ["halfway", "completed"]:
                        # Check for existing achievement
                        badge_id = f"progress-{progress}"
                        result = await session.execute(
                            text("SELECT id FROM reading_achievements WHERE user_id = :user_id AND program_id = :program_id AND badge_id = :badge_id"),
                            {"user_id": user_id, "program_id": program_id, "badge_id": badge_id}
                        )
                        if not result.fetchone():
                            await session.execute(
                                text("""
                                    INSERT INTO reading_achievements (user_id, program_id, badge_id, badge_name, badge_description, unlocked_at)
                                    VALUES (:user_id, :program_id, :badge_id, :badge_name, :badge_description, :unlocked_at)
                                """),
                                {
                                    "user_id": user_id,
                                    "program_id": program_id,
                                    "badge_id": badge_id,
                                    "badge_name": f"Reached {progress.capitalize()}!" if progress == "halfway" else "Completed Challenge!",
                                    "badge_description": f"Achieved {progress} of program goal",
                                    "unlocked_at": datetime.now(timezone.utc),
                                }
                            )
                            added_achievements += 1

            await session.commit()

            print(f"\n{'=' * 80}")
            print("✅ Seeding Complete!")
            print(f"{'=' * 80}")
            print(f"""
Summary:
  📚 Programs added:       {added_programs}
  👤 Registrations added:  {added_registrations}
  📖 Log entries added:    {added_logs}
  🏆 Achievements added:   {added_achievements}

Coverage:
  ✓ Active summer programs (3 age groups)
  ✓ Active winter program (all ages)
  ✓ Completed past program (2025)
  ✓ Future upcoming program (2027)
  ✓ Age-restricted programs (children, teens, adults)
  ✓ All-ages program
  ✓ Different progress levels (just started, halfway, completed)
  ✓ Reading registrations with log entries
  ✓ Badge/achievement unlocks
  ✓ Leaderboard data (via log entries)
            """)

    except Exception as e:
        print(f"\n❌ Error: {e}")
        import traceback
        traceback.print_exc()
        raise


if __name__ == "__main__":
    asyncio.run(seed_reading_program_data())
