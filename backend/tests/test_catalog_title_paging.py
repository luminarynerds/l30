# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Catalog title selection, filters and the windows returned to readers."""

from datetime import timedelta

import pytest

from app.core.datetime_utils import utc_now
from app.models.catalog import (
    Audience,
    CatalogItem,
    CatalogingStatus,
    ItemStatus,
    ItemType,
    SensitivityLevel,
)
from app.models.indie_ebook_borrow import IndieEbook
from app.services.unified_search_service import ContentSource, UnifiedSearchService

pytestmark = pytest.mark.asyncio


def book(title, **fields):
    return CatalogItem(
        **{
            "title": title,
            "author": "Jo Read",
            "item_type": ItemType.book,
            "status": ItemStatus.available,
            "cataloging_status": CatalogingStatus.CATALOGED,
            "sensitivity_level": SensitivityLevel.PUBLIC,
            "audience": Audience.children,
            **fields,
        }
    )


async def test_kids_shortcut_uses_public_children_books_and_preserves_literal_search(test_db):
    test_db.add_all(
        [
            book("Mouse Island"),
            book("The Park", audience=Audience.adult),
            book("Space", item_type=ItemType.dvd),
            book("Retired", status=ItemStatus.withdrawn),
            book("Restricted", sensitivity_level=SensitivityLevel.CONFIDENTIAL),
            IndieEbook(title="Books for Kids", copies_owned=1),
        ]
    )
    await test_db.flush()
    service = UnifiedSearchService(test_db)
    result = await service.search("Books  for KIDS")
    assert [item.title for item in result.results] == ["Mouse Island"]
    assert result.sources_searched == ["local"]
    if test_db.get_bind().dialect.name == "postgresql":
        literal = await service.search('"Books for kids"', sources=[ContentSource.LOCAL])
        assert literal.results == []


async def test_group_before_counting_and_paging_and_prefer_an_available_record(test_db):
    test_db.add_all(
        [
            book("Alpine", isbn="123", status=ItemStatus.checked_out),
            book("Alpine", isbn="123"),
            book("Bridge"),
            book("Bridge"),
            book("Creek"),
        ]
    )
    await test_db.flush()
    service = UnifiedSearchService(test_db)
    params = dict(
        query="*", sources=[ContentSource.LOCAL], limit=2, sort_by="title", sort_direction="asc"
    )
    first = await service.search(**params)
    second = await service.search(**params, offset=2)
    assert first.total_results == second.total_results == 3
    assert [item.title for item in first.results] == ["Alpine", "Bridge"]
    assert first.results[0].is_available
    assert [item.title for item in second.results] == ["Creek"]
    assert first.has_more and not second.has_more
    raw = await service.search(**params, deduplicate=False)
    assert raw.total_results == 5
    assert [item.title for item in raw.results] == ["Alpine", "Alpine"]


async def test_large_print_pages_cover_every_title_once_with_tied_popularity(client, test_db):
    titles = {f"Volume {n:03d}" for n in range(1, 192)}
    test_db.add_all([book(title, is_large_print=True) for title in sorted(titles)])
    test_db.add_all(
        [
            book("Volume 100", is_large_print=True, status=ItemStatus.checked_out),
            book("Volume 101", is_large_print=True),
            book("Standard print", is_large_print=False),
        ]
    )
    await test_db.commit()

    async def page(offset):
        response = await client.get(
            "/api/v1/search/unified",
            params=dict(q="*", is_large_print=True, sort_by="popularity", limit=100, offset=offset),
        )
        assert response.status_code == 200
        data = response.json()
        assert data["total_results"] == 191
        assert data["has_more"] is (offset == 0)
        return [item["title"] for item in data["results"]]

    first = await page(0)
    second = await page(100)
    assert (len(first), len(second)) == (100, 91)
    assert set(first + second) == titles
    assert await page(100) == second


