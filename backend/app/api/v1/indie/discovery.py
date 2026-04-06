"""
Indie Author Public Discovery API Endpoints

Provides public, SEO-friendly endpoints for:
- Book detail pages with slug URLs
- Author profile pages
- Discovery landing page (featured, trending, new arrivals)
- Genre/category pages
- Public collections
- RSS/Atom feeds
- Embed widgets for authors

All queries use the local database directly.
"""
import logging
from datetime import datetime, timedelta
from typing import Optional
from xml.etree import ElementTree as ET

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from fastapi.responses import HTMLResponse
from sqlalchemy import select, func, or_, and_, desc
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....core.config import get_settings
from ....services.metislib_client import get_metislib_client
from ....services.metislib_errors import MetisLibError, MetisLibNotFound, MetisLibUnavailable
from ....models.indie_author import (
    IndieAuthor, IndieEbook,
    AuthorVerificationStatus, EbookSubmissionStatus, ContentRating
)
from app.core.datetime_utils import utc_now
from .error_codes import error_detail

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/public", tags=["indie-discovery"])


# ============================================================================
# Response Models (inline for simplicity)
# ============================================================================

from pydantic import BaseModel, Field
from typing import List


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

    # Purchase
    purchase_url: Optional[str] = None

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
    joined_at: Optional[datetime] = None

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
    id: str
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


def parse_slug_id(slug: str) -> int | None:
    """Extract ID from slug (format: title-slug-123). Returns None if no trailing ID."""
    try:
        return int(slug.split('-')[-1])
    except (ValueError, IndexError):
        return None


async def resolve_book_from_slug(db: AsyncSession, slug: str) -> IndieEbook:
    """Resolve an indie ebook from a slug — by trailing ID or by title match."""
    ebook_id = parse_slug_id(slug)

    if ebook_id is not None:
        result = await db.execute(
            select(IndieEbook)
            .options(selectinload(IndieEbook.author))
            .where(
                IndieEbook.id == ebook_id,
                IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
                IndieEbook.lending_enabled == True,
            )
        )
        ebook = result.scalar_one_or_none()
        if ebook:
            return ebook

    # Fallback: search by normalized title derived from slug
    title_search = slug.replace('-', ' ').strip()
    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(
            func.lower(IndieEbook.title).contains(title_search.lower()),
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
            IndieEbook.lending_enabled == True,
        )
        .limit(1)
    )
    ebook = result.scalar_one_or_none()
    if ebook:
        return ebook

    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=error_detail("BOOK_NOT_FOUND"))


async def resolve_author_from_slug(db: AsyncSession, slug: str) -> IndieAuthor:
    """Resolve an indie author from a slug — by trailing ID or by pen_name match."""
    author_id = parse_slug_id(slug)

    if author_id is not None:
        result = await db.execute(
            select(IndieAuthor).where(
                IndieAuthor.id == author_id,
                IndieAuthor.verification_status == AuthorVerificationStatus.VERIFIED,
            )
        )
        author = result.scalar_one_or_none()
        if author:
            return author

    # Fallback: search by normalized pen_name derived from slug
    name_search = slug.replace('-', ' ').strip()
    result = await db.execute(
        select(IndieAuthor).where(
            func.lower(IndieAuthor.pen_name).contains(name_search.lower()),
            IndieAuthor.verification_status == AuthorVerificationStatus.VERIFIED,
        )
        .limit(1)
    )
    author = result.scalar_one_or_none()
    if author:
        return author

    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=error_detail("AUTHOR_NOT_FOUND"))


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
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=error_detail("BOOK_NOT_FOUND"))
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
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=error_detail("AUTHOR_NOT_FOUND"))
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

