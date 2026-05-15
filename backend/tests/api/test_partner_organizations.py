# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""API tests for /api/v1/partner-organizations (events Phase 2)."""

import pytest

from app.api.v1.auth import get_current_user
from app.main import app
from app.models.partner_organization import EventPartnerOrganization
from app.models.user import User


@pytest.fixture
def authed_client_factory(client):
    def _auth(user: User):
        app.dependency_overrides[get_current_user] = lambda: user
        return client

    yield _auth
    app.dependency_overrides.pop(get_current_user, None)


@pytest.mark.asyncio
async def test_list_partner_organizations_returns_active_by_default(
    test_db, client
):
    """Soft-deleted orgs MUST NOT appear in the default listing."""
    active = EventPartnerOrganization(
        name="Active Partner", slug="active_partner", is_active=True
    )
    inactive = EventPartnerOrganization(
        name="Retired Partner", slug="retired_partner", is_active=False
    )
    test_db.add_all([active, inactive])
    await test_db.commit()

    resp = await client.get("/api/v1/partner-organizations")
    assert resp.status_code == 200, resp.text
    names = [row["name"] for row in resp.json()["data"]]
    assert "Active Partner" in names
    assert "Retired Partner" not in names

    # include_inactive=true surfaces soft-deleted rows.
    resp2 = await client.get("/api/v1/partner-organizations?include_inactive=true")
    assert resp2.status_code == 200
    names2 = [row["name"] for row in resp2.json()["data"]]
    assert "Retired Partner" in names2


@pytest.mark.asyncio
async def test_create_partner_organization_admin_only(
    test_db, authed_client_factory, test_patron, test_admin
):
    """Patron POST → 403; admin POST → 201."""
    c = authed_client_factory(test_patron)
    resp = await c.post(
        "/api/v1/partner-organizations",
        json={"name": "Friends of the Library"},
    )
    assert resp.status_code == 403, resp.text

    c2 = authed_client_factory(test_admin)
    resp2 = await c2.post(
        "/api/v1/partner-organizations",
        json={"name": "Friends of the Library"},
    )
    assert resp2.status_code == 201, resp2.text


@pytest.mark.asyncio
async def test_create_partner_organization_generates_slug_from_name(
    test_db, authed_client_factory, test_admin
):
    """Server derives slug from name; client cannot override on POST."""
    c = authed_client_factory(test_admin)
    resp = await c.post(
        "/api/v1/partner-organizations",
        json={"name": "Friends of the Library"},
    )
    assert resp.status_code == 201, resp.text
    body = resp.json()
    assert body["slug"] == "friends_of_the_library"

    # Different name that slugs to the same base — server must append a
    # unique suffix to the slug while preserving the distinct name.
    resp3 = await c.post(
        "/api/v1/partner-organizations",
        json={"name": "Friends, of the Library!"},
    )
    assert resp3.status_code == 201, resp3.text
    assert resp3.json()["slug"].startswith("friends_of_the_library")
    assert resp3.json()["slug"] != "friends_of_the_library"


@pytest.mark.asyncio
async def test_delete_partner_organization_soft_deletes(
    test_db, authed_client_factory, test_admin
):
    """Default DELETE flips is_active=false, leaves row in DB."""
    org = EventPartnerOrganization(
        name="To Be Retired", slug="to_be_retired", is_active=True
    )
    test_db.add(org)
    await test_db.commit()
    await test_db.refresh(org)
    org_id = org.id

    c = authed_client_factory(test_admin)
    resp = await c.delete(f"/api/v1/partner-organizations/{org_id}")
    assert resp.status_code == 204, resp.text

    # Row still exists, just inactive.
    await test_db.refresh(org)
    assert org.is_active is False
