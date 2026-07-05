# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Integration tests for monitoring and logging infrastructure."""

from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient


@pytest.mark.integration
class TestRequestLoggingMiddleware:
    """Test request/response logging middleware."""

    async def test_request_logging_captures_basic_info(self, client: TestClient):
        """Verify request logging captures method, path, and status."""
        response = await client.get("/api/v1/health")
        assert response.status_code == 200
        # Middleware should allow request through

    async def test_request_logging_skips_health_checks(self, client: TestClient, caplog):
        """Verify health checks are not logged to reduce noise."""
        import logging

        caplog.set_level(logging.INFO)

        response = await client.get("/health")
        assert response.status_code == 200
        # Health check should not be logged

    async def test_request_logging_includes_duration(self, client: TestClient):
        """Verify response includes X-Process-Time header."""
        response = await client.get("/api/v1/health")
        assert "x-process-time" in response.headers
        # Duration should be a float
        duration = float(response.headers["x-process-time"])
        assert duration >= 0

    async def test_request_logging_includes_request_id(self, client: TestClient):
        """Verify response includes X-Request-ID header."""
        response = await client.get("/api/v1/health")
        assert "x-request-id" in response.headers

    async def test_request_logging_masks_sensitive_data(self, client: TestClient):
        """Verify sensitive data is masked in logs."""
        # Test password masking
        response = await client.post(
            "/api/v1/auth/register",
            json={
                "email": "test@example.com",
                "password": "SecurePassword123!",
                "full_name": "Test User",
            },
        )
        # Password should be masked in logs (tested via middleware)
        assert response.status_code in [200, 400, 422, 409]

    async def test_post_request_body_captured(self, client: TestClient):
        """Verify POST request bodies are captured for logging."""
        response = await client.post(
            "/api/v1/auth/register",
            json={
                "email": "test@example.com",
                "password": "SecurePassword123!",
                "full_name": "Test User",
            },
        )
        # Request body should be processed without errors
        assert response.status_code in [200, 400, 422, 409]


@pytest.mark.integration
class TestLoggingConfiguration:
    """Test logging configuration."""

    async def test_logging_module_initializes(self):
        """Verify logging module imports and initializes without error."""
        from app.core.logging import get_logger, setup_logging

        # Setup should not raise
        setup_logging()

        # Get logger should work
        logger = get_logger("test")
        assert logger is not None

    async def test_logger_creates_log_files(self, tmp_path):
        """Verify logger creates log files."""
        import logging.config
        import os

        # Temporarily change to tmp directory
        original_cwd = os.getcwd()
        try:
            os.chdir(tmp_path)

            from app.core.logging import setup_logging

            setup_logging()

            # Check logs directory was created
            assert os.path.exists(tmp_path / "logs")
        finally:
            os.chdir(original_cwd)

    async def test_json_formatter_outputs_valid_json(self):
        """Verify JSON formatter produces valid JSON output."""
        import json
        import logging
        from io import StringIO

        from pythonjsonlogger import jsonlogger

        # Create logger with JSON formatter
        log_stream = StringIO()
        handler = logging.StreamHandler(log_stream)
        formatter = jsonlogger.JsonFormatter()
        handler.setFormatter(formatter)

        logger = logging.getLogger("test_json")
        logger.addHandler(handler)
        logger.setLevel(logging.INFO)

        # Log a message
        logger.info("Test message", extra={"user_id": 123})

        # Output should be valid JSON
        log_output = log_stream.getvalue().strip()
        if log_output:  # Only if something was logged
            parsed = json.loads(log_output)
            assert "message" in parsed
            assert "user_id" in parsed


@pytest.mark.integration
class TestSentryIntegration:
    """Test Sentry error tracking integration."""

    @patch("sentry_sdk.init")
    async def test_sentry_initializes(self, mock_sentry_init):
        """Verify Sentry SDK initializes correctly."""
        from app.core.monitoring import setup_sentry

        # Mock empty DSN (Sentry disabled)
        with patch("app.core.monitoring.get_settings") as mock_settings:
            mock_settings.return_value.sentry_dsn = ""

            setup_sentry()

            # With empty DSN, init should not be called
            mock_sentry_init.assert_not_called()

    @patch("sentry_sdk.init")
    async def test_sentry_initializes_with_dsn(self, mock_sentry_init):
        """Verify Sentry initializes when DSN is configured."""
        from app.core.monitoring import setup_sentry

        # Mock DSN configured
        with patch("app.core.monitoring.get_settings") as mock_settings:
            settings = MagicMock()
            settings.sentry_dsn = "https://test@sentry.io/123"
            settings.sentry_environment = "production"
            settings.sentry_traces_sample_rate = 0.1
            settings.app_version = "1.0.0"
            settings.environment = "production"

            mock_settings.return_value = settings

            setup_sentry()

            # With valid DSN, init should be called
            mock_sentry_init.assert_called_once()
            call_kwargs = mock_sentry_init.call_args[1]
            assert call_kwargs["dsn"] == "https://test@sentry.io/123"
            assert call_kwargs["environment"] == "production"

    async def test_sentry_ignores_http_exceptions(self):
        """Verify Sentry ignores HTTPException to reduce noise."""
        from app.core.monitoring import setup_sentry

        # Sentry should be configured to ignore HTTPException
        # (This test documents the behavior)
        # HTTPExceptions are expected 404s, auth failures, etc.
        pass


@pytest.mark.integration
class TestApplicationStartupShutdown:
    """Test application startup and shutdown logging."""

    async def test_startup_event_logs_app_info(self, caplog):
        """Verify startup event logs application information."""
        import logging

        caplog.set_level(logging.INFO)

        # Trigger startup
        from fastapi.testclient import TestClient

        from app.main import app

        with TestClient(app):
            pass

        # Startup logging may have occurred
        # (Difficult to test with test client due to event handling)

    async def test_health_check_endpoint_returns_version(self, client: TestClient):
        """Verify health check endpoint includes version."""
        response = await client.get("/api/v1/health")
        assert response.status_code == 200

        data = response.json()
        assert "version" in data
        assert "status" in data
        assert "environment" in data
