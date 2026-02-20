#!/usr/bin/env python3
"""
Comprehensive LSC Seeded Data Debugging Script
Checks database connectivity, table structure, row counts, and data integrity
"""

import os
import sys
import asyncio
from pathlib import Path
from urllib.parse import urlparse

# Add backend to path
sys.path.insert(0, str(Path(__file__).parent / "backend"))

from sqlalchemy import text, MetaData, Table, select, func
from sqlalchemy.ext.asyncio import create_async_engine

async def get_database_url():
    """Get database URL from environment or use default."""
    db_url = os.getenv("DATABASE_URL")

    if db_url:
        print(f"✓ Using DATABASE_URL from environment")
        return db_url

    # Try to use default dev setup
    db_url = "postgresql+asyncpg://lsc:lsc_dev_pwd@localhost:5434/lsc_library"
    print(f"⚠ Using default dev DATABASE_URL: {db_url}")
    return db_url

async def test_connection(db_url: str) -> bool:
    """Test if we can connect to the database."""
    try:
        engine = create_async_engine(db_url, echo=False, pool_size=1)
        async with engine.begin() as conn:
            result = await conn.execute(text("SELECT 1"))
            print("✓ Database connection successful")
            await engine.dispose()
            return True
    except Exception as e:
        print(f"✗ Database connection failed: {e}")
        return False

async def get_table_list(db_url: str) -> list:
    """Get list of all tables in the database."""
    try:
        engine = create_async_engine(db_url, echo=False, pool_size=1)

        async with engine.begin() as conn:
            result = await conn.execute(text("""
                SELECT table_name
                FROM information_schema.tables
                WHERE table_schema = 'public'
                ORDER BY table_name
            """))
            tables = [row[0] for row in result.fetchall()]
            await engine.dispose()
            return tables
    except Exception as e:
        print(f"✗ Error getting table list: {e}")
        return []

async def count_rows(db_url: str, table_name: str) -> int:
    """Count rows in a specific table."""
    try:
        engine = create_async_engine(db_url, echo=False, pool_size=1)
        metadata = MetaData()

        async with engine.begin() as conn:
            table = await conn.run_sync(
                lambda sync_conn: Table(table_name, metadata, autoload_with=sync_conn)
            )
            result = await conn.execute(select(func.count()).select_from(table))
            count = result.scalar()
            await engine.dispose()
            return count
    except Exception as e:
        return 0

async def get_sample_data(db_url: str, table_name: str, limit: int = 5) -> dict:
    """Get sample data from a table."""
    try:
        engine = create_async_engine(db_url, echo=False, pool_size=1)
        metadata = MetaData()

        async with engine.begin() as conn:
            table = await conn.run_sync(
                lambda sync_conn: Table(table_name, metadata, autoload_with=sync_conn)
            )
            result = await conn.execute(select(table).limit(limit))
            columns = result.keys()
            rows = result.fetchall()
            await engine.dispose()
            return {
                "columns": list(columns),
                "rows": [dict(zip(columns, row)) for row in rows]
            }
    except Exception as e:
        return {"error": str(e)}

async def check_key_seeded_tables(db_url: str) -> dict:
    """Check key tables that should have been seeded."""
    key_tables = [
        "library_system",
        "region",
        "branch",
        "branch_settings",
        "system_settings",
        "user",
        "patron",
        "catalog_item",
        "circulation_event",
        "fine",
        "hold",
    ]

    results = {}
    for table in key_tables:
        try:
            count = await count_rows(db_url, table)
            sample = await get_sample_data(db_url, table, limit=2)
            results[table] = {
                "exists": True,
                "row_count": count,
                "sample_data": sample
            }
        except Exception as e:
            results[table] = {
                "exists": False,
                "error": str(e)
            }

    return results

async def check_foreign_key_constraints(db_url: str) -> dict:
    """Check for broken foreign key constraints."""
    try:
        engine = create_async_engine(db_url, echo=False, pool_size=1)

        async with engine.begin() as conn:
            # Get all foreign key constraints
            result = await conn.execute(text("""
                SELECT
                    constraint_name,
                    table_name,
                    column_name,
                    referenced_table_name,
                    referenced_column_name
                FROM information_schema.referential_constraints AS rc
                JOIN information_schema.key_column_usage AS kcu
                    ON rc.constraint_name = kcu.constraint_name
                WHERE table_schema = 'public'
                LIMIT 20
            """))

            constraints = result.fetchall()
            await engine.dispose()
            return {
                "constraint_count": len(constraints),
                "constraints": [
                    {
                        "constraint": row[0],
                        "table": row[1],
                        "column": row[2],
                        "referenced_table": row[3],
                        "referenced_column": row[4]
                    }
                    for row in constraints
                ]
            }
    except Exception as e:
        return {"error": str(e)}

