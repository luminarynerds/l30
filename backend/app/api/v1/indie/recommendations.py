"""
Indie Book Recommendations API

Provides personalized book recommendations based on reading history,
followed authors, and ratings.

Supports MetisLib platform backend (when metislib_enabled=True)
with automatic fallback to local database queries.
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, desc
from sqlalchemy.orm import selectinload
from typing import List, Optional
from ....core.config import get_settings
from ....core.database import get_db
from ..auth import get_current_user
from ....models.user import User
from ....models.indie_author import IndieAuthor, IndieEbook
from ....models.indie_features import IndieBorrowHistory, IndieAuthorFollow
from ....schemas.indie_author import IndieEbookPublicResponse
from ....services.metislib_client import get_metislib_client
from ....services.metislib_errors import MetisLibError, MetisLibNotFound, MetisLibUnavailable
from ....utils.patron_hash import generate_patron_hash

router = APIRouter(prefix="/api/v1/indie", tags=["indie-recommendations"])


# ============================================================================
# Recommendation Endpoints
# ============================================================================

@router.get("/recommendations", response_model=List[IndieEbookPublicResponse])
async def get_personalized_recommendations(
    limit: int = Query(10, ge=1, le=50),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Get personalized indie book recommendations based on:
    1. Books by followed authors
    2. Books with similar genres to user's borrow history
    3. Highly rated books user hasn't borrowed

    Note: This endpoint always uses local DB because it requires
    user-specific data (borrow history, follows) that MetisLib
    does not have access to.
    """
    # Get user's borrow history
    borrow_result = await db.execute(
        select(IndieBorrowHistory.ebook_id).where(
            IndieBorrowHistory.user_id == current_user.id
        )
    )
    borrowed_ebook_ids = set(borrow_result.scalars().all())

    # Get followed authors
    follow_result = await db.execute(
        select(IndieAuthorFollow.author_id).where(
            IndieAuthorFollow.user_id == current_user.id
        )
    )
    followed_author_ids = follow_result.scalars().all()

    # Base query for approved ebooks (eager-load author for to_dict)
    base_query = select(IndieEbook).options(
        selectinload(IndieEbook.author)
    ).where(
        IndieEbook.submission_status == "approved",
        IndieEbook.lending_enabled == True,
        IndieEbook.id.notin_(borrowed_ebook_ids) if borrowed_ebook_ids else True,
    )

    # Prioritize books by followed authors
    if followed_author_ids:
        priority_result = await db.execute(
            base_query.where(
                IndieEbook.author_id.in_(followed_author_ids)
            ).order_by(
                desc(IndieEbook.average_rating),
                desc(IndieEbook.total_borrows)
            ).limit(limit // 2)
        )
        priority_books = priority_result.scalars().all()
    else:
        priority_books = []

    # Fill remaining slots with highly-rated books
    remaining = limit - len(priority_books)
    if remaining > 0:
        result = await db.execute(
            base_query.order_by(
                desc(IndieEbook.average_rating),
                desc(IndieEbook.total_borrows)
            ).limit(remaining)
        )
        other_books = result.scalars().all()
    else:
        other_books = []

    books = priority_books + other_books
    return [book.to_dict() for book in books]


@router.get("/trending", response_model=List[IndieEbookPublicResponse])
async def get_trending_indie_books(
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    """
    Get trending indie books based on recent borrows and ratings
    """
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        try:
            result = await client.get_trending(limit=limit)
            return result.get("items", [])
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail="Indie ebook service temporarily unavailable")
        except MetisLibError as e:
            raise HTTPException(status_code=502, detail=str(e))

    # --- Local DB fallback ---
    result = await db.execute(
        select(IndieEbook).options(
            selectinload(IndieEbook.author)
        ).where(
            IndieEbook.submission_status == "approved",
            IndieEbook.lending_enabled == True,
        ).order_by(
            desc(IndieEbook.total_borrows),
            desc(IndieEbook.average_rating)
        ).limit(limit)
    )
    books = result.scalars().all()
    return [book.to_dict() for book in books]


@router.get("/top-rated", response_model=List[IndieEbookPublicResponse])
async def get_top_rated_indie_books(
    limit: int = Query(20, ge=1, le=100),
    min_ratings: int = Query(5, ge=1),
    db: AsyncSession = Depends(get_db),
):
    """
    Get top-rated indie books (with minimum rating count to ensure quality)
    """
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        try:
            result = await client.get_popular_ebooks(limit=limit)
            return result.get("items", [])
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail="Indie ebook service temporarily unavailable")
        except MetisLibError as e:
            raise HTTPException(status_code=502, detail=str(e))

    # --- Local DB fallback ---
    result = await db.execute(
        select(IndieEbook).options(
            selectinload(IndieEbook.author)
        ).where(
            IndieEbook.submission_status == "approved",
            IndieEbook.lending_enabled == True,
            IndieEbook.rating_count >= min_ratings,
        ).order_by(
            desc(IndieEbook.average_rating),
            desc(IndieEbook.rating_count)
        ).limit(limit)
    )
    books = result.scalars().all()
    return [book.to_dict() for book in books]


