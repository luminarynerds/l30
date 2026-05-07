#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Seed ebook versions of existing catalog books."""
import sys
from pathlib import Path
import asyncio

sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import select
from app.core.database import AsyncSessionLocal
from app.models.catalog import CatalogItem, ItemType, ItemStatus, CatalogingStatus

EBOOKS = [
    {"title": "Tomorrow, and Tomorrow, and Tomorrow", "author": "Gabrielle Zevin", "isbn": "9780593321201", "publication_year": 2022, "subjects": "Fiction, Gaming, Friendship", "page_count": 416},
    {"title": "The Housemaid", "author": "Freida McFadden", "isbn": "9781538742587", "publication_year": 2022, "subjects": "Thriller, Mystery", "page_count": 336},
    {"title": "The Anxious Generation", "author": "Jonathan Haidt", "isbn": "9780593655047", "publication_year": 2024, "subjects": "Psychology, Youth Mental Health", "page_count": 400},
    {"title": "Salt, Fat, Acid, Heat", "author": "Samin Nosrat", "isbn": "9781476753843", "publication_year": 2017, "subjects": "Cooking", "page_count": 480},
    {"title": "Unmasking Autism", "author": "Devon Price", "isbn": "9780593235249", "publication_year": 2022, "subjects": "Autism, Neurodiversity", "page_count": 288},
    {"title": "How to Keep House While Drowning", "author": "KC Davis", "isbn": "9781668002858", "publication_year": 2022, "subjects": "Self-Help, Mental Health", "page_count": 176},
    {"title": "The Women", "author": "Kristin Hannah", "isbn": "9781250178640", "publication_year": 2024, "subjects": "Historical Fiction, Vietnam War", "page_count": 480},
    {"title": "Demon Copperhead", "author": "Barbara Kingsolver", "isbn": "9780063251946", "publication_year": 2022, "subjects": "Fiction, Appalachia", "page_count": 560},
]

async def seed():
    print("Seeding ebook editions...")

    async with AsyncSessionLocal() as session:
        added = 0
        existing = await session.execute(select(CatalogItem))
        max_idx = len(existing.scalars().all())

        for idx, item_data in enumerate(EBOOKS, max_idx + 1):
            # Check if ebook version already exists
            result = await session.execute(
                select(CatalogItem).where(
                    CatalogItem.title == item_data["title"],
                    CatalogItem.item_type == "ebook",
                )
            )
            if result.scalar_one_or_none():
                print(f"  Already exists: {item_data['title']} (ebook)")
                continue

            catalog_item = CatalogItem(
                title=item_data["title"],
                author=item_data["author"],
                item_type="ebook",
                status=ItemStatus.available,
                cataloging_status=CatalogingStatus.CATALOGED,
                isbn=item_data.get("isbn"),
                publication_year=item_data.get("publication_year"),
                subjects=item_data.get("subjects"),
                page_count=item_data.get("page_count"),
                barcode=f"LSC-EB{1000 + idx:05d}",
                location="Digital Collection",
            )
            session.add(catalog_item)
            added += 1
            print(f"  Added: {item_data['title']} (ebook)")

        await session.commit()
        print(f"\nAdded {added} ebook editions!")

    async with AsyncSessionLocal() as session:
        result = await session.execute(
            select(CatalogItem).where(CatalogItem.item_type == "ebook")
        )
        total = len(result.scalars().all())
        print(f"Total ebooks in catalog: {total}")

        result = await session.execute(select(CatalogItem))
        total = len(result.scalars().all())
        print(f"Total items in catalog: {total}")

if __name__ == "__main__":
    asyncio.run(seed())
