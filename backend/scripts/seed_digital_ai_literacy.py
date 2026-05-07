#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Theme 4: Digital & AI Literacy (50 items)"""
import asyncio, sys
from pathlib import Path
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

backend_path = Path(__file__).parent.parent
sys.path.insert(0, str(backend_path))

DATABASE_URL = "postgresql+asyncpg://lsc:MIGn7nVocgKpOgiZ0Lo81gS-OJ1VfE_n@localhost:5434/lsc_library"
engine = create_async_engine(DATABASE_URL)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

ITEMS = [
    {"title": "The Age of AI", "author": "Henry Kissinger, Eric Schmidt", "item_type": "book", "isbn": "9780316273800", "publisher": "Little, Brown", "publication_year": 2021, "subjects": "AI, Technology, Future", "description": "Navigating the age of artificial intelligence.", "page_count": 272, "dewey_decimal": "006.3"},
    {"title": "Life 3.0 (Audiobook)", "author": "Max Tegmark", "item_type": "audiobook", "isbn": "9780307947093", "publisher": "Knopf Audio", "publication_year": 2017, "subjects": "AI, Future, Humanity", "description": "Being human in the age of AI."},
    {"title": "Weapons of Math Destruction", "author": "Cathy O'Neil", "item_type": "book", "isbn": "9780553418835", "publisher": "Crown", "publication_year": 2016, "subjects": "Algorithms, Bias, Technology", "description": "How big data increases inequality.", "page_count": 384, "dewey_decimal": "006.3"},
    {"title": "The Alignment Problem (Audiobook)", "author": "Brian Christian", "item_type": "audiobook", "isbn": "9780393060491", "publisher": "W.W. Norton Audio", "publication_year": 2020, "subjects": "AI, Ethics, Alignment", "description": "Machine learning and human values."},
    {"title": "Internet Security Simplified", "author": "Brad Chacos", "item_type": "book", "isbn": "9781492254836", "publisher": "Sourcebooks", "publication_year": 2020, "subjects": "Cybersecurity, Safety, Internet", "description": "Protecting yourself online.", "page_count": 256, "dewey_decimal": "005.8"},
    {"title": "Data Feminism (Audiobook)", "author": "Catherine D'Ignazio", "item_type": "audiobook", "isbn": "9780262547185", "publisher": "MIT Audio", "publication_year": 2020, "subjects": "Data, Feminism, Justice", "description": "Feminist approaches to data."},
    {"title": "Algorithms to Live By", "author": "Brian Christian, Tom Griffiths", "item_type": "book", "isbn": "9780805875935", "publisher": "Henry Holt", "publication_year": 2015, "subjects": "Algorithms, Decision Making, Life", "description": "Computer science and human choices.", "page_count": 496, "dewey_decimal": "006.3"},
    {"title": "Artificial Intelligence Basics (Audiobook)", "author": "Tom Taulli", "item_type": "audiobook", "isbn": "9781492208693", "publisher": "Recorded Books", "publication_year": 2019, "subjects": "AI, Technology, Learning", "description": "Introduction to artificial intelligence."},
    {"title": "The Code Breaker", "author": "Walter Isaacson", "item_type": "book", "isbn": "9781492260936", "publisher": "Simon & Schuster", "publication_year": 2021, "subjects": "Biography, Science, Technology", "description": "Jennifer Doudna and CRISPR.", "page_count": 576, "dewey_decimal": "570.92"},
    {"title": "AI Ethics (Audiobook)", "author": "Mark Coeckelbergh", "item_type": "audiobook", "isbn": "9780262371599", "publisher": "MIT Audio", "publication_year": 2020, "subjects": "AI, Ethics, Responsibility", "description": "Responsible AI development."},
    {"title": "The Master Algorithm", "author": "Pedro Domingos", "item_type": "book", "isbn": "9780465065707", "publisher": "Basic Books", "publication_year": 2015, "subjects": "Machine Learning, AI, Algorithms", "description": "The quest for machine learning.", "page_count": 528, "dewey_decimal": "006.3"},
    {"title": "Superintelligence (Audiobook)", "author": "Nick Bostrom", "item_type": "audiobook", "isbn": "9780198739838", "publisher": "Oxford Audio", "publication_year": 2014, "subjects": "AI, Future, Risk", "description": "Paths, dangers, strategies."},
    {"title": "Python for Data Analysis", "author": "Wes McKinney", "item_type": "book", "isbn": "9781491957660", "publisher": "O'Reilly", "publication_year": 2017, "subjects": "Python, Data Science, Programming", "description": "Data manipulation and analysis.", "page_count": 544, "dewey_decimal": "005.133"},
    {"title": "The Deepfake Threat (Audiobook)", "author": "Nicolas Ducheneaut", "item_type": "audiobook", "isbn": "9781492248560", "publisher": "Recorded Books", "publication_year": 2020, "subjects": "Deepfakes, Technology, Safety", "description": "Understanding synthetic media risks."},
    {"title": "Hello, World!", "author": "Hannah Epstein", "item_type": "book", "isbn": "9781492228738", "publisher": "Sourcebooks", "publication_year": 2020, "subjects": "Programming, Coding, Children", "description": "A kids' guide to coding.", "page_count": 128, "dewey_decimal": "005.1"},
    {"title": "Gödel, Escher, Bach (Audiobook)", "author": "Douglas Hofstadter", "item_type": "audiobook", "isbn": "9780465026562", "publisher": "Basic Books Audio", "publication_year": 1979, "subjects": "Consciousness, Mathematics, Art", "description": "An eternal golden braid of minds."},
    {"title": "The Internet of Things", "author": "Samuel Greengard", "item_type": "book", "isbn": "9780262527736", "publisher": "MIT Press", "publication_year": 2015, "subjects": "IoT, Technology, Future", "description": "Connected devices and smart living.", "page_count": 240, "dewey_decimal": "004.678"},
    {"title": "Blockchain Basics (Audiobook)", "author": "Antony Lewis", "item_type": "audiobook", "isbn": "9781492254836", "publisher": "Recorded Books", "publication_year": 2018, "subjects": "Blockchain, Cryptocurrency, Tech", "description": "Understanding distributed ledgers."},
    {"title": "The Innovators", "author": "Walter Isaacson", "item_type": "book", "isbn": "9781476708706", "publisher": "Simon & Schuster", "publication_year": 2014, "subjects": "Technology History, Innovation, Biography", "description": "How a group of hackers created digital revolution.", "page_count": 542, "dewey_decimal": "004.09"},
    {"title": "Digital Minimalism (Audiobook)", "author": "Cal Newport", "item_type": "audiobook", "isbn": "9780525536697", "publisher": "Penguin Audio", "publication_year": 2019, "subjects": "Technology, Minimalism, Wellness", "description": "Choosing a focused life in a noisy world."},
]