@router.get("/book/{slug}")
async def get_book_detail(
    slug: str,
    db: AsyncSession = Depends(get_db)
):
    """
    Get full book details for SEO-friendly public page.

    The slug format is: title-slug-{id}
    Example: /indie/public/book/the-great-adventure-123

    Always tries the local DB first (catalog IDs are local), then falls back
    to MetisLib for books not stored locally.
    """
    # --- Try local DB first via slug resolver (ID-based or name-based) ---
    try:
        ebook = await resolve_book_from_slug(db, slug)
    except HTTPException:
        ebook = None

    if ebook:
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

    # --- Fall back to MetisLib for network-only books ---
    metislib_id = parse_slug_id(slug)
    settings = get_settings()
    if metislib_id is not None and settings.metislib_enabled:
        client = get_metislib_client()
        try:
            data = await client.get_ebook(metislib_id)
            # Normalize nullable array fields that frontend expects as []
            data.setdefault("content_warnings", [])
            data.setdefault("subjects", [])
            if data.get("content_warnings") is None:
                data["content_warnings"] = []
            if data.get("subjects") is None:
                data["subjects"] = []
            # Normalize MetisLib field names to match frontend expectations
            if "author_name" in data and "author_pen_name" not in data:
                data["author_pen_name"] = data.pop("author_name")
            data.setdefault("author_pen_name", "Unknown Author")
            data.setdefault("author_id", 0)
            data.setdefault("author_bio", None)
            data.setdefault("author_profile_image", None)
            data.setdefault("author_verified", False)
            data.setdefault("purchase_url", data.get("external_url"))
            data.setdefault("available_copies", data.get("copies_available", 0))
            data.setdefault("total_copies", data.get("copies_owned", 0))
            data.setdefault("borrow_duration_days", 14)
            data.setdefault("rating_count", data.get("total_ratings", 0))
            data.setdefault("total_borrows", 0)
            data.setdefault("average_rating", None)
            data.setdefault("slug", slug)
            data.setdefault("created_at", None)
            return data
        except MetisLibNotFound:
            pass
        except (MetisLibUnavailable, MetisLibError):
            pass

    raise HTTPException(status_code=404, detail=error_detail("BOOK_NOT_FOUND"))


@router.get("/book/{slug}/recommendations")
async def get_book_recommendations(
    slug: str,
    limit: int = Query(6, ge=1, le=20),
    db: AsyncSession = Depends(get_db)
):
    """Get recommended similar books"""
    ebook_id = parse_slug_id(slug)

    # Always use local DB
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


# ============================================================================
# Author Profile Page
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
    # Resolve author from slug (ID-based or name-based)
    author = await resolve_author_from_slug(db, slug)

    # Calculate total_borrows from ebooks (denormalized column on author may be stale)
    borrows_result = await db.execute(
        select(func.coalesce(func.sum(IndieEbook.total_borrows), 0)).where(
            IndieEbook.author_id == author.id,
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
        )
    )
    computed_total_borrows = borrows_result.scalar() or 0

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
        total_borrows=computed_total_borrows,
        follower_count=getattr(author, 'follower_count', 0),
        joined_at=author.agreement_accepted_at
    )


