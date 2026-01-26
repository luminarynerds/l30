"""
Indie Author Public Catalog API Endpoints

Provides endpoints for:
- Public catalog browsing
- Ebook details for patrons
"""
import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func, or_, and_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ...core.database import get_db
from ...models.indie_author import (
    IndieAuthor, IndieEbook,
    AuthorVerificationStatus, EbookSubmissionStatus, ContentRating
)
from ...schemas.indie_author import (
    IndieAuthorPublicResponse, IndieEbookPublicResponse, IndieEbookListResponse
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie", tags=["indie-catalog"])


# ============================================================================
# Public Catalog Endpoints
# ============================================================================

@router.get("/catalog", response_model=IndieEbookListResponse)
async def browse_indie_catalog(
    q: Optional[str] = Query(None, max_length=200),
    genre: Optional[str] = Query(None, max_length=100),
    content_rating: Optional[ContentRating] = None,
    author_id: Optional[int] = None,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db)
):
    """Browse the indie ebook catalog."""
    # Base query - only approved, lending-enabled books
    base_filter = and_(
        IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
        IndieEbook.lending_enabled == True
    )

    query = (
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(base_filter)
    )
    count_query = select(func.count(IndieEbook.id)).where(base_filter)

    # Apply filters
    if q:
        search_filter = or_(
            IndieEbook.title.ilike(f"%{q}%"),
            IndieEbook.description.ilike(f"%{q}%")
        )
        query = query.where(search_filter)
        count_query = count_query.where(search_filter)

    if genre:
        query = query.where(IndieEbook.genre == genre)
        count_query = count_query.where(IndieEbook.genre == genre)

    if content_rating:
        query = query.where(IndieEbook.content_rating == content_rating)
        count_query = count_query.where(IndieEbook.content_rating == content_rating)

    if author_id:
        query = query.where(IndieEbook.author_id == author_id)
        count_query = count_query.where(IndieEbook.author_id == author_id)

    # Get total
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Pagination
    query = (
        query
        .order_by(IndieEbook.total_borrows.desc(), IndieEbook.created_at.desc())
        .offset((page - 1) * per_page)
        .limit(per_page)
    )

    result = await db.execute(query)
    ebooks = result.scalars().all()

    items = [
        IndieEbookPublicResponse(
            id=e.id,
            title=e.title,
            description=e.description,
            cover_url=e.cover_url,
            genre=e.genre,
            subjects=e.subjects or [],
            language=e.language,
            word_count=e.word_count,
            content_rating=e.content_rating,
            content_warnings=e.content_warnings or [],
            author_id=e.author_id,
            author_pen_name=e.author.pen_name,
            available_copies=e.available_copies,
            total_copies=e.total_copies,
            borrow_duration_days=e.borrow_duration_days,
            average_rating=e.average_rating,
            rating_count=e.rating_count,
            total_borrows=e.total_borrows
        )
        for e in ebooks
    ]

    return IndieEbookListResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
        pages=(total + per_page - 1) // per_page
    )


@router.get("/catalog/{ebook_id}", response_model=IndieEbookPublicResponse)
async def get_catalog_ebook(
    ebook_id: int,
    db: AsyncSession = Depends(get_db)
):
    """Get details of a specific ebook in the catalog."""
    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(
            IndieEbook.id == ebook_id,
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED
        )
    )
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail="Ebook not found")

    return IndieEbookPublicResponse(
        id=ebook.id,
        title=ebook.title,
        description=ebook.description,
        cover_url=ebook.cover_url,
        genre=ebook.genre,
        subjects=ebook.subjects or [],
        language=ebook.language,
        word_count=ebook.word_count,
        content_rating=ebook.content_rating,
        content_warnings=ebook.content_warnings or [],
        author_id=ebook.author_id,
        author_pen_name=ebook.author.pen_name,
        available_copies=ebook.available_copies,
        total_copies=ebook.total_copies,
        borrow_duration_days=ebook.borrow_duration_days,
        average_rating=ebook.average_rating,
        rating_count=ebook.rating_count,
        total_borrows=ebook.total_borrows
    )


@router.get("/authors/{author_id}", response_model=IndieAuthorPublicResponse)
async def get_author_public_profile(
    author_id: int,
    db: AsyncSession = Depends(get_db)
):
    """Get public profile of an author."""
    result = await db.execute(
        select(IndieAuthor).where(
            IndieAuthor.id == author_id,
            IndieAuthor.verification_status == AuthorVerificationStatus.VERIFIED
        )
    )
    author = result.scalar_one_or_none()
    if not author:
        raise HTTPException(status_code=404, detail="Author not found")

    return author
