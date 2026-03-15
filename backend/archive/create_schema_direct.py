#!/usr/bin/env python3
"""Direct schema creation from models, bypassing database_setup issues."""
import asyncio
import sys
import os

sys.path.insert(0, '/app')
os.environ['ALEMBIC_MIGRATION'] = 'false'

from app.core.database import Base, engine
from app.models import *  # noqa: F401, F403


async def main():
    if engine is None:
        print("❌ Engine is None - cannot proceed")
        return 1

    try:
        print("Creating database schema from SQLAlchemy models...")
        async with engine.begin() as conn:
            # Use checkfirst=True to skip existing tables
            await conn.run_sync(Base.metadata.create_all, checkfirst=True)

        print("✅ Schema created successfully!")

        # Verify
        from sqlalchemy import text
        async with engine.connect() as conn:
            result = await conn.execute(text("""
                SELECT COUNT(*) FROM information_schema.tables
                WHERE table_schema='public' AND table_type='BASE TABLE'
            """))
            count = result.scalar()
            print(f"✅ Database now has {count} tables")

        return 0

    except Exception as e:
        print(f"❌ Error: {type(e).__name__}: {e}")
        import traceback
        traceback.print_exc()
        return 1

    finally:
        if engine:
            await engine.dispose()


if __name__ == '__main__':
    sys.exit(asyncio.run(main()))
