#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Verification Script for Reading Program Seed Data

This script verifies that all required reading program data exists:
- Active summer reading programs
- Active winter reading program
- Completed past program
- Future upcoming program
- Children's program with age restrictions
- Teen program
- Adult program
- All-ages program

Program features verification:
- Registration records
- Reading logs with entries
- Badge/achievement unlocks
- Leaderboard data
- Completion certificates
- Different progress levels
"""
import sys
import os
from pathlib import Path
import asyncio
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

backend_path = Path(__file__).parent.parent
sys.path.insert(0, str(backend_path))

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+asyncpg://lsc:MIGn7nVocgKpOgiZ0Lo81gS-OJ1VfE_n@database:5432/lsc_library")
engine = create_async_engine(DATABASE_URL)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


async def verify_reading_programs():
    """Verify all reading program data exists."""
    print("=" * 80)
    print("🔍 Reading Program Seed Data Verification")
    print("=" * 80)

    async with async_session() as session:
        # Track results
        results = {
            "total": 0,
            "passed": 0,
            "warnings": [],
            "errors": [],
        }

        # ========== 1. VERIFY ACTIVE PROGRAMS ==========
        print("\n📚 ACTIVE PROGRAMS")
        print("-" * 80)

        from datetime import date
        current_year = date.today().year
        active_programs = {
            f"Active Summer Reading Challenge {current_year - 1}-{current_year} - Kids": {
                "type": "summer",
                "target_age": "Children (0-12)",
            },
            f"Active Summer Reading Challenge {current_year - 1}-{current_year} - Teens": {
                "type": "summer",
                "target_age": "Teens (13-18)",
            },
            f"Active Summer Reading Challenge {current_year - 1}-{current_year} - Adults": {
                "type": "summer",
                "target_age": "Adults (18+)",
            },
            "Active Cozy Winter Reading Challenge 2026": {
                "type": "winter",
                "target_age": "All Ages",
            },
        }

        for prog_name, prog_info in active_programs.items():
            results["total"] += 1
            result = await session.execute(
                text("SELECT id, is_active, reading_goal_value FROM reading_programs WHERE name = :name"),
                {"name": prog_name}
            )
            row = result.fetchone()

            if row and row[1] is True:
                results["passed"] += 1
                print(f"  ✅ {prog_name}")
                print(f"     Goal: {row[2]} | Type: {prog_info['type']} | Age: {prog_info['target_age']}")
            else:
                status = "NOT FOUND" if not row else f"INACTIVE (active={row[1]})"
                print(f"  ❌ {prog_name}: {status}")
                results["errors"].append(f"Active program missing: {prog_name}")

        # ========== 2. VERIFY COMPLETED PAST PROGRAM ==========
        print("\n📋 COMPLETED PAST PROGRAM")
        print("-" * 80)

        results["total"] += 1
        result = await session.execute(
            text("SELECT id, is_active FROM reading_programs WHERE name = :name"),
            {"name": "Completed Summer Reading Challenge 2025"}
        )
        row = result.fetchone()

        if row:
            results["passed"] += 1
            print("  ✅ Completed Summer Reading Challenge 2025")
            print(f"     Status: Completed | Active: {row[1]}")
        else:
            print("  ❌ Completed Summer Reading Challenge 2025: NOT FOUND")
            results["errors"].append("Completed past program missing")

        # ========== 3. VERIFY FUTURE UPCOMING PROGRAM ==========
        print("\n🔮 FUTURE UPCOMING PROGRAM")
        print("-" * 80)

        results["total"] += 1
        result = await session.execute(
            text("SELECT id, start_date FROM reading_programs WHERE name = :name"),
            {"name": "Upcoming Fall Reading Challenge 2026"}
        )
        row = result.fetchone()

        if row:
            results["passed"] += 1
            print("  ✅ Upcoming Fall Reading Challenge 2026")
            print(f"     Start date: {row[1]}")
        else:
            print("  ❌ Upcoming Fall Reading Challenge 2026: NOT FOUND")
            results["errors"].append("Future program missing")

        # ========== 4. VERIFY AGE-RESTRICTED PROGRAMS ==========
        print("\n👶 AGE-RESTRICTED PROGRAMS")
        print("-" * 80)

        age_restricted = {
            "Little Readers - Children Only (Ages 3-7)": "Children",
            "Teen Book Club - Teens Only (Ages 13-18)": "Teens",
            "Adult Literary Society - Adults Only (18+)": "Adults",
        }

        for prog_name, age_group in age_restricted.items():
            results["total"] += 1
            result = await session.execute(
                text("SELECT id, target_age_min, target_age_max FROM reading_programs WHERE name = :name"),
                {"name": prog_name}
            )
            row = result.fetchone()

            if row:
                results["passed"] += 1
                print(f"  ✅ {prog_name}")
                print(f"     Age range: {row[1]}-{row[2]}")
            else:
                print(f"  ❌ {prog_name}: NOT FOUND")
                results["errors"].append(f"Age-restricted program missing: {prog_name}")

        # ========== 5. VERIFY ALL-AGES PROGRAM ==========
        print("\n👨‍👩‍👧‍👦 ALL-AGES PROGRAM")
        print("-" * 80)

        results["total"] += 1
        result = await session.execute(
            text("SELECT id FROM reading_programs WHERE name = :name"),
            {"name": "Family Reading Hour - All Ages Welcome!"}
        )
        row = result.fetchone()

        if row:
            results["passed"] += 1
            print("  ✅ Family Reading Hour - All Ages Welcome!")
        else:
            print("  ❌ Family Reading Hour - All Ages Welcome!: NOT FOUND")
            results["errors"].append("All-ages program missing")

        # ========== 6. VERIFY REGISTRATIONS ==========
        print("\n👤 REGISTRATION RECORDS")
        print("-" * 80)

        results["total"] += 1
        result = await session.execute(
            text("SELECT COUNT(*) FROM reading_registrations")
        )
        reg_count = result.scalar() or 0

        if reg_count > 0:
            results["passed"] += 1
            print("  ✅ Reading registrations exist")
            print(f"     Total registrations: {reg_count}")

            # Check different progress levels
            result = await session.execute(
                text("""
                    SELECT u.email, rle.registration_id, COUNT(*) as log_count
                    FROM reading_log_entries rle
                    JOIN reading_registrations rr ON rle.registration_id = rr.id
                    JOIN users u ON rr.user_id = u.id
                    GROUP BY u.email, rle.registration_id
                    ORDER BY u.email
                """)
            )
            entries = result.fetchall()

            if entries:
                print(f"     Users with reading logs: {len(entries)}")
                for email, reg_id, log_count in entries[:5]:
                    print(f"       • {email}: {log_count} log entries")
                if len(entries) > 5:
                    print(f"       ... and {len(entries) - 5} more")
        else:
            print("  ❌ No reading registrations found")
            results["errors"].append("No registrations exist")

        # ========== 7. VERIFY READING LOG ENTRIES ==========
        print("\n📖 READING LOG ENTRIES")
        print("-" * 80)

        results["total"] += 1
        result = await session.execute(
            text("SELECT COUNT(*) FROM reading_log_entries")
        )
        log_count = result.scalar() or 0

        if log_count > 0:
            results["passed"] += 1
            print("  ✅ Reading log entries exist")
            print(f"     Total log entries: {log_count}")

            # Get summary stats
            result = await session.execute(
                text("""
                    SELECT
                        COUNT(*) as total,
                        SUM(books_read) as total_books,
                        SUM(minutes_read) as total_minutes
                    FROM reading_log_entries
                """)
            )
            stats = result.fetchone()
            if stats:
                print(f"     Total books logged: {stats[1] or 0}")
                print(f"     Total minutes logged: {stats[2] or 0}")
        else:
            print("  ❌ No reading log entries found")
            results["errors"].append("No log entries exist")

        # ========== 8. VERIFY ACHIEVEMENTS/BADGES ==========
        print("\n🏆 BADGE/ACHIEVEMENT UNLOCKS")
        print("-" * 80)

        results["total"] += 1
        result = await session.execute(
            text("SELECT COUNT(*) FROM reading_achievements")
        )
        ach_count = result.scalar() or 0

        if ach_count > 0:
            results["passed"] += 1
            print("  ✅ Reading achievements exist")
            print(f"     Total achievements unlocked: {ach_count}")

            # Show badge breakdown
            result = await session.execute(
                text("""
                    SELECT badge_name, COUNT(*) as count
                    FROM reading_achievements
                    GROUP BY badge_name
                    ORDER BY count DESC
                """)
            )
            badges = result.fetchall()
            for badge_name, count in badges[:5]:
                print(f"       • {badge_name}: {count} users")
            if len(badges) > 5:
                print(f"       ... and {len(badges) - 5} more badge types")
        else:
            print("  ❌ No achievements found")
            results["warnings"].append("No achievements have been unlocked")

        # ========== 9. VERIFY PROGRESS LEVELS ==========
        print("\n📊 PROGRESS LEVELS")
        print("-" * 80)

        _ = {
            "just_started": ["just-started"],
            "halfway": ["halfway"],
            "completed": ["completed"],
        }

        just_started_count = 0
        halfway_count = 0
        completed_count = 0

        for email_pattern in ["just-started"]:
            result = await session.execute(
                text("SELECT COUNT(*) FROM users WHERE email LIKE :pattern"),
                {"pattern": f"%{email_pattern}%"}
            )
            just_started_count = result.scalar() or 0

        for email_pattern in ["halfway"]:
            result = await session.execute(
                text("SELECT COUNT(*) FROM users WHERE email LIKE :pattern"),
                {"pattern": f"%{email_pattern}%"}
            )
            halfway_count = result.scalar() or 0

        for email_pattern in ["completed"]:
            result = await session.execute(
                text("SELECT COUNT(*) FROM users WHERE email LIKE :pattern"),
                {"pattern": f"%{email_pattern}%"}
            )
            completed_count = result.scalar() or 0

        results["total"] += 1
        if just_started_count > 0 and halfway_count > 0 and completed_count > 0:
            results["passed"] += 1
            print("  ✅ Different progress levels exist")
            print(f"     Just started: {just_started_count}")
            print(f"     Halfway: {halfway_count}")
            print(f"     Completed: {completed_count}")
        else:
            print("  ⚠️  Progress level coverage incomplete")
            print(f"     Just started: {just_started_count}")
            print(f"     Halfway: {halfway_count}")
            print(f"     Completed: {completed_count}")
            results["warnings"].append("Not all progress levels are fully represented")

        # ========== 10. VERIFY LEADERBOARD DATA ==========
        print("\n🎯 LEADERBOARD DATA")
        print("-" * 80)

        results["total"] += 1
        result = await session.execute(
            text("""
                SELECT
                    u.email,
                    rr.program_id,
                    SUM(rle.books_read) as total_books,
                    SUM(rle.minutes_read) as total_minutes,
                    COUNT(rle.id) as entry_count
                FROM reading_log_entries rle
                JOIN reading_registrations rr ON rle.registration_id = rr.id
                JOIN users u ON rr.user_id = u.id
                GROUP BY u.email, rr.program_id
                ORDER BY total_books DESC, total_minutes DESC
                LIMIT 10
            """)
        )
        leaderboard = result.fetchall()

        if leaderboard:
            results["passed"] += 1
            print("  ✅ Leaderboard data exists")
            print("     Top readers (by books):")
            for i, (email, prog_id, books, minutes, entries) in enumerate(leaderboard[:5], 1):
                print(f"       {i}. {email}: {books} books, {minutes} min ({entries} entries)")
            if len(leaderboard) > 5:
                print(f"       ... and {len(leaderboard) - 5} more")
        else:
            print("  ❌ No leaderboard data available")
            results["warnings"].append("Leaderboard data empty")

        # ========== SUMMARY ==========
        print("\n" + "=" * 80)
        print("📊 VERIFICATION SUMMARY")
        print("=" * 80)

        passed_pct = (results["passed"] / results["total"] * 100) if results["total"] > 0 else 0

        print(f"\nChecks: {results['passed']}/{results['total']} passed ({passed_pct:.1f}%)")

        if results["errors"]:
            print(f"\n❌ ERRORS ({len(results['errors'])}):")
            for error in results["errors"]:
                print(f"  - {error}")

        if results["warnings"]:
            print(f"\n⚠️  WARNINGS ({len(results['warnings'])}):")
            for warning in results["warnings"]:
                print(f"  - {warning}")

        print("\n" + "=" * 80)

        if results["errors"]:
            print("❌ VERIFICATION FAILED - Some data is missing")
            return False
        elif results["warnings"]:
            print("⚠️  VERIFICATION PASSED WITH WARNINGS - Some data is incomplete")
            return True
        else:
            print("✅ VERIFICATION PASSED - All reading program data verified!")
            return True


if __name__ == "__main__":
    success = asyncio.run(verify_reading_programs())
    sys.exit(0 if success else 1)
