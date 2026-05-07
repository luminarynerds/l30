#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Seed script to populate tracker authors (local authors for release tracking).

This script loads a curated list of famous and indie authors into the tracker_authors
table, allowing the library to track their upcoming releases and engage patrons through
author follows and notifications.

Features:
- Loads classic, contemporary, and indie authors
- Includes author bios and image URLs
- Optional external IDs (google_id, open_library_id)
- Idempotent - won't create duplicates if run multiple times
- Shows statistics before and after seeding
"""
import asyncio
import sys
from pathlib import Path
from datetime import datetime, timezone

# Add backend to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import select, func
from sqlalchemy.exc import IntegrityError

from app.core.database import AsyncSessionLocal
from app.models.release_tracker import TrackerAuthor


# Curated list of authors to track
TRACKER_AUTHORS = [
    # Classic & Enduring Authors
    {
        "name": "Agatha Christie",
        "bio": "British mystery writer and creator of iconic detective Hercule Poirot. Best-selling novelist of all time with over 66 detective novels.",
        "image_url": "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1e/Agatha_Christie_1957.jpg/220px-Agatha_Christie_1957.jpg",
        "google_id": "agatha_christie",
        "open_library_id": "OL56045A",
    },
    {
        "name": "Stephen King",
        "bio": "Master of horror and suspense. Author of 'The Shining', 'It', 'The Stand', and many other bestselling novels that have defined the horror genre.",
        "image_url": "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e3/Stephen_King_2012.jpg/220px-Stephen_King_2012.jpg",
        "google_id": "stephen_king",
        "open_library_id": "OL24187A",
    },
    {
        "name": "J.K. Rowling",
        "bio": "Creator of the Harry Potter universe. Transformed children's literature and created one of the most successful franchises of all time.",
        "image_url": "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5d/J._K._Rowling_2010.jpg/220px-J._K._Rowling_2010.jpg",
        "google_id": "j_k_rowling",
        "open_library_id": "OL110312A",
    },
    {
        "name": "George R.R. Martin",
        "bio": "Author of 'A Song of Ice and Fire' series. His epic fantasy novels inspired the acclaimed television series Game of Thrones.",
        "image_url": "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f6/George-R-R-Martin-2014.jpg/220px-George-R-R-Martin-2014.jpg",
        "google_id": "george_r_r_martin",
        "open_library_id": "OL25155A",
    },
    # Contemporary bestselling authors
    {
        "name": "James Patterson",
        "bio": "Prolific bestselling author known for fast-paced thrillers featuring detective Alex Cross. One of the most commercially successful authors today.",
        "image_url": "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7b/James_Patterson_%282006%29.jpg/220px-James_Patterson_%282006%29.jpg",
        "google_id": "james_patterson",
        "open_library_id": "OL52282A",
    },
    {
        "name": "Danielle Steel",
        "bio": "Bestselling romance and family saga novelist. Her works often explore complex relationships and family dynamics with emotional depth.",
        "image_url": "https://upload.wikimedia.org/wikipedia/commons/thumb/1/14/Danielle_Steel_1988.jpg/220px-Danielle_Steel_1988.jpg",
        "google_id": "danielle_steel",
        "open_library_id": "OL40275A",
    },
    {
        "name": "John Grisham",
        "bio": "Legal thriller specialist. His novels combine courtroom drama with suspenseful storytelling and have been adapted into numerous films.",
        "image_url": "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e8/John_Grisham_2009.jpg/220px-John_Grisham_2009.jpg",
        "google_id": "john_grisham",
        "open_library_id": "OL25278A",
    },
    {
        "name": "Nora Roberts",
        "bio": "Romance and suspense author. Created the 'In Death' series and is known for strong characters and compelling relationships.",
        "image_url": "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1f/Nora_Roberts_2014.jpg/220px-Nora_Roberts_2014.jpg",
        "google_id": "nora_roberts",
        "open_library_id": "OL59388A",
    },
    # Literary & Award-winning authors
    {
        "name": "Margaret Atwood",
        "bio": "Canadian author of 'The Handmaid's Tale' and 'Oryx and Crake' trilogy. Explores dystopian themes and feminist perspectives.",
        "image_url": "https://upload.wikimedia.org/wikipedia/commons/thumb/0/0e/Margaret_Atwood_2015.jpg/220px-Margaret_Atwood_2015.jpg",
        "google_id": "margaret_atwood",
        "open_library_id": "OL33151A",
    },
    {
        "name": "Salman Rushdie",
        "bio": "Author of 'Midnight's Children' and 'The Satanic Verses'. Known for magical realism and complex narrative structures.",
        "image_url": "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f8/Salman_Rushdie_2012.jpg/220px-Salman_Rushdie_2012.jpg",
        "google_id": "salman_rushdie",
        "open_library_id": "OL25154A",
    },
    {
        "name": "Chimamanda Ngozi Adichie",
        "bio": "Nigerian author of 'Half of a Yellow Sun' and 'Americanah'. Explores identity, culture, and personal relationships with lyrical prose.",
        "image_url": "https://upload.wikimedia.org/wikipedia/commons/thumb/2/25/Chimamanda_Ngozi_Adichie_2019.jpg/220px-Chimamanda_Ngozi_Adichie_2019.jpg",
        "google_id": "chimamanda_ngozi_adichie",
    },
    # Modern literary fiction
    {
        "name": "Celeste Ng",
        "bio": "Author of 'Everything I Never Told You' and 'Little Fires Everywhere'. Known for exploring complex family dynamics and suburban secrets.",
        "image_url": "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2b/Celeste_Ng_2020.jpg/220px-Celeste_Ng_2020.jpg",
        "google_id": "celeste_ng",
    },
    {
        "name": "Sally Rooney",
        "bio": "Irish author of 'Normal People' and 'Conversations with Friends'. Her minimalist style and dialogue-heavy approach define contemporary literary fiction.",
        "image_url": "https://upload.wikimedia.org/wikipedia/commons/thumb/6/60/Sally_Rooney_2020.jpg/220px-Sally_Rooney_2020.jpg",
        "google_id": "sally_rooney",
    },
    # Fantasy & Sci-Fi
    {
        "name": "Patrick Rothfuss",
        "bio": "Author of 'The Kingkiller Chronicle'. Known for intricate world-building and compelling character development in epic fantasy.",
        "image_url": "https://upload.wikimedia.org/wikipedia/commons/thumb/4/47/Patrick_Rothfuss_2015.jpg/220px-Patrick_Rothfuss_2015.jpg",
        "google_id": "patrick_rothfuss",
    },
    {
        "name": "N.K. Jemisin",
        "bio": "Author of 'The Broken Earth' trilogy. First author to win three consecutive Hugo Awards for Best Novel.",
        "image_url": "https://upload.wikimedia.org/wikipedia/commons/thumb/0/0d/Nora_Jemisin_by_Gage_Skidmore.jpg/220px-Nora_Jemisin_by_Gage_Skidmore.jpg",
        "google_id": "n_k_jemisin",
    },
    {
        "name": "Andy Weir",
        "bio": "Author of 'The Martian' and 'Project Hail Mary'. Known for scientifically accurate hard sci-fi with humor and heart.",
        "image_url": "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/Andy_Weir_2015.jpg/220px-Andy_Weir_2015.jpg",
        "google_id": "andy_weir",
    },
    # Mystery & Crime
    {
        "name": "Louise Penny",
        "bio": "Canadian author of the Inspector Gamache series. Combines intricate plotting with deep character development in Quebec-set mysteries.",
        "image_url": "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b8/Louise_Penny_2019.jpg/220px-Louise_Penny_2019.jpg",
        "google_id": "louise_penny",
    },
    {
        "name": "Tana French",
        "bio": "Irish author of the Dublin Murder Squad series. Psychological depth and complex investigations define her crime fiction.",
        "image_url": "https://upload.wikimedia.org/wikipedia/commons/thumb/0/01/Tana_French_%26_author_photo.jpg/220px-Tana_French_%26_author_photo.jpg",
        "google_id": "tana_french",
    },
    # Local/Indie authors (examples)
    {
        "name": "Amanda Gorman",
        "bio": "American poet and author. Known for powerful spoken word performances and youth advocacy through literature.",
        "image_url": "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6a/Amanda_Gorman_2021.jpg/220px-Amanda_Gorman_2021.jpg",
        "google_id": "amanda_gorman",
    },
    {
        "name": "Becky Albertalli",
        "bio": "Author of LGBTQ+ young adult fiction including 'Simon vs. the Homo Sapiens Agenda'. Known for inclusive romance stories.",
        "image_url": "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f6/Becky_Albertalli_2019.jpg/220px-Becky_Albertalli_2019.jpg",
        "google_id": "becky_albertalli",
    },
    # Additional popular contemporary authors
    {
        "name": "Veronica Roth",
        "bio": "Author of 'Divergent' trilogy. Created a dystopian world with complex social structures and compelling character arcs.",
        "image_url": "https://upload.wikimedia.org/wikipedia/commons/thumb/7/70/Veronica_Roth_2012.jpg/220px-Veronica_Roth_2012.jpg",
        "google_id": "veronica_roth",
    },
    {
        "name": "Colleen Hoover",
        "bio": "Contemporary romance and emotional fiction author. Her works explore trauma, resilience, and complex relationships.",
        "image_url": "https://upload.wikimedia.org/wikipedia/commons/thumb/4/47/Colleen_Hoover.png/220px-Colleen_Hoover.png",
        "google_id": "colleen_hoover",
    },
]


async def count_existing_authors(db) -> int:
    """Count authors already in the database"""
    result = await db.execute(select(func.count()).select_from(TrackerAuthor))
    return result.scalar() or 0


async def seed_tracker_authors():
    """Seed tracker authors into the database"""
    async with AsyncSessionLocal() as db:
        print("\n" + "="*70)
        print("TRACKER AUTHORS SEED SCRIPT")
        print("="*70)

        # Count existing
        existing_count = await count_existing_authors(db)
        print("\n📊 Database Status:")
        print(f"   Existing authors: {existing_count}")
        print(f"   Authors to add: {len(TRACKER_AUTHORS)}")

        # Check for duplicates and create new ones
        created = 0
        skipped = 0
        errors = 0

        print("\n⏳ Processing authors...")
        print("-" * 70)

        for author_data in TRACKER_AUTHORS:
            try:
                # Check if author already exists (by name)
                existing = await db.execute(
                    select(TrackerAuthor).where(
                        TrackerAuthor.name == author_data["name"]
                    )
                )
                if existing.scalar_one_or_none():
                    print(f"  ⊘ SKIPPED: {author_data['name']}")
                    skipped += 1
                    continue

                # Create new author
                author = TrackerAuthor(
                    name=author_data["name"],
                    bio=author_data.get("bio"),
                    image_url=author_data.get("image_url"),
                    google_id=author_data.get("google_id"),
                    open_library_id=author_data.get("open_library_id"),
                    is_active=True,
                    created_at=datetime.now(timezone.utc),
                    updated_at=datetime.now(timezone.utc),
                )
                db.add(author)
                created += 1
                print(f"  ✓ CREATED: {author_data['name']}")

            except IntegrityError as e:
                print(f"  ✗ ERROR (integrity): {author_data['name']}")
                print(f"    └─ {str(e)[:80]}")
                errors += 1
                await db.rollback()
            except Exception as e:
                print(f"  ✗ ERROR: {author_data['name']}")
                print(f"    └─ {str(e)[:80]}")
                errors += 1
                await db.rollback()

        # Commit all changes
        if created > 0:
            await db.commit()
            print("\n" + "-"*70)
            print("\n✅ Commit successful!")

        # Final statistics
        final_count = await count_existing_authors(db)
        print("\n📊 Results:")
        print(f"   Created:  {created}")
        print(f"   Skipped:  {skipped}")
        print(f"   Errors:   {errors}")
        print(f"   Total in DB: {final_count} authors")

        if created > 0:
            print(f"\n✨ Successfully added {created} new authors to tracker!")
        elif skipped > 0:
            print(f"\n⚠️  All {skipped} authors already exist in database.")
        else:
            print("\n⚠️  No new authors were added.")

        print("\n" + "="*70 + "\n")


async def main():
    """Main entry point"""
    try:
        await seed_tracker_authors()
    except Exception as e:
        print(f"\n✗ Fatal Error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())