@router.get("/author/{slug}/books", response_model=List[BookCardResponse])
async def get_author_books(
    slug: str,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db)
):
    """Get all public books by an author"""
    author = await resolve_author_from_slug(db, slug)

    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(
            IndieEbook.author_id == author.id,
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
    """
    Get discovery landing page data with featured, trending, and new arrivals.

    This is the main entry point for public discovery.
    """
    # Always use local DB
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
    """
    Get books by genre for SEO-friendly genre pages.

    Example: /indie/public/genre/romance
    """
    # Always use local DB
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
    # Always use local DB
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
# Public Collections
# ============================================================================

@router.get("/collections", response_model=List[dict])
async def list_collections(
    db: AsyncSession = Depends(get_db)
):
    """List public curated collections"""
    # Always use local DB
    base_filter = and_(
        IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
        IndieEbook.lending_enabled == True
    )

    collections = []

    # Summer Reads - light fiction
    summer_result = await db.execute(
        select(func.count(IndieEbook.id))
        .where(base_filter, IndieEbook.genre.in_(["Romance", "Fiction", "Contemporary"]))
    )
    summer_count = summer_result.scalar() or 0
    if summer_count > 0:
        collections.append({
            "id": "summer-reads",
            "slug": "summer-reads",
            "title": "Summer Reads",
            "description": "Light, breezy reads perfect for lazy afternoons",
            "book_count": summer_count
        })

    # Local Voices - local history
    local_result = await db.execute(
        select(func.count(IndieEbook.id))
        .where(base_filter, IndieEbook.genre.in_(["Local History", "Biography", "Non-Fiction"]))
    )
    local_count = local_result.scalar() or 0
    if local_count > 0:
        collections.append({
            "id": "local-voices",
            "slug": "local-voices",
            "title": "Local Voices",
            "description": "Stories from your neighbors and community",
            "book_count": local_count
        })

    # Page Turners - thrillers and mysteries
    thriller_result = await db.execute(
        select(func.count(IndieEbook.id))
        .where(base_filter, IndieEbook.genre.in_(["Mystery", "Thriller", "Horror"]))
    )
    thriller_count = thriller_result.scalar() or 0
    if thriller_count > 0:
        collections.append({
            "id": "page-turners",
            "slug": "page-turners",
            "title": "Page Turners",
            "description": "Can't-put-down mysteries and thrillers",
            "book_count": thriller_count
        })

    # Highly Rated
    rated_result = await db.execute(
        select(func.count(IndieEbook.id))
        .where(base_filter, IndieEbook.average_rating >= 4.0, IndieEbook.rating_count >= 5)
    )
    rated_count = rated_result.scalar() or 0
    if rated_count > 0:
        collections.append({
            "id": "highly-rated",
            "slug": "highly-rated",
            "title": "Highly Rated",
            "description": "Community favorites with 4+ star ratings",
            "book_count": rated_count
        })

    return collections


@router.get("/collection/{slug}", response_model=CollectionResponse)
async def get_collection(
    slug: str,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db)
):
    """Get books in a collection"""
    # Always use local DB
    base_filter = and_(
        IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
        IndieEbook.lending_enabled == True
    )

    # Define collection filters
    collection_filters = {
        "summer-reads": IndieEbook.genre.in_(["Romance", "Fiction", "Contemporary"]),
        "local-voices": IndieEbook.genre.in_(["Local History", "Biography", "Non-Fiction"]),
        "page-turners": IndieEbook.genre.in_(["Mystery", "Thriller", "Horror"]),
        "highly-rated": and_(IndieEbook.average_rating >= 4.0, IndieEbook.rating_count >= 5),
    }

    collection_meta = {
        "summer-reads": {"title": "Summer Reads", "description": "Light, breezy reads perfect for lazy afternoons"},
        "local-voices": {"title": "Local Voices", "description": "Stories from your neighbors and community"},
        "page-turners": {"title": "Page Turners", "description": "Can't-put-down mysteries and thrillers"},
        "highly-rated": {"title": "Highly Rated", "description": "Community favorites with 4+ star ratings"},
    }

    if slug not in collection_filters:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=error_detail("COLLECTION_NOT_FOUND"))

    collection_filter = collection_filters[slug]
    meta = collection_meta[slug]

    # Get total
    count_result = await db.execute(
        select(func.count(IndieEbook.id)).where(base_filter, collection_filter)
    )
    total = count_result.scalar() or 0

    # Get books
    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(base_filter, collection_filter)
        .order_by(desc(IndieEbook.total_borrows))
        .offset((page - 1) * per_page)
        .limit(per_page)
    )
    ebooks = result.scalars().all()

    return CollectionResponse(
        id=slug,
        slug=slug,
        title=meta["title"],
        description=meta["description"],
        cover_url=None,
        curator_name="Library Staff",
        book_count=total,
        books=[ebook_to_card(e) for e in ebooks],
        created_at=datetime.now()
    )


# ============================================================================
# Discovery Feed (infinite scroll)
# ============================================================================