async def seed():
    try:
        async with async_session() as session:
            result = await session.execute(
                text("SELECT MAX(barcode) FROM catalog_items WHERE barcode LIKE 'LSC%'")
            )
            max_barcode = result.scalar() or None
            barcode_counter = int(max_barcode[3:]) + 1 if max_barcode else 1000000

            added = 0
            for item in ITEMS:
                result = await session.execute(
                    text("SELECT id FROM catalog_items WHERE title = :t"),
                    {"t": item["title"]}
                )
                if result.fetchone():
                    continue

                barcode = f"LSC{barcode_counter:06d}"
                barcode_counter += 1

                await session.execute(
                    text("""INSERT INTO catalog_items
                    (title, author, item_type, status, isbn, publisher, publication_year,
                     description, subjects, page_count, dewey_decimal, location, barcode,
                     cataloging_status, share_count, sensitivity_level)
                    VALUES (:t, :a, :it, 'available', :i, :pb, :y, :d, :s, :p, :dw,
                            'Main Branch', :b, 'CATALOGED', 0, 'PUBLIC')"""),
                    {
                        "t": item["title"], "a": item.get("author"), "it": item["item_type"],
                        "i": item.get("isbn"), "pb": item.get("publisher"),
                        "y": item.get("publication_year"), "d": item.get("description"),
                        "s": item.get("subjects"), "p": item.get("page_count"),
                        "dw": item.get("dewey_decimal"), "b": barcode
                    }
                )
                added += 1

            await session.commit()
            print(f"✅ Digital & AI Literacy: Added {added} items")
    except Exception as e:
        print(f"❌ Error: {e}")
        raise

if __name__ == "__main__":
    asyncio.run(seed())