async def check_seed_scripts():
    """Check if seed scripts exist and are executable."""
    results = {}
    seed_files = [
        "backend/app/seeds/bootstrap_library_system.py",
        "backend/app/seeds/seeder.py",
        "backend/app/seeds/cli.py",
    ]

    for file_path in seed_files:
        full_path = Path("/home/user/lsc") / file_path
        results[file_path] = {
            "exists": full_path.exists(),
            "size": full_path.stat().st_size if full_path.exists() else 0,
        }

    return results

async def main():
    """Run all debugging checks."""
    print("\n" + "=" * 80)
    print("LSC SEED DATA DEBUGGING TOOL")
    print("=" * 80)

    # Get database URL
    db_url = await get_database_url()

    # Test connection
    print("\n1. DATABASE CONNECTION TEST")
    print("-" * 80)
    if not await test_connection(db_url):
        print("\n⚠ Database is not running. Starting database...")
        # Try to get connection info
        parsed = urlparse(db_url)
        print(f"  Expected: {parsed.hostname}:{parsed.port}")
        print(f"  Database: {parsed.path.lstrip('/')}")
        print(f"  User: {parsed.username}")
        print("\n  To start the database:")
        print("    cd /home/user/lsc")
        print("    docker-compose up -d database")
        return 1

    # Get table list
    print("\n2. AVAILABLE TABLES")
    print("-" * 80)
    tables = await get_table_list(db_url)
    print(f"Total tables: {len(tables)}")
    for table in sorted(tables):
        count = await count_rows(db_url, table)
        status = "✓" if count > 0 else "○"
        print(f"  {status} {table:<40} ({count:>6} rows)")

    # Check key seeded tables
    print("\n3. KEY SEEDED TABLES VERIFICATION")
    print("-" * 80)
    seeded_tables = await check_key_seeded_tables(db_url)

    for table_name, info in seeded_tables.items():
        if info.get("exists"):
            count = info.get("row_count", 0)
            status = "✓" if count > 0 else "○"
            print(f"\n{status} {table_name.upper()} ({count} rows)")

            sample = info.get("sample_data", {})
            if sample.get("rows"):
                columns = sample.get("columns", [])
                print(f"   Columns: {', '.join(columns[:5])}")
                if len(columns) > 5:
                    print(f"            ... and {len(columns) - 5} more")

                for idx, row in enumerate(sample.get("rows", [])[:2], 1):
                    print(f"\n   Sample {idx}:")
                    for col, val in list(row.items())[:5]:
                        print(f"     {col}: {val}")
                    if len(row) > 5:
                        print(f"     ... and {len(row) - 5} more columns")
            elif sample.get("error"):
                print(f"   Error: {sample['error']}")
        else:
            print(f"\n○ {table_name.upper()} (table not found)")

    # Check foreign keys
    print("\n4. FOREIGN KEY CONSTRAINTS")
    print("-" * 80)
    fk_info = await check_foreign_key_constraints(db_url)
    if fk_info.get("error"):
        print(f"Error: {fk_info['error']}")
    else:
        print(f"Total constraints: {fk_info.get('constraint_count', 0)}")
        for constraint in fk_info.get("constraints", [])[:5]:
            print(f"\n  {constraint['constraint']}:")
            print(f"    {constraint['table']}.{constraint['column']} →")
            print(f"    {constraint['referenced_table']}.{constraint['referenced_column']}")

    # Check seed scripts
    print("\n5. SEED SCRIPT FILES")
    print("-" * 80)
    script_info = await check_seed_scripts()
    for script, info in script_info.items():
        status = "✓" if info["exists"] else "✗"
        size = f"({info['size']} bytes)" if info["exists"] else ""
        print(f"  {status} {script:<50} {size}")

    # Summary
    print("\n6. SUMMARY & NEXT STEPS")
    print("-" * 80)

    # Count non-empty tables
    tables_with_data = 0
    for table in tables:
        count = await count_rows(db_url, table)
        if count > 0:
            tables_with_data += 1

    print(f"\nTotal tables with data: {tables_with_data}/{len(tables)}")

    if tables_with_data == 0:
        print("\n⚠ No seeded data found!")
        print("\nTo seed the database, run:")
        print("  1. Ensure database is running:")
        print("       docker-compose up -d database")
        print("\n  2. Run migrations:")
        print("       cd /home/user/lsc/backend")
        print("       alembic upgrade head")
        print("\n  3. Run seed script:")
        print("       python -m app.seeds.cli bootstrap")
        print("\n  Or all at once:")
        print("       docker-compose up -d && docker-compose exec backend alembic upgrade head")
        print("       docker-compose exec backend python -m app.seeds.cli bootstrap")
    else:
        print("\n✓ Database has data. Checking if key system tables are seeded...")

        key_counts = {}
        for table in ["library_system", "region", "branch", "user", "catalog_item"]:
            key_counts[table] = await count_rows(db_url, table)

        if key_counts.get("library_system", 0) > 0:
            print("✓ Library system is initialized")
        else:
            print("✗ Library system NOT found - run: python -m app.seeds.cli bootstrap")

    print("\n" + "=" * 80 + "\n")
    return 0

if __name__ == "__main__":
    exit_code = asyncio.run(main())
    sys.exit(exit_code)
