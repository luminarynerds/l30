"""
Book Repository - Data access layer for indie ebook and author queries

Handles all database queries related to:
- Indie ebooks (filtering, pagination, discovery)
- Indie authors (verification, profiles)
- Book recommendations and related content
- Genre and collection queries
"""

from typing import List, Optional, Tuple

from sqlalchemy import and_, desc, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ...models.indie_author import (
    AuthorVerificationStatus,
    ContentRating,
    EbookSubmissionStatus,
    IndieAuthor,
    IndieEbook,
)


class BookRepository:
    """Repository for Indie Ebook and Author data access operations."""

    @staticmethod
    async def get_ebook_by_id(
        db: AsyncSession,
        ebook_id: int,
        with_author: bool = False,
    ) -> Optional[IndieEbook]:
        """
        Get an ebook by ID.

        Args:
            db: Database session
            ebook_id: Ebook ID
            with_author: If True, load author relationship

        Returns:
            IndieEbook or None
        """
        query = select(IndieEbook).where(IndieEbook.id == ebook_id)
        if with_author:
            query = query.options(selectinload(IndieEbook.author))

        result = await db.execute(query)
        return result.scalar_one_or_none()

    @staticmethod
    async def get_approved_ebook(
        db: AsyncSession,
        ebook_id: int,
    ) -> Optional[IndieEbook]:
        """
        Get an approved, lending-enabled ebook.

        Args:
            db: Database session
            ebook_id: Ebook ID

        Returns:
            Approved IndieEbook or None
        """
        result = await db.execute(
            select(IndieEbook)
            .options(selectinload(IndieEbook.author))
            .where(
                IndieEbook.id == ebook_id,
                IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
                IndieEbook.lending_enabled == True,
            )
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def get_author_by_id(
        db: AsyncSession,
        author_id: int,
    ) -> Optional[IndieAuthor]:
        """
        Get an author by ID.

        Args:
            db: Database session
            author_id: Author ID

        Returns:
            IndieAuthor or None
        """
        result = await db.execute(
            select(IndieAuthor).where(IndieAuthor.id == author_id)
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def get_verified_author(
        db: AsyncSession,
        author_id: int,
    ) -> Optional[IndieAuthor]:
        """
        Get a verified author.

        Args:
            db: Database session
            author_id: Author ID

        Returns:
            Verified IndieAuthor or None
        """
        result = await db.execute(
            select(IndieAuthor).where(
                IndieAuthor.id == author_id,
                IndieAuthor.verification_status == AuthorVerificationStatus.VERIFIED,
            )
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def get_featured_ebooks(
        db: AsyncSession,
        limit: int = 6,
    ) -> List[IndieEbook]:
        """
        Get featured ebooks (highest rated with minimum reviews).

        Args:
            db: Database session
            limit: Number of books to return

        Returns:
            List of featured ebooks
        """
        result = await db.execute(
            select(IndieEbook)
            .options(selectinload(IndieEbook.author))
            .where(
                IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
                IndieEbook.lending_enabled == True,
                IndieEbook.rating_count >= 3,
            )
            .order_by(desc(IndieEbook.average_rating), desc(IndieEbook.total_borrows))
            .limit(limit)
        )
        return result.scalars().all()

    @staticmethod
    async def get_trending_ebooks(
        db: AsyncSession,
        limit: int = 8,
    ) -> List[IndieEbook]:
        """
        Get trending ebooks (most borrows).

        Args:
            db: Database session
            limit: Number of books to return

        Returns:
            List of trending ebooks
        """
        result = await db.execute(
            select(IndieEbook)
            .options(selectinload(IndieEbook.author))
            .where(
                IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
                IndieEbook.lending_enabled == True,
            )
            .order_by(desc(IndieEbook.total_borrows))
            .limit(limit)
        )
        return result.scalars().all()

    @staticmethod
    async def get_new_ebooks(
        db: AsyncSession,
        limit: int = 8,
    ) -> List[IndieEbook]:
        """
        Get new ebooks (recently approved).

        Args:
            db: Database session
            limit: Number of books to return

        Returns:
            List of new ebooks
        """
        result = await db.execute(
            select(IndieEbook)
            .options(selectinload(IndieEbook.author))
            .where(
                IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
                IndieEbook.lending_enabled == True,
            )
            .order_by(desc(IndieEbook.created_at))
            .limit(limit)
        )
        return result.scalars().all()

    @staticmethod
    async def get_staff_picks(
        db: AsyncSession,
        quality_threshold: int = 85,
        limit: int = 6,
    ) -> List[IndieEbook]:
        """
        Get staff picks (high quality score).

        Args:
            db: Database session
            quality_threshold: Minimum quality score
            limit: Number of books to return

        Returns:
            List of staff pick ebooks
        """
        result = await db.execute(
            select(IndieEbook)
            .options(selectinload(IndieEbook.author))
            .where(
                IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
                IndieEbook.lending_enabled == True,
                IndieEbook.ai_quality_score >= quality_threshold,
            )
            .order_by(desc(IndieEbook.average_rating))
            .limit(limit)
        )
        return result.scalars().all()

    @staticmethod
    async def get_genres_with_counts(
        db: AsyncSession,
        limit: int = 10,
    ) -> List[Tuple[str, int]]:
        """
        Get all genres with book counts.

        Args:
            db: Database session
            limit: Number of genres to return

        Returns:
            List of (genre_name, count) tuples
        """
        result = await db.execute(
            select(IndieEbook.genre, func.count(IndieEbook.id).label('count'))
            .where(
                IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
                IndieEbook.lending_enabled == True,
                IndieEbook.genre.isnot(None),
            )
            .group_by(IndieEbook.genre)
            .order_by(desc('count'))
            .limit(limit)
        )
        return result.all()

    @staticmethod
    async def get_ebooks_by_genre(
        db: AsyncSession,
        genre: str,
        page: int = 1,
        per_page: int = 20,
        sort: str = "popular",
    ) -> Tuple[List[IndieEbook], int]:
        """
        Get ebooks by genre with pagination.

        Args:
            db: Database session
            genre: Genre name
            page: Page number
            per_page: Items per page
            sort: Sort order (popular, new, rating)

        Returns:
            Tuple of (ebooks, total_count)
        """
        safe_genre = genre.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        base_filter = and_(
            IndieEbook.genre.ilike(f"%{safe_genre}%"),
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
            IndieEbook.lending_enabled == True,
        )

        if sort == "new":
            order = desc(IndieEbook.created_at)
        elif sort == "rating":
            order = desc(IndieEbook.average_rating)
        else:
            order = desc(IndieEbook.total_borrows)

        count_result = await db.execute(select(func.count(IndieEbook.id)).where(base_filter))
        total = count_result.scalar() or 0

        result = await db.execute(
            select(IndieEbook)
            .options(selectinload(IndieEbook.author))
            .where(base_filter)
            .order_by(order)
            .offset((page - 1) * per_page)
            .limit(per_page)
        )
        ebooks = result.scalars().all()

        return ebooks, total

    @staticmethod
    async def get_author_books(
        db: AsyncSession,
        author_id: int,
        page: int = 1,
        per_page: int = 20,
    ) -> Tuple[List[IndieEbook], int]:
        """
        Get all books by an author.

        Args:
            db: Database session
            author_id: Author ID
            page: Page number
            per_page: Items per page

        Returns:
            Tuple of (ebooks, total_count)
        """
        base_filter = and_(
            IndieEbook.author_id == author_id,
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
            IndieEbook.lending_enabled == True,
        )

        count_result = await db.execute(select(func.count(IndieEbook.id)).where(base_filter))
        total = count_result.scalar() or 0

        result = await db.execute(
            select(IndieEbook)
            .options(selectinload(IndieEbook.author))
            .where(base_filter)
            .order_by(desc(IndieEbook.created_at))
            .offset((page - 1) * per_page)
            .limit(per_page)
        )
        ebooks = result.scalars().all()

        return ebooks, total

    @staticmethod
    async def get_similar_ebooks(
        db: AsyncSession,
        ebook_id: int,
        limit: int = 6,
    ) -> List[IndieEbook]:
        """
        Get similar ebooks by genre.

        Args:
            db: Database session
            ebook_id: Reference ebook ID
            limit: Number of recommendations

        Returns:
            List of similar ebooks
        """
        ebook = await BookRepository.get_ebook_by_id(db, ebook_id, with_author=True)
        if not ebook:
            return []

        base_filter = and_(
            IndieEbook.id != ebook_id,
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
            IndieEbook.lending_enabled == True,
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

        return result.scalars().all()

    @staticmethod
    async def get_discovery_feed(
        db: AsyncSession,
        cursor: Optional[int] = None,
        limit: int = 20,
        genre: Optional[str] = None,
        content_rating: Optional[ContentRating] = None,
    ) -> List[IndieEbook]:
        """
        Get infinite scroll discovery feed with cursor pagination.

        Args:
            db: Database session
            cursor: Last seen ebook ID for pagination
            limit: Number of ebooks to return
            genre: Optional genre filter
            content_rating: Optional content rating filter

        Returns:
            List of ebooks
        """
        base_filter = and_(
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
            IndieEbook.lending_enabled == True,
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
        return result.scalars().all()

    @staticmethod
    async def get_all_ebooks(
        db: AsyncSession,
        approved_only: bool = True,
        lending_enabled_only: bool = True,
    ) -> List[IndieEbook]:
        """
        Get all ebooks with optional filters.

        Args:
            db: Database session
            approved_only: Only approved ebooks
            lending_enabled_only: Only lending-enabled ebooks

        Returns:
            List of ebooks
        """
        filters = []
        if approved_only:
            filters.append(IndieEbook.submission_status == EbookSubmissionStatus.APPROVED)
        if lending_enabled_only:
            filters.append(IndieEbook.lending_enabled == True)

        query = select(IndieEbook)
        if filters:
            from sqlalchemy import and_
            query = query.where(and_(*filters))

        result = await db.execute(query)
        return result.scalars().all()

    @staticmethod
    async def get_verified_authors_count(db: AsyncSession) -> int:
        """Get count of verified authors."""
        result = await db.execute(
            select(func.count(IndieAuthor.id)).where(
                IndieAuthor.verification_status == AuthorVerificationStatus.VERIFIED
            )
        )
        return result.scalar() or 0

    @staticmethod
    async def get_approved_ebooks_count(db: AsyncSession) -> int:
        """Get count of approved ebooks."""
        result = await db.execute(
            select(func.count(IndieEbook.id)).where(
                IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
                IndieEbook.lending_enabled == True,
            )
        )
        return result.scalar() or 0

    @staticmethod
    async def get_genres(db: AsyncSession) -> List[str]:
        """Get all unique genres."""
        result = await db.execute(
            select(IndieEbook.genre)
            .where(
                IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
                IndieEbook.lending_enabled == True,
                IndieEbook.genre.isnot(None),
            )
            .distinct()
        )
        return [row[0] for row in result.all() if row[0]]

    @staticmethod
    async def get_collection_ebooks(
        db: AsyncSession,
        collection_filter,
        page: int = 1,
        per_page: int = 20,
    ) -> Tuple[List[IndieEbook], int]:
        """
        Get ebooks for a collection.

        Args:
            db: Database session
            collection_filter: SQLAlchemy filter expression
            page: Page number
            per_page: Items per page

        Returns:
            Tuple of (ebooks, total_count)
        """
        base_filter = and_(
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
            IndieEbook.lending_enabled == True,
        )

        count_result = await db.execute(
            select(func.count(IndieEbook.id)).where(base_filter, collection_filter)
        )
        total = count_result.scalar() or 0

        result = await db.execute(
            select(IndieEbook)
            .options(selectinload(IndieEbook.author))
            .where(base_filter, collection_filter)
            .order_by(desc(IndieEbook.total_borrows))
            .offset((page - 1) * per_page)
            .limit(per_page)
        )
        ebooks = result.scalars().all()

        return ebooks, total
