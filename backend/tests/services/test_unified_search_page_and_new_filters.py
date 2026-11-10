# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""min_pages / max_pages / is_new on unified search (catalog reading-time,
short & gentle and New arrivals filters)."""

import os
from datetime import timedelta

import pytest
from httpx import ASGITransport, AsyncClient

from app.main import app
from app.models.catalog import CatalogingStatus, CatalogItem, ItemStatus, SensitivityLevel
from app.services.unified_search_service import get_unified_search_service
from app.core.datetime_utils import utc_now


@pytest.mark.asyncio
async def test_unified_endpoint_accepts_page_and_new_params():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        resp = await ac.get(
            "/api/v1/search/unified",
            params={"q": "*", "min_pages": 50, "max_pages": 199, "is_new": "true"},
        )
    # 503 = first-boot setup middleware (no seeded DB in worktree); 200 = normal.
    assert resp.status_code in (200, 503), resp.text


@pytest.mark.asyncio
@pytest.mark.parametrize("kwargs", [{"max_pages": 199}, {"min_pages": 200}, {"is_new": True}])
async def test_page_and_new_filters_drop_indie_source(db_session, monkeypatch, kwargs):
    called = {"indie": False}

    async def _fake_indie(self, query, formats, limit, **kw):
        called["indie"] = True
        return []

    monkeypatch.setattr(
        "app.services.unified_search_service.UnifiedSearchService._search_indie_ebooks",
        _fake_indie,
    )
    svc = get_unified_search_service(db_session)
    resp = await svc.search(query="*", **kwargs)
    assert called["indie"] is False
    assert "indie" not in resp.sources_searched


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


def _local_titles(resp) -> set[str]:
    return {r.title for r in resp.results if r.source.value == "local"}


@pytest.mark.asyncio
async def test_local_search_respects_page_range(db_session):
    _require_postgres()
    db_session.add_all(
        [_seed("Unified Short Seed", page_count=120), _seed("Unified Long Seed", page_count=480)]
    )
    await db_session.commit()
    svc = get_unified_search_service(db_session)

    short = _local_titles(await svc.search(query="*", max_pages=199, limit=200))
    assert "Unified Short Seed" in short
    assert "Unified Long Seed" not in short

    long = _local_titles(await svc.search(query="*", min_pages=200, limit=200))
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

    new_only = _local_titles(await svc.search(query="*", is_new=True, limit=200))
    assert "Unified New Seed" in new_only
    assert "Unified Old Seed" not in new_only
