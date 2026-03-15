#!/usr/bin/env python3
"""Database audit script to check table populations and missing data."""

import asyncio
import asyncpg
from typing import Dict, List, Tuple
from collections import defaultdict

DATABASE_URL = "postgresql://lsc:MIGn7nVocgKpOgiZ0Lo81gS-OJ1VfE_n@database:5432/lsc_library"

# Tables to audit
CORE_TABLES = [
    "catalog_items",
    "checkouts",
    "holds",
    "fines",
    "rooms",
    "room_bookings",
    "reading_programs",
    "steam_events",
    "makerspace_equipment",
    "volunteers",
    "volunteer_schedules",
    "ai_tools",
    "board_meetings",
    "staff_picks",
    "library_systems",
    "indie_authors",
    "indie_ebooks",
]

async def get_table_count(conn: asyncpg.Connection, table_name: str) -> int:
    """Get row count for a table."""
    try:
        result = await conn.fetchval(f"SELECT COUNT(*) FROM {table_name}")
        return result
    except Exception as e:
        print(f"Error counting {table_name}: {e}")
        return -1

async def get_all_tables(conn: asyncpg.Connection) -> List[str]:
    """Get all table names from the database."""
    query = """
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = 'public'
        AND table_type = 'BASE TABLE'
        ORDER BY table_name
    """
    rows = await conn.fetch(query)
    return [row['table_name'] for row in rows]

async def get_foreign_keys(conn: asyncpg.Connection) -> List[Dict]:
    """Get all foreign key relationships."""
    query = """
        SELECT
            tc.table_name as child_table,
            kcu.column_name as child_column,
            ccu.table_name AS parent_table,
            ccu.column_name AS parent_column
        FROM information_schema.table_constraints AS tc
        JOIN information_schema.key_column_usage AS kcu
            ON tc.constraint_name = kcu.constraint_name
            AND tc.table_schema = kcu.table_schema
        JOIN information_schema.constraint_column_usage AS ccu
            ON ccu.constraint_name = tc.constraint_name
            AND ccu.table_schema = tc.table_schema
        WHERE tc.constraint_type = 'FOREIGN KEY'
        AND tc.table_schema = 'public'
        ORDER BY tc.table_name, kcu.column_name
    """
    rows = await conn.fetch(query)
    return [dict(row) for row in rows]

async def check_orphaned_dependencies(
    conn: asyncpg.Connection,
    table_counts: Dict[str, int],
    foreign_keys: List[Dict]
) -> List[str]:
    """Check for tables with data that depend on empty parent tables."""
    issues = []

    for fk in foreign_keys:
        child_table = fk['child_table']
        parent_table = fk['parent_table']
        child_count = table_counts.get(child_table, 0)
        parent_count = table_counts.get(parent_table, 0)

        # If child has data but parent is empty, that's a problem
        if child_count > 0 and parent_count == 0:
            issues.append(
                f"⚠️  {child_table} has {child_count} rows but depends on empty {parent_table}"
            )

    return issues

async def get_sample_data(conn: asyncpg.Connection, table_name: str, limit: int = 3) -> List[Dict]:
    """Get sample rows from a table."""
    try:
        query = f"SELECT * FROM {table_name} LIMIT {limit}"
        rows = await conn.fetch(query)
        return [dict(row) for row in rows]
    except Exception as e:
        return []

