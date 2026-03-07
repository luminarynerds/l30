"""Mock MetisLib backend for demo/development without external API."""
import random
import hashlib
from datetime import datetime, timedelta, timezone
from typing import Optional

from .metislib_errors import MetisLibNotFound


# Realistic indie ebook catalog data
MOCK_AUTHORS = [
    {"id": 1, "pen_name": "Sage Holloway", "bio": "Pacific Northwest poet and novelist exploring queer identity in rural spaces.", "website": "https://sageholloway.com", "verified": True, "ebook_count": 3},
    {"id": 2, "pen_name": "Ren Takahashi", "bio": "Japanese-American author of speculative fiction. Winner of the Nebula Award for Best Novella.", "website": "https://rentakahashi.net", "verified": True, "ebook_count": 2},
    {"id": 3, "pen_name": "Marisol Vega", "bio": "Afro-Latina writer crafting magical realism rooted in Caribbean folklore.", "website": None, "verified": True, "ebook_count": 2},
    {"id": 4, "pen_name": "Devon Marsh", "bio": "Former librarian turned thriller writer. Debut novel optioned for adaptation.", "website": "https://devonmarshwrites.com", "verified": True, "ebook_count": 2},
    {"id": 5, "pen_name": "Arlo Chen", "bio": "Nonbinary author of cozy mysteries and gentle horror. Lives with three cats.", "website": None, "verified": True, "ebook_count": 2},
    {"id": 6, "pen_name": "Nadia Okafor", "bio": "Nigerian-Canadian essayist and memoirist exploring diaspora and belonging.", "website": "https://nadiaokafor.ca", "verified": True, "ebook_count": 1},
    {"id": 7, "pen_name": "Jasper Wren", "bio": "Autistic author writing accessible fantasy with neurodivergent protagonists.", "website": None, "verified": True, "ebook_count": 2},
]

