# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Resolve the L30 home page from DB rows.

Everything that renders on `/` comes from rows — no fallback content, no
hard-coded shelves. If the DB is empty, the endpoint returns an empty payload
and the frontend renders an admin-editable empty state.

Caching: composite payload cached under Redis key `home:page` with a 60s TTL.
Any admin write to home tables must call :func:`bust_home_page_cache`.
"""

from __future__ import annotations

import json
import logging
from datetime import datetime, timezone
from typing import List, Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..core.cache import get_redis
from ..models.catalog import CatalogingStatus, CatalogItem, SensitivityLevel
from ..models.home import (
    HomeHeroPick,
    HomePageConfig,
    HomeShelf,
    HomeShelfQueryKind,
)
from ..schemas.home import (
    HeroPickRead,
    HomeItemCard,
    HomePageConfigRead,
    HomePageRead,
    ShelfRead,
)


logger = logging.getLogger(__name__)

HOME_PAGE_CACHE_KEY = "home:page"
HOME_PAGE_CACHE_TTL = 60  # seconds


# ---------------------------------------------------------------------------
# Cache helpers
# ---------------------------------------------------------------------------


async def _cache_get() -> Optional[HomePageRead]:
    try:
        redis = await get_redis()
    except Exception:  # pragma: no cover - degrades gracefully
        return None
    if redis is None:
        return None
    try:
        raw = await redis.get(HOME_PAGE_CACHE_KEY)
    except Exception:  # pragma: no cover
        return None
    if not raw:
        return None
    try:
        return HomePageRead.model_validate_json(raw)
    except Exception:
        return None


async def _cache_set(payload: HomePageRead) -> None:
    try:
        redis = await get_redis()
    except Exception:  # pragma: no cover
        return
    if redis is None:
        return
    try:
        await redis.set(
            HOME_PAGE_CACHE_KEY,
            payload.model_dump_json(),
            ex=HOME_PAGE_CACHE_TTL,
        )
    except Exception:  # pragma: no cover
        logger.debug("home page cache set failed", exc_info=True)


async def bust_home_page_cache() -> None:
    """Delete the cached page payload. Call after every admin write."""
    try:
        redis = await get_redis()
    except Exception:  # pragma: no cover
        return
    if redis is None:
        return
    try:
        await redis.delete(HOME_PAGE_CACHE_KEY)
    except Exception:  # pragma: no cover
        logger.debug("home page cache delete failed", exc_info=True)


# ---------------------------------------------------------------------------
# Resolution
# ---------------------------------------------------------------------------


def _is_public_item(item: CatalogItem) -> bool:
    """Whether a catalog item is safe to surface on the anon-visible home page.

    Mirrors the visibility rules enforced by the public catalog detail endpoint
    and the cover proxy (``api/v1/catalog/covers.py``): only ``cataloged``
    items with ``public`` sensitivity. Uncataloged and in_progress records,
    and anything more sensitive than ``public``, are staff-only and must not
    appear on the home page (otherwise the cover proxy returns 404 for anon
    visitors while the title still renders -- broken jacket covers).
    """
    return (
        item.cataloging_status == CatalogingStatus.CATALOGED
        and item.sensitivity_level == SensitivityLevel.PUBLIC
    )


def _apply_public_filter(stmt):
    """Add the anon-visibility WHERE clauses to a CatalogItem select."""
    return stmt.where(
        CatalogItem.cataloging_status == CatalogingStatus.CATALOGED,
        CatalogItem.sensitivity_level == SensitivityLevel.PUBLIC,
    )


def _to_item_card(item: CatalogItem) -> HomeItemCard:
    return HomeItemCard(
        id=item.id,
        title=item.title,
        author=item.author,
        item_type=getattr(item.item_type, "value", None) if item.item_type else None,
    )


async def _resolve_hero(db: AsyncSession) -> Optional[HeroPickRead]:
    now = datetime.now(timezone.utc)
    stmt = (
        select(HomeHeroPick)
        .where(HomeHeroPick.active_from <= now)
        .where(
            (HomeHeroPick.active_to.is_(None)) | (HomeHeroPick.active_to >= now)
        )
        .order_by(HomeHeroPick.active_from.desc())
        .options(selectinload(HomeHeroPick.item))  # [[feedback_l30_async_property_landmine]]
        .limit(1)
    )
    res = await db.execute(stmt)
    pick = res.scalars().first()
    if pick is None or pick.item is None:
        return None
    if not _is_public_item(pick.item):
        # Active hero references a non-public item (uncataloged or sensitive);
        # treat as "no hero" rather than render a card with a broken cover.
        return None
    return HeroPickRead(
        id=pick.id,
        item=_to_item_card(pick.item),
        annotation_md=pick.annotation_md,
        cta_label=pick.cta_label,
        cta_href=pick.cta_href,
        active_from=pick.active_from,
        active_to=pick.active_to,
    )


async def _resolve_shelf_items(
    db: AsyncSession, shelf: HomeShelf
) -> List[CatalogItem]:
    """Dispatch to the right query for `shelf.query_kind`.

    Returns a list of CatalogItem rows. Empty result means the shelf will be
    dropped from the page payload upstream.
    """
    params = shelf.query_params or {}
    limit = max(1, min(shelf.max_items or 6, 24))
    # Restrict every shelf to anon-visible items (cataloged + public).
    # Without this, uncataloged/sensitive records leak into the public home
    # page and the cover proxy 404s their jackets while titles still render.
    base = _apply_public_filter(select(CatalogItem))

    kind = shelf.query_kind
    if isinstance(kind, str):
        kind = HomeShelfQueryKind(kind)

    if kind == HomeShelfQueryKind.new_arrivals:
        stmt = base.order_by(CatalogItem.created_at.desc()).limit(limit)
    elif kind == HomeShelfQueryKind.staff_picks:
        stmt = (
            base.where(CatalogItem.staff_pick.is_(True))
            .order_by(CatalogItem.featured_at.desc().nullslast())
            .limit(limit)
        )
    elif kind == HomeShelfQueryKind.subject:
        subject = (params.get("subject") or "").strip()
        if not subject:
            return []
        # catalog_items.subjects is String(500) with mixed comma/semicolon
        # delimiters per [[feedback_l30_catalog_subjects_delimiters]]; v1
        # ships a substring match. A future migration can split into rows.
        stmt = (
            base.where(CatalogItem.subjects.ilike(f"%{subject}%"))
            .order_by(CatalogItem.created_at.desc())
            .limit(limit)
        )
    elif kind == HomeShelfQueryKind.format:
        # Catalog has no single "format" column; spec maps to media_format.
        media_format = (params.get("media_format") or params.get("format") or "").strip()
        if not media_format:
            return []
        stmt = (
            base.where(CatalogItem.media_format == media_format)
            .order_by(CatalogItem.created_at.desc())
            .limit(limit)
        )
    elif kind == HomeShelfQueryKind.circulation_top:
        # TODO: implement once a circulation_events / aggregated checkout
        # source is in place. Returning empty keeps the shelf hidden until
        # data exists.
        return []
    elif kind == HomeShelfQueryKind.manual_list:
        ids = params.get("item_ids") or []
        if not isinstance(ids, list) or not ids:
            return []
        # Preserve the admin-specified order.
        stmt = base.where(CatalogItem.id.in_(ids)).limit(limit)
        res = await db.execute(stmt)
        rows = {item.id: item for item in res.scalars().all()}
        return [rows[i] for i in ids if i in rows][:limit]
    else:  # pragma: no cover - defensive
        return []

    res = await db.execute(stmt)
    return list(res.scalars().all())


async def _resolve_config(db: AsyncSession) -> Optional[HomePageConfigRead]:
    res = await db.execute(select(HomePageConfig).where(HomePageConfig.id == 1))
    cfg = res.scalars().first()
    if cfg is None:
        return None
    return HomePageConfigRead.model_validate(cfg)


async def resolve_home_page(
    db: AsyncSession, *, use_cache: bool = True
) -> HomePageRead:
    """Build the home page payload from DB rows (with optional Redis cache)."""

    if use_cache:
        cached = await _cache_get()
        if cached is not None:
            return cached

    config = await _resolve_config(db)
    hero = None
    if config is None or config.hero_visible:
        hero = await _resolve_hero(db)

    shelves_stmt = (
        select(HomeShelf)
        .where(HomeShelf.is_active.is_(True))
        .order_by(HomeShelf.sort_order.asc(), HomeShelf.id.asc())
    )
    res = await db.execute(shelves_stmt)
    shelf_rows = list(res.scalars().all())

    resolved: List[ShelfRead] = []
    for shelf in shelf_rows:
        items = await _resolve_shelf_items(db, shelf)
        if not items:
            # Drop empty shelves — they never appear with items:[] in the response.
            continue
        resolved.append(
            ShelfRead(
                id=shelf.id,
                slug=shelf.slug,
                heading=shelf.heading,
                description=shelf.description,
                view_all_href=shelf.view_all_href,
                items=[_to_item_card(it) for it in items],
            )
        )

    payload = HomePageRead(config=config, hero=hero, shelves=resolved)

    if use_cache:
        await _cache_set(payload)

    return payload
