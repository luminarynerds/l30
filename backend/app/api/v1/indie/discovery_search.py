"""
Indie Author Discovery - Search & Browse Endpoints

Provides public discovery endpoints for searching and browsing indie ebooks.
Includes book details, genre pages, collections, feeds, and sitemaps.

Supports MetisLib platform backend (when metislib_enabled=True)
with automatic fallback to local database queries.
"""

import logging
from datetime import datetime
from typing import List, Optional
from xml.etree import ElementTree as ET

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from fastapi.responses import HTMLResponse
from pydantic import BaseModel, Field
from sqlalchemy import select, func, or_, and_, desc
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.config import get_settings
from ....core.database import get_db
from ....models.indie_author import (
    IndieAuthor, IndieEbook,
    AuthorVerificationStatus, EbookSubmissionStatus, ContentRating
)
from ....services.metislib_client import get_metislib_client
from ....services.metislib_errors import MetisLibError, MetisLibNotFound, MetisLibUnavailable

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/public", tags=["indie-discovery"])


# ============================================================================
# Response Models
# ============================================================================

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
    author_id: int
    author_pen_name: str
    author_bio: Optional[str] = None
    author_profile_image: Optional[str] = None
    author_verified: bool
    purchase_url: Optional[str] = None
    available_copies: int
    total_copies: int
    borrow_duration_days: int
    average_rating: Optional[float] = None
    rating_count: int
    total_borrows: int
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


class ReviewResponse(BaseModel):
    """Public review for a book"""
    id: int
    rating: int
    review_text: Optional[str] = None
    reviewer_name: str
    created_at: datetime


# ============================================================================
# Helper Functions
# ============================================================================

def generate_slug(title: str, id: int) -> str:
    """Generate a URL-friendly slug from title and ID"""
    import re
    slug = re.sub(r'[^a-z0-9]+', '-', title.lower())
    slug = slug.strip('-')
    slug = slug[:50]
    return f"{slug}-{id}"


def parse_slug_id(slug: str) -> int:
    """Extract ID from slug (format: title-slug-123)"""
    try:
        return int(slug.split('-')[-1])
    except (ValueError, IndexError):
        raise HTTPException(status_code=404, detail="Invalid slug format")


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
        raise HTTPException(status_code=404, detail="Book not found")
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
        raise HTTPException(status_code=404, detail="Author not found")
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


# ============================================================================
# Book Detail Page
# ============================================================================

@router.get("/book/{slug}", response_model=BookDetailResponse)
async def get_book_detail(
    slug: str,
    db: AsyncSession = Depends(get_db)
):
    """Get full book details for SEO-friendly public page."""
    ebook_id = parse_slug_id(slug)

    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        try:
            return await client.get_ebook(ebook_id)
        except MetisLibNotFound:
            raise HTTPException(status_code=404, detail="Book not found")
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail="Indie ebook service temporarily unavailable")
        except MetisLibError as e:
            raise HTTPException(status_code=502, detail=str(e))

    # --- Local DB fallback ---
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
        purchase_url=ebook.purchase_url,
        available_copies=ebook.available_copies,
        total_copies=ebook.total_copies,
        borrow_duration_days=ebook.borrow_duration_days,
        average_rating=ebook.average_rating,
        rating_count=ebook.rating_count,
        total_borrows=ebook.total_borrows,
        created_at=ebook.created_at
    )


@router.get("/book/{slug}/reviews", response_model=List[ReviewResponse])
async def get_book_reviews(
    slug: str,
    page: int = Query(1, ge=1),
    per_page: int = Query(10, ge=1, le=50),
    db: AsyncSession = Depends(get_db)
):
    """Get public reviews for a book"""
    ebook_id = parse_slug_id(slug)
    await get_approved_ebook(db, ebook_id)
    return []


@router.get("/book/{slug}/recommendations", response_model=List[BookCardResponse])
async def get_book_recommendations(
    slug: str,
    limit: int = Query(6, ge=1, le=20),
    db: AsyncSession = Depends(get_db)
):
    """Get recommended similar books"""
    ebook_id = parse_slug_id(slug)

    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        try:
            # Get the ebook to determine genre for similarity search
            ebook_data = await client.get_ebook(ebook_id)
            genre = ebook_data.get("genre")
            filters = {}
            if genre:
                filters["genre"] = genre
            result = await client.search_catalog(filters=filters, per_page=limit + 1)
            # Filter out the source ebook
            items = [item for item in result.get("items", []) if item.get("id") != ebook_id][:limit]
            return items
        except MetisLibNotFound:
            raise HTTPException(status_code=404, detail="Book not found")
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail="Indie ebook service temporarily unavailable")
        except MetisLibError as e:
            raise HTTPException(status_code=502, detail=str(e))

    # --- Local DB fallback ---
    ebook = await get_approved_ebook(db, ebook_id)

    base_filter = and_(
        IndieEbook.id != ebook_id,
        IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
        IndieEbook.lending_enabled == True
    )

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


