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
from app.models.inventory import ItemCondition, ItemCopy
from app.services.unified_search_service import ContentSource, UnifiedSearchService

pytestmark = pytest.mark.asyncio


@pytest.fixture(autouse=True)
def isolate_catalog_cache(monkeypatch):
    """Each test has a fresh database. Keep real cache hits and invalidation within it."""
    from uuid import uuid4

    from app.api.v1.catalog import helpers

    make_key = helpers.make_cache_key
    namespace = uuid4().hex
    monkeypatch.setattr(
        helpers, "make_cache_key", lambda *a, **kw: make_key(*a, **kw, test_id=namespace)
    )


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


@pytest.mark.parametrize(
    "path,key",
    [
        ("search/unified?q=*&sources=local", "results"),
        ("catalog/search?group_titles=true", "items"),
    ],
)
@pytest.mark.parametrize("allowed", [True, False])
async def test_hold_filter_applies_format_and_copy_condition_before_grouping(
    client, test_db, path, key, allowed
):
    digital = book("Parallel", item_type=ItemType.ebook, isbn="9780000000002")
    print_item = book("Parallel", isbn=digital.isbn)
    bad = book("Damaged copy")
    test_db.add_all(
        [
            digital,
            print_item,
            bad,
            book("Damaged title", status=ItemStatus.damaged),
            book("Digital only", item_type=ItemType.ebook),
            book("Borrowed", status=ItemStatus.checked_out),
        ]
    )
    await test_db.flush()
    test_db.add(ItemCopy(catalog_item_id=bad.id, barcode="BIND-1", condition=ItemCondition.DAMAGED))
    await test_db.commit()

    response = await client.get(f"/api/v1/{path}&available_for_hold={str(allowed).lower()}")
    assert response.status_code == 200
    items = {item["title"]: item for item in response.json()[key]}
    expected = (
        {"Parallel", "Borrowed"}
        if allowed
        else {"Parallel", "Digital only", "Damaged copy", "Damaged title"}
    )
    assert items.keys() == expected
    assert all(item["available_for_hold"] is allowed for item in items.values())
    selected = items["Parallel"]
    assert int(selected.get("source_id", selected["id"])) == (
        print_item.id if allowed else digital.id
    )
    if not allowed:
        assert items["Damaged copy"]["status"] == "damaged"


async def test_single_withdrawn_copy_cannot_mask_an_available_duplicate(client, test_db):
    old = book("Retained", isbn="9781111111111")
    new = book("Retained", isbn=old.isbn)
    newly_free = book("Back on shelf", status=ItemStatus.checked_out)
    damaged = book("Needs repair")
    test_db.add_all([old, new, newly_free, damaged])
    await test_db.flush()
    for item, condition in [
        (old, ItemCondition.WITHDRAWN),
        (new, ItemCondition.GOOD),
        (newly_free, ItemCondition.GOOD),
        (damaged, ItemCondition.DAMAGED),
    ]:
        test_db.add(
            ItemCopy(catalog_item_id=item.id, barcode=f"SEARCH-{item.id}", condition=condition)
        )
    await test_db.commit()

    result = await client.get("/api/v1/search/unified?q=*&sources=local&available_only=true")
    assert result.status_code == 200
    assert {int(item["source_id"]) for item in result.json()["results"]} == {new.id, newly_free.id}

    fallback = await client.get("/api/v1/catalog/search?group_titles=true&include_facets=true")
    assert fallback.status_code == 200
    data = fallback.json()
    assert data["total"] == 3
    assert {item["id"]: item["status"] for item in data["items"]} == {
        new.id: "available",
        newly_free.id: "available",
        damaged.id: "damaged",
    }
    assert {row["value"]: row["count"] for row in data["facets"]["status"]} == {
        "available": 2,
        "damaged": 1,
    }

    ungrouped = await client.get("/api/v1/catalog/search?status=available")
    assert {item["id"] for item in ungrouped.json()["items"]} == {new.id, newly_free.id}


