#!/usr/bin/env python3
"""Quick catalog seeder - 2026 diverse items"""
import sys
from pathlib import Path
from datetime import datetime, timezone

sys.path.insert(0, str(Path(__file__).parent.parent))

from app.core.database import SessionLocal
from app.models.catalog import CatalogItem, ItemType, ItemStatus

ITEMS = [
    {"title": "The Ministry of Time", "author": "Kaliane Bradley", "item_type": "BOOK", "isbn": "9781668049495", "publication_year": 2024, "subjects": "Science Fiction, LGBTQ+", "page_count": 368},
    {"title": "All Fours", "author": "Miranda July", "item_type": "BOOK", "isbn": "9780593732595", "publication_year": 2024, "subjects": "Fiction, Women's Fiction", "page_count": 320},
    {"title": "The Serviceberry", "author": "Robin Wall Kimmerer", "item_type": "BOOK", "isbn": "9781982187866", "publication_year": 2024, "subjects": "Nature, Indigenous Knowledge", "page_count": 160},
    {"title": "Unmasking Autism", "author": "Devon Price", "item_type": "BOOK", "isbn": "9780593235232", "publication_year": 2022, "subjects": "Autism, Neurodiversity", "page_count": 288},
    {"title": "A Different Kind of Normal", "author": "Abigail Balfe", "item_type": "BOOK", "isbn": "9781787636170", "publication_year": 2023, "subjects": "ADHD, Neurodiversity", "page_count": 256},
    {"title": "The Women", "author": "Kristin Hannah", "item_type": "BOOK", "isbn": "9781250178633", "publication_year": 2024, "subjects": "Historical Fiction, Vietnam War", "page_count": 480},
    {"title": "The Housemaid", "author": "Freida McFadden", "item_type": "BOOK", "isbn": "9781538742570", "publication_year": 2022, "subjects": "Thriller, Mystery", "page_count": 336},
    {"title": "Tomorrow, and Tomorrow, and Tomorrow", "author": "Gabrielle Zevin", "item_type": "AUDIOBOOK", "isbn": "9780593470961", "publication_year": 2022, "subjects": "Fiction, Gaming, Friendship"},
    {"title": "Demon Copperhead", "author": "Barbara Kingsolver", "item_type": "AUDIOBOOK", "isbn": "9780063251939", "publication_year": 2022, "subjects": "Fiction, Appalachia"},
    {"title": "The Anxious Generation", "author": "Jonathan Haidt", "item_type": "BOOK", "isbn": "9780593655030", "publication_year": 2024, "subjects": "Psychology, Youth Mental Health", "page_count": 400},
    {"title": "The Wager", "author": "David Grann", "item_type": "BOOK", "isbn": "9780385534260", "publication_year": 2023, "subjects": "History, Maritime", "page_count": 352},
    {"title": "Gender Queer", "author": "Maia Kobabe", "item_type": "GRAPHIC_NOVEL", "isbn": "9781549303005", "publication_year": 2019, "subjects": "Memoir, LGBTQ+, Graphic Novel", "page_count": 240},
    {"title": "The Magic Fish", "author": "Trung Le Nguyen", "item_type": "GRAPHIC_NOVEL", "isbn": "9781984851598", "publication_year": 2020, "subjects": "Graphic Novel, LGBTQ+", "page_count": 224},
    {"title": "Everything Everywhere All at Once", "author": "Daniels", "item_type": "DVD", "publication_year": 2022, "subjects": "Film, Science Fiction"},
    {"title": "Autism in Love", "author": "Matt Fuller", "item_type": "DVD", "publication_year": 2015, "subjects": "Documentary, Autism"},
    {"title": "The Strangest Thing", "author": "Tessa McWatt", "item_type": "BOOK", "isbn": "9780735245433", "publication_year": 2023, "subjects": "Canadian Fiction"},
    {"title": "A Kind of Spark", "author": "Elle McNicoll", "item_type": "BOOK", "isbn": "9781524773571", "publication_year": 2020, "subjects": "Middle Grade, Autism", "page_count": 240},
    {"title": "The Poet X", "author": "Elizabeth Acevedo", "item_type": "YOUNG_ADULT", "isbn": "9780062662804", "publication_year": 2018, "subjects": "YA, Poetry, Dominican American", "page_count": 357},
    {"title": "The Marrow Thieves", "author": "Cherie Dimaline", "item_type": "YOUNG_ADULT", "isbn": "9781770864863", "publication_year": 2017, "subjects": "YA, Indigenous, Canadian"},
    {"title": "How to Keep House While Drowning", "author": "KC Davis", "item_type": "BOOK", "isbn": "9781668002841", "publication_year": 2022, "subjects": "Self-Help, Mental Health", "page_count": 176},
    {"title": "The Carrying", "author": "Ada Limón", "item_type": "BOOK", "isbn": "9781571315199", "publication_year": 2018, "subjects": "Poetry, Nature", "page_count": 112},
    {"title": "The Age of AI", "author": "Henry Kissinger", "item_type": "BOOK", "isbn": "9780316273800", "publication_year": 2021, "subjects": "Technology, AI", "page_count": 272},
    {"title": "Salt, Fat, Acid, Heat", "author": "Samin Nosrat", "item_type": "BOOK", "isbn": "9781476753836", "publication_year": 2017, "subjects": "Cooking", "page_count": 480},
    {"title": "Wingspan", "author": "Elizabeth Hargrave", "item_type": "BOARD_GAME", "publication_year": 2019, "subjects": "Board Game, Birds, Strategy"},
]

db = SessionLocal()
try:
    print("🌱 Seeding Catalog...")
    added = 0
    for idx, item in enumerate(ITEMS, 1):
        if db.query(CatalogItem).filter(CatalogItem.title == item['title']).first():
            continue

        catalog_item = CatalogItem(
            title=item['title'],
            author=item.get('author'),
            item_type=ItemType[item['item_type']],
            isbn=item.get('isbn'),
            publication_year=item.get('publication_year'),
            description=item.get('description', ''),
            page_count=item.get('page_count'),
            call_number=f"LSC{1000 + idx:06d}"
        )
        db.add(catalog_item)
        added += 1

    db.commit()
    print(f"✅ Added {added} catalog items!")
    print(f"Total items in catalog: {db.query(CatalogItem).count()}")
except Exception as e:
    print(f"❌ Error: {e}")
    db.rollback()
finally:
    db.close()
