# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Read the L30-owned indie catalog (``indie_ebooks`` + ``indie_ebook_borrows``).

Phase 2: emit item dicts in the SAME shape the MetisLib ``/catalog`` proxy
returned, so the patron-facing endpoints can swap from proxy to owned data
without changing their response contracts. Derived fields (average_rating,
rating_count, total_borrows, available_copies) are computed from the local
borrow table; everything else comes off the owned ``indie_ebooks`` row.
"""
import json

from sqlalchemy import case, func, or_, select

from app.models.indie_ebook_borrow import BorrowStatus, IndieEbook, IndieEbookBorrow

DEFAULT_BORROW_DAYS = 21
DEFAULT_PRICE = 10.00


def indie_row_to_item(row, *, average_rating=None, rating_count=0, total_borrows=0, available_copies=None):
    """Map an owned ``IndieEbook`` row to the catalog item contract."""
    avail = available_copies if available_copies is not None else (row.copies_available or 0)
    created = row.source_updated_at or row.imported_at
    return {
        "id": row.metislib_ebook_id,
        "indie_ebook_id": row.id,
        "title": row.title,
        "author": row.author_pen_name,
        "author_pen_name": row.author_pen_name,
        "description": row.description,
        "isbn": row.isbn,
        "cover_url": row.cover_url,
        "source_type": "indie",
        "entry_type": "indie_ebook",
        "format": (row.file_format or "epub").upper(),
        "language": row.language,
        "genre": row.genre,
        "subjects": json.loads(row.subjects) if row.subjects else [],
        "content_warnings": json.loads(row.content_warnings) if row.content_warnings else [],
        "content_rating": row.content_rating or "g",
        "publication_year": row.publication_year,
        "word_count": row.word_count,
        "page_count": row.page_count,
        "author_id": row.author_id,
        "purchase_url": None,
        "price_per_copy": float(row.price_per_copy) if row.price_per_copy is not None else DEFAULT_PRICE,
        "total_copies": row.copies_owned or 0,
        "available_copies": avail,
        "copies_owned": row.copies_owned or 0,
        "copies_available": avail,
        "borrow_duration_days": DEFAULT_BORROW_DAYS,
        "average_rating": average_rating,
        "rating_count": rating_count,
        "total_ratings": rating_count,
        "total_borrows": total_borrows,
        "created_at": created.isoformat() if created else None,
    }


def _sort_items(items, sort):
    if sort == "newest":
        items.sort(key=lambda x: x.get("created_at") or "", reverse=True)
    elif sort == "popular":
        items.sort(key=lambda x: x.get("total_borrows", 0), reverse=True)
    elif sort == "rating":
        items.sort(key=lambda x: x.get("average_rating") or 0, reverse=True)
    elif sort == "title":
        items.sort(key=lambda x: (x.get("title") or "").lower())
    return items


class IndieCatalogService:
    """Owned indie catalog reads. Contract-compatible with the old proxy."""

    def __init__(self, db):
        self.db = db

    async def _derived(self, ebook_ids):
        """Per-ebook {average_rating, rating_count, total_borrows, active} from borrows."""
        if not ebook_ids:
            return {}
        rows = (
            await self.db.execute(
                select(
                    IndieEbookBorrow.ebook_id,
                    func.avg(IndieEbookBorrow.rating),
                    func.count(IndieEbookBorrow.rating),
                    func.count(IndieEbookBorrow.id),
                    func.sum(case((IndieEbookBorrow.status == BorrowStatus.active, 1), else_=0)),
                )
                .where(IndieEbookBorrow.ebook_id.in_(ebook_ids))
                .group_by(IndieEbookBorrow.ebook_id)
            )
        ).all()
        out = {}
        for ebook_id, avg, rcount, total, active in rows:
            out[ebook_id] = {
                "average_rating": round(float(avg), 1) if avg is not None else None,
                "rating_count": int(rcount or 0),
                "total_borrows": int(total or 0),
                "active": int(active or 0),
            }
        return out

    def _item(self, row, derived):
        d = derived.get(row.id, {})
        owned = row.copies_owned or 0
        active = d.get("active", 0)
        return indie_row_to_item(
            row,
            average_rating=d.get("average_rating"),
            rating_count=d.get("rating_count", 0),
            total_borrows=d.get("total_borrows", 0),
            available_copies=max(0, owned - active),
        )

    async def _all_rows(self, q=None, genre=None):
        stmt = select(IndieEbook).where(IndieEbook.title.isnot(None))
        if q and q.strip():
            like = f"%{q.strip()}%"
            stmt = stmt.where(
                or_(
                    IndieEbook.title.ilike(like),
                    IndieEbook.author_pen_name.ilike(like),
                    IndieEbook.description.ilike(like),
                )
            )
        if genre:
            stmt = stmt.where(IndieEbook.genre == genre)
        return (await self.db.execute(stmt)).scalars().all()

    async def browse(self, *, q=None, filters=None, sort=None, page=1, per_page=20, exclude_warnings=None):
        filters = filters or {}
        rows = await self._all_rows(q=q, genre=filters.get("genre"))
        derived = await self._derived([r.id for r in rows])
        items = [self._item(r, derived) for r in rows]
        excl = {w.strip().lower() for w in (exclude_warnings or []) if w and w.strip()}
        if excl:
            items = [it for it in items if not (excl & {str(w).lower() for w in it["content_warnings"]})]
        items = _sort_items(items, sort or filters.get("sort"))
        total = len(items)
        start = (page - 1) * per_page
        page_items = items[start:start + per_page]
        pages = max(1, (total + per_page - 1) // per_page) if total else 1
        return {"items": page_items, "total": total, "page": page, "per_page": per_page, "pages": pages}

    async def get_detail(self, metislib_ebook_id):
        row = (
            await self.db.execute(
                select(IndieEbook).where(IndieEbook.metislib_ebook_id == metislib_ebook_id)
            )
        ).scalar_one_or_none()
        if row is None:
            return None
        derived = await self._derived([row.id])
        return self._item(row, derived)

    async def by_ids(self, metislib_ebook_ids):
        """Hydrate items for a list of metislib_ebook_ids, preserving order."""
        ids = [i for i in (metislib_ebook_ids or []) if i is not None]
        if not ids:
            return []
        rows = (
            await self.db.execute(
                select(IndieEbook).where(IndieEbook.metislib_ebook_id.in_(ids))
            )
        ).scalars().all()
        derived = await self._derived([r.id for r in rows])
        by_ml = {r.metislib_ebook_id: self._item(r, derived) for r in rows}
        return [by_ml[mid] for mid in ids if mid in by_ml]

    async def genres(self):
        rows = (
            await self.db.execute(
                select(IndieEbook.genre, func.count(IndieEbook.id))
                .where(IndieEbook.title.isnot(None), IndieEbook.genre.isnot(None))
                .group_by(IndieEbook.genre)
                .order_by(func.count(IndieEbook.id).desc())
            )
        ).all()
        return [{"genre": g, "count": int(c)} for g, c in rows]
