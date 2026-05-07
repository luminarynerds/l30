#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Seed curated reading lists with links to existing catalog items."""
import sys
from pathlib import Path
import asyncio

sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import select, desc
from app.core.database import AsyncSessionLocal
from app.models.catalog import CatalogItem
from app.models.reading_list import ReadingList, ListItem
from app.models.user import User

LISTS = [
    {
        "name": "Library of Things",
        "description": "Beyond books — borrow cake pans, telescopes, hotspots, and more from our collection of non-traditional items.",
        "titles": [
            "Cake Pan Set — Springform, Bundt & Sheet",
            "T-Mobile Internet Hotspot",
            "Celestron StarSense Explorer Telescope Kit",
            "Blood Pressure Monitoring Kit",
            "Kill A Watt Electricity Usage Monitor",
            "Birding Backpack — Binoculars & Field Guide",
            "Seed Library — Vegetable Starter Collection",
            "Radon Test Kit",
        ],
    },
    {
        "name": "Quick & Gentle Reads",
        "description": "Short, thoughtful books under 200 pages — perfect for a weekend or a mental health day.",
        "titles": [
            "The Carrying",
            "The Serviceberry",
            "How to Keep House While Drowning",
        ],
    },
    {
        "name": "STEM Discovery",
        "description": "Hands-on science and technology for curious minds of all ages.",
        "titles": [
            "Celestron StarSense Explorer Telescope Kit",
            "Kill A Watt Electricity Usage Monitor",
            "The Age of AI",
            "Birding Backpack — Binoculars & Field Guide",
        ],
    },
    {
        "name": "Staff Picks: Fiction",
        "description": "Our staff's favorite fiction — stories that stayed with us long after the last page.",
        "titles": [
            "The Ministry of Time",
            "All Fours",
            "Tomorrow, and Tomorrow, and Tomorrow",
            "Demon Copperhead",
        ],
    },
    {
        "name": "New to the Library",
        "description": "The latest additions to our collection, sorted by publication year.",
        "newest_count": 8,
    },
]


async def seed():
    print("Seeding curated reading lists...")

    async with AsyncSessionLocal() as session:
        # Find admin user (id=1 or first admin)
        result = await session.execute(select(User).where(User.id == 1))
        admin = result.scalar_one_or_none()
        if not admin:
            result = await session.execute(select(User).limit(1))
            admin = result.scalar_one_or_none()
        if not admin:
            print("ERROR: No users found. Seed users first.")
            return

        print(f"  Using user: {admin.email} (id={admin.id})")

        for list_def in LISTS:
            # Check if list already exists
            result = await session.execute(
                select(ReadingList).where(
                    ReadingList.name == list_def["name"],
                    ReadingList.user_id == admin.id,
                )
            )
            existing = result.scalar_one_or_none()
            if existing:
                print(f"  Already exists: {list_def['name']}")
                continue

            reading_list = ReadingList(
                user_id=admin.id,
                name=list_def["name"],
                description=list_def["description"],
                is_public=True,
            )
            session.add(reading_list)
            await session.flush()  # get the id

            # Resolve catalog items
            if "titles" in list_def:
                for title in list_def["titles"]:
                    result = await session.execute(
                        select(CatalogItem).where(CatalogItem.title == title)
                    )
                    item = result.scalar_one_or_none()
                    if item:
                        session.add(ListItem(list_id=reading_list.id, catalog_item_id=item.id))
                        print(f"    + {title}")
                    else:
                        print(f"    ! Not found: {title}")

            elif "newest_count" in list_def:
                result = await session.execute(
                    select(CatalogItem)
                    .order_by(desc(CatalogItem.publication_year), desc(CatalogItem.id))
                    .limit(list_def["newest_count"])
                )
                for item in result.scalars().all():
                    session.add(ListItem(list_id=reading_list.id, catalog_item_id=item.id))
                    print(f"    + {item.title} ({item.publication_year})")

            print(f"  Created: {list_def['name']}")

        await session.commit()
        print("\nDone!")

        # Summary
        result = await session.execute(
            select(ReadingList).where(ReadingList.user_id == admin.id)
        )
        lists = result.scalars().all()
        print(f"Total reading lists for user {admin.id}: {len(lists)}")


if __name__ == "__main__":
    asyncio.run(seed())
