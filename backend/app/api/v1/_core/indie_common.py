"""
Indie Module Common Utilities

Provides shared utilities across indie modules:
- Database query helpers
- Filtering and transformation functions
- Common validations
- Shared error handling
"""
import logging
from typing import Optional, List, Tuple
from datetime import datetime, timezone

from fastapi import HTTPException
from sqlalchemy import select, func, or_, and_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.shortcuts import get_or_404
from ....models.user import User
from ....models.indie_author import (
    IndieAuthor, IndieEbook,
    AuthorVerificationStatus, EbookSubmissionStatus,
    IndieEbookBorrow, IndieEbookWaitlist
)
from ..indie.error_codes import error_detail, PAGE_SIZE_DEFAULT

logger = logging.getLogger(__name__)


# ============================================================================
# Author Profile Queries
# ============================================================================

async def get_author_by_user(
    db: AsyncSession,
    user_id: int,
    error_msg: str = "Author profile not found"
) -> IndieAuthor:
    """
    Look up an IndieAuthor by user_id (NOT by primary key).

    Args:
        db: Database session
        user_id: The user's ID (User.id), used to find the linked IndieAuthor
        error_msg: Custom 404 error message

    Returns:
        IndieAuthor profile

    Raises:
        HTTPException: 404 if no IndieAuthor exists for this user
    """
    result = await db.execute(
        select(IndieAuthor).where(IndieAuthor.user_id == user_id)
    )
    author = result.scalar_one_or_none()
    if not author:
        raise HTTPException(status_code=404, detail=error_msg)
    return author


async def get_author_profile(user: User, db: AsyncSession) -> IndieAuthor:
    """
    Get author profile for current user.

    Args:
        user: Current authenticated user
        db: Database session

    Returns:
        IndieAuthor profile

    Raises:
        HTTPException: 404 if author profile not found
    """
    return await get_author_by_user(db, user.id, "Author profile not found")


async def get_author_by_id(author_id: int, db: AsyncSession) -> IndieAuthor:
    """Get author by ID, raise 404 if not found."""
    author = await get_or_404(db, IndieAuthor, author_id, "Author not found")
    return author


async def get_verified_author(db: AsyncSession, author_id: int) -> IndieAuthor:
    """Get a verified author, raise 404 if not found or not verified."""
    result = await db.execute(
        select(IndieAuthor).where(
            IndieAuthor.id == author_id,
            IndieAuthor.verification_status == AuthorVerificationStatus.VERIFIED
        )
    )
    author = result.scalar_one_or_none()
    if not author:
        raise HTTPException(status_code=404, detail=error_detail("AUTHOR_NOT_FOUND"))
    return author


# ============================================================================
# Ebook Queries
# ============================================================================

async def get_author_ebook(
    ebook_id: int,
    author: IndieAuthor,
    db: AsyncSession
) -> IndieEbook:
    """
    Get an ebook owned by the author.

    Args:
        ebook_id: ID of ebook
        author: Author object (for ownership verification)
        db: Database session

    Returns:
        IndieEbook owned by author

    Raises:
        HTTPException: 404 if ebook not found or not owned by author
    """
    result = await db.execute(
        select(IndieEbook).where(
            IndieEbook.id == ebook_id,
            IndieEbook.author_id == author.id
        )
    )
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail=error_detail("EBOOK_NOT_FOUND"))
    return ebook


async def get_approved_ebook(db: AsyncSession, ebook_id: int) -> IndieEbook:
    """Get an approved, lending-enabled ebook."""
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
        raise HTTPException(status_code=404, detail=error_detail("BOOK_NOT_FOUND"))
    return ebook


async def get_ebook_by_id(ebook_id: int, db: AsyncSession) -> IndieEbook:
    """Get any ebook by ID, regardless of status."""
    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(IndieEbook.id == ebook_id)
    )
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail=error_detail("EBOOK_NOT_FOUND"))
    return ebook


# ============================================================================
# Validation Helpers
# ============================================================================

async def check_duplicate_title(
    title: str,
    author_id: int,
    db: AsyncSession,
    exclude_ebook_id: Optional[int] = None
) -> None:
    """
    Check if an ebook with the same title already exists for this author.
    Uses case-insensitive comparison.

    Args:
        title: The title to check
        author_id: The author's ID
        db: Database session
        exclude_ebook_id: Optional ebook ID to exclude from the check (for updates)

    Raises:
        HTTPException: 409 Conflict if a duplicate title is found
    """
    query = select(IndieEbook).where(
        IndieEbook.author_id == author_id,
        func.lower(IndieEbook.title) == title.lower()
    )

    if exclude_ebook_id is not None:
        query = query.where(IndieEbook.id != exclude_ebook_id)

    result = await db.execute(query)
    existing_ebook = result.scalar_one_or_none()

    if existing_ebook:
        raise HTTPException(
            status_code=409,
            detail=f"You already have an ebook with the title '{existing_ebook.title}'. Please choose a different title."
        )


# ============================================================================
# Catalog Filtering and Search
# ============================================================================

def apply_catalog_filters(
    query,
    q: Optional[str] = None,
    genre: Optional[str] = None,
    content_rating = None,
    author_id: Optional[int] = None,
) -> Tuple:
    """
    Apply common filters to catalog query.

    Returns:
        Tuple of (filtered_query, count_query_base)
    """
    # Base filter - only approved, lending-enabled books
    base_filter = and_(
        IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
        IndieEbook.lending_enabled == True
    )

    filters = [base_filter]

    # Apply optional filters
    if q:
        safe_q = q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        search_filter = or_(
            IndieEbook.title.ilike(f"%{safe_q}%"),
            IndieEbook.description.ilike(f"%{safe_q}%")
        )
        filters.append(search_filter)

    if genre:
        filters.append(IndieEbook.genre == genre)

    if content_rating:
        filters.append(IndieEbook.content_rating == content_rating)

    if author_id:
        filters.append(IndieEbook.author_id == author_id)

    combined_filter = and_(*filters)
    return query.where(combined_filter), combined_filter


