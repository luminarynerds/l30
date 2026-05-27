# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Standardized Error Response Helpers

Centralizes error response formatting to ensure consistent structure across
all API endpoints. Provides helper functions for common error scenarios.

Standard error response structure:
{
    "detail": "Error message",
    "code": "ERROR_CODE" (optional),
    "status_code": 400
}

Usage:
    from core.error_responses import (
        validation_error,
        auth_error,
        not_found_error,
        conflict_error,
        server_error,
    )

    # Simple error
    raise validation_error("Invalid email format")

    # Error with field name
    raise validation_error("Email", "Invalid format")

    # Error with custom code
    raise validation_error("Email", "Invalid format", code="INVALID_EMAIL")

    # Auth errors
    raise auth_error("Invalid credentials")

    # Not found
    raise not_found_error("User", "user_id=123")
"""

from typing import Optional, Dict, Any
from fastapi import HTTPException, status


def _format_detail(
    message: str,
    field: Optional[str] = None,
    code: Optional[str] = None,
) -> Dict[str, Any]:
    if field:
        detail = f"{field}: {message}"
    else:
        detail = message

    response = {"message": detail}
    if code:
        response["code"] = code

    return response


def validation_error(
    field: Optional[str] = None,
    message: str = "Invalid value",
    code: Optional[str] = None,
) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail=_format_detail(message, field, code),
    )


def auth_error(
    message: str = "Authentication failed",
    code: Optional[str] = None,
) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=_format_detail(message, code=code),
        headers={"WWW-Authenticate": "Bearer"},
    )


def forbidden_error(
    message: str = "Access denied",
    code: Optional[str] = None,
) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail=_format_detail(message, code=code),
    )


def not_found_error(
    resource: str = "Resource",
    identifier: Optional[str] = None,
    code: Optional[str] = None,
) -> HTTPException:
    if identifier:
        message = f"{resource} not found ({identifier})"
    else:
        message = f"{resource} not found"

    return HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail=_format_detail(message, code=code),
    )


def conflict_error(
    message: str = "Resource already exists",
    code: Optional[str] = None,
) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_409_CONFLICT,
        detail=_format_detail(message, code=code),
    )


def gone_error(
    resource: str = "Resource",
    code: Optional[str] = None,
) -> HTTPException:
    message = f"{resource} has been permanently deleted"

    return HTTPException(
        status_code=status.HTTP_410_GONE,
        detail=_format_detail(message, code=code),
    )


def unprocessable_entity_error(
    field: Optional[str] = None,
    message: str = "Cannot process request",
    code: Optional[str] = None,
) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        detail=_format_detail(message, field, code),
    )


def rate_limit_error(
    retry_after: Optional[int] = None,
) -> HTTPException:
    headers = {}
    if retry_after:
        headers["Retry-After"] = str(retry_after)

    return HTTPException(
        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
        detail=_format_detail("Rate limit exceeded"),
        headers=headers if headers else None,
    )


def server_error(
    message: str = "Internal server error",
    code: Optional[str] = None,
) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail=_format_detail(message, code=code),
    )


def service_unavailable_error(
    service: Optional[str] = None,
) -> HTTPException:
    if service:
        message = f"{service} is temporarily unavailable"
    else:
        message = "Service temporarily unavailable"

    return HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail=_format_detail(message),
    )


def batch_error(
    total: int,
    successful: int,
    failed: int,
    errors: list[str],
) -> HTTPException:
    return HTTPException(
        status_code=207,  # Multi-Status
        detail={
            "message": "Batch operation completed with errors",
            "total": total,
            "successful": successful,
            "failed": failed,
            "errors": errors,
        },
    )


class ErrorResponse:

    def __init__(self, message: str, code: Optional[str] = None):
        self.message = message
        self.code = code
        self.fields: Dict[str, str] = {}

    def add_field(self, field: str, message: str) -> "ErrorResponse":
        self.fields[field] = message
        return self

    def to_dict(self) -> Dict[str, Any]:
        response = {"message": self.message}

        if self.code:
            response["code"] = self.code

        if self.fields:
            response["fields"] = self.fields

        return response

    def to_exception(self, status_code: int = status.HTTP_400_BAD_REQUEST) -> HTTPException:
        return HTTPException(
            status_code=status_code,
            detail=self.to_dict(),
        )