# ============================================================================
# Author Profile Page
# ============================================================================

@router.get("/author/{slug}", response_model=AuthorProfileResponse)
async def get_author_profile(
    slug: str,
    db: AsyncSession = Depends(get_db)
):
    """Get full author profile for SEO-friendly public page."""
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


# ============================================================================
# Discovery Landing Page
# ============================================================================

@router.get("/discover", response_model=DiscoveryPageResponse)
async def get_discovery_page(
    db: AsyncSession = Depends(get_db)
):
    """Get discovery landing page data with featured, trending, and new arrivals."""
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        try:
            import asyncio
            featured_task = client.get_featured()
            trending_task = client.get_trending(limit=8)
            genres_task = client.list_genres()
            # Run concurrently
            featured_data, trending_data, genres_data = await asyncio.gather(
                featured_task, trending_task, genres_task
            )
            # Get new arrivals and staff picks via catalog search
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


# ============================================================================
# Genre Pages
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
    """Get books by genre for SEO-friendly genre pages."""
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
    safe_genre = genre.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    base_filter = and_(
        IndieEbook.genre.ilike(f"%{safe_genre}%"),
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


# ============================================================================
# Sitemap (always local - generates XML from DB, no MetisLib equivalent)
# ============================================================================

@router.get("/sitemap.xml", response_class=Response)
async def get_sitemap(
    db: AsyncSession = Depends(get_db)
):
    """Generate sitemap for all public indie pages."""
    base_url = "https://library.example.com"

    # Start sitemap
    urlset = ET.Element("urlset", xmlns="http://www.sitemaps.org/schemas/sitemap/0.9")

    # Add discovery page
    url = ET.SubElement(urlset, "url")
    ET.SubElement(url, "loc").text = f"{base_url}/indie/discover"
    ET.SubElement(url, "changefreq").text = "daily"
    ET.SubElement(url, "priority").text = "1.0"

    # Add all approved books
    books_result = await db.execute(
        select(IndieEbook)
        .where(
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
            IndieEbook.lending_enabled == True
        )
    )
    for ebook in books_result.scalars().all():
        url = ET.SubElement(urlset, "url")
        ET.SubElement(url, "loc").text = f"{base_url}/indie/book/{generate_slug(ebook.title, ebook.id)}"
        ET.SubElement(url, "lastmod").text = ebook.updated_at.isoformat() if ebook.updated_at else ebook.created_at.isoformat()
        ET.SubElement(url, "changefreq").text = "weekly"
        ET.SubElement(url, "priority").text = "0.8"

    # Add all verified authors
    authors_result = await db.execute(
        select(IndieAuthor).where(
            IndieAuthor.verification_status == AuthorVerificationStatus.VERIFIED
        )
    )
    for author in authors_result.scalars().all():
        url = ET.SubElement(urlset, "url")
        ET.SubElement(url, "loc").text = f"{base_url}/indie/author/{generate_slug(author.pen_name, author.id)}"
        ET.SubElement(url, "changefreq").text = "weekly"
        ET.SubElement(url, "priority").text = "0.7"

    # Add genre pages
    genres_result = await db.execute(
        select(IndieEbook.genre)
        .where(
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
            IndieEbook.genre.isnot(None)
        )
        .distinct()
    )
    for (genre,) in genres_result.all():
        url = ET.SubElement(urlset, "url")
        ET.SubElement(url, "loc").text = f"{base_url}/indie/genre/{genre.lower().replace(' ', '-')}"
        ET.SubElement(url, "changefreq").text = "weekly"
        ET.SubElement(url, "priority").text = "0.6"

    xml_str = ET.tostring(urlset, encoding="unicode", method="xml")
    xml_str = '<?xml version="1.0" encoding="UTF-8"?>\n' + xml_str

    return Response(
        content=xml_str,
        media_type="application/xml"
    )
