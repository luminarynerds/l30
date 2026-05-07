#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Add cover_url placeholders for non-traditional catalog items (equipment/kits)."""
import sys
from pathlib import Path
import asyncio

sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import select
from app.core.database import AsyncSessionLocal
from app.models.catalog import CatalogItem

COVERS = {
    "Cake Pan Set — Springform, Bundt & Sheet": "https://images.unsplash.com/photo-1621303837174-89787a7d4729?w=400&h=600&fit=crop",
    "T-Mobile Internet Hotspot": "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=400&h=600&fit=crop",
    "Celestron StarSense Explorer Telescope Kit": "https://images.unsplash.com/photo-1532968961962-8a0cb3a2d4f0?w=400&h=600&fit=crop",
    "Blood Pressure Monitoring Kit": "https://images.unsplash.com/photo-1631549916768-4119b2e5f926?w=400&h=600&fit=crop",
    "Kill A Watt Electricity Usage Monitor": "https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?w=400&h=600&fit=crop",
    "Birding Backpack — Binoculars & Field Guide": "https://images.unsplash.com/photo-1621494547431-c8efc5e0a0d5?w=400&h=600&fit=crop",
    "Seed Library — Vegetable Starter Collection": "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=400&h=600&fit=crop",
    "Radon Test Kit": "https://images.unsplash.com/photo-1581093458791-9d42e3c7e117?w=400&h=600&fit=crop",
}


async def seed():
    print("Updating cover URLs for non-traditional items...")

    async with AsyncSessionLocal() as session:
        updated = 0
        not_found = []

        for title, url in COVERS.items():
            result = await session.execute(
                select(CatalogItem).where(CatalogItem.title == title)
            )
            item = result.scalar_one_or_none()
            if item:
                item.cover_url = url
                updated += 1
                print(f"  ✓ {title}")
            else:
                not_found.append(title)
                print(f"  ✗ NOT FOUND: {title}")

        await session.commit()
        print(f"\nUpdated {updated}/{len(COVERS)} items.")
        if not_found:
            print(f"Not found: {not_found}")


if __name__ == "__main__":
    asyncio.run(seed())
