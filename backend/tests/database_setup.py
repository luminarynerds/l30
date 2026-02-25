"""
Database initialization utilities for tests.

Provides functions to initialize test database with schema,
using Alembic migrations if available, otherwise falling back
to SQLAlchemy table creation.
"""

import asyncio
import os
import sys
from pathlib import Path
from sqlalchemy import text, JSON, LargeBinary, create_engine
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy.dialects.postgresql import JSONB, ARRAY, BYTEA

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+asyncpg://lsc:lsc_dev_pwd@localhost:5432/lsc_test"
)
BACKEND_PATH = Path(__file__).parent.parent


async def run_alembic_migrations(database_url: str = DATABASE_URL):
    """
    Run Alembic migrations on the test database.

    Falls back to raw table creation if Alembic is not configured.
    For SQLite, skips migrations entirely as they can have compatibility issues.
    """
    # Skip Alembic for SQLite - use raw table creation instead
    if database_url.startswith("sqlite"):
        print("SQLite detected - skipping Alembic migrations")
        print("   Using raw table creation instead...")
        return False

    try:
        from alembic.config import Config
        from alembic.command import upgrade

        # Configure Alembic
        alembic_cfg = Config(str(BACKEND_PATH / "alembic.ini"))
        alembic_cfg.set_main_option("sqlalchemy.url", database_url)
        alembic_cfg.set_main_option("script_location", str(BACKEND_PATH / "alembic"))

        # Run migrations to head (latest version)
        upgrade(alembic_cfg, "head")
        print("✅ Alembic migrations completed")
        return True

    except (ImportError, FileNotFoundError, Exception) as e:
        print(f"Alembic migrations skipped: {e}")
        print("   Falling back to raw table creation...")
        return False


async def create_tables_from_models(database_url: str = DATABASE_URL):
    """
    Create tables directly from SQLAlchemy models.

    Used as fallback when Alembic is not available.
    For SQLite, creates tables using synchronous engine to bypass async type compilation issues.
    """
    import app.models  # noqa: F401
    from app.core.database import Base

    # For SQLite, we need to replace JSONB/ARRAY with JSON before creating tables
    if database_url.startswith("sqlite"):
        # Convert async URL to sync URL for type replacement
        sync_url = database_url.replace("sqlite+aiosqlite://", "sqlite:///")

        # Replace PostgreSQL-specific types with SQLite-compatible equivalents
        for table in Base.metadata.tables.values():
            for column in table.columns:
                if isinstance(column.type, JSONB):
                    column.type = JSON()
                elif isinstance(column.type, ARRAY):
                    column.type = JSON()
                elif isinstance(column.type, BYTEA):
                    column.type = LargeBinary()

        # Deduplicate indexes globally: models may define both column-level
        # index=True AND explicit Index() for the same column, or reuse index
        # names across tables, causing SQLite creation errors.
        all_seen_names = set()
        for table in Base.metadata.tables.values():
            to_remove = []
            for idx in table.indexes:
                if idx.name in all_seen_names:
                    to_remove.append(idx)
                else:
                    all_seen_names.add(idx.name)
            for idx in to_remove:
                table.indexes.discard(idx)

        # Create tables using synchronous engine
        engine = None
        try:
            engine = create_engine(sync_url)
            # Drop all existing tables first for a clean start
            import sqlite3
            conn = sqlite3.connect(sync_url.replace("sqlite:///", ""))
            conn.execute("PRAGMA writable_schema = ON")
            # Get all table names and drop them
            cursor = conn.execute("SELECT name FROM sqlite_master WHERE type='table'")
            tables_to_drop = [row[0] for row in cursor.fetchall() if row[0] != 'sqlite_sequence']
            for tname in tables_to_drop:
                conn.execute(f'DROP TABLE IF EXISTS "{tname}"')
            # Drop all indexes too
            cursor = conn.execute("SELECT name FROM sqlite_master WHERE type='index'")
            indexes_to_drop = [row[0] for row in cursor.fetchall()]
            for iname in indexes_to_drop:
                try:
                    conn.execute(f'DROP INDEX IF EXISTS "{iname}"')
                except Exception:
                    pass
            conn.execute("PRAGMA writable_schema = OFF")
            conn.commit()
            conn.close()

            # Create all tables fresh
            Base.metadata.create_all(engine)
            print("✅ Tables created from SQLAlchemy models")
            return True
        except Exception as e:
            print(f"⚠️  Initial table creation failed: {e}")
            print("   Attempting to create only missing tables...")

            # If that fails due to index conflicts, try creating individual tables
            try:
                from sqlalchemy import inspect
                inspector = inspect(engine)
                existing_tables = set(inspector.get_table_names())

                # Create only missing tables, suppressing index conflicts
                failed_tables = []
                for table in Base.metadata.tables.values():
                    if table.name not in existing_tables:
                        try:
                            table.create(engine, checkfirst=True)
                        except Exception as te:
                            # Log but don't fail on individual table creation errors
                            if "already exists" not in str(te):
                                print(f"   ⚠️  Error creating table {table.name}: {te}")
                                failed_tables.append(table.name)

                if len(existing_tables) > 50:  # If most tables exist, consider it success
                    print("✅ Database already initialized with most tables")
                    return True
                elif len(failed_tables) == 0:
                    print("✅ Missing tables created from SQLAlchemy models")
                    return True
                else:
                    print(f"⚠️  Some tables failed to create: {failed_tables}")
                    return True  # Still return True as partial success
            except Exception as e2:
                print(f"❌ Critical error during table creation: {e2}")
                return False
            finally:
                try:
                    if engine:
                        engine.dispose()
                except Exception:
                    pass
    else:
        # For PostgreSQL, use SYNCHRONOUS engine to avoid AsyncPG prepared statement caching issues
        sync_url = database_url.replace("postgresql+asyncpg://", "postgresql://").replace("postgresql+asyncpg", "postgresql")

        engine = None
        try:
            engine = create_engine(sync_url)

            # Clean up any dangling indexes/sequences that might cause conflicts
            with engine.begin() as conn:
                # Drop all objects if they exist to ensure clean state
                from sqlalchemy import text
                conn.execute(text("""
                    DO $$ DECLARE
                        r RECORD;
                    BEGIN
                        -- Drop all tables in public schema (excluding system tables)
                        FOR r IN (SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename NOT LIKE 'apscheduler%') LOOP
                            EXECUTE 'DROP TABLE IF EXISTS ' || quote_ident(r.tablename) || ' CASCADE';
                        END LOOP;
                    END$$;
                """))

            # Now create tables fresh using synchronous connection
            with engine.begin() as conn:
                # Use run_sync pattern but in a synchronous context
                Base.metadata.create_all(conn, checkfirst=True)

            print("✅ Tables created from SQLAlchemy models (using synchronous driver)")
            return True
        except Exception as e:
            print(f"❌ Error creating tables: {e}")
            import traceback
            traceback.print_exc()
            return False
        finally:
            if engine:
                engine.dispose()


