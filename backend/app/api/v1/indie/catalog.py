"""
Indie Author Public Catalog API Endpoints

Provides endpoints for:
- Public catalog browsing
- Ebook details for patrons
- Recommendations and trending

All queries use the local database directly.
"""
import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, func, or_, and_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....clients.metis_opds_client import MetisOpdsError, get_metis_opds_client
from ....core.config import get_settings
from ....core.database import get_db
from ....models.user import User
from ....models.indie_author import (
    IndieAuthor, IndieEbook,
    AuthorVerificationStatus, EbookSubmissionStatus, ContentRating
)
from ....schemas.indie_author import (
    IndieAuthorPublicResponse, IndieEbookPublicResponse, IndieEbookListResponse,
    IndieEbookSource,
)
from ....services.buy_now_service import get_buy_now_config, get_active_holds_count, compute_demand_level
from ....services.recommendation_service import get_recommendation_service
from ....services.trending_service import get_trending_service
from ..dependencies import require_staff
from ..auth import get_optional_user
from .error_codes import error_detail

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
    """Browse the indie ebook catalog.

    When INDIE_CATALOG_SOURCE=metis_opds the feed is pulled from Metis's
    public OPDS endpoints. Structured filters (genre, content_rating,
    author_id) are ignored in that mode because OPDS does not expose them
    as facets. `q` maps to Metis's `/opds/search`. On upstream failure we
    fall back to the DB-backed catalog so the page keeps serving content.
    """
    settings = get_settings()
    if settings.indie_catalog_source == "metis_opds":
        try:
            return await _browse_via_metis_opds(q=q, page=page, per_page=per_page)
        except MetisOpdsError as e:
            logger.warning("Metis OPDS fetch failed, falling back to DB: %s", e)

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
            IndieEbook.description.ilike(f"%{safe_q}%"),
            IndieAuthor.pen_name.ilike(f"%{safe_q}%")
        )
        query = query.join(IndieEbook.author).where(search_filter)
        count_query = count_query.join(IndieAuthor, IndieEbook.author_id == IndieAuthor.id).where(search_filter)

    if genre:
        # Normalize: case-insensitive + treat spaces/underscores as equivalent
        genre_normalized = genre.lower().replace(" ", "_")
        query = query.where(func.lower(func.replace(IndieEbook.genre, " ", "_")) == genre_normalized)
        count_query = count_query.where(func.lower(func.replace(IndieEbook.genre, " ", "_")) == genre_normalized)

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

    config = await get_buy_now_config(db)

    items = []
    for e in ebooks:
        holds = await get_active_holds_count(db, e.id)
        level, progress = compute_demand_level(
            holds, e.total_copies, config, e.buy_now_override
        )
        items.append(IndieEbookPublicResponse(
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
            total_borrows=e.total_borrows,
            catalog_item_id=e.catalog_item_id,
            demand_level=level.value,
            demand_progress=round(progress, 3),
        ))

    return IndieEbookListResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
        pages=(total + per_page - 1) // per_page
    )


