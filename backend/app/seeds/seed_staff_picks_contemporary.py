# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Seed the "Contemporary Picks" featured staff-picks list.

Replaces the old colonial-era "Sam's Camping Reads 2026" list (display_order=0)
with a curated set of 8 contemporary, diverse titles spanning print, audiobook,
and large-print formats. Idempotent: checks for the list title before inserting,
clears existing items if the list already exists, then upserts items.

Run against prod (after Sam approves):
  docker exec -it l30-backend \
    /opt/venv/bin/python -m app.seeds.seed_staff_picks_contemporary

Or from the host venv:
  PII_ENCRYPTION_ENABLED=false \
  DATABASE_URL="$(grep DATABASE_URL /opt/l30/.env.prod | cut -d= -f2-)" \
    /opt/l30/backend/.venv/bin/python \
    /opt/l30/backend/app/seeds/seed_staff_picks_contemporary.py
"""

import asyncio
from sqlalchemy import text
from app.core.database import AsyncSessionLocal
from app.models.staff_picks import StaffPicksList, StaffPicksItem

LIST_TITLE = "Contemporary Picks"
LIST_DESCRIPTION = (
    "Staff favorites that reflect the full range of who walks through our doors. "
    "Contemporary, diverse, and worth your time."
)

# Each entry: (catalog_item_id, staff_notes, mood_slug, display_order)
# All ids verified against catalog_items table 2026-06-11.
PICKS = [
    (
        1064,
        "Adichie writes the experience of being seen and unseen at the same time. "
        "Stay for the love story, leave thinking about race and belonging.",
        "thoughtful",
        1,
    ),
    (
        1555,
        "Four generations of a Korean family told with quiet ferocity. "
        "The audiobook narrator does it full justice.",
        "reflective",
        2,
    ),
    (
        1046,
        "Amanda Peters' debut is the kind of novel that earns its place on a shelf for years. "
        "Missing and murdered Indigenous women, grief, and the land.",
        "gripping",
        3,
    ),
    (
        1564,
        "Still the book we hand to people who ask where to start on police violence and Black lives. "
        "The audiobook is especially powerful.",
        "thought-provoking",
        4,
    ),
    (
        1850,
        "Twin sisters, one passes as white. Brit Bennett writes it without melodrama, "
        "which makes it hit harder. Large print edition.",
        "curious",
        5,
    ),
    (
        1578,
        "Kingsolver retells David Copperfield in opioid-era Appalachia and wins the Pulitzer for it. "
        "Long, but every page earns it. Audiobook version is outstanding.",
        "adventurous",
        6,
    ),
    (
        1108,
        "A fictional African village's decades-long fight against an oil company. "
        "Mbue writes grief and resistance without sentimentality.",
        "reflective",
        7,
    ),
    (
        57,
        "Written for and by the neurodivergent community. "
        "If you or someone you know is ADHD, autistic, or just wired differently, this one is for you.",
        "encouraging",
        8,
    ),
]


async def seed_staff_picks_contemporary() -> bool:
    async with AsyncSessionLocal() as session:
        # Get a staff user id for attribution
        result = await session.execute(
            text("SELECT id FROM users WHERE role NOT IN ('patron', 'child') LIMIT 1")
        )
        staff_id = result.scalar_one_or_none()
        if not staff_id:
            print("ERROR: No staff users found. Run bootstrap seed first.")
            return False

        # Check whether this list already exists
        existing = await session.execute(
            text("SELECT id FROM staff_picks_lists WHERE title = :title"),
            {"title": LIST_TITLE},
        )
        existing_id = existing.scalar_one_or_none()

        if existing_id:
            print(f"List '{LIST_TITLE}' already exists (id={existing_id}), clearing items and reinserting.")
            await session.execute(
                text("DELETE FROM staff_picks_items WHERE list_id = :lid"),
                {"lid": existing_id},
            )
            list_id = existing_id
        else:
            # Deactivate the old camping list (display_order=0, the colonial-era one)
            await session.execute(
                text(
                    "UPDATE staff_picks_lists SET is_active = false "
                    "WHERE title = 'Sam''s Camping Reads 2026'"
                )
            )
            new_list = StaffPicksList(
                title=LIST_TITLE,
                description=LIST_DESCRIPTION,
                created_by_id=staff_id,
                is_active=True,
                display_order=0,
            )
            session.add(new_list)
            await session.flush()
            list_id = new_list.id
            print(f"Created list '{LIST_TITLE}' with id={list_id}")

        # Verify all catalog item ids exist before inserting
        ids_to_check = [p[0] for p in PICKS]
        result = await session.execute(
            text("SELECT id FROM catalog_items WHERE id = ANY(:ids)"),
            {"ids": ids_to_check},
        )
        found_ids = {r[0] for r in result.fetchall()}
        missing = set(ids_to_check) - found_ids
        if missing:
            print(f"ERROR: catalog_items not found: {sorted(missing)}. Aborting.")
            return False

        for catalog_id, notes, mood, order in PICKS:
            item = StaffPicksItem(
                list_id=list_id,
                catalog_item_id=catalog_id,
                staff_notes=notes,
                mood_slug=mood,
                display_order=order,
                added_by_id=staff_id,
            )
            session.add(item)

        await session.commit()
        print(f"Done. Inserted {len(PICKS)} picks into list id={list_id}.")
        return True


if __name__ == "__main__":
    asyncio.run(seed_staff_picks_contemporary())
