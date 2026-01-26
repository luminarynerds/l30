import logging
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

logger = logging.getLogger(__name__)

from ...core.cache import (
    get_cached,
    invalidate_catalog_cache,
    make_cache_key,
    set_cached,
)
from ...core.database import get_db
from ...core.rate_limit import limiter
from ...models.catalog import CatalogItem, ItemStatus, ItemType
from ...models.user import User, UserRole
from ...schemas.catalog import (CatalogItemCreate, CatalogItemResponse,
                                CatalogItemUpdate)
from .auth import get_current_user

router = APIRouter(prefix="/catalog", tags=["catalog"])


async def require_staff_role(current_user: User = Depends(get_current_user)) -> User:
    """Dependency that requires the user to have staff or admin role."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Staff or admin role required"
        )
    return current_user


@router.get("", response_model=dict)
@limiter.limit("60/minute")
async def search_catalog(
    request: Request,
    q: str | None = Query(None, description="Search query"),
    item_type: ItemType | None = Query(None),
    status: ItemStatus | None = Query(None),
    year_min: int | None = Query(None, description="Minimum publication year"),
    year_max: int | None = Query(None, description="Maximum publication year"),
    location: str | None = Query(None, description="Filter by location"),
    is_new: bool = Query(False, description="Show only new arrivals (last 30 days)"),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    # Build cache key from search parameters
    cache_key = make_cache_key(
        "catalog:search",
        query=q,
        item_type=item_type.value if item_type else None,
        status=status.value if status else None,
        year_min=year_min,
        year_max=year_max,
        location=location,
        is_new=is_new,
        page=page,
        per_page=per_page,
    )

    # Check cache first
    cached_result = await get_cached(cache_key)
    if cached_result:
        return cached_result

    query = select(CatalogItem)
    count_query = select(func.count(CatalogItem.id))

    # Search filter
    if q:
        search = f"%{q}%"
        search_filter = or_(
            CatalogItem.title.ilike(search),
            CatalogItem.author.ilike(search),
            CatalogItem.isbn.ilike(search),
            CatalogItem.subjects.ilike(search),
        )
        query = query.where(search_filter)
        count_query = count_query.where(search_filter)

    # Type filter
    if item_type:
        query = query.where(CatalogItem.item_type == item_type)
        count_query = count_query.where(CatalogItem.item_type == item_type)

    # Status filter
    if status:
        query = query.where(CatalogItem.status == status)
        count_query = count_query.where(CatalogItem.status == status)

    # Publication year range filter
    if year_min is not None:
        query = query.where(CatalogItem.publication_year >= year_min)
        count_query = count_query.where(CatalogItem.publication_year >= year_min)
    if year_max is not None:
        query = query.where(CatalogItem.publication_year <= year_max)
        count_query = count_query.where(CatalogItem.publication_year <= year_max)

    # Location filter
    if location:
        query = query.where(CatalogItem.location.ilike(f"%{location}%"))
        count_query = count_query.where(CatalogItem.location.ilike(f"%{location}%"))

    # New arrivals filter (last 30 days)
    if is_new:
        from datetime import datetime, timedelta

        thirty_days_ago = datetime.utcnow() - timedelta(days=30)
        query = query.where(CatalogItem.created_at >= thirty_days_ago)
        count_query = count_query.where(CatalogItem.created_at >= thirty_days_ago)

    # Get total count
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Pagination
    offset = (page - 1) * per_page
    query = query.offset(offset).limit(per_page).order_by(CatalogItem.title)

    result = await db.execute(query)
    items = result.scalars().all()

    response_data = {
        "items": [CatalogItemResponse.model_validate(item).model_dump() for item in items],
        "total": total,
        "page": page,
        "per_page": per_page,
        "pages": (total + per_page - 1) // per_page,
    }

    # Cache the result for 5 minutes
    await set_cached(cache_key, response_data, ttl_seconds=300)

    return response_data


@router.get("/barcode/{barcode}", response_model=CatalogItemResponse)
@limiter.limit("120/minute")
async def get_catalog_item_by_barcode(
    request: Request, barcode: str, db: AsyncSession = Depends(get_db)
):
    """Look up a catalog item by its barcode. Used for self-checkout."""
    result = await db.execute(
        select(CatalogItem).where(CatalogItem.barcode == barcode)
    )
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found with that barcode")
    return item


@router.get("/{item_id}", response_model=CatalogItemResponse)
@limiter.limit("120/minute")
async def get_catalog_item(request: Request, item_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(CatalogItem).where(CatalogItem.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return item


@router.post("", response_model=CatalogItemResponse)
async def create_catalog_item(
    item_in: CatalogItemCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Create a new catalog item. Requires staff or admin role."""
    item = CatalogItem(**item_in.model_dump())
    db.add(item)
    try:
        await db.commit()
        await db.refresh(item)

        # Invalidate catalog search cache since results may have changed
        await invalidate_catalog_cache()
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail="Failed to create catalog item")

    return item


@router.patch("/{item_id}", response_model=CatalogItemResponse)
async def update_catalog_item(
    item_id: int,
    item_in: CatalogItemUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Update a catalog item. Requires staff or admin role."""
    result = await db.execute(select(CatalogItem).where(CatalogItem.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    update_data = item_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(item, field, value)

    await db.commit()
    await db.refresh(item)

    # Invalidate catalog search cache since item data may have changed
    await invalidate_catalog_cache()

    return item


@router.delete("/{item_id}")
async def delete_catalog_item(
    item_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Delete a catalog item. Requires staff or admin role."""
    result = await db.execute(select(CatalogItem).where(CatalogItem.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    await db.delete(item)
    await db.commit()

    # Invalidate catalog search cache since item was removed
    await invalidate_catalog_cache()

    return {"ok": True}


@router.get("/special/new-arrivals", response_model=dict)
@limiter.limit("60/minute")
async def get_new_arrivals(
    request: Request,
    days: int = Query(30, ge=1, le=90, description="Days back to look"),
    per_page: int = Query(20, ge=1, le=100),
    page: int = Query(1, ge=1),
    db: AsyncSession = Depends(get_db),
):
    """Get items added in the last N days, sorted by newest first"""
    from datetime import datetime, timedelta

    cutoff_date = datetime.utcnow() - timedelta(days=days)

    count_query = select(func.count(CatalogItem.id)).where(
        CatalogItem.created_at >= cutoff_date
    )
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    offset = (page - 1) * per_page
    query = (
        select(CatalogItem)
        .where(CatalogItem.created_at >= cutoff_date)
        .order_by(CatalogItem.created_at.desc())
        .offset(offset)
        .limit(per_page)
    )

    result = await db.execute(query)
    items = result.scalars().all()

    return {
        "items": [CatalogItemResponse.model_validate(item) for item in items],
        "total": total,
        "page": page,
        "per_page": per_page,
        "pages": (total + per_page - 1) // per_page,
        "days": days,
    }
