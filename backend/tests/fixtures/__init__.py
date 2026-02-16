"""
Test fixtures package for LSC backend.

This package contains pytest fixtures used across all tests to:
- Set up test databases
- Create mock users and data
- Mock external service integrations
"""

from .external_services import (
    mock_overdrive_httpx,
    mock_z3950_service,
    mock_sip2_service,
    mock_email_service,
    mock_sms_service,
    mock_all_external_services,
)

__all__ = [
    "mock_overdrive_httpx",
    "mock_z3950_service",
    "mock_sip2_service",
    "mock_email_service",
    "mock_sms_service",
    "mock_all_external_services",
]
