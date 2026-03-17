"""
Indie Author Public Catalog API Endpoints

Provides endpoints for:
- Public catalog browsing
- Ebook details for patrons
- Recommendations and trending

Supports MetisLib platform backend (when metislib_enabled=True)
with automatic fallback to local database queries.
"""
import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, func, or_, and_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.config import get_settings
from ....core.database import get_db
from ....models.user import User
from ....models.indie_author import (
    IndieAuthor, IndieEbook,
    AuthorVerificationStatus, EbookSubmissionStatus, ContentRating
)
from ....schemas.indie_author import (
    IndieAuthorPublicResponse, IndieEbookPublicResponse, IndieEbookListResponse
)
from ....services.metislib_client import get_metislib_client
from ....services.metislib_errors import MetisLibError, MetisLibNotFound, MetisLibUnavailable
from ....services.recommendation_service import get_recommendation_service
from ....services.trending_service import get_trending_service
from ..dependencies import require_staff
from .error_codes import error_detail

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie", tags=["indie-catalog"])


async def _get_local_author_names(db: AsyncSession) -> set[str]:
    """Get pen names of indie authors registered locally at this library."""
    result = await db.execute(select(IndieAuthor.pen_name))
    return {row[0] for row in result.all()}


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
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        try:
            filters = {"source_type": "indie"}
            if genre:
                filters["genre"] = genre
            if content_rating:
                filters["content_rating"] = content_rating.value
            if author_id:
                filters["author_id"] = author_id
            data = await client.search_catalog(q=q, filters=filters, page=page, per_page=per_page)

            # Tag items as "from our community" vs "from the network"
            local_authors = await _get_local_author_names(db)
            for item in data.get("items", []):
                author = item.get("author_pen_name") or item.get("author_name", "")
                item["from_our_community"] = author in local_authors
                item["source_label"] = "From our community" if item["from_our_community"] else "From the network"

            return data
        except MetisLibNotFound:
            raise HTTPException(status_code=404, detail=error_detail("NOT_FOUND"))
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail=error_detail("SERVICE_UNAVAILABLE"))
        except MetisLibError as e:
            logger.error("MetisLib error: %s", e)
            raise HTTPException(status_code=502, detail=error_detail("SERVICE_UNAVAILABLE"))

    # --- Local DB fallback ---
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
        safe_q = q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        search_filter = or_(
            IndieEbook.title.ilike(f"%{safe_q}%"),
            IndieEbook.description.ilike(f"%{safe_q}%")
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
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        try:
            return await client.get_ebook(ebook_id)
        except MetisLibNotFound:
            raise HTTPException(status_code=404, detail=error_detail("EBOOK_NOT_FOUND"))
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail=error_detail("SERVICE_UNAVAILABLE"))
        except MetisLibError as e:
            logger.error("MetisLib error: %s", e)
            raise HTTPException(status_code=502, detail=error_detail("SERVICE_UNAVAILABLE"))

    # --- Local DB fallback ---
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
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=error_detail("EBOOK_NOT_FOUND"))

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
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        try:
            return await client.get_author(author_id)
        except MetisLibNotFound:
            raise HTTPException(status_code=404, detail=error_detail("AUTHOR_NOT_FOUND"))
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail=error_detail("SERVICE_UNAVAILABLE"))
        except MetisLibError as e:
            logger.error("MetisLib error: %s", e)
            raise HTTPException(status_code=502, detail=error_detail("SERVICE_UNAVAILABLE"))

    # --- Local DB fallback ---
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


# ============================================================================
# Recommendations and Trending Endpoints
# ============================================================================

