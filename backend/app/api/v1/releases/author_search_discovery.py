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



@router.get("/authors/search", response_model=AuthorSearchResultsResponse)
async def search_authors(
    q: str = Query(..., min_length=2),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Search for authors to follow.
    Searches both local database and external APIs.
    """
    results: list[AuthorSearchResultItem] = []

    # Search local authors first
    local_query = (
        select(TrackerAuthor).where(TrackerAuthor.name.ilike(f"%{q}%")).limit(10)
    )
    local_result = await db.execute(local_query)
    local_authors = local_result.scalars().all()

    for author in local_authors:
        results.append(
            AuthorSearchResultItem(
                id=str(author.id),
                name=author.name,
                source="local",
                follower_count=author.follower_count,
                image_url=author.image_url,
            )
        )

    # Search Google Books for more
    if len(results) < 10:
        try:
            fetcher = GoogleBooksFetcher()
            external = await fetcher.search_authors(q, max_results=10 - len(results))
            for ext_author in external:
                # Check if already in results
                if not any(
                    r.name.lower() == ext_author.name.lower() for r in results
                ):
                    results.append(
                        AuthorSearchResultItem(
                            id=None,
                            name=ext_author.name,
                            source="google_books",
                            source_id=ext_author.source_id,
                            follower_count=0,
                            image_url=ext_author.image_url,
                        )
                    )
        except Exception:
            pass  # Fail silently on external search

    return AuthorSearchResultsResponse(results=results)


@router.get("/authors", response_model=FollowedAuthorsResponse)
async def list_followed_authors(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List authors the current user follows"""
    query = (
        select(UserFollow)
        .where(UserFollow.user_id == current_user.id)
        .options(selectinload(UserFollow.author))
    )
    result = await db.execute(query)
    follows = result.scalars().all()

    items: list[FollowedAuthorItem] = []
    for follow in follows:
        if follow.author:
            items.append(
                FollowedAuthorItem(
                    follow_id=follow.id,
                    author=AuthorResponse.model_validate(follow.author),
                    profile_type=(
                        follow.profile_type.value if follow.profile_type else "parent"
                    ),
                    notify_on_release=follow.notify_on_release,
                )
            )

    return FollowedAuthorsResponse(items=items, total=len(items))


@router.post("/authors/{author_id}/follow", response_model=FollowResponse, status_code=status.HTTP_201_CREATED)
async def follow_author(
    author_id: UUID,
    follow_in: FollowCreate | None = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Follow an author"""
    # Check if author exists
    await get_or_404(db, TrackerAuthor, author_id, "Author not found")

    # Check for existing follow
    existing = await db.execute(
        select(UserFollow).where(
            UserFollow.user_id == current_user.id,
            UserFollow.author_id == author_id,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Already following this author")

    # Create follow
    follow_data = follow_in.model_dump() if follow_in else {}
    follow_data["author_id"] = author_id
    follow = UserFollow(user_id=current_user.id, **follow_data)
    db.add(follow)
    await db.commit()
    await db.refresh(follow)

    return follow


@router.delete("/authors/{author_id}/follow", status_code=status.HTTP_204_NO_CONTENT)
async def unfollow_author(
    author_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Unfollow an author"""
    result = await db.execute(
        select(UserFollow).where(
            UserFollow.user_id == current_user.id,
            UserFollow.author_id == author_id,
        )
    )
    follow = result.scalar_one_or_none()

    if not follow:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not following this author")

    await db.delete(follow)
    await db.commit()

    return None


@router.get("/authors/create-and-follow", response_model=dict)
async def get_create_follow_info(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get information about creating and following authors."""
    return {
        "supported_sources": ["google_books", "manual"],
        "profile_types": ["parent", "contributor", "publisher"],
        "requires_name": True,
        "google_id_optional": True,
    }


@router.post("/authors/create-and-follow", response_model=CreateAndFollowAuthorResponse, status_code=status.HTTP_201_CREATED)
async def create_and_follow_author(
    name: str = Query(...),
    google_id: str | None = Query(None),
    profile_type: str = Query("parent"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new author from external source and follow them"""
    # Check if author already exists
    existing = await db.execute(
        select(TrackerAuthor).where(
            or_(
                TrackerAuthor.name.ilike(name),
                TrackerAuthor.google_id == google_id if google_id else False,
            )
        )
    )
    author = existing.scalar_one_or_none()

    if not author:
        # Create new author
        author = TrackerAuthor(
            name=name,
            google_id=google_id,
        )
        db.add(author)
        await db.commit()
        await db.refresh(author)

    # Follow the author
    check_follow = await db.execute(
        select(UserFollow).where(
            UserFollow.user_id == current_user.id,
            UserFollow.author_id == author.id,
        )
    )
    if not check_follow.scalar_one_or_none():
        follow = UserFollow(
            user_id=current_user.id,
            author_id=author.id,
            profile_type=ProfileType(profile_type),
        )
        db.add(follow)
        await db.commit()

    return CreateAndFollowAuthorResponse(
        author=AuthorResponse.model_validate(author),
        status="following",
    )