@router.get("/by-genre/{genre}", response_model=List[IndieEbookPublicResponse])
async def get_indie_books_by_genre(
    genre: str,
    limit: int = Query(20, ge=1, le=100),
    sort_by: str = Query("rating", pattern="^(rating|popular|new)$"),
    db: AsyncSession = Depends(get_db),
):
    """
    Get indie books filtered by genre
    """
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        try:
            result = await client.search_catalog(filters={"genre": genre}, per_page=limit)
            return result.get("items", [])
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail="Indie ebook service temporarily unavailable")
        except MetisLibError as e:
            raise HTTPException(status_code=502, detail=str(e))

    # --- Local DB fallback ---
    safe_genre = genre.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    query = select(IndieEbook).options(
        selectinload(IndieEbook.author)
    ).where(
        IndieEbook.submission_status == "approved",
        IndieEbook.lending_enabled == True,
        IndieEbook.genre.ilike(f"%{safe_genre}%"),
    )

    if sort_by == "rating":
        query = query.order_by(desc(IndieEbook.average_rating))
    elif sort_by == "popular":
        query = query.order_by(desc(IndieEbook.total_borrows))
    else:  # new
        query = query.order_by(desc(IndieEbook.created_at))

    result = await db.execute(query.limit(limit))
    books = result.scalars().all()
    return [book.to_dict() for book in books]


@router.get("/similar-to/{ebook_id}", response_model=List[IndieEbookPublicResponse])
async def get_similar_books(
    ebook_id: int,
    limit: int = Query(10, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
):
    """
    Get books similar to a specified ebook (same genre/author)
    """
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        try:
            # Get the reference ebook to find its genre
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
    # Get the reference ebook
    ebook_result = await db.execute(
        select(IndieEbook).options(
            selectinload(IndieEbook.author)
        ).where(IndieEbook.id == ebook_id)
    )
    ebook = ebook_result.scalars().first()

    if not ebook:
        raise HTTPException(status_code=404, detail="Book not found")

    # Find similar books (same genre or author, excluding current book)
    safe_ebook_genre = (ebook.genre or "").replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    result = await db.execute(
        select(IndieEbook).options(
            selectinload(IndieEbook.author)
        ).where(
            IndieEbook.id != ebook_id,
            IndieEbook.submission_status == "approved",
            IndieEbook.lending_enabled == True,
            (IndieEbook.genre.ilike(f"%{safe_ebook_genre}%")) |
            (IndieEbook.author_id == ebook.author_id)
        ).order_by(
            desc(IndieEbook.average_rating),
            desc(IndieEbook.total_borrows)
        ).limit(limit)
    )
    books = result.scalars().all()
    return [book.to_dict() for book in books]
