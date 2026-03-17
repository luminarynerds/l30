"""
Discovery Facade Service - Orchestrates indie ebook discovery and public browsing

Consolidates business logic from indie_discovery.py router:
- Book detail pages with SEO-friendly slugs
- Author profile pages
- Discovery landing page with featured/trending/new arrivals
- Genre and collection browsing
- Infinite scroll discovery feed
- RSS/Atom feed generation
- Embed widgets for authors

Addresses: 11 database queries + complex response building
"""

import asyncio
from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field
from sqlalchemy import and_, desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.error_codes import ErrorCode
from ..core.exceptions import ResourceNotFoundError, ValidationError

from ..models.indie_author import (
    AuthorVerificationStatus,
    ContentRating,
    EbookSubmissionStatus,
    IndieAuthor,
    IndieEbook,
)
from .repositories.book_repository import BookRepository


# ============================================================================
# Response Models
# ============================================================================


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


def generate_slug(title: str, id: int) -> str:
    """Generate a URL-friendly slug from title and ID."""
    import re

    slug = re.sub(r'[^a-z0-9]+', '-', title.lower())
    slug = slug.strip('-')
    slug = slug[:50]
    return f"{slug}-{id}"


def parse_slug_id(slug: str) -> int:
    """Extract ID from slug (format: title-slug-123)."""
    try:
        return int(slug.split('-')[-1])
    except (ValueError, IndexError):
        raise ValidationError(
            code=ErrorCode.INVALID_PARAMETER,
            message="Invalid slug format"
        )


