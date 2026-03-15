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



async def _get_library_status(db: AsyncSession, isbn: str | None) -> str:
    """
    Determine library status for a book by ISBN.

    Returns: "new", "owned", or "on_order"
    """
    if not isbn:
        return "new"

    # Check if in inventory
    result = await db.execute(
        select(
            exists().where(
                and_(
                    CatalogItem.isbn == isbn,
                    ItemCopy.catalog_item_id == CatalogItem.id,
                )
            )
        )
    )
    if result.scalar():
        return "owned"

    # Check if on order
    result = await db.execute(
        select(
            exists().where(
                and_(
                    PurchaseOrderItem.isbn == isbn,
                    PurchaseOrder.id == PurchaseOrderItem.purchase_order_id,
                    PurchaseOrder.status.in_(
                        [
                            PurchaseOrderStatus.DRAFT,
                            PurchaseOrderStatus.PENDING_APPROVAL,
                            PurchaseOrderStatus.APPROVED,
                            PurchaseOrderStatus.SUBMITTED,
                        ]
                    ),
                )
            )
        )
    )
    if result.scalar():
        return "on_order"

    return "new"


async def _get_demand_score(db: AsyncSession, author_id: UUID) -> int:
    """Get the number of users following an author"""
    result = await db.execute(
        select(func.count(UserFollow.id)).where(UserFollow.author_id == author_id)
    )
    return result.scalar() or 0


async def _get_catalog_id(db: AsyncSession, isbn: str | None) -> int | None:
    """Get catalog item ID by ISBN if it exists"""
    if not isbn:
        return None

    result = await db.execute(select(CatalogItem.id).where(CatalogItem.isbn == isbn))
    return result.scalar_one_or_none()


# Import timedelta at top
from datetime import timedelta


@router.get("/librarian/create-po")
async def get_librarian_create_po(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get information about creating purchase orders from releases.

    Returns metadata about the create-po endpoint including:
    - Required fields
    - Available vendors
    - Available funds
    - Draft PO status
    """
    require_staff(current_user)

    # Get available vendors
    from ...models.acquisition import Vendor
    vendors_result = await db.execute(
        select(Vendor).where(Vendor.is_active == True).order_by(Vendor.name)
    )
    vendors = vendors_result.scalars().all()

    # Get available funds
    from ...models.acquisition import Fund
    funds_result = await db.execute(
        select(Fund).where(Fund.is_active == True).order_by(Fund.name)
    )
    funds = funds_result.scalars().all()

    # Get draft POs for this user
    draft_pos_result = await db.execute(
        select(PurchaseOrder).where(
            PurchaseOrder.created_by_id == current_user.id,
            PurchaseOrder.status == PurchaseOrderStatus.DRAFT,
        )
    )
    draft_pos = draft_pos_result.scalars().all()

    return {
        "endpoint": "POST /releases/librarian/create-po",
        "description": "Create purchase order from tracked releases",
        "required_fields": ["tracker_book_ids", "vendor_id", "fund_id"],
        "optional_fields": ["use_existing_draft"],
        "available_vendors": [{"id": v.id, "name": v.name} for v in vendors],
        "available_funds": [{"id": f.id, "name": f.name, "balance": str(f.balance)} for f in funds],
        "draft_pos": [{"id": po.id, "po_number": po.po_number, "total_amount": str(po.total_amount)} for po in draft_pos],
    }



@router.get("/librarian/refresh-all")
async def get_librarian_refresh_all(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get information about the refresh-all authors operation.

    Returns metadata about tracked authors and last refresh times.
    """
    require_admin(current_user)

    # Count tracked authors
    author_count_result = await db.execute(
        select(func.count(TrackerAuthor.id)).where(TrackerAuthor.is_active == True)
    )
    active_author_count = author_count_result.scalar() or 0

    # Get recently updated authors
    recent_updates_result = await db.execute(
        select(TrackerAuthor)
        .where(TrackerAuthor.last_fetched_at.isnot(None))
        .order_by(TrackerAuthor.last_fetched_at.desc())
        .limit(5)
    )
    recent_updates = recent_updates_result.scalars().all()

    return {
        "endpoint": "POST /releases/librarian/refresh-all",
        "description": "Refresh all tracked authors from external APIs",
        "method": "POST",
        "required_permission": "admin",
        "runs_in_background": True,
        "active_author_count": active_author_count,
        "optional_fields": ["force"],
        "force_description": "If true, refresh all authors regardless of last fetch time",
        "recent_updates": [
            {
                "author_name": a.name,
                "last_fetched": a.last_fetched_at.isoformat() if a.last_fetched_at else None,
                "book_count": a.book_count,
            }
            for a in recent_updates
        ],
    }



@router.get("/librarian/refresh-author/{author_id}")
async def get_librarian_refresh_author_info(
    author_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get information about refreshing a specific author.

    Returns author details and last refresh status.
    """
    require_staff(current_user)

    # Get author details
    author = await get_or_404(db, TrackerAuthor, author_id, "Author not found")

    return {
        "endpoint": f"POST /releases/librarian/refresh-author/{author_id}",
        "description": "Manually refresh author's books from external sources",
        "method": "POST",
        "author": {
            "id": str(author.id),
            "name": author.name,
            "google_id": author.google_id,
            "book_count": author.book_count,
            "follower_count": author.follower_count,
            "last_fetched_at": author.last_fetched_at.isoformat() if author.last_fetched_at else None,
            "is_active": author.is_active,
        },
        "optional_fields": [],
        "notes": "This will fetch latest books from external APIs (Google Books, etc.)",
    }

