# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""LibriVox API endpoints.

Provides access to 18,000+ free public domain audiobooks.
"""

import logging
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.user import User
from ...schemas.librivox import (
    LibriVoxAudiobookDetail,
    LibriVoxFavoriteCreate,
    LibriVoxFavoriteResponse,
    LibriVoxListenCreate,
    LibriVoxListenResponse,
    LibriVoxSearchResponse,
    LibriVoxStatsResponse,
    LibriVoxSyncTrigger,
)
from ...services.librivox_service import LibriVoxService, LibriVoxServiceError
from .auth import get_current_user, get_current_user_optional
from .dependencies import require_admin, require_staff

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/librivox", tags=["librivox"])


@router.get("/search", response_model=LibriVoxSearchResponse)
async def search_audiobooks(
    q: str | None = Query(None, description="Search query"),
    title: str | None = Query(None, description="Filter by title"),
    author: str | None = Query(None, description="Filter by author"),
    genre: str | None = Query(None, description="Filter by genre"),
    page: int = Query(1, ge=1),
    source: str = Query("api", description="'api' (live) or 'local' (cached)"),
    current_user: User | None = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
):
    """Search LibriVox audiobooks."""
    service = LibriVoxService(db)
    try:
        if source == "local":
            return await service.search_local(query=q, page=page)
        else:
            return await service.search_api(query=q, title=title, author=author, genre=genre, page=page)
    except LibriVoxServiceError as e:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(e))
    finally:
        await service.close()


@router.get("/audiobooks/{book_id}", response_model=LibriVoxAudiobookDetail)
async def get_audiobook(
    book_id: int,
    current_user: User | None = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
):
    """Get audiobook details."""
    service = LibriVoxService(db)
    try:
        book = await service.get_audiobook(book_id, user=current_user)
        if not book:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Audiobook not found")
        return book
    finally:
        await service.close()


@router.post("/listens", response_model=LibriVoxListenResponse, status_code=status.HTTP_201_CREATED)
async def record_listen(
    listen: LibriVoxListenCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Record a listen for analytics."""
    service = LibriVoxService(db)
    try:
        result = await service.record_listen(current_user, listen.audiobook_id, listen.section_number)
        await db.commit()
        return result
    except LibriVoxServiceError as e:
        await db.rollback()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    finally:
        await service.close()


@router.post("/favorites", response_model=LibriVoxFavoriteResponse, status_code=status.HTTP_201_CREATED)
async def add_favorite(
    favorite: LibriVoxFavoriteCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Add an audiobook to favorites."""
    service = LibriVoxService(db)
    try:
        result = await service.add_favorite(current_user, favorite.audiobook_id, favorite.notes)
        await db.commit()
        return result
    except LibriVoxServiceError as e:
        await db.rollback()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    finally:
        await service.close()


@router.delete("/favorites/{audiobook_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_favorite(
    audiobook_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Remove an audiobook from favorites."""
    service = LibriVoxService(db)
    try:
        removed = await service.remove_favorite(current_user, audiobook_id)
        await db.commit()
        if not removed:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Favorite not found")
    finally:
        await service.close()


@router.get("/stats", response_model=LibriVoxStatsResponse)
async def get_statistics(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get LibriVox usage statistics. Staff and above."""
    await require_staff(current_user)
    service = LibriVoxService(db)
    try:
        return await service.get_statistics()
    finally:
        await service.close()


@router.post("/sync")
async def trigger_sync(
    sync_options: LibriVoxSyncTrigger,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Trigger catalog sync from LibriVox API. Admin only."""
    await require_admin(current_user)
    service = LibriVoxService(db)
    try:
        result = await service.sync_catalog(max_batches=sync_options.max_batches)
        return {"ok": True, "message": "Sync completed", "triggered_by": current_user.email, **result}
    except LibriVoxServiceError as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))
    finally:
        await service.close()
