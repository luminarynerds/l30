"""
Staff - Catalog Management API Endpoints

Provides endpoints for:
- Catalog search
- Catalog item CRUD
- MARC record enhancement with Google Books data
"""
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....models.catalog import CatalogItem
from ....models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ....models.user import User
from ....schemas.catalog import CatalogItemCreate, CatalogItemResponse, CatalogItemUpdate
from ....services.marc_enhancement_service import marc_enhancement_service
from ..dependencies import require_staff

router = APIRouter(prefix="/staff", tags=["staff-catalog"])


class CatalogSearchResponse(BaseModel):
    items: list[CatalogItemResponse]
    total: int
    page: int
    per_page: int
    pages: int


@router.get("/catalog/items", response_model=CatalogSearchResponse)
async def staff_list_catalog_items(
    q: Optional[str] = Query(None, description="Search query"),
    item_type: Optional[str] = Query(None, description="Filter by item type"),
    status: Optional[str] = Query(None, description="Filter by status"),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List catalog items with staff access. Alias for the search endpoint."""
    query = select(CatalogItem)
    count_query = select(func.count(CatalogItem.id))

    if q:
        search = f"%{q}%"
        search_filter = or_(
            CatalogItem.title.ilike(search),
            CatalogItem.author.ilike(search),
            CatalogItem.isbn.ilike(search),
            CatalogItem.barcode.ilike(search),
            CatalogItem.subjects.ilike(search),
        )
        query = query.where(search_filter)
        count_query = count_query.where(search_filter)

    if item_type:
        query = query.where(CatalogItem.item_type == item_type)
        count_query = count_query.where(CatalogItem.item_type == item_type)

    if status:
        query = query.where(CatalogItem.status == status)
        count_query = count_query.where(CatalogItem.status == status)

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    offset = (page - 1) * per_page
    query = query.offset(offset).limit(per_page).order_by(CatalogItem.title)

    result = await db.execute(query)
    items = result.scalars().all()

    return CatalogSearchResponse(
        items=[CatalogItemResponse.model_validate(item) for item in items],
        total=total,
        page=page,
        per_page=per_page,
        pages=(total + per_page - 1) // per_page if total > 0 else 0,
    )


@router.get("/catalog", response_model=CatalogSearchResponse)
async def staff_search_catalog(
    q: Optional[str] = Query(None, description="Search query"),
    item_type: Optional[str] = Query(None, description="Filter by item type"),
    status: Optional[str] = Query(None, description="Filter by status"),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Search catalog items with staff access."""
    query = select(CatalogItem)
    count_query = select(func.count(CatalogItem.id))

    if q:
        search = f"%{q}%"
        search_filter = or_(
            CatalogItem.title.ilike(search),
            CatalogItem.author.ilike(search),
            CatalogItem.isbn.ilike(search),
            CatalogItem.barcode.ilike(search),
            CatalogItem.subjects.ilike(search),
        )
        query = query.where(search_filter)
        count_query = count_query.where(search_filter)

    if item_type:
        query = query.where(CatalogItem.item_type == item_type)
        count_query = count_query.where(CatalogItem.item_type == item_type)

    if status:
        query = query.where(CatalogItem.status == status)
        count_query = count_query.where(CatalogItem.status == status)

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    offset = (page - 1) * per_page
    query = query.offset(offset).limit(per_page).order_by(CatalogItem.title)

    result = await db.execute(query)
    items = result.scalars().all()

    return CatalogSearchResponse(
        items=[CatalogItemResponse.model_validate(item) for item in items],
        total=total,
        page=page,
        per_page=per_page,
        pages=(total + per_page - 1) // per_page if total > 0 else 0,
    )


@router.post("/catalog", response_model=CatalogItemResponse, status_code=status.HTTP_201_CREATED)
async def staff_create_catalog_item(
    item_in: CatalogItemCreate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Create a new catalog item (staff only)."""
    item = CatalogItem(**item_in.model_dump())
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return item


@router.get("/catalog/{item_id}", response_model=CatalogItemResponse)
async def staff_get_catalog_item(
    item_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get a catalog item by ID (staff only)."""
    item = await get_or_404(db, CatalogItem, item_id, "Item not found")
    return item


@router.put("/catalog/{item_id}", response_model=CatalogItemResponse)
async def staff_update_catalog_item(
    item_id: int,
    item_in: CatalogItemUpdate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Update a catalog item (staff only)."""
    item = await get_or_404(db, CatalogItem, item_id, "Item not found")

    update_data = item_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(item, field, value)

    await db.commit()
    await db.refresh(item)
    return item


@router.delete("/catalog/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def staff_delete_catalog_item(
    item_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Delete a catalog item (staff only)."""
    item = await get_or_404(db, CatalogItem, item_id, "Item not found")

    # Check for active checkouts
    checkout_result = await db.execute(
        select(func.count(Checkout.id)).where(
            Checkout.item_id == item_id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
    )
    active_checkouts = checkout_result.scalar() or 0
    if active_checkouts > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot delete item with {active_checkouts} active checkout(s)",
        )

    # Check for pending holds
    hold_result = await db.execute(
        select(func.count(Hold.id)).where(
            Hold.item_id == item_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
    )
    active_holds = hold_result.scalar() or 0
    if active_holds > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot delete item with {active_holds} active hold(s)",
        )

    await db.delete(item)
    await db.commit()


# ============================================================================
# MARC Enhancement with Google Books
# ============================================================================

class MARCEnhancementRequest(BaseModel):
    """Request to enhance catalog item with Google Books data."""
    search_query: Optional[str] = None
    overwrite_existing: bool = False


class MARCEnhancementResponse(BaseModel):
    """Response with enhanced MARC metadata from Google Books."""
    description: Optional[str] = None
    page_count: Optional[int] = None
    publisher: Optional[str] = None
    publication_year: Optional[int] = None
    subjects: list[str] = []
    cover_url: Optional[str] = None
    categories: list[str] = []
    dewey_hint: Optional[str] = None


@router.post("/catalog/{item_id}/enhance-from-google-books", response_model=CatalogItemResponse)
async def enhance_catalog_item_from_google_books(
    item_id: int,
    request: MARCEnhancementRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Enhance catalog item metadata using Google Books API.

    This endpoint fetches comprehensive metadata from Google Books and updates
    the catalog item with enhanced information. Useful for improving MARC records
    with better descriptions, subjects, and classifications.

    Features:
    - Searches by ISBN (most reliable)
    - Falls back to title + author search
    - Pulls descriptions, page counts, publishers, subjects
    - Suggests Dewey classifications based on categories
    - Fetches cover images from Google Books

    Parameters:
    - search_query: Custom search query (optional, uses ISBN or title+author by default)
    - overwrite_existing: If true, overwrites existing field values (default: false)

    Returns:
    - Updated CatalogItem with enhanced metadata
    """
    item = await get_or_404(db, CatalogItem, item_id, "Item not found")

    # Fetch enhanced data from Google Books
    enhanced_item = await marc_enhancement_service.update_catalog_item_from_google_books(
        item,
        search_query=request.search_query,
        overwrite_existing=request.overwrite_existing
    )

    # Save updates
    await db.commit()
    await db.refresh(enhanced_item)

    return enhanced_item


@router.get("/catalog/{item_id}/google-books-preview")
async def preview_google_books_enhancement(
    item_id: int,
    search_query: Optional[str] = Query(None),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Preview what metadata would be fetched from Google Books without saving.

    Useful for reviewing changes before committing them to the database.

    Returns:
    - Dictionary with enhanced metadata fields
    - No changes are made to the database
    """
    item = await get_or_404(db, CatalogItem, item_id, "Item not found")

    # Fetch enhanced data without modifying item
    enhanced_data = await marc_enhancement_service.enhance_from_google_books(
        item,
        search_query=search_query
    )

    return {
        "item_id": item.id,
        "title": item.title,
        "author": item.author,
        "isbn": item.isbn,
        "enhanced_data": enhanced_data,
        "changes": {
            "description": bool(enhanced_data.get('description') and not item.description),
            "page_count": bool(enhanced_data.get('page_count') and not item.page_count),
            "publisher": bool(enhanced_data.get('publisher') and not item.publisher),
            "publication_year": bool(enhanced_data.get('publication_year') and not item.publication_year),
            "subjects": bool(enhanced_data.get('subjects') and not item.subjects),
            "cover_url": bool(enhanced_data.get('cover_url') and not item.cover_url),
            "dewey_hint": bool(enhanced_data.get('dewey_hint') and not item.dewey_decimal),
        }
    }


@router.post("/catalog/bulk-enhance-from-google-books")
async def bulk_enhance_catalog_from_google_books(
    item_ids: list[int],
    overwrite_existing: bool = False,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Enhance multiple catalog items from Google Books in bulk.

    Useful for improving metadata across the entire catalog or a subset.
    Returns counts of successfully enhanced items.

    Parameters:
    - item_ids: List of catalog item IDs to enhance
    - overwrite_existing: If true, overwrites existing field values

    Returns:
    - Summary with enhanced_count, skipped_count, error_count
    """
    enhanced_count = 0
    skipped_count = 0
    error_count = 0
    errors = []

    for item_id in item_ids:
        try:
            item = await get_or_404(db, CatalogItem, item_id, "Item not found")

            # Fetch and update
            await marc_enhancement_service.update_catalog_item_from_google_books(
                item,
                overwrite_existing=overwrite_existing
            )

            await db.commit()
            await db.refresh(item)
            enhanced_count += 1

        except HTTPException as e:
            if e.status_code == 404:
                skipped_count += 1
            else:
                error_count += 1
                errors.append({"item_id": item_id, "error": str(e.detail)})
        except Exception as e:
            error_count += 1
            errors.append({"item_id": item_id, "error": str(e)})

    return {
        "enhanced_count": enhanced_count,
        "skipped_count": skipped_count,
        "error_count": error_count,
        "errors": errors,
        "total": len(item_ids),
    }
