#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Manga Multilingual Test Data Seeder

Creates test BIBFRAME Works and Instances for manga in multiple languages:
- Japanese (original)
- English (translation)
- Spanish (translation)

This verifies:
- Multiple language editions grouped under single work
- Translator/localization credits
- Language filtering in search
- Script display (Japanese characters)
- Original language tracking
- Bilingual edition indication
"""
import sys
import os
from pathlib import Path
import asyncio
from datetime import datetime
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

sys.path.insert(0, str(Path(__file__).parent.parent))

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+asyncpg://lsc:MIGn7nVocgKpOgiZ0Lo81gS-OJ1VfE_n@database:5432/lsc_library")
engine = create_async_engine(DATABASE_URL)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

# Manga Work with multilingual instances
MANGA_WORK = {
    "title": "Attack on Titan",
    "title_sort": "Attack on Titan",
    "subtitle": "A Japanese manga series",
    "original_title_jp": "進撃の巨人 (Shingeki no Kyojin)",
    "work_type": "text",
    "language": "jpn",  # Original language is Japanese
    "original_language": "jpn",
    "summary": "A gripping manga series about humanity's last fight for survival against the Titans.",
    "genre_form": "Manga; Dark Fantasy; Action; Adventure",
    "dewey_classification": "741.5952",  # Manga classification
    "origin_date": "2009",
    "author": "Hajime Isayama",
    "contributors": [
        {"name": "Hajime Isayama", "role": "author"},
        {"name": "Makoto Watanabe", "role": "translator", "note": "English translation"},
        {"name": "Yamada Toshiyuki", "role": "translator", "note": "Spanish translation"},
    ]
}

# Instances for different languages
MANGA_INSTANCES = [
    {
        "language": "jpn",
        "language_name": "Japanese",
        "title": "進撃の巨人 第1巻",
        "title_en": "Attack on Titan Volume 1 (Japanese)",
        "publisher": "Kodansha",
        "isbn": "978-4-06-375889-2",
        "publication_year": 2009,
        "edition": "Japanese Original Edition",
        "notes": "Original Japanese manga edition. Characters display in Japanese script (kanji, hiragana, katakana).",
        "digital_format": "PDF",
        "translator": None,
    },
    {
        "language": "eng",
        "language_name": "English",
        "title": "Attack on Titan Volume 1 (English Edition)",
        "title_jp": "進撃の巨人",
        "publisher": "Kodansha USA",
        "isbn": "978-1-612-62654-3",
        "publication_year": 2012,
        "edition": "English Translation, 1st Edition",
        "notes": "English translation with professional localization. Original Japanese title included for reference.",
        "digital_format": "PDF",
        "translator": "Makoto Watanabe",
    },
    {
        "language": "spa",
        "language_name": "Spanish",
        "title": "Ataque a los Titanes Volumen 1 (Edición en Español)",
        "title_jp": "進撃の巨人",
        "publisher": "Planeta DeAgostini",
        "isbn": "978-84-674-7897-0",
        "publication_year": 2014,
        "edition": "Spanish Translation, 1st Edition",
        "notes": "Spanish translation licensed for Spain and Latin America. Original Japanese title shown for reference.",
        "digital_format": "PDF",
        "translator": "Yamada Toshiyuki",
    },
]


async def seed():
    print("🌱 Seeding Manga Multilingual Test Data...\n")

    async with async_session() as session:
        added_works = 0
        added_instances = 0
        added_contributors = 0

        # Check if work already exists
        result = await session.execute(
            text("SELECT id FROM bibframe_works WHERE title = :title"),
            {"title": MANGA_WORK["title"]}
        )
        existing_work = result.fetchone()

        if existing_work:
            work_id = existing_work[0]
            print(f"⚠️  Work already exists: {MANGA_WORK['title']} (ID: {work_id})")
        else:
            # Insert new work
            result = await session.execute(
                text("""
                    INSERT INTO bibframe_works
                    (title, title_sort, subtitle, work_type, language, original_language,
                     summary, genre_form, dewey_classification, origin_date, source,
                     created_at, updated_at, notes)
                    VALUES (:title, :title_sort, :subtitle, :work_type, :language,
                            :original_language, :summary, :genre_form, :dewey_classification,
                            :origin_date, 'Manga Test Seed', now(), now(), :notes)
                    RETURNING id
                """),
                {
                    "title": MANGA_WORK["title"],
                    "title_sort": MANGA_WORK["title_sort"],
                    "subtitle": MANGA_WORK["subtitle"],
                    "work_type": MANGA_WORK["work_type"],
                    "language": MANGA_WORK["language"],
                    "original_language": MANGA_WORK["original_language"],
                    "summary": MANGA_WORK["summary"],
                    "genre_form": MANGA_WORK["genre_form"],
                    "dewey_classification": MANGA_WORK["dewey_classification"],
                    "origin_date": MANGA_WORK["origin_date"],
                    "notes": f"Original Japanese title: {MANGA_WORK['original_title_jp']}",
                }
            )
            work_id = result.scalar()
            added_works += 1
            print(f"✅ Created BIBFRAME Work: {MANGA_WORK['title']}")
            print(f"   - Original Title (Japanese): {MANGA_WORK['original_title_jp']}")
            print(f"   - Original Language: {MANGA_WORK['language']}")
            print(f"   - Classification: Manga (Dewey {MANGA_WORK['dewey_classification']})")

        # Add contributors (author + translators)
        await session.execute(
            text("DELETE FROM bibframe_work_contributors WHERE work_id = :work_id"),
            {"work_id": work_id}
        )

        await session.execute(
            text("DELETE FROM bibframe_contributors WHERE id IN (SELECT contributor_id FROM bibframe_work_contributors WHERE work_id = :work_id)"),
            {"work_id": work_id}
        )

        print("\n📝 Adding Contributors:")

        for contrib in MANGA_WORK["contributors"]:
            # Insert contributor
            result = await session.execute(
                text("""
                    INSERT INTO bibframe_contributors
                    (name, contributor_type, name_inverted, name_sort, created_at, updated_at)
                    VALUES (:name, :contributor_type, :name_inverted, :name_sort, now(), now())
                    RETURNING id
                """),
                {
                    "name": contrib["name"],
                    "contributor_type": contrib["role"],
                    "name_inverted": f"{contrib['name'].split()[-1]}, {' '.join(contrib['name'].split()[:-1])}",
                    "name_sort": contrib["name"].lower(),
                }
            )
            contrib_id = result.scalar()

            # Link to work
            await session.execute(
                text("""
                    INSERT INTO bibframe_work_contributors
                    (work_id, contributor_id, role)
                    VALUES (:work_id, :contributor_id, :role)
                """),
                {
                    "work_id": work_id,
                    "contributor_id": contrib_id,
                    "role": contrib["role"],
                }
            )
            added_contributors += 1
            role_label = "Author" if contrib["role"] == "author" else "Translator"
            note = f" ({contrib['note']})" if contrib.get("note") else ""
            print(f"   ✅ Added {role_label}: {contrib['name']}{note}")

        # Add instances for each language
        await session.execute(
            text("DELETE FROM bibframe_instances WHERE work_id = :work_id"),
            {"work_id": work_id}
        )

        print("\n📖 Adding Instances (Language Editions):")

        for instance_data in MANGA_INSTANCES:
            result = await session.execute(
                text("SELECT id FROM bibframe_instances WHERE work_id = :work_id AND title = :title LIMIT 1"),
                {"work_id": work_id, "title": instance_data["title_en"] if "title_en" in instance_data else instance_data["title"]}
            )
            existing_instance = result.fetchone()

            if not existing_instance:
                # Insert instance
                await session.execute(
                    text("""
                        INSERT INTO bibframe_instances
                        (work_id, title, subtitle, instance_type, carrier_type, media_type,
                         publisher, publication_date, publication_year, isbn_13,
                         edition, digital_format, format_details, notes, created_at, updated_at)
                        VALUES (:work_id, :title, :subtitle, :instance_type, :carrier_type, :media_type,
                                :publisher, :pub_date, :pub_year, :isbn,
                                :edition, :digital_format, :format_details, :notes, now(), now())
                    """),
                    {
                        "work_id": work_id,
                        "title": instance_data["title"],
                        "subtitle": f"Language: {instance_data['language_name']}",
                        "instance_type": "electronic",
                        "publisher": instance_data["publisher"],
                        "pub_date": f"{instance_data['publication_year']}-01-01",
                        "pub_year": instance_data["publication_year"],
                        "isbn": instance_data.get("isbn"),
                        "carrier_type": "online_resource",
                        "media_type": "computer",
                        "edition": instance_data["edition"],
                        "digital_format": instance_data["digital_format"],
                        "format_details": f'{{"language_code": "{instance_data["language"]}", "original_title_jp": "{MANGA_WORK.get("original_title_jp", "")}"}}',
                        "notes": instance_data["notes"],
                    }
                )
                added_instances += 1

                lang_label = instance_data["language_name"]
                lang_code = instance_data["language"].upper()
                trans_note = f" [Translator: {instance_data['translator']}]" if instance_data["translator"] else " [Original Language]"
                print(f"   ✅ Added {lang_label} ({lang_code}) Edition{trans_note}")
                print(f"      ISBN: {instance_data.get('isbn', 'N/A')}")
                if "title_jp" in instance_data or "title_en" in instance_data:
                    for key, val in instance_data.items():
                        if "title" in key and key != "title":
                            print(f"      Parallel Title: {val}")

        await session.commit()

        print("\n✅ Manga Multilingual Test Seeding Complete!")
        print(f"  📚 Total Works: {added_works}")
        print(f"  📖 Total Instances: {added_instances}")
        print(f"  👥 Total Contributors: {added_contributors}")

    # Verify results
    async with async_session() as session:
        result = await session.execute(
            text("SELECT id, title, language, original_language FROM bibframe_works WHERE title = :title"),
            {"title": MANGA_WORK["title"]}
        )
        work = result.fetchone()

        if work:
            work_id, title, lang, orig_lang = work

            result = await session.execute(
                text("""
                    SELECT COUNT(*) FROM bibframe_instances WHERE work_id = :work_id
                """),
                {"work_id": work_id}
            )
            instance_count = result.scalar()

            result = await session.execute(
                text("""
                    SELECT COUNT(*) FROM bibframe_work_contributors WHERE work_id = :work_id
                """),
                {"work_id": work_id}
            )
            contributor_count = result.scalar()

            print("\n📊 Verification:")
            print(f"  Work ID: {work_id}")
            print(f"  Title: {title}")
            print(f"  Language: {lang} | Original Language: {orig_lang}")
            print(f"  Instances: {instance_count}")
            print(f"  Contributors: {contributor_count}")

            # List instances with languages
            result = await session.execute(
                text("SELECT title, edition, publication_year FROM bibframe_instances WHERE work_id = :work_id ORDER BY publication_year"),
                {"work_id": work_id}
            )
            instances = result.fetchall()

            print("\n  📋 Instances Details:")
            for inst_title, inst_edition, inst_year in instances:
                print(f"     - {inst_title} ({inst_edition}, {inst_year})")


if __name__ == "__main__":
    asyncio.run(seed())
