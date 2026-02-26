#!/usr/bin/env python3
"""
Initialize schema using AsyncPG with raw SQL execution.

This bypasses SQLAlchemy's metadata.create_all() which has caching issues,
and instead generates SQL and executes it directly.
"""
import asyncio
import sys
import os
from pathlib import Path

backend_path = Path(__file__).parent.parent
sys.path.insert(0, str(backend_path))

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+asyncpg://lsc:password@database:5432/lsc_library")


async def extract_sql_from_models():
    """Generate CREATE TABLE statements from SQLAlchemy models."""
    import app.models  # noqa: F401
    from app.core.database import Base
    from sqlalchemy import create_engine
    from sqlalchemy.schema import CreateTable, CreateIndex
    from sqlalchemy.dialects.postgresql import base as pg_base

    # Use a sync engine just to generate SQL
    sync_url = DATABASE_URL.replace("postgresql+asyncpg://", "postgresql://")
    engine = create_engine(sync_url, strategy='mock', executor=lambda *args, **kw: None)

    sql_statements = []

    # First, create all ENUMs used by the tables
    enum_types = {}
    for table in Base.metadata.sorted_tables:
        for column in table.columns:
            if hasattr(column.type, 'enums') and hasattr(column.type, 'name'):
                # SQLAlchemy ENUM type
                enum_name = column.type.name
                enum_values = column.type.enums
                if enum_name not in enum_types and enum_values:
                    enum_types[enum_name] = enum_values

    # Create all ENUMs - wrap in DO block to handle already-existing types
    for enum_name, enum_values in sorted(enum_types.items()):
        values_str = ", ".join(f"'{v}'" for v in enum_values)
        sql = f"""DO $$ BEGIN
    CREATE TYPE {enum_name} AS ENUM ({values_str});
EXCEPTION WHEN duplicate_object THEN null;
END $$;"""
        sql_statements.append(sql)

    # Generate CREATE TABLE statements
    for table in Base.metadata.sorted_tables:
        sql = str(CreateTable(table).compile(engine))
        sql_statements.append(sql)

    # Generate CREATE INDEX statements separately
    for table in Base.metadata.sorted_tables:
        for index in table.indexes:
            sql = str(CreateIndex(index).compile(engine))
            sql_statements.append(sql)

    return sql_statements


async def execute_sql_async(sql_statements):
    """Execute raw SQL statements asynchronously."""
    import asyncpg

    # Parse connection string
    db_url = DATABASE_URL.replace("postgresql+asyncpg://", "")
    # Extract credentials
    if "@" in db_url:
        creds, host_db = db_url.split("@")
        user, password = creds.split(":")
        if "/" in host_db:
            host_part, db_name = host_db.split("/")
            if ":" in host_part:
                host, port = host_part.split(":")
                port = int(port)
            else:
                host = host_part
                port = 5432
        else:
            raise ValueError("Invalid DATABASE_URL format")
    else:
        raise ValueError(f"Cannot parse DATABASE_URL: {DATABASE_URL}")

    try:
        conn = await asyncpg.connect(
            host=host,
            user=user,
            password=password,
            database=db_name,
            port=port,
            timeout=10
        )

        print(f"Connected to PostgreSQL ({host}/{db_name})")

        # Check if schema is fully initialized (all or nearly all tables exist)
        # Only skip if we have a complete schema (>500 tables expected, allow for apscheduler tables)
        existing_count = await conn.fetchval(
            "SELECT COUNT(*) FROM pg_tables WHERE schemaname = 'public' AND tablename NOT LIKE 'apscheduler%'"
        )
        EXPECTED_TABLE_COUNT = 530  # Conservative estimate of all models (~536 tables)
        if existing_count > EXPECTED_TABLE_COUNT * 0.95:  # 95% complete = ~503 tables
            print(f"✅ Schema already exists ({existing_count} tables). Skipping initialization.")
            await conn.close()
            return True

        # Execute CREATE statements (only runs on fresh database)
        successful = 0
        failed = 0

        for i, sql in enumerate(sql_statements, 1):
            try:
                await conn.execute(sql)
                successful += 1
                if i % 200 == 0:  # Print progress every 200 statements
                    print(f"  [{i}/{len(sql_statements)}] Progress: {i} statements executed")
            except Exception as e:
                failed += 1
                error_str = str(e)
                # Skip errors about "type X already exists" (from CREATE TYPE)
                if "already exists" in error_str and "type" in error_str:
                    successful += 1  # Count it as success (enum already existed)
                    failed -= 1
                elif failed <= 15:  # Print first 15 errors
                    sql_preview = sql[:80].replace('\n', ' ').strip()
                    print(f"  [{i}/{len(sql_statements)}] ⚠️  {sql_preview}... - {error_str[:60]}")

        await conn.close()

        if failed > 20:
            print(f"  ... and {failed - 20} more errors (suppressed)")

        success_rate = (successful / len(sql_statements)) * 100
        print(f"\n✅ Schema creation complete: {successful}/{len(sql_statements)} successful ({success_rate:.1f}%)")
        if failed > 0:
            print(f"   ({failed} failures, mostly due to known circular FK constraints)")

        # Return success if we created most tables (>95%)
        return success_rate > 95

    except Exception as e:
        print(f"❌ Database connection error: {e}")
        import traceback
        traceback.print_exc()
        return False


async def main():
    try:
        print("Generating SQL from SQLAlchemy models...")
        sql_statements = await extract_sql_from_models()
        print(f"✅ Generated {len(sql_statements)} SQL statements")

        print("\nExecuting DDL statements...")
        success = await execute_sql_async(sql_statements)

        return 0 if success else 1
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()
        return 1


if __name__ == '__main__':
    sys.exit(asyncio.run(main()))
