#!/usr/bin/env python3
"""
Comprehensive debugging and learning tool for LSC seeded data.

This script has TWO MODES:

1. AUDIT MODE (default)
   - Verifies seeded data completeness
   - Shows what's in the database
   - Recommends next steps if data is missing
   - Great for troubleshooting seed issues

2. LEARNING MODE (--learn)
   - Interactive exploration of seeded data
   - Guided queries to understand system
   - Shows how patrons use library services
   - Traces learning journeys through the system
   - Helps developers understand feature interactions

Usage:
  # Audit mode (default)
  python debug_seeded_data.py

  # Learning mode (interactive exploration)
  python debug_seeded_data.py --learn
"""
import asyncio
import os
import sys
from sqlalchemy import text, inspect
from sqlalchemy.ext.asyncio import create_async_engine

# Database configuration
DB_URL = os.getenv("DATABASE_URL", "postgresql+asyncpg://lsc:password@127.0.0.1:5434/lsc_library")


async def debug_seeded_data():
    """Main debugging function."""
    print("\n" + "="*80)
    print("LSC LIBRARY - SEEDED DATA DEBUGGING TOOL")
    print("="*80)
    print(f"\nDatabase URL: {DB_URL.rsplit('@', 1)[1]}")

    try:
        engine = create_async_engine(DB_URL, echo=False)

        # Test connection
        async with engine.connect() as conn:
            result = await conn.execute(text("SELECT version()"))
            version = result.scalar()
            print(f"✓ Database connection successful!")
            print(f"  PostgreSQL {version.split(',')[0]}\n")

        # Get all tables
        async with engine.begin() as conn:
            result = await conn.execute(text("""
                SELECT table_name
                FROM information_schema.tables
                WHERE table_schema='public'
                ORDER BY table_name
            """))
            tables = [row[0] for row in result.fetchall()]

        print(f"✓ Found {len(tables)} tables in database\n")

        # Key tables that should be seeded
        key_tables = {
            'user': 'User accounts (admin, staff, patrons)',
            'catalog_item': 'Books, audiobooks, DVDs, games',
            'event': 'Library events and programs',
            'event_registration': 'Event attendance registrations',
            'room': 'Library rooms (study, meeting, lab)',
            'checkout': 'Item checkouts',
            'hold': 'Item holds/reservations',
            'fine': 'Overdue fines',
            'reading_list': 'Reading lists',
            'staff_picks_list': 'Staff picks collections',
            'collection': 'Resource collections',
            'database_subscription': 'Database subscriptions',
            'announcement_banner': 'Announcement banners',
            'staff_bio': 'Staff biographies',
            'board_member': 'Board members',
        }

        print("="*80)
        print("KEY TABLES - ROW COUNTS & EXPECTED MINIMUMS")
        print("="*80)

        async with engine.connect() as conn:
            key_table_results = {}
            for table, description in key_tables.items():
                if table in tables:
                    row_count_result = await conn.execute(text(f"SELECT COUNT(*) FROM {table}"))
                    row_count = row_count_result.scalar()
                    key_table_results[table] = row_count

                    status = "✓" if row_count > 0 else "✗"
                    print(f"{status} {table:25} {row_count:6} rows  - {description}")

        print("\n" + "="*80)
        print("DETAILED ANALYSIS")
        print("="*80)

        async with engine.connect() as conn:
            # User accounts
            print("\n📝 USER ACCOUNTS:")
            try:
                result = await conn.execute(text("""
                    SELECT COUNT(*) as total,
                           COUNT(CASE WHEN role = 'ADMIN' THEN 1 END) as admins,
                           COUNT(CASE WHEN role = 'STAFF' THEN 1 END) as staff,
                           COUNT(CASE WHEN role = 'PATRON' THEN 1 END) as patrons
                    FROM "user"
                """))
                total, admins, staff, patrons = result.fetchone()
                print(f"  Total: {total} | Admins: {admins} | Staff: {staff} | Patrons: {patrons}")
                if total == 0:
                    print("  ⚠️  NO USERS FOUND - Run seed_test_accounts.py")
                else:
                    # Show sample users
                    users = await conn.execute(text("""
                        SELECT email, role, is_active FROM "user" ORDER BY id LIMIT 3
                    """))
                    print("  Sample users:")
                    for email, role, is_active in users:
                        print(f"    - {email} ({role}) [{'active' if is_active else 'inactive'}]")
            except Exception as e:
                print(f"  ✗ Error: {e}")

            # Catalog items
            print("\n📚 CATALOG ITEMS:")
            try:
                result = await conn.execute(text("""
                    SELECT COUNT(*) as total,
                           COUNT(CASE WHEN item_type = 'book' THEN 1 END) as books,
                           COUNT(CASE WHEN item_type = 'audiobook' THEN 1 END) as audiobooks,
                           COUNT(CASE WHEN item_type = 'dvd' THEN 1 END) as dvds,
                           COUNT(CASE WHEN status = 'available' THEN 1 END) as available
                    FROM catalog_item
                """))
                total, books, audiobooks, dvds, available = result.fetchone()
                print(f"  Total: {total} | Books: {books} | Audiobooks: {audiobooks} | DVDs: {dvds} | Available: {available}")
                if total == 0:
                    print("  ⚠️  NO CATALOG ITEMS FOUND - Run seed_comprehensive.py")
                elif total < 20:
                    print(f"  ⚠️  Only {total} items (expected at least 20)")
                else:
                    # Show sample items
                    items = await conn.execute(text("""
                        SELECT title, item_type, status FROM catalog_item ORDER BY id LIMIT 3
                    """))
                    print("  Sample items:")
                    for title, item_type, status in items:
                        print(f"    - {title} ({item_type}) [{status}]")
            except Exception as e:
                print(f"  ✗ Error: {e}")

            # Events
            print("\n📅 EVENTS:")
            try:
                result = await conn.execute(text("""
                    SELECT COUNT(*) as total,
                           COUNT(CASE WHEN start_time > NOW() THEN 1 END) as future,
                           COUNT(CASE WHEN start_time <= NOW() THEN 1 END) as past
                    FROM event
                """))
                total, future, past = result.fetchone()
                print(f"  Total: {total} | Future: {future} | Past: {past}")
                if total == 0:
                    print("  ⚠️  NO EVENTS FOUND - Run seed_comprehensive.py")
                elif total < 5:
                    print(f"  ⚠️  Only {total} events (expected at least 5)")
                else:
                    # Show sample events
                    events = await conn.execute(text("""
                        SELECT title, start_time FROM event ORDER BY id LIMIT 3
                    """))
                    print("  Sample events:")
                    for title, start_time in events:
                        print(f"    - {title} @ {start_time}")
            except Exception as e:
                print(f"  ✗ Error: {e}")

            # Rooms
            print("\n🏢 ROOMS:")
            try:
                result = await conn.execute(text("""
                    SELECT COUNT(*) as total,
                           COUNT(DISTINCT room_type) as room_types
                    FROM room
                """))
                total, room_types = result.fetchone()
                print(f"  Total: {total} | Room Types: {room_types}")
                if total == 0:
                    print("  ⚠️  NO ROOMS FOUND - Run seed_demo_data.py or seed_comprehensive.py")
                else:
                    # Show room types
                    types = await conn.execute(text("""
                        SELECT room_type, COUNT(*) FROM room GROUP BY room_type
                    """))
                    print("  Room types:")
                    for room_type, count in types:
                        print(f"    - {room_type}: {count}")
            except Exception as e:
                print(f"  ✗ Error: {e}")

            # Circulation data
            print("\n🔄 CIRCULATION DATA:")
            try:
                checkout_count = await conn.execute(text("SELECT COUNT(*) FROM checkout"))
                hold_count = await conn.execute(text("SELECT COUNT(*) FROM hold"))
                fine_count = await conn.execute(text("SELECT COUNT(*) FROM fine"))

                print(f"  Checkouts: {checkout_count.scalar()} | Holds: {hold_count.scalar()} | Fines: {fine_count.scalar()}")
                if checkout_count.scalar() == 0:
                    print("  ⚠️  NO CIRCULATION DATA - Run seed_demo_data.py or seed_active_checkouts.py")
            except Exception as e:
                print(f"  ✗ Error: {e}")

            # Check for orphaned records (foreign key violations)
            print("\n🔗 FOREIGN KEY INTEGRITY CHECK:")
            try:
                # Checkouts with missing users
                orphaned_checkouts = await conn.execute(text("""
                    SELECT COUNT(*) FROM checkout c
                    WHERE NOT EXISTS (SELECT 1 FROM "user" u WHERE u.id = c.patron_id)
                """))
                orphaned_count = orphaned_checkouts.scalar()
                if orphaned_count > 0:
                    print(f"  ✗ {orphaned_count} checkouts have missing users!")
                else:
                    print(f"  ✓ No orphaned checkouts")

                # Checkouts with missing items
                orphaned_items = await conn.execute(text("""
                    SELECT COUNT(*) FROM checkout c
                    WHERE NOT EXISTS (SELECT 1 FROM catalog_item i WHERE i.id = c.catalog_item_id)
                """))
                orphaned_count = orphaned_items.scalar()
                if orphaned_count > 0:
                    print(f"  ✗ {orphaned_count} checkouts have missing catalog items!")
                else:
                    print(f"  ✓ No orphaned checkout items")
            except Exception as e:
                print(f"  Note: {e}")

        print("\n" + "="*80)
        print("RECOMMENDED SEEDING ORDER")
        print("="*80)
        print("""
1. seed_test_accounts.py          - Create admin, staff, patron accounts
2. seed_comprehensive.py          - Create catalog items, events, announcements
3. seed_collections.py            - Create collections (if needed)
4. seed_board_members.py          - Create board members
5. seed_active_checkouts.py       - Create checkouts and holds (needs users + items)
6. seed_databases_new.py          - Create database subscriptions
7. seed_reading_lists.py          - Create reading lists
8. seed_reading_programs.py       - Create reading programs

Run with:
  cd /home/user/lsc/backend
  python scripts/seed_test_accounts.py
  python scripts/seed_comprehensive.py
  ... etc
""")

        print("\n" + "="*80)
        print("QUICK FIX CHECKLIST")
        print("="*80)
        print("""
□ 1. Verify database is running and accessible
      docker ps | grep lsc-database

□ 2. Check database environment variables
      echo $DATABASE_URL

□ 3. Verify migrations have been run
      Running: alembic upgrade head

□ 4. Run seed scripts in order (see above)

□ 5. Verify data was inserted
      Re-run this debug script

□ 6. Check application logs for errors
      docker logs lsc-backend

□ 7. Clear cache if needed
      REDIS_URL=redis://redis:6379/0 redis-cli FLUSHDB
""")

        await engine.dispose()
        print("\n✓ Debug report complete!\n")

    except Exception as e:
        print(f"\n✗ Error connecting to database: {e}")
        print(f"\nTroubleshooting:")
        print(f"  1. Check if database is running: docker ps | grep database")
        print(f"  2. Verify DATABASE_URL env variable: echo $DATABASE_URL")
        print(f"  3. Check database credentials in .env file")
        print(f"  4. Try starting containers: docker-compose up -d")


