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
    """
    Format error detail message with optional field and code.

    Args:
        message: Error message
        field: Field name (optional, prepended to message)
        code: Error code (optional, included in response)

    Returns:
        Formatted detail dict
    """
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
    """
    Return 400 validation error.

    Args:
        field: Field name (optional)
        message: Error message
        code: Error code (optional)

    Returns:
        HTTPException with 400 status

    Example:
        raise validation_error("email", "Email format is invalid", code="INVALID_EMAIL")
    """
    return HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail=_format_detail(message, field, code),
    )


def auth_error(
    message: str = "Authentication failed",
    code: Optional[str] = None,
) -> HTTPException:
    """
    Return 401 authentication error.

    Args:
        message: Error message
        code: Error code (optional)

    Returns:
        HTTPException with 401 status

    Example:
        raise auth_error("Invalid credentials", code="INVALID_CREDENTIALS")
    """
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=_format_detail(message, code=code),
        headers={"WWW-Authenticate": "Bearer"},
    )


def forbidden_error(
    message: str = "Access denied",
    code: Optional[str] = None,
) -> HTTPException:
    """
    Return 403 forbidden error.

    Args:
        message: Error message
        code: Error code (optional)

    Returns:
        HTTPException with 403 status

    Example:
        raise forbidden_error("Insufficient permissions", code="INSUFFICIENT_PERMS")
    """
    return HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail=_format_detail(message, code=code),
    )


def not_found_error(
    resource: str = "Resource",
    identifier: Optional[str] = None,
    code: Optional[str] = None,
) -> HTTPException:
    """
    Return 404 not found error.

    Args:
        resource: Resource type name
        identifier: Resource identifier (optional)
        code: Error code (optional)

    Returns:
        HTTPException with 404 status

    Example:
        raise not_found_error("User", "user_id=123", code="USER_NOT_FOUND")
    """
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
    """
    Return 409 conflict error.

    Args:
        message: Error message
        code: Error code (optional)

    Returns:
        HTTPException with 409 status

    Example:
        raise conflict_error("Email already registered", code="EMAIL_EXISTS")
    """
    return HTTPException(
        status_code=status.HTTP_409_CONFLICT,
        detail=_format_detail(message, code=code),
    )


def gone_error(
    resource: str = "Resource",
    code: Optional[str] = None,
) -> HTTPException:
    """
    Return 410 gone error (resource permanently deleted).

    Args:
        resource: Resource type name
        code: Error code (optional)

    Returns:
        HTTPException with 410 status

    Example:
        raise gone_error("User", code="USER_DELETED")
    """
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
    """
    Return 422 unprocessable entity error.

    Args:
        field: Field name (optional)
        message: Error message
        code: Error code (optional)

    Returns:
        HTTPException with 422 status

    Example:
        raise unprocessable_entity_error("status", "Invalid status transition", code="INVALID_TRANSITION")
    """
    return HTTPException(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        detail=_format_detail(message, field, code),
    )


def rate_limit_error(
    retry_after: Optional[int] = None,
) -> HTTPException:
    """
    Return 429 rate limit error.

    Args:
        retry_after: Seconds to wait before retrying (optional)

    Returns:
        HTTPException with 429 status and Retry-After header

    Example:
        raise rate_limit_error(retry_after=60)
    """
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
    """
    Return 500 server error.

    Args:
        message: Error message (generic by default)
        code: Error code (optional)

    Returns:
        HTTPException with 500 status

    Example:
        raise server_error("Database connection failed", code="DB_ERROR")
    """
    return HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail=_format_detail(message, code=code),
    )


def service_unavailable_error(
    service: Optional[str] = None,
) -> HTTPException:
    """
    Return 503 service unavailable error.

    Args:
        service: Service name (optional)

    Returns:
        HTTPException with 503 status

    Example:
        raise service_unavailable_error("PostgreSQL")
    """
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
    """
    Return error for batch operations with partial failure.

    Args:
        total: Total items processed
        successful: Number of successful operations
        failed: Number of failed operations
        errors: List of error messages

    Returns:
        HTTPException with 207 Multi-Status

    Example:
        raise batch_error(
            total=10,
            successful=8,
            failed=2,
            errors=["Item 3: Not found", "Item 7: Access denied"]
        )
    """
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
    """
    Utility class for building consistent error responses.

    Usage:
        error = ErrorResponse("Invalid request")
        error.add_field("email", "Email format is invalid")
        error.add_field("password", "Password is too short")
        raise error.to_exception(status.HTTP_400_BAD_REQUEST)
    """

    def __init__(self, message: str, code: Optional[str] = None):
        """
        Initialize error response builder.

        Args:
            message: Primary error message
            code: Error code
        """
        self.message = message
        self.code = code
        self.fields: Dict[str, str] = {}

    def add_field(self, field: str, message: str) -> "ErrorResponse":
        """
        Add field-specific error.

        Args:
            field: Field name
            message: Error message for field

        Returns:
            Self for chaining
        """
        self.fields[field] = message
        return self

    def to_dict(self) -> Dict[str, Any]:
        """
        Convert to error response dict.

        Returns:
            Error response dictionary
        """
        response = {"message": self.message}

        if self.code:
            response["code"] = self.code

        if self.fields:
            response["fields"] = self.fields

        return response

    def to_exception(self, status_code: int = status.HTTP_400_BAD_REQUEST) -> HTTPException:
        """
        Convert to HTTPException.

        Args:
            status_code: HTTP status code

        Returns:
            HTTPException with error response
        """
        return HTTPException(
            status_code=status_code,
            detail=self.to_dict(),
        )
