#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Seed non-traditional library items: cake pans, hotspots, telescope, health kits, etc."""
import sys
from pathlib import Path
import asyncio

sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import select
from app.core.database import AsyncSessionLocal
from app.models.catalog import CatalogItem, ItemType, ItemStatus, CatalogingStatus

ITEMS = [
    {
        "title": "Cake Pan Set — Springform, Bundt & Sheet",
        "author": None,
        "item_type": "kit",
        "publication_year": 2024,
        "subjects": "Baking, Kitchen, Cooking",
        "description": "Three-piece cake pan set including a 9\" springform, 10-cup bundt, and half-sheet pan. Includes a laminated quick-start baking guide. 7-day loan.",
    },
    {
        "title": "T-Mobile Internet Hotspot",
        "author": None,
        "item_type": "equipment",
        "publication_year": 2025,
        "subjects": "Internet Access, WiFi, Digital Equity",
        "description": "Portable 4G LTE hotspot with unlimited data. Connects up to 15 devices. 21-day loan. Includes charger and quick-start card.",
    },
    {
        "title": "Celestron StarSense Explorer Telescope Kit",
        "author": None,
        "item_type": "kit",
        "publication_year": 2023,
        "subjects": "Astronomy, Science, STEM, Stargazing",
        "description": "130mm Newtonian telescope with StarSense smartphone app for guided sky tours. Includes two eyepieces, star chart, and red flashlight. 14-day loan.",
    },
    {
        "title": "Blood Pressure Monitoring Kit",
        "author": None,
        "item_type": "equipment",
        "publication_year": 2024,
        "subjects": "Health, Wellness, Medical",
        "description": "Omron Platinum upper-arm blood pressure monitor with Bluetooth. Includes carrying case, log booklet, and multilingual instructions. 14-day loan.",
    },
    {
        "title": "Kill A Watt Electricity Usage Monitor",
        "author": None,
        "item_type": "equipment",
        "publication_year": 2023,
        "subjects": "Energy, Sustainability, Home",
        "description": "Plug-in electricity meter that measures watts, volts, amps, and kWh. Great for finding energy vampires in your home. 14-day loan.",
    },
    {
        "title": "Birding Backpack — Binoculars & Field Guide",
        "author": None,
        "item_type": "kit",
        "publication_year": 2024,
        "subjects": "Birds, Nature, Outdoors, Family",
        "description": "Nikon 8x42 binoculars, Sibley field guide to Eastern birds, bird call ID card, and a nature journal in a daypack. 14-day loan.",
    },
    {
        "title": "Seed Library — Vegetable Starter Collection",
        "author": None,
        "item_type": "kit",
        "publication_year": 2025,
        "subjects": "Gardening, Seeds, Sustainability, Food",
        "description": "12 packets of open-pollinated vegetable seeds suited to our climate zone. Includes planting calendar and companion planting chart. Keep the harvest, return seeds from one plant.",
    },
    {
        "title": "Radon Test Kit",
        "author": None,
        "item_type": "equipment",
        "publication_year": 2024,
        "subjects": "Health, Home Safety, Environmental",
        "description": "Charcoal canister radon test with prepaid lab analysis. Results mailed in 7–10 days. One kit per household per year. Non-returnable — pick up at circulation desk.",
    },
]

async def seed():
    print("Seeding non-traditional library items...")

    async with AsyncSessionLocal() as session:
        added = 0
        existing = await session.execute(select(CatalogItem))
        max_idx = len(existing.scalars().all())

        for idx, item_data in enumerate(ITEMS, max_idx + 1):
            result = await session.execute(
                select(CatalogItem).where(CatalogItem.title == item_data["title"])
            )
            if result.scalar_one_or_none():
                print(f"  Already exists: {item_data['title']}")
                continue

            catalog_item = CatalogItem(
                title=item_data["title"],
                author=item_data.get("author"),
                item_type=item_data["item_type"],
                status=ItemStatus.available,
                cataloging_status=CatalogingStatus.CATALOGED,
                publication_year=item_data.get("publication_year"),
                subjects=item_data.get("subjects"),
                description=item_data.get("description"),
                barcode=f"LSC{1000 + idx:06d}",
                location="Circulation Desk",
            )
            session.add(catalog_item)
            added += 1
            print(f"  Added: {item_data['title']}")

        await session.commit()
        print(f"\nAdded {added} non-traditional items!")

    async with AsyncSessionLocal() as session:
        result = await session.execute(select(CatalogItem))
        total = len(result.scalars().all())
        print(f"Total items in catalog: {total}")

if __name__ == "__main__":
    asyncio.run(seed())
