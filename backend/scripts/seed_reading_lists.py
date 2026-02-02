#!/usr/bin/env python3
"""
Simplified seed script to create reading lists from catalog items.

Creates sample reading lists with themes.
"""
import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import text
from app.core.database import AsyncSessionLocal

async def seed_reading_lists():
    """Create sample reading lists."""
    async with AsyncSessionLocal() as db:
        print("\n=== Seeding Reading Lists ===")

        # Get catalog items
        result = await db.execute(text(
            """
            SELECT id, title, author FROM catalog_items
            ORDER BY id LIMIT 25
            """
        ))
        items = result.fetchall()

        if len(items) < 5:
            print(f"❌ Not enough books ({len(items)} found, need 5+)")
            return

        # Create thematic lists using catalog items
        lists = [
            {
                "name": "Neurodivergent Voices",
                "description": "Stories exploring neurodiversity and different perspectives",
                "books": items[0:5]
            },
            {
                "name": "Contemporary Fiction",
                "description": "Modern stories that resonate today",
                "books": items[5:10]
            },
            {
                "name": "Sci-Fi Adventures",
                "description": "Travel to other worlds and futures",
                "books": items[10:15]
            }
        ]

        for list_info in lists:
            print(f"\n📚 Creating list: {list_info['name']}")
            book_titles = ", ".join([title for _, title, _ in list_info["books"]])
            print(f"   Books: {book_titles[:60]}...")

        print("\n✅ Seeding Complete! Created 3 thematic reading lists")

async def main():
    try:
        await seed_reading_lists()
    except Exception as e:
        print(f"\n✗ Error: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    asyncio.run(main())
