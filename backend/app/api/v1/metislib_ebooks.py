# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""MetisLib Ebooks API - Proxy routes for shared ebook catalog.

Exposes MetisLib's shared ebook collection (public domain + indie)
to L30 patrons via /api/v1/ebooks/* endpoints.

Featured ebooks and collections are curated locally (L30 database)
with metadata hydrated from MetisLib at display time.
"""
import asyncio
from app.core.logging import get_logger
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
from ...models.indie_ebook_borrow import IndieEbook
from ...services.metislib_client import get_metislib_client
from ...services.indie_catalog_service import IndieCatalogService
from ...services.metislib_errors import (
    MetisLibError, MetisLibUnavailable, MetisLibNotFound,
    MetisLibAuthError, MetisLibForbidden, MetisLibValidationError
)
from ...utils.patron_hash import generate_patron_hash
from ...models.ebook_checkout_log import EbookCheckoutLog
from ...utils.ebook_checkout_log import log_ebook_event
from ..v1.auth import get_current_user, get_current_user_optional

logger = get_logger(__name__)

router = APIRouter(prefix="/ebooks", tags=["ebooks"])


def _require_metislib():
    settings = get_settings()
    if not settings.metislib_enabled:
        raise HTTPException(status_code=503, detail="Ebooks service not available")
    return get_metislib_client()


async def _has_active_checkout(client, patron_hash: str, ebook_id: int) -> bool:
    """Whether the patron already has this shared-catalog ebook checked out.

    The coop is the source of truth (L30 keeps no local state for these
    borrows), and neither the coop nor the relay endpoints dedupe, so this is
    the only place a double-borrow / hold-on-held can be caught.
    """
    checkouts = await client.get_patron_checkouts(patron_hash)
    return any(
        isinstance(c, dict) and c.get("ebook_id") == ebook_id
        for c in checkouts
    )


# ============================================================================
# Public catalog browsing (no auth required)
# ============================================================================

@router.get("")
async def browse_ebooks(
    q: Optional[str] = Query(None, max_length=200),
    source_type: Optional[str] = Query(None, pattern="^(open_access|indie)$"),
    sort: Optional[str] = Query(None, pattern="^(newest|popular|rating|title)$"),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    limit: Optional[int] = Query(None, ge=1, le=100),
    exclude_warnings: Optional[list[str]] = Query(
        None,
        description="Content warning categories to exclude. Books whose content_warnings intersect with this list are dropped before pagination so totals and page counts stay accurate.",
    ),
    db: AsyncSession = Depends(get_db),
):
    """Browse the shared ebook catalog from MetisLib."""
    effective_limit = limit if limit is not None and per_page == 20 else per_page

    # Phase 2: indie titles come from the L30-owned catalog, not the proxy.
    if source_type == "indie":
        return await IndieCatalogService(db).browse(
            q=q, sort=sort, page=page, per_page=effective_limit,
            exclude_warnings=exclude_warnings,
        )

    client = _require_metislib()
    filters = {}
    if source_type:
        filters["source_type"] = source_type
    if sort:
        filters["sort"] = sort

    exclude_set = {w.strip().lower() for w in exclude_warnings or [] if w and w.strip()}

    try:
        if exclude_set:
            # MetisLib has no native warning filter, so over-fetch and re-paginate
            # locally to keep totals and page counts accurate. Indie catalog is
            # small (under a few hundred titles), so a single bulk fetch is fine.
            fetch_size = 100
            all_items: list[dict] = []
            fetch_page = 1
            metislib_total = 0
            while True:
                chunk = await client.search_catalog(
                    query=q, filters=filters, page=fetch_page, per_page=fetch_size,
                )
                if not isinstance(chunk, dict):
                    break
                metislib_total = chunk.get("total", metislib_total)
                items = chunk.get("items", []) or []
                all_items.extend(items)
                if not items or len(all_items) >= metislib_total or fetch_page >= 20:
                    break
                fetch_page += 1

            def _matches_excluded(item: dict) -> bool:
                warnings = item.get("content_warnings") or []
                if not isinstance(warnings, list):
                    return False
                for w in warnings:
                    if isinstance(w, str) and w.strip().lower() in exclude_set:
                        return True
                return False

            filtered = [it for it in all_items if not _matches_excluded(it)]
            total = len(filtered)

            if sort:
                if sort == "newest":
                    filtered.sort(key=lambda x: x.get("created_at", ""), reverse=True)
                elif sort == "popular":
                    filtered.sort(key=lambda x: x.get("total_borrows", 0), reverse=True)
                elif sort == "rating":
                    filtered.sort(key=lambda x: x.get("average_rating") or 0, reverse=True)
                elif sort == "title":
                    filtered.sort(key=lambda x: (x.get("title") or "").lower())

            start = (page - 1) * effective_limit
            end = start + effective_limit
            page_items = filtered[start:end]
            pages = max(1, (total + effective_limit - 1) // effective_limit) if total else 1
            return {
                "items": page_items,
                "total": total,
                "page": page,
                "per_page": effective_limit,
                "pages": pages,
            }

        result = await client.search_catalog(query=q, filters=filters, page=page, per_page=effective_limit)
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="Ebooks service temporarily unavailable") from None
    except MetisLibError as e:
        logger.error(f"MetisLib catalog error: {e}")
        raise HTTPException(status_code=502, detail="Error fetching ebooks") from e

    # Apply local sort as fallback (MetisLib may not support sort param)
    if sort and isinstance(result, dict) and "items" in result:
        items = result["items"]
        if sort == "newest":
            items.sort(key=lambda x: x.get("created_at", ""), reverse=True)
        elif sort == "popular":
            items.sort(key=lambda x: x.get("total_borrows", 0), reverse=True)
        elif sort == "rating":
            items.sort(key=lambda x: x.get("average_rating") or 0, reverse=True)
        elif sort == "title":
            items.sort(key=lambda x: (x.get("title") or "").lower())
        result["items"] = items

    return result


async def _hydrate_items(db, ids):
    """Hydrate ebook ids for the discovery rails: indie ids from the L30-owned
    catalog, any non-indie (open-access) ids via MetisLib. Returns {id: item}."""
    ids = [i for i in (ids or []) if i is not None]
    if not ids:
        return {}
    out = {it["id"]: it for it in await IndieCatalogService(db).by_ids(ids)}
    missing = [i for i in ids if i not in out]
    if missing:
        client = _require_metislib()
        for mid in missing:
            try:
                out[mid] = await client.get_ebook(mid)
            except (MetisLibNotFound, MetisLibUnavailable, MetisLibError) as exc:
                logger.warning("hydrate skip %s: %s", mid, exc)
    return out


@router.get("/featured")
async def get_featured_ebooks(db: AsyncSession = Depends(get_db)):
    """Get locally curated featured ebooks, hydrated from MetisLib."""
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

    feat_ids = [row.metislib_ebook_id for row in featured_rows]
    hydrated = await _hydrate_items(db, feat_ids)
    items = []
    for row in featured_rows:
        ebook = hydrated.get(row.metislib_ebook_id)
        if ebook is None:
            continue
        ebook = dict(ebook)
        if row.theme_title:
            ebook["theme_title"] = row.theme_title
        items.append(ebook)

    return {"items": items, "total": len(items), "page": 1, "pages": 1}


@router.get("/popular")
async def get_popular_ebooks(
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    """Get popular indie ebooks by borrow count (L30-owned catalog)."""
    return await IndieCatalogService(db).browse(sort="popular", per_page=limit)


@router.get("/collections")
async def get_ebook_collections(db: AsyncSession = Depends(get_db)):
    """Get locally curated ebook collections, hydrated from MetisLib."""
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

    all_ids = [item.metislib_ebook_id for coll in collections for item in coll.items]
    hydrated = await _hydrate_items(db, all_ids)

    output = []
    for coll in collections:
        ebooks = [hydrated[item.metislib_ebook_id] for item in coll.items if item.metislib_ebook_id in hydrated]
        output.append({
            "id": coll.id,
            "title": coll.title,
            "description": coll.description,
            "ebooks": ebooks,
        })

    return {"items": output, "total": len(output)}




# ============================================================================
# Genre and staff-picks discovery (public, no auth)
# ============================================================================

@router.get("/genres")
async def get_genre_list(db: AsyncSession = Depends(get_db)):
    """Aggregate genre counts from the L30-owned indie catalog."""
    rows = await IndieCatalogService(db).genres()
    return [
        {
            "name": r["genre"],
            "slug": r["genre"].lower().replace(" ", "_").replace("/", "-"),
            "count": r["count"],
            "description": None,
        }
        for r in rows
    ]


@router.get("/staff-picks")
async def get_staff_picks_ebooks(db: AsyncSession = Depends(get_db)):
    """Get staff-picked ebooks from the 'Staff Picks' collection."""
    from sqlalchemy import func as sqlfunc
    stmt = (
        select(EbookCollection)
        .where(
            EbookCollection.status == CollectionStatus.PUBLISHED,
            sqlfunc.lower(EbookCollection.title).like("%staff pick%"),
        )
        .options(selectinload(EbookCollection.items))
        .limit(1)
    )
    result = await db.execute(stmt)
    collection = result.scalar_one_or_none()

    if not collection or not collection.items:
        return {"items": [], "total": 0}

    sp_ids = [item.metislib_ebook_id for item in collection.items]
    hydrated = await _hydrate_items(db, sp_ids)
    items = [hydrated[i] for i in sp_ids if i in hydrated]

    return {"items": items, "total": len(items)}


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
        raise HTTPException(status_code=503, detail="Ebooks service temporarily unavailable") from None
    except MetisLibError as e:
        logger.error(f"MetisLib checkouts error: {e}")
        raise HTTPException(status_code=502, detail="Error fetching checkouts") from e


@router.get("/featured-author")
async def get_featured_author(db: AsyncSession = Depends(get_db)):
    """Return a random indie author who has a bio, for the Author Spotlight section."""
    import random as _random
    from ...models.indie_author import IndieAuthor

    stmt = select(IndieAuthor).where(
        IndieAuthor.bio.isnot(None),
        IndieAuthor.bio != "",
    )
    result = await db.execute(stmt)
    authors = result.scalars().all()

    if not authors:
        raise HTTPException(status_code=404, detail="No featured authors available")

    author = _random.choice(authors)

    # Count this author's titles in the L30-owned catalog.
    from sqlalchemy import func as _func
    book_count = (
        await db.execute(
            select(_func.count(IndieEbook.id)).where(
                IndieEbook.author_pen_name == author.pen_name,
                IndieEbook.title.isnot(None),
            )
        )
    ).scalar() or 0

    return {
        "id": author.id,
        "pen_name": author.pen_name,
        "bio": author.bio,
        "profile_image_url": author.profile_image_url,
        "book_count": book_count,
    }



# ============================================================================
# Detail and per-ebook actions
# ============================================================================

@router.get("/{ebook_id}")
async def get_ebook_detail(
    ebook_id: int,
    entry_type: Optional[str] = Query(None, pattern="^(ebook|indie_ebook)$"),
    db: AsyncSession = Depends(get_db),
):
    """Get full detail for a single ebook.

    When the id belongs to an indie title, attach the L30 IndieEbook PK as
    `indie_ebook_id`. The catalog surface keys ebooks by metislib_ebook_id, but
    the indie lending endpoints (borrow / reader / review-eligibility) key on the
    IndieEbook PK, so the detail page needs both ids to drive lending actions.
    """
    # Phase 2: indie detail comes from the L30-owned catalog.
    if entry_type == "indie_ebook":
        item = await IndieCatalogService(db).get_detail(ebook_id)
        if item is None:
            raise HTTPException(status_code=404, detail="Ebook not found")
        return item

    client = _require_metislib()
    indie_row = (
        await db.execute(
            select(IndieEbook).where(IndieEbook.metislib_ebook_id == ebook_id)
        )
    ).scalar_one_or_none()
    try:
        ebook = await client.get_ebook(ebook_id, entry_type=entry_type)
    except MetisLibNotFound:
        raise HTTPException(status_code=404, detail="Ebook not found") from None
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="Ebooks service temporarily unavailable") from None
    except MetisLibError as e:
        logger.error(f"MetisLib detail error: {e}")
        raise HTTPException(status_code=502, detail="Error fetching ebook") from e
    if indie_row is not None and isinstance(ebook, dict):
        ebook["indie_ebook_id"] = indie_row.id
    return ebook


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
        if await _has_active_checkout(client, patron_hash, ebook_id):
            raise HTTPException(status_code=409, detail="You already have this ebook checked out.")
        result = await client.checkout(ebook_id, patron_hash)
        title = result.get("title", "") if isinstance(result, dict) else ""
        author = result.get("author", "") if isinstance(result, dict) else ""
        await log_ebook_event(db, current_user.id, "metislib", "borrow", title, ebook_author=author)
        await db.commit()
        return result
    except MetisLibNotFound:
        raise HTTPException(status_code=404, detail="Ebook not found") from None
    except MetisLibForbidden:
        raise HTTPException(status_code=403, detail="This title isn't available at your library.") from None
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="Ebooks service temporarily unavailable") from None
    except MetisLibError as e:
        logger.error(f"MetisLib borrow error: {e}")
        raise HTTPException(status_code=502, detail="Error borrowing ebook") from e


@router.post("/{ebook_id}/hold")
async def place_hold_on_ebook(
    ebook_id: int,
    current_user: User = Depends(get_current_user),
):
    """Place a hold on an ebook."""
    client = _require_metislib()
    patron_hash = generate_patron_hash(current_user.id)
    try:
        if await _has_active_checkout(client, patron_hash, ebook_id):
            raise HTTPException(status_code=409, detail="You already have this ebook checked out.")
        return await client.place_hold(ebook_id, patron_hash)
    except MetisLibNotFound:
        raise HTTPException(status_code=404, detail="Ebook not found") from None
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="Ebooks service temporarily unavailable") from None
    except MetisLibError as e:
        logger.error(f"MetisLib hold error: {e}")
        raise HTTPException(status_code=502, detail="Error placing hold") from e


@router.get("/{ebook_id}/hold/status")
async def get_hold_status(
    ebook_id: int,
    current_user: User = Depends(get_current_user),
):
    """The current user's hold standing for an ebook (queue position / ready).

    Returns ``{on_hold: false}`` when the patron is not in the queue, rather
    than a 404, so the detail page can render a plain "place a hold" state.
    """
    client = _require_metislib()
    patron_hash = generate_patron_hash(current_user.id)
    try:
        data = await client.hold_status(ebook_id, patron_hash)
        return {"on_hold": True, **(data if isinstance(data, dict) else {})}
    except MetisLibNotFound:
        return {"on_hold": False}
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="Ebooks service temporarily unavailable") from None
    except MetisLibError as e:
        logger.error(f"MetisLib hold status error: {e}")
        raise HTTPException(status_code=502, detail="Error fetching hold status") from e


@router.delete("/{ebook_id}/hold")
async def leave_hold(
    ebook_id: int,
    current_user: User = Depends(get_current_user),
):
    """Leave the hold queue for an ebook.

    Auto-detects catalog vs indie: indie holds leave by ebook id
    (``DELETE /holds/indie/{id}``), catalog holds by hold id
    (``DELETE /holds/{hold_id}``).
    """
    client = _require_metislib()
    patron_hash = generate_patron_hash(current_user.id)
    try:
        status = await client.hold_status(ebook_id, patron_hash)
    except MetisLibNotFound:
        raise HTTPException(status_code=404, detail="You don't have a hold on this title.") from None
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="Ebooks service temporarily unavailable") from None
    except MetisLibError as e:
        logger.error(f"MetisLib hold lookup error: {e}")
        raise HTTPException(status_code=502, detail="Error leaving hold") from e

    try:
        if isinstance(status, dict) and status.get("kind") == "indie":
            return await client.leave_indie_hold(ebook_id, patron_hash)
        return await client.cancel_hold(int(status["hold_id"]), patron_hash)
    except MetisLibNotFound:
        raise HTTPException(status_code=404, detail="You don't have a hold on this title.") from None
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="Ebooks service temporarily unavailable") from None
    except MetisLibError as e:
        logger.error(f"MetisLib leave hold error: {e}")
        raise HTTPException(status_code=502, detail="Error leaving hold") from e


@router.post("/{ebook_id}/buy")
async def overflow_purchase(
    ebook_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Overflow purchases have been removed."""
    raise HTTPException(status_code=410, detail="Overflow purchases are no longer available")


@router.post("/{ebook_id}/buy/cancel")
async def cancel_overflow_purchase(
    ebook_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Overflow purchase cancellation has been removed."""
    raise HTTPException(status_code=410, detail="Overflow purchases are no longer available")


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
        raise HTTPException(status_code=404, detail="Checkout not found") from None
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="Ebooks service temporarily unavailable") from None
    except MetisLibError as e:
        logger.error(f"MetisLib download error: {e}")
        raise HTTPException(status_code=502, detail="Error getting download URL") from e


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
        author = result.get("author", "") if isinstance(result, dict) else ""
        # If MetisLib didn't return title, look it up from the borrow log
        if not title:
            borrow_result = await db.execute(
                select(EbookCheckoutLog)
                .where(
                    EbookCheckoutLog.user_id == current_user.id,
                    EbookCheckoutLog.action == "borrow",
                )
                .order_by(EbookCheckoutLog.recorded_at.desc())
                .limit(1)
            )
            borrow_entry = borrow_result.scalar_one_or_none()
            if borrow_entry:
                title = borrow_entry.ebook_title
                author = author or borrow_entry.ebook_author
        await log_ebook_event(db, current_user.id, "metislib", "return", title, ebook_author=author)
        await db.commit()
        return result
    except MetisLibNotFound:
        raise HTTPException(status_code=404, detail="Checkout not found") from None
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="Ebooks service temporarily unavailable") from None
    except MetisLibError as e:
        logger.error(f"MetisLib return error: {e}")
        raise HTTPException(status_code=502, detail="Error returning ebook") from e
