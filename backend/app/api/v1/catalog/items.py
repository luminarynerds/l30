"""Catalog item CRUD, listing, and retrieval endpoints."""

import logging

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.cache import get_cached, invalidate_catalog_cache, make_cache_key, set_cached
from ....core.database import get_db
from ....core.pagination_config import PaginationDefaults
from ....core.exceptions import InternalServerError
from ....core.error_codes import ErrorCode
from ....core.shortcuts import get_or_404
from ....core.rate_limit import limiter
from ....models.catalog import CatalogImage, CatalogItem, ItemStatus, ItemType, CatalogingStatus, SensitivityLevel
from ....models.user import User, UserRole
from ....schemas.catalog import (
    CatalogItemCreate, CatalogItemResponse, CatalogItemUpdate,
    CatalogNewArrivalsResponse, CatalogPaginatedResponse,
    DuplicateCheckRequest, DuplicateCheckResponse,
)
from ..auth import get_current_user, get_optional_user
from .common import _escape_ilike, _execute_catalog_search, _get_catalog_item_with_images, require_staff_role, check_for_duplicates

logger = logging.getLogger(__name__)

router = APIRouter()

@router.post("/check-duplicates", response_model=DuplicateCheckResponse)
@limiter.limit("60/minute")
async def check_catalog_duplicates(
    request: Request,
    check_request: DuplicateCheckRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """
    Check for potential duplicate catalog items before creating/updating.

    Checks by:
    1. ISBN exact match (confidence: 1.0)
    2. Title + Author match (confidence: 0.85-1.0)
    3. Title-only exact match (confidence: 0.6)

    Staff-only endpoint.
    """
    if not check_request.isbn and not check_request.title:
        raise HTTPException(
            status_code=400,
            detail="At least ISBN or title is required for duplicate check"
        )

    duplicates = await check_for_duplicates(
        db=db,
        isbn=check_request.isbn,
        title=check_request.title,
        author=check_request.author,
        exclude_id=check_request.exclude_id,
    )

    has_duplicates = len(duplicates) > 0

    # Generate message
    message = None
    if has_duplicates:
        if duplicates[0].match_type == "isbn":
            message = f"Found {len(duplicates)} item(s) with matching ISBN"
        elif duplicates[0].match_type == "title_author":
            message = f"Found {len(duplicates)} item(s) with similar title and author"
        else:
            message = f"Found {len(duplicates)} item(s) with matching title"

    return DuplicateCheckResponse(
        has_duplicates=has_duplicates,
        duplicates=duplicates,
        message=message,
    )



@router.get("", response_model=CatalogPaginatedResponse)
@limiter.limit("60/minute")
async def list_catalog_root(
    request: Request,
    q: str | None = Query(None, description="Search query - searches title, author, description, subjects"),
    title: str | None = Query(None, description="Filter by title (partial match)"),
    author: str | None = Query(None, description="Filter by author (partial match)"),
    subject: str | None = Query(None, description="Filter by subject (partial match)"),
    publication_year: int | None = Query(None, description="Filter by exact publication year"),
    item_type: ItemType | None = Query(None),
    status: ItemStatus | None = Query(None),
    year_min: int | None = Query(None, description="Minimum publication year"),
    year_max: int | None = Query(None, description="Maximum publication year"),
    location: str | None = Query(None, description="Filter by location"),
    cataloging_status: CatalogingStatus | None = Query(None, description="Filter by cataloging status"),
    sensitivity_level: SensitivityLevel | None = Query(None, description="Filter by sensitivity level"),
    is_new: bool = Query(False, description="Show only new arrivals (last 30 days)"),
    is_large_print: bool | None = Query(None, description="Filter by large print editions"),
    sort_by: str | None = Query(None, description="Sort by field: relevance, title, author, year"),
    sort_direction: str | None = Query(None, description="Sort direction: asc or desc"),
    page: int = Query(1, ge=1),
    per_page: int = Query(PaginationDefaults.DEFAULT_PAGE_SIZE, ge=1, le=PaginationDefaults.MAX_PAGE_SIZE),
    include_facets: bool = Query(False, description="Include facet counts in response"),
    db: AsyncSession = Depends(get_db),
    current_user: User | None = Depends(get_optional_user),
):
    """List all catalog items with optional filtering. Root endpoint - delegates to shared search logic."""
    return await _execute_catalog_search(
        db=db, q=q, title=title, author=author, subject=subject,
        publication_year=publication_year, item_type=item_type, status=status,
        year_min=year_min, year_max=year_max, location=location,
        cataloging_status=cataloging_status, sensitivity_level=sensitivity_level,
        is_new=is_new, is_large_print=is_large_print,
        sort_by=sort_by, sort_direction=sort_direction,
        page=page, per_page=per_page, current_user=current_user,
        include_facets=include_facets,
    )


@router.get("/items", response_model=CatalogPaginatedResponse)
@limiter.limit("60/minute")
async def list_catalog_items(
    request: Request,
    q: str | None = Query(None, description="Search query - searches title, author, description, subjects"),
    title: str | None = Query(None, description="Filter by title (partial match)"),
    author: str | None = Query(None, description="Filter by author (partial match)"),
    subject: str | None = Query(None, description="Filter by subject (partial match)"),
    publication_year: int | None = Query(None, description="Filter by exact publication year"),
    item_type: ItemType | None = Query(None),
    status: ItemStatus | None = Query(None),
    year_min: int | None = Query(None, description="Minimum publication year"),
    year_max: int | None = Query(None, description="Maximum publication year"),
    location: str | None = Query(None, description="Filter by location"),
    cataloging_status: CatalogingStatus | None = Query(None, description="Filter by cataloging status (cataloged, uncataloged, in_progress)"),
    sensitivity_level: SensitivityLevel | None = Query(None, description="Filter by sensitivity level (public, sensitive, confidential)"),
    is_new: bool = Query(False, description="Show only new arrivals (last 30 days)"),
    is_large_print: bool | None = Query(None, description="Filter by large print editions"),
    sort_by: str | None = Query(None, description="Sort by field: relevance, title, author, year"),
    sort_direction: str | None = Query(None, description="Sort direction: asc or desc"),
    page: int = Query(1, ge=1),
    per_page: int = Query(PaginationDefaults.DEFAULT_PAGE_SIZE, ge=1, le=PaginationDefaults.MAX_PAGE_SIZE),
    include_facets: bool = Query(False, description="Include facet counts in response"),
    db: AsyncSession = Depends(get_db),
    current_user: User | None = Depends(get_optional_user),
):
    """List all catalog items with optional filtering."""
    return await _execute_catalog_search(
        db=db, q=q, title=title, author=author, subject=subject,
        publication_year=publication_year, item_type=item_type, status=status,
        year_min=year_min, year_max=year_max, location=location,
        cataloging_status=cataloging_status, sensitivity_level=sensitivity_level,
        is_new=is_new, is_large_print=is_large_print,
        sort_by=sort_by, sort_direction=sort_direction,
        page=page, per_page=per_page, current_user=current_user,
        include_facets=include_facets,
    )


@router.get("/books", response_model=CatalogPaginatedResponse)
@limiter.limit("60/minute")
async def list_books(
    request: Request,
    q: str | None = Query(None, description="Search query"),
    status: ItemStatus | None = Query(None),
    year_min: int | None = Query(None, description="Minimum publication year"),
    year_max: int | None = Query(None, description="Maximum publication year"),
    location: str | None = Query(None, description="Filter by location"),
    is_new: bool = Query(False, description="Show only new arrivals (last 30 days)"),
    is_large_print: bool | None = Query(None, description="Filter by large print editions"),
    page: int = Query(1, ge=1),
    per_page: int = Query(PaginationDefaults.DEFAULT_PAGE_SIZE, ge=1, le=PaginationDefaults.MAX_PAGE_SIZE),
    db: AsyncSession = Depends(get_db),
):
    """
    List books from the catalog.

    Convenience endpoint that filters to item_type=book.
    Supports the same search and filtering options as /search.
    """
    # Build cache key
    cache_key = make_cache_key(
        "catalog:books",
        query=q,
        status=status.value if status else None,
        year_min=year_min,
        year_max=year_max,
        location=location,
        is_new=is_new,
        is_large_print=is_large_print,
        page=page,
        per_page=per_page,
    )

    # Check cache first
    cached_result = await get_cached(cache_key)
    if cached_result:
        return cached_result

    # NOTE: checkouts and holds tables don't exist in current schema
    query = select(CatalogItem)
    count_query = select(func.count(CatalogItem.id))

    # Always filter to books
    query = query.where(CatalogItem.item_type == ItemType.book)
    count_query = count_query.where(CatalogItem.item_type == ItemType.book)

    # Search filter
    if q:
        # SECURITY: Escape SQL ILIKE special characters to prevent injection
        q_escaped = q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        search = f"%{q_escaped}%"
        search_filter = or_(
            CatalogItem.title.ilike(search),
            CatalogItem.author.ilike(search),
            CatalogItem.subjects.ilike(search),
        )
        query = query.where(search_filter)
        count_query = count_query.where(search_filter)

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
        location_escaped = location.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        query = query.where(CatalogItem.location.ilike(f"%{location_escaped}%"))
        count_query = count_query.where(CatalogItem.location.ilike(f"%{location_escaped}%"))

    # Large print filter
    if is_large_print is not None:
        query = query.where(CatalogItem.is_large_print == is_large_print)
        count_query = count_query.where(CatalogItem.is_large_print == is_large_print)

    # New arrivals filter (last 30 days)
    if is_new:
        from datetime import datetime, timedelta, timezone

        thirty_days_ago = datetime.now(timezone.utc) - timedelta(days=30)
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


@router.get("/materials", response_model=CatalogPaginatedResponse)
@limiter.limit("60/minute")
async def list_materials(
    request: Request,
    type: str | None = Query(None, description="Material type (dvd, bluray, cd, vinyl, etc.)"),
    q: str | None = Query(None, description="Search query"),
    status: ItemStatus | None = Query(None),
    year_min: int | None = Query(None, description="Minimum publication year"),
    year_max: int | None = Query(None, description="Maximum publication year"),
    location: str | None = Query(None, description="Filter by location"),
    page: int = Query(1, ge=1),
    per_page: int = Query(PaginationDefaults.DEFAULT_PAGE_SIZE, ge=1, le=PaginationDefaults.MAX_PAGE_SIZE),
    db: AsyncSession = Depends(get_db),
):
    """
    List non-book materials (DVDs, Blu-rays, CDs, vinyl records, etc.).

    Query parameter 'type' allows filtering by specific material type.
    If no type is specified, returns all non-book items.
    """
    # Validate type if provided
    material_types = [
        ItemType.dvd, ItemType.bluray, ItemType.cd,
        ItemType.vinyl, ItemType.audiobook, ItemType.ebook,
        ItemType.magazine, ItemType.game, ItemType.equipment, ItemType.kit
    ]

    selected_type = None
    if type:
        try:
            selected_type = ItemType(type)
            if selected_type not in material_types:
                raise HTTPException(
                    status_code=400,
                    detail=f"Invalid material type: {type}. Use one of: {', '.join([t.value for t in material_types])}"
                )
        except ValueError:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid material type: {type}. Use one of: {', '.join([t.value for t in material_types])}"
            )

    # Build cache key
    cache_key = make_cache_key(
        "catalog:materials",
        type=type,
        query=q,
        status=status.value if status else None,
        year_min=year_min,
        year_max=year_max,
        location=location,
        page=page,
        per_page=per_page,
    )

    # Check cache first
    cached_result = await get_cached(cache_key)
    if cached_result:
        return cached_result

    # NOTE: checkouts and holds tables don't exist in current schema
    query = select(CatalogItem)
    count_query = select(func.count(CatalogItem.id))

    # Filter by material type if specified
    if selected_type:
        query = query.where(CatalogItem.item_type == selected_type)
        count_query = count_query.where(CatalogItem.item_type == selected_type)
    else:
        # If no type specified, exclude books
        query = query.where(CatalogItem.item_type != ItemType.book)
        count_query = count_query.where(CatalogItem.item_type != ItemType.book)

    # Search filter
    if q:
        q_escaped = q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        search = f"%{q_escaped}%"
        search_filter = or_(
            CatalogItem.title.ilike(search),
            CatalogItem.artist.ilike(search),
            CatalogItem.director.ilike(search),
            CatalogItem.subjects.ilike(search),
            CatalogItem.brand.ilike(search),
        )
        query = query.where(search_filter)
        count_query = count_query.where(search_filter)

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
        location_escaped = location.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        query = query.where(CatalogItem.location.ilike(f"%{location_escaped}%"))
        count_query = count_query.where(CatalogItem.location.ilike(f"%{location_escaped}%"))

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
    request: Request,
    barcode: str,
    db: AsyncSession = Depends(get_db),
    current_user: User | None = Depends(get_optional_user),
):
    """Look up a catalog item by its barcode. Used for self-checkout."""
    cache_key = make_cache_key("catalog:item:barcode", barcode=barcode, user_role=current_user.role.value if current_user else "public")
    cached_result = await get_cached(cache_key)
    if cached_result:
        return cached_result

    result = await db.execute(select(CatalogItem).where(CatalogItem.barcode == barcode))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found with that barcode")

    # Check visibility based on user role and item properties
    if item.cataloging_status == CatalogingStatus.UNCATALOGED and (
        not current_user or current_user.role not in [UserRole.STAFF, UserRole.ADMIN]
    ):
        raise HTTPException(status_code=404, detail="Item not found with that barcode")

    # Check sensitivity level
    if not current_user:
        # Public user: only see PUBLIC items
        if item.sensitivity_level != SensitivityLevel.PUBLIC:
            raise HTTPException(status_code=404, detail="Item not found with that barcode")
    elif current_user.role == UserRole.PATRON:
        # Patron: cannot see CONFIDENTIAL items
        if item.sensitivity_level == SensitivityLevel.CONFIDENTIAL:
            raise HTTPException(status_code=404, detail="Item not found with that barcode")

    response_data = CatalogItemResponse.model_validate(item)
    await set_cached(cache_key, response_data.model_dump(), ttl_seconds=300)
    return response_data


