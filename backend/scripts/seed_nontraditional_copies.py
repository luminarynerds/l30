#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Seed physical copies for the 8 non-traditional library items across branches."""
import sys
from pathlib import Path
import asyncio
from datetime import date

sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import select
from app.core.database import AsyncSessionLocal
from app.models.catalog import CatalogItem
from app.models.inventory import ItemCopy, ItemCondition, AcquisitionSource

COPY_SPECS = [
    {"title": "Cake Pan Set \u2014 Springform, Bundt & Sheet", "copies": [
        {"location": "Main \u2014 Circulation Desk", "condition": ItemCondition.NEW},
        {"location": "Main \u2014 Circulation Desk", "condition": ItemCondition.GOOD},
        {"location": "Westside Branch \u2014 Circulation", "condition": ItemCondition.NEW},
    ]},
    {"title": "T-Mobile Internet Hotspot", "copies": [
        {"location": "Main \u2014 Circulation Desk", "condition": ItemCondition.NEW},
        {"location": "Main \u2014 Circulation Desk", "condition": ItemCondition.NEW},
        {"location": "Westside Branch \u2014 Circulation", "condition": ItemCondition.NEW},
    ]},
    {"title": "Celestron StarSense Explorer Telescope Kit", "copies": [
        {"location": "Main \u2014 Children's Desk", "condition": ItemCondition.NEW},
        {"location": "Eastside Branch \u2014 Circulation", "condition": ItemCondition.GOOD},
    ]},
    {"title": "Blood Pressure Monitoring Kit", "copies": [
        {"location": "Main \u2014 Circulation Desk", "condition": ItemCondition.NEW},
        {"location": "Westside Branch \u2014 Circulation", "condition": ItemCondition.NEW},
        {"location": "Eastside Branch \u2014 Circulation", "condition": ItemCondition.NEW},
    ]},
    {"title": "Kill A Watt Electricity Usage Monitor", "copies": [
        {"location": "Main \u2014 Circulation Desk", "condition": ItemCondition.NEW},
        {"location": "Main \u2014 Circulation Desk", "condition": ItemCondition.GOOD},
    ]},
    {"title": "Birding Backpack \u2014 Binoculars & Field Guide", "copies": [
        {"location": "Main \u2014 Children's Desk", "condition": ItemCondition.NEW},
        {"location": "Westside Branch \u2014 Circulation", "condition": ItemCondition.NEW},
        {"location": "Eastside Branch \u2014 Circulation", "condition": ItemCondition.NEW},
    ]},
    {"title": "Seed Library \u2014 Vegetable Starter Collection", "copies": [
        {"location": "Main \u2014 Garden Desk", "condition": ItemCondition.NEW},
        {"location": "Main \u2014 Garden Desk", "condition": ItemCondition.NEW},
        {"location": "Westside Branch \u2014 Circulation", "condition": ItemCondition.NEW},
    ]},
    {"title": "Radon Test Kit", "copies": [
        {"location": "Main \u2014 Circulation Desk", "condition": ItemCondition.NEW},
        {"location": "Main \u2014 Circulation Desk", "condition": ItemCondition.NEW},
        {"location": "Westside Branch \u2014 Circulation", "condition": ItemCondition.NEW},
    ]},
]


async def seed():
    print("Seeding item copies for non-traditional items...")

    async with AsyncSessionLocal() as session:
        added = 0
        skipped = 0

        for spec in COPY_SPECS:
            result = await session.execute(
                select(CatalogItem).where(CatalogItem.title == spec["title"])
            )
            catalog_item = result.scalar_one_or_none()
            if not catalog_item:
                print(f"  NOT FOUND: {spec['title']}")
                continue

            # Check if copies already exist
            result = await session.execute(
                select(ItemCopy).where(ItemCopy.catalog_item_id == catalog_item.id)
            )
            existing_copies = result.scalars().all()
            if existing_copies:
                print(f"  Already has {len(existing_copies)} copies: {spec['title']}")
                skipped += 1
                continue

            for copy_num, copy_data in enumerate(spec["copies"], 1):
                barcode = f"NT-{catalog_item.id:04d}-{copy_num:02d}"
                item_copy = ItemCopy(
                    catalog_item_id=catalog_item.id,
                    barcode=barcode,
                    copy_number=copy_num,
                    condition=copy_data["condition"],
                    acquisition_date=date(2025, 1, 15),
                    acquisition_source=AcquisitionSource.PURCHASE,
                    location=copy_data["location"],
                )
                session.add(item_copy)
                added += 1

            print(f"  Added {len(spec['copies'])} copies: {spec['title']}")

        await session.commit()
        print(f"\nAdded {added} item copies ({skipped} items already had copies)")

    async with AsyncSessionLocal() as session:
        result = await session.execute(select(ItemCopy))
        total = len(result.scalars().all())
        print(f"Total item copies in database: {total}")


if __name__ == "__main__":
    asyncio.run(seed())
