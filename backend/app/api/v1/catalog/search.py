"""Catalog search, suggest, and advanced search endpoints."""

import logging

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.cache import get_cached, make_cache_key, set_cached
from ....core.database import get_db
from ....core.rate_limit import limiter
from ....models.catalog import CatalogItem, ItemStatus, ItemType, CatalogingStatus, SensitivityLevel
from ....models.user import User, UserRole
from ....schemas.catalog import (
    CatalogAdvancedSearchResponse, CatalogPaginatedResponse,
    CatalogSimpleSearchResponse, SearchFacets, SuggestResponse,
)
from ..auth import get_current_user, get_optional_user
from .common import _escape_ilike, _execute_catalog_search

logger = logging.getLogger(__name__)

router = APIRouter()

@router.get("/search", response_model=CatalogPaginatedResponse)
@limiter.limit("60/minute")
async def search_catalog(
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
    """Search catalog items with filtering, caching, and role-based access control."""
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


@router.get("/suggest", response_model=SuggestResponse)
@limiter.limit("60/minute")
async def suggest_catalog(
    request: Request,
    q: str = Query(..., min_length=1, description="Search prefix for autocomplete"),
    limit: int = Query(10, ge=1, le=20, description="Maximum number of suggestions"),
    db: AsyncSession = Depends(get_db),
):
    """
    Get autocomplete suggestions for catalog search.

    Returns title and author completions matching the given prefix.
    Public endpoint - no authentication required.
    """
    from ...services.catalog_search_service import catalog_search_service

    suggestions = await catalog_search_service.get_suggestions(db=db, query=q, limit=limit)
    return SuggestResponse(suggestions=suggestions)



@router.get("/advanced-search", response_model=dict)
async def get_advanced_search_options(
    db: AsyncSession = Depends(get_db),
):
    """
    Get available options and documentation for advanced catalog search.

    Returns supported fields, operators, and example queries.
    """
    return {
        "supported_fields": ["title", "author", "artist", "director", "subject", "isbn", "publisher", "brand", "platform"],
        "supported_operators": ["AND", "OR", "NOT"],
        "filters": {
            "item_type": "book|dvd|audiobook|magazine|digital",
            "status": "available|checked_out|on_order",
            "publication_year_min": "integer",
            "publication_year_max": "integer",
            "location": "string"
        },
        "pagination": {
            "page": "integer (minimum 1)",
            "per_page": "integer (1-100, default 20)"
        },
        "example_request": {
            "queries": [
                {"field": "title", "value": "python", "operator": "AND"},
                {"field": "author", "value": "guido", "operator": "OR"}
            ],
            "filters": {
                "item_type": "book",
                "status": "available"
            }
        }
    }



@router.post("/advanced-search", response_model=CatalogAdvancedSearchResponse)
@limiter.limit("60/minute")
async def advanced_catalog_search(
    request: Request,
    search_params: dict,
    page: int = Query(1, ge=1),
    per_page: int = Query(PaginationDefaults.DEFAULT_PAGE_SIZE, ge=1, le=PaginationDefaults.MAX_PAGE_SIZE),
    db: AsyncSession = Depends(get_db),
):
    """
    Advanced catalog search with Boolean operators and field-specific searches.

    Request body example:
    {
        "queries": [
            {"field": "title", "value": "python", "operator": "AND"},
            {"field": "author", "value": "guido", "operator": "OR"},
            {"field": "subject", "value": "programming", "operator": "AND"}
        ],
        "filters": {
            "item_type": "book",
            "status": "available",
            "publication_year_min": 2020,
            "publication_year_max": 2024,
            "location": "Adult Fiction"
        }
    }

    Supported fields: title, author, artist, director, subject, isbn, publisher, brand, platform
    Supported operators: AND, OR, NOT
    """
    from sqlalchemy import and_, or_, not_

    queries = search_params.get("queries", [])
    filters = search_params.get("filters", {})

    if not queries:
        raise HTTPException(
            status_code=400,
            detail="At least one search query is required",
        )

    cache_key = make_cache_key(
        "catalog:advanced-search",
        search_params=search_params,
        page=page,
        per_page=per_page,
    )
    cached_result = await get_cached(cache_key)
    if cached_result:
        return cached_result

    # Build base query — eager load relationships to prevent N+1
    # NOTE: checkouts and holds tables don't exist in current schema
    query = select(CatalogItem)
    count_query = select(func.count(CatalogItem.id))

    # Build search conditions
    search_conditions = []

    for idx, q in enumerate(queries):
        field = q.get("field")
        value = q.get("value")
        operator = q.get("operator", "AND").upper()

        if not field or not value:
            continue

        # Escape SQL ILIKE special characters
        value_escaped = value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        search = f"%{value_escaped}%"

        # Map field to database column
        field_map = {
            "title": CatalogItem.title,
            "author": CatalogItem.author,
            "artist": CatalogItem.artist,
            "director": CatalogItem.director,
            "subject": CatalogItem.subjects,
            "isbn": CatalogItem.isbn,
            "publisher": CatalogItem.publisher,
            "brand": CatalogItem.brand,
            "platform": CatalogItem.platform,
        }

        if field not in field_map:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid field: {field}. Supported: {', '.join(field_map.keys())}",
            )

        field_condition = field_map[field].ilike(search)

        # Handle NOT operator
        if operator == "NOT":
            field_condition = not_(field_condition)

        search_conditions.append({"condition": field_condition, "operator": operator})

    # Combine search conditions with operators
    if search_conditions:
        combined_condition = search_conditions[0]["condition"]

        for i in range(1, len(search_conditions)):
            condition_obj = search_conditions[i]
            operator = search_conditions[i - 1]["operator"]

            if operator == "OR":
                combined_condition = or_(combined_condition, condition_obj["condition"])
            else:  # AND (default) or NOT (already handled)
                combined_condition = and_(combined_condition, condition_obj["condition"])

        query = query.where(combined_condition)
        count_query = count_query.where(combined_condition)

    # Apply filters
    if filters.get("item_type"):
        try:
            item_type = ItemType(filters["item_type"])
            query = query.where(CatalogItem.item_type == item_type)
            count_query = count_query.where(CatalogItem.item_type == item_type)
        except ValueError:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid item_type: {filters['item_type']}",
            )

    if filters.get("status"):
        try:
            status_filter = ItemStatus(filters["status"])
            query = query.where(CatalogItem.status == status_filter)
            count_query = count_query.where(CatalogItem.status == status_filter)
        except ValueError:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid status: {filters['status']}",
            )

    if filters.get("publication_year_min"):
        year_min = int(filters["publication_year_min"])
        query = query.where(CatalogItem.publication_year >= year_min)
        count_query = count_query.where(CatalogItem.publication_year >= year_min)

    if filters.get("publication_year_max"):
        year_max = int(filters["publication_year_max"])
        query = query.where(CatalogItem.publication_year <= year_max)
        count_query = count_query.where(CatalogItem.publication_year <= year_max)

    if filters.get("location"):
        location = filters["location"]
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
        "search_params": search_params,
    }
    await set_cached(cache_key, response_data, ttl_seconds=300)
    return response_data


