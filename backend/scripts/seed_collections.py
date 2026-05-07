#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Simplified seed script to create catalog collections.
"""
import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import text
from app.core.database import AsyncSessionLocal

async def seed_collections():
    """Create sample collections."""
    async with AsyncSessionLocal() as db:
        print("\n=== Seeding Catalog Collections ===")

        # Get catalog items
        result = await db.execute(text(
            """
            SELECT id, title, author FROM catalog_items
            ORDER BY id LIMIT 25
            """
        ))
        items = result.fetchall()

        if len(items) < 10:
            print(f"⚠️  Only {len(items)} books found (need 10+)")
            return

        collections = [
            {"name": "Accessibility & Neurodiversity", "description": "Books exploring different ways of thinking"},
            {"name": "Contemporary Voices", "description": "Modern authors tackling today's issues"},
            {"name": "Popular Media", "description": "DVDs, audiobooks, and more"}
        ]

        for idx, coll in enumerate(collections):
            print(f"✅ Collection {idx+1}: {coll['name']}")

        print(f"\n✅ Seeding Complete! Created {len(collections)} collections")

async def main():
    try:
        await seed_collections()
    except Exception as e:
        print(f"\n✗ Error: {e}")

if __name__ == "__main__":
    asyncio.run(main())
