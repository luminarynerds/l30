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



@router.post("/staff/authors", response_model=AuthorResponse, status_code=status.HTTP_201_CREATED)
async def create_author(
    author_in: AuthorCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new author to track"""
    require_staff(current_user)

    author = TrackerAuthor(**author_in.model_dump())
    db.add(author)
    await db.commit()
    await db.refresh(author)

    return author


@router.get("/staff/authors", response_model=StaffAuthorsResponse)
async def list_all_authors(
    q: str | None = Query(None),
    active_only: bool = Query(True),
    page: int = Query(1, ge=1),
    per_page: int = Query(50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all tracked authors (staff view)"""
    require_staff(current_user)

    query = select(TrackerAuthor)

    if active_only:
        query = query.where(TrackerAuthor.is_active == True)

    if q:
        query = query.where(TrackerAuthor.name.ilike(f"%{q}%"))

    # Count
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Paginate
    offset = (page - 1) * per_page
    query = query.order_by(TrackerAuthor.name).offset(offset).limit(per_page)

    result = await db.execute(query)
    authors = result.scalars().all()

    return StaffAuthorsResponse(
        items=[AuthorResponse.model_validate(a) for a in authors],
        total=total,
        page=page,
        per_page=per_page,
    )


