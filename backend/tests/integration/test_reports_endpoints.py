"""
Integration tests for reports API endpoints.
"""

import pytest


@pytest.mark.integration
class TestCirculationReports:
    """Test circulation report endpoints."""

    def test_daily_stats_requires_staff(self, client):
        """Test daily stats requires staff role."""
        response = client.get("/api/v1/reports/circulation/daily")
        assert response.status_code == 401

    async def test_daily_stats_structure(self, client, test_staff, test_checkout):
        """Test daily stats returns proper structure."""
        # TODO: Test with authenticated staff user
        # Expected fields: checkouts_today, returns_today, active_checkouts, overdue_count
        pass

    async def test_overdue_items_report(self, client, test_staff, test_checkout):
        """Test overdue items report."""
        # TODO: Test GET /api/v1/reports/circulation/overdue
        pass

    async def test_popular_items_report(self, client, test_staff, test_checkout):
        """Test popular items report."""
        # TODO: Test GET /api/v1/reports/circulation/popular
        pass

    async def test_holds_stats(self, client, test_staff, test_hold):
        """Test hold queue statistics."""
        # TODO: Test GET /api/v1/reports/circulation/holds
        pass


@pytest.mark.integration
class TestFineReports:
    """Test fine-related reports."""

    def test_fine_stats_requires_staff(self, client):
        """Test fine stats requires staff role."""
        response = client.get("/api/v1/reports/circulation/fines")
        assert response.status_code == 401

    async def test_fine_stats_structure(self, client, test_staff, test_fine):
        """Test fine stats returns proper structure."""
        # TODO: Test with authenticated staff user
        # Expected fields: outstanding_total, paid_this_month, waived_this_month, patrons_with_fines
        pass


@pytest.mark.integration
class TestCirculationTrends:
    """Test circulation trend endpoints."""

    async def test_circulation_trends(self, client, test_staff, test_checkout):
        """Test circulation trends endpoint."""
        # TODO: Test GET /api/v1/reports/circulation/trends
        pass