@router.get("/feed", response_model=List[BookCardResponse])
async def get_discovery_feed(
    cursor: Optional[int] = Query(None, description="Last seen book ID for pagination"),
    limit: int = Query(20, ge=1, le=50),
    genre: Optional[str] = None,
    content_rating: Optional[ContentRating] = None,
    db: AsyncSession = Depends(get_db)
):
    """
    Get infinite scroll discovery feed.

    Uses cursor-based pagination for smooth infinite scroll.
    """
    # Always use local DB
    base_filter = and_(
        IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
        IndieEbook.lending_enabled == True
    )

    filters = [base_filter]

    if cursor:
        filters.append(IndieEbook.id < cursor)

    if genre:
        safe_genre = genre.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        filters.append(IndieEbook.genre.ilike(f"%{safe_genre}%"))

    if content_rating:
        filters.append(IndieEbook.content_rating == content_rating)

    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(and_(*filters))
        .order_by(desc(IndieEbook.id))
        .limit(limit)
    )
    ebooks = result.scalars().all()

    return [ebook_to_card(e) for e in ebooks]


# ============================================================================
# RSS/Atom Feeds (always local - generates XML requiring model access)
# ============================================================================

@router.get("/feed.rss", response_class=Response)
async def get_rss_feed(
    genre: Optional[str] = None,
    limit: int = Query(20, ge=1, le=50),
    db: AsyncSession = Depends(get_db)
):
    """
    Get RSS feed of new releases.

    Optional genre filter for genre-specific feeds.
    """
    base_filter = and_(
        IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
        IndieEbook.lending_enabled == True
    )

    filters = [base_filter]
    if genre:
        safe_genre = genre.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        filters.append(IndieEbook.genre.ilike(f"%{safe_genre}%"))

    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(and_(*filters))
        .order_by(desc(IndieEbook.created_at))
        .limit(limit)
    )
    ebooks = result.scalars().all()

    # Build RSS XML
    rss = ET.Element("rss", version="2.0")
    channel = ET.SubElement(rss, "channel")

    title_text = f"Indie Books - {genre}" if genre else "Indie Books - New Releases"
    ET.SubElement(channel, "title").text = title_text
    ET.SubElement(channel, "link").text = "https://library.example.com/indie"
    ET.SubElement(channel, "description").text = "New indie ebooks from local authors"
    ET.SubElement(channel, "language").text = "en-us"
    ET.SubElement(channel, "lastBuildDate").text = utc_now().strftime("%a, %d %b %Y %H:%M:%S GMT")

    for ebook in ebooks:
        item = ET.SubElement(channel, "item")
        ET.SubElement(item, "title").text = ebook.title
        ET.SubElement(item, "link").text = f"https://library.example.com/indie/book/{generate_slug(ebook.title, ebook.id)}"
        ET.SubElement(item, "description").text = ebook.description[:500]
        ET.SubElement(item, "author").text = ebook.author.pen_name if ebook.author else "Unknown"
        ET.SubElement(item, "pubDate").text = ebook.created_at.strftime("%a, %d %b %Y %H:%M:%S GMT")
        ET.SubElement(item, "guid").text = str(ebook.id)
        if ebook.genre:
            ET.SubElement(item, "category").text = ebook.genre

    xml_str = ET.tostring(rss, encoding="unicode", method="xml")
    xml_str = '<?xml version="1.0" encoding="UTF-8"?>\n' + xml_str

    return Response(
        content=xml_str,
        media_type="application/rss+xml",
        headers={"Content-Disposition": "inline; filename=indie-books.rss"}
    )


