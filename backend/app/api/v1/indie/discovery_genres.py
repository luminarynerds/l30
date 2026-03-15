import logging
from datetime import datetime, timedelta
from typing import Optional
from xml.etree import ElementTree as ET

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from fastapi.responses import HTMLResponse
from sqlalchemy import select, func, or_, and_, desc
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.config import get_settings
from ....core.database import get_db
from ....models.indie_author import *
from ....services.metislib_client import get_metislib_client
from ....services.metislib_errors import MetisLibError, MetisLibNotFound, MetisLibUnavailable
from app.core.datetime_utils import utc_now

logger = logging.getLogger(__name__)
settings = get_settings()

router = APIRouter()

from .discovery_common import *

# ============================================================================

GENRE_DESCRIPTIONS = {
    "Fiction": "Stories born from imagination - novels, short stories, and literary works",
    "Non-Fiction": "True stories, essays, and factual accounts from local voices",
    "Mystery": "Whodunits and detective stories to keep you guessing",
    "Romance": "Love stories from the heart of our community",
    "Science Fiction": "Futures imagined by local dreamers",
    "Fantasy": "Magical worlds and epic adventures",
    "Thriller": "Edge-of-your-seat suspense and action",
    "Horror": "Tales to keep you up at night",
    "Historical": "The past brought to life through fiction",
    "Biography": "Real lives, real stories from our neighbors",
    "Self-Help": "Guidance and wisdom from local experts",
    "Poetry": "Verses and rhythms from community poets",
    "Local History": "Stories of our town and region",
}

RELATED_GENRES = {
    "Fiction": ["Literary Fiction", "Short Stories", "Contemporary"],
    "Mystery": ["Thriller", "Crime", "Detective"],
    "Romance": ["Contemporary Romance", "Historical Romance", "Romantic Comedy"],
    "Science Fiction": ["Fantasy", "Dystopian", "Space Opera"],
    "Fantasy": ["Science Fiction", "Urban Fantasy", "Epic Fantasy"],
    "Thriller": ["Mystery", "Suspense", "Crime"],
    "Horror": ["Thriller", "Supernatural", "Dark Fiction"],
    "Historical": ["Historical Fiction", "Biography", "Local History"],
}


@router.get("/genre/{genre}", response_model=GenrePageResponse)
async def get_genre_page(
    genre: str,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    sort: str = Query("popular", pattern="^(popular|new|rating)$"),
    db: AsyncSession = Depends(get_db)
):
    """
    Get books by genre for SEO-friendly genre pages.

    Example: /indie/public/genre/romance
    """
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        try:
            result = await client.search_catalog(filters={"genre": genre}, page=page, per_page=per_page)
            items = result.get("items", [])
            total = result.get("total", len(items))
            return {
                "genre": genre,
                "description": GENRE_DESCRIPTIONS.get(genre),
                "books": items,
                "total": total,
                "page": page,
                "per_page": per_page,
                "pages": (total + per_page - 1) // per_page if total > 0 else 0,
                "related_genres": RELATED_GENRES.get(genre, [])
            }
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail="Indie ebook service temporarily unavailable")
        except MetisLibError as e:
            raise HTTPException(status_code=502, detail=str(e))

    # --- Local DB fallback ---
    base_filter = and_(
        IndieEbook.genre.ilike(f"%{genre}%"),
        IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
        IndieEbook.lending_enabled == True
    )

    # Determine sort order
    if sort == "new":
        order = desc(IndieEbook.created_at)
    elif sort == "rating":
        order = desc(IndieEbook.average_rating)
    else:  # popular
        order = desc(IndieEbook.total_borrows)

    # Get total count
    count_result = await db.execute(
        select(func.count(IndieEbook.id)).where(base_filter)
    )
    total = count_result.scalar() or 0

    # Get books
    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(base_filter)
        .order_by(order)
        .offset((page - 1) * per_page)
        .limit(per_page)
    )
    ebooks = result.scalars().all()

    return GenrePageResponse(
        genre=genre,
        description=GENRE_DESCRIPTIONS.get(genre),
        books=[ebook_to_card(e) for e in ebooks],
        total=total,
        page=page,
        per_page=per_page,
        pages=(total + per_page - 1) // per_page if total > 0 else 0,
        related_genres=RELATED_GENRES.get(genre, [])
    )


@router.get("/genres", response_model=List[dict])
async def list_genres(
    db: AsyncSession = Depends(get_db)
):
    """List all genres with book counts"""
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        try:
            return await client.list_genres()
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail="Indie ebook service temporarily unavailable")
        except MetisLibError as e:
            raise HTTPException(status_code=502, detail=str(e))

    # --- Local DB fallback ---
    base_filter = and_(
        IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
        IndieEbook.lending_enabled == True
    )

    result = await db.execute(
        select(IndieEbook.genre, func.count(IndieEbook.id).label('count'))
        .where(base_filter, IndieEbook.genre.isnot(None))
        .group_by(IndieEbook.genre)
        .order_by(desc('count'))
    )

    return [
        {
            "name": row.genre,
            "slug": row.genre.lower().replace(' ', '-'),
            "count": row.count,
            "description": GENRE_DESCRIPTIONS.get(row.genre)
        }
        for row in result.all()
    ]


