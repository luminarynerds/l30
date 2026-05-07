# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Custom Exception Classes for L30 API v1

Provides domain-specific exception classes that maintain consistent error response
formatting across all endpoints. Each exception class can carry error codes,
validation details, and additional context for debugging.

Usage:
    from core.exceptions import (
        ValidationError,
        ResourceNotFoundError,
        InsufficientPermissionsError,
        BusinessLogicError
    )
    from core.error_codes import ErrorCode

    # Validation error with field details
    raise ValidationError(
        code=ErrorCode.INVALID_EMAIL,
        details=[{"field": "email", "message": "Invalid format"}]
    )

    # Not found error
    raise ResourceNotFoundError(code=ErrorCode.CATALOG_ITEM_NOT_FOUND)

    # Permission error
    raise InsufficientPermissionsError(
        message="User role does not permit this operation"
    )
"""

from typing import Any, Dict, List, Optional

from .error_codes import ErrorCode, get_error_message, get_status_code


class APIError(Exception):
    """
    Base exception class for all API errors.

    All custom exception classes inherit from this base to provide consistent
    error handling across the application.

    Attributes:
        code: Machine-readable error code
        message: Human-readable error message
        status_code: HTTP status code for the response
        details: Additional error context (field errors, nested details)
        headers: Additional HTTP headers to include in response
    """

    def __init__(
        self,
        code: ErrorCode,
        message: Optional[str] = None,
        status_code: Optional[int] = None,
        details: Optional[List[Dict[str, Any]]] = None,
        headers: Optional[Dict[str, str]] = None,
    ):
        """
        Initialize API error.

        Args:
            code: ErrorCode enum value
            message: Override the default message for this code
            status_code: Override the default HTTP status code
            details: List of error detail dicts (for validation errors)
            headers: Additional HTTP headers for the response
        """
        self.code = code
        self.message = message or get_error_message(code)
        self.status_code = status_code or get_status_code(code)
        self.details = details
        self.headers = headers

        super().__init__(self.message)

    def to_dict(self) -> Dict[str, Any]:
        """Convert exception to dictionary for error response."""
        error_dict: Dict[str, Any] = {
            "code": self.code.value,
            "message": self.message,
            "status_code": self.status_code,
        }

        if self.details:
            error_dict["details"] = self.details

        return error_dict


class ValidationError(APIError):
    """
    Raised when request validation fails.

    Used for invalid input parameters, missing required fields, or format errors.

    Example:
        raise ValidationError(
            code=ErrorCode.INVALID_EMAIL,
            details=[{"field": "email", "message": "Invalid format"}]
        )
    """

    def __init__(
        self,
        code: ErrorCode = ErrorCode.VALIDATION_FAILED,
        message: Optional[str] = None,
        details: Optional[List[Dict[str, Any]]] = None,
        headers: Optional[Dict[str, str]] = None,
    ):
        super().__init__(
            code=code,
            message=message or get_error_message(code),
            status_code=400,
            details=details,
            headers=headers,
        )


class ResourceNotFoundError(APIError):
    """
    Raised when a requested resource is not found.

    Used for 404 responses when querying users, items, records, etc.

    Example:
        raise ResourceNotFoundError(code=ErrorCode.USER_NOT_FOUND)
    """

    def __init__(
        self,
        code: ErrorCode = ErrorCode.RESOURCE_NOT_FOUND,
        message: Optional[str] = None,
        headers: Optional[Dict[str, str]] = None,
    ):
        super().__init__(
            code=code,
            message=message or get_error_message(code),
            status_code=404,
            headers=headers,
        )


class UnauthorizedError(APIError):
    """
    Raised when authentication is required but not provided or invalid.

    Used for 401 responses (invalid credentials, expired tokens, etc).

    Example:
        raise UnauthorizedError(code=ErrorCode.TOKEN_EXPIRED)
    """

    def __init__(
        self,
        code: ErrorCode = ErrorCode.UNAUTHORIZED,
        message: Optional[str] = None,
        headers: Optional[Dict[str, str]] = None,
    ):
        super().__init__(
            code=code,
            message=message or get_error_message(code),
            status_code=401,
            headers=headers,
        )


class ForbiddenError(APIError):
    """
    Raised when the user lacks permissions for an operation.

    Used for 403 responses (insufficient role, blocked patron, etc).

    Example:
        raise ForbiddenError(code=ErrorCode.INSUFFICIENT_PERMISSIONS)
    """

    def __init__(
        self,
        code: ErrorCode = ErrorCode.INSUFFICIENT_PERMISSIONS,
        message: Optional[str] = None,
        headers: Optional[Dict[str, str]] = None,
    ):
        super().__init__(
            code=code,
            message=message or get_error_message(code),
            status_code=403,
            headers=headers,
        )


class ConflictError(APIError):
    """
    Raised when there's a state conflict or duplicate resource.

    Used for 409 responses (duplicate email, item already checked out, etc).

    Example:
        raise ConflictError(
            code=ErrorCode.DUPLICATE_EMAIL,
            message="This email is already registered"
        )
    """

    def __init__(
        self,
        code: ErrorCode = ErrorCode.RESOURCE_ALREADY_EXISTS,
        message: Optional[str] = None,
        details: Optional[List[Dict[str, Any]]] = None,
        headers: Optional[Dict[str, str]] = None,
    ):
        super().__init__(
            code=code,
            message=message or get_error_message(code),
            status_code=409,
            details=details,
            headers=headers,
        )


class BusinessLogicError(APIError):
    """
    Raised when business logic constraints are violated.

    Used for 422 responses (invalid state transitions, insufficient inventory, etc).

    Example:
        raise BusinessLogicError(
            code=ErrorCode.CANNOT_CHECKOUT,
            message="Item is not available for checkout"
        )
    """

    def __init__(
        self,
        code: ErrorCode = ErrorCode.BUSINESS_LOGIC_ERROR,
        message: Optional[str] = None,
        details: Optional[List[Dict[str, Any]]] = None,
        headers: Optional[Dict[str, str]] = None,
    ):
        super().__init__(
            code=code,
            message=message or get_error_message(code),
            status_code=422,
            details=details,
            headers=headers,
        )


class InternalServerError(APIError):
    """
    Raised for unexpected internal errors.

    Used for 500 responses (database errors, service failures, etc).

    Note: Internal error details should NOT be exposed to clients.

    Example:
        raise InternalServerError(code=ErrorCode.DATABASE_ERROR)
    """

    def __init__(
        self,
        code: ErrorCode = ErrorCode.INTERNAL_ERROR,
        message: Optional[str] = None,
        headers: Optional[Dict[str, str]] = None,
    ):
        super().__init__(
            code=code,
            message=message or "An unexpected error occurred",
            status_code=500,
            headers=headers,
        )


class ServiceUnavailableError(APIError):
    """
    Raised when a service or dependency is temporarily unavailable.

    Used for 503 responses (database down, external service unavailable, etc).

    Example:
        raise ServiceUnavailableError(code=ErrorCode.SERVICE_UNAVAILABLE)
    """

    def __init__(
        self,
        code: ErrorCode = ErrorCode.SERVICE_UNAVAILABLE,
        message: Optional[str] = None,
        headers: Optional[Dict[str, str]] = None,
    ):
        super().__init__(
            code=code,
            message=message or "Service is temporarily unavailable",
            status_code=503,
            headers=headers,
        )


class RateLimitError(APIError):
    """
    Raised when request rate limit is exceeded.

    Used for 429 responses (too many requests).

    Example:
        raise RateLimitError(message="Rate limit exceeded, try again in 60 seconds")
    """

    def __init__(
        self,
        message: Optional[str] = None,
        headers: Optional[Dict[str, str]] = None,
    ):
        super().__init__(
            code=ErrorCode.RATE_LIMIT_EXCEEDED,
            message=message or get_error_message(ErrorCode.RATE_LIMIT_EXCEEDED),
            status_code=429,
            headers=headers,
        )
