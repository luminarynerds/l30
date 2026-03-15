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

@router.get("/book/{slug}", response_model=BookDetailResponse)
async def get_book_detail(
    slug: str,
    db: AsyncSession = Depends(get_db)
):
    """
    Get full book details for SEO-friendly public page.

    The slug format is: title-slug-{id}
    Example: /indie/public/book/the-great-adventure-123
    """
    ebook_id = parse_slug_id(slug)
    ebook = await get_approved_ebook(db, ebook_id)

    return BookDetailResponse(
        id=ebook.id,
        slug=generate_slug(ebook.title, ebook.id),
        title=ebook.title,
        description=ebook.description,
        cover_url=ebook.cover_url,
        genre=ebook.genre,
        subjects=ebook.subjects or [],
        language=ebook.language,
        word_count=ebook.word_count,
        isbn=ebook.isbn,
        publication_year=ebook.publication_year,
        content_rating=ebook.content_rating,
        content_warnings=ebook.content_warnings or [],
        author_id=ebook.author_id,
        author_pen_name=ebook.author.pen_name,
        author_bio=ebook.author.bio,
        author_profile_image=ebook.author.profile_image_url,
        author_verified=ebook.author.verification_status == AuthorVerificationStatus.VERIFIED,
        available_copies=ebook.available_copies,
        total_copies=ebook.total_copies,
        borrow_duration_days=ebook.borrow_duration_days,
        average_rating=ebook.average_rating,
        rating_count=ebook.rating_count,
        total_borrows=ebook.total_borrows,
        created_at=ebook.created_at
    )


@router.get("/book/{slug}/recommendations", response_model=List[BookCardResponse])
async def get_book_recommendations(
    slug: str,
    limit: int = Query(6, ge=1, le=20),
    db: AsyncSession = Depends(get_db)
):
    """Get recommended similar books"""
    ebook_id = parse_slug_id(slug)
    ebook = await get_approved_ebook(db, ebook_id)

    # Find similar books by genre and subjects
    base_filter = and_(
        IndieEbook.id != ebook_id,
        IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
        IndieEbook.lending_enabled == True
    )

    # Prioritize same genre
    if ebook.genre:
        result = await db.execute(
            select(IndieEbook)
            .options(selectinload(IndieEbook.author))
            .where(base_filter, IndieEbook.genre == ebook.genre)
            .order_by(desc(IndieEbook.total_borrows))
            .limit(limit)
        )
    else:
        result = await db.execute(
            select(IndieEbook)
            .options(selectinload(IndieEbook.author))
            .where(base_filter)
            .order_by(desc(IndieEbook.total_borrows))
            .limit(limit)
        )

    recommendations = result.scalars().all()
    return [ebook_to_card(e) for e in recommendations]


