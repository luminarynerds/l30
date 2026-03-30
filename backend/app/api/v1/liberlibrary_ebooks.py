"""LiberLibrary Ebooks API - Proxy routes for shared ebook catalog.

Exposes LiberLibrary's shared ebook collection (public domain + indie)
to L30 patrons via /api/v1/ebooks/* endpoints.

Featured ebooks and collections are curated locally (L30 database)
with metadata hydrated from LiberLibrary at display time.
"""
import asyncio
import logging
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ...core.config import get_settings
from ...core.database import get_db
from ...models.ebook_curation import (
    EbookFeatured, EbookCollection, EbookCollectionItem, CollectionStatus
)
from ...models.user import User
from ...services.liberlibrary_client import get_liberlibrary_client
from ...services.liberlibrary_errors import (
    LiberLibraryError, LiberLibraryUnavailable, LiberLibraryNotFound,
    LiberLibraryAuthError, LiberLibraryValidationError
)
from ...utils.patron_hash import generate_patron_hash
from ...utils.ebook_checkout_log import log_ebook_event
from ..v1.auth import get_current_user, get_current_user_optional

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/ebooks", tags=["ebooks"])


def _require_liberlibrary():
    settings = get_settings()
    if not settings.liberlibrary_enabled:
        raise HTTPException(status_code=503, detail="Ebooks service not available")
    return get_liberlibrary_client()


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
    """Browse the shared ebook catalog from LiberLibrary."""
    effective_limit = limit if limit is not None and per_page == 20 else per_page
    client = _require_liberlibrary()
    filters = {}
    if source_type:
        filters["source_type"] = source_type
    try:
        return await client.search_catalog(query=q, filters=filters, page=page, per_page=effective_limit)
    except LiberLibraryUnavailable:
        raise HTTPException(status_code=503, detail="Ebooks service temporarily unavailable")
    except LiberLibraryError as e:
        logger.error(f"LiberLibrary catalog error: {e}")
        raise HTTPException(status_code=502, detail="Error fetching ebooks")


@router.get("/featured")
async def get_featured_ebooks(db: AsyncSession = Depends(get_db)):
    """Get locally curated featured ebooks, hydrated from LiberLibrary."""
    now = datetime.now(timezone.utc)
    stmt = (
        select(EbookFeatured)
        .where(
            (EbookFeatured.featured_from.is_(None)) | (EbookFeatured.featured_from <= now)
        )
        .where(
            (EbookFeatured.featured_until.is_(None)) | (EbookFeatured.featured_until >= now)
        )
        .order_by(EbookFeatured.display_order)
        .limit(100)
    )
    result = await db.execute(stmt)
    featured_rows = result.scalars().all()

    if not featured_rows:
        return {"items": [], "total": 0, "page": 1, "pages": 1}

    client = _require_liberlibrary()

    async def _fetch_one(row: EbookFeatured) -> Optional[dict]:
        try:
            ebook = await client.get_ebook(row.liberlibrary_ebook_id)
            if row.theme_title:
                ebook["theme_title"] = row.theme_title
            return ebook
        except (LiberLibraryNotFound, LiberLibraryUnavailable, LiberLibraryError) as e:
            logger.warning(f"Skipping featured ebook {row.liberlibrary_ebook_id}: {e}")
            return None

    fetched = await asyncio.gather(*[_fetch_one(r) for r in featured_rows])
    items = [e for e in fetched if e is not None]

    return {"items": items, "total": len(items), "page": 1, "pages": 1}


@router.get("/popular")
async def get_popular_ebooks(
    limit: int = Query(20, ge=1, le=100),
):
    """Get popular ebooks by access count."""
    client = _require_liberlibrary()
    try:
        return await client.get_popular_ebooks(limit=limit)
    except LiberLibraryUnavailable:
        raise HTTPException(status_code=503, detail="Ebooks service temporarily unavailable")
    except LiberLibraryError as e:
        logger.error(f"LiberLibrary popular error: {e}")
        raise HTTPException(status_code=502, detail="Error fetching popular ebooks")


