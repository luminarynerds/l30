"""MetisLib Ebooks API - Proxy routes for shared ebook catalog.

Exposes MetisLib's shared ebook collection (public domain + indie)
to LSC patrons via /api/v1/ebooks/* endpoints.
"""
import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.config import get_settings
from ...core.database import get_db
from ...models.user import User
from ...services.metislib_client import get_metislib_client
from ...services.metislib_errors import (
    MetisLibError, MetisLibUnavailable, MetisLibNotFound,
    MetisLibAuthError, MetisLibValidationError
)
from ...utils.patron_hash import generate_patron_hash
from ...utils.ebook_checkout_log import log_ebook_event
from ..v1.auth import get_current_user, get_current_user_optional

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/ebooks", tags=["ebooks"])


def _require_metislib():
    settings = get_settings()
    if not settings.metislib_enabled:
        raise HTTPException(status_code=503, detail="Ebooks service not available")
    return get_metislib_client()


# ============================================================================
# Public catalog browsing (no auth required)
# ============================================================================

@router.get("")
async def browse_ebooks(
    q: Optional[str] = Query(None, max_length=200),
    source_type: Optional[str] = Query(None, pattern="^(open_access|indie)$"),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    limit: Optional[int] = Query(None, ge=1, le=100),
):
    """Browse the shared ebook catalog from MetisLib."""
    effective_limit = limit if limit is not None and per_page == 20 else per_page
    client = _require_metislib()
    filters = {}
    if source_type:
        filters["source_type"] = source_type
    try:
        return await client.search_catalog(query=q, filters=filters, page=page, per_page=effective_limit)
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="Ebooks service temporarily unavailable")
    except MetisLibError as e:
        logger.error(f"MetisLib catalog error: {e}")
        raise HTTPException(status_code=502, detail="Error fetching ebooks")


@router.get("/featured")
async def get_featured_ebooks():
    """Get featured ebooks."""
    client = _require_metislib()
    try:
        return await client.get_featured()
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="Ebooks service temporarily unavailable")
    except MetisLibError as e:
        logger.error(f"MetisLib featured error: {e}")
        raise HTTPException(status_code=502, detail="Error fetching featured ebooks")


@router.get("/popular")
async def get_popular_ebooks(
    limit: int = Query(20, ge=1, le=100),
):
    """Get popular ebooks by access count."""
    client = _require_metislib()
    try:
        return await client.get_popular_ebooks(limit=limit)
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="Ebooks service temporarily unavailable")
    except MetisLibError as e:
        logger.error(f"MetisLib popular error: {e}")
        raise HTTPException(status_code=502, detail="Error fetching popular ebooks")


@router.get("/collections")
async def get_ebook_collections():
    """Get curated ebook collections."""
    client = _require_metislib()
    try:
        return await client.get_collections()
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="Ebooks service temporarily unavailable")
    except MetisLibError as e:
        logger.error(f"MetisLib collections error: {e}")
        raise HTTPException(status_code=502, detail="Error fetching collections")


# ============================================================================
# Patron actions (auth required) — must come before /{ebook_id} routes
# ============================================================================

@router.get("/me/checkouts")
async def get_my_checkouts(
    current_user: User = Depends(get_current_user),
):
    """Get current user's active ebook checkouts."""
    client = _require_metislib()
    patron_hash = generate_patron_hash(current_user.id)
    try:
        return await client.get_patron_checkouts(patron_hash)
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="Ebooks service temporarily unavailable")
    except MetisLibError as e:
        logger.error(f"MetisLib checkouts error: {e}")
        raise HTTPException(status_code=502, detail="Error fetching checkouts")


# ============================================================================
# Detail and per-ebook actions
# ============================================================================

@router.get("/{ebook_id}")
async def get_ebook_detail(ebook_id: int):
    """Get full detail for a single ebook."""
    client = _require_metislib()
    try:
        return await client.get_ebook(ebook_id)
    except MetisLibNotFound:
        raise HTTPException(status_code=404, detail="Ebook not found")
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="Ebooks service temporarily unavailable")
    except MetisLibError as e:
        logger.error(f"MetisLib detail error: {e}")
        raise HTTPException(status_code=502, detail="Error fetching ebook")


@router.post("/{ebook_id}/borrow")
async def borrow_ebook(
    ebook_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Borrow an ebook from the shared catalog."""
    client = _require_metislib()
    patron_hash = generate_patron_hash(current_user.id)
    try:
        result = await client.checkout(ebook_id, patron_hash)
        title = result.get("title", "") if isinstance(result, dict) else ""
        await log_ebook_event(db, current_user.id, "metislib", "borrow", title)
        await db.commit()
        return result
    except MetisLibNotFound:
        raise HTTPException(status_code=404, detail="Ebook not found")
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="Ebooks service temporarily unavailable")
    except MetisLibError as e:
        logger.error(f"MetisLib borrow error: {e}")
        raise HTTPException(status_code=502, detail="Error borrowing ebook")


@router.post("/{ebook_id}/hold")
async def place_hold_on_ebook(
    ebook_id: int,
    current_user: User = Depends(get_current_user),
):
    """Place a hold on an ebook."""
    client = _require_metislib()
    patron_hash = generate_patron_hash(current_user.id)
    try:
        return await client.place_hold(ebook_id, patron_hash)
    except MetisLibNotFound:
        raise HTTPException(status_code=404, detail="Ebook not found")
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="Ebooks service temporarily unavailable")
    except MetisLibError as e:
        logger.error(f"MetisLib hold error: {e}")
        raise HTTPException(status_code=502, detail="Error placing hold")


# ============================================================================
# Download / Return
# ============================================================================

@router.get("/{ebook_id}/download")
async def get_download_url(
    ebook_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get download URL for an active checkout."""
    client = _require_metislib()
    patron_hash = generate_patron_hash(current_user.id)
    try:
        result = await client.get_download_url(ebook_id, patron_hash)
        title = result.get("title", "") if isinstance(result, dict) else ""
        await log_ebook_event(db, current_user.id, "metislib", "download", title)
        await db.commit()
        return result
    except MetisLibNotFound:
        raise HTTPException(status_code=404, detail="Checkout not found")
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="Ebooks service temporarily unavailable")
    except MetisLibError as e:
        logger.error(f"MetisLib download error: {e}")
        raise HTTPException(status_code=502, detail="Error getting download URL")


@router.post("/{access_id}/return")
async def return_ebook(
    access_id: int,
    rating: Optional[int] = Query(None, ge=1, le=5),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Return an ebook and optionally leave a rating."""
    client = _require_metislib()
    patron_hash = generate_patron_hash(current_user.id)
    try:
        result = await client.return_ebook(access_id, patron_hash, rating=rating)
        title = result.get("title", "") if isinstance(result, dict) else ""
        await log_ebook_event(db, current_user.id, "metislib", "return", title)
        await db.commit()
        return result
    except MetisLibNotFound:
        raise HTTPException(status_code=404, detail="Checkout not found")
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="Ebooks service temporarily unavailable")
    except MetisLibError as e:
        logger.error(f"MetisLib return error: {e}")
        raise HTTPException(status_code=502, detail="Error returning ebook")