@router.get("/items/{item_id}", response_model=CatalogItemResponse)
@limiter.limit("120/minute")
async def get_catalog_item_by_id(
    request: Request,
    item_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User | None = Depends(get_optional_user),
):
    """Get a specific catalog item by ID."""
    cache_key = f"catalog:item:id:{item_id}:user:{current_user.role.value if current_user else 'public'}"
    cached_result = await get_cached(cache_key)
    if cached_result:
        return cached_result

    item = await _get_catalog_item_with_images(db, item_id)

    # Check visibility based on user role and item properties
    if item.cataloging_status == CatalogingStatus.UNCATALOGED and (
        not current_user or current_user.role not in [UserRole.STAFF, UserRole.ADMIN]
    ):
        raise HTTPException(status_code=404, detail="Item not found")

    # Check sensitivity level
    if not current_user:
        # Public user: only see PUBLIC items
        if item.sensitivity_level != SensitivityLevel.PUBLIC:
            raise HTTPException(status_code=404, detail="Item not found")
    elif current_user.role == UserRole.PATRON:
        # Patron: cannot see CONFIDENTIAL items
        if item.sensitivity_level == SensitivityLevel.CONFIDENTIAL:
            raise HTTPException(status_code=404, detail="Item not found")
    # STAFF and ADMIN can see all

    response_data = CatalogItemResponse.model_validate(item)
    await set_cached(cache_key, response_data.model_dump(), ttl_seconds=300)
    return response_data



