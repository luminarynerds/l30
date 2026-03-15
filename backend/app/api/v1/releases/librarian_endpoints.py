"""
Release Tracker API routes.
Handles author following, release tracking, and librarian acquisition.
"""

import asyncio
from datetime import date, datetime
from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from sqlalchemy import and_, exists, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....models.acquisition import (PurchaseOrder, PurchaseOrderItem,
                                   PurchaseOrderStatus)
from ....models.catalog import CatalogItem
from ....models.inventory import ItemCopy
from ....models.release_tracker import (AgeRating, ProfileType, ReleaseStatus,
                                       TrackerAuthor, TrackerBook, UserFollow)
from ....models.user import User, UserRole
from ....schemas.release_tracker import (AuthorCreate, AuthorResponse,
                                        AuthorSearchResult,
                                        AuthorSearchResultItem,
                                        AuthorSearchResultsResponse,
                                        AuthorUpdate,
                                        BookCreate, BookResponse,
                                        BookWithLibraryStatus,
                                        CreateAndFollowAuthorResponse,
                                        CreatePOFromReleasesRequest,
                                        CreatePOFromReleasesResponse,
                                        FollowCreate, FollowedAuthorItem,
                                        FollowedAuthorsResponse, FollowResponse,
                                        FollowUpdate, IngestionStats,
                                        LibrarianReleaseItem,
                                        LibrarianReleasesResponse,
                                        RefreshAllRequest,
                                        RefreshAuthorRequest, ReleaseFeedItem,
                                        ReleaseFeedResponse,
                                        StaffAuthorsResponse)
from ....services.google_books_fetcher import GoogleBooksFetcher
from ....services.release_ingestion import ReleaseIngestionService
from ..auth import get_current_user


router = APIRouter()