@router.get("/collections")
async def get_ebook_collections(db: AsyncSession = Depends(get_db)):
    """Get locally curated ebook collections, hydrated from LiberLibrary."""
    stmt = (
        select(EbookCollection)
        .where(EbookCollection.status == CollectionStatus.PUBLISHED)
        .options(selectinload(EbookCollection.items))
        .order_by(EbookCollection.display_order)
        .limit(100)
    )
    result = await db.execute(stmt)
    collections = result.scalars().unique().all()

    if not collections:
        return {"items": [], "total": 0}

    client = _require_liberlibrary()

    async def _fetch_ebook(ebook_id: int) -> Optional[dict]:
        try:
            return await client.get_ebook(ebook_id)
        except (LiberLibraryNotFound, LiberLibraryUnavailable, LiberLibraryError) as e:
            logger.warning(f"Skipping collection ebook {ebook_id}: {e}")
            return None

    output = []
    for coll in collections:
        item_ids = [item.liberlibrary_ebook_id for item in coll.items]
        if item_ids:
            fetched = await asyncio.gather(*[_fetch_ebook(eid) for eid in item_ids])
            ebooks = [e for e in fetched if e is not None]
        else:
            ebooks = []
        output.append({
            "id": coll.id,
            "title": coll.title,
            "description": coll.description,
            "ebooks": ebooks,
        })

    return {"items": output, "total": len(output)}


# ============================================================================
# Patron actions (auth required) — must come before /{ebook_id} routes
# ============================================================================

@router.get("/me/checkouts")
async def get_my_checkouts(
    current_user: User = Depends(get_current_user),
):
    """Get current user's active ebook checkouts."""
    client = _require_liberlibrary()
    patron_hash = generate_patron_hash(current_user.id)
    try:
        return await client.get_patron_checkouts(patron_hash)
    except LiberLibraryUnavailable:
        raise HTTPException(status_code=503, detail="Ebooks service temporarily unavailable")
    except LiberLibraryError as e:
        logger.error(f"LiberLibrary checkouts error: {e}")
        raise HTTPException(status_code=502, detail="Error fetching checkouts")


# ============================================================================
# Detail and per-ebook actions
# ============================================================================

@router.get("/{ebook_id}")
async def get_ebook_detail(ebook_id: int):
    """Get full detail for a single ebook."""
    client = _require_liberlibrary()
    try:
        return await client.get_ebook(ebook_id)
    except LiberLibraryNotFound:
        raise HTTPException(status_code=404, detail="Ebook not found")
    except LiberLibraryUnavailable:
        raise HTTPException(status_code=503, detail="Ebooks service temporarily unavailable")
    except LiberLibraryError as e:
        logger.error(f"LiberLibrary detail error: {e}")
        raise HTTPException(status_code=502, detail="Error fetching ebook")


