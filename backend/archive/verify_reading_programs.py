#!/usr/bin/env python3
"""
Verification script for reading program seed data in LSC.

Checks for:
1. Reading programs (summer, winter, completed, upcoming, by age group)
2. Registration records
3. Reading logs with entries
4. Badge/achievement unlocks
5. Prize redemptions
6. Completion certificates
7. Leaderboard data
8. Different progress levels
"""

import asyncio
import logging
from datetime import datetime, date
from sqlalchemy import text, func
from app.core.database import AsyncSessionLocal

logging.basicConfig(level=logging.INFO, format='%(message)s')
logger = logging.getLogger(__name__)


async def verify_reading_programs():
    """Verify reading program seed data."""
    async with AsyncSessionLocal() as session:
        print("\n" + "="*80)
        print("🔍 READING PROGRAM SEED DATA VERIFICATION")
        print("="*80)

        # 1. Check Reading Programs
        print("\n📚 1. READING PROGRAMS")
        print("-" * 80)

        result = await session.execute(text("""
            SELECT id, name, program_type, age_group, target_age_min, target_age_max,
                   start_date, end_date, is_active, reading_goal_type, reading_goal_value
            FROM reading_programs
            ORDER BY start_date
        """))
        programs = result.fetchall()

        if not programs:
            print("❌ NO READING PROGRAMS FOUND")
        else:
            print(f"✅ Found {len(programs)} reading programs:")
            for prog in programs:
                print(f"   • {prog[1]} (ID: {prog[0]})")
                print(f"     - Type: {prog[2]}")
                print(f"     - Age Group: {prog[3]} (Range: {prog[4]}-{prog[5]})")
                print(f"     - Dates: {prog[6]} to {prog[7]}")
                print(f"     - Status: {'Active' if prog[8] else 'Inactive'}")
                print(f"     - Goal: {prog[9]} ({prog[10]})")

        # Check for required programs
        print("\n   Required Programs Checklist:")
        program_types = {}
        for prog in programs:
            ptype = prog[2]
            if ptype not in program_types:
                program_types[ptype] = []
            program_types[ptype].append({
                'name': prog[1],
                'age_group': prog[3],
                'start': prog[6],
                'end': prog[7],
                'active': prog[8]
            })

        checks = {
            'Summer Program': any(pt == 'summer' for pt in program_types.keys()),
            'Winter Program': any(pt == 'winter' for pt in program_types.keys()),
            'Year-Round Program': any(pt == 'year_round' for pt in program_types.keys()),
            'Active Programs': bool(program_types),
        }

        for check, result in checks.items():
            status = "✅" if result else "❌"
            print(f"   {status} {check}")

        # 2. Check Reading Program Registrations
        print("\n📋 2. READING PROGRAM REGISTRATIONS")
        print("-" * 80)

        result = await session.execute(text("""
            SELECT COUNT(*) as count, rp.program_type
            FROM reading_registrations rr
            JOIN reading_programs rp ON rr.program_id = rp.id
            GROUP BY rp.program_type
        """))
        registrations = result.fetchall()

        if not registrations:
            print("❌ NO REGISTRATIONS FOUND")
        else:
            total_regs = sum(r[0] for r in registrations)
            print(f"✅ Found {total_regs} registrations across {len(registrations)} programs")
            for reg in registrations:
                print(f"   • {reg[1]}: {reg[0]} registrations")

        # 3. Check Reading Log Entries
        print("\n📖 3. READING LOG ENTRIES")
        print("-" * 80)

        result = await session.execute(text("""
            SELECT COUNT(*) as count, COUNT(DISTINCT rr.user_id) as unique_users
            FROM reading_log_entries rle
            JOIN reading_registrations rr ON rle.registration_id = rr.id
        """))
        log_data = result.fetchone()

        if log_data[0] == 0:
            print("❌ NO READING LOG ENTRIES FOUND")
        else:
            print(f"✅ Found {log_data[0]} reading log entries from {log_data[1]} unique users")

        # Get sample logs
        result = await session.execute(text("""
            SELECT rle.title, rle.books_read, rle.minutes_read, rle.pages_read
            FROM reading_log_entries rle
            LIMIT 5
        """))
        samples = result.fetchall()
        if samples:
            print("   Sample entries:")
            for sample in samples:
                print(f"   • '{sample[0]}': {sample[1]} books, {sample[2]} min, {sample[3]} pages")

        # 4. Check Badges/Achievements
        print("\n🏆 4. READING ACHIEVEMENTS (Badges)")
        print("-" * 80)

        result = await session.execute(text("""
            SELECT COUNT(*) as count, COUNT(DISTINCT user_id) as unique_users
            FROM reading_achievements
        """))
        achievement_data = result.fetchone()

        if achievement_data[0] == 0:
            print("❌ NO ACHIEVEMENTS FOUND")
        else:
            print(f"✅ Found {achievement_data[0]} achievements unlocked by {achievement_data[1]} users")

        # Get sample achievements
        result = await session.execute(text("""
            SELECT DISTINCT badge_name FROM reading_achievements LIMIT 5
        """))
        samples = result.fetchall()
        if samples:
            print("   Sample achievement types:")
            for sample in samples:
                print(f"   • {sample[0]}")

        # 5. Check School Badges
        print("\n⭐ 5. SCHOOL-SPECIFIC BADGES")
        print("-" * 80)

        result = await session.execute(text("""
            SELECT COUNT(*) as badges, COUNT(DISTINCT user_id) as users
            FROM school_badges_earned sbe
        """))
        school_badge_data = result.fetchone()

        if school_badge_data[0] == 0:
            print("❌ NO SCHOOL BADGES EARNED")
        else:
            print(f"✅ {school_badge_data[1]} users earned {school_badge_data[0]} school badges")

        # 6. Check Prize Redemptions
        print("\n🎁 6. PRIZE REDEMPTIONS")
        print("-" * 80)

        # Try to find prize-related tables
        result = await session.execute(text("""
            SELECT table_name FROM information_schema.tables
            WHERE table_schema = 'public'
            AND (table_name LIKE '%prize%' OR table_name LIKE '%reward%' OR table_name LIKE '%redemp%')
        """))
        prize_tables = result.fetchall()

        if not prize_tables:
            print("❌ NO PRIZE/REWARD/REDEMPTION TABLES FOUND")
            print("   ⚠️  Prize redemption feature not implemented")
        else:
            print(f"✅ Found {len(prize_tables)} prize-related tables:")
            for table in prize_tables:
                print(f"   • {table[0]}")

        # 7. Check Completion Certificates
        print("\n📜 7. COMPLETION CERTIFICATES")
        print("-" * 80)

        # Look for certificate-related tables
        result = await session.execute(text("""
            SELECT table_name FROM information_schema.tables
            WHERE table_schema = 'public'
            AND (table_name LIKE '%certificate%' OR table_name LIKE '%completion%')
        """))
        cert_tables = result.fetchall()

        if not cert_tables:
            print("❌ NO CERTIFICATE TABLES FOUND")
            print("   ⚠️  Completion certificates feature not implemented")
        else:
            print(f"✅ Found {len(cert_tables)} certificate-related tables:")
            for table in cert_tables:
                print(f"   • {table[0]}")

        # 8. Check Leaderboards
        print("\n📊 8. LEADERBOARD DATA")
        print("-" * 80)

        # Check for leaderboard tables
        result = await session.execute(text("""
            SELECT table_name FROM information_schema.tables
            WHERE table_schema = 'public'
            AND (table_name LIKE '%leaderboard%' OR table_name LIKE '%rank%')
        """))
        leaderboard_tables = result.fetchall()

        if not leaderboard_tables:
            print("❌ NO LEADERBOARD TABLES FOUND")
            print("   ⚠️  Leaderboard feature not implemented")
        else:
            print(f"✅ Found {len(leaderboard_tables)} leaderboard tables:")
            for table in leaderboard_tables:
                print(f"   • {table[0]}")

        # Try to calculate reading stats as pseudo-leaderboard
        result = await session.execute(text("""
            SELECT u.first_name, u.last_name, rs.total_approved_minutes, rs.level, rs.longest_streak
            FROM reading_stats rs
            JOIN users u ON rs.user_id = u.id
            ORDER BY rs.total_approved_minutes DESC
            LIMIT 5
        """))
        top_readers = result.fetchall()

        if top_readers:
            print("✅ Top readers by approved minutes:")
            for i, reader in enumerate(top_readers, 1):
                print(f"   {i}. {reader[0]} {reader[1]}: {reader[2]} min (Level {reader[3]}, Streak: {reader[4]})")

        # 9. Check Progress Levels
        print("\n📈 9. PROGRESS LEVELS (Just Started, Halfway, Completed)")
        print("-" * 80)

        # Get summary of progress
        result = await session.execute(text("""
            SELECT
                rp.name,
                COUNT(rr.id) as total_registrations,
                SUM(CASE WHEN rle.minutes_read = 0 THEN 1 ELSE 0 END) as just_started,
                SUM(CASE WHEN rle.minutes_read > 0 AND rle.minutes_read < rp.reading_goal_value THEN 1 ELSE 0 END) as halfway,
                SUM(CASE WHEN rle.minutes_read >= rp.reading_goal_value THEN 1 ELSE 0 END) as completed
            FROM reading_programs rp
            LEFT JOIN reading_registrations rr ON rp.id = rr.program_id
            LEFT JOIN reading_log_entries rle ON rr.id = rle.registration_id
            GROUP BY rp.id, rp.name
        """))
        progress_data = result.fetchall()

        if progress_data and any(row[1] > 0 for row in progress_data):
            print("✅ Progress distribution:")
            for prog in progress_data:
                if prog[1] > 0:
                    print(f"   • {prog[0]}:")
                    print(f"     - Total registrations: {prog[1]}")
                    print(f"     - Just started: {prog[2] or 0}")
                    print(f"     - Halfway: {prog[3] or 0}")
                    print(f"     - Completed: {prog[4] or 0}")
        else:
            print("⚠️  Insufficient progress data to analyze")

        # 10. Check Age Group Programs
        print("\n👨‍👩‍👧‍👦 10. PROGRAMS BY AGE GROUP")
        print("-" * 80)

        result = await session.execute(text("""
            SELECT DISTINCT age_group FROM reading_programs WHERE age_group IS NOT NULL
        """))
        age_groups = result.fetchall()

        required_groups = ['Elementary', 'Children', 'Teens', 'Teen', 'Adults', 'Adult', 'All Ages']

        if not age_groups:
            print("❌ NO AGE GROUP DATA FOUND")
        else:
            print(f"✅ Found {len(age_groups)} distinct age groups:")
            found_groups = []
            for group in age_groups:
                print(f"   • {group[0]}")
                found_groups.append(group[0].lower())

            print("\n   Required age groups checklist:")
            for req_group in ['children', 'teen', 'adult', 'all ages']:
                found = any(req_group in fg for fg in found_groups)
                status = "✅" if found else "❌"
                print(f"   {status} {req_group.title()}")

        # Summary
        print("\n" + "="*80)
        print("📊 VERIFICATION SUMMARY")
        print("="*80)

        issues = []
        if not programs:
            issues.append("No reading programs found")
        if not registrations:
            issues.append("No registrations found")
        if log_data[0] == 0:
            issues.append("No reading log entries found")
        if achievement_data[0] == 0:
            issues.append("No achievements/badges found")
        if not prize_tables:
            issues.append("Prize redemption feature not implemented")
        if not cert_tables:
            issues.append("Completion certificates feature not implemented")
        if not leaderboard_tables:
            issues.append("Leaderboard feature not implemented")

        if issues:
            print("\n❌ ISSUES FOUND:")
            for i, issue in enumerate(issues, 1):
                print(f"   {i}. {issue}")
        else:
            print("\n✅ ALL CHECKS PASSED")

        print("\n" + "="*80 + "\n")


if __name__ == "__main__":
    asyncio.run(verify_reading_programs())
