#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Theme 6: Adventure & Escape (40 items)"""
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
    {"title": "Dune", "author": "Frank Herbert", "item_type": "book", "isbn": "9780441172719", "publisher": "Ace", "publication_year": 1965, "subjects": "Science Fiction, Epic, Adventure", "description": "A sprawling epic of power and destiny.", "page_count": 688, "dewey_decimal": "813.6"},
    {"title": "The Name of the Wind (Audiobook)", "author": "Patrick Rothfuss", "item_type": "audiobook", "isbn": "9780739322963", "publisher": "Tantor", "publication_year": 2007, "subjects": "Fantasy, Magic, Adventure", "description": "A tale of power and mystery."},
    {"title": "Neuromancer", "author": "William Gibson", "item_type": "book", "isbn": "9780441569595", "publisher": "Ace", "publication_year": 1984, "subjects": "Science Fiction, Cyberpunk, Tech", "description": "The birth of cyberpunk fiction.", "page_count": 271, "dewey_decimal": "813.6"},
    {"title": "The Goblin Emperor (Audiobook)", "author": "Katherine Addison", "item_type": "audiobook", "isbn": "9781470312169", "publisher": "Audible", "publication_year": 2014, "subjects": "Fantasy, Adventure, Court Intrigue", "description": "A man thrust into power and politics."},
    {"title": "Project Hail Mary", "author": "Andy Weir", "item_type": "book", "isbn": "9780593135204", "publisher": "Ballantine", "publication_year": 2021, "subjects": "Science Fiction, Adventure, Problem-Solving", "description": "One man's quest to save Earth.", "page_count": 480, "dewey_decimal": "813.6"},
    {"title": "The City in the Middle of the Night (Audiobook)", "author": "Charlie Jane Anders", "item_type": "audiobook", "isbn": "9781984812895", "publisher": "Penguin Audio", "publication_year": 2019, "subjects": "Science Fiction, Adventure, Friendship", "description": "Survival on a tidally locked world."},
    {"title": "Six of Crows", "author": "Leigh Bardugo", "item_type": "book", "isbn": "9781619631632", "publisher": "Flatiron", "publication_year": 2015, "subjects": "Fantasy, Heist, Adventure", "description": "A dangerous heist in a magical world.", "page_count": 384, "dewey_decimal": "813.6"},
    {"title": "The Midnight Library (Audiobook)", "author": "Matt Haig", "item_type": "audiobook", "isbn": "9780062688736", "publisher": "Penguin Audio", "publication_year": 2020, "subjects": "Fantasy, Adventure, Magical Realism", "description": "Infinite possibilities in a magical library."},
    {"title": "A Memory Called Empire", "author": "Arkady Martine", "item_type": "book", "isbn": "9781250229755", "publisher": "Tor", "publication_year": 2019, "subjects": "Science Fiction, Politics, Adventure", "description": "Space opera and political intrigue.", "page_count": 656, "dewey_decimal": "813.6"},
    {"title": "The Ocean at the End of the Lane (Audiobook)", "author": "Neil Gaiman", "item_type": "audiobook", "isbn": "9780062283009", "publisher": "HarperAudio", "publication_year": 2013, "subjects": "Fantasy, Adventure, Magical", "description": "A man remembers his magical past."},
    {"title": "Piranesi", "author": "Susanna Clarke", "item_type": "book", "isbn": "9780374234683", "publisher": "Farrar, Straus and Giroux", "publication_year": 2020, "subjects": "Fantasy, Mystery, Adventure", "description": "A man wakes with no memory in a mysterious house.", "page_count": 272, "dewey_decimal": "813.6"},
    {"title": "The Expanse Series (Audiobook)", "author": "James S. A. Corey", "item_type": "audiobook", "isbn": "9781491968130", "publisher": "Audible", "publication_year": 2011, "subjects": "Space Opera, Science Fiction, Adventure", "description": "Humanity spread across the solar system."},
    {"title": "Spinning Silver", "author": "Naomi Novik", "item_type": "book", "isbn": "9780525480229", "publisher": "Del Rey", "publication_year": 2018, "subjects": "Fantasy, Adventure, Magic", "description": "A dark fantasy adventure.", "page_count": 496, "dewey_decimal": "813.6"},
    {"title": "The Poppy War (Audiobook)", "author": "R.F. Kuang", "item_type": "audiobook", "isbn": "9780062662690", "publisher": "Harper Audio", "publication_year": 2018, "subjects": "Fantasy, War, Adventure", "description": "A dark, epic fantasy.", "page_count": 544, "dewey_decimal": "813.6"},
    {"title": "The Long Way to a Small, Angry Planet", "author": "Becky Chambers", "item_type": "book", "isbn": "9780062444608", "publisher": "Harper Voyager", "publication_year": 2014, "subjects": "Science Fiction, Adventure, Found Family", "description": "A ragtag crew on an unlikely journey.", "page_count": 432, "dewey_decimal": "813.6"},
    {"title": "A Wizard's Guide to Defensive Dueling (Audiobook)", "author": "T. Kingfisher", "item_type": "audiobook", "isbn": "9780062392526", "publisher": "Harper Audio", "publication_year": 2020, "subjects": "Fantasy, Humor, Adventure", "description": "A humorous fantasy adventure."},
    {"title": "The Ten Thousand Doors of January", "author": "Alix E. Hardie", "item_type": "book", "isbn": "9780356512556", "publisher": "Orbit", "publication_year": 2019, "subjects": "Fantasy, Adventure, Discovery", "description": "A mysterious book opens worlds.", "page_count": 384, "dewey_decimal": "813.6"},
    {"title": "Gideon the Ninth (Audiobook)", "author": "Tamsyn Muir", "item_type": "audiobook", "isbn": "9781538734957", "publisher": "Recorded Books", "publication_year": 2019, "subjects": "Fantasy, Mystery, Adventure", "description": "A gothic science fiction mystery."},
    {"title": "Klara and the Sun", "author": "Kazuo Ishiguro", "item_type": "book", "isbn": "9780571364077", "publisher": "Knopf", "publication_year": 2021, "subjects": "Science Fiction, Adventure, AI", "description": "An artificial friend's perspective on humanity.", "page_count": 320, "dewey_decimal": "823.92"},
    {"title": "Into the Wild (Audiobook)", "author": "Jon Krakauer", "item_type": "audiobook", "isbn": "9780349120713", "publisher": "Pan", "publication_year": 1996, "subjects": "Adventure, Nature, Biography", "description": "A true story of wilderness adventure."},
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
            print(f"✅ Adventure & Escape: Added {added} items")
    except Exception as e:
        print(f"❌ Error: {e}")
        raise

if __name__ == "__main__":
    asyncio.run(seed())