MOCK_EBOOKS = [
    {
        "id": 1, "title": "The Moss Grows Back", "author_id": 1, "author_pen_name": "Sage Holloway",
        "description": "A coming-of-age novel set in a small Oregon logging town where a young queer woman discovers her grandmother's hidden life through letters found in a moss-covered cabin.",
        "genre": "Literary Fiction", "subjects": ["LGBTQ+", "Family", "Rural Life", "Pacific Northwest"],
        "language": "en", "word_count": 78000, "content_rating": "pg",
        "content_warnings": [], "cover_url": None,
        "available_copies": 3, "total_copies": 5, "borrow_duration_days": 21,
        "average_rating": 4.6, "rating_count": 142, "total_borrows": 387,
        "featured": True, "lending_enabled": True,
        "isbn": "978-1-0000-0001-0", "published_date": "2025-03-15"
    },
    {
        "id": 2, "title": "Neon Pagoda", "author_id": 2, "author_pen_name": "Ren Takahashi",
        "description": "In a near-future Osaka, a rogue AI preservationist fights to save digital temples from corporate erasure. Cyberpunk meets Shinto mythology.",
        "genre": "Science Fiction", "subjects": ["Cyberpunk", "AI", "Japanese Culture", "Preservation"],
        "language": "en", "word_count": 92000, "content_rating": "r",
        "content_warnings": ["Violence", "Strong Language"],
        "cover_url": None,
        "available_copies": 1, "total_copies": 3, "borrow_duration_days": 14,
        "average_rating": 4.8, "rating_count": 234, "total_borrows": 612,
        "featured": True, "lending_enabled": True,
        "isbn": "978-1-0000-0002-7", "published_date": "2025-01-20"
    },
    {
        "id": 3, "title": "Salt and Ceiba", "author_id": 3, "author_pen_name": "Marisol Vega",
        "description": "Three generations of women in a coastal Dominican town navigate love, loss, and the ceiba tree that holds their family's magic.",
        "genre": "Magical Realism", "subjects": ["Family Saga", "Caribbean", "Magic", "Generational"],
        "language": "en", "word_count": 65000, "content_rating": "g",
        "content_warnings": [],
        "cover_url": None,
        "available_copies": 4, "total_copies": 5, "borrow_duration_days": 21,
        "average_rating": 4.5, "rating_count": 98, "total_borrows": 256,
        "featured": False, "lending_enabled": True,
        "isbn": "978-1-0000-0003-4", "published_date": "2025-06-01"
    },
    {
        "id": 4, "title": "The Quiet Floor", "author_id": 4, "author_pen_name": "Devon Marsh",
        "description": "A locked-room thriller set in a public library after hours. The reference librarian becomes the prime suspect when a rare book dealer is found dead in the stacks.",
        "genre": "Thriller", "subjects": ["Mystery", "Libraries", "Locked Room", "Suspense"],
        "language": "en", "word_count": 84000, "content_rating": "r",
        "content_warnings": ["Violence", "Death"],
        "cover_url": None,
        "available_copies": 0, "total_copies": 3, "borrow_duration_days": 14,
        "average_rating": 4.3, "rating_count": 312, "total_borrows": 845,
        "featured": True, "lending_enabled": True,
        "isbn": "978-1-0000-0004-1", "published_date": "2024-11-10"
    },
    {
        "id": 5, "title": "Lavender Milk", "author_id": 5, "author_pen_name": "Arlo Chen",
        "description": "A cozy mystery where a nonbinary tea shop owner in a sleepy Vermont town investigates when their award-winning lavender blend starts causing vivid shared dreams.",
        "genre": "Cozy Mystery", "subjects": ["Cozy", "Tea", "Small Town", "Dreams"],
        "language": "en", "word_count": 58000, "content_rating": "g",
        "content_warnings": [],
        "cover_url": None,
        "available_copies": 5, "total_copies": 5, "borrow_duration_days": 21,
        "average_rating": 4.7, "rating_count": 189, "total_borrows": 423,
        "featured": False, "lending_enabled": True,
        "isbn": "978-1-0000-0005-8", "published_date": "2025-04-22"
    },
    {
        "id": 6, "title": "Between Harbors", "author_id": 6, "author_pen_name": "Nadia Okafor",
        "description": "Essays on growing up between Lagos and Toronto, navigating code-switching, grief, and the immigrant experience of being from everywhere and nowhere.",
        "genre": "Memoir", "subjects": ["Immigration", "Identity", "Essays", "Diaspora"],
        "language": "en", "word_count": 52000, "content_rating": "pg",
        "content_warnings": [],
        "cover_url": None,
        "available_copies": 3, "total_copies": 4, "borrow_duration_days": 21,
        "average_rating": 4.4, "rating_count": 76, "total_borrows": 198,
        "featured": False, "lending_enabled": True,
        "isbn": "978-1-0000-0006-5", "published_date": "2025-07-14"
    },
    {
        "id": 7, "title": "The Cartographer's Daughter", "author_id": 7, "author_pen_name": "Jasper Wren",
        "description": "An autistic mapmaker in a fantasy realm discovers that the blank spaces on her maps aren't empty - they're doors. Accessible fantasy with a neurodivergent hero.",
        "genre": "Fantasy", "subjects": ["Neurodivergent", "Maps", "Adventure", "Accessible"],
        "language": "en", "word_count": 105000, "content_rating": "pg",
        "content_warnings": [],
        "cover_url": None,
        "available_copies": 2, "total_copies": 4, "borrow_duration_days": 21,
        "average_rating": 4.9, "rating_count": 267, "total_borrows": 534,
        "featured": True, "lending_enabled": True,
        "isbn": "978-1-0000-0007-2", "published_date": "2025-02-28"
    },
    {
        "id": 8, "title": "Foxglove Season", "author_id": 1, "author_pen_name": "Sage Holloway",
        "description": "Poetry collection exploring queerness, seasons, and the wild plants of the Pacific Northwest. Winner of the Lambda Literary Award.",
        "genre": "Poetry", "subjects": ["LGBTQ+", "Nature", "Poetry", "Pacific Northwest"],
        "language": "en", "word_count": 12000, "content_rating": "g",
        "content_warnings": [],
        "cover_url": None,
        "available_copies": 5, "total_copies": 5, "borrow_duration_days": 14,
        "average_rating": 4.8, "rating_count": 156, "total_borrows": 312,
        "featured": False, "lending_enabled": True,
        "isbn": "978-1-0000-0008-9", "published_date": "2024-09-01"
    },
    {
        "id": 9, "title": "Root System", "author_id": 2, "author_pen_name": "Ren Takahashi",
        "description": "A botanist on a generation ship discovers the plants are evolving faster than the humans. Hard sci-fi with a tender love story at its core.",
        "genre": "Science Fiction", "subjects": ["Space", "Botany", "Generation Ship", "Romance"],
        "language": "en", "word_count": 88000, "content_rating": "pg",
        "content_warnings": [],
        "cover_url": None,
        "available_copies": 3, "total_copies": 4, "borrow_duration_days": 14,
        "average_rating": 4.6, "rating_count": 145, "total_borrows": 378,
        "featured": False, "lending_enabled": True,
        "isbn": "978-1-0000-0009-6", "published_date": "2025-08-05"
    },
    {
        "id": 10, "title": "The Grief Lighthouse", "author_id": 5, "author_pen_name": "Arlo Chen",
        "description": "Gentle horror novella. A lighthouse keeper on a remote island begins receiving letters from the dead. Not scary - just achingly sad and beautiful.",
        "genre": "Horror", "subjects": ["Gentle Horror", "Grief", "Lighthouse", "Letters"],
        "language": "en", "word_count": 34000, "content_rating": "pg",
        "content_warnings": ["Death", "Grief"],
        "cover_url": None,
        "available_copies": 4, "total_copies": 5, "borrow_duration_days": 14,
        "average_rating": 4.7, "rating_count": 203, "total_borrows": 467,
        "featured": False, "lending_enabled": True,
        "isbn": "978-1-0000-0010-2", "published_date": "2025-05-12"
    },
    {
        "id": 11, "title": "River of Ink", "author_id": 3, "author_pen_name": "Marisol Vega",
        "description": "A tattoo artist in San Juan discovers her ink contains memories from the island's Taino ancestors. Magical realism meets cultural reclamation.",
        "genre": "Magical Realism", "subjects": ["Taino", "Puerto Rico", "Tattoo", "Cultural"],
        "language": "en", "word_count": 71000, "content_rating": "pg",
        "content_warnings": [],
        "cover_url": None,
        "available_copies": 2, "total_copies": 3, "borrow_duration_days": 21,
        "average_rating": 4.5, "rating_count": 87, "total_borrows": 213,
        "featured": False, "lending_enabled": True,
        "isbn": "978-1-0000-0011-9", "published_date": "2025-09-20"
    },
    {
        "id": 12, "title": "Deadbolt", "author_id": 4, "author_pen_name": "Devon Marsh",
        "description": "Sequel to The Quiet Floor. The librarian-detective investigates a series of thefts targeting special collections across the Eastern Seaboard.",
        "genre": "Thriller", "subjects": ["Mystery", "Libraries", "Heist", "Series"],
        "language": "en", "word_count": 91000, "content_rating": "r",
        "content_warnings": ["Violence"],
        "cover_url": None,
        "available_copies": 1, "total_copies": 3, "borrow_duration_days": 14,
        "average_rating": 4.2, "rating_count": 178, "total_borrows": 523,
        "featured": False, "lending_enabled": True,
        "isbn": "978-1-0000-0012-6", "published_date": "2025-10-01"
    },
    {
        "id": 13, "title": "Ember and Algorithm", "author_id": 7, "author_pen_name": "Jasper Wren",
        "description": "Sequel to The Cartographer's Daughter. The mapmaker must chart the digital realm where magic and code collide.",
        "genre": "Fantasy", "subjects": ["Neurodivergent", "Magic", "Technology", "Sequel"],
        "language": "en", "word_count": 112000, "content_rating": "pg",
        "content_warnings": [],
        "cover_url": None,
        "available_copies": 4, "total_copies": 5, "borrow_duration_days": 21,
        "average_rating": 4.8, "rating_count": 134, "total_borrows": 289,
        "featured": True, "lending_enabled": True,
        "isbn": "978-1-0000-0013-3", "published_date": "2026-01-15"
    },
    {
        "id": 14, "title": "Soft Machines", "author_id": 1, "author_pen_name": "Sage Holloway",
        "description": "Interconnected short stories about queer joy, mundane magic, and the tender machinery of everyday life in a small Pacific Northwest town.",
        "genre": "Literary Fiction", "subjects": ["LGBTQ+", "Short Stories", "Small Town", "Joy"],
        "language": "en", "word_count": 48000, "content_rating": "g",
        "content_warnings": [],
        "cover_url": None,
        "available_copies": 5, "total_copies": 5, "borrow_duration_days": 14,
        "average_rating": 4.4, "rating_count": 62, "total_borrows": 134,
        "featured": False, "lending_enabled": True,
        "isbn": "978-1-0000-0014-0", "published_date": "2026-02-10"
    },
]

