import logging
from datetime import datetime, timedelta
from typing import List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from ....core.config import get_settings
from ....core.database import get_db
from ....models.overdrive import *
from ....models.user import User
from ....schemas.overdrive import *
from ....services.overdrive_service import *
from ..auth import get_current_user
from app.core.datetime_utils import utc_now

logger = logging.getLogger(__name__)
settings = get_settings()
router = APIRouter()

# =============================================================================

@router.get("/search", response_model=OverDriveSearchResponse)
async def search_catalog(
    q: str = Query(..., min_length=1, description="Search query"),
    limit: int = Query(25, ge=1, le=100, description="Results per page"),
    offset: int = Query(0, ge=0, description="Pagination offset"),
    format_type: str | None = Query(None, description="Filter by format"),
    sort: str = Query("relevance", description="Sort order"),
    _: None = Depends(require_overdrive_enabled),
):
    """
    Search the OverDrive catalog.

    Returns OverDrive-only results. For unified search including physical
    items, use the /catalog/unified endpoint.
    """
    service = get_overdrive_service()

    try:
        results = await service.search_catalog(
            query=q,
            limit=limit,
            offset=offset,
            format_type=format_type,
            sort=sort,
        )

        products = []
        for item in results.get("products", []):
            product = OverDriveSearchResult(
                id=item.get("id"),
                title=item.get("title", ""),
                subtitle=item.get("subtitle"),
                author=item.get("primaryCreator", {}).get("name"),
                authors=[c.get("name") for c in item.get("creators", [])],
                cover_url=item.get("images", {}).get("cover300Wide", {}).get("href"),
                description=item.get("shortDescription"),
                publisher=item.get("publisher", {}).get("name"),
                formats=[
                    {"id": f.get("id"), "name": f.get("name"), "available": True}
                    for f in item.get("formats", [])
                ],
                subjects=[s.get("value") for s in item.get("subjects", [])],
            )
            products.append(product)

        return OverDriveSearchResponse(
            total_items=results.get("totalItems", 0),
            offset=offset,
            limit=limit,
            products=products,
        )

    except OverDriveError as e:
        logger.error(f"OverDrive search failed: {e}")
        return OverDriveSearchResponse(
            total_items=0,
            offset=offset,
            limit=limit,
            products=[],
        )


@router.get("/availability/{overdrive_id}", response_model=OverDriveAvailability)
async def get_availability(
    overdrive_id: str,
    db: AsyncSession = Depends(get_db),
    _: None = Depends(require_overdrive_enabled),
):
    """
    Get real-time availability for an OverDrive product.

    Returns copies owned, available, number of holds, and estimated wait time.
    """
    # Check cache first
    cache_result = await db.execute(
        select(OverDriveAvailabilityCache).where(
            OverDriveAvailabilityCache.overdrive_product_id == overdrive_id,
            OverDriveAvailabilityCache.expires_at > utc_now(),
        )
    )
    cached = cache_result.scalar_one_or_none()

    if cached:
        return OverDriveAvailability(
            overdrive_id=overdrive_id,
            copies_owned=cached.copies_owned,
            copies_available=cached.copies_available,
            number_of_holds=cached.number_of_holds,
            estimated_wait_days=cached.estimated_wait_days,
            is_available=cached.copies_available > 0,
            availability_status="available" if cached.copies_available > 0 else "wait_list",
        )

    # Fetch from API
    service = get_overdrive_service()

    try:
        avail_data = await service.get_availability(overdrive_id)

        if not avail_data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Product not found",
            )

        copies_owned = avail_data.get("copiesOwned", 0)
        copies_available = avail_data.get("copiesAvailable", 0)
        number_of_holds = avail_data.get("numberOfHolds", 0)
        estimated_wait = avail_data.get("estimatedWaitDays")

        # Cache the result
        cache_ttl = settings.overdrive_availability_cache_ttl
        new_cache = OverDriveAvailabilityCache(
            overdrive_product_id=overdrive_id,
            copies_owned=copies_owned,
            copies_available=copies_available,
            number_of_holds=number_of_holds,
            estimated_wait_days=estimated_wait,
            expires_at=utc_now() + timedelta(seconds=cache_ttl),
        )

        # Upsert cache entry
        existing_cache = await db.execute(
            select(OverDriveAvailabilityCache).where(
                OverDriveAvailabilityCache.overdrive_product_id == overdrive_id
            )
        )
        if existing_cache.scalar_one_or_none():
            await db.execute(
                select(OverDriveAvailabilityCache)
                .where(OverDriveAvailabilityCache.overdrive_product_id == overdrive_id)
            )
            # Update existing
            result = await db.execute(
                select(OverDriveAvailabilityCache).where(
                    OverDriveAvailabilityCache.overdrive_product_id == overdrive_id
                )
            )
            cache_entry = result.scalar_one()
            cache_entry.copies_owned = copies_owned
            cache_entry.copies_available = copies_available
            cache_entry.number_of_holds = number_of_holds
            cache_entry.estimated_wait_days = estimated_wait
            cache_entry.cached_at = utc_now()
            cache_entry.expires_at = utc_now() + timedelta(seconds=cache_ttl)
        else:
            db.add(new_cache)

        await db.commit()

        return OverDriveAvailability(
            overdrive_id=overdrive_id,
            copies_owned=copies_owned,
            copies_available=copies_available,
            number_of_holds=number_of_holds,
            estimated_wait_days=estimated_wait,
            is_available=copies_available > 0,
            availability_status="available" if copies_available > 0 else "wait_list",
        )

    except OverDriveError as e:
        logger.error(f"Failed to get availability: {e}")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to fetch availability",
        )


