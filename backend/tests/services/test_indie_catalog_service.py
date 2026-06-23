# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
import json

import pytest

from app.core.datetime_utils import utc_now
from app.models.indie_ebook_borrow import BorrowStatus, IndieEbook, IndieEbookBorrow
from app.services.indie_catalog_service import IndieCatalogService, indie_row_to_item


def _ebook(**kw):
    base = dict(
        metislib_ebook_id=101,
        title="The Stim Garden",
        author_pen_name="R. Vane",
        description="desc",
        cover_url="http://x/c.jpg",
        genre="Literary Fiction",
        language="en",
        publication_year=2024,
        file_format="epub",
        content_warnings=json.dumps(["grief"]),
        subjects=json.dumps(["nature", "ND"]),
        content_rating=None,
        word_count=70000,
        page_count=269,
        isbn="978-x",
        author_id=5,
        copies_owned=5,
        copies_available=5,
        price_per_copy=None,
        imported_at=utc_now(),
    )
    base.update(kw)
    return IndieEbook(**base)


def _borrow(ebook_id, user_id, token, *, status=BorrowStatus.active, rating=None):
    return IndieEbookBorrow(
        ebook_id=ebook_id, user_id=user_id, due_at=utc_now(),
        access_token=token, status=status, rating=rating,
    )


@pytest.mark.asyncio
async def test_mapper_shape_and_defaults(db_session):
    row = _ebook()
    db_session.add(row)
    await db_session.flush()

    item = indie_row_to_item(row)

    assert item["id"] == 101
    assert item["indie_ebook_id"] == row.id
    assert item["source_type"] == "indie"
    assert item["entry_type"] == "indie_ebook"
    assert item["format"] == "EPUB"
    assert item["subjects"] == ["nature", "ND"]
    assert item["content_warnings"] == ["grief"]
    assert item["content_rating"] == "g"
    assert item["borrow_duration_days"] == 21
    assert item["price_per_copy"] == 10.00
    assert item["word_count"] == 70000
    assert item["page_count"] == 269
    assert item["isbn"] == "978-x"
    assert item["total_copies"] == 5


@pytest.mark.asyncio
async def test_browse_returns_contract_shape(db_session):
    for i in range(3):
        db_session.add(_ebook(metislib_ebook_id=200 + i, title=f"Title {i}"))
    await db_session.flush()

    res = await IndieCatalogService(db_session).browse(page=1, per_page=20)

    assert set(res) == {"items", "total", "page", "per_page", "pages"}
    assert res["total"] == 3
    assert len(res["items"]) == 3
    assert all(it["source_type"] == "indie" for it in res["items"])


@pytest.mark.asyncio
async def test_browse_q_filters_by_title(db_session):
    db_session.add(_ebook(metislib_ebook_id=301, title="Snowmelt Season"))
    db_session.add(_ebook(metislib_ebook_id=302, title="Desert Bloom"))
    await db_session.flush()

    res = await IndieCatalogService(db_session).browse(q="snowmelt")

    assert res["total"] == 1
    assert res["items"][0]["title"] == "Snowmelt Season"


@pytest.mark.asyncio
async def test_detail_derives_rating_and_availability(db_session, test_patron):
    row = _ebook(metislib_ebook_id=404, copies_owned=5)
    db_session.add(row)
    await db_session.flush()
    db_session.add(_borrow(row.id, test_patron.id, "tok-ret", status=BorrowStatus.returned, rating=4))
    db_session.add(_borrow(row.id, test_patron.id, "tok-act", status=BorrowStatus.active, rating=None))
    await db_session.flush()

    item = await IndieCatalogService(db_session).get_detail(404)

    assert item is not None
    assert item["average_rating"] == 4.0
    assert item["rating_count"] == 1
    assert item["total_borrows"] == 2
    assert item["available_copies"] == 4
    assert item["indie_ebook_id"] == row.id


@pytest.mark.asyncio
async def test_get_detail_missing_returns_none(db_session):
    assert await IndieCatalogService(db_session).get_detail(99999) is None