MOCK_GENRES = [
    {"name": "Literary Fiction", "count": 2}, {"name": "Science Fiction", "count": 2},
    {"name": "Magical Realism", "count": 2}, {"name": "Thriller", "count": 2},
    {"name": "Cozy Mystery", "count": 1}, {"name": "Memoir", "count": 1},
    {"name": "Fantasy", "count": 2}, {"name": "Poetry", "count": 1},
    {"name": "Horror", "count": 1},
]

MOCK_COLLECTIONS = [
    {"id": 1, "name": "Staff Picks: Indie Gems", "description": "Our librarians' favorite indie ebooks this season.", "ebook_ids": [1, 2, 5, 7, 10], "created_at": "2025-12-01"},
    {"id": 2, "name": "Neurodivergent Voices", "description": "Stories by and about neurodivergent people.", "ebook_ids": [5, 7, 13], "created_at": "2025-11-15"},
    {"id": 3, "name": "Cozy Reads for Rainy Days", "description": "Perfect comfort reads for curling up with.", "ebook_ids": [3, 5, 8, 14], "created_at": "2026-01-10"},
]

# In-memory state for lending/holds
_checkouts: dict[str, list] = {}
_holds: dict[str, list] = {}
_hold_counter = 100
_access_counter = 200


class MetisLibMockClient:
    """Mock client returning realistic demo data without external API calls."""

    async def search_catalog(self, query: str | None = None, filters: dict | None = None, page: int = 1, per_page: int = 20, q: str | None = None, **kwargs) -> dict:
        query = query or q
        items = [e for e in MOCK_EBOOKS if e["lending_enabled"]]

        if filters:
            if "genre" in filters:
                items = [e for e in items if e["genre"].lower() == filters["genre"].lower()]
            if "content_rating" in filters:
                items = [e for e in items if e["content_rating"] == filters["content_rating"]]
            if "author_id" in filters:
                items = [e for e in items if e["author_id"] == int(filters["author_id"])]
            if filters.get("featured"):
                items = [e for e in items if e.get("featured")]

        if query:
            q = query.lower()
            items = [e for e in items if q in e["title"].lower() or q in e["description"].lower() or q in e["author_pen_name"].lower()]

        total = len(items)
        start = (page - 1) * per_page
        page_items = items[start:start + per_page]

        return {
            "items": page_items,
            "total": total,
            "page": page,
            "per_page": per_page,
            "pages": max(1, (total + per_page - 1) // per_page)
        }

    async def get_ebook(self, ebook_id: int) -> dict:
        for e in MOCK_EBOOKS:
            if e["id"] == ebook_id:
                return e
        raise MetisLibNotFound("Ebook not found", 404)

    async def get_author(self, author_id: int) -> dict:
        for a in MOCK_AUTHORS:
            if a["id"] == author_id:
                return a
        raise MetisLibNotFound("Author not found", 404)

    async def get_author_books(self, author_id: int, page: int = 1, per_page: int = 20) -> dict:
        items = [e for e in MOCK_EBOOKS if e["author_id"] == author_id]
        return {"items": items, "total": len(items), "page": page, "per_page": per_page, "pages": 1}

    async def get_featured(self) -> dict:
        return await self.search_catalog(filters={"featured": True}, per_page=10)

    async def get_trending(self, genre: str | None = None, period: str = "week", limit: int = 20) -> dict:
        items = list(MOCK_EBOOKS)
        if genre:
            items = [e for e in items if e["genre"].lower() == genre.lower()]
        items.sort(key=lambda e: e["total_borrows"], reverse=True)
        return {"items": items[:limit], "total": len(items[:limit]), "period": period}

    async def list_genres(self) -> list[dict]:
        return MOCK_GENRES

    async def get_collections(self, include_library: bool = True) -> dict:
        return {"items": MOCK_COLLECTIONS, "total": len(MOCK_COLLECTIONS)}

    async def get_collection(self, collection_id: int, page: int = 1, per_page: int = 20) -> dict:
        for c in MOCK_COLLECTIONS:
            if c["id"] == collection_id:
                ebook_ids = c["ebook_ids"]
                items = [e for e in MOCK_EBOOKS if e["id"] in ebook_ids]
                return {**c, "items": items, "total": len(items), "page": page, "per_page": per_page, "pages": 1}
        raise MetisLibNotFound("Collection not found", 404)

    async def checkout(self, ebook_id: int, patron_hash: str) -> dict:
        global _access_counter
        ebook = await self.get_ebook(ebook_id)
        if ebook["available_copies"] <= 0:
            from .metislib_errors import MetisLibValidationError
            raise MetisLibValidationError("No copies available", 400)
        _access_counter += 1
        now = datetime.now(timezone.utc)
        record = {
            "access_id": _access_counter,
            "ebook_id": ebook_id,
            "title": ebook["title"],
            "checked_out_at": now.isoformat(),
            "due_date": (now + timedelta(days=ebook["borrow_duration_days"])).isoformat(),
            "status": "active"
        }
        _checkouts.setdefault(patron_hash, []).append(record)
        return record

    async def return_ebook(self, access_id: int, patron_hash: str, rating: int | None = None) -> dict:
        for records in _checkouts.values():
            for r in records:
                if r["access_id"] == access_id:
                    r["status"] = "returned"
                    r["returned_at"] = datetime.now(timezone.utc).isoformat()
                    if rating:
                        r["rating"] = rating
                    return r
        raise MetisLibNotFound("Checkout not found", 404)

    async def get_download_url(self, access_id: int, patron_hash: str) -> dict:
        return {
            "access_id": access_id,
            "download_url": f"https://metislib.io/download/{access_id}/content.epub",
            "expires_at": (datetime.now(timezone.utc) + timedelta(hours=1)).isoformat(),
            "format": "epub"
        }

    async def get_patron_checkouts(self, patron_hash: str) -> list[dict]:
        return [r for r in _checkouts.get(patron_hash, []) if r["status"] == "active"]

    async def place_hold(self, ebook_id: int, patron_hash: str) -> dict:
        global _hold_counter
        ebook = await self.get_ebook(ebook_id)
        _hold_counter += 1
        record = {
            "hold_id": _hold_counter,
            "ebook_id": ebook_id,
            "title": ebook["title"],
            "placed_at": datetime.now(timezone.utc).isoformat(),
            "position": random.randint(1, 5),
            "status": "active"
        }
        _holds.setdefault(patron_hash, []).append(record)
        return record

    async def check_hold_status(self, hold_id: int, patron_hash: str) -> dict:
        for records in _holds.values():
            for h in records:
                if h["hold_id"] == hold_id:
                    return h
        raise MetisLibNotFound("Hold not found", 404)

    async def cancel_hold(self, hold_id: int, patron_hash: str) -> dict:
        for records in _holds.values():
            for h in records:
                if h["hold_id"] == hold_id:
                    h["status"] = "cancelled"
                    return h
        raise MetisLibNotFound("Hold not found", 404)

    async def create_vault_order(self, ebook_id: int, patron_hash: str) -> dict:
        ebook = await self.get_ebook(ebook_id)
        order_num = f"DAC-{datetime.now(timezone.utc).strftime('%Y%m%d')}-{random.randint(1000,9999)}"
        return {
            "order_number": order_num,
            "ebook_id": ebook_id,
            "title": ebook["title"],
            "status": "pending_payment",
            "amount": 20.00,
            "created_at": datetime.now(timezone.utc).isoformat()
        }

    async def get_patron_orders(self, patron_hash: str, page: int = 1, per_page: int = 20) -> dict:
        return {"items": [], "total": 0, "page": page, "per_page": per_page, "pages": 0}

    async def get_patron_cards(self, patron_hash: str, page: int = 1, per_page: int = 20) -> dict:
        return {"items": [], "total": 0, "page": page, "per_page": per_page, "pages": 0}

    async def get_pending_reviews(self, page: int = 1, per_page: int = 20) -> dict:
        return {"items": [], "total": 0, "page": page, "per_page": per_page, "pages": 0}

    async def review_submission(self, ebook_id: int, decision: str, notes: str = "") -> dict:
        return {"ebook_id": ebook_id, "decision": decision, "notes": notes, "reviewed_at": datetime.now(timezone.utc).isoformat()}

    async def get_marc_record(self, ebook_id: int, fmt: str = "json") -> dict:
        ebook = await self.get_ebook(ebook_id)
        return {
            "ebook_id": ebook_id,
            "format": fmt,
            "leader": "00000nam a2200000 a 4500",
            "fields": {
                "020": {"a": ebook.get("isbn", "")},
                "100": {"a": ebook["author_pen_name"]},
                "245": {"a": ebook["title"]},
                "520": {"a": ebook["description"][:200]},
                "655": {"a": ebook["genre"]},
            }
        }

    async def export_marc_batch(self, ebook_ids: list[int], fmt: str = "json") -> dict:
        records = []
        for eid in ebook_ids:
            try:
                records.append(await self.get_marc_record(eid, fmt))
            except MetisLibNotFound:
                pass
        return {"records": records, "total": len(records), "format": fmt}

    async def get_library_usage(self, days: int = 30) -> dict:
        return {
            "period_days": days,
            "total_checkouts": 1247,
            "unique_patrons": 342,
            "total_returns": 1189,
            "avg_borrow_days": 12.3,
            "top_genre": "Fantasy",
            "new_titles_added": 3
        }

    async def get_popular_ebooks(self, limit: int = 20) -> dict:
        items = sorted(MOCK_EBOOKS, key=lambda e: e["total_borrows"], reverse=True)[:limit]
        return {"items": items, "total": len(items)}

    async def close(self):
        pass
