#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""User Engagement: Staff Curation & Recommendations"""
import asyncio, sys, random
from pathlib import Path
from datetime import datetime, timezone
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

backend_path = Path(__file__).parent.parent
sys.path.insert(0, str(backend_path))

DATABASE_URL = "postgresql+asyncpg://lsc:MIGn7nVocgKpOgiZ0Lo81gS-OJ1VfE_n@localhost:5434/lsc_library"
engine = create_async_engine(DATABASE_URL)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

STAFF_LISTS = [
    {"title": "Neurodiversity Champions", "description": "Essential reading for understanding neurodivergent experiences."},
    {"title": "LGBTQ+ Joy & Love", "description": "Celebrating queer stories across all genres."},
    {"title": "Indigenous Voices", "description": "Stories and perspectives from Indigenous authors."},
    {"title": "Contemporary Women Writers", "description": "Powerful voices shaping modern literature."},
    {"title": "Science Fiction Classics", "description": "Essential sci-fi that changed the genre."},
    {"title": "Graphic Novels & Comics", "description": "Visual storytelling at its finest."},
]

NOTES = [
    "A must-read for anyone exploring this topic.",
    "Highly recommended - changed how I think about the subject.",
    "Beautiful writing with an important message.",
    "A hidden gem that deserves more readers!",
    "Perfect introduction to this genre/subject.",
    "Powerful and thought-provoking throughout.",
    "Staff favorite - we can't stop talking about it!",
    "Pairs well with other titles on this theme.",
]

async def seed():
    try:
        async with async_session() as session:
            # Get staff user
            staff_result = await session.execute(
                text("SELECT id FROM users WHERE role = 'STAFF' LIMIT 1")
            )
            staff_id = staff_result.scalar()

            if not staff_id:
                print("⚠️  No staff user found")
                return

            # Get items
            items_result = await session.execute(
                text("SELECT id FROM catalog_items ORDER BY RANDOM() LIMIT 658")
            )
            item_ids = [r[0] for r in items_result.fetchall()]

            lists_added = 0
            items_added_to_lists = 0
            now = datetime.now(timezone.utc)

            # Create reading lists (staff curation lists)
            for idx, list_info in enumerate(STAFF_LISTS):
                await session.execute(
                    text("""INSERT INTO reading_lists
                    (user_id, name, description, is_public, share_count, created_at, updated_at)
                    VALUES (:u, :n, :d, true, 0, :ca, :ua)"""),
                    {
                        "u": staff_id,
                        "n": list_info["title"],
                        "d": list_info["description"],
                        "ca": now,
                        "ua": now
                    }
                )
                lists_added += 1

            await session.flush()

            # Get the list IDs we just created
            lists_result = await session.execute(
                text("SELECT id FROM reading_lists WHERE user_id = :s ORDER BY created_at DESC LIMIT 6"),
                {"s": staff_id}
            )
            list_ids = [r[0] for r in lists_result.fetchall()]

            # Add items to lists
            for list_id in list_ids:
                num_items = random.randint(8, 12)
                selected_items = random.sample(item_ids, min(num_items, len(item_ids)))

                for idx, item_id in enumerate(selected_items):
                    _ = random.choice(NOTES)
                    await session.execute(
                        text("""INSERT INTO list_items
                        (list_id, catalog_item_id, added_at, created_at, updated_at)
                        VALUES (:l, :i, :aa, :ca, :ua)"""),
                        {
                            "l": list_id,
                            "i": item_id,
                            "aa": now,
                            "ca": now,
                            "ua": now
                        }
                    )
                    items_added_to_lists += 1

            await session.commit()
            print(f"✅ Staff Curation: {lists_added} curated lists with {items_added_to_lists} items")
    except Exception as e:
        print(f"⚠️  Staff curation error: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    asyncio.run(seed())