@router.get("/catalog/{ebook_id}/recommendations")
async def get_ebook_recommendations(
    ebook_id: int,
    limit: int = Query(5, ge=1, le=20),
    db: AsyncSession = Depends(get_db)
):
    """
    Get recommendations for a specific ebook.

    Returns similar books based on collaborative filtering (what other readers borrowed)
    with a genre-based fallback for newer books with less data.
    """
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        try:
            # Get the ebook first to know its genre for similarity search
            ebook_data = await client.get_ebook(ebook_id)
            genre = ebook_data.get("genre")
            filters = {}
            if genre:
                filters["genre"] = genre
            result = await client.search_catalog(filters=filters, per_page=limit)
            # Filter out the source ebook from results
            items = result.get("items", [])
            items = [item for item in items if item.get("id") != ebook_id][:limit]
            return {
                "ebook_id": ebook_id,
                "recommendation_type": "metislib_genre",
                "count": len(items),
                "recommendations": items
            }
        except MetisLibNotFound:
            raise HTTPException(status_code=404, detail=error_detail("EBOOK_NOT_FOUND"))
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail=error_detail("SERVICE_UNAVAILABLE"))
        except MetisLibError as e:
            logger.error("MetisLib error: %s", e)
            raise HTTPException(status_code=502, detail=error_detail("SERVICE_UNAVAILABLE"))

    # --- Local DB fallback ---
    recommendation_service = get_recommendation_service()

    recommendations, recommendation_type = await recommendation_service.get_recommendations_for_ebook(
        ebook_id=ebook_id,
        db=db,
        limit=limit,
        use_cache=True
    )

    return {
        "ebook_id": ebook_id,
        "recommendation_type": recommendation_type,
        "count": len(recommendations),
        "recommendations": [
            {
                "ebook_id": rec.ebook_id,
                "title": rec.title,
                "author_id": rec.author_id,
                "author_pen_name": rec.author_pen_name,
                "score": rec.score,
                "borrow_count": rec.borrow_count,
                "avg_rating": rec.avg_rating,
                "genre": rec.genre,
                "cover_url": rec.cover_url,
                "available_copies": rec.available_copies,
                "total_copies": rec.total_copies,
                "content_rating": rec.content_rating
            }
            for rec in recommendations
        ]
    }


@router.get("/trending")
async def get_trending_ebooks(
    genre: Optional[str] = Query(None, max_length=100),
    period: str = Query("7d", pattern="^(7d|30d|90d)$"),
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db)
):
    """
    Get trending indie ebooks.

    Trending is calculated based on recent borrow activity and ratings.
    Use the period parameter to adjust the time window:
    - 7d: Last 7 days (default, most dynamic)
    - 30d: Last 30 days
    - 90d: Last 90 days

    Optionally filter by genre.
    """
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        try:
            # Map period format: "7d" -> "week", "30d" -> "month", "90d" -> "quarter"
            period_map = {"7d": "week", "30d": "month", "90d": "quarter"}
            metislib_period = period_map.get(period, "week")
            result = await client.get_trending(genre=genre, period=metislib_period, limit=limit)
            return {
                "genre": genre,
                "period": period,
                "count": len(result.get("items", [])),
                "trending": result.get("items", [])
            }
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail=error_detail("SERVICE_UNAVAILABLE"))
        except MetisLibError as e:
            logger.error("MetisLib error: %s", e)
            raise HTTPException(status_code=502, detail=error_detail("SERVICE_UNAVAILABLE"))

    # --- Local DB fallback ---
    trending_service = get_trending_service()

    trending_books = await trending_service.get_trending_books(
        db=db,
        limit=limit,
        genre=genre,
        period=period,
        use_cache=True
    )

    return {
        "genre": genre,
        "period": period,
        "count": len(trending_books),
        "trending": trending_books
    }


@router.get("/cache/metrics")
async def get_cache_metrics(
    _staff: User = Depends(require_staff),
):
    """
    Get cache hit/miss metrics for recommendations and trending services.

    This endpoint is useful for monitoring cache effectiveness.
    Note: This endpoint always uses local services (no MetisLib path).
    Requires staff authentication.
    """
    recommendation_service = get_recommendation_service()
    trending_service = get_trending_service()

    return {
        "recommendations": recommendation_service.get_cache_metrics(),
        "trending": trending_service.get_cache_metrics()
    }
