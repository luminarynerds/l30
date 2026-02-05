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
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+asyncpg://lsc:lsc_dev_pwd@localhost:5432/lsc_test"
)
BACKEND_PATH = Path(__file__).parent.parent


async def run_alembic_migrations(database_url: str = DATABASE_URL):
    """
    Run Alembic migrations on the test database.

    Falls back to raw table creation if Alembic is not configured.
    """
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
        print(f"⚠️  Alembic migrations skipped: {e}")
        print("   Falling back to raw table creation...")
        return False


async def create_tables_from_models(database_url: str = DATABASE_URL):
    """
    Create tables directly from SQLAlchemy models.

    Used as fallback when Alembic is not available.
    """
    # Import all models to register them with Base
    import app.models  # noqa: F401
    from app.core.database import Base

    engine = create_async_engine(database_url)

    try:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        print("✅ Tables created from SQLAlchemy models")
        return True
    except Exception as e:
        print(f"❌ Error creating tables: {e}")
        return False
    finally:
        await engine.dispose()


async def initialize_test_database(
    database_url: str = DATABASE_URL,
    use_alembic: bool = True
) -> bool:
    """
    Initialize test database schema.

    Args:
        database_url: PostgreSQL connection URL
        use_alembic: Try to use Alembic migrations first

    Returns:
        True if successful, False otherwise
    """
    print(f"Initializing test database: {database_url.split('@')[-1]}")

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
    engine = create_async_engine(database_url)

    try:
        async with engine.connect() as conn:
            await conn.execute(text("SELECT 1"))
        print("✅ Database is accessible")
        return True
    except Exception as e:
        print(f"❌ Cannot connect to database: {e}")
        return False
    finally:
        await engine.dispose()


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
