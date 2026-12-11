# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""min_pages / max_pages / is_new on unified search (catalog reading-time,
short & gentle and New arrivals filters), for the local and indie sources."""

import os
from datetime import timedelta
from unittest.mock import AsyncMock, patch

import pytest

from app.core.datetime_utils import utc_now
from app.models.catalog import CatalogingStatus, CatalogItem, ItemStatus, SensitivityLevel
from app.models.indie_ebook_borrow import IndieEbook
from app.services.unified_search_service import get_unified_search_service


@pytest.fixture(autouse=True)
def _no_catalog_cache():
    # The local path caches catalog:search payloads in Redis; a rerun must not
    # read results from a previous run.
    with (
        patch("app.api.v1.catalog.helpers.get_cached", new=AsyncMock(return_value=None)),
        patch("app.api.v1.catalog.helpers.set_cached", new=AsyncMock(return_value=None)),
    ):
        yield


def _require_postgres():
    db_url = os.environ.get("DATABASE_URL", "")
    if db_url.startswith("sqlite") or not db_url:
        pytest.skip("requires PostgreSQL: _execute_catalog_search uses und-x-icu collation")


def _seed(title: str, **fields) -> CatalogItem:
    return CatalogItem(
        title=title,
        author="Unified Filter Author",
        status=ItemStatus.available,
        sensitivity_level=SensitivityLevel.PUBLIC,
        cataloging_status=CatalogingStatus.CATALOGED,
        **fields,
    )


def _titles(resp, source: str) -> set[str]:
    return {r.title for r in resp.results if r.source.value == source}


@pytest.mark.asyncio
async def test_local_search_respects_page_range(db_session):
    _require_postgres()
    db_session.add_all(
        [_seed("Unified Short Seed", page_count=120), _seed("Unified Long Seed", page_count=480)]
    )
    await db_session.commit()
    svc = get_unified_search_service(db_session)

    short = _titles(await svc.search(query="*", max_pages=199, limit=200), "local")
    assert "Unified Short Seed" in short
    assert "Unified Long Seed" not in short

    long = _titles(await svc.search(query="*", min_pages=200, limit=200), "local")
    assert "Unified Long Seed" in long
    assert "Unified Short Seed" not in long


@pytest.mark.asyncio
async def test_local_search_respects_is_new(db_session):
    _require_postgres()
    old = _seed("Unified Old Seed")
    old.created_at = utc_now() - timedelta(days=400)
    db_session.add_all([old, _seed("Unified New Seed")])
    await db_session.commit()
    svc = get_unified_search_service(db_session)

    new_only = _titles(await svc.search(query="*", is_new=True, limit=200), "local")
    assert "Unified New Seed" in new_only
    assert "Unified Old Seed" not in new_only


def _indie(title: str, **fields) -> IndieEbook:
    return IndieEbook(title=title, copies_owned=1, copies_available=1, **fields)


@pytest.mark.asyncio
async def test_indie_is_filtered_by_page_count_not_dropped(db_session):
    db_session.add_all(
        [_indie("Indie Short Seed", page_count=110), _indie("Indie Long Seed", page_count=520)]
    )
    await db_session.commit()
    svc = get_unified_search_service(db_session)

    resp = await svc.search(query="*", sources=None, max_pages=199, limit=200)
    assert "indie" in resp.sources_searched
    short = _titles(resp, "indie")
    assert "Indie Short Seed" in short
    assert "Indie Long Seed" not in short


@pytest.mark.asyncio
async def test_indie_is_filtered_by_import_date_for_new_arrivals(db_session):
    db_session.add_all(
        [
            _indie("Indie Fresh Seed", imported_at=utc_now() - timedelta(days=3)),
            _indie("Indie Stale Seed", imported_at=utc_now() - timedelta(days=200)),
        ]
    )
    await db_session.commit()
    svc = get_unified_search_service(db_session)

    resp = await svc.search(query="*", is_new=True, limit=200)
    assert "indie" in resp.sources_searched
    fresh = _titles(resp, "indie")
    assert "Indie Fresh Seed" in fresh
    assert "Indie Stale Seed" not in fresh
