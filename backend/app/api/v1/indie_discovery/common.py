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


# ============================================================================
# Response Models (inline for simplicity)
# ============================================================================

from pydantic import BaseModel, Field
from typing import List


class AuthorRegistrationInfoResponse(BaseModel):
    """Public registration info for prospective authors"""
    can_register: bool
    agreement_version: str
    tiers: List[dict] = Field(default_factory=list)
    benefits: List[str] = Field(default_factory=list)

    class Config:
        from_attributes = True


class RegistrationBookResponse(BaseModel):
    """Lightweight book for registration selection"""
    id: int
    title: str
    genre: Optional[str] = None
    status: str  # DRAFT, SUBMITTED, APPROVED, etc.
    submission_status: Optional[str] = None

    class Config:
        from_attributes = True


class BookDetailResponse(BaseModel):
    """Full book detail for public SEO page"""
    id: int
    slug: str
    title: str
    description: str
    cover_url: Optional[str] = None
    genre: Optional[str] = None
    subjects: List[str] = Field(default_factory=list)
    language: str
    word_count: Optional[int] = None
    isbn: Optional[str] = None
    publication_year: Optional[int] = None
    content_rating: ContentRating
    content_warnings: List[str] = Field(default_factory=list)

    # Author info
    author_id: int
    author_pen_name: str
    author_bio: Optional[str] = None
    author_profile_image: Optional[str] = None
    author_verified: bool

    # Availability
    available_copies: int
    total_copies: int
    borrow_duration_days: int

    # Stats
    average_rating: Optional[float] = None
    rating_count: int
    total_borrows: int

    # SEO metadata
    created_at: datetime

    class Config:
        from_attributes = True


class AuthorProfileResponse(BaseModel):
    """Full author profile for public page"""
    id: int
    slug: str
    pen_name: str
    bio: Optional[str] = None
    profile_image_url: Optional[str] = None
    website_url: Optional[str] = None
    goodreads_url: Optional[str] = None
    amazon_author_url: Optional[str] = None
    verified: bool
    approved_books: int
    total_borrows: int
    follower_count: int
    joined_at: datetime

    class Config:
        from_attributes = True


class BookCardResponse(BaseModel):
    """Compact book card for lists"""
    id: int
    slug: str
    title: str
    description: str
    cover_url: Optional[str] = None
    genre: Optional[str] = None
    content_rating: ContentRating
    author_id: int
    author_pen_name: str
    available_copies: int
    total_copies: int
    average_rating: Optional[float] = None
    rating_count: int
    total_borrows: int


class DiscoveryPageResponse(BaseModel):
    """Discovery landing page data"""
    featured: List[BookCardResponse]
    trending: List[BookCardResponse]
    new_arrivals: List[BookCardResponse]
    staff_picks: List[BookCardResponse]
    popular_genres: List[dict]
    total_books: int
    total_authors: int


class GenrePageResponse(BaseModel):
    """Genre page with books and metadata"""
    genre: str
    description: Optional[str] = None
    books: List[BookCardResponse]
    total: int
    page: int
    per_page: int
    pages: int
    related_genres: List[str]


class CollectionResponse(BaseModel):
    """Public collection"""
    id: int
    slug: str
    title: str
    description: Optional[str] = None
    cover_url: Optional[str] = None
    curator_name: str
    book_count: int
    books: List[BookCardResponse]
    created_at: datetime


# ============================================================================
# Helper Functions
# ============================================================================

def generate_slug(title: str, id: int) -> str:
    """Generate a URL-friendly slug from title and ID"""
    import re
    # Convert to lowercase and replace spaces/special chars with hyphens
    slug = re.sub(r'[^a-z0-9]+', '-', title.lower())
    # Remove leading/trailing hyphens
    slug = slug.strip('-')
    # Truncate to reasonable length
    slug = slug[:50]
    # Append ID for uniqueness
    return f"{slug}-{id}"


def parse_slug_id(slug: str) -> int:
    """Extract ID from slug (format: title-slug-123)"""
    try:
        return int(slug.split('-')[-1])
    except (ValueError, IndexError):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invalid slug format")


async def get_approved_ebook(db: AsyncSession, ebook_id: int) -> IndieEbook:
    """Get an approved, lending-enabled ebook"""
    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(
            IndieEbook.id == ebook_id,
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
            IndieEbook.lending_enabled == True
        )
    )
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found")
    return ebook


async def get_verified_author(db: AsyncSession, author_id: int) -> IndieAuthor:
    """Get a verified author"""
    result = await db.execute(
        select(IndieAuthor).where(
            IndieAuthor.id == author_id,
            IndieAuthor.verification_status == AuthorVerificationStatus.VERIFIED
        )
    )
    author = result.scalar_one_or_none()
    if not author:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Author not found")
    return author


def ebook_to_card(ebook: IndieEbook) -> BookCardResponse:
    """Convert ebook model to card response"""
    return BookCardResponse(
        id=ebook.id,
        slug=generate_slug(ebook.title, ebook.id),
        title=ebook.title,
        description=ebook.description[:200] + "..." if len(ebook.description) > 200 else ebook.description,
        cover_url=ebook.cover_url,
        genre=ebook.genre,
        content_rating=ebook.content_rating,
        author_id=ebook.author_id,
        author_pen_name=ebook.author.pen_name if ebook.author else "Unknown",
        available_copies=ebook.available_copies,
        total_copies=ebook.total_copies,
        average_rating=ebook.average_rating,
        rating_count=ebook.rating_count,
        total_borrows=ebook.total_borrows
    )


