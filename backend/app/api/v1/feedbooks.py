# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Feedbooks API endpoints.

Provides access to public domain ebooks from the Feedbooks OPDS catalog.
"""

import logging

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.user import User
from ...schemas.feedbooks import (
    FeedbooksBookDetail,
    FeedbooksDownloadCreate,
    FeedbooksDownloadResponse,
    FeedbooksFavoriteCreate,
    FeedbooksFavoriteResponse,
    FeedbooksSearchResponse,
    FeedbooksStatsResponse,
    FeedbooksSyncTrigger,
)
from ...services.feedbooks_service import FeedbooksService, FeedbooksServiceError
from .auth import get_current_user, get_current_user_optional
from .dependencies import require_admin, require_staff

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/feedbooks", tags=["feedbooks"])


@router.get("/search", response_model=FeedbooksSearchResponse)
async def search_books(
    q: str | None = Query(None, description="Search query"),
    page: int = Query(1, ge=1),
    source: str = Query("local", description="'api' (live) or 'local' (cached)"),
    current_user: User | None = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
):
    """Search Feedbooks public domain catalog."""
    service = FeedbooksService(db)
    try:
        if source == "api" and q:
            return await service.search_api(q, page=page)
        else:
            return await service.search_local(query=q, page=page)
    except FeedbooksServiceError as e:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(e))
    finally:
        await service.close()


@router.get("/books/{book_id}", response_model=FeedbooksBookDetail)
async def get_book(
    book_id: int,
    current_user: User | None = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
):
    """Get book details."""
    service = FeedbooksService(db)
    try:
        book = await service.get_book(book_id, user=current_user)
        if not book:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found")
        return book
    finally:
        await service.close()


@router.post("/downloads", response_model=FeedbooksDownloadResponse, status_code=status.HTTP_201_CREATED)
async def record_download(
    download: FeedbooksDownloadCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Record a download for analytics."""
    service = FeedbooksService(db)
    try:
        result = await service.record_download(current_user, download.book_id, download.format)
        await db.commit()
        return result
    except FeedbooksServiceError as e:
        await db.rollback()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    finally:
        await service.close()


@router.post("/favorites", response_model=FeedbooksFavoriteResponse, status_code=status.HTTP_201_CREATED)
async def add_favorite(
    favorite: FeedbooksFavoriteCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Add a book to favorites."""
    service = FeedbooksService(db)
    try:
        result = await service.add_favorite(current_user, favorite.book_id, favorite.notes)
        await db.commit()
        return result
    except FeedbooksServiceError as e:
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
    service = FeedbooksService(db)
    try:
        removed = await service.remove_favorite(current_user, book_id)
        await db.commit()
        if not removed:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Favorite not found")
    finally:
        await service.close()


@router.get("/stats", response_model=FeedbooksStatsResponse)
async def get_statistics(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get Feedbooks usage statistics. Staff and above."""
    await require_staff(current_user)
    service = FeedbooksService(db)
    try:
        return await service.get_statistics()
    finally:
        await service.close()


@router.post("/sync")
async def trigger_sync(
    sync_options: FeedbooksSyncTrigger,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Trigger catalog sync from Feedbooks OPDS feed. Admin only."""
    await require_admin(current_user)
    service = FeedbooksService(db)
    try:
        result = await service.sync_catalog(max_pages=sync_options.max_pages)
        return {"ok": True, "message": "Sync completed", "triggered_by": current_user.email, **result}
    except FeedbooksServiceError as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))
    finally:
        await service.close()
