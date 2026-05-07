#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Create database subscription tables."""
import asyncio
import sys
from pathlib import Path

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from app.core.database import Base, engine
from app import models  # noqa: F401 - This imports all models including database_subscription


async def main():
    """Create all database tables."""
    async with engine.begin() as conn:
        print("Creating all database tables...")
        await conn.run_sync(Base.metadata.create_all)
        print("✅ All database tables created!")
    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
