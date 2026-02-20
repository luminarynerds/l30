#!/usr/bin/env python3
"""Initialize database schema from SQLAlchemy models."""
import asyncio
import sys

sys.path.insert(0, '/app')

from app.core.database import Base, engine
from app.models import *  # noqa: F401, F403 - imports all models to register them


async def main():
    if engine is None:
        print("❌ Engine is None - migrations active")
        return 1

    try:
        # Create all tables from models
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        print("✅ Schema created from models!")

        # Inspect what was created
        from sqlalchemy import text
        async with engine.connect() as conn:
            result = await conn.execute(text("""
                SELECT COUNT(*) FROM information_schema.tables
                WHERE table_schema='public' AND table_type='BASE TABLE'
            """))
            count = result.scalar()
            print(f"✅ Database now has {count} tables")

            # List tables
            result = await conn.execute(text("""
                SELECT table_name FROM information_schema.tables
                WHERE table_schema='public' AND table_type='BASE TABLE'
                ORDER BY table_name
            """))
            print("\nTables created:")
            for row in result:
                print(f"  - {row[0]}")

        return 0

    except Exception as e:
        print(f"❌ Error: {type(e).__name__}: {e}")
        import traceback
        traceback.print_exc()
        return 1

if __name__ == '__main__':
    sys.exit(asyncio.run(main()))
