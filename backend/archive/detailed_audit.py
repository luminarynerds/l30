#!/usr/bin/env python3
"""Detailed database audit with specific checks."""

import asyncio
import asyncpg
from typing import Dict, List

DATABASE_URL = "postgresql://lsc:MIGn7nVocgKpOgiZ0Lo81gS-OJ1VfE_n@database:5432/lsc_library"

async def main():
    conn = await asyncpg.connect(DATABASE_URL)

    try:
        print("=" * 80)
        print("DETAILED DATABASE AUDIT")
        print("=" * 80)
        print()

        # Check users table
        print("USERS TABLE:")
        user_count = await conn.fetchval("SELECT COUNT(*) FROM users")
        print(f"  Total users: {user_count}")

        role_counts = await conn.fetch("""
            SELECT role, COUNT(*) as count
            FROM users
            GROUP BY role
            ORDER BY role
        """)
        for row in role_counts:
            print(f"    - {row['role']}: {row['count']}")
        print()

        # Check catalog_items
        print("CATALOG ITEMS:")
        catalog_count = await conn.fetchval("SELECT COUNT(*) FROM catalog_items")
        print(f"  Total catalog items: {catalog_count}")

        material_counts = await conn.fetch("""
            SELECT material_type, COUNT(*) as count
            FROM catalog_items
            GROUP BY material_type
            ORDER BY count DESC
        """)
        for row in material_counts:
            print(f"    - {row['material_type']}: {row['count']}")
        print()

        # Check item_copies
        print("ITEM COPIES:")
        copies_count = await conn.fetchval("SELECT COUNT(*) FROM item_copies")
        print(f"  Total physical copies: {copies_count}")

        if copies_count > 0:
            status_counts = await conn.fetch("""
                SELECT status, COUNT(*) as count
                FROM item_copies
                GROUP BY status
                ORDER BY count DESC
            """)
            for row in status_counts:
                print(f"    - {row['status']}: {row['count']}")
        else:
            print("    ⚠️  NO PHYSICAL COPIES - This is critical!")
            print("    Without item_copies, patrons cannot check out items.")
        print()

        # Check checkouts
        print("CHECKOUTS:")
        checkout_count = await conn.fetchval("SELECT COUNT(*) FROM checkouts")
        print(f"  Total active checkouts: {checkout_count}")

        if checkout_count == 0:
            print("    ⚠️  No active checkouts - consider adding demo data")
        print()

        # Check holds
        print("HOLDS:")
        holds_count = await conn.fetchval("SELECT COUNT(*) FROM holds")
        print(f"  Total holds: {holds_count}")

        if holds_count > 0:
            status_counts = await conn.fetch("""
                SELECT status, COUNT(*) as count
                FROM holds
                GROUP BY status
                ORDER BY count DESC
            """)
            for row in status_counts:
                print(f"    - {row['status']}: {row['count']}")
        print()

        # Check fines
        print("FINES:")
        fines_count = await conn.fetchval("SELECT COUNT(*) FROM fines")
        print(f"  Total fines: {fines_count}")

        if fines_count == 0:
            print("    No fines recorded")
        print()

        # Check branches
        print("BRANCHES:")
        branch_count = await conn.fetchval("SELECT COUNT(*) FROM branches")
        print(f"  Total branches: {branch_count}")

        if branch_count > 0:
            branches = await conn.fetch("SELECT id, name FROM branches ORDER BY name")
            for b in branches:
                print(f"    - {b['name']} (ID: {b['id']})")
        print()

        # Check rooms
        print("ROOMS:")
        room_count = await conn.fetchval("SELECT COUNT(*) FROM rooms")
        print(f"  Total rooms: {room_count}")

        if room_count == 0:
            print("    ⚠️  No rooms - room booking feature won't work")
        print()

        # Check reading_programs
        print("READING PROGRAMS:")
        program_count = await conn.fetchval("SELECT COUNT(*) FROM reading_programs")
        print(f"  Total programs: {program_count}")

        if program_count > 0:
            status_counts = await conn.fetch("""
                SELECT status, COUNT(*) as count
                FROM reading_programs
                GROUP BY status
                ORDER BY count DESC
            """)
            for row in status_counts:
                print(f"    - {row['status']}: {row['count']}")
        print()

        # Check events
        print("EVENTS:")
        event_count = await conn.fetchval("SELECT COUNT(*) FROM events")
        print(f"  Total events: {event_count}")

        if event_count > 0:
            status_counts = await conn.fetch("""
                SELECT status, COUNT(*) as count
                FROM events
                GROUP BY status
                ORDER BY count DESC
            """)
            for row in status_counts:
                print(f"    - {row['status']}: {row['count']}")
        print()

        # Check board meetings
        print("BOARD MEETINGS:")
        meeting_count = await conn.fetchval("SELECT COUNT(*) FROM board_meetings")
        print(f"  Total meetings: {meeting_count}")

        if meeting_count > 0:
            status_counts = await conn.fetch("""
                SELECT status, COUNT(*) as count
                FROM board_meetings
                GROUP BY status
                ORDER BY count DESC
            """)
            for row in status_counts:
                print(f"    - {row['status']}: {row['count']}")
        print()

        # Check AI tools
        print("AI TOOLS:")
        ai_tools_count = await conn.fetchval("SELECT COUNT(*) FROM ai_tools")
        print(f"  Total AI tools: {ai_tools_count}")

        if ai_tools_count > 0:
            tools = await conn.fetch("""
                SELECT name, category, is_enabled
                FROM ai_tools
                ORDER BY category, name
            """)
            for t in tools:
                status = "✓" if t['is_enabled'] else "✗"
                print(f"    {status} {t['name']} ({t['category']})")
        print()

        # Check indie authors and ebooks
        print("INDIE PUBLISHING:")
        indie_authors_count = await conn.fetchval("SELECT COUNT(*) FROM indie_authors")
        indie_ebooks_count = await conn.fetchval("SELECT COUNT(*) FROM indie_ebooks")
        print(f"  Authors: {indie_authors_count}")
        print(f"  Ebooks: {indie_ebooks_count}")

        if indie_authors_count == 0:
            print("    ⚠️  No indie authors - local publishing feature won't work")
        print()

        # Check library systems
        print("LIBRARY SYSTEMS:")
        systems_count = await conn.fetchval("SELECT COUNT(*) FROM library_systems")
        print(f"  Total library systems: {systems_count}")

        if systems_count > 0:
            systems = await conn.fetch("SELECT system_name, total_branches FROM library_systems")
            for s in systems:
                print(f"    - {s['system_name']} ({s['total_branches']} branches)")
        print()

        # Critical gaps analysis
        print("=" * 80)
        print("CRITICAL GAPS ANALYSIS")
        print("=" * 80)
        print()

        gaps = []

        # Check if we have catalog but no copies
        if catalog_count > 0 and copies_count == 0:
            gaps.append({
                'priority': 'CRITICAL',
                'issue': 'Catalog items exist but no physical copies',
                'impact': 'Cannot checkout items - core circulation feature broken',
                'action': 'Create item_copies for existing catalog_items'
            })

        # Check if we have copies but no circulation
        if copies_count > 0 and checkout_count == 0:
            gaps.append({
                'priority': 'HIGH',
                'issue': 'No active checkouts',
                'impact': 'Circulation features not demonstrated',
                'action': 'Create sample checkouts for demo purposes'
            })

        # Check rooms
        if room_count == 0:
            gaps.append({
                'priority': 'HIGH',
                'issue': 'No rooms defined',
                'impact': 'Room booking feature non-functional',
                'action': 'Create sample meeting/study rooms'
            })

        # Check indie publishing
        if indie_authors_count == 0:
            gaps.append({
                'priority': 'MEDIUM',
                'issue': 'No indie authors',
                'impact': 'Local publishing feature non-functional',
                'action': 'Create sample indie authors and ebooks'
            })

        for gap in gaps:
            print(f"[{gap['priority']}] {gap['issue']}")
            print(f"  Impact: {gap['impact']}")
            print(f"  Action: {gap['action']}")
            print()

        if not gaps:
            print("✓ No critical gaps found!")
            print()

        # Recommendations summary
        print("=" * 80)
        print("PRIORITIZED SEEDING RECOMMENDATIONS")
        print("=" * 80)
        print()

        print("1. CRITICAL - DO IMMEDIATELY:")
        if copies_count == 0:
            print("   ✗ Create item_copies for catalog items (circulation won't work)")
        else:
            print("   ✓ Item copies exist")
        print()

        print("2. HIGH PRIORITY - DO SOON:")
        items = []
        if checkout_count == 0:
            items.append("Create sample checkouts")
        if fines_count == 0:
            items.append("Create sample fines")
        if room_count == 0:
            items.append("Create rooms")

        if items:
            for item in items:
                print(f"   - {item}")
        else:
            print("   ✓ All high priority items complete")
        print()

        print("3. MEDIUM PRIORITY - NICE TO HAVE:")
        items = []
        if indie_authors_count == 0:
            items.append("Create indie authors/ebooks")

        # Check for missing tables
        missing_tables = [
            ('volunteers', 'Volunteer management'),
            ('makerspace_equipment', 'Makerspace features'),
            ('staff_picks', 'Staff recommendations'),
        ]

        for table, desc in missing_tables:
            exists = await conn.fetchval(f"""
                SELECT EXISTS (
                    SELECT FROM information_schema.tables
                    WHERE table_schema = 'public'
                    AND table_name = '{table}'
                )
            """)
            if not exists:
                items.append(f"Create {table} table for {desc}")

        if items:
            for item in items:
                print(f"   - {item}")
        else:
            print("   ✓ All medium priority items complete")
        print()

        print("4. OPTIONAL - DEMO/SHOWCASE:")
        print("   - Add more diverse catalog items")
        print("   - Add more events and programs")
        print("   - Add volunteer schedules")
        print("   - Add more board meetings/governance data")
        print()

    finally:
        await conn.close()

if __name__ == "__main__":
    asyncio.run(main())