@router.get("/feed.atom", response_class=Response)
async def get_atom_feed(
    genre: Optional[str] = None,
    limit: int = Query(20, ge=1, le=50),
    db: AsyncSession = Depends(get_db)
):
    """
    Get Atom feed of new releases.
    """
    base_filter = and_(
        IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
        IndieEbook.lending_enabled == True
    )

    filters = [base_filter]
    if genre:
        safe_genre = genre.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        filters.append(IndieEbook.genre.ilike(f"%{safe_genre}%"))

    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(and_(*filters))
        .order_by(desc(IndieEbook.created_at))
        .limit(limit)
    )
    ebooks = result.scalars().all()

    # Build Atom XML
    ns = "http://www.w3.org/2005/Atom"
    feed = ET.Element("feed", xmlns=ns)

    title_text = f"Indie Books - {genre}" if genre else "Indie Books - New Releases"
    ET.SubElement(feed, "title").text = title_text
    ET.SubElement(feed, "id").text = "tag:library.example.com,2024:indie-books"
    ET.SubElement(feed, "updated").text = utc_now().isoformat() + "Z"

    link = ET.SubElement(feed, "link")
    link.set("href", "https://library.example.com/indie")
    link.set("rel", "alternate")

    for ebook in ebooks:
        entry = ET.SubElement(feed, "entry")
        ET.SubElement(entry, "title").text = ebook.title
        ET.SubElement(entry, "id").text = f"tag:library.example.com,2024:book:{ebook.id}"

        link = ET.SubElement(entry, "link")
        link.set("href", f"https://library.example.com/indie/book/{generate_slug(ebook.title, ebook.id)}")
        link.set("rel", "alternate")

        ET.SubElement(entry, "updated").text = ebook.created_at.isoformat() + "Z"
        ET.SubElement(entry, "summary").text = ebook.description[:500]

        author_elem = ET.SubElement(entry, "author")
        ET.SubElement(author_elem, "name").text = ebook.author.pen_name if ebook.author else "Unknown"

    xml_str = ET.tostring(feed, encoding="unicode", method="xml")
    xml_str = '<?xml version="1.0" encoding="UTF-8"?>\n' + xml_str

    return Response(
        content=xml_str,
        media_type="application/atom+xml",
        headers={"Content-Disposition": "inline; filename=indie-books.atom"}
    )


# ============================================================================
# Embed Widgets (always local - generates HTML requiring model access)
# ============================================================================

@router.get("/embed/book/{book_id}", response_class=HTMLResponse)
async def get_book_embed_widget(
    book_id: int,
    theme: str = Query("light", pattern="^(light|dark)$"),
    db: AsyncSession = Depends(get_db)
):
    """
    Get embeddable HTML widget for a book.

    Authors can embed this on their personal websites.
    """
    ebook = await get_approved_ebook(db, book_id)

    bg_color = "#ffffff" if theme == "light" else "#1a1a1a"
    text_color = "#333333" if theme == "light" else "#e5e5e5"
    accent_color = "#e07c24"

    rating_html = ""
    if ebook.average_rating:
        stars = "★" * int(ebook.average_rating) + "☆" * (5 - int(ebook.average_rating))
        rating_html = f'<div style="color: #fbbf24; font-size: 14px;">{stars} ({ebook.rating_count})</div>'

    html = f"""<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        * {{ margin: 0; padding: 0; box-sizing: border-box; }}
        body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }}
        .widget {{
            display: flex;
            gap: 12px;
            padding: 16px;
            background: {bg_color};
            border: 1px solid #e5e5e5;
            border-radius: 12px;
            max-width: 400px;
        }}
        .cover {{
            width: 80px;
            height: 120px;
            background: #f0f0f0;
            border-radius: 4px;
            overflow: hidden;
            flex-shrink: 0;
        }}
        .cover img {{ width: 100%; height: 100%; object-fit: cover; }}
        .info {{ flex: 1; color: {text_color}; }}
        .title {{ font-weight: 600; font-size: 16px; margin-bottom: 4px; }}
        .author {{ font-size: 14px; color: {accent_color}; margin-bottom: 8px; }}
        .stats {{ font-size: 12px; opacity: 0.7; margin-bottom: 8px; }}
        .cta {{
            display: inline-block;
            padding: 8px 16px;
            background: {accent_color};
            color: white;
            text-decoration: none;
            border-radius: 6px;
            font-size: 14px;
            font-weight: 500;
        }}
        .cta:hover {{ opacity: 0.9; }}
        .badge {{
            display: inline-block;
            padding: 2px 8px;
            background: #22c55e;
            color: white;
            font-size: 11px;
            border-radius: 4px;
            margin-bottom: 8px;
        }}
    </style>
</head>
<body>
    <div class="widget">
        <div class="cover">
            {"<img src='" + ebook.cover_url + "' alt='Cover'>" if ebook.cover_url else ""}
        </div>
        <div class="info">
            <div class="title">{ebook.title}</div>
            <div class="author">by {ebook.author.pen_name}</div>
            {rating_html}
            <div class="badge">{"Available" if ebook.available_copies > 0 else "Waitlist"}</div>
            <div class="stats">{ebook.total_borrows} borrows</div>
            <a href="https://library.example.com/indie/book/{generate_slug(ebook.title, ebook.id)}"
               class="cta" target="_blank">
                Borrow Free
            </a>
        </div>
    </div>
</body>
</html>"""

    return HTMLResponse(content=html)


