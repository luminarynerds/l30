# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Seed demo data for beta launch.

Run inside backend container:
  python -m app.scripts.seed_beta_data
"""

import asyncio
import logging
from datetime import datetime, timedelta, timezone

from sqlalchemy import select, func

from app.core.database import async_session, engine
from app.models.catalog import CatalogItem, ItemType, ItemStatus
from app.models.event import Event

logger = logging.getLogger(__name__)

CATALOG_ITEMS = [
    {"title": "The Thursday Murder Club", "author": "Richard Osman", "isbn": "9780241425442", "publication_year": 2020, "description": "Four unlikely friends meet weekly to investigate cold cases. When a real murder occurs, they find themselves at the center of a deadly mystery.", "subjects": "Mystery, Fiction, Humor", "page_count": 369, "item_type": "book"},
    {"title": "Lessons in Chemistry", "author": "Bonnie Garmus", "isbn": "9780385547345", "publication_year": 2022, "description": "A scientist turned cooking show host in the 1960s challenges the status quo.", "subjects": "Historical Fiction, Feminism, Science", "page_count": 400, "item_type": "book"},
    {"title": "Tomorrow, and Tomorrow, and Tomorrow", "author": "Gabrielle Zevin", "isbn": "9780593321201", "publication_year": 2022, "description": "Two friends find their lives intertwined through the creation of video games.", "subjects": "Fiction, Friendship, Technology", "page_count": 416, "item_type": "book"},
    {"title": "Demon Copperhead", "author": "Barbara Kingsolver", "isbn": "9780063251922", "publication_year": 2022, "description": "A modern retelling of David Copperfield set in the mountains of southern Appalachia.", "subjects": "Literary Fiction, Social Issues", "page_count": 560, "item_type": "book"},
    {"title": "The House in the Cerulean Sea", "author": "TJ Klune", "isbn": "9781250217318", "publication_year": 2020, "description": "A caseworker is sent to an orphanage for magical children and discovers a new sense of belonging.", "subjects": "Fantasy, LGBTQ+, Found Family", "page_count": 396, "item_type": "book"},
    {"title": "Project Hail Mary", "author": "Andy Weir", "isbn": "9780593135204", "publication_year": 2021, "description": "A lone astronaut must save humanity from an extinction-level threat.", "subjects": "Science Fiction, Space, Adventure", "page_count": 476, "item_type": "book"},
    {"title": "Braiding Sweetgrass", "author": "Robin Wall Kimmerer", "isbn": "9781571313560", "publication_year": 2013, "description": "A botanist weaves together Indigenous wisdom with scientific knowledge.", "subjects": "Nature, Indigenous Knowledge, Science", "page_count": 391, "item_type": "book"},
    {"title": "The Midnight Library", "author": "Matt Haig", "isbn": "9780525559474", "publication_year": 2020, "description": "Between life and death, a library lets you try every life you could have lived.", "subjects": "Fiction, Philosophy, Libraries", "page_count": 288, "item_type": "book"},
    {"title": "Atomic Habits", "author": "James Clear", "isbn": "9780735211292", "publication_year": 2018, "description": "Small changes, remarkable results. A proven framework for building good habits.", "subjects": "Self-Help, Psychology, Productivity", "page_count": 320, "item_type": "book"},
    {"title": "The Hobbit", "author": "J.R.R. Tolkien", "isbn": "9780547928227", "publication_year": 1937, "description": "Bilbo Baggins embarks on an unexpected adventure with a company of dwarves.", "subjects": "Fantasy, Adventure, Classic", "page_count": 310, "item_type": "book"},
    {"title": "Sapiens: A Brief History of Humankind", "author": "Yuval Noah Harari", "isbn": "9780062316110", "publication_year": 2014, "description": "A sweeping narrative of human history from the Stone Age to the present.", "subjects": "History, Anthropology, Science", "page_count": 464, "item_type": "book"},
    {"title": "Where the Crawdads Sing", "author": "Delia Owens", "isbn": "9780735219106", "publication_year": 2018, "description": "A young woman raised in the marshes of North Carolina becomes a murder suspect.", "subjects": "Mystery, Coming of Age, Nature", "page_count": 384, "item_type": "book"},
    # DVDs
    {"title": "Everything Everywhere All at Once", "author": "Daniel Kwan, Daniel Scheinert", "publication_year": 2022, "description": "A Chinese-American woman discovers she can access the skills of alternate versions of herself.", "subjects": "Science Fiction, Action, Family", "item_type": "dvd", "runtime_minutes": 139},
    {"title": "The Bear: Season 1", "author": "Christopher Storer", "publication_year": 2022, "description": "A young chef returns to Chicago to run his family's sandwich shop.", "subjects": "Drama, Cooking, Television", "item_type": "dvd", "runtime_minutes": 280},
    # Audiobooks
    {"title": "Born a Crime", "author": "Trevor Noah", "isbn": "9781478917533", "publication_year": 2016, "description": "Trevor Noah's story of growing up in South Africa during and after apartheid.", "subjects": "Memoir, Humor, South Africa", "item_type": "audiobook", "page_count": 289},
]

def _future(days: int) -> datetime:
    return datetime.now(timezone.utc) + timedelta(days=days)

EVENTS = [
    {"title": "Saturday Story Time", "description": "Join us for stories, songs, and crafts! Ages 3-6 welcome. Parents/caregivers must stay.", "start_time": _future(3), "end_time": _future(3) + timedelta(hours=1), "location": "Children's Area", "audience": "Children", "category": "Story Time", "tags": ["kids", "reading", "crafts"], "is_featured": True},
    {"title": "Book Club: Contemporary Fiction", "description": "This month we're reading 'Lessons in Chemistry' by Bonnie Garmus. New members welcome!", "start_time": _future(7), "end_time": _future(7) + timedelta(hours=1.5), "location": "Meeting Room A", "audience": "Adults", "category": "Book Club", "tags": ["book-club", "fiction", "discussion"], "max_attendees": 20, "registration_required": True},
    {"title": "Teen Maker Lab: 3D Printing Basics", "description": "Learn to design and print your own 3D creations. No experience needed.", "start_time": _future(5), "end_time": _future(5) + timedelta(hours=2), "location": "Makerspace", "audience": "Teens", "category": "Workshop", "tags": ["teens", "stem", "makerspace", "3d-printing"], "max_attendees": 12, "registration_required": True},
    {"title": "Digital Literacy: Online Safety", "description": "Learn how to protect yourself online. Covers passwords, phishing, and privacy settings.", "start_time": _future(10), "end_time": _future(10) + timedelta(hours=1.5), "location": "Computer Lab", "audience": "Adults", "category": "Workshop", "tags": ["technology", "safety", "digital-literacy"]},
    {"title": "Summer Reading Kickoff Party", "description": "Join us to launch our summer reading challenge! Free snacks, face painting, and sign-ups.", "start_time": _future(14), "end_time": _future(14) + timedelta(hours=3), "location": "Community Room", "audience": "All ages", "category": "Special Event", "tags": ["summer-reading", "party", "community"], "is_featured": True},
    {"title": "Author Visit: Local Writers Panel", "description": "Three local authors share their writing journeys and answer your questions.", "start_time": _future(12), "end_time": _future(12) + timedelta(hours=2), "location": "Meeting Room B", "audience": "Adults", "category": "Author Visit", "tags": ["authors", "writing", "local"], "max_attendees": 50, "registration_required": True},
    {"title": "Minecraft Club", "description": "Build, create, and play together on our library Minecraft server.", "start_time": _future(4), "end_time": _future(4) + timedelta(hours=1.5), "location": "Teen Zone", "audience": "Teens", "category": "Gaming", "tags": ["teens", "gaming", "minecraft"]},
    {"title": "ESL Conversation Circle", "description": "Practice English in a friendly, supportive group. All levels welcome.", "start_time": _future(2), "end_time": _future(2) + timedelta(hours=1), "location": "Quiet Study Room", "audience": "Adults", "category": "Language", "tags": ["esl", "language", "community"]},
    {"title": "Board Game Night", "description": "Bring your own or play from our collection. Snacks provided!", "start_time": _future(6), "end_time": _future(6) + timedelta(hours=2.5), "location": "Community Room", "audience": "All ages", "category": "Social", "tags": ["games", "social", "family"]},
    {"title": "Resume & Job Search Workshop", "description": "Get help with your resume, cover letter, and job search strategy. Bring your laptop.", "start_time": _future(9), "end_time": _future(9) + timedelta(hours=2), "location": "Computer Lab", "audience": "Adults", "category": "Workshop", "tags": ["career", "workshop", "job-search"], "max_attendees": 15, "registration_required": True},
]


async def seed():
    async with async_session() as db:
        # Check if data already exists
        cat_count = await db.execute(select(func.count(CatalogItem.id)))
        existing = cat_count.scalar() or 0

        if existing > 20:
            print(f"Catalog already has {existing} items. Skipping catalog seed.")
        else:
            for item_data in CATALOG_ITEMS:
                it = item_data.pop("item_type", "book")
                item = CatalogItem(
                    item_type=ItemType(it),
                    status=ItemStatus.available,
                    **item_data,
                )
                db.add(item)
            print(f"Added {len(CATALOG_ITEMS)} catalog items.")

        evt_count = await db.execute(select(func.count(Event.id)))
        existing_events = evt_count.scalar() or 0

        if existing_events > 5:
            print(f"Events already has {existing_events} entries. Skipping events seed.")
        else:
            for evt_data in EVENTS:
                event = Event(is_published=True, **evt_data)
                db.add(event)
            print(f"Added {len(EVENTS)} events.")

        await db.commit()
        print("Beta seed data complete!")


if __name__ == "__main__":
    asyncio.run(seed())
