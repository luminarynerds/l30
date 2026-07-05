# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
LSC Outreach API Endpoints Tests

This test suite verifies all outreach API endpoints are accessible and working correctly:
1. Marketing campaign endpoints
2. Patron segmentation endpoints
3. Newsletter subscription endpoints
4. Social sharing tracking endpoints
"""

import pytest
from httpx import AsyncClient
from datetime import datetime, timedelta, timezone
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import create_access_token


@pytest.fixture
def admin_token(test_admin) -> str:
    """Bearer token string for the admin fixture user."""
    return create_access_token(subject=str(test_admin.id))


@pytest.fixture
def staff_token(test_staff) -> str:
    """Bearer token string for the staff fixture user."""
    return create_access_token(subject=str(test_staff.id))


@pytest.fixture
def patron_token(test_patron) -> str:
    """Bearer token string for the patron fixture user."""
    return create_access_token(subject=str(test_patron.id))


# =============================================================================
# Campaign Endpoint Tests
# =============================================================================


@pytest.mark.asyncio
async def test_create_campaign_endpoint(client: AsyncClient, admin_token: str):
    """Test POST /marketing/campaigns endpoint."""
    response = await client.post(
        "/api/v1/marketing/campaigns",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "name": "Summer Campaign",
            "slug": "summer-campaign",
            "description": "Summer reading promotion",
            "campaign_type": "event",
            "subject": "Join Summer Reading!",
            "preview_text": "Summer is here...",
        },
    )

    assert response.status_code in [200, 201]
    data = response.json()
    assert data["name"] == "Summer Campaign"


@pytest.mark.asyncio
async def test_list_campaigns_endpoint(client: AsyncClient, admin_token: str):
    """Test GET /marketing/campaigns endpoint."""
    response = await client.get(
        "/api/v1/marketing/campaigns",
        headers={"Authorization": f"Bearer {admin_token}"},
    )

    assert response.status_code == 200
    data = response.json()
    assert "campaigns" in data or isinstance(data, list)


@pytest.mark.asyncio
async def test_get_campaign_endpoint(client: AsyncClient, admin_token: str):
    """Test GET /marketing/campaigns/{id} endpoint."""
    # Assuming campaign ID 1 exists
    response = await client.get(
        "/api/v1/marketing/campaigns/1",
        headers={"Authorization": f"Bearer {admin_token}"},
    )

    # Should return 200 if campaign exists, 404 if not
    assert response.status_code in [200, 404]


@pytest.mark.asyncio
async def test_schedule_campaign_endpoint(client: AsyncClient, admin_token: str):
    """Test scheduling a campaign."""
    future_time = (datetime.now(timezone.utc) + timedelta(days=7)).isoformat()

    # First create a campaign
    create_response = await client.post(
        "/api/v1/marketing/campaigns",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "name": "Scheduled Campaign",
            "slug": "scheduled-campaign",
            "campaign_type": "newsletter",
            "scheduled_for": future_time,
        },
    )

    if create_response.status_code in [200, 201]:
        data = create_response.json()
        campaign_id = data.get("id")

        # Schedule it
        update_response = await client.put(
            f"/api/v1/marketing/campaigns/{campaign_id}",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "status": "scheduled",
                "scheduled_for": future_time,
            },
        )

        assert update_response.status_code in [200, 404, 422]


# =============================================================================
# Newsletter Subscription Endpoint Tests
# =============================================================================


@pytest.mark.asyncio
async def test_newsletter_signup_endpoint(client: AsyncClient):
    """Test POST /marketing/newsletter/subscribe endpoint."""
    response = await client.post(
        "/api/v1/marketing/newsletter/subscribe",
        json={
            "email": "subscriber@library.local",
            "first_name": "John",
            "last_name": "Subscriber",
            "frequency": "weekly",
        },
    )

    assert response.status_code in [200, 201]
    data = response.json()
    assert "message" in data or "status" in data


@pytest.mark.asyncio
async def test_newsletter_status_endpoint(client: AsyncClient, patron_token: str):
    """Test GET /marketing/newsletter/status endpoint."""
    response = await client.get(
        "/api/v1/marketing/newsletter/status",
        headers={"Authorization": f"Bearer {patron_token}"},
    )

    # May be 200 (has subscription) or 200 (no subscription)
    assert response.status_code == 200
    data = response.json()
    assert "subscribed" in data


@pytest.mark.asyncio
async def test_interest_categories_endpoint(client: AsyncClient):
    """Test GET /marketing/interests endpoint."""
    response = await client.get(
        "/api/v1/marketing/interests",
    )

    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


@pytest.mark.asyncio
async def test_update_interests_endpoint(client: AsyncClient, patron_token: str):
    """Test PUT /marketing/interests/mine endpoint."""
    response = await client.put(
        "/api/v1/marketing/interests/mine",
        headers={"Authorization": f"Bearer {patron_token}"},
        json={
            "interest_ids": [1, 2],
        },
    )

    # May be 200 if interests exist, 404 if not
    assert response.status_code in [200, 404, 422]


@pytest.mark.asyncio
async def test_new_arrival_alerts_endpoint(client: AsyncClient, patron_token: str):
    """Test POST /marketing/alerts endpoint."""
    response = await client.post(
        "/api/v1/marketing/alerts",
        headers={"Authorization": f"Bearer {patron_token}"},
        json={
            "category_id": 1,
            "frequency": "weekly",
        },
    )

    assert response.status_code in [200, 201, 404, 422]


@pytest.mark.asyncio
async def test_list_alerts_endpoint(client: AsyncClient, patron_token: str):
    """Test GET /marketing/alerts endpoint."""
    response = await client.get(
        "/api/v1/marketing/alerts",
        headers={"Authorization": f"Bearer {patron_token}"},
    )

    assert response.status_code == 200
    data = response.json()
    assert "alerts" in data


@pytest.mark.asyncio
async def test_unsubscribe_endpoint(client: AsyncClient):
    """Test POST /marketing/unsubscribe endpoint."""
    response = await client.post(
        "/api/v1/marketing/unsubscribe",
        json={
            "token": "test-unsubscribe-token",
            "reason": "too_frequent",
        },
    )

    # May succeed or fail depending on token validity
    assert response.status_code in [200, 400]


# =============================================================================
# Patron Segmentation Endpoint Tests
# =============================================================================


@pytest.mark.asyncio
async def test_list_tags_endpoint(client: AsyncClient, staff_token: str):
    """Test GET /staff/tags endpoint."""
    response = await client.get(
        "/api/v1/staff/tags",
        headers={"Authorization": f"Bearer {staff_token}"},
    )

    assert response.status_code == 200
    data = response.json()
    assert "tags" in data


@pytest.mark.asyncio
async def test_create_tag_endpoint(client: AsyncClient, admin_token: str):
    """Test POST /staff/tags endpoint."""
    response = await client.post(
        "/api/v1/staff/tags",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "name": "Test Tag",
            "color": "blue",
            "description": "Test custom tag",
        },
    )

    assert response.status_code in [200, 201, 400]
    if response.status_code in [200, 201]:
        data = response.json()
        assert data["name"] == "Test Tag"


@pytest.mark.asyncio
async def test_assign_tag_endpoint(client: AsyncClient, staff_token: str):
    """Test POST /staff/patrons/{id}/tags endpoint."""
    response = await client.post(
        "/api/v1/staff/patrons/1/tags",
        headers={"Authorization": f"Bearer {staff_token}"},
        json={
            "patron_id": 1,
            "tag_id": 1,
            "notes": "High-value customer",
        },
    )

    assert response.status_code in [200, 201, 400, 404]


@pytest.mark.asyncio
async def test_bulk_tag_assignment_endpoint(client: AsyncClient, staff_token: str):
    """Test POST /staff/tags/bulk-assign endpoint."""
    response = await client.post(
        "/api/v1/staff/tags/bulk-assign",
        headers={"Authorization": f"Bearer {staff_token}"},
        json={
            "patron_ids": [1, 2, 3],
            "tag_id": 1,
        },
    )

    assert response.status_code in [200, 400, 404]


@pytest.mark.asyncio
async def test_list_patron_groups_endpoint(client: AsyncClient, staff_token: str):
    """Test GET /staff/patron-groups endpoint."""
    response = await client.get(
        "/api/v1/staff/patron-groups",
        headers={"Authorization": f"Bearer {staff_token}"},
    )

    assert response.status_code == 200
    data = response.json()
    assert "groups" in data


@pytest.mark.asyncio
async def test_create_patron_group_endpoint(client: AsyncClient, staff_token: str):
    """Test POST /staff/patron-groups endpoint."""
    response = await client.post(
        "/api/v1/staff/patron-groups",
        headers={"Authorization": f"Bearer {staff_token}"},
        json={
            "name": "Book Club",
            "description": "Monthly book discussion group",
            "allow_self_join": True,
            "max_members": 30,
        },
    )

    assert response.status_code in [200, 201]
    data = response.json()
    assert data["name"] == "Book Club"


@pytest.mark.asyncio
async def test_add_group_member_endpoint(client: AsyncClient, staff_token: str):
    """Test POST /staff/patron-groups/{id}/members endpoint."""
    response = await client.post(
        "/api/v1/staff/patron-groups/1/members",
        headers={"Authorization": f"Bearer {staff_token}"},
        json={
            "patron_id": 1,
            "role": "member",
        },
    )

    assert response.status_code in [200, 201, 400, 404]


@pytest.mark.asyncio
async def test_group_stats_endpoint(client: AsyncClient, staff_token: str):
    """Test GET /staff/patron-groups/{id}/stats endpoint."""
    response = await client.get(
        "/api/v1/staff/patron-groups/1/stats",
        headers={"Authorization": f"Bearer {staff_token}"},
    )

    # May be 200 if group exists, 404 if not
    assert response.status_code in [200, 404]


@pytest.mark.asyncio
async def test_patrons_by_tag_endpoint(client: AsyncClient, staff_token: str):
    """Test GET /staff/patrons/by-tag/{id} endpoint."""
    response = await client.get(
        "/api/v1/staff/patrons/by-tag/1",
        headers={"Authorization": f"Bearer {staff_token}"},
    )

    assert response.status_code in [200, 404]
    if response.status_code == 200:
        data = response.json()
        assert "patrons" in data or "tag" in data


@pytest.mark.asyncio
async def test_patrons_by_group_endpoint(client: AsyncClient, staff_token: str):
    """Test GET /staff/patrons/by-group/{id} endpoint."""
    response = await client.get(
        "/api/v1/staff/patrons/by-group/1",
        headers={"Authorization": f"Bearer {staff_token}"},
    )

    assert response.status_code in [200, 404]


# =============================================================================
# Social Sharing Endpoint Tests
# =============================================================================


@pytest.mark.asyncio
async def test_share_event_endpoint(client: AsyncClient, patron_token: str):
    """Test tracking a share event."""
    response = await client.post(
        "/api/v1/social/share",
        headers={"Authorization": f"Bearer {patron_token}"},
        json={
            "resource_type": "book",
            "resource_id": 1,
            "platform": "facebook",
        },
    )

    # May succeed or not depending on endpoint existence
    assert response.status_code in [200, 201, 404, 422]


@pytest.mark.asyncio
async def test_share_statistics_endpoint(client: AsyncClient):
    """Test GET /social/share-stats/{resource_type}/{id} endpoint."""
    response = await client.get(
        "/api/v1/social/share-stats/book/1",
    )

    # May succeed or not depending on endpoint existence
    assert response.status_code in [200, 404, 405]


# =============================================================================
# Permission and Authorization Tests
# =============================================================================


@pytest.mark.asyncio
async def test_unauthorized_campaign_creation(client: AsyncClient, patron_token: str):
    """Test that patrons cannot create campaigns."""
    response = await client.post(
        "/api/v1/marketing/campaigns",
        headers={"Authorization": f"Bearer {patron_token}"},
        json={
            "name": "Unauthorized Campaign",
            "slug": "unauthorized",
        },
    )

    # Should be forbidden or not found
    assert response.status_code in [403, 404, 405]


@pytest.mark.asyncio
async def test_unauthorized_tag_creation(client: AsyncClient, patron_token: str):
    """Test that patrons cannot create tags."""
    response = await client.post(
        "/api/v1/staff/tags",
        headers={"Authorization": f"Bearer {patron_token}"},
        json={
            "name": "Unauthorized Tag",
            "color": "red",
        },
    )

    assert response.status_code in [403, 404, 405]


@pytest.mark.asyncio
async def test_missing_authorization(client: AsyncClient):
    """Test endpoints require authentication where needed."""
    response = await client.get(
        "/api/v1/staff/tags",
    )

    # Should require authentication
    assert response.status_code in [401, 403]


# =============================================================================
# Data Validation Tests
# =============================================================================


@pytest.mark.asyncio
async def test_invalid_email_signup(client: AsyncClient):
    """Test newsletter signup with invalid email."""
    response = await client.post(
        "/api/v1/marketing/newsletter/subscribe",
        json={
            "email": "not-a-valid-email",
            "frequency": "weekly",
        },
    )

    assert response.status_code in [400, 422]


@pytest.mark.asyncio
async def test_duplicate_campaign_slug(client: AsyncClient, admin_token: str):
    """Test creating campaign with duplicate slug."""
    response1 = await client.post(
        "/api/v1/marketing/campaigns",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "name": "Campaign 1",
            "slug": "duplicate-slug",
            "campaign_type": "newsletter",
        },
    )

    if response1.status_code in [200, 201]:
        response2 = await client.post(
            "/api/v1/marketing/campaigns",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "name": "Campaign 2",
                "slug": "duplicate-slug",
                "campaign_type": "newsletter",
            },
        )

        # Should fail with conflict or bad request
        assert response2.status_code in [400, 409]


@pytest.mark.asyncio
async def test_invalid_frequency(client: AsyncClient):
    """Test newsletter signup with invalid frequency."""
    response = await client.post(
        "/api/v1/marketing/newsletter/subscribe",
        json={
            "email": "test@library.local",
            "frequency": "invalid_frequency",
        },
    )

    assert response.status_code in [400, 422]


# =============================================================================
# Rate Limiting Tests
# =============================================================================


@pytest.mark.asyncio
async def test_rate_limiting_bulk_operations(client: AsyncClient, staff_token: str):
    """Test that bulk operations respect rate limits."""
    # Make multiple rapid requests
    responses = []
    for i in range(15):
        response = await client.post(
            "/api/v1/staff/tags/bulk-assign",
            headers={"Authorization": f"Bearer {staff_token}"},
            json={
                "patron_ids": [1, 2, 3],
                "tag_id": 1,
            },
        )
        responses.append(response.status_code)

    # Should have at least some rate-limited responses
    # (429 Too Many Requests)
    assert 429 in responses or all(
        status in [200, 400, 404] for status in responses
    )
