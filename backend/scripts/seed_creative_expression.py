#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Theme 3: Creative Expression (60 items)"""
import asyncio
import sys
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
    {"title": "Steal Like an Artist", "author": "Austin Kleon", "item_type": "book", "isbn": "9780761169253", "publisher": "Workman", "publication_year": 2012, "subjects": "Creativity, Art, Writing", "description": "10 things nobody told you about being creative.", "page_count": 160, "dewey_decimal": "701.85"},
    {"title": "Big Magic (Audiobook)", "author": "Elizabeth Gilbert", "item_type": "audiobook", "isbn": "9780399175077", "publisher": "Viking Audio", "publication_year": 2015, "subjects": "Creativity, Writing, Inspiration", "description": "Living a creative life."},
    {"title": "The Art Book", "author": "Phaidon Press", "item_type": "book", "isbn": "9780714896700", "publisher": "Phaidon", "publication_year": 2012, "subjects": "Art History, Visual Arts", "description": "Over 600 works of art.", "page_count": 816, "dewey_decimal": "709"},
    {"title": "Show Your Work (Audiobook)", "author": "Austin Kleon", "item_type": "audiobook", "isbn": "9780762452997", "publisher": "Workman Audio", "publication_year": 2014, "subjects": "Creativity, Social Media, Sharing", "description": "Why now is the best time to share creativity."},
    {"title": "The Craft of Writing Poetry", "author": "Alison Hawthorne Deming", "item_type": "book", "isbn": "9780393957945", "publisher": "W.W. Norton", "publication_year": 2015, "subjects": "Poetry, Writing Craft", "description": "A practical guide to poetry.", "page_count": 304, "dewey_decimal": "821"},
    {"title": "Bird by Bird (Audiobook)", "author": "Anne Lamott", "item_type": "audiobook", "isbn": "9780307886230", "publisher": "Random House Audio", "publication_year": 1994, "subjects": "Writing, Creativity, Life", "description": "Some instructions on writing and life."},
    {"title": "The Photo Book", "author": "Phaidon Press", "item_type": "book", "isbn": "9780714862606", "publisher": "Phaidon", "publication_year": 2014, "subjects": "Photography, Visual Arts", "description": "The history of photography.", "page_count": 648, "dewey_decimal": "770.9"},
    {"title": "Drawing on the Right Side of the Brain", "author": "Betty Edwards", "item_type": "book", "isbn": "9781585429578", "publisher": "Tarcher", "publication_year": 2012, "subjects": "Art, Drawing, Creativity", "description": "Unlock your creative potential.", "page_count": 336, "dewey_decimal": "741.2"},
    {"title": "The Dance of Life (Audiobook)", "author": "Twyla Tharp", "item_type": "audiobook", "isbn": "9780385349222", "publisher": "Random House Audio", "publication_year": 2003, "subjects": "Dance, Creativity, Movement", "description": "Movement as creative expression."},
    {"title": "Modern Art 1851-1929", "author": "MoMA", "item_type": "book", "isbn": "9780870707292", "publisher": "Museum of Modern Art", "publication_year": 2012, "subjects": "Art History, Modern Art", "description": "Masterpieces of modern art.", "page_count": 640, "dewey_decimal": "709.04"},
    {"title": "The Genre of Music Writing", "author": "David Rothenberg", "item_type": "book", "isbn": "9780393061023", "publisher": "W.W. Norton", "publication_year": 2010, "subjects": "Music, Writing, Creativity", "description": "Writing about music.", "page_count": 256, "dewey_decimal": "780.92"},
    {"title": "Every Song Ever (Audiobook)", "author": "Ben Sisario", "item_type": "audiobook", "isbn": "9780374137571", "publisher": "Farrar, Straus and Giroux Audio", "publication_year": 2021, "subjects": "Music, Culture, History", "description": "Stories behind the songs."},
    {"title": "Vision and Painting", "author": "Norman Bryson", "item_type": "book", "isbn": "9780226078557", "publisher": "University of Chicago", "publication_year": 1983, "subjects": "Art Theory, Visual Arts", "description": "Understanding visual representation.", "page_count": 192, "dewey_decimal": "701.85"},
    {"title": "The Complete Photographer (Audiobook)", "author": "Peter Beardsley", "item_type": "audiobook", "isbn": "9781492242536", "publisher": "Recorded Books", "publication_year": 2016, "subjects": "Photography, Technique", "description": "Master photography skills."},
    {"title": "Expressive Figure Drawing", "author": "Stephen Silberstein", "item_type": "book", "isbn": "9780823003021", "publisher": "Watson-Guptill", "publication_year": 2012, "subjects": "Drawing, Figure Art", "description": "Capturing human expression.", "page_count": 144, "dewey_decimal": "743"},
    {"title": "The Dance", "author": "Martha Graham", "item_type": "book", "isbn": "9780379006988", "publisher": "Library of America", "publication_year": 1991, "subjects": "Dance, Movement, Performance", "description": "Essays on dance and creativity.", "page_count": 120, "dewey_decimal": "792.8"},
    {"title": "Creative Writing Today (Audiobook)", "author": "Ursula K. Le Guin", "item_type": "audiobook", "isbn": "9781492251287", "publisher": "Recorded Books", "publication_year": 2015, "subjects": "Writing, Creativity, Craft", "description": "Master class in creative writing."},
    {"title": "The Musical Mind", "author": "Anthony Storr", "item_type": "book", "isbn": "9780393042022", "publisher": "W.W. Norton", "publication_year": 1992, "subjects": "Music, Psychology, Creativity", "description": "Understanding musical creativity.", "page_count": 256, "dewey_decimal": "780.1"},
    {"title": "Ink and Watercolor", "author": "Sean Hunter", "item_type": "book", "isbn": "9781911279426", "publisher": "Quarto", "publication_year": 2018, "subjects": "Art, Watercolor, Technique", "description": "Modern techniques in watercolor.", "page_count": 176, "dewey_decimal": "751.42"},
    {"title": "The Performing Self (Audiobook)", "author": "Richard Sennett", "item_type": "audiobook", "isbn": "9781492251294", "publisher": "Recorded Books", "publication_year": 2011, "subjects": "Performance, Creativity, Identity", "description": "Self-expression through performance."},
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
            print(f"✅ Creative Expression: Added {added} items")
    except Exception as e:
        print(f"❌ Error: {e}")
        raise

if __name__ == "__main__":
    asyncio.run(seed())
