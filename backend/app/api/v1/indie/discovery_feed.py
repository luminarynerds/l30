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
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        try:
            filters = {}
            if genre:
                filters["genre"] = genre
            if content_rating:
                filters["content_rating"] = content_rating.value
            if cursor:
                filters["cursor"] = cursor
            result = await client.search_catalog(filters=filters, per_page=limit)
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

    filters = [base_filter]

    if cursor:
        filters.append(IndieEbook.id < cursor)

    if genre:
        filters.append(IndieEbook.genre.ilike(f"%{genre}%"))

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


