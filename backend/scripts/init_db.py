#!/usr/bin/env python3
"""
Database initialization script.

Initializes the database schema from SQLAlchemy models.
Used by CI/CD pipelines and Docker entrypoint.

Usage:
    python scripts/init_db.py
    python scripts/init_db.py --drop  # Drop tables first (dangerous)
"""

import sys
import os
import asyncio
from pathlib import Path

backend_path = Path(__file__).parent.parent
sys.path.insert(0, str(backend_path))

from sqlalchemy.ext.asyncio import create_async_engine

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+asyncpg://lsc:MIGn7nVocgKpOgiZ0Lo81gS-OJ1VfE_n@localhost:5432/lsc_library")


async def init_database(drop_first: bool = False):
    """Initialize database schema from SQLAlchemy models."""
    # Import Base and all models to register them
    import app.models  # noqa: F401
    from app.core.database import Base

    engine = create_async_engine(DATABASE_URL)

    try:
        async with engine.begin() as conn:
            if drop_first:
                print("⚠️  Dropping all tables...")
                await conn.run_sync(Base.metadata.drop_all)
                print("✅ Tables dropped")

            print("🗄️  Creating database schema...")
            try:
                await conn.run_sync(Base.metadata.create_all)
                print("✅ Database schema initialized")
            except Exception as create_error:
                # If error is about duplicate indexes/tables, schema likely already exists
                error_str = str(create_error).lower()
                if "already exists" in error_str or "duplicate" in error_str:
                    print("ℹ️  Database schema already exists, skipping creation")
                else:
                    raise

    except Exception as e:
        print(f"❌ Error initializing database: {e}")
        raise
    finally:
        await engine.dispose()


async def main():
    drop_first = "--drop" in sys.argv

    if drop_first:
        print("WARNING: This will DROP all existing tables!")
        response = input("Type 'YES' to confirm: ")
        if response != "YES":
            print("Cancelled.")
            return

    await init_database(drop_first=drop_first)


if __name__ == "__main__":
    asyncio.run(main())