async def _browse_via_metis_opds(
    *, q: Optional[str], page: int, per_page: int
) -> IndieEbookListResponse:
    """Fetch the indie catalog from Metis's OPDS feed.

    OPDS entries don't carry L30's pricing/lending metadata, so numeric
    fields (borrow duration, ratings, borrow counts) are zeroed. The
    response's `source` block carries provenance so the frontend can
    suppress internal-borrow controls and, when the upstream provides
    one, link out to the acquisition URL instead.
    """
    client = get_metis_opds_client()
    feed = await client.fetch_indie(page=page, per_page=per_page, q=q)

    items: list[IndieEbookPublicResponse] = []
    for entry in feed.entries:
        primary_genre = entry.categories[0] if entry.categories else None
        items.append(IndieEbookPublicResponse(
            id=entry.numeric_id,
            title=entry.title,
            description=entry.description or "",
            cover_url=entry.cover_url or entry.thumbnail_url,
            genre=primary_genre,
            subjects=entry.categories,
            language=entry.language,
            word_count=None,
            content_rating=ContentRating.E,
            content_warnings=[],
            author_id=0,
            author_pen_name=entry.author_name,
            available_copies=entry.available_copies,
            total_copies=entry.total_copies,
            borrow_duration_days=0,
            average_rating=None,
            rating_count=0,
            total_borrows=0,
            catalog_item_id=None,
            demand_level="none",
            demand_progress=0.0,
            source=IndieEbookSource(
                provider="metis",
                external_id=entry.entry_id or str(entry.numeric_id),
                borrow_url=entry.acquisition_url,
                label="From Metis Library",
            ),
        ))

    total = feed.total if feed.total is not None else len(items) + (page - 1) * per_page
    pages = max(1, (total + per_page - 1) // per_page) if total else page
    return IndieEbookListResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
        pages=pages,
    )


@router.get("/catalog/{ebook_id}", response_model=IndieEbookPublicResponse)
async def get_catalog_ebook(
    ebook_id: int,
    db: AsyncSession = Depends(get_db)
):
    """Get details of a specific ebook in the catalog."""
    # Always use local DB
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

    config = await get_buy_now_config(db)
    holds = await get_active_holds_count(db, ebook.id)
    level, progress = compute_demand_level(
        holds, ebook.total_copies, config, ebook.buy_now_override
    )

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
        total_borrows=ebook.total_borrows,
        catalog_item_id=ebook.catalog_item_id,
        demand_level=level.value,
        demand_progress=round(progress, 3),
    )


@router.get("/authors/{author_id}", response_model=IndieAuthorPublicResponse)
async def get_author_public_profile(
    author_id: int,
    db: AsyncSession = Depends(get_db)
):
    """Get public profile of an author."""
    # Always use local DB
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
    # Always use local DB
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
    # Always use local DB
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


# ============================================================================
# Patron Type & Buy-Now Status (used by EbookActionPanel)
# ============================================================================

@router.get("/patron-type")
async def get_patron_type(
    current_user: User | None = Depends(get_optional_user),
):
    """
    Return the current user's patron type for the indie action panel.
    Anonymous visitors get 'anonymous'; authenticated users without a
    patron_type set get 'authenticated_visitor'.
    """
    if not current_user:
        return {"patron_type": "anonymous", "is_resident": None}

    pt = getattr(current_user, "patron_type", None)
    if pt == "adult" or pt == "teen":
        return {"patron_type": "resident_cardholder", "is_resident": True}
    elif pt == "child":
        return {"patron_type": "resident_cardholder", "is_resident": True}
    elif pt == "out_of_county":
        return {"patron_type": "out_of_county_subscriber", "is_resident": False}
    elif pt:
        return {"patron_type": "resident_cardholder", "is_resident": True}
    else:
        return {"patron_type": "resident_cardholder", "is_resident": True}


@router.get("/ebook/{ebook_id}/buy-now-status")
async def get_buy_now_status(
    ebook_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Return buy-now eligibility and demand level for a specific ebook."""
    result = await db.execute(
        select(IndieEbook).where(IndieEbook.id == ebook_id)
    )
    ebook = result.scalar_one_or_none()

    if not ebook:
        return {
            "show_buy_now": False, "price": 0,
            "active_holds": 0, "total_copies": 0,
            "demand_level": "none", "demand_progress": 0.0,
        }

    config = await get_buy_now_config(db)
    holds = await get_active_holds_count(db, ebook.id)
    level, progress = compute_demand_level(
        holds, ebook.total_copies, config, ebook.buy_now_override
    )

    return {
        "show_buy_now": level.value == "card_available",
        "price": config.price,
        "active_holds": holds,
        "total_copies": ebook.total_copies,
        "demand_level": level.value,
        "demand_progress": round(progress, 3),
    }