# ============================================================================
# LEARNING MODE - Interactive data exploration
# ============================================================================
# Purpose: Help developers understand the system through guided queries
# ============================================================================

async def learning_mode_main():
    """Interactive learning mode for exploring seeded data."""
    print("\n" + "="*80)
    print("LSC LIBRARY - INTERACTIVE LEARNING MODE")
    print("="*80)
    print("""
This mode helps you EXPLORE and UNDERSTAND the library system through
guided queries. Learn how:
  - Patrons use the library
  - Courses enable learning
  - Events build community
  - Accessibility features work
  - The system connects people to resources
""")
    print("="*80 + "\n")

    try:
        engine = create_async_engine(DB_URL, echo=False)

        # Test connection
        async with engine.connect() as conn:
            result = await conn.execute(text("SELECT version()"))
            version = result.scalar()
            print(f"✓ Connected to database\n")

        # Show learning options
        learning_options = {
            "1": ("Explore Learning Journeys", explore_learning_journeys),
            "2": ("Discover Accessibility Features", explore_accessibility),
            "3": ("Understand Course Enrollments", explore_courses),
            "4": ("See Community Events", explore_events),
            "5": ("Check Digital Equity (Equipment Lending)", explore_digital_equity),
            "6": ("View Complete Patron Profile", explore_patron_detail),
            "q": ("Quit", None),
        }

        while True:
            print("\nEXPLORATION MENU:")
            print("-" * 80)
            for key, (desc, _) in learning_options.items():
                print(f"  [{key}] {desc}")
            print()

            choice = input("Select an exploration (1-6, or q to quit): ").strip().lower()

            if choice not in learning_options:
                print("Invalid choice. Please try again.")
                continue

            desc, func = learning_options[choice]

            if choice == "q":
                print("\n✓ Goodbye!\n")
                break

            # Run the selected exploration
            async with engine.connect() as conn:
                await func(conn)

        await engine.dispose()

    except Exception as e:
        print(f"\n✗ Error: {e}")


