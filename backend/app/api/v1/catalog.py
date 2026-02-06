import logging
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from fastapi.responses import Response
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
from ...models.catalog import CatalogItem, ItemStatus, ItemType, CatalogingStatus, SensitivityLevel
from ...models.user import User, UserRole
from ...schemas.catalog import (
    BulkUpdateRequest,
    BulkUpdateResponse,
    CatalogAdvancedSearchResponse,
    CatalogItemCreate,
    CatalogItemResponse,
    CatalogItemUpdate,
    CatalogNewArrivalsResponse,
    CatalogPaginatedResponse,
    CatalogSimpleSearchResponse,
    CoverPopulateResponse,
    CoverPopulateResultItem,
    CoverStatsResponse,
    DuplicateCandidate,
    DuplicateCheckRequest,
    DuplicateCheckResponse,
)
from ...services.catalog_marc_service import catalog_marc_service
from .auth import get_current_user

router = APIRouter(prefix="/catalog", tags=["catalog"])


async def require_staff_role(current_user: User = Depends(get_current_user)) -> User:
    """Dependency that requires the user to have staff or admin role."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Staff or admin role required"
        )
    return current_user


async def check_for_duplicates(
    db: AsyncSession,
    isbn: str | None = None,
    title: str | None = None,
    author: str | None = None,
    exclude_id: int | None = None,
) -> list[DuplicateCandidate]:
    """
    Check for potential duplicate catalog items.

    Args:
        db: Database session
        isbn: ISBN to check for exact match
        title: Title for fuzzy matching
        author: Author for fuzzy matching
        exclude_id: Item ID to exclude from results (for updates)

    Returns:
        List of potential duplicate candidates with match confidence scores
    """
    duplicates = []

    # 1. ISBN exact match (highest confidence)
    if isbn:
        clean_isbn = isbn.replace("-", "").replace(" ", "").strip()
        if clean_isbn:
            query = select(CatalogItem).where(
                func.replace(func.replace(CatalogItem.isbn, "-", ""), " ", "") == clean_isbn
            )
            if exclude_id:
                query = query.where(CatalogItem.id != exclude_id)

            result = await db.execute(query)
            items = result.scalars().all()

            for item in items:
                duplicates.append(DuplicateCandidate(
                    id=item.id,
                    title=item.title,
                    author=item.author,
                    isbn=item.isbn,
                    item_type=item.item_type,
                    publication_year=item.publication_year,
                    match_type="isbn",
                    match_confidence=1.0,
                ))

    # 2. Title + Author match (high confidence)
    if title and author and not duplicates:
        # Clean and normalize for comparison
        title_clean = title.lower().strip()
        author_clean = author.lower().strip()

        # Escape SQL ILIKE special characters
        title_escaped = title_clean.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        author_escaped = author_clean.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")

        query = select(CatalogItem).where(
            func.lower(CatalogItem.title).ilike(f"%{title_escaped}%"),
            func.lower(CatalogItem.author).ilike(f"%{author_escaped}%"),
        )
        if exclude_id:
            query = query.where(CatalogItem.id != exclude_id)

        result = await db.execute(query)
        items = result.scalars().all()

        for item in items:
            # Calculate similarity (simple approach)
            title_match = title_clean in (item.title or "").lower() or (item.title or "").lower() in title_clean
            author_match = author_clean in (item.author or "").lower() or (item.author or "").lower() in author_clean

            if title_match and author_match:
                # Calculate confidence based on exact vs partial match
                confidence = 0.85
                if title_clean == (item.title or "").lower():
                    confidence += 0.1
                if author_clean == (item.author or "").lower():
                    confidence += 0.05

                duplicates.append(DuplicateCandidate(
                    id=item.id,
                    title=item.title,
                    author=item.author,
                    isbn=item.isbn,
                    item_type=item.item_type,
                    publication_year=item.publication_year,
                    match_type="title_author",
                    match_confidence=min(confidence, 1.0),
                ))

    # 3. Title-only match (lower confidence, only if no other matches)
    elif title and not duplicates:
        title_clean = title.lower().strip()
        title_escaped = title_clean.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")

        query = select(CatalogItem).where(
            func.lower(CatalogItem.title) == title_clean
        )
        if exclude_id:
            query = query.where(CatalogItem.id != exclude_id)

        result = await db.execute(query)
        items = result.scalars().all()

        for item in items:
            duplicates.append(DuplicateCandidate(
                id=item.id,
                title=item.title,
                author=item.author,
                isbn=item.isbn,
                item_type=item.item_type,
                publication_year=item.publication_year,
                match_type="title",
                match_confidence=0.6,
            ))

    # Sort by confidence descending
    duplicates.sort(key=lambda x: x.match_confidence, reverse=True)

    return duplicates[:10]  # Limit to top 10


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


@router.post("/bulk-update", response_model=BulkUpdateResponse)
@limiter.limit("10/minute")
async def bulk_update_catalog_items(
    request: Request,
    bulk_request: BulkUpdateRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """
    Bulk update multiple catalog items.

    Supports updating: status, location, subjects.
    Maximum 100 items per request.

    Staff-only endpoint.
    """
    allowed_fields = {"status", "location", "subjects"}

    # Validate update fields
    invalid_fields = set(bulk_request.updates.keys()) - allowed_fields
    if invalid_fields:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid fields for bulk update: {', '.join(invalid_fields)}. Allowed: {', '.join(allowed_fields)}"
        )

    if not bulk_request.updates:
        raise HTTPException(status_code=400, detail="No updates provided")

    # Validate status if provided
    if "status" in bulk_request.updates:
        try:
            ItemStatus(bulk_request.updates["status"])
        except ValueError:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid status: {bulk_request.updates['status']}"
            )

    success_count = 0
    failure_count = 0
    errors = []

    for item_id in bulk_request.item_ids:
        try:
            result = await db.execute(select(CatalogItem).where(CatalogItem.id == item_id))
            item = result.scalar_one_or_none()

            if not item:
                failure_count += 1
                errors.append({"id": item_id, "error": "Item not found"})
                continue

            # Apply updates
            for field, value in bulk_request.updates.items():
                if field == "status":
                    item.status = ItemStatus(value)
                else:
                    setattr(item, field, value)

            success_count += 1

        except Exception as e:
            failure_count += 1
            errors.append({"id": item_id, "error": str(e)})
            logger.error(f"Error updating item {item_id}: {e}")

    if success_count > 0:
        await db.commit()
        await invalidate_catalog_cache()

    return BulkUpdateResponse(
        success_count=success_count,
        failure_count=failure_count,
        errors=errors,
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
    sort_by: str | None = Query(None, description="Sort by field: relevance, title, author, year"),
    sort_direction: str | None = Query(None, description="Sort direction: asc or desc"),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User | None = Depends(lambda: None),
):
    """List all catalog items with optional filtering. Root endpoint - delegates to /items."""
    query = select(CatalogItem)
    count_query = select(func.count(CatalogItem.id))

    # Search filter
    if q:
        # SECURITY: Escape SQL ILIKE special characters to prevent injection
        # Replace % and _ with escaped versions to treat them as literals
        q_escaped = q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        search = f"%{q_escaped}%"
        search_filter = or_(
            CatalogItem.title.ilike(search),
            CatalogItem.author.ilike(search),
            CatalogItem.description.ilike(search),
        )
        query = query.where(search_filter)
        count_query = count_query.where(search_filter)

    # Title filter
    if title:
        title_escaped = title.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        query = query.where(CatalogItem.title.ilike(f"%{title_escaped}%"))
        count_query = count_query.where(CatalogItem.title.ilike(f"%{title_escaped}%"))

    # Author filter
    if author:
        author_escaped = author.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        query = query.where(CatalogItem.author.ilike(f"%{author_escaped}%"))
        count_query = count_query.where(CatalogItem.author.ilike(f"%{author_escaped}%"))

    # Subject filter
    if subject:
        subject_escaped = subject.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        query = query.where(CatalogItem.subjects.ilike(f"%{subject_escaped}%"))
        count_query = count_query.where(CatalogItem.subjects.ilike(f"%{subject_escaped}%"))

    # Year filters
    if publication_year:
        query = query.where(CatalogItem.publication_year == publication_year)
        count_query = count_query.where(CatalogItem.publication_year == publication_year)

    if year_min:
        query = query.where(CatalogItem.publication_year >= year_min)
        count_query = count_query.where(CatalogItem.publication_year >= year_min)

    if year_max:
        query = query.where(CatalogItem.publication_year <= year_max)
        count_query = count_query.where(CatalogItem.publication_year <= year_max)

    # Type filter
    if item_type:
        query = query.where(CatalogItem.item_type == item_type)
        count_query = count_query.where(CatalogItem.item_type == item_type)

    # Status filter
    if status:
        query = query.where(CatalogItem.status == status)
        count_query = count_query.where(CatalogItem.status == status)

    # Location filter
    if location:
        location_escaped = location.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        query = query.where(CatalogItem.location.ilike(f"%{location_escaped}%"))
        count_query = count_query.where(CatalogItem.location.ilike(f"%{location_escaped}%"))

    # New arrivals filter
    if is_new:
        from datetime import datetime, timedelta
        thirty_days_ago = datetime.utcnow() - timedelta(days=30)
        query = query.where(CatalogItem.created_at >= thirty_days_ago)
        count_query = count_query.where(CatalogItem.created_at >= thirty_days_ago)

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    offset = (page - 1) * per_page

    # Apply sorting
    sort_column = CatalogItem.id  # Default sort
    if sort_by == "title":
        sort_column = CatalogItem.title
    elif sort_by == "author":
        sort_column = CatalogItem.author
    elif sort_by == "year":
        sort_column = CatalogItem.publication_year
    # For relevance, keep default id sort (could be improved with full-text search scoring)

    if sort_direction == "asc":
        query = query.offset(offset).limit(per_page).order_by(sort_column.asc())
    else:
        query = query.offset(offset).limit(per_page).order_by(sort_column.desc())

    result = await db.execute(query)
    items = result.scalars().all()

    total_pages = (total + per_page - 1) // per_page if per_page > 0 else 0
    return CatalogPaginatedResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
        pages=total_pages,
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
    sort_by: str | None = Query(None, description="Sort by field: relevance, title, author, year"),
    sort_direction: str | None = Query(None, description="Sort direction: asc or desc"),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User | None = Depends(lambda: None),
):
    """List all catalog items with optional filtering. Alias for the search endpoint."""
    # Build cache key from search parameters
    cache_key = make_cache_key(
        "catalog:search",
        query=q,
        title=title,
        author=author,
        subject=subject,
        publication_year=publication_year,
        item_type=item_type.value if item_type else None,
        status=status.value if status else None,
        year_min=year_min,
        year_max=year_max,
        location=location,
        cataloging_status=cataloging_status.value if cataloging_status else None,
        sensitivity_level=sensitivity_level.value if sensitivity_level else None,
        is_new=is_new,
        sort_by=sort_by,
        sort_direction=sort_direction,
        page=page,
        per_page=per_page,
        user_role=current_user.role.value if current_user else None,
    )

    # Check cache first
    cached_result = await get_cached(cache_key)
    if cached_result:
        return cached_result

    query = select(CatalogItem)
    count_query = select(func.count(CatalogItem.id))

    # Search filter
    if q:
        # SECURITY: Escape SQL ILIKE special characters to prevent injection
        # Replace % and _ with escaped versions to treat them as literals
        q_escaped = q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        search = f"%{q_escaped}%"
        search_filter = or_(
            CatalogItem.title.ilike(search),
            CatalogItem.author.ilike(search),
            CatalogItem.description.ilike(search),
            CatalogItem.artist.ilike(search),
            CatalogItem.director.ilike(search),
            CatalogItem.isbn.ilike(search),
            CatalogItem.subjects.ilike(search),
            CatalogItem.brand.ilike(search),
        )
        query = query.where(search_filter)
        count_query = count_query.where(search_filter)

    # Individual field filters
    if title:
        # SECURITY: Escape SQL ILIKE special characters
        title_escaped = title.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        query = query.where(CatalogItem.title.ilike(f"%{title_escaped}%"))
        count_query = count_query.where(CatalogItem.title.ilike(f"%{title_escaped}%"))

    if author:
        # SECURITY: Escape SQL ILIKE special characters
        author_escaped = author.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        query = query.where(CatalogItem.author.ilike(f"%{author_escaped}%"))
        count_query = count_query.where(CatalogItem.author.ilike(f"%{author_escaped}%"))

    if subject:
        # SECURITY: Escape SQL ILIKE special characters
        subject_escaped = subject.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        query = query.where(CatalogItem.subjects.ilike(f"%{subject_escaped}%"))
        count_query = count_query.where(CatalogItem.subjects.ilike(f"%{subject_escaped}%"))

    if publication_year is not None:
        query = query.where(CatalogItem.publication_year == publication_year)
        count_query = count_query.where(CatalogItem.publication_year == publication_year)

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
        # SECURITY: Escape SQL ILIKE special characters to prevent injection
        location_escaped = location.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        query = query.where(CatalogItem.location.ilike(f"%{location_escaped}%"))
        count_query = count_query.where(CatalogItem.location.ilike(f"%{location_escaped}%"))

    # Cataloging status filter - applies role-based visibility rules
    if cataloging_status:
        query = query.where(CatalogItem.cataloging_status == cataloging_status)
        count_query = count_query.where(CatalogItem.cataloging_status == cataloging_status)
    else:
        # By default, hide UNCATALOGED items from public/patron users, allow for staff/admin
        if not current_user or current_user.role not in [UserRole.STAFF, UserRole.ADMIN]:
            query = query.where(CatalogItem.cataloging_status == CatalogingStatus.CATALOGED)
            count_query = count_query.where(CatalogItem.cataloging_status == CatalogingStatus.CATALOGED)

    # Sensitivity level filter - applies role-based access control
    if sensitivity_level:
        query = query.where(CatalogItem.sensitivity_level == sensitivity_level)
        count_query = count_query.where(CatalogItem.sensitivity_level == sensitivity_level)
    else:
        # Apply role-based sensitivity filtering
        if not current_user:
            # Public user: only see PUBLIC items
            query = query.where(CatalogItem.sensitivity_level == SensitivityLevel.PUBLIC)
            count_query = count_query.where(CatalogItem.sensitivity_level == SensitivityLevel.PUBLIC)
        elif current_user.role == UserRole.PATRON:
            # Patron: see PUBLIC and SENSITIVE items (but not CONFIDENTIAL)
            query = query.where(
                (CatalogItem.sensitivity_level == SensitivityLevel.PUBLIC) |
                (CatalogItem.sensitivity_level == SensitivityLevel.SENSITIVE)
            )
            count_query = count_query.where(
                (CatalogItem.sensitivity_level == SensitivityLevel.PUBLIC) |
                (CatalogItem.sensitivity_level == SensitivityLevel.SENSITIVE)
            )
        # STAFF and ADMIN can see all sensitivity levels (no filter applied)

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

    # Apply sorting
    sort_column = CatalogItem.title  # Default sort
    if sort_by == "title":
        sort_column = CatalogItem.title
    elif sort_by == "author":
        sort_column = CatalogItem.author
    elif sort_by == "year":
        sort_column = CatalogItem.publication_year
    elif sort_by == "relevance":
        sort_column = CatalogItem.id  # Relevance defaults to id order

    if sort_direction == "asc":
        query = query.offset(offset).limit(per_page).order_by(sort_column.asc())
    else:
        query = query.offset(offset).limit(per_page).order_by(sort_column.desc())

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
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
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
        page=page,
        per_page=per_page,
    )

    # Check cache first
    cached_result = await get_cached(cache_key)
    if cached_result:
        return cached_result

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
    per_page: int = Query(20, ge=1, le=100),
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
    sort_by: str | None = Query(None, description="Sort by field: relevance, title, author, year"),
    sort_direction: str | None = Query(None, description="Sort direction: asc or desc"),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User | None = Depends(lambda: None),
):
    # Build cache key from search parameters
    cache_key = make_cache_key(
        "catalog:search",
        query=q,
        title=title,
        author=author,
        subject=subject,
        publication_year=publication_year,
        item_type=item_type.value if item_type else None,
        status=status.value if status else None,
        year_min=year_min,
        year_max=year_max,
        location=location,
        is_new=is_new,
        sort_by=sort_by,
        sort_direction=sort_direction,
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
        # SECURITY: Escape SQL ILIKE special characters to prevent injection
        # Replace % and _ with escaped versions to treat them as literals
        q_escaped = q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        search = f"%{q_escaped}%"
        search_filter = or_(
            CatalogItem.title.ilike(search),
            CatalogItem.author.ilike(search),
            CatalogItem.description.ilike(search),
            CatalogItem.artist.ilike(search),
            CatalogItem.director.ilike(search),
            CatalogItem.isbn.ilike(search),
            CatalogItem.subjects.ilike(search),
            CatalogItem.brand.ilike(search),
        )
        query = query.where(search_filter)
        count_query = count_query.where(search_filter)

    # Individual field filters
    if title:
        # SECURITY: Escape SQL ILIKE special characters
        title_escaped = title.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        query = query.where(CatalogItem.title.ilike(f"%{title_escaped}%"))
        count_query = count_query.where(CatalogItem.title.ilike(f"%{title_escaped}%"))

    if author:
        # SECURITY: Escape SQL ILIKE special characters
        author_escaped = author.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        query = query.where(CatalogItem.author.ilike(f"%{author_escaped}%"))
        count_query = count_query.where(CatalogItem.author.ilike(f"%{author_escaped}%"))

    if subject:
        # SECURITY: Escape SQL ILIKE special characters
        subject_escaped = subject.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        query = query.where(CatalogItem.subjects.ilike(f"%{subject_escaped}%"))
        count_query = count_query.where(CatalogItem.subjects.ilike(f"%{subject_escaped}%"))

    if publication_year is not None:
        query = query.where(CatalogItem.publication_year == publication_year)
        count_query = count_query.where(CatalogItem.publication_year == publication_year)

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
        # SECURITY: Escape SQL ILIKE special characters to prevent injection
        location_escaped = location.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        query = query.where(CatalogItem.location.ilike(f"%{location_escaped}%"))
        count_query = count_query.where(CatalogItem.location.ilike(f"%{location_escaped}%"))

    # Cataloging status filter - applies role-based visibility rules
    if cataloging_status:
        query = query.where(CatalogItem.cataloging_status == cataloging_status)
        count_query = count_query.where(CatalogItem.cataloging_status == cataloging_status)
    else:
        # By default, hide UNCATALOGED items from public/patron users, allow for staff/admin
        if not current_user or current_user.role not in [UserRole.STAFF, UserRole.ADMIN]:
            query = query.where(CatalogItem.cataloging_status == CatalogingStatus.CATALOGED)
            count_query = count_query.where(CatalogItem.cataloging_status == CatalogingStatus.CATALOGED)

    # Sensitivity level filter - applies role-based access control
    if sensitivity_level:
        query = query.where(CatalogItem.sensitivity_level == sensitivity_level)
        count_query = count_query.where(CatalogItem.sensitivity_level == sensitivity_level)
    else:
        # Apply role-based sensitivity filtering
        if not current_user:
            # Public user: only see PUBLIC items
            query = query.where(CatalogItem.sensitivity_level == SensitivityLevel.PUBLIC)
            count_query = count_query.where(CatalogItem.sensitivity_level == SensitivityLevel.PUBLIC)
        elif current_user.role == UserRole.PATRON:
            # Patron: see PUBLIC and SENSITIVE items (but not CONFIDENTIAL)
            query = query.where(
                (CatalogItem.sensitivity_level == SensitivityLevel.PUBLIC) |
                (CatalogItem.sensitivity_level == SensitivityLevel.SENSITIVE)
            )
            count_query = count_query.where(
                (CatalogItem.sensitivity_level == SensitivityLevel.PUBLIC) |
                (CatalogItem.sensitivity_level == SensitivityLevel.SENSITIVE)
            )
        # STAFF and ADMIN can see all sensitivity levels (no filter applied)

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

    # Apply sorting
    sort_column = CatalogItem.title  # Default sort
    if sort_by == "title":
        sort_column = CatalogItem.title
    elif sort_by == "author":
        sort_column = CatalogItem.author
    elif sort_by == "year":
        sort_column = CatalogItem.publication_year
    elif sort_by == "relevance":
        sort_column = CatalogItem.id  # Relevance defaults to id order

    if sort_direction == "asc":
        query = query.offset(offset).limit(per_page).order_by(sort_column.asc())
    else:
        query = query.offset(offset).limit(per_page).order_by(sort_column.desc())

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
    current_user: User | None = Depends(lambda: None),
):
    """Look up a catalog item by its barcode. Used for self-checkout."""
    cache_key = make_cache_key("catalog:item:barcode", barcode=barcode, user_role=current_user.role.value if current_user else "public")
    cached_result = await get_cached(cache_key)
    if cached_result:
        return cached_result

    result = await db.execute(
        select(CatalogItem).where(CatalogItem.barcode == barcode)
    )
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
    current_user: User | None = Depends(lambda: None),
):
    """Get a specific catalog item by ID."""
    cache_key = f"catalog:item:id:{item_id}:user:{current_user.role.value if current_user else 'public'}"
    cached_result = await get_cached(cache_key)
    if cached_result:
        return cached_result

    result = await db.execute(select(CatalogItem).where(CatalogItem.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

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


@router.get("/{item_id}", response_model=CatalogItemResponse)
@limiter.limit("120/minute")
async def get_catalog_item(
    request: Request,
    item_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User | None = Depends(lambda: None),
):
    """Get a specific catalog item by ID (backward compatibility endpoint)."""
    cache_key = f"catalog:item:id:{item_id}:user:{current_user.role.value if current_user else 'public'}"
    cached_result = await get_cached(cache_key)
    if cached_result:
        return cached_result

    result = await db.execute(select(CatalogItem).where(CatalogItem.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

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
        await db.refresh(item)

        # Invalidate catalog search cache since results may have changed
        await invalidate_catalog_cache()
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to create catalog item")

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
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")

    update_data = item_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(item, field, value)

    await db.commit()
    await db.refresh(item)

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
    result = await db.execute(select(CatalogItem).where(CatalogItem.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")

    await db.delete(item)
    await db.commit()

    # Invalidate catalog search cache since item was removed
    await invalidate_catalog_cache()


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
    per_page: int = Query(20, ge=1, le=100),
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

    # Build base query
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


@router.get("/special/new-arrivals", response_model=CatalogNewArrivalsResponse)
@limiter.limit("60/minute")
async def get_new_arrivals(
    request: Request,
    days: int = Query(30, ge=1, le=90, description="Days back to look"),
    per_page: int = Query(20, ge=1, le=100),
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


@router.get("/{item_id}/marc", response_class=Response)
@limiter.limit("30/minute")
async def export_item_marc(
    request: Request,
    item_id: int,
    format: str = Query("binary", description="Export format: binary, marcxml, or dc"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """
    Export a single catalog item as MARC21 record.

    Staff-only endpoint for exporting catalog records for ILS integration.

    Formats:
    - binary: MARC21 binary format (.mrc)
    - marcxml: MARCXML format
    - dc: Dublin Core XML format
    """
    result = await db.execute(select(CatalogItem).where(CatalogItem.id == item_id))
    item = result.scalar_one_or_none()

    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    try:
        if format == "binary":
            record = catalog_marc_service.create_marc_record(item)
            marc_data = catalog_marc_service.export_marc21(record)
            return Response(
                content=marc_data,
                media_type="application/marc",
                headers={
                    "Content-Disposition": f"attachment; filename=LSC-CAT-{item.id:08d}.mrc"
                },
            )
        elif format == "marcxml":
            record = catalog_marc_service.create_marc_record(item)
            marc_xml = catalog_marc_service.export_marcxml(record)
            return Response(
                content=marc_xml,
                media_type="application/xml",
                headers={
                    "Content-Disposition": f"attachment; filename=LSC-CAT-{item.id:08d}.xml"
                },
            )
        elif format == "dc":
            dc_xml = catalog_marc_service.export_dublin_core(item)
            return Response(
                content=dc_xml,
                media_type="application/xml",
                headers={
                    "Content-Disposition": f"attachment; filename=LSC-CAT-{item.id:08d}-dc.xml"
                },
            )
        else:
            raise HTTPException(
                status_code=400,
                detail="Invalid format. Use 'binary', 'marcxml', or 'dc'",
            )
    except Exception as e:
        logger.error(f"Failed to export MARC for item {item_id}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to generate MARC record")


@router.get("/export/marc", response_class=Response)
@limiter.limit("10/minute")
async def export_catalog_marc_batch(
    request: Request,
    format: str = Query("binary", description="Export format: binary or marcxml"),
    item_type: ItemType | None = Query(None, description="Filter by item type"),
    status: ItemStatus | None = Query(None, description="Filter by status"),
    location: str | None = Query(None, description="Filter by location"),
    limit: int = Query(100, ge=1, le=1000, description="Max items to export"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """
    Export catalog items as batch MARC21 records.

    Staff-only endpoint for bulk exporting catalog records for ILS integration.

    Supports filtering by type, status, and location.
    Maximum 1000 records per export.
    """
    query = select(CatalogItem).order_by(CatalogItem.id)

    # Apply filters
    if item_type:
        query = query.where(CatalogItem.item_type == item_type)
    if status:
        query = query.where(CatalogItem.status == status)
    if location:
        location_escaped = location.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        query = query.where(CatalogItem.location.ilike(f"%{location_escaped}%"))

    query = query.limit(limit)

    result = await db.execute(query)
    items = result.scalars().all()

    if not items:
        raise HTTPException(status_code=404, detail="No items found matching criteria")

    try:
        if format == "binary":
            records = [catalog_marc_service.create_marc_record(item) for item in items]
            marc_data = catalog_marc_service.export_marc21_batch(records)
            return Response(
                content=marc_data,
                media_type="application/marc",
                headers={
                    "Content-Disposition": f"attachment; filename=LSC-catalog-export-{len(items)}-records.mrc"
                },
            )
        elif format == "marcxml":
            records = [catalog_marc_service.create_marc_record(item) for item in items]
            marc_xml = catalog_marc_service.export_marcxml_batch(records)
            return Response(
                content=marc_xml,
                media_type="application/xml",
                headers={
                    "Content-Disposition": f"attachment; filename=LSC-catalog-export-{len(items)}-records.xml"
                },
            )
        else:
            raise HTTPException(
                status_code=400,
                detail="Invalid format. Use 'binary' or 'marcxml'",
            )
    except Exception as e:
        logger.error(f"Failed to export batch MARC: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to generate MARC records")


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

    result = await db.execute(select(CatalogItem).where(CatalogItem.id == item_id))
    item = result.scalar_one_or_none()

    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    # Fetch cover URL
    cover_url = await get_cover_url(
        isbn=item.isbn,
        title=item.title,
        author=item.author,
    )

    if cover_url:
        item.cover_url = cover_url
        await db.commit()
        await db.refresh(item)
        await invalidate_catalog_cache()
        logger.info(f"Updated cover for catalog item {item_id}: {cover_url}")
    else:
        logger.info(f"No cover found for catalog item {item_id}")

    return item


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


@router.get("/bulk-update")
async def get_bulk_update_status(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get status of /bulk-update operation."""
    return {"status": "pending", "processed": 0, "total": 0}



@router.get("/check-duplicates")
async def check_check_duplicates(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Check status for /check-duplicates."""
    return {"status": "ok"}



@router.get("/covers/populate")
async def get_covers_populate(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /covers/populate information."""
    # TODO: Implement based on domain logic
    return {"status": "ok"}