@router.get("/embed/author/{author_id}", response_class=HTMLResponse)
async def get_author_embed_widget(
    author_id: int,
    theme: str = Query("light", pattern="^(light|dark)$"),
    db: AsyncSession = Depends(get_db)
):
    """
    Get embeddable HTML widget for an author.

    Authors can embed this on their personal websites.
    """
    author = await get_verified_author(db, author_id)

    bg_color = "#ffffff" if theme == "light" else "#1a1a1a"
    text_color = "#333333" if theme == "light" else "#e5e5e5"
    accent_color = "#e07c24"

    html = f"""<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        * {{ margin: 0; padding: 0; box-sizing: border-box; }}
        body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }}
        .widget {{
            display: flex;
            gap: 12px;
            padding: 16px;
            background: {bg_color};
            border: 1px solid #e5e5e5;
            border-radius: 12px;
            max-width: 350px;
        }}
        .avatar {{
            width: 64px;
            height: 64px;
            background: #f0f0f0;
            border-radius: 50%;
            overflow: hidden;
            flex-shrink: 0;
        }}
        .avatar img {{ width: 100%; height: 100%; object-fit: cover; }}
        .info {{ flex: 1; color: {text_color}; }}
        .name {{ font-weight: 600; font-size: 16px; margin-bottom: 2px; display: flex; align-items: center; gap: 6px; }}
        .verified {{ color: #3b82f6; font-size: 14px; }}
        .stats {{ font-size: 13px; opacity: 0.7; margin-bottom: 8px; }}
        .cta {{
            display: inline-block;
            padding: 8px 16px;
            background: {accent_color};
            color: white;
            text-decoration: none;
            border-radius: 6px;
            font-size: 14px;
            font-weight: 500;
        }}
        .cta:hover {{ opacity: 0.9; }}
    </style>
</head>
<body>
    <div class="widget">
        <div class="avatar">
            {"<img src='" + author.profile_image_url + "' alt='Profile'>" if author.profile_image_url else ""}
        </div>
        <div class="info">
            <div class="name">
                {author.pen_name}
                <span class="verified" title="Verified Author">✓</span>
            </div>
            <div class="stats">{author.approved_books} books · {author.total_borrows} borrows</div>
            <a href="https://library.example.com/indie/author/{generate_slug(author.pen_name, author.id)}"
               class="cta" target="_blank">
                View Books
            </a>
        </div>
    </div>
</body>
</html>"""

    return HTMLResponse(content=html)


# ============================================================================
# SEO Sitemap (always local - generates XML requiring model access)
# ============================================================================

@router.get("/sitemap.xml", response_class=Response)
async def get_sitemap(
    db: AsyncSession = Depends(get_db)
):
    """
    Generate sitemap for all public indie pages.

    Includes: books, authors, genres, collections
    """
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
