"""Site-wide search API - unified search across L30 catalog and LiberLibrary ebooks."""

import logging
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...services.site_search_service import get_site_search_service

logger = logging.getLogger(__name__)

router = APIRouter(tags=["search"])


@router.get("/search")
async def site_search(
    q: str = Query(..., min_length=1, max_length=200, description="Search query"),
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(20, ge=1, le=100, description="Results per page"),
    db: AsyncSession = Depends(get_db),
):
    """Unified site search - returns results from catalog, ebooks, events, and announcements."""
    service = get_site_search_service(db)
    response = await service.search(q, page=page, per_page=per_page)
    return response.to_dict()