async def test_owned_ebook_filtering_and_order_precede_limit(test_db):
    test_db.add_all(
        [
            IndieEbook(title="Earlier", copies_owned=1, copies_available=1, publication_year=1990),
            IndieEbook(
                title="Checked out", copies_owned=1, copies_available=0, publication_year=2021
            ),
            IndieEbook(title="Zebra", copies_owned=1, copies_available=1, publication_year=2022),
            IndieEbook(title="Apple", copies_owned=1, copies_available=1, publication_year=2023),
            IndieEbook(title="Apple", copies_owned=1, copies_available=1, publication_year=2023),
        ]
    )
    await test_db.flush()
    service = UnifiedSearchService(test_db)
    params = dict(
        query="*",
        sources=[ContentSource.INDIE],
        year_min=2020,
        available_only=True,
        limit=1,
        sort_by="title",
        sort_direction="asc",
    )
    first = await service.search(**params)
    second = await service.search(**params, offset=1)
    assert first.total_results == second.total_results == 2
    assert [item.title for item in first.results + second.results] == ["Apple", "Zebra"]
    assert first.has_more and not second.has_more


async def test_api_applies_holdability_and_title_grouping_to_search_and_fallback(client, test_db):
    test_db.add_all(
        [
            book("Field Notes", publisher="Upland"),
            book("Field Notes", publisher="Upland"),
            book("Desk only", status=ItemStatus.reference, publisher="Other"),
            IndieEbook(title="Digital", copies_owned=1),
        ]
    )
    await test_db.commit()
    response = await client.get("/api/v1/search/unified?q=*&available_for_hold=true")
    assert response.status_code == 200
    assert [r["title"] for r in response.json()["results"]] == ["Field Notes"]
    response = await client.get("/api/v1/catalog/search?group_titles=true&publisher=Upland")
    assert response.status_code == 200
    assert response.json()["total"] == 1
    assert response.json()["items"][0]["title"] == "Field Notes"


async def test_unified_search_keeps_local_status_hold_rules_and_large_print(client, test_db):
    test_db.add_all(
        [
            book("Desk reference", status=ItemStatus.reference),
            book("Book on hold", status=ItemStatus.on_hold),
            book("Loaned", status=ItemStatus.checked_out, is_large_print=True),
        ]
    )
    await test_db.commit()

    response = await client.get("/api/v1/search/unified?q=*&sources=local")
    assert response.status_code == 200
    items = {item["title"]: item for item in response.json()["results"]}
    assert items["Desk reference"]["status"] == "reference"
    assert items["Desk reference"]["available_for_hold"] is False
    assert items["Book on hold"]["status"] == "on_hold"
    assert items["Book on hold"]["is_available"] is False
    assert items["Loaned"]["status"] == "checked_out"
    assert items["Loaned"]["available_for_hold"] is True
    assert items["Loaned"]["is_large_print"] is True


async def test_new_arrival_and_reading_length_filters_apply_before_counting(client, test_db):
    test_db.add_all(
        [
            book("Short", page_count=90),
            book("Long", page_count=501),
            book("Older", page_count=100, created_at=utc_now() - timedelta(days=45)),
        ]
    )
    await test_db.commit()
    for path, key in [("search/unified?q=*&", "results"), ("catalog/search?", "items")]:
        result = await client.get("/api/v1/" + path + "is_new=true&min_pages=80&max_pages=200")
        assert result.status_code == 200
        assert [row["title"] for row in result.json()[key]] == ["Short"]


async def test_author_and_series_counts_keep_other_selected_filters(client, test_db):
    test_db.add_all(
        [
            book("A", author="Lee", series_name="Fields", publisher="Upland"),
            book("A", author="Lee", series_name="Fields", publisher="Upland"),
            book("B", author="Kay", series_name="Fields", publisher="Upland"),
            book("C", author="Lee", series_name="Mountains", publisher="Upland"),
            book("D", author="Kim", series_name="Coast", publisher="Elsewhere"),
        ]
    )
    await test_db.commit()
    response = await client.get(
        "/api/v1/catalog/search",
        params={
            "author_facets": "Lee",
            "series_facets": "Fields",
            "publisher": "Upland",
            "group_titles": "true",
            "include_facets": "true",
        },
    )
    assert response.status_code == 200
    assert response.json()["total"] == 1
    facets = response.json()["facets"]
    assert {r["value"]: r["count"] for r in facets["author"]} == {"Lee": 1, "Kay": 1}
    assert {r["value"]: r["count"] for r in facets["series"]} == {"Fields": 1, "Mountains": 1}


async def test_online_only_formats_do_not_turn_into_an_unfiltered_local_search(client, test_db):
    test_db.add(book("Paper"))
    await test_db.commit()
    response = await client.get("/api/v1/search/unified?q=*&formats=video_streaming,music")
    assert response.status_code == 200
    assert response.json()["total_results"] == 0
