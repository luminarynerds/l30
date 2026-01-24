"""Sentry error tracking and monitoring integration."""

import sentry_sdk
from sentry_sdk.integrations.fastapi import FastApiIntegration
from sentry_sdk.integrations.logging import LoggingIntegration
from sentry_sdk.integrations.redis import RedisIntegration
from sentry_sdk.integrations.sqlalchemy import SqlalchemyIntegration

from .config import get_settings


def setup_sentry() -> None:
    """Initialize Sentry error tracking and monitoring."""
    settings = get_settings()

    if not settings.sentry_dsn:
        return  # Sentry not configured

    sentry_sdk.init(
        dsn=settings.sentry_dsn,
        environment=settings.sentry_environment,
        traces_sample_rate=settings.sentry_traces_sample_rate,
        # Performance monitoring: sample 1% of transactions in production
        profiles_sample_rate=0.1 if settings.environment == "production" else 1.0,
        integrations=[
            FastApiIntegration(),
            SqlalchemyIntegration(),
            RedisIntegration(),
            LoggingIntegration(
                level=None,  # Capture info level and above
                event_level=None,  # Send error level logs as events
            ),
        ],
        # Capture HTTP request/response for debugging
        send_default_pii=False,
        attach_stacktrace=True,
        # Release tracking for better error correlation
        release=settings.app_version,
        # Ignore common non-critical errors
        ignore_errors=[
            "starlette.exceptions.HTTPException",
            "fastapi.exceptions.RequestValidationError",
        ],
    )