@router.post("/{ebook_id}/borrow")
async def borrow_ebook(
    ebook_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Borrow an ebook from the shared catalog."""
    client = _require_liberlibrary()
    patron_hash = generate_patron_hash(current_user.id)
    try:
        result = await client.checkout(ebook_id, patron_hash)
        title = result.get("title", "") if isinstance(result, dict) else ""
        await log_ebook_event(db, current_user.id, "liberlibrary", "borrow", title)
        await db.commit()
        return result
    except LiberLibraryNotFound:
        raise HTTPException(status_code=404, detail="Ebook not found")
    except LiberLibraryUnavailable:
        raise HTTPException(status_code=503, detail="Ebooks service temporarily unavailable")
    except LiberLibraryError as e:
        logger.error(f"LiberLibrary borrow error: {e}")
        raise HTTPException(status_code=502, detail="Error borrowing ebook")


@router.post("/{ebook_id}/hold")
async def place_hold_on_ebook(
    ebook_id: int,
    current_user: User = Depends(get_current_user),
):
    """Place a hold on an ebook."""
    client = _require_liberlibrary()
    patron_hash = generate_patron_hash(current_user.id)
    try:
        return await client.place_hold(ebook_id, patron_hash)
    except LiberLibraryNotFound:
        raise HTTPException(status_code=404, detail="Ebook not found")
    except LiberLibraryUnavailable:
        raise HTTPException(status_code=503, detail="Ebooks service temporarily unavailable")
    except LiberLibraryError as e:
        logger.error(f"LiberLibrary hold error: {e}")
        raise HTTPException(status_code=502, detail="Error placing hold")


@router.post("/{ebook_id}/buy")
async def overflow_purchase(
    ebook_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a Stripe Checkout Session for an overflow ebook purchase."""
    from ...services.overflow_purchase_service import OverflowPurchaseService

    settings = get_settings()
    if not settings.overflow_purchase_enabled:
        raise HTTPException(status_code=403, detail="Overflow purchases are not enabled")

    client = _require_liberlibrary()
    try:
        ebook = await client.get_ebook(ebook_id)
    except LiberLibraryNotFound:
        raise HTTPException(status_code=404, detail="Ebook not found")
    except LiberLibraryError as e:
        logger.error("LiberLibrary error fetching ebook %s: %s", ebook_id, e)
        raise HTTPException(status_code=502, detail="Error fetching ebook details")

    title = ebook.get("title", f"Ebook #{ebook_id}")
    author = ebook.get("author_name", ebook.get("author", ""))
    hosts = settings.trusted_hosts.split(",") if settings.trusted_hosts else ["littleschitt.com"]
    base_url = f"https://{hosts[0].strip()}"

    service = OverflowPurchaseService(db)
    try:
        result = await service.create_checkout_session(
            user_id=current_user.id,
            liberlibrary_ebook_id=ebook_id,
            ebook_title=title,
            ebook_author=author,
            success_url=f"{base_url}/ebooks/{ebook_id}?purchase=success",
            cancel_url=f"{base_url}/ebooks/{ebook_id}?purchase=cancelled",
        )
        await log_ebook_event(db, current_user.id, "liberlibrary", "overflow_checkout_started", title)
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error("Overflow purchase error: %s", e)
        raise HTTPException(status_code=500, detail="Failed to create checkout session")


@router.post("/{ebook_id}/buy/cancel")
async def cancel_overflow_purchase(
    ebook_id: int,
    session_id: str = Query(..., description="Stripe checkout session ID"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Cancel a pending overflow purchase session."""
    from ...services.overflow_purchase_service import OverflowPurchaseService
    service = OverflowPurchaseService(db)
    await service.handle_session_expired(session_id)
    return {"status": "cancelled"}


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
    client = _require_liberlibrary()
    patron_hash = generate_patron_hash(current_user.id)
    try:
        result = await client.get_download_url(ebook_id, patron_hash, patron_email=current_user.email)
        title = result.get("title", "") if isinstance(result, dict) else ""
        await log_ebook_event(db, current_user.id, "liberlibrary", "download", title)
        await db.commit()
        return result
    except LiberLibraryNotFound:
        raise HTTPException(status_code=404, detail="Checkout not found")
    except LiberLibraryUnavailable:
        raise HTTPException(status_code=503, detail="Ebooks service temporarily unavailable")
    except LiberLibraryError as e:
        logger.error(f"LiberLibrary download error: {e}")
        raise HTTPException(status_code=502, detail="Error getting download URL")


@router.post("/{access_id}/return")
async def return_ebook(
    access_id: int,
    rating: Optional[int] = Query(None, ge=1, le=5),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Return an ebook and optionally leave a rating."""
    client = _require_liberlibrary()
    patron_hash = generate_patron_hash(current_user.id)
    try:
        result = await client.return_ebook(access_id, patron_hash, rating=rating)
        title = result.get("title", "") if isinstance(result, dict) else ""
        await log_ebook_event(db, current_user.id, "liberlibrary", "return", title)
        await db.commit()
        return result
    except LiberLibraryNotFound:
        raise HTTPException(status_code=404, detail="Checkout not found")
    except LiberLibraryUnavailable:
        raise HTTPException(status_code=503, detail="Ebooks service temporarily unavailable")
    except LiberLibraryError as e:
        logger.error(f"LiberLibrary return error: {e}")
        raise HTTPException(status_code=502, detail="Error returning ebook")