@router.get("/special/new-arrivals", response_model=CatalogNewArrivalsResponse)
@limiter.limit("60/minute")
async def get_new_arrivals(
    request: Request,
    days: int = Query(30, ge=1, le=90, description="Days back to look"),
    per_page: int = Query(PaginationDefaults.DEFAULT_PAGE_SIZE, ge=1, le=PaginationDefaults.MAX_PAGE_SIZE),
    page: int = Query(1, ge=1),
    db: AsyncSession = Depends(get_db),
):
    """Get items added in the last N days, sorted by newest first"""
    from datetime import datetime, timedelta, timezone

    cutoff_date = datetime.now(timezone.utc) - timedelta(days=days)

    count_query = select(func.count(CatalogItem.id)).where(
        CatalogItem.created_at >= cutoff_date
    )
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    offset = (page - 1) * per_page
    query = (
        select(CatalogItem)
        .options(selectinload(CatalogItem.images))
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



@router.get("/bulk-update")
async def get_bulk_update_status(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get status of /bulk-update operation."""
    return {"status": "pending", "processed": 0, "total": 0}



@router.get("/{item_id}", response_model=CatalogItemResponse)
@limiter.limit("120/minute")
async def get_catalog_item(
    request: Request,
    item_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User | None = Depends(get_optional_user),
):
    """Get a specific catalog item by ID (backward compatibility endpoint)."""
    cache_key = f"catalog:item:id:{item_id}:user:{current_user.role.value if current_user else 'public'}"
    cached_result = await get_cached(cache_key)
    if cached_result:
        return cached_result

    item = await _get_catalog_item_with_images(db, item_id)

    # Check visibility based on user role and item properties
    if item.cataloging_status == CatalogingStatus.UNCATALOGED and (
        not current_user or current_user.role not in [UserRole.STAFF, UserRole.ADMIN]
    ):
        raise HTTPException(status_code=404, detail="Item not found")

    # Check sensitivity level
    if not current_user:
        # Public user: only see PUBLIC items
        if item.sensitivity_level != SensitivityLevel.PUBLIC:
            raise HTTPException(status_code=404, detail="Item not found")
    elif current_user.role == UserRole.PATRON:
        # Patron: cannot see CONFIDENTIAL items
        if item.sensitivity_level == SensitivityLevel.CONFIDENTIAL:
            raise HTTPException(status_code=404, detail="Item not found")
    # STAFF and ADMIN can see all

    response_data = CatalogItemResponse.model_validate(item)
    await set_cached(cache_key, response_data.model_dump(), ttl_seconds=300)
    return response_data



@router.post("", response_model=CatalogItemResponse, status_code=status.HTTP_201_CREATED)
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
        # Re-fetch with images eagerly loaded to avoid MissingGreenlet
        item = await _get_catalog_item_with_images(db, item.id)

        # Invalidate catalog search cache since results may have changed
        await invalidate_catalog_cache()
    except HTTPException:
        raise
    except Exception:
        await db.rollback()
        logger.exception("Failed to create catalog item")
        raise InternalServerError(code=ErrorCode.DATABASE_ERROR)

    return item


@router.patch("/{item_id}", response_model=CatalogItemResponse)
async def update_catalog_item(
    item_id: int,
    item_in: CatalogItemUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Update a catalog item. Requires staff or admin role."""
    item = await _get_catalog_item_with_images(db, item_id)

    update_data = item_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(item, field, value)

    await db.commit()
    # Re-fetch with images eagerly loaded to avoid MissingGreenlet
    item = await _get_catalog_item_with_images(db, item_id)

    # Invalidate catalog search cache since item data may have changed
    await invalidate_catalog_cache()

    return item


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_catalog_item(
    item_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Delete a catalog item. Requires staff or admin role."""
    item = await get_or_404(db, CatalogItem, item_id, "Item not found")

    await db.delete(item)
    await db.commit()

    # Invalidate catalog search cache since item was removed
    await invalidate_catalog_cache()