# ============================================================================
# Pagination Helpers
# ============================================================================

async def paginate_query(
    db: AsyncSession,
    query,
    page: int = 1,
    per_page: int = PAGE_SIZE_DEFAULT
) -> Tuple[List, int]:
    """
    Execute a query with pagination.

    Args:
        db: Database session
        query: SQLAlchemy query
        page: Page number (1-indexed)
        per_page: Items per page

    Returns:
        Tuple of (items, total_count)
    """
    # Get total count
    count_query = select(func.count()).select_from(query.subquery())
    total = (await db.execute(count_query)).scalar() or 0

    # Apply pagination
    offset = (page - 1) * per_page
    paginated_query = query.offset(offset).limit(per_page)
    result = await db.execute(paginated_query)

    return result.scalars().all(), total


# ============================================================================
# Slug Generation and Parsing
# ============================================================================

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
        raise HTTPException(status_code=404, detail=error_detail("INVALID_SLUG"))


# ============================================================================
# Ebook Transformation Helpers
# ============================================================================

def ebook_to_catalog_card(ebook: IndieEbook) -> dict:
    """
    Convert ebook model to minimal card response for catalogs.
    Used in list endpoints.
    """
    return {
        "id": ebook.id,
        "slug": generate_slug(ebook.title, ebook.id),
        "title": ebook.title,
        "description": ebook.description[:200] + "..." if len(ebook.description) > 200 else ebook.description,
        "cover_url": ebook.cover_url,
        "genre": ebook.genre,
        "content_rating": ebook.content_rating,
        "author_id": ebook.author_id,
        "author_pen_name": ebook.author.pen_name if ebook.author else "Unknown",
        "available_copies": ebook.available_copies,
        "total_copies": ebook.total_copies,
        "average_rating": ebook.average_rating,
        "rating_count": ebook.rating_count,
        "total_borrows": ebook.total_borrows
    }


def ebook_to_full_response(ebook: IndieEbook) -> dict:
    """
    Convert ebook model to full response with all details.
    """
    return {
        "id": ebook.id,
        "title": ebook.title,
        "description": ebook.description,
        "cover_url": ebook.cover_url,
        "genre": ebook.genre,
        "subjects": ebook.subjects or [],
        "language": ebook.language,
        "word_count": ebook.word_count,
        "isbn": ebook.isbn,
        "publication_year": ebook.publication_year,
        "content_rating": ebook.content_rating,
        "content_warnings": ebook.content_warnings or [],
        "author_id": ebook.author_id,
        "author_pen_name": ebook.author.pen_name if ebook.author else "Unknown",
        "available_copies": ebook.available_copies,
        "total_copies": ebook.total_copies,
        "borrow_duration_days": ebook.borrow_duration_days,
        "average_rating": ebook.average_rating,
        "rating_count": ebook.rating_count,
        "total_borrows": ebook.total_borrows
    }


# ============================================================================
# Borrowing Helpers
# ============================================================================

async def get_user_active_borrow(
    db: AsyncSession,
    ebook_id: int,
    user_id: int
) -> Optional[IndieEbookBorrow]:
    """Get user's active borrow for an ebook, if any."""
    result = await db.execute(
        select(IndieEbookBorrow).where(
            IndieEbookBorrow.ebook_id == ebook_id,
            IndieEbookBorrow.user_id == user_id,
            IndieEbookBorrow.status == "ACTIVE"
        )
    )
    return result.scalar_one_or_none()


async def get_waitlist_position(
    db: AsyncSession,
    ebook_id: int,
    user_id: int
) -> Optional[int]:
    """Get user's position on waitlist for an ebook."""
    result = await db.execute(
        select(IndieEbookWaitlist).where(
            IndieEbookWaitlist.ebook_id == ebook_id,
            IndieEbookWaitlist.user_id == user_id
        )
    )
    entry = result.scalar_one_or_none()
    return entry.position if entry else None


# ============================================================================
# Common Response Formatting
# ============================================================================

def format_pagination_meta(
    page: int,
    per_page: int,
    total: int
) -> dict:
    """Format pagination metadata for list responses."""
    return {
        "page": page,
        "per_page": per_page,
        "total": total,
        "pages": (total + per_page - 1) // per_page if total > 0 else 0
    }


# ============================================================================
# Logging Helpers
# ============================================================================

def log_author_action(
    action: str,
    author_id: int,
    user_id: int,
    details: Optional[dict] = None,
    level: str = "info"
):
    """Log an action taken by/for an author."""
    extra = {
        "action": action,
        "author_id": author_id,
        "user_id": user_id,
    }
    if details:
        extra.update(details)

    message = f"{action}: author={author_id}, user={user_id}"
    if level == "warning":
        logger.warning(message, extra=extra)
    elif level == "error":
        logger.error(message, extra=extra)
    else:
        logger.info(message, extra=extra)


def log_ebook_action(
    action: str,
    ebook_id: int,
    author_id: int,
    user_id: int,
    details: Optional[dict] = None,
    level: str = "info"
):
    """Log an action taken on an ebook."""
    extra = {
        "action": action,
        "ebook_id": ebook_id,
        "author_id": author_id,
        "user_id": user_id,
    }
    if details:
        extra.update(details)

    message = f"{action}: ebook={ebook_id}, author={author_id}, user={user_id}"
    if level == "warning":
        logger.warning(message, extra=extra)
    elif level == "error":
        logger.error(message, extra=extra)
    else:
        logger.info(message, extra=extra)
