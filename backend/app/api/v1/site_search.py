"""Site-wide search API.

Provides a single endpoint for searching across major first-party site content.
"""

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...services.site_search_service import get_site_search_service

router = APIRouter(prefix="/search", tags=["site-search"])


class SiteSearchItemResponse(BaseModel):
    id: str
    entity_type: str
    title: str
    snippet: str | None = None
    url: str
    score: float
    source: str


class SiteSearchResponse(BaseModel):
    query: str
    total_results: int
    results: list[SiteSearchItemResponse]
    page: int
    per_page: int
    has_more: bool


@router.get("/site", response_model=SiteSearchResponse)
async def site_search(
    q: str = Query(..., min_length=1, max_length=500, description="Search query"),
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(20, ge=1, le=100, description="Results per page"),
    db: AsyncSession = Depends(get_db),
):
    """Search across catalog, events, and announcements."""
    service = get_site_search_service(db)
    result = await service.search(query=q, page=page, per_page=per_page)
    return result.to_dict()
