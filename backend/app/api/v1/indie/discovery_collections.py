import logging
from datetime import datetime, timedelta
from typing import Optional
from xml.etree import ElementTree as ET

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from fastapi.responses import HTMLResponse
from sqlalchemy import select, func, or_, and_, desc
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.config import get_settings
from ....core.database import get_db
from ....models.indie_author import *
from ....services.metislib_client import get_metislib_client
from ....services.metislib_errors import MetisLibError, MetisLibNotFound, MetisLibUnavailable
from app.core.datetime_utils import utc_now

logger = logging.getLogger(__name__)
settings = get_settings()

router = APIRouter()

from .discovery_common import *

# ============================================================================

@router.get("/collections", response_model=List[dict])
async def list_collections(
    db: AsyncSession = Depends(get_db)
):
    """List public curated collections"""
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        try:
            result = await client.get_collections(include_library=True)
            return result.get("items", []) if isinstance(result, dict) else result
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail="Indie ebook service temporarily unavailable")
        except MetisLibError as e:
            raise HTTPException(status_code=502, detail=str(e))

    # --- Local DB fallback ---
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
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        try:
            # For MetisLib, collections use integer IDs; static slugs need mapping
            # Try to parse as int first, then fall through to local for static slugs
            try:
                collection_id = int(slug)
                return await client.get_collection(collection_id, page=page, per_page=per_page)
            except ValueError:
                pass  # Static slug like "summer-reads", fall through to local logic
        except MetisLibNotFound:
            raise HTTPException(status_code=404, detail="Collection not found")
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail="Indie ebook service temporarily unavailable")
        except MetisLibError as e:
            raise HTTPException(status_code=502, detail=str(e))

    # --- Local DB fallback ---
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
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Collection not found")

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