async def explore_learning_journeys(conn):
    """Show the three learning journey patrons and their activities."""
    print("\n" + "="*80)
    print("LEARNING JOURNEYS - Three Educational Patron Profiles")
    print("="*80 + "\n")

    journeys = [
        ("Carmen", "Carmen's Accessibility Journey", "accessibility"),
        ("Amir", "Amir's Digital Literacy Path", "digital"),
        ("Sofia", "Sofia's Makerspace Discovery", "maker"),
    ]

    for first_name, journey_name, email_match in journeys:
        print(f"\n{'─'*80}")
        print(f"📖 {journey_name}")
        print(f"{'─'*80}")

        # Find the patron
        result = await conn.execute(text(f"""
            SELECT id, email, first_name, last_name, accessibility_needs, patron_status
            FROM "user"
            WHERE email LIKE '%{email_match}%'
            LIMIT 1
        """))
        patron = result.fetchone()

        if not patron:
            print(f"  ⚠️  Patron not found. Run: python scripts/seed_learning_journeys.py\n")
            continue

        patron_id, email, fname, lname, access_needs, status = patron
        print(f"  Patron: {fname} {lname} ({email})")
        print(f"  Status: {status}")
        if access_needs:
            print(f"  Accessibility: {access_needs}")

        # Show their courses
        courses = await conn.execute(text(f"""
            SELECT c.name FROM enrollment e
            JOIN course c ON e.course_id = c.id
            WHERE e.user_id = {patron_id}
        """))
        course_list = courses.fetchall()
        if course_list:
            print(f"  📚 Courses ({len(course_list)}):")
            for (course_name,) in course_list:
                print(f"     - {course_name}")

        # Show their events
        events = await conn.execute(text(f"""
            SELECT e.title FROM event_registration er
            JOIN event e ON er.event_id = e.id
            WHERE er.patron_email = '{email}'
        """))
        event_list = events.fetchall()
        if event_list:
            print(f"  🎪 Events ({len(event_list)}):")
            for (event_title,) in event_list:
                print(f"     - {event_title}")

        # Show their checkouts
        checkouts = await conn.execute(text(f"""
            SELECT ci.title FROM checkout c
            JOIN catalog_item ci ON c.item_id = ci.id
            WHERE c.user_id = {patron_id} AND c.status = 'active'
        """))
        checkout_list = checkouts.fetchall()
        if checkout_list:
            print(f"  📖 Current Checkouts ({len(checkout_list)}):")
            for (title,) in checkout_list[:5]:
                print(f"     - {title}")

        print()


