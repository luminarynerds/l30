# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
import json
from typing import Optional

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.indie_ebook_borrow import IndieEbook

router = APIRouter(prefix="/indie/catalog", tags=["indie-catalog"])


class IndieCatalogItem(BaseModel):
    # id is the L30 IndieEbook PK -- this is what all lending endpoints expect.
    # Do NOT substitute metislib_ebook_id here; they collide ~1:1 with open-access
    # catalog ids and caused the prior Borrow bug (landed the wrong Gutenberg title).
    id: int
    title: str
    author_pen_name: str
    description: Optional[str]
    cover_url: Optional[str]
    genre: Optional[str]
    language: str
    content_warnings: list[str]
    available_copies: int
    total_copies: int
    publication_year: Optional[int]

    class Config:
        from_attributes = True


class IndieCatalogPage(BaseModel):
    items: list[IndieCatalogItem]
    total: int
    page: int
    per_page: int
    pages: int


def _parse_warnings(raw: Optional[str]) -> list[str]:
    if not raw:
        return []
    try:
        parsed = json.loads(raw)
        return parsed if isinstance(parsed, list) else []
    except (json.JSONDecodeError, TypeError):
        return []


@router.get("", response_model=IndieCatalogPage)
async def browse_owned_catalog(
    q: Optional[str] = Query(None, max_length=200),
    genre: Optional[str] = Query(None, max_length=100),
    language: Optional[str] = Query(None, max_length=16),
    sort: str = Query("title", pattern="^(title|newest|available)$"),
    page: int = Query(1, ge=1),
    per_page: int = Query(24, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    # Returns only rows with a title and at least one owned copy.
    # Rows without a title are import artifacts from Phase 1 that
    # never completed (no usable data) -- exclude them.
    stmt = select(IndieEbook).where(
        IndieEbook.title.is_not(None),
        IndieEbook.copies_owned > 0,
    )

    if q:
        pattern = f"%{q}%"
        stmt = stmt.where(
            or_(
                IndieEbook.title.ilike(pattern),
                IndieEbook.author_pen_name.ilike(pattern),
                IndieEbook.description.ilike(pattern),
            )
        )

    if genre:
        stmt = stmt.where(IndieEbook.genre.ilike(f"%{genre}%"))

    if language:
        stmt = stmt.where(IndieEbook.language == language)

    count_stmt = select(func.count()).select_from(stmt.subquery())
    total = (await db.execute(count_stmt)).scalar() or 0

    if sort == "newest":
        stmt = stmt.order_by(IndieEbook.imported_at.desc().nullslast(), IndieEbook.id.desc())
    elif sort == "available":
        stmt = stmt.order_by(IndieEbook.copies_available.desc(), IndieEbook.title.asc())
    else:
        stmt = stmt.order_by(IndieEbook.title.asc())

    stmt = stmt.offset((page - 1) * per_page).limit(per_page)
    rows = (await db.execute(stmt)).scalars().all()

    items = [
        IndieCatalogItem(
            id=row.id,
            title=row.title or "",
            author_pen_name=row.author_pen_name or "",
            description=row.description,
            cover_url=row.cover_url,
            genre=row.genre,
            language=row.language or "en",
            content_warnings=_parse_warnings(row.content_warnings),
            available_copies=row.copies_available,
            total_copies=row.copies_owned,
            publication_year=row.publication_year,
        )
        for row in rows
    ]

    return IndieCatalogPage(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
        pages=max(1, -(-total // per_page)),
    )