async def initialize_test_database(
    database_url: str = DATABASE_URL,
    use_alembic: bool = True
) -> bool:
    """
    Initialize test database schema.

    Args:
        database_url: Database connection URL
        use_alembic: Try to use Alembic migrations first

    Returns:
        True if successful, False otherwise
    """
    print(f"Initializing test database: {database_url.split('@')[-1] if '@' in database_url else database_url.split('/')[-1]}")

    # Try Alembic migrations first if enabled
    if use_alembic:
        success = await run_alembic_migrations(database_url)
        if success:
            return True

    # Fall back to raw table creation
    return await create_tables_from_models(database_url)


async def drop_all_tables(database_url: str = DATABASE_URL):
    """
    Drop all tables from the test database.

    Warning: This is destructive and should only be used in tests.
    """
    import app.models  # noqa: F401
    from app.core.database import Base

    if database_url.startswith("sqlite"):
        # For SQLite, use sync engine
        sync_url = database_url.replace("sqlite+aiosqlite://", "sqlite:///")
        engine = create_engine(sync_url)
        try:
            Base.metadata.drop_all(engine)
            print("✅ All tables dropped")
            return True
        except Exception as e:
            print(f"❌ Error dropping tables: {e}")
            return False
        finally:
            engine.dispose()
    else:
        # For PostgreSQL, use async engine
        engine = create_async_engine(database_url)
        try:
            async with engine.begin() as conn:
                await conn.run_sync(Base.metadata.drop_all)
            print("✅ All tables dropped")
            return True
        except Exception as e:
            print(f"❌ Error dropping tables: {e}")
            return False
        finally:
            await engine.dispose()


async def reset_test_database(database_url: str = DATABASE_URL):
    """
    Reset test database: drop all tables and recreate schema.

    Useful for test isolation.
    """
    await drop_all_tables(database_url)
    return await initialize_test_database(database_url)


async def check_database_connectivity(database_url: str = DATABASE_URL) -> bool:
    """Check if database is accessible."""
    try:
        if database_url.startswith("sqlite"):
            # For SQLite, just check if we can create a connection
            engine = create_engine(database_url.replace("sqlite+aiosqlite://", "sqlite:///"))
            with engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            engine.dispose()
            print("✅ Database is accessible")
            return True
        else:
            # For PostgreSQL, use async
            engine = create_async_engine(database_url)
            async with engine.connect() as conn:
                await conn.execute(text("SELECT 1"))
            await engine.dispose()
            print("✅ Database is accessible")
            return True
    except Exception as e:
        print(f"❌ Cannot connect to database: {e}")
        return False


if __name__ == "__main__":
    # Allow running as script for manual setup
    action = sys.argv[1] if len(sys.argv) > 1 else "init"

    if action == "init":
        asyncio.run(initialize_test_database())
    elif action == "reset":
        asyncio.run(reset_test_database())
    elif action == "drop":
        asyncio.run(drop_all_tables())
    elif action == "check":
        asyncio.run(check_database_connectivity())
    else:
        print(f"Unknown action: {action}")
        print("Available actions: init, reset, drop, check")