async def explore_accessibility(conn):
    """Show how the system supports accessibility."""
    print("\n" + "="*80)
    print("ACCESSIBILITY FEATURES - Making the Library Inclusive")
    print("="*80 + "\n")

    # Find patrons with accessibility needs
    result = await conn.execute(text("""
        SELECT email, first_name, last_name, accessibility_needs
        FROM "user"
        WHERE accessibility_needs IS NOT NULL
        LIMIT 10
    """))
    patrons = result.fetchall()

    print(f"Patrons with documented accessibility needs: {len(patrons)}\n")

    if patrons:
        for email, fname, lname, needs in patrons:
            print(f"  • {fname} {lname}")
            print(f"    Needs: {needs}")

            # Check their accessibility preferences
            prefs = await conn.execute(text(f"""
                SELECT dyslexia_font, high_contrast, reduced_motion
                FROM user_preferences
                WHERE user_id = (SELECT id FROM "user" WHERE email = '{email}')
            """))
            pref_row = prefs.fetchone()
            if pref_row:
                dyslexia, contrast, motion = pref_row
                features = []
                if dyslexia:
                    features.append("Dyslexia-friendly font")
                if contrast:
                    features.append("High contrast mode")
                if motion:
                    features.append("Reduced motion")
                if features:
                    print(f"    Features enabled: {', '.join(features)}")
            print()

    print("💡 TEACHING POINT:")
    print("  The system tracks accessibility needs and applies preferences")
    print("  automatically. Developers can check user_preferences table")
    print("  to implement accessible UI patterns.\n")


