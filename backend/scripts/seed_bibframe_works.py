#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""BIBFRAME Works and Instances seeder - populate catalog with sample books"""
import sys
import os
from pathlib import Path
import asyncio
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

sys.path.insert(0, str(Path(__file__).parent.parent))

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+asyncpg://lsc:MIGn7nVocgKpOgiZ0Lo81gS-OJ1VfE_n@database:5432/lsc_library")
engine = create_async_engine(DATABASE_URL)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

SAMPLE_WORKS = [
    {
        "title": "The Ministry of Time",
        "title_sort": "Ministry of Time, The",
        "subtitle": "A Novel of Science Fiction",
        "work_type": "text",
        "language": "en",
        "summary": "A science fiction novel exploring time travel and alternate realities.",
        "genre_form": "Science Fiction; LGBTQ+",
        "dewey_classification": "813.6",
        "origin_date": "2024",
        "author": "Kaliane Bradley"
    },
    {
        "title": "All Fours",
        "title_sort": "All Fours",
        "work_type": "text",
        "language": "en",
        "summary": "A contemporary novel about a woman's transformative journey.",
        "genre_form": "Fiction; Women's Fiction",
        "dewey_classification": "813.6",
        "origin_date": "2024",
        "author": "Miranda July"
    },
    {
        "title": "The Serviceberry",
        "title_sort": "Serviceberry, The",
        "work_type": "text",
        "language": "en",
        "summary": "A meditation on nature and indigenous knowledge systems.",
        "genre_form": "Nature; Indigenous Knowledge",
        "dewey_classification": "333.95",
        "origin_date": "2024",
        "author": "Robin Wall Kimmerer"
    },
    {
        "title": "Unmasking Autism",
        "title_sort": "Unmasking Autism",
        "work_type": "text",
        "language": "en",
        "summary": "Exploring autism spectrum disorder in depth and with nuance.",
        "genre_form": "Autism; Neurodiversity; Self-Help",
        "dewey_classification": "616.85",
        "origin_date": "2022",
        "author": "Devon Price"
    },
    {
        "title": "A Different Kind of Normal",
        "title_sort": "Different Kind of Normal, A",
        "work_type": "text",
        "language": "en",
        "summary": "Understanding ADHD and neurodiversity in modern society.",
        "genre_form": "ADHD; Neurodiversity; Psychology",
        "dewey_classification": "616.85",
        "origin_date": "2023",
        "author": "Abigail Balfe"
    },
    {
        "title": "The Women",
        "title_sort": "Women, The",
        "work_type": "text",
        "language": "en",
        "summary": "A historical fiction epic set against the backdrop of the Vietnam War.",
        "genre_form": "Historical Fiction; War",
        "dewey_classification": "813.6",
        "origin_date": "2024",
        "author": "Kristin Hannah"
    },
    {
        "title": "The Housemaid",
        "title_sort": "Housemaid, The",
        "work_type": "text",
        "language": "en",
        "summary": "A gripping psychological thriller with shocking twists.",
        "genre_form": "Thriller; Mystery; Suspense",
        "dewey_classification": "813.6",
        "origin_date": "2022",
        "author": "Freida McFadden"
    },
    {
        "title": "Tomorrow, and Tomorrow, and Tomorrow",
        "title_sort": "Tomorrow, and Tomorrow, and Tomorrow",
        "work_type": "text",
        "language": "en",
        "summary": "A novel about friendship, gaming, and human connection.",
        "genre_form": "Fiction; Gaming; Friendship",
        "dewey_classification": "813.6",
        "origin_date": "2022",
        "author": "Gabrielle Zevin"
    },
    {
        "title": "Demon Copperhead",
        "title_sort": "Demon Copperhead",
        "work_type": "text",
        "language": "en",
        "summary": "A contemporary reimagining of a classic tale set in Appalachia.",
        "genre_form": "Fiction; Appalachian; Coming of Age",
        "dewey_classification": "813.6",
        "origin_date": "2022",
        "author": "Barbara Kingsolver"
    },
    {
        "title": "The Anxious Generation",
        "title_sort": "Anxious Generation, The",
        "work_type": "text",
        "language": "en",
        "summary": "An examination of mental health issues affecting today's youth.",
        "genre_form": "Psychology; Youth; Mental Health",
        "dewey_classification": "155.5",
        "origin_date": "2024",
        "author": "Jonathan Haidt"
    },
]

async def seed():
    print("🌱 Seeding BIBFRAME Works and Instances...")

    async with async_session() as session:
        added_works = 0
        added_instances = 0

        for work_data in SAMPLE_WORKS:
            # Check if work already exists
            result = await session.execute(
                text("SELECT id FROM bibframe_works WHERE title = :title"),
                {"title": work_data["title"]}
            )
            existing_work = result.fetchone()

            if existing_work:
                work_id = existing_work[0]
            else:
                # Insert new work
                result = await session.execute(
                    text("""
                        INSERT INTO bibframe_works
                        (title, title_sort, subtitle, work_type, language, summary,
                         genre_form, dewey_classification, origin_date, source, created_at, updated_at)
                        VALUES (:title, :title_sort, :subtitle, :work_type, :language, :summary,
                                :genre_form, :dewey_classification, :origin_date, 'LSC Seed', now(), now())
                        RETURNING id
                    """),
                    {
                        "title": work_data["title"],
                        "title_sort": work_data.get("title_sort", work_data["title"]),
                        "subtitle": work_data.get("subtitle"),
                        "work_type": work_data.get("work_type", "text"),
                        "language": work_data.get("language", "en"),
                        "summary": work_data.get("summary"),
                        "genre_form": work_data.get("genre_form"),
                        "dewey_classification": work_data.get("dewey_classification"),
                        "origin_date": work_data.get("origin_date"),
                    }
                )
                work_id = result.scalar()
                added_works += 1
                print(f"  ✅ Added work: {work_data['title']}")

            # Add instance for this work
            result = await session.execute(
                text("SELECT id FROM bibframe_instances WHERE work_id = :work_id LIMIT 1"),
                {"work_id": work_id}
            )
            existing_instance = result.fetchone()

            if not existing_instance:
                await session.execute(
                    text("""
                        INSERT INTO bibframe_instances
                        (work_id, title, instance_type, carrier_type, media_type,
                         publisher, publication_date, created_at, updated_at)
                        VALUES (:work_id, :title, :instance_type, :carrier_type, :media_type,
                                :publisher, :pub_date, now(), now())
                    """),
                    {
                        "work_id": work_id,
                        "title": work_data["title"],
                        "instance_type": "print",
                        "publisher": "LSC Library",
                        "pub_date": work_data.get("origin_date", "2024"),
                        "carrier_type": "volume",
                        "media_type": "unmediated",
                    }
                )
                added_instances += 1

        await session.commit()

        print("\n✅ Seeding Complete!")
        print(f"  📚 Added {added_works} works")
        print(f"  📖 Added {added_instances} instances")

    # Verify results
    async with async_session() as session:
        works_result = await session.execute(text("SELECT COUNT(*) FROM bibframe_works"))
        instances_result = await session.execute(text("SELECT COUNT(*) FROM bibframe_instances"))
        works_count = works_result.scalar()
        instances_count = instances_result.scalar()

        print("\n📊 Database Status:")
        print(f"  Total Works: {works_count}")
        print(f"  Total Instances: {instances_count}")

if __name__ == "__main__":
    asyncio.run(seed())