@router.get("/librarian/releases", response_model=LibrarianReleasesResponse)
async def get_librarian_releases(
    status: str | None = Query(None),
    library_status: str | None = Query(None),  # "new", "owned", "on_order"
    age_rating: str | None = Query(None),
    min_demand: int = Query(0, ge=0),
    page: int = Query(1, ge=1),
    per_page: int = Query(50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get releases for librarian acquisition view.
    Includes library status and demand scores.
    """
    require_staff(current_user)

    # Base query for upcoming releases
    query = select(TrackerBook).options(selectinload(TrackerBook.author))

    if status:
        query = query.where(TrackerBook.status == ReleaseStatus(status))
    else:
        query = query.where(TrackerBook.status == ReleaseStatus.UPCOMING)

    if age_rating:
        query = query.where(TrackerBook.age_rating == AgeRating(age_rating))

    # Count total before pagination
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Paginate
    offset = (page - 1) * per_page
    query = (
        query.order_by(TrackerBook.release_date.asc().nullslast())
        .offset(offset)
        .limit(per_page)
    )

    result = await db.execute(query)
    books = result.scalars().all()

    items = []
    for book in books:
        # Calculate library status
        lib_status = await _get_library_status(db, book.isbn_13)

        # Calculate demand score (follower count for this author)
        demand = await _get_demand_score(db, book.author_id)

        # Filter by library status if requested
        if library_status and lib_status != library_status:
            continue

        # Filter by minimum demand
        if demand < min_demand:
            continue

        items.append(
            LibrarianReleaseItem(
                book=BookResponse.model_validate(book),
                author_name=book.author.name if book.author else "Unknown",
                library_status=lib_status,
                demand_score=demand,
                catalog_item_id=await _get_catalog_id(db, book.isbn_13),
            )
        )

    return LibrarianReleasesResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
    )


@router.post("/librarian/create-po", response_model=CreatePOFromReleasesResponse, status_code=status.HTTP_201_CREATED)
async def create_po_from_releases(
    request: CreatePOFromReleasesRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Create a purchase order from tracked releases.

    Promotion Logic:
    1. For each book, check if ISBN exists in CatalogItem
    2. If not, create CatalogItem from TrackerBook data
    3. Create/use PurchaseOrder and add items
    """
    require_staff(current_user)

    # Find or create draft PO
    po = None
    if request.use_existing_draft:
        result = await db.execute(
            select(PurchaseOrder).where(
                PurchaseOrder.vendor_id == request.vendor_id,
                PurchaseOrder.fund_id == request.fund_id,
                PurchaseOrder.status == PurchaseOrderStatus.DRAFT,
                PurchaseOrder.created_by_id == current_user.id,
            )
        )
        po = result.scalar_one_or_none()

    if not po:
        # Generate PO number
        today = date.today()
        count_result = await db.execute(
            select(func.count(PurchaseOrder.id)).where(
                PurchaseOrder.created_at >= datetime(today.year, today.month, 1)
            )
        )
        count = (count_result.scalar() or 0) + 1
        po_number = f"PO-{today.strftime('%Y%m')}-{count:04d}"

        po = PurchaseOrder(
            po_number=po_number,
            vendor_id=request.vendor_id,
            fund_id=request.fund_id,
            status=PurchaseOrderStatus.DRAFT,
            created_by_id=current_user.id,
        )
        db.add(po)
        await db.flush()

    items_added = 0
    catalog_items_created = 0

    for book_id in request.tracker_book_ids:
        # Get the tracker book
        result = await db.execute(
            select(TrackerBook)
            .where(TrackerBook.id == book_id)
            .options(selectinload(TrackerBook.author))
        )
        book = result.scalar_one_or_none()

        if not book:
            continue

        # Promotion: Create catalog item if needed
        catalog_item = None
        if book.isbn_13:
            result = await db.execute(
                select(CatalogItem).where(CatalogItem.isbn == book.isbn_13)
            )
            catalog_item = result.scalar_one_or_none()

        if not catalog_item:
            catalog_item = CatalogItem(
                title=book.title,
                author=book.author.name if book.author else None,
                isbn=book.isbn_13,
                publisher=book.publisher,
                publication_year=book.release_date.year if book.release_date else None,
                description=book.description,
                cover_url=book.cover_url,
            )
            db.add(catalog_item)
            await db.flush()
            catalog_items_created += 1

        # Add PO item
        po_item = PurchaseOrderItem(
            purchase_order_id=po.id,
            title=book.title,
            author=book.author.name if book.author else None,
            isbn=book.isbn_13,
            quantity=1,
            unit_price=book.list_price or 0,
            catalog_item_id=catalog_item.id,
        )
        db.add(po_item)
        items_added += 1

    # Update PO total
    await db.flush()
    result = await db.execute(
        select(
            func.sum(PurchaseOrderItem.quantity * PurchaseOrderItem.unit_price)
        ).where(PurchaseOrderItem.purchase_order_id == po.id)
    )
    po.total_amount = result.scalar() or 0

    await db.commit()

    return CreatePOFromReleasesResponse(
        purchase_order_id=po.id,
        po_number=po.po_number,
        items_added=items_added,
        catalog_items_created=catalog_items_created,
    )


@router.post("/librarian/refresh-author/{author_id}", response_model=IngestionStats)
async def refresh_author(
    author_id: UUID,
    request: RefreshAuthorRequest | None = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Manually refresh an author's books from external sources"""
    require_staff(current_user)

    service = ReleaseIngestionService(db)
    stats = await service.process_author(author_id)
    await db.commit()

    return stats


@router.post("/librarian/refresh-all")
async def refresh_all_authors(
    background_tasks: BackgroundTasks,
    request: RefreshAllRequest | None = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Refresh all tracked authors (admin only).

    This operation runs in the background as it may take several minutes
    to fetch data from external APIs for all authors.
    """
    require_admin(current_user)

    force = request.force if request else False

    # Run in background to avoid blocking the request
    async def _refresh_all_in_background(force: bool):
        from ...core.database import AsyncSessionLocal
        from ...core.logging import get_logger
        logger = get_logger(__name__)

        try:
            async with AsyncSessionLocal() as bg_db:
                service = ReleaseIngestionService(bg_db)
                stats = await service.process_all_authors(force=force)
                logger.info(
                    "Background author refresh completed",
                    extra={
                        "authors_processed": stats.authors_processed,
                        "books_added": stats.books_added,
                        "books_updated": stats.books_updated,
                    }
                )
        except Exception as e:
            logger.error(f"Background author refresh failed: {e}", exc_info=True)

    background_tasks.add_task(asyncio.create_task, _refresh_all_in_background(force))

    return {
        "status": "started",
        "message": "Author refresh started in background. Check logs for progress.",
    }