async def explore_courses(conn):
    """Show learning paths through courses."""
    print("\n" + "="*80)
    print("COURSE ENROLLMENTS - Learning Progression")
    print("="*80 + "\n")

    # Show all courses
    result = await conn.execute(text("""
        SELECT id, name, course_type, COUNT(DISTINCT e.user_id) as enrollments
        FROM course c
        LEFT JOIN enrollment e ON c.id = e.course_id
        GROUP BY c.id, c.name, c.course_type
        ORDER BY enrollments DESC
    """))
    courses = result.fetchall()

    print(f"Courses available: {len(courses)}\n")

    if courses:
        for course_id, name, course_type, enrollments in courses:
            print(f"  📖 {name}")
            print(f"     Type: {course_type} | Enrollments: {enrollments}")
            print()

    print("💡 TEACHING POINT:")
    print("  Courses are organized by type (digital_literacy, accessibility,")
    print("  maker_training, etc.). Each patron can enroll in multiple courses")
    print("  to build skills progressively.\n")


async def explore_events(conn):
    """Show community events."""
    print("\n" + "="*80)
    print("COMMUNITY EVENTS - Building Connections")
    print("="*80 + "\n")

    # Show events with attendance
    result = await conn.execute(text("""
        SELECT e.title, COUNT(DISTINCT er.id) as registered
        FROM event e
        LEFT JOIN event_registration er ON e.id = er.event_id
        GROUP BY e.id, e.title
        ORDER BY registered DESC
        LIMIT 10
    """))
    events = result.fetchall()

    print(f"Upcoming/Recent events: {len(events)}\n")

    if events:
        for title, registered in events:
            print(f"  🎪 {title}")
            print(f"     Registered: {registered} patron(s)")
            print()

    print("💡 TEACHING POINT:")
    print("  Events drive community engagement. The system tracks registrations")
    print("  and can show patron interest patterns (which events are popular,")
    print("  who attends what, etc.).\n")


