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



@router.get("/my-releases", response_model=ReleaseFeedResponse)
async def get_my_releases(
    profile: str | None = Query(None),  # "parent" or "child"
    status: str | None = Query(None),  # "upcoming", "released"
    days_ahead: int = Query(365, ge=1, le=730),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get upcoming releases from followed authors.

    If profile="child", filters out ADULT age_rating.
    """
    # Get followed author IDs
    follows_query = select(UserFollow.author_id).where(
        UserFollow.user_id == current_user.id
    )

    # Build books query
    query = (
        select(TrackerBook)
        .where(TrackerBook.author_id.in_(follows_query))
        .options(selectinload(TrackerBook.author))
    )

    # Filter by profile (child = no adult content)
    if profile == "child":
        query = query.where(TrackerBook.age_rating != AgeRating.ADULT)

    # Filter by status
    if status:
        query = query.where(TrackerBook.status == ReleaseStatus(status))
    else:
        # Default: show upcoming and recently released
        today = date.today()
        thirty_days_ago = today - timedelta(days=30)
        query = query.where(
            or_(
                TrackerBook.status == ReleaseStatus.UPCOMING,
                and_(
                    TrackerBook.status == ReleaseStatus.RELEASED,
                    TrackerBook.release_date >= thirty_days_ago,
                ),
            )
        )

    # Filter by date range
    today = date.today()
    future_cutoff = today + timedelta(days=days_ahead)
    query = query.where(
        or_(
            TrackerBook.release_date.is_(None),
            TrackerBook.release_date <= future_cutoff,
        )
    )

    # Count total
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Paginate and sort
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
        days_until = None
        if book.release_date:
            delta = (book.release_date - today).days
            days_until = delta if delta > 0 else 0

        items.append(
            ReleaseFeedItem(
                book=BookResponse.model_validate(book),
                author=(
                    AuthorResponse.model_validate(book.author) if book.author else None
                ),
                days_until_release=days_until,
                is_followed=True,
            )
        )

    return ReleaseFeedResponse(items=items, total=total)