class DiscoveryFacadeService:
    """
    Business logic facade for indie ebook discovery operations.

    Provides:
    - Book detail pages (with author info, stats, availability)
    - Author profile pages
    - Discovery landing page (featured, trending, new arrivals, staff picks)
    - Genre browsing with pagination
    - Collection browsing (curated lists)
    - Infinite scroll discovery feed
    - RSS/Atom feed generation
    - Embed widgets
    """

    def __init__(self, db: AsyncSession):
        self.db = db
        self.repo = BookRepository()

    # =========================================================================
    # Helpers
    # =========================================================================

    def _ebook_to_card(self, ebook: IndieEbook) -> BookCardResponse:
        """Convert ebook model to card response."""
        description = (
            ebook.description[:200] + "..."
            if len(ebook.description) > 200
            else ebook.description
        )
        return BookCardResponse(
            id=ebook.id,
            slug=generate_slug(ebook.title, ebook.id),
            title=ebook.title,
            description=description,
            cover_url=ebook.cover_url,
            genre=ebook.genre,
            content_rating=ebook.content_rating,
            author_id=ebook.author_id,
            author_pen_name=ebook.author.pen_name if ebook.author else "Unknown",
            available_copies=ebook.available_copies,
            total_copies=ebook.total_copies,
            average_rating=ebook.average_rating,
            rating_count=ebook.rating_count,
            total_borrows=ebook.total_borrows,
        )

    # =========================================================================
    # Book Detail Page
    # =========================================================================

    async def get_book_detail(self, slug: str) -> BookDetailResponse:
        """
        Get full book details for SEO-friendly public page.

        Args:
            slug: URL slug (format: title-slug-{id})

        Returns:
            BookDetailResponse

        Raises:
            HTTPException if not found
        """
        ebook_id = parse_slug_id(slug)
        ebook = await self.repo.get_approved_ebook(self.db, ebook_id)

        if not ebook:
            raise ResourceNotFoundError(
                code=ErrorCode.CATALOG_ITEM_NOT_FOUND,
                message="Book not found"
            )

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
            created_at=ebook.created_at,
        )

    async def get_book_recommendations(
        self,
        slug: str,
        limit: int = 6,
    ) -> List[BookCardResponse]:
        """
        Get recommended similar books.

        Args:
            slug: Book slug
            limit: Number of recommendations

        Returns:
            List of BookCardResponse
        """
        ebook_id = parse_slug_id(slug)
        recommendations = await self.repo.get_similar_ebooks(self.db, ebook_id, limit)
        return [self._ebook_to_card(e) for e in recommendations]

    # =========================================================================
    # Author Profile Page
    # =========================================================================

    async def get_author_profile(self, slug: str) -> AuthorProfileResponse:
        """
        Get full author profile for SEO-friendly public page.

        Args:
            slug: Author slug (format: pen-name-{id})

        Returns:
            AuthorProfileResponse

        Raises:
            HTTPException if not found
        """
        author_id = parse_slug_id(slug)
        author = await self.repo.get_verified_author(self.db, author_id)

        if not author:
            raise ResourceNotFoundError(
                code=ErrorCode.USER_NOT_FOUND,
                message="Author not found"
            )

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
            joined_at=author.created_at,
        )

    async def get_author_books(
        self,
        slug: str,
        page: int = 1,
        per_page: int = 20,
    ) -> dict:
        """
        Get all public books by an author.

        Args:
            slug: Author slug
            page: Page number
            per_page: Items per page

        Returns:
            Dictionary with books and pagination info
        """
        author_id = parse_slug_id(slug)
        await self.repo.get_verified_author(self.db, author_id)

        if not await self.repo.get_verified_author(self.db, author_id):
            raise ResourceNotFoundError(
                code=ErrorCode.USER_NOT_FOUND,
                message="Author not found"
            )

        ebooks, total = await self.repo.get_author_books(
            self.db, author_id, page, per_page
        )

        return {
            "books": [self._ebook_to_card(e) for e in ebooks],
            "total": total,
            "page": page,
            "per_page": per_page,
            "pages": (total + per_page - 1) // per_page if total > 0 else 0,
        }

    # =========================================================================
    # Discovery Landing Page
    # =========================================================================

    async def get_discovery_page(self) -> DiscoveryPageResponse:
        """
        Get discovery landing page data with featured, trending, and new arrivals.
        Optimized with eager loading and minimal database round-trips.

        Returns:
            DiscoveryPageResponse
        """
        # Get approved ebook filter for reuse
        approved_filter = and_(
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
            IndieEbook.lending_enabled == True,
        )

        # Execute all queries in parallel where possible
        [featured, trending, new_arrivals, staff_picks, genres_with_counts,
         total_books_result, total_authors_result] = await asyncio.gather(
            self.repo.get_featured_ebooks(self.db, limit=6),
            self.repo.get_trending_ebooks(self.db, limit=8),
            self.repo.get_new_ebooks(self.db, limit=8),
            self.repo.get_staff_picks(self.db, limit=6),
            self.repo.get_genres_with_counts(self.db, limit=10),
            self.db.execute(select(func.count(IndieEbook.id)).where(approved_filter)),
            self.db.execute(
                select(func.count(IndieAuthor.id)).where(
                    IndieAuthor.verification_status == AuthorVerificationStatus.VERIFIED
                )
            ),
        )

        total_books = total_books_result.scalar() or 0
        total_authors = total_authors_result.scalar() or 0

        popular_genres = [
            {"name": genre, "count": count}
            for genre, count in genres_with_counts
        ]

        return DiscoveryPageResponse(
            featured=[self._ebook_to_card(e) for e in featured],
            trending=[self._ebook_to_card(e) for e in trending],
            new_arrivals=[self._ebook_to_card(e) for e in new_arrivals],
            staff_picks=[self._ebook_to_card(e) for e in staff_picks],
            popular_genres=popular_genres,
            total_books=total_books,
            total_authors=total_authors,
        )

    # =========================================================================
    # Genre Pages
    # =========================================================================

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

    async def get_genre_page(
        self,
        genre: str,
        page: int = 1,
        per_page: int = 20,
        sort: str = "popular",
    ) -> GenrePageResponse:
        """
        Get books by genre for SEO-friendly genre pages.

        Args:
            genre: Genre name
            page: Page number
            per_page: Items per page
            sort: Sort order (popular, new, rating)

        Returns:
            GenrePageResponse
        """
        ebooks, total = await self.repo.get_ebooks_by_genre(
            self.db, genre, page, per_page, sort
        )

        return GenrePageResponse(
            genre=genre,
            description=self.GENRE_DESCRIPTIONS.get(genre),
            books=[self._ebook_to_card(e) for e in ebooks],
            total=total,
            page=page,
            per_page=per_page,
            pages=(total + per_page - 1) // per_page if total > 0 else 0,
            related_genres=self.RELATED_GENRES.get(genre, []),
        )

    async def list_genres(self) -> List[dict]:
        """
        List all genres with book counts.

        Returns:
            List of genre dictionaries
        """
        genres_with_counts = await self.repo.get_genres_with_counts(self.db)

        return [
            {
                "name": genre,
                "slug": genre.lower().replace(' ', '-'),
                "count": count,
                "description": self.GENRE_DESCRIPTIONS.get(genre),
            }
            for genre, count in genres_with_counts
        ]

    # =========================================================================
    # Public Collections
    # =========================================================================

    async def list_collections(self) -> List[dict]:
        """
        List public curated collections.

        Returns:
            List of collection metadata
        """
        from sqlalchemy import and_, select, func

        collections = []

        # Summer Reads - light fiction (Romance, Contemporary)
        summer_filter = and_(
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
            IndieEbook.lending_enabled == True,
            IndieEbook.genre.in_(["Romance", "Contemporary", "Comedy"])
        )
        summer_result = await self.db.execute(
            select(func.count(IndieEbook.id)).where(summer_filter)
        )
        summer_count = summer_result.scalar() or 0
        if summer_count > 0:
            collections.append({
                "id": "summer-reads",
                "slug": "summer-reads",
                "title": "Summer Reads",
                "description": "Light, breezy reads perfect for lazy afternoons",
                "book_count": summer_count,
            })

        # Local Voices - all approved ebooks
        local_voices_filter = and_(
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
            IndieEbook.lending_enabled == True,
        )
        local_voices_result = await self.db.execute(
            select(func.count(IndieEbook.id)).where(local_voices_filter)
        )
        local_voices_count = local_voices_result.scalar() or 0
        if local_voices_count > 0:
            collections.append({
                "id": "local-voices",
                "slug": "local-voices",
                "title": "Local Voices",
                "description": "Stories from your neighbors and community",
                "book_count": local_voices_count,
            })

        # Page Turners - mysteries and thrillers
        page_turners_filter = and_(
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
            IndieEbook.lending_enabled == True,
            IndieEbook.genre.in_(["Mystery", "Thriller", "Crime", "Suspense"])
        )
        page_turners_result = await self.db.execute(
            select(func.count(IndieEbook.id)).where(page_turners_filter)
        )
        page_turners_count = page_turners_result.scalar() or 0
        if page_turners_count > 0:
            collections.append({
                "id": "page-turners",
                "slug": "page-turners",
                "title": "Page Turners",
                "description": "Can't-put-down mysteries and thrillers",
                "book_count": page_turners_count,
            })

        # Highly Rated - 4+ star ratings
        highly_rated_filter = and_(
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
            IndieEbook.lending_enabled == True,
            IndieEbook.average_rating >= 4.0,
        )
        highly_rated_result = await self.db.execute(
            select(func.count(IndieEbook.id)).where(highly_rated_filter)
        )
        highly_rated_count = highly_rated_result.scalar() or 0
        if highly_rated_count > 0:
            collections.append({
                "id": "highly-rated",
                "slug": "highly-rated",
                "title": "Highly Rated",
                "description": "Community favorites with 4+ star ratings",
                "book_count": highly_rated_count,
            })

        return collections

    async def get_collection(
        self,
        slug: str,
        page: int = 1,
        per_page: int = 20,
    ) -> CollectionResponse:
        """
        Get books in a collection.

        Args:
            slug: Collection slug
            page: Page number
            per_page: Items per page

        Returns:
            CollectionResponse

        Raises:
            HTTPException if collection not found
        """
        from sqlalchemy import and_, select

        collection_meta = {
            "summer-reads": {
                "title": "Summer Reads",
                "description": "Light, breezy reads perfect for lazy afternoons",
                "filter": and_(
                    IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
                    IndieEbook.lending_enabled == True,
                    IndieEbook.genre.in_(["Romance", "Contemporary", "Comedy"])
                )
            },
            "local-voices": {
                "title": "Local Voices",
                "description": "Stories from your neighbors and community",
                "filter": and_(
                    IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
                    IndieEbook.lending_enabled == True,
                )
            },
            "page-turners": {
                "title": "Page Turners",
                "description": "Can't-put-down mysteries and thrillers",
                "filter": and_(
                    IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
                    IndieEbook.lending_enabled == True,
                    IndieEbook.genre.in_(["Mystery", "Thriller", "Crime", "Suspense"])
                )
            },
            "highly-rated": {
                "title": "Highly Rated",
                "description": "Community favorites with 4+ star ratings",
                "filter": and_(
                    IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
                    IndieEbook.lending_enabled == True,
                    IndieEbook.average_rating >= 4.0,
                )
            },
        }

        if slug not in collection_meta:
            raise ResourceNotFoundError(
                code=ErrorCode.COLLECTION_NOT_FOUND,
                message="Collection not found"
            )

        meta = collection_meta[slug]
        collection_filter = meta["filter"]

        # Get book count
        count_result = await self.db.execute(
            select(func.count(IndieEbook.id)).where(collection_filter)
        )
        total = count_result.scalar() or 0

        # Get books with pagination
        offset = (page - 1) * per_page
        result = await self.db.execute(
            select(IndieEbook)
            .where(collection_filter)
            .order_by(desc(IndieEbook.created_at))
            .offset(offset)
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
            books=[self._ebook_to_card(e) for e in ebooks],
            created_at=datetime.now(),
        )

    # =========================================================================
    # Discovery Feed (Infinite Scroll)
    # =========================================================================

    async def get_discovery_feed(
        self,
        cursor: Optional[int] = None,
        limit: int = 20,
        genre: Optional[str] = None,
        content_rating: Optional[ContentRating] = None,
    ) -> List[BookCardResponse]:
        """
        Get infinite scroll discovery feed with cursor pagination.

        Args:
            cursor: Last seen book ID for pagination
            limit: Number of books to return
            genre: Optional genre filter
            content_rating: Optional content rating filter

        Returns:
            List of BookCardResponse
        """
        ebooks = await self.repo.get_discovery_feed(
            self.db,
            cursor=cursor,
            limit=limit,
            genre=genre,
            content_rating=content_rating,
        )
        return [self._ebook_to_card(e) for e in ebooks]

    # =========================================================================
    # RSS/Atom Feeds
    # =========================================================================

    async def get_rss_feed_data(
        self,
        genre: Optional[str] = None,
        limit: int = 20,
    ) -> List[IndieEbook]:
        """
        Get ebooks for RSS feed.

        Args:
            genre: Optional genre filter
            limit: Number of ebooks

        Returns:
            List of IndieEbook
        """
        from sqlalchemy import and_, desc, select

        filters = [
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
            IndieEbook.lending_enabled == True,
        ]

        if genre:
            safe_genre = genre.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
            filters.append(IndieEbook.genre.ilike(f"%{safe_genre}%"))

        result = await self.db.execute(
            select(IndieEbook)
            .where(and_(*filters))
            .order_by(desc(IndieEbook.created_at))
            .limit(limit)
        )
        return result.scalars().all()

    async def get_atom_feed_data(
        self,
        genre: Optional[str] = None,
        limit: int = 20,
    ) -> List[IndieEbook]:
        """
        Get ebooks for Atom feed.

        Args:
            genre: Optional genre filter
            limit: Number of ebooks

        Returns:
            List of IndieEbook
        """
        return await self.get_rss_feed_data(genre, limit)

    # =========================================================================
    # Embed Widgets
    # =========================================================================

    async def get_book_embed_widget_data(
        self,
        book_id: int,
    ) -> dict:
        """
        Get data for book embed widget.

        Args:
            book_id: Book ID

        Returns:
            Dictionary with book data
        """
        ebook = await self.repo.get_approved_ebook(self.db, book_id)
        if not ebook:
            raise ResourceNotFoundError(
                code=ErrorCode.CATALOG_ITEM_NOT_FOUND,
                message="Book not found"
            )

        return {
            "title": ebook.title,
            "author_name": ebook.author.pen_name if ebook.author else "Unknown",
            "cover_url": ebook.cover_url,
            "average_rating": ebook.average_rating,
            "rating_count": ebook.rating_count,
            "available_copies": ebook.available_copies,
            "slug": generate_slug(ebook.title, ebook.id),
        }

    async def get_author_embed_widget_data(
        self,
        author_id: int,
    ) -> dict:
        """
        Get data for author embed widget.

        Args:
            author_id: Author ID

        Returns:
            Dictionary with author data
        """
        author = await self.repo.get_verified_author(self.db, author_id)
        if not author:
            raise ResourceNotFoundError(
                code=ErrorCode.USER_NOT_FOUND,
                message="Author not found"
            )

        return {
            "pen_name": author.pen_name,
            "profile_image_url": author.profile_image_url,
            "approved_books": author.approved_books,
            "total_borrows": author.total_borrows,
            "slug": generate_slug(author.pen_name, author.id),
        }

    # =========================================================================
    # Sitemap
    # =========================================================================

    async def get_sitemap_data(self) -> dict:
        """
        Get data for generating sitemap.

        Returns:
            Dictionary with books, authors, and genres
        """
        ebooks = await self.repo.get_all_ebooks(self.db)
        genres = await self.repo.get_genres(self.db)

        authors_result = await self.db.execute(
            select(IndieAuthor).where(
                IndieAuthor.verification_status == AuthorVerificationStatus.VERIFIED
            )
        )
        authors = authors_result.scalars().all()

        return {
            "ebooks": ebooks,
            "authors": authors,
            "genres": genres,
        }