async def explore_digital_equity(conn):
    """Show digital equity services."""
    print("\n" + "="*80)
    print("DIGITAL EQUITY - Equipment Lending & Access")
    print("="*80 + "\n")

    # Look for equipment/tech items
    result = await conn.execute(text("""
        SELECT item_type, COUNT(*) as count
        FROM catalog_item
        WHERE item_type IN ('equipment', 'device', 'laptop', 'hotspot')
        GROUP BY item_type
    """))
    equipment = result.fetchall()

    print("Equipment available for lending:\n")

    if equipment:
        for item_type, count in equipment:
            print(f"  🖥️  {item_type}: {count} item(s)")
            # Show sample items
            items = await conn.execute(text(f"""
                SELECT title FROM catalog_item
                WHERE item_type = '{item_type}'
                LIMIT 2
            """))
            for (title,) in items:
                print(f"      - {title}")
            print()

    print("💡 TEACHING POINT:")
    print("  Modern libraries lend equipment (laptops, hotspots) to bridge")
    print("  the digital divide. Circulation workflows treat equipment like")
    print("  any other material - checkouts, holds, due dates.\n")


async def explore_patron_detail(conn):
    """Show detailed profile of a specific patron."""
    print("\n" + "="*80)
    print("PATRON PROFILE EXPLORER")
    print("="*80 + "\n")

    # Get list of interesting patrons
    result = await conn.execute(text("""
        SELECT email, first_name, last_name
        FROM "user"
        WHERE role = 'PATRON'
        LIMIT 10
    """))
    patrons = result.fetchall()

    print("Available patrons:")
    for i, (email, fname, lname) in enumerate(patrons, 1):
        print(f"  [{i}] {fname} {lname} ({email})")

    choice = input(f"\nSelect a patron (1-{len(patrons)}) or name to search: ").strip()

    target_email = None
    if choice.isdigit() and 1 <= int(choice) <= len(patrons):
        target_email = patrons[int(choice)-1][0]
    else:
        # Search by email
        search = choice.replace("'", "''")
        result = await conn.execute(text(f"""
            SELECT email FROM "user" WHERE email LIKE '%{search}%' LIMIT 1
        """))
        row = result.fetchone()
        if row:
            target_email = row[0]

    if not target_email:
        print("Patron not found.\n")
        return

    # Get patron details
    result = await conn.execute(text(f"""
        SELECT id, email, first_name, last_name, patron_status,
               accessibility_needs, created_at
        FROM "user"
        WHERE email = '{target_email}'
    """))
    patron = result.fetchone()

    if not patron:
        print("Patron not found.\n")
        return

    patron_id, email, fname, lname, status, access, created = patron

    print(f"\n{'─'*80}")
    print(f"👤 {fname} {lname}")
    print(f"{'─'*80}")
    print(f"  Email: {email}")
    print(f"  Status: {status}")
    print(f"  Member since: {created}")
    if access:
        print(f"  Accessibility needs: {access}")

    # Show activity
    checkouts = await conn.execute(text(f"""
        SELECT COUNT(*) FROM checkout WHERE user_id = {patron_id}
    """))
    checkout_count = checkouts.scalar()
    print(f"\n  📚 Checkouts: {checkout_count}")

    holds = await conn.execute(text(f"""
        SELECT COUNT(*) FROM hold WHERE user_id = {patron_id}
    """))
    hold_count = holds.scalar()
    print(f"  ⏱️  Holds: {hold_count}")

    fines = await conn.execute(text(f"""
        SELECT COALESCE(SUM(amount), 0) FROM fine
        WHERE user_id = {patron_id} AND status = 'unpaid'
    """))
    fine_amount = fines.scalar()
    print(f"  💰 Unpaid fines: ${fine_amount}")

    courses = await conn.execute(text(f"""
        SELECT COUNT(*) FROM enrollment WHERE user_id = {patron_id}
    """))
    course_count = courses.scalar()
    print(f"  📖 Course enrollments: {course_count}")

    events = await conn.execute(text(f"""
        SELECT COUNT(*) FROM event_registration
        WHERE patron_email = '{email}'
    """))
    event_count = events.scalar()
    print(f"  🎪 Event registrations: {event_count}")

    print()


if __name__ == "__main__":
    # Check for --learn flag
    if "--learn" in sys.argv:
        asyncio.run(learning_mode_main())
    else:
        asyncio.run(debug_seeded_data())
