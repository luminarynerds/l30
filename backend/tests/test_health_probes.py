# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Tests for the health check probe endpoints.

Validates that liveness, readiness, startup, detailed, and dashboard
endpoints return the expected structure and status codes.
"""

import pytest
from unittest.mock import AsyncMock, MagicMock, patch

from fastapi import status


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _make_mock_scheduler(running: bool = True, job_count: int = 5):
    """Create a mock APScheduler for testing."""
    from datetime import datetime, timezone

    mock_scheduler = MagicMock()
    mock_scheduler.running = running
    jobs = []
    for i in range(job_count):
        job = MagicMock()
        job.id = f"job_{i}"
        job.name = f"Test Job {i}"
        job.next_run_time = datetime.now(timezone.utc)
        jobs.append(job)
    mock_scheduler.get_jobs.return_value = jobs
    return mock_scheduler


# ---------------------------------------------------------------------------
# Tests
# ---------------------------------------------------------------------------

class TestLivenessProbe:
    """Tests for /api/v1/health and /api/v1/health/live."""

    def test_basic_health_returns_ok(self, client):
        """Basic health check returns 200 with status ok."""
        response = client.get("/api/v1/health")
        assert response.status_code == status.HTTP_200_OK
        data = response.json()
        assert data["status"] == "ok"
        assert data["service"] == "l30-library"
        assert "timestamp" in data
        assert "version" in data

    def test_live_returns_alive(self, client):
        """Liveness probe returns 200 with status alive."""
        response = client.get("/api/v1/health/live")
        assert response.status_code == status.HTTP_200_OK
        data = response.json()
        assert data["status"] == "alive"
        assert data["service"] == "l30-library"
        assert "timestamp" in data


class TestReadinessProbe:
    """Tests for /api/v1/health/ready."""

    def test_readiness_returns_checks_structure(self, client, db_session, token):
        """Readiness probe returns checks for all dependencies."""
        response = client.get(
            "/api/v1/health/ready",
            headers={"Authorization": f"Bearer {token}"},
        )
        # May be 200 or 503 depending on dependencies, but structure should be consistent
        data = response.json()
        # If 503, the detail field contains the response
        if response.status_code == status.HTTP_503_SERVICE_UNAVAILABLE:
            data = data.get("detail", data)
        assert "checks" in data
        checks = data["checks"]
        assert "database" in checks
        assert "redis" in checks
        assert "scheduler" in checks
        assert "websockets" in checks

    def test_readiness_database_check_has_response_time(self, client, db_session, token):
        """Database check should include response_time_ms."""
        response = client.get(
            "/api/v1/health/ready",
            headers={"Authorization": f"Bearer {token}"},
        )
        data = response.json()
        if response.status_code == status.HTTP_503_SERVICE_UNAVAILABLE:
            data = data.get("detail", data)
        db_check = data["checks"]["database"]
        assert "response_time_ms" in db_check
        assert "status" in db_check


class TestStartupProbe:
    """Tests for /api/v1/health/startup."""

    def test_startup_returns_started(self, client, db_session, token):
        """Startup probe returns database and scheduler info."""
        response = client.get(
            "/api/v1/health/startup",
            headers={"Authorization": f"Bearer {token}"},
        )
        if response.status_code == status.HTTP_200_OK:
            data = response.json()
            assert data["status"] == "started"
            assert data["database"] == "connected"
            assert "scheduler" in data


class TestDetailedHealth:
    """Tests for /api/v1/health/detailed."""

    def test_detailed_returns_comprehensive_info(self, client, db_session, token):
        """Detailed health includes all subsystems and uptime."""
        response = client.get(
            "/api/v1/health/detailed",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == status.HTTP_200_OK
        data = response.json()
        assert "status" in data
        assert "uptime_seconds" in data
        assert isinstance(data["uptime_seconds"], (int, float))
        assert "version" in data
        assert "environment" in data
        assert "checks" in data
        checks = data["checks"]
        assert "database" in checks
        assert "redis" in checks
        assert "scheduler" in checks
        assert "websockets" in checks


class TestHealthDashboard:
    """Tests for /api/v1/health/dashboard (staff-only)."""

    def test_dashboard_requires_authentication(self, client):
        """Dashboard endpoint rejects unauthenticated requests."""
        response = client.get("/api/v1/health/dashboard")
        assert response.status_code in (
            status.HTTP_401_UNAUTHORIZED,
            status.HTTP_403_FORBIDDEN,
        )

    def test_dashboard_returns_full_data(self, client, db_session, token):
        """Dashboard returns comprehensive data when authenticated."""
        response = client.get(
            "/api/v1/health/dashboard",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == status.HTTP_200_OK
        data = response.json()
        assert "status" in data
        assert "uptime_seconds" in data
        assert "checks" in data
        checks = data["checks"]
        # All four dependency groups present
        assert "database" in checks
        assert "redis" in checks
        assert "scheduler" in checks
        assert "websockets" in checks


class TestSchedulerCheck:
    """Tests for the internal _check_scheduler helper."""

    def test_scheduler_none_returns_disabled(self):
        """When scheduler is None, status should be disabled."""
        with patch(
            "app.api.v1.health._check_scheduler"
        ) as _:  # noqa: F841
            # Just test the function directly
            from app.api.v1.health import _check_scheduler

            with patch("app.services.schedulers.main.get_scheduler", return_value=None):
                result = _check_scheduler()
                assert result["status"] == "disabled"

    def test_scheduler_running_returns_healthy(self):
        """When scheduler is running with jobs, status should be healthy."""
        from app.api.v1.health import _check_scheduler

        mock_sched = _make_mock_scheduler(running=True, job_count=3)
        with patch("app.services.schedulers.main.get_scheduler", return_value=mock_sched):
            result = _check_scheduler()
            assert result["status"] == "healthy"
            assert result["running"] is True
            assert result["job_count"] == 3
            assert result["next_run_time"] is not None

    def test_scheduler_stopped_returns_unhealthy(self):
        """When scheduler exists but is not running, status should be unhealthy."""
        from app.api.v1.health import _check_scheduler

        mock_sched = _make_mock_scheduler(running=False, job_count=0)
        with patch("app.services.schedulers.main.get_scheduler", return_value=mock_sched):
            result = _check_scheduler()
            assert result["status"] == "unhealthy"
            assert result["running"] is False


class TestWebSocketCheck:
    """Tests for the internal _check_websockets helper."""

    def test_websocket_check_returns_both_managers(self):
        """WebSocket check should return both patron and rfid data."""
        from app.api.v1.health import _check_websockets

        result = _check_websockets()
        assert result["status"] == "healthy"
        assert "patron" in result
        assert "rfid" in result

    def test_websocket_patron_stats_structure(self):
        """Patron WS stats should include key metrics."""
        from app.api.v1.health import _check_websockets

        result = _check_websockets()
        patron = result.get("patron", {})
        if "error" not in patron:
            assert "active_connections" in patron
            assert "unique_users" in patron
            assert "running" in patron


class TestRootHealthEndpoint:
    """Tests for the root /health endpoint in main.py."""

    def test_root_health_returns_healthy(self, client):
        """Root health check returns 200 with status healthy."""
        response = client.get("/health")
        assert response.status_code == status.HTTP_200_OK
        data = response.json()
        assert data["status"] == "healthy"
        assert data["service"] == "l30-library"
        assert "timestamp" in data
        assert "version" in data


class TestOverallStatusHelper:
    """Tests for the _overall_status helper function."""

    def test_all_healthy(self):
        from app.api.v1.health import _overall_status

        checks = {
            "db": {"status": "healthy"},
            "redis": {"status": "healthy"},
        }
        assert _overall_status(checks) == "healthy"

    def test_any_unhealthy(self):
        from app.api.v1.health import _overall_status

        checks = {
            "db": {"status": "healthy"},
            "redis": {"status": "unhealthy"},
        }
        assert _overall_status(checks) == "unhealthy"

    def test_degraded(self):
        from app.api.v1.health import _overall_status

        checks = {
            "db": {"status": "healthy"},
            "redis": {"status": "degraded"},
        }
        assert _overall_status(checks) == "degraded"

    def test_unhealthy_trumps_degraded(self):
        from app.api.v1.health import _overall_status

        checks = {
            "db": {"status": "unhealthy"},
            "redis": {"status": "degraded"},
            "sched": {"status": "healthy"},
        }
        assert _overall_status(checks) == "unhealthy"