@router.get("/search/advanced", response_model=CatalogSimpleSearchResponse)
@limiter.limit("60/minute")
@router.post("/search/advanced", response_model=CatalogSimpleSearchResponse)
@limiter.limit("60/minute")
async def simple_advanced_search(
    request: Request,
    search_params: dict,
    db: AsyncSession = Depends(get_db),
):
    """
    Simplified advanced catalog search endpoint.

    Request body example:
    {
        "title": "Python",
        "author": "Smith",
        "subject": "Programming",
        "isbn": "978-0-123456-78-9",
        "publisher": "O'Reilly",
        "operator": "AND",
        "exclude_subject": "Beginner",
        "item_type": "book",
        "status": "available",
        "year_min": 2020,
        "year_max": 2024,
        "location": "Main Library",
        "page": 1,
        "per_page": 20
    }

    All fields are optional except at least one search field should be provided.
    """
    from ...services.catalog_search_service import catalog_search_service

    # Extract search parameters
    title = search_params.get("title")
    author = search_params.get("author")
    subject = search_params.get("subject")
    isbn = search_params.get("isbn")
    publisher = search_params.get("publisher")
    operator = search_params.get("operator", "AND")
    exclude_subject = search_params.get("exclude_subject")
    item_type_str = search_params.get("item_type")
    status_str = search_params.get("status")
    year_min = search_params.get("year_min")
    year_max = search_params.get("year_max")
    location = search_params.get("location")
    page = search_params.get("page", 1)
    per_page = search_params.get("per_page", 20)

    # Convert string to enums if provided
    item_type = None
    if item_type_str:
        try:
            item_type = ItemType(item_type_str)
        except ValueError:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid item_type: {item_type_str}",
            )

    item_status = None
    if status_str:
        try:
            item_status = ItemStatus(status_str)
        except ValueError:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid status: {status_str}",
            )

    # Perform search using the service
    items, total = await catalog_search_service.advanced_search_with_count(
        db=db,
        title=title,
        author=author,
        subject=subject,
        isbn=isbn,
        publisher=publisher,
        operator=operator,
        exclude_subject=exclude_subject,
        item_type=item_type,
        status=item_status,
        year_min=year_min,
        year_max=year_max,
        location=location,
        page=page,
        per_page=per_page,
    )

    return {
        "results": [CatalogItemResponse.model_validate(item).model_dump() for item in items],
        "total": total,
        "page": page,
        "per_page": per_page,
        "pages": (total + per_page - 1) // per_page if total > 0 else 0,
    }


