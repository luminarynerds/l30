# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""min_pages / max_pages on /catalog/search (reading-time and short & gentle filters)."""

from unittest.mock import AsyncMock, patch

import pytest

from app.models.catalog import CatalogingStatus, CatalogItem, ItemStatus

pytestmark = pytest.mark.asyncio


async def _get(staff_client, url: str):
    with (
        patch("app.api.v1.catalog.helpers.get_cached", new=AsyncMock(return_value=None)),
        patch("app.api.v1.catalog.helpers.set_cached", new=AsyncMock(return_value=None)),
    ):
        return await staff_client.get(url)


@pytest.fixture
async def books_across_page_counts(test_db):
    """Five books: 90, 150, 250 and 400 pages, plus one with no page count."""
    items = []
    for title, pages in [
        ("Ninety Pages", 90),
        ("One Fifty Pages", 150),
        ("Two Fifty Pages", 250),
        ("Four Hundred Pages", 400),
        ("Unknown Pages", None),
    ]:
        item = CatalogItem(
            title=title,
            author="Page Count Author",
            status=ItemStatus.available,
            page_count=pages,
            cataloging_status=CatalogingStatus.CATALOGED,
        )
        test_db.add(item)
        items.append(item)
    await test_db.commit()
    return items


async def _titles(staff_client, query: str) -> set[str]:
    r = await _get(
        staff_client, f"/api/v1/catalog/search?author=Page+Count+Author&per_page=50&{query}"
    )
    assert r.status_code == 200, r.text
    return {it["title"] for it in r.json()["items"]}


async def test_max_pages_keeps_only_short_books(staff_client, books_across_page_counts):
    assert await _titles(staff_client, "max_pages=199") == {"Ninety Pages", "One Fifty Pages"}


async def test_page_range_is_inclusive(staff_client, books_across_page_counts):
    assert await _titles(staff_client, "min_pages=150&max_pages=250") == {
        "One Fifty Pages",
        "Two Fifty Pages",
    }


async def test_no_page_filter_returns_all_including_unknown(staff_client, books_across_page_counts):
    assert len(await _titles(staff_client, "")) == 5


async def test_contradictory_range_returns_empty_not_error(staff_client, books_across_page_counts):
    # "4+ hours" + "Short & gentle" sends min 300 / max 199. The facets call
    # hits this endpoint, so an error here would blank the sidebar.
    assert await _titles(staff_client, "min_pages=300&max_pages=199") == set()


async def test_out_of_range_page_count_is_rejected_before_the_database(staff_client):
    r = await _get(staff_client, "/api/v1/catalog/search?max_pages=99999999999")
    assert r.status_code == 422
