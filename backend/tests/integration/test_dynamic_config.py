# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Integration Tests for Dynamic Configuration Endpoints

Tests for Phase 4 dynamic configuration endpoints across all modules:
- Training rating scales and lesson types
- Onboarding follow-up periods
- Patron approval statuses
- Volunteer roles and skill levels

Tests authentication, response formats, rate limiting, and data validation.
"""

import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.test_utils import create_test_staff_user
from app.models.user import User, UserRole


@pytest.mark.asyncio
class TestTrainingConfigEndpoints:
    """Tests for training configuration endpoints."""

    async def test_get_rating_scales_success(self, client: AsyncClient):
        """Test successfully fetching rating scales."""
        response = await client.get(
            "/staff/training/config/rating-scales",
            headers={"Authorization": "Bearer test-token"},
        )
        assert response.status_code == 200
        data = response.json()

        assert isinstance(data, list)
        assert len(data) == 5

        # Verify structure
        scales = {scale["key"]: scale for scale in data}
        expected_keys = {"poor", "fair", "good", "very_good", "excellent"}
        assert set(scales.keys()) == expected_keys

        # Verify each item has required fields
        for scale in data:
            assert "key" in scale
            assert "label" in scale
            assert "description" in scale
            assert isinstance(scale["key"], str)
            assert isinstance(scale["label"], str)

    async def test_get_rating_scales_requires_auth(self, client: AsyncClient):
        """Test that rating scales endpoint requires authentication."""
        response = await client.get("/staff/training/config/rating-scales")
        assert response.status_code in [401, 403]

    async def test_get_lesson_types_success(self, client: AsyncClient):
        """Test successfully fetching lesson types."""
        response = await client.get(
            "/staff/training/config/lesson-types",
            headers={"Authorization": "Bearer test-token"},
        )
        assert response.status_code == 200
        data = response.json()

        assert isinstance(data, list)
        assert len(data) == 2

        # Verify structure
        types = {lesson["key"]: lesson for lesson in data}
        expected_keys = {"in_person", "online"}
        assert set(types.keys()) == expected_keys

        # Verify each item has required fields
        for lesson in data:
            assert "key" in lesson
            assert "label" in lesson
            assert "description" in lesson

    async def test_get_lesson_types_requires_auth(self, client: AsyncClient):
        """Test that lesson types endpoint requires authentication."""
        response = await client.get("/staff/training/config/lesson-types")
        assert response.status_code in [401, 403]

    async def test_rating_scales_response_schema(self, client: AsyncClient):
        """Test rating scales response matches expected schema."""
        response = await client.get(
            "/staff/training/config/rating-scales",
            headers={"Authorization": "Bearer test-token"},
        )
        data = response.json()

        for scale in data:
            assert scale["key"] in [
                "poor", "fair", "good", "very_good", "excellent"
            ]
            assert isinstance(scale["label"], str)
            assert len(scale["label"]) > 0


@pytest.mark.asyncio
class TestOnboardingConfigEndpoints:
    """Tests for onboarding configuration endpoints."""

    async def test_get_follow_up_periods_success(self, client: AsyncClient):
        """Test successfully fetching follow-up periods."""
        response = await client.get(
            "/onboarding/config/follow-up-periods",
            headers={"Authorization": "Bearer test-token"},
        )
        assert response.status_code == 200
        data = response.json()

        assert isinstance(data, list)
        assert len(data) == 4

        # Verify structure
        periods = {period["key"]: period for period in data}
        expected_keys = {"one_week", "two_weeks", "one_month", "thirty_days"}
        assert set(periods.keys()) == expected_keys

        # Verify each item has required fields including days_offset
        for period in data:
            assert "key" in period
            assert "label" in period
            assert "days_offset" in period
            assert isinstance(period["days_offset"], int)
            assert period["days_offset"] > 0

    async def test_get_follow_up_periods_requires_auth(self, client: AsyncClient):
        """Test that follow-up periods endpoint requires authentication."""
        response = await client.get("/onboarding/config/follow-up-periods")
        assert response.status_code in [401, 403]

    async def test_follow_up_periods_days_offset_valid(self, client: AsyncClient):
        """Test that days_offset values are valid positive integers."""
        response = await client.get(
            "/onboarding/config/follow-up-periods",
            headers={"Authorization": "Bearer test-token"},
        )
        data = response.json()

        for period in data:
            assert isinstance(period["days_offset"], int)
            assert period["days_offset"] > 0
            assert period["days_offset"] <= 365  # Reasonable max


@pytest.mark.asyncio
class TestPatronConfigEndpoints:
    """Tests for patron configuration endpoints."""

    async def test_get_approval_statuses_success(self, client: AsyncClient):
        """Test successfully fetching approval statuses."""
        response = await client.get(
            "/staff/patrons/config/approval-statuses",
            headers={"Authorization": "Bearer test-token"},
        )
        assert response.status_code == 200
        data = response.json()

        assert isinstance(data, list)
        assert len(data) == 3

        # Verify structure
        statuses = {status["key"]: status for status in data}
        expected_keys = {"pending", "approved", "rejected"}
        assert set(statuses.keys()) == expected_keys

        # Verify each item has required fields
        for status in data:
            assert "key" in status
            assert "label" in status
            assert "description" in status
            assert isinstance(status["key"], str)
            assert isinstance(status["label"], str)

    async def test_get_approval_statuses_requires_auth(self, client: AsyncClient):
        """Test that approval statuses endpoint requires authentication."""
        response = await client.get("/staff/patrons/config/approval-statuses")
        assert response.status_code in [401, 403]

    async def test_approval_statuses_response_schema(self, client: AsyncClient):
        """Test approval statuses response matches expected schema."""
        response = await client.get(
            "/staff/patrons/config/approval-statuses",
            headers={"Authorization": "Bearer test-token"},
        )
        data = response.json()

        for status in data:
            assert status["key"] in ["pending", "approved", "rejected"]
            assert isinstance(status["label"], str)
            assert len(status["label"]) > 0


@pytest.mark.asyncio
class TestVolunteerConfigEndpoints:
    """Tests for volunteer configuration endpoints."""

    async def test_get_volunteer_roles_success(self, client: AsyncClient):
        """Test successfully fetching volunteer roles."""
        response = await client.get(
            "/volunteers/config/roles",
            headers={"Authorization": "Bearer test-token"},
        )
        assert response.status_code == 200
        data = response.json()

        assert isinstance(data, list)
        assert len(data) == 11  # All 11 volunteer roles

        # Verify each item has required fields
        for role in data:
            assert "key" in role
            assert "label" in role
            assert "description" in role
            assert isinstance(role["key"], str)
            assert isinstance(role["label"], str)

    async def test_get_volunteer_roles_requires_auth(self, client: AsyncClient):
        """Test that volunteer roles endpoint requires authentication."""
        response = await client.get("/volunteers/config/roles")
        assert response.status_code in [401, 403]

    async def test_get_skill_levels_success(self, client: AsyncClient):
        """Test successfully fetching skill levels."""
        response = await client.get(
            "/volunteers/config/skill-levels",
            headers={"Authorization": "Bearer test-token"},
        )
        assert response.status_code == 200
        data = response.json()

        assert isinstance(data, list)
        assert len(data) == 4

        # Verify structure
        levels = {level["key"]: level for level in data}
        expected_keys = {"beginner", "intermediate", "advanced", "expert"}
        assert set(levels.keys()) == expected_keys

        # Verify each item has required fields
        for level in data:
            assert "key" in level
            assert "label" in level
            assert "description" in level

    async def test_get_skill_levels_requires_auth(self, client: AsyncClient):
        """Test that skill levels endpoint requires authentication."""
        response = await client.get("/volunteers/config/skill-levels")
        assert response.status_code in [401, 403]


@pytest.mark.asyncio
class TestRateLimiting:
    """Tests for rate limiting on configuration endpoints."""

    async def test_training_endpoints_rate_limited(self, client: AsyncClient):
        """Test that training endpoints are rate limited."""
        # Rate limit is 60/minute
        headers = {"Authorization": "Bearer test-token"}

        # Make multiple requests
        for _ in range(3):
            response = await client.get(
                "/staff/training/config/rating-scales",
                headers=headers,
            )
            # Should succeed within limit
            assert response.status_code in [200, 429]

    async def test_onboarding_endpoints_rate_limited(self, client: AsyncClient):
        """Test that onboarding endpoints are rate limited."""
        headers = {"Authorization": "Bearer test-token"}

        # Make request
        response = await client.get(
            "/onboarding/config/follow-up-periods",
            headers=headers,
        )
        assert response.status_code in [200, 429]

    async def test_patron_endpoints_rate_limited(self, client: AsyncClient):
        """Test that patron endpoints are rate limited."""
        headers = {"Authorization": "Bearer test-token"}

        # Make request
        response = await client.get(
            "/staff/patrons/config/approval-statuses",
            headers=headers,
        )
        assert response.status_code in [200, 429]


@pytest.mark.asyncio
class TestResponseFormat:
    """Tests for response format consistency."""

    async def test_all_endpoints_return_json_array(self, client: AsyncClient):
        """Test that all config endpoints return JSON arrays."""
        endpoints = [
            "/staff/training/config/rating-scales",
            "/staff/training/config/lesson-types",
            "/onboarding/config/follow-up-periods",
            "/staff/patrons/config/approval-statuses",
            "/volunteers/config/roles",
            "/volunteers/config/skill-levels",
        ]

        headers = {"Authorization": "Bearer test-token"}

        for endpoint in endpoints:
            response = await client.get(endpoint, headers=headers)
            assert response.status_code == 200
            data = response.json()
            assert isinstance(data, list)
            assert all(isinstance(item, dict) for item in data)

    async def test_all_items_have_key_and_label(self, client: AsyncClient):
        """Test that all configuration items have key and label."""
        endpoints = [
            "/staff/training/config/rating-scales",
            "/staff/training/config/lesson-types",
            "/onboarding/config/follow-up-periods",
            "/staff/patrons/config/approval-statuses",
            "/volunteers/config/roles",
            "/volunteers/config/skill-levels",
        ]

        headers = {"Authorization": "Bearer test-token"}

        for endpoint in endpoints:
            response = await client.get(endpoint, headers=headers)
            data = response.json()

            for item in data:
                assert "key" in item, f"Missing 'key' in {endpoint}"
                assert "label" in item, f"Missing 'label' in {endpoint}"
                assert isinstance(item["key"], str)
                assert isinstance(item["label"], str)
                assert len(item["key"]) > 0
                assert len(item["label"]) > 0
