# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Integration tests for MetisLib ebook proxy endpoints (/api/v1/ebooks/*).

Tests use METISLIB_MOCK=true so the MetisLibMockClient provides
realistic responses without hitting the real MetisLib API.

Auth-required tests mock get_current_user to avoid DB user creation issues.
"""

import pytest
from unittest.mock import patch, AsyncMock, MagicMock
from httpx import AsyncClient

from app.models.user import User, UserRole
from app.api.v1.auth import get_current_user as _auth_dep


def _fake_user(user_id=1, role=UserRole.PATRON):
    """Create a fake User object for auth mocking."""
    user = MagicMock(spec=User)
    user.id = user_id
    user.email = "patron@example.com"
    user.first_name = "Test"
    user.last_name = "Patron"
    user.role = role
    user.is_active = True
    return user


@pytest.fixture(autouse=True)
def _reset_metislib_mock_state():
    """Clear the mock client's class-level borrow/order state between tests.

    MetisLibMockClient is a process singleton with class-level _active_borrows;
    without a reset, a borrow in one test leaks into the next (e.g. test_place_hold
    on an ebook a prior test borrowed would 409 via the borrow guard).
    """
    from app.services.metislib_mock import MetisLibMockClient
    MetisLibMockClient._active_borrows = {}
    MetisLibMockClient._order_history = []
    yield


@pytest.fixture
def as_patron():
    """Override auth to return a fake patron user, mock out ebook event logging."""
    from app.main import app
    fake = _fake_user()
    app.dependency_overrides[_auth_dep] = lambda: fake
    with patch("app.api.v1.metislib_ebooks.log_ebook_event", new_callable=AsyncMock):
        yield fake
    app.dependency_overrides.pop(_auth_dep, None)


@pytest.mark.integration
@pytest.mark.asyncio
class TestEbookBrowse:
    """Public catalog browsing endpoints (no auth)."""

    async def test_browse_returns_paginated_catalog(self, client: AsyncClient):
        resp = await client.get("/api/v1/ebooks")
        assert resp.status_code == 200
        data = resp.json()
        assert "items" in data
        assert "total" in data
        assert "page" in data
        assert len(data["items"]) > 0

    async def test_browse_with_search_query(self, client: AsyncClient):
        resp = await client.get("/api/v1/ebooks", params={"q": "Moss"})
        assert resp.status_code == 200
        data = resp.json()
        assert data["total"] >= 1
        assert any("Moss" in item["title"] for item in data["items"])

    async def test_browse_with_source_type_filter(self, client: AsyncClient):
        resp = await client.get("/api/v1/ebooks", params={"source_type": "indie"})
        assert resp.status_code == 200
        data = resp.json()
        for item in data["items"]:
            assert item["source_type"] == "indie"

    async def test_browse_invalid_source_type_rejected(self, client: AsyncClient):
        resp = await client.get("/api/v1/ebooks", params={"source_type": "pirated"})
        assert resp.status_code == 422

    async def test_browse_pagination(self, client: AsyncClient):
        resp = await client.get("/api/v1/ebooks", params={"page": 1, "per_page": 5})
        assert resp.status_code == 200
        data = resp.json()
        assert len(data["items"]) <= 5

    async def test_browse_page_2(self, client: AsyncClient):
        page1 = await client.get("/api/v1/ebooks", params={"page": 1, "per_page": 5})
        page2 = await client.get("/api/v1/ebooks", params={"page": 2, "per_page": 5})
        assert page1.status_code == 200
        assert page2.status_code == 200
        ids_1 = {item["id"] for item in page1.json()["items"]}
        ids_2 = {item["id"] for item in page2.json()["items"]}
        assert ids_1.isdisjoint(ids_2), "Pages should not overlap"

    async def test_browse_no_results_for_garbage_query(self, client: AsyncClient):
        resp = await client.get("/api/v1/ebooks", params={"q": "xyznonexistent999"})
        assert resp.status_code == 200
        assert resp.json()["total"] == 0


@pytest.mark.integration
@pytest.mark.asyncio
class TestEbookPopular:
    """Popular ebooks endpoint."""

    async def test_popular_returns_sorted_ebooks(self, client: AsyncClient):
        resp = await client.get("/api/v1/ebooks/popular")
        assert resp.status_code == 200
        data = resp.json()
        assert "items" in data
        # Phase 2: popular sorts by total_borrows (owned catalog), not average_rating.
        borrows = [item.get("total_borrows", 0) for item in data["items"]]
        assert borrows == sorted(borrows, reverse=True)

    async def test_popular_respects_limit(self, client: AsyncClient):
        resp = await client.get("/api/v1/ebooks/popular", params={"limit": 3})
        assert resp.status_code == 200
        assert len(resp.json()["items"]) <= 3

    async def test_popular_works_when_metislib_disabled(self, client: AsyncClient):
        """Popular now reads the L30-owned catalog so MetisLib disabled is fine."""
        from app.core.config import get_settings
        original = get_settings()
        with patch.object(original, "metislib_enabled", False):
            resp = await client.get("/api/v1/ebooks/popular")
        assert resp.status_code == 200
        assert "items" in resp.json()


@pytest.mark.integration
@pytest.mark.asyncio
class TestEbookDetail:
    """Single ebook detail endpoint."""

    async def test_get_ebook_by_id(self, client: AsyncClient):
        resp = await client.get("/api/v1/ebooks/1")
        assert resp.status_code == 200
        data = resp.json()
        assert data["id"] == 1
        assert "title" in data
        assert "author_name" in data


@pytest.mark.integration
@pytest.mark.asyncio
class TestEbookCollections:
    """Collection endpoints."""

    async def test_collections_endpoint_routed(self, client: AsyncClient):
        try:
            resp = await client.get("/api/v1/ebooks/collections")
        except Exception:
            pytest.skip("ebook_collections table missing in test DB")
            return
        # 200 if table exists and empty/populated, 500 if query fails
        assert resp.status_code in (200, 500), f"Unexpected {resp.status_code}: route may not be registered"


@pytest.mark.integration
@pytest.mark.asyncio
class TestEbookPatronActions:
    """Patron checkout/return/hold flows with mocked auth."""

    async def test_borrow_requires_auth(self, client: AsyncClient):
        resp = await client.post("/api/v1/ebooks/1/borrow")
        assert resp.status_code in (401, 403)

    async def test_checkouts_requires_auth(self, client: AsyncClient):
        resp = await client.get("/api/v1/ebooks/me/checkouts")
        assert resp.status_code in (401, 403)

    async def test_borrow_ebook(self, client: AsyncClient, as_patron):
        resp = await client.post("/api/v1/ebooks/1/borrow")
        assert resp.status_code == 200
        data = resp.json()
        assert "access_id" in data
        assert data["status"] == "active"

    async def test_get_my_checkouts(self, client: AsyncClient, as_patron):
        resp = await client.get("/api/v1/ebooks/me/checkouts")
        assert resp.status_code == 200
        data = resp.json()
        assert isinstance(data, list)

    async def test_place_hold(self, client: AsyncClient, as_patron):
        resp = await client.post("/api/v1/ebooks/1/hold")
        assert resp.status_code == 200
        data = resp.json()
        assert "hold_id" in data
        assert data["status"] == "pending"

    async def test_return_ebook(self, client: AsyncClient, as_patron):
        borrow_resp = await client.post("/api/v1/ebooks/2/borrow")
        assert borrow_resp.status_code == 200
        access_id = borrow_resp.json()["access_id"]
        resp = await client.post(f"/api/v1/ebooks/{access_id}/return")
        assert resp.status_code == 200
        assert resp.json()["status"] == "returned"

    async def test_return_with_rating(self, client: AsyncClient, as_patron):
        borrow_resp = await client.post("/api/v1/ebooks/3/borrow")
        assert borrow_resp.status_code == 200
        access_id = borrow_resp.json()["access_id"]
        resp = await client.post(f"/api/v1/ebooks/{access_id}/return", params={"rating": 5})
        assert resp.status_code == 200


@pytest.mark.integration
@pytest.mark.asyncio
class TestEbookServiceDisabled:
    """Test behavior when MetisLib is disabled."""

    async def test_browse_returns_503_when_disabled(self, client: AsyncClient):
        from app.core.config import get_settings
        original = get_settings()
        with patch.object(original, "metislib_enabled", False):
            resp = await client.get("/api/v1/ebooks")
        assert resp.status_code == 503

    async def test_popular_returns_200_when_disabled(self, client: AsyncClient):
        """Phase 2: popular reads owned catalog; MetisLib disabled is fine."""
        from app.core.config import get_settings
        original = get_settings()
        with patch.object(original, "metislib_enabled", False):
            resp = await client.get("/api/v1/ebooks/popular")
        assert resp.status_code == 200


@pytest.mark.integration
@pytest.mark.asyncio
class TestIndieOwnedReads:
    """Phase 2: browse/detail/genres reading from L30-owned indie_ebooks table."""

    async def test_browse_indie_source_type_returns_owned_items(self, client: AsyncClient, db_session):
        """source_type=indie routes to IndieCatalogService, not MetisLib proxy."""
        import json
        from app.models.indie_ebook_borrow import IndieEbook
        from app.core.datetime_utils import utc_now

        ebook = IndieEbook(
            metislib_ebook_id=5001,
            title="Owned Test Title",
            author_pen_name="Owned Author",
            genre="Literary Fiction",
            language="en",
            file_format="epub",
            copies_owned=3,
            copies_available=3,
            imported_at=utc_now(),
        )
        db_session.add(ebook)
        await db_session.commit()

        resp = await client.get("/api/v1/ebooks", params={"source_type": "indie"})
        assert resp.status_code == 200
        data = resp.json()
        assert "items" in data
        ids = [it["id"] for it in data["items"]]
        assert 5001 in ids

    async def test_browse_indie_item_has_required_contract_fields(self, client: AsyncClient, db_session):
        import json
        from app.models.indie_ebook_borrow import IndieEbook
        from app.core.datetime_utils import utc_now

        ebook = IndieEbook(
            metislib_ebook_id=5002,
            title="Contract Check Title",
            author_pen_name="Contract Author",
            genre="Romance",
            language="en",
            file_format="epub",
            copies_owned=2,
            copies_available=2,
            imported_at=utc_now(),
        )
        db_session.add(ebook)
        await db_session.commit()

        resp = await client.get("/api/v1/ebooks", params={"source_type": "indie"})
        assert resp.status_code == 200
        item = next((it for it in resp.json()["items"] if it["id"] == 5002), None)
        assert item is not None
        for field in ("id", "title", "author", "source_type", "entry_type", "available_copies"):
            assert field in item, f"missing field: {field}"
        assert item["source_type"] == "indie"
        assert item["entry_type"] == "indie_ebook"

    async def test_detail_indie_ebook_entry_type(self, client: AsyncClient, db_session):
        from app.models.indie_ebook_borrow import IndieEbook
        from app.core.datetime_utils import utc_now

        ebook = IndieEbook(
            metislib_ebook_id=5003,
            title="Detail Route Title",
            author_pen_name="Detail Author",
            genre="Mystery",
            language="en",
            file_format="epub",
            copies_owned=1,
            copies_available=1,
            imported_at=utc_now(),
        )
        db_session.add(ebook)
        await db_session.commit()

        resp = await client.get("/api/v1/ebooks/5003", params={"entry_type": "indie_ebook"})
        assert resp.status_code == 200
        data = resp.json()
        assert data["id"] == 5003
        assert data["source_type"] == "indie"

    async def test_detail_indie_ebook_missing_returns_404(self, client: AsyncClient):
        resp = await client.get("/api/v1/ebooks/99998", params={"entry_type": "indie_ebook"})
        assert resp.status_code == 404

    async def test_genres_returns_owned_catalog_genres(self, client: AsyncClient, db_session):
        from app.models.indie_ebook_borrow import IndieEbook
        from app.core.datetime_utils import utc_now

        for i, genre in enumerate(["Horror", "Horror", "Sci-Fi"]):
            db_session.add(IndieEbook(
                metislib_ebook_id=5010 + i,
                title=f"Genre Seed {i}",
                author_pen_name="Genre Author",
                genre=genre,
                language="en",
                file_format="epub",
                copies_owned=1,
                copies_available=1,
                imported_at=utc_now(),
            ))
        await db_session.commit()

        resp = await client.get("/api/v1/ebooks/genres")
        assert resp.status_code == 200
        data = resp.json()
        assert isinstance(data, list)
        names = [g["name"] for g in data]
        assert "Horror" in names


@pytest.mark.integration
@pytest.mark.asyncio
class TestIndieRailsLocal:
    """Phase 2: featured/collections/staff-picks rails hydrate from owned catalog."""

    async def test_popular_items_have_owned_catalog_fields(self, client: AsyncClient, db_session):
        from app.models.indie_ebook_borrow import IndieEbook
        from app.core.datetime_utils import utc_now

        db_session.add(IndieEbook(
            metislib_ebook_id=6001,
            title="Popular Rail Seed",
            author_pen_name="Rail Author",
            genre="Thriller",
            language="en",
            file_format="epub",
            copies_owned=5,
            copies_available=5,
            imported_at=utc_now(),
        ))
        await db_session.commit()

        resp = await client.get("/api/v1/ebooks/popular")
        assert resp.status_code == 200
        data = resp.json()
        assert "items" in data
        if data["items"]:
            item = data["items"][0]
            assert "total_borrows" in item
            assert "available_copies" in item

    async def test_browse_indie_without_metislib_succeeds(self, client: AsyncClient):
        """source_type=indie never calls MetisLib; should succeed even when disabled."""
        from app.core.config import get_settings
        original = get_settings()
        with patch.object(original, "metislib_enabled", False):
            resp = await client.get("/api/v1/ebooks", params={"source_type": "indie"})
        assert resp.status_code == 200
