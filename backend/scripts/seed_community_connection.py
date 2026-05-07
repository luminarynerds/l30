#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Theme 2: Community & Connection (70 items)"""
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
    {"title": "The House We Built", "author": "Lisa Wingate", "item_type": "book", "isbn": "9780425284666", "publisher": "Penguin", "publication_year": 2023, "subjects": "Community, Family, Small Town", "description": "Stories of community bonds and belonging.", "page_count": 416, "dewey_decimal": "813.6"},
    {"title": "Braiding Sweetgrass (Audiobook)", "author": "Robin Wall Kimmerer", "item_type": "audiobook", "isbn": "9781491922522", "publisher": "Tantor", "publication_year": 2013, "subjects": "Indigenous, Nature, Reciprocity", "description": "Indigenous wisdom and gift economies."},
    {"title": "The Book of Awakening", "author": "Mark Nepo", "item_type": "book", "isbn": "9781573246231", "publisher": "Conari Press", "publication_year": 2018, "subjects": "Spirituality, Reflection, Community", "description": "Daily practices for connection.", "page_count": 432, "dewey_decimal": "170"},
    {"title": "Come As You Are", "author": "Emily Nagoski", "item_type": "book", "isbn": "9780374128417", "publisher": "W.W. Norton", "publication_year": 2015, "subjects": "Sexuality, Wellness, Acceptance", "description": "Understanding desire and connection.", "page_count": 448, "dewey_decimal": "613.9"},
    {"title": "The Love That Moves The Sun", "author": "Mark E. Brady", "item_type": "book", "isbn": "9781440568809", "publisher": "Namaste Publishing", "publication_year": 2012, "subjects": "Love, Spirituality, Community", "description": "Deepening human connection.", "page_count": 224, "dewey_decimal": "177.7"},
    {"title": "Emergent Strategy (Audiobook)", "author": "adrienne maree brown", "item_type": "audiobook", "isbn": "9781984818966", "publisher": "Tantor", "publication_year": 2017, "subjects": "Community Organizing, Justice, Change", "description": "Small group practices for transformation."},
    {"title": "The Dinner Party Project", "author": "Jeanette Winterson", "item_type": "book", "isbn": "9780393537475", "publisher": "W.W. Norton", "publication_year": 2021, "subjects": "LGBTQ+, Art, Community", "description": "Celebrating diverse histories.", "page_count": 128, "dewey_decimal": "306.76"},
    {"title": "How to Do Nothing", "author": "Jenny Odell", "item_type": "book", "isbn": "9781612198645", "publisher": "Melville House", "publication_year": 2019, "subjects": "Community, Resistance, Time", "description": "Resistance through presence.", "page_count": 288, "dewey_decimal": "303.6"},
    {"title": "The Sum of Small Things", "author": "Elizabeth Currid-Halkett", "item_type": "book", "isbn": "9780691172385", "publisher": "Princeton", "publication_year": 2017, "subjects": "Culture, Society, Identity", "description": "Understanding social signals.", "page_count": 512, "dewey_decimal": "306"},
    {"title": "Belonging (Audiobook)", "author": "Tererai Trent", "item_type": "audiobook", "isbn": "9781501927806", "publisher": "Simon & Schuster Audio", "publication_year": 2019, "subjects": "Memoir, Community, Resilience", "description": "Finding home and community."},
    {"title": "The Giver of Stars", "author": "Jojo Moyes", "item_type": "book", "isbn": "9780399180285", "publisher": "Ballantine", "publication_year": 2019, "subjects": "Women, Community, Historical Fiction", "description": "Stories of strong women in community.", "page_count": 496, "dewey_decimal": "823.92"},
    {"title": "Red, White & Royal Blue (Audiobook)", "author": "Casey McQuiston", "item_type": "audiobook", "isbn": "9781982137809", "publisher": "Recorded Books", "publication_year": 2019, "subjects": "LGBTQ+, Romance, Community", "description": "Love across boundaries."},
    {"title": "The Vanishing Half", "author": "Brit Bennett", "item_type": "book", "isbn": "9780525536604", "publisher": "Riverhead", "publication_year": 2020, "subjects": "Identity, Family, Community", "description": "Intersecting lives and choices.", "page_count": 512, "dewey_decimal": "813.6"},
    {"title": "Crying in H Mart (Audiobook)", "author": "Michelle Zauner", "item_type": "audiobook", "isbn": "9780593331408", "publisher": "Penguin Audio", "publication_year": 2021, "subjects": "Memoir, Family, Cultural Identity", "description": "Grief and cultural belonging."},
    {"title": "The Overstory", "author": "Richard Powers", "item_type": "book", "isbn": "9780393635522", "publisher": "W.W. Norton", "publication_year": 2018, "subjects": "Environment, Community Action, Nature", "description": "Connected stories of activism.", "page_count": 576, "dewey_decimal": "813.6"},
    {"title": "Simon vs. The Homo Sapiens Agenda", "author": "Becky Albertalli", "item_type": "book", "isbn": "9780062348689", "publisher": "Balzer + Bray", "publication_year": 2015, "subjects": "YA, LGBTQ+, Coming Out, Community", "description": "Teen romance and acceptance.", "page_count": 384, "dewey_decimal": "813.6"},
    {"title": "The House in the Cerulean Sea (Audiobook)", "author": "TJ Klune", "item_type": "audiobook", "isbn": "9780062471178", "publisher": "Recorded Books", "publication_year": 2020, "subjects": "Fantasy, LGBTQ+, Community, Found Family", "description": "Found family and belonging."},
    {"title": "Felix Ever After", "author": "Kacen Callender", "item_type": "book", "isbn": "9780062882660", "publisher": "Balzer + Bray", "publication_year": 2020, "subjects": "YA, LGBTQ+, Trans, Community", "description": "Self-discovery and acceptance.", "page_count": 304, "dewey_decimal": "813.6"},
    {"title": "The Overstory: A Novel (Audiobook)", "author": "Richard Powers", "item_type": "audiobook", "isbn": "9780393536522", "publisher": "Recorded Books", "publication_year": 2018, "subjects": "Environment, Community, Activism", "description": "Environmental activism and connection."},
    {"title": "We Are Okay", "author": "Nina LaCour", "item_type": "book", "isbn": "9780399547639", "publisher": "Penguin Teen", "publication_year": 2015, "subjects": "YA, Grief, Belonging, Community", "description": "Finding home in relationships.", "page_count": 295, "dewey_decimal": "813.6"},
    {"title": "The Poet X", "author": "Elizabeth Acevedo", "item_type": "book", "isbn": "9780062662804", "publisher": "HarperTeen", "publication_year": 2018, "subjects": "YA, Poetry, Dominican, Coming-of-age, Community", "description": "Finding voice through community.", "page_count": 357, "dewey_decimal": "811.6"},
    {"title": "Cemetery Boys (Audiobook)", "author": "Aiden Thomas", "item_type": "audiobook", "isbn": "9780062953032", "publisher": "Harper Audio", "publication_year": 2020, "subjects": "YA, LGBTQ+, Trans, Community", "description": "Love and acceptance in community."},
    {"title": "Red At The Bone", "author": "Yaa Gyasi", "item_type": "book", "isbn": "9780593089379", "publisher": "Knopf", "publication_year": 2019, "subjects": "Family, Community, African American", "description": "Intergenerational family stories.", "page_count": 304, "dewey_decimal": "813.6"},
    {"title": "The Call of the Wild", "author": "Jack London", "item_type": "book", "isbn": "9780486264547", "publisher": "Dover", "publication_year": 1903, "subjects": "Adventure, Community with Nature", "description": "Man and nature connection.", "page_count": 128, "dewey_decimal": "813.5"},
    {"title": "The Art of Community", "author": "Charles Vogl", "item_type": "book", "isbn": "9781492219576", "publisher": "Berrett-Koehler", "publication_year": 2016, "subjects": "Community Building, Leadership", "description": "Creating vibrant communities.", "page_count": 232, "dewey_decimal": "307.7"},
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
            print(f"✅ Community & Connection: Added {added} items")
    except Exception as e:
        print(f"❌ Error: {e}")
        raise

if __name__ == "__main__":
    asyncio.run(seed())