async def test_local_digital_and_unusable_copies_reject_holds(client, test_db, test_patron):
    from app.core.security import create_access_token

    digital = book("Online", item_type=ItemType.ebook)
    bad = book("Out of service")
    held = book("Damaged on the hold shelf", status=ItemStatus.on_hold)
    test_db.add_all([digital, bad, held])
    await test_db.flush()
    test_db.add_all(
        [
            ItemCopy(
                catalog_item_id=bad.id, barcode="WITHDRAWN-1", condition=ItemCondition.WITHDRAWN
            ),
            ItemCopy(catalog_item_id=held.id, barcode="HELD-1", condition=ItemCondition.DAMAGED),
        ]
    )
    await test_db.commit()
    token = create_access_token(subject=test_patron.id, email=test_patron.email)
    for item in [bad, held, digital]:
        response = await client.post(
            "/api/v1/circulation/holds",
            json={"item_id": item.id},
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 422, response.text
        assert "ITEM_NOT_HOLDABLE" in response.text


async def test_last_copy_damaged_while_on_the_hold_shelf(test_db, test_patron):
    from app.models.circulation import Hold, HoldStatus
    from app.services.catalog_availability import load_copy_counts

    item = book("Held copy", status=ItemStatus.on_hold)
    test_db.add(item)
    await test_db.flush()
    copy = ItemCopy(catalog_item_id=item.id, barcode="SHELF-1", condition=ItemCondition.GOOD)
    hold = Hold(item_id=item.id, user_id=test_patron.id, status=HoldStatus.ready, position=1)
    test_db.add_all([copy, hold])
    await test_db.flush()
    before = (await load_copy_counts(test_db, [item.id]))[item.id]
    assert before.available == 0 and before.status == ItemStatus.on_hold

    copy.condition = ItemCondition.DAMAGED
    await test_db.flush()
    after = (await load_copy_counts(test_db, [item.id]))[item.id]
    assert after.available == 0 and after.status == ItemStatus.damaged
    assert hold.status == HoldStatus.ready


async def test_withdrawal_refreshes_search_and_cannot_leave_a_phantom_free_copy(
    client, test_db, test_staff
):
    from app.core.security import create_access_token
    from app.services.hold_service import free_copy_count

    item = book("Shelf check")
    test_db.add(item)
    await test_db.flush()
    copy = ItemCopy(catalog_item_id=item.id, barcode="ONE-LEFT", condition=ItemCondition.GOOD)
    test_db.add(copy)
    await test_db.commit()
    url = "/api/v1/catalog/search?group_titles=true&available_for_hold=true"
    assert (await client.get(url)).json()["total"] == 1
    token = create_access_token(subject=test_staff.id, email=test_staff.email)
    withdrawn = await client.post(
        f"/api/v1/inventory/copies/{copy.id}/withdraw",
        json={"reason": "Removed after damage"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert withdrawn.status_code == 200, withdrawn.text
    assert (await client.get(url)).json()["total"] == 0
    assert await free_copy_count(item, test_db) == 0


async def test_ready_hold_uses_only_the_usable_copy_and_restores_it_on_cancel(test_db, test_patron):
    from app.models.circulation import Hold, HoldStatus
    from app.services.hold_service import free_copy_count, recompute_title_availability

    item = book("Two barcodes")
    test_db.add(item)
    await test_db.flush()
    test_db.add_all(
        [
            ItemCopy(catalog_item_id=item.id, barcode="READABLE", condition=ItemCondition.GOOD),
            ItemCopy(
                catalog_item_id=item.id,
                barcode="DAMAGED",
                condition=ItemCondition.DAMAGED,
                copy_number=2,
            ),
        ]
    )
    hold = Hold(item_id=item.id, user_id=test_patron.id, status=HoldStatus.ready, position=1)
    test_db.add(hold)
    await test_db.flush()
    assert await free_copy_count(item, test_db) == 0
    await recompute_title_availability(item, test_db)
    assert item.status == ItemStatus.on_hold
    hold.status = HoldStatus.cancelled
    await test_db.flush()
    await recompute_title_availability(item, test_db)
    assert item.status == ItemStatus.available
    assert await free_copy_count(item, test_db) == 1


async def test_active_holds_with_the_same_timestamp_page_by_id(client, test_db, test_patron):
    from app.core.security import create_access_token
    from app.models.circulation import Hold, HoldStatus

    titles = [book(f"Hold {i}") for i in range(3)]
    test_db.add_all(titles)
    await test_db.flush()
    placed = utc_now()
    # Physical insertion order must not decide which tie crosses the page boundary.
    for i, item in zip((2, 0, 1), titles, strict=True):
        test_db.add(
            Hold(
                id=500 + i,
                user_id=test_patron.id,
                item_id=item.id,
                status=HoldStatus.pending,
                position=1,
                created_at=placed,
            )
        )
        await test_db.flush()
    await test_db.commit()
    token = create_access_token(subject=test_patron.id, email=test_patron.email)
    for route in ("holds", "holds/active"):
        seen = []
        for page in (1, 2):
            response = await client.get(
                f"/api/v1/circulation/{route}?page_size=2&page={page}",
                headers={"Authorization": f"Bearer {token}"},
            )
            assert response.status_code == 200, response.text
            seen.extend(row["id"] for row in response.json()["data"])
        assert seen == [500, 501, 502]


async def test_merged_duplicates_do_not_advertise_an_empty_next_page(client, test_db):
    test_db.add_all([book(f"Print {i}", isbn=f"9780000000{i:03}") for i in range(100)])
    test_db.add(
        IndieEbook(title="Digital copy", isbn="9780000000000", copies_owned=1, copies_available=1)
    )
    await test_db.commit()
    url = "/api/v1/search/unified?q=*&limit=100"
    merged = (await client.get(url)).json()
    assert merged["total_results"] == 101
    assert len(merged["results"]) == 100
    assert not merged["has_more"]
    raw = (await client.get(url + "&deduplicate=false")).json()
    assert raw["total_results"] == 101 and raw["has_more"]
    next_page = (await client.get(url + "&deduplicate=false&offset=100")).json()
    assert len(next_page["results"]) == 1
