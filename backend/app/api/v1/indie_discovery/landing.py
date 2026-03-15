import logging
from datetime import datetime, timedelta
from typing import List, Optional
from xml.etree import ElementTree as ET
from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from fastapi.responses import HTMLResponse
from pydantic import BaseModel, Field
from sqlalchemy import select, func, or_, and_, desc
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from ....core.database import get_db
from ....models.indie_author import *
from app.core.datetime_utils import utc_now
from ..auth import get_current_user, get_current_user_optional

logger = logging.getLogger(__name__)
router = APIRouter()

from .common import *

# ============================================================================

@router.get("/discover", response_model=DiscoveryPageResponse)
async def get_discovery_page(
    db: AsyncSession = Depends(get_db)
):
    """
    Get discovery landing page data with featured, trending, and new arrivals.

    This is the main entry point for public discovery.
    """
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


