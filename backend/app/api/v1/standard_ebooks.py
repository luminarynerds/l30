# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Standard Ebooks API endpoints.

Provides access to ~900 beautifully formatted public domain ebooks.
"""

import logging
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.user import User
from ...schemas.standard_ebooks import (
    StandardEbookDetail,
    StandardEbookDownloadCreate,
    StandardEbookDownloadResponse,
    StandardEbookFavoriteCreate,
    StandardEbookFavoriteResponse,
    StandardEbookSearchResponse,
    StandardEbookStatsResponse,
    StandardEbookSyncTrigger,
)
from ...services.standard_ebooks_service import StandardEbooksService, StandardEbooksServiceError
from .auth import get_current_user, get_current_user_optional
from .dependencies import require_admin, require_staff

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/standard-ebooks", tags=["standard-ebooks"])


@router.get("/search", response_model=StandardEbookSearchResponse)
async def search_books(
    q: str | None = Query(None, description="Search query"),
    page: int = Query(1, ge=1),
    source: str = Query("local", description="'api' (feed) or 'local' (cached)"),
    current_user: User | None = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
):
    """Search Standard Ebooks catalog."""
    service = StandardEbooksService(db)
    try:
        if source == "api" and q:
            return await service.search_api(q)
        else:
            return await service.search_local(query=q, page=page)
    except StandardEbooksServiceError as e:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(e))
    finally:
        await service.close()


@router.get("/books/{book_id}", response_model=StandardEbookDetail)
async def get_book(
    book_id: int,
    current_user: User | None = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
):
    """Get book details."""
    service = StandardEbooksService(db)
    try:
        book = await service.get_book(book_id, user=current_user)
        if not book:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found")
        return book
    finally:
        await service.close()


@router.post("/downloads", response_model=StandardEbookDownloadResponse, status_code=status.HTTP_201_CREATED)
async def record_download(
    download: StandardEbookDownloadCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Record a download for analytics."""
    service = StandardEbooksService(db)
    try:
        result = await service.record_download(current_user, download.book_id, download.format)
        await db.commit()
        return result
    except StandardEbooksServiceError as e:
        await db.rollback()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    finally:
        await service.close()


@router.post("/favorites", response_model=StandardEbookFavoriteResponse, status_code=status.HTTP_201_CREATED)
async def add_favorite(
    favorite: StandardEbookFavoriteCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Add a book to favorites."""
    service = StandardEbooksService(db)
    try:
        result = await service.add_favorite(current_user, favorite.book_id, favorite.notes)
        await db.commit()
        return result
    except StandardEbooksServiceError as e:
        await db.rollback()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    finally:
        await service.close()


@router.delete("/favorites/{book_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_favorite(
    book_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Remove a book from favorites."""
    service = StandardEbooksService(db)
    try:
        removed = await service.remove_favorite(current_user, book_id)
        await db.commit()
        if not removed:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Favorite not found")
    finally:
        await service.close()


@router.get("/stats", response_model=StandardEbookStatsResponse)
async def get_statistics(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get Standard Ebooks usage statistics. Staff and above."""
    await require_staff(current_user)
    service = StandardEbooksService(db)
    try:
        return await service.get_statistics()
    finally:
        await service.close()


@router.post("/sync")
async def trigger_sync(
    sync_options: StandardEbookSyncTrigger,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Trigger catalog sync from Standard Ebooks feeds. Admin only."""
    await require_admin(current_user)
    service = StandardEbooksService(db)
    try:
        result = await service.sync_catalog(full_catalog=sync_options.full_catalog)
        return {"ok": True, "message": "Sync completed", "triggered_by": current_user.email, **result}
    except StandardEbooksServiceError as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))
    finally:
        await service.close()