async def main():
    """Main audit function."""
    print("=" * 80)
    print("LSC LIBRARY SYSTEM DATABASE AUDIT")
    print("=" * 80)
    print()

    # Connect to database
    try:
        conn = await asyncpg.connect(DATABASE_URL)
        print("✓ Successfully connected to database")
        print()
    except Exception as e:
        print(f"✗ Failed to connect to database: {e}")
        return

    try:
        # Get all tables
        all_tables = await get_all_tables(conn)
        print(f"Found {len(all_tables)} tables in database")
        print()

        # Get table counts
        print("=" * 80)
        print("1. CORE TABLES STATUS")
        print("=" * 80)
        print()

        table_counts = {}
        for table in CORE_TABLES:
            count = await get_table_count(conn, table)
            table_counts[table] = count

            if count == -1:
                status = "❌ NOT FOUND"
            elif count == 0:
                status = "⚠️  EMPTY"
            else:
                status = f"✓ {count} rows"

            print(f"{table:30} {status}")

        print()

        # Get counts for all other tables
        for table in all_tables:
            if table not in table_counts:
                count = await get_table_count(conn, table)
                table_counts[table] = count

        # Check foreign key dependencies
        print("=" * 80)
        print("2. FOREIGN KEY DEPENDENCY CHECK")
        print("=" * 80)
        print()

        foreign_keys = await get_foreign_keys(conn)
        print(f"Found {len(foreign_keys)} foreign key relationships")
        print()

        orphan_issues = await check_orphaned_dependencies(conn, table_counts, foreign_keys)

        if orphan_issues:
            print("Found dependency issues:")
            for issue in orphan_issues:
                print(issue)
        else:
            print("✓ No orphaned dependencies found")

        print()

        # Critical missing data
        print("=" * 80)
        print("3. CRITICAL MISSING DATA")
        print("=" * 80)
        print()

        critical_tables = {
            'users': 'User accounts (patrons and staff)',
            'catalog_items': 'Library catalog (books, media, etc)',
            'item_copies': 'Physical copies of catalog items',
        }

        critical_empty = []
        for table, description in critical_tables.items():
            count = table_counts.get(table, 0)
            if count == 0:
                critical_empty.append(f"⚠️  {table:30} - {description}")

        if critical_empty:
            print("Empty critical tables:")
            for item in critical_empty:
                print(item)
        else:
            print("✓ All critical tables have data")

        print()

        # Empty tables
        print("=" * 80)
        print("4. ALL EMPTY TABLES")
        print("=" * 80)
        print()

        empty_tables = [table for table, count in table_counts.items() if count == 0]

        if empty_tables:
            print(f"Found {len(empty_tables)} empty tables:")
            for table in sorted(empty_tables):
                print(f"  - {table}")
        else:
            print("✓ No empty tables found")

        print()

        # Recommendations
        print("=" * 80)
        print("5. SEEDING RECOMMENDATIONS")
        print("=" * 80)
        print()

        print("CRITICAL (Required for core functionality):")
        print("  1. users - At least one librarian/admin account")
        print("  2. catalog_items - Sample books/media in catalog")
        print("  3. item_copies - Physical copies of catalog items")
        print()

        print("HIGH PRIORITY (Common operations):")
        if table_counts.get('checkouts', 0) == 0:
            print("  - checkouts - Sample active loans")
        if table_counts.get('holds', 0) == 0:
            print("  - holds - Sample patron holds/reservations")
        if table_counts.get('fines', 0) == 0:
            print("  - fines - Sample overdue fines")
        if table_counts.get('rooms', 0) == 0:
            print("  - rooms - Meeting/study rooms")
        print()

        print("MEDIUM PRIORITY (Enhanced features):")
        if table_counts.get('steam_events', 0) == 0:
            print("  - steam_events - STEAM programming")
        if table_counts.get('reading_programs', 0) == 0:
            print("  - reading_programs - Summer reading, etc")
        if table_counts.get('makerspace_equipment', 0) == 0:
            print("  - makerspace_equipment - Equipment inventory")
        if table_counts.get('volunteers', 0) == 0:
            print("  - volunteers - Volunteer staff")
        print()

        print("OPTIONAL (Demo/showcase features):")
        if table_counts.get('staff_picks', 0) == 0:
            print("  - staff_picks - Curated collections")
        if table_counts.get('board_meetings', 0) == 0:
            print("  - board_meetings - Governance records")
        if table_counts.get('indie_authors', 0) == 0:
            print("  - indie_authors - Self-published authors")
        if table_counts.get('ai_tools', 0) == 0:
            print("  - ai_tools - AI assistant tools")
        print()

        # Table summary
        print("=" * 80)
        print("6. SUMMARY")
        print("=" * 80)
        print()
        print(f"Total tables: {len(all_tables)}")
        print(f"Empty tables: {len(empty_tables)}")
        print(f"Populated tables: {len([t for t in all_tables if table_counts.get(t, 0) > 0])}")
        print(f"Total rows across all tables: {sum(table_counts.values())}")
        print()

    finally:
        await conn.close()

if __name__ == "__main__":
    asyncio.run(main())
