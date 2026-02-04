#!/usr/bin/env python3
"""Initialize genealogy database tables."""
import asyncio
import sys
import os

from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import DeclarativeBase

# Import settings
from app.core.config import get_settings
from app.models import genealogy

settings = get_settings()

# Create engine
engine_kwargs = {
    "echo": False,
    "pool_pre_ping": True,
    "pool_size": 5,
    "max_overflow": 10,
}

async_engine = create_async_engine(settings.database_url, **engine_kwargs)

# Import Base after creating engine
from app.core.database import DeclarativeBase as Base


async def init_db():
    """Create all genealogy tables."""
    async with async_engine.begin() as conn:
        # Create all tables from genealogy models
        await conn.run_sync(Base.metadata.create_all)
        print("✓ Genealogy tables created successfully")


if __name__ == "__main__":
    try:
        asyncio.run(init_db())
        print("\n✓ Database initialization completed")
        sys.exit(0)
    except Exception as e:
        print(f"\n✗ Error initializing database: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
