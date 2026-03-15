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

@router.get("/author/{slug}", response_model=AuthorProfileResponse)
async def get_author_profile(
    slug: str,
    db: AsyncSession = Depends(get_db)
):
    """
    Get full author profile for SEO-friendly public page.

    The slug format is: pen-name-{id}
    Example: /indie/public/author/jane-doe-456
    """
    author_id = parse_slug_id(slug)

    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        try:
            return await client.get_author(author_id)
        except MetisLibNotFound:
            raise HTTPException(status_code=404, detail="Author not found")
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail="Indie ebook service temporarily unavailable")
        except MetisLibError as e:
            raise HTTPException(status_code=502, detail=str(e))

    # --- Local DB fallback ---
    author = await get_verified_author(db, author_id)

    return AuthorProfileResponse(
        id=author.id,
        slug=generate_slug(author.pen_name, author.id),
        pen_name=author.pen_name,
        bio=author.bio,
        profile_image_url=author.profile_image_url,
        website_url=author.website_url,
        goodreads_url=author.goodreads_url,
        amazon_author_url=author.amazon_author_url,
        verified=True,
        approved_books=author.approved_books,
        total_borrows=author.total_borrows,
        follower_count=getattr(author, 'follower_count', 0),
        joined_at=author.created_at
    )


@router.get("/author/{slug}/books", response_model=List[BookCardResponse])
async def get_author_books(
    slug: str,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db)
):
    """Get all public books by an author"""
    author_id = parse_slug_id(slug)

    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        try:
            return await client.get_author_books(author_id, page=page, per_page=per_page)
        except MetisLibNotFound:
            raise HTTPException(status_code=404, detail="Author not found")
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail="Indie ebook service temporarily unavailable")
        except MetisLibError as e:
            raise HTTPException(status_code=502, detail=str(e))

    # --- Local DB fallback ---
    await get_verified_author(db, author_id)

    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(
            IndieEbook.author_id == author_id,
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
            IndieEbook.lending_enabled == True
        )
        .order_by(desc(IndieEbook.created_at))
        .offset((page - 1) * per_page)
        .limit(per_page)
    )
    ebooks = result.scalars().all()
    return [ebook_to_card(e) for e in ebooks]


