"""Catalog cover image fetching and population endpoints."""

import logging

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....models.catalog import CatalogItem, ItemStatus
from ....models.user import User, UserRole
from ....schemas.catalog import (
    CatalogItemResponse, CoverPopulateResponse, CoverPopulateResultItem, CoverStatsResponse,
)
from ..auth import get_current_user
from .common import _get_catalog_item_with_images, require_staff_role

logger = logging.getLogger(__name__)

router = APIRouter()

@router.get("/{item_id}/fetch-cover", response_model=CatalogItemResponse)
@limiter.limit("30/minute")
@router.post("/{item_id}/fetch-cover", response_model=CatalogItemResponse)
@limiter.limit("30/minute")
async def fetch_cover_for_item(
    request: Request,
    item_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """
    Fetch and update cover image for a single catalog item.

    Tries multiple sources:
    1. Open Library (by ISBN)
    2. Google Books (by ISBN)
    3. Google Books (by title/author)

    Requires staff or admin role.
    """
    from ...services.cover_service import get_cover_url

    item = await get_or_404(db, CatalogItem, item_id, "Item not found")

    # Fetch cover URL
    cover_url = await get_cover_url(
        isbn=item.isbn,
        title=item.title,
        author=item.author,
    )

    if cover_url:
        item.cover_url = cover_url
        await db.commit()
        await invalidate_catalog_cache()
        logger.info(f"Updated cover for catalog item {item_id}: {cover_url}")
    else:
        logger.info(f"No cover found for catalog item {item_id}")

    # Re-fetch with eager loading for response serialization
    result = await db.execute(
        select(CatalogItem).where(CatalogItem.id == item_id).options(selectinload(CatalogItem.images))
    )
    return result.scalar_one()


@router.post("/covers/populate", response_model=CoverPopulateResponse)
@limiter.limit("5/minute")
async def populate_covers_batch(
    request: Request,
    limit: int = Query(50, ge=1, le=200, description="Max items to process"),
    overwrite: bool = Query(False, description="Overwrite existing covers"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """
    Batch populate cover images for catalog items.

    Fetches covers from Open Library and Google Books for items
    that don't have covers (or all items if overwrite=True).

    Returns summary of updated items.

    Requires staff or admin role.
    """
    from ...services.cover_service import get_cover_url

    # Query items without covers (or all if overwrite)
    query = select(CatalogItem).order_by(CatalogItem.id)
    if not overwrite:
        query = query.where(
            (CatalogItem.cover_url == None) | (CatalogItem.cover_url == "")
        )
    query = query.limit(limit)

    result = await db.execute(query)
    items = result.scalars().all()

    updated = 0
    failed = 0
    skipped = 0
    results = []

    for item in items:
        try:
            cover_url = await get_cover_url(
                isbn=item.isbn,
                title=item.title,
                author=item.author,
            )

            if cover_url:
                item.cover_url = cover_url
                updated += 1
                results.append({
                    "id": item.id,
                    "title": item.title,
                    "status": "updated",
                    "cover_url": cover_url,
                })
            else:
                skipped += 1
                results.append({
                    "id": item.id,
                    "title": item.title,
                    "status": "no_cover_found",
                })
        except Exception as e:
            failed += 1
            logger.error(f"Failed to fetch cover for item {item.id}: {e}")
            results.append({
                "id": item.id,
                "title": item.title,
                "status": "error",
                "error": str(e),
            })

    if updated > 0:
        await db.commit()
        await invalidate_catalog_cache()

    return {
        "processed": len(items),
        "updated": updated,
        "skipped": skipped,
        "failed": failed,
        "results": results,
    }


@router.get("/covers/stats", response_model=CoverStatsResponse)
@limiter.limit("30/minute")
async def get_cover_stats(
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """
    Get statistics about catalog cover images.

    Returns counts of items with and without covers.
    """
    # Count items with covers
    with_covers_query = select(func.count(CatalogItem.id)).where(
        (CatalogItem.cover_url != None) & (CatalogItem.cover_url != "")
    )
    with_covers_result = await db.execute(with_covers_query)
    with_covers = with_covers_result.scalar() or 0

    # Count items without covers
    without_covers_query = select(func.count(CatalogItem.id)).where(
        (CatalogItem.cover_url == None) | (CatalogItem.cover_url == "")
    )
    without_covers_result = await db.execute(without_covers_query)
    without_covers = without_covers_result.scalar() or 0

    # Count items with ISBN (potential for cover lookup)
    with_isbn_query = select(func.count(CatalogItem.id)).where(
        (CatalogItem.isbn != None) & (CatalogItem.isbn != "") &
        ((CatalogItem.cover_url == None) | (CatalogItem.cover_url == ""))
    )
    with_isbn_result = await db.execute(with_isbn_query)
    with_isbn_no_cover = with_isbn_result.scalar() or 0

    total = with_covers + without_covers
    coverage_percent = (with_covers / total * 100) if total > 0 else 0

    return {
        "total_items": total,
        "with_covers": with_covers,
        "without_covers": without_covers,
        "with_isbn_no_cover": with_isbn_no_cover,
        "coverage_percent": round(coverage_percent, 1),
    }


