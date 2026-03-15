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

@router.get("/discover", response_model=DiscoveryPageResponse)
async def get_discovery_page(
    db: AsyncSession = Depends(get_db)
):
    """
    Get discovery landing page data with featured, trending, and new arrivals.

    This is the main entry point for public discovery.
    """
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        try:
            import asyncio
            featured_task = client.get_featured()
            trending_task = client.get_trending(limit=8)
            genres_task = client.list_genres()
            featured_data, trending_data, genres_data = await asyncio.gather(
                featured_task, trending_task, genres_task
            )
            new_data = await client.search_catalog(per_page=8)
            return {
                "featured": featured_data.get("items", []) if isinstance(featured_data, dict) else featured_data,
                "trending": trending_data.get("items", []) if isinstance(trending_data, dict) else trending_data,
                "new_arrivals": new_data.get("items", []) if isinstance(new_data, dict) else new_data,
                "staff_picks": [],
                "popular_genres": genres_data if isinstance(genres_data, list) else genres_data.get("items", []),
                "total_books": new_data.get("total", 0) if isinstance(new_data, dict) else 0,
                "total_authors": 0
            }
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail="Indie ebook service temporarily unavailable")
        except MetisLibError as e:
            raise HTTPException(status_code=502, detail=str(e))

    # --- Local DB fallback ---
    base_filter = and_(
        IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
        IndieEbook.lending_enabled == True
    )

    # Featured (highest rated with minimum borrows)
    featured_result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(base_filter, IndieEbook.rating_count >= 3)
        .order_by(desc(IndieEbook.average_rating), desc(IndieEbook.total_borrows))
        .limit(6)
    )
    featured = featured_result.scalars().all()

    # Trending (most borrows in recent period)
    trending_result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(base_filter)
        .order_by(desc(IndieEbook.total_borrows))
        .limit(8)
    )
    trending = trending_result.scalars().all()

    # New arrivals (recently approved)
    new_result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(base_filter)
        .order_by(desc(IndieEbook.created_at))
        .limit(8)
    )
    new_arrivals = new_result.scalars().all()

    # Staff picks (featured flag or high quality score)
    staff_result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(
            base_filter,
            IndieEbook.ai_quality_score >= 85
        )
        .order_by(desc(IndieEbook.average_rating))
        .limit(6)
    )
    staff_picks = staff_result.scalars().all()

    # Popular genres with counts
    genre_result = await db.execute(
        select(IndieEbook.genre, func.count(IndieEbook.id).label('count'))
        .where(base_filter, IndieEbook.genre.isnot(None))
        .group_by(IndieEbook.genre)
        .order_by(desc('count'))
        .limit(10)
    )
    popular_genres = [
        {"name": row.genre, "count": row.count}
        for row in genre_result.all()
    ]

    # Total counts
    total_books_result = await db.execute(
        select(func.count(IndieEbook.id)).where(base_filter)
    )
    total_books = total_books_result.scalar() or 0

    total_authors_result = await db.execute(
        select(func.count(IndieAuthor.id)).where(
            IndieAuthor.verification_status == AuthorVerificationStatus.VERIFIED
        )
    )
    total_authors = total_authors_result.scalar() or 0

    return DiscoveryPageResponse(
        featured=[ebook_to_card(e) for e in featured],
        trending=[ebook_to_card(e) for e in trending],
        new_arrivals=[ebook_to_card(e) for e in new_arrivals],
        staff_picks=[ebook_to_card(e) for e in staff_picks],
        popular_genres=popular_genres,
        total_books=total_books,
        total_authors=total_authors
    )


