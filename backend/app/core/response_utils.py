# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Response Utility Functions for L30 API

Provides helper functions for building standardized API responses across
all endpoints. These utilities ensure consistent response formatting and
pagination handling.

Usage:
    from core.response_utils import paginated_response, error_response

    # List endpoint with pagination
    @router.get("/items")
    async def list_items(page: int = 1, per_page: int = 20, db: AsyncSession = Depends(get_db)):
        query = select(Item)
        total = await db.scalar(select(func.count()).select_from(query))
        items = await db.execute(query.offset((page-1)*per_page).limit(per_page))
        return paginated_response(items.scalars().all(), total, page, per_page)
"""

import logging
import uuid
from math import ceil
from typing import Any, Dict, List, Optional, TypeVar

from fastapi import HTTPException, status

from ..schemas.common import (
    BulkOperationResponse,
    CursorPaginatedResponse,
    ErrorDetail,
    ErrorResponse,
    JobResponse,
    MessageResponse,
    PaginatedResponse,
    PaginationInfo,
    SuccessResponse,
)

logger = logging.getLogger(__name__)

T = TypeVar('T')


# ============================================================================
# Request ID Management
# ============================================================================


def generate_request_id() -> str:
    """Generate a unique request ID for tracking across logs."""
    return f"req_{uuid.uuid4().hex}"


def get_request_id_from_context() -> Optional[str]:
    """
    Get request ID from request context (if available via middleware).

    The request ID should be set by middleware during request processing.
    """
    # This would be implemented with contextvars in a middleware
    # For now, returns None - middleware should inject this
    return None


# ============================================================================
# Paginated Response Builders
# ============================================================================


def paginated_response(
    data: List[T],
    total: int,
    page: int,
    per_page: int,
) -> PaginatedResponse[T]:
    """
    Build a standard paginated response.

    Args:
        data: List of items for this page
        total: Total number of items across all pages
        page: Current page number (1-indexed)
        per_page: Items per page

    Returns:
        PaginatedResponse with pagination metadata

    Example:
        >>> items = [Item(id=1), Item(id=2)]
        >>> response = paginated_response(items, total=100, page=1, per_page=20)
        >>> response.pagination.total_pages
        5
        >>> response.pagination.has_next
        True
    """
    total_pages = ceil(total / per_page) if per_page > 0 else 0

    pagination = PaginationInfo(
        page=page,
        per_page=per_page,
        total=total,
        total_pages=total_pages,
        has_next=page < total_pages,
        has_previous=page > 1,
    )

    return PaginatedResponse(
        data=data,
        pagination=pagination,
    )


def cursor_paginated_response(
    data: List[T],
    cursor: Optional[str],
    has_more: bool,
) -> CursorPaginatedResponse[T]:
    """
    Build a cursor-based paginated response.

    Cursor-based pagination is more efficient for large datasets and handles
    concurrent modifications better than offset-based pagination.

    Args:
        data: List of items
        cursor: Opaque cursor for next page (None if no more results)
        has_more: Whether there are more results available

    Returns:
        CursorPaginatedResponse with cursor information

    Example:
        >>> items = [Item(id=1), Item(id=2)]
        >>> response = cursor_paginated_response(items, cursor="next_123", has_more=True)
        >>> response.has_more
        True
    """
    return CursorPaginatedResponse(
        data=data,
        cursor=cursor,
        has_more=has_more,
    )


# ============================================================================
# Success Response Builders
# ============================================================================


def success_response(
    data: T,
    message: Optional[str] = None,
    status_code: int = 200,
) -> SuccessResponse[T]:
    """
    Build a standard success response for single-item operations.

    Args:
        data: The returned resource or data
        message: Optional success message (e.g., "Item created successfully")
        status_code: HTTP status code (200, 201, etc.)

    Returns:
        SuccessResponse with the provided data

    Example:
        >>> item = Item(id=1, name="Test")
        >>> response = success_response(item, "Item created successfully", 201)
    """
    return SuccessResponse(
        data=data,
        message=message,
        status_code=status_code,
    )


def message_response(
    message: str,
    status_code: int = 200,
    request_id: Optional[str] = None,
) -> MessageResponse:
    """
    Build a simple message-only response.

    Used for DELETE operations and acknowledgments that don't return data.

    Args:
        message: Response message
        status_code: HTTP status code
        request_id: Optional request ID for tracking

    Returns:
        MessageResponse with the provided message

    Example:
        >>> response = message_response("Item deleted successfully", 200)
    """
    return MessageResponse(
        message=message,
        status_code=status_code,
        request_id=request_id or get_request_id_from_context(),
    )


def bulk_operation_response(
    message: str,
    total: int,
    succeeded: int,
    failed: int,
    errors: Optional[List[Dict[str, Any]]] = None,
    status_code: int = 200,
) -> BulkOperationResponse:
    """
    Build a bulk operation response.

    Used for batch operations that process multiple items.

    Args:
        message: Operation summary message
        total: Total items processed
        succeeded: Number of successful operations
        failed: Number of failed operations
        errors: Optional list of error details for failed items
        status_code: HTTP status code

    Returns:
        BulkOperationResponse with operation statistics

    Example:
        >>> response = bulk_operation_response(
        ...     message="Deleted 100 items",
        ...     total=100,
        ...     succeeded=98,
        ...     failed=2,
        ...     errors=[{"id": 10, "error": "Not found"}]
        ... )
    """
    return BulkOperationResponse(
        message=message,
        total=total,
        succeeded=succeeded,
        failed=failed,
        errors=errors,
        status_code=status_code,
    )


def job_response(
    status: str,
    message: str,
    result: Optional[Dict[str, Any]] = None,
    job_id: Optional[str] = None,
    status_code: int = 200,
) -> JobResponse:
    """
    Build a background job response.

    Used for asynchronous or background task endpoints.

    Args:
        status: Job status (pending, running, completed, failed, cancelled)
        message: Job description or result message
        result: Optional job execution result data
        job_id: Optional job identifier for tracking
        status_code: HTTP status code

    Returns:
        JobResponse with job information

    Example:
        >>> response = job_response(
        ...     status="completed",
        ...     message="Hold expiry processing completed",
        ...     result={"processed": 100, "succeeded": 98, "failed": 2},
        ...     job_id="job_123abc"
        ... )
    """
    return JobResponse(
        job_id=job_id,
        status=status,
        message=message,
        result=result,
        status_code=status_code,
    )


# ============================================================================
# Error Response Builders
# ============================================================================


def error_response(
    error_type: str,
    message: str,
    code: str,
    status_code: int,
    details: Optional[List[ErrorDetail]] = None,
    request_id: Optional[str] = None,
) -> ErrorResponse:
    """
    Build a standard error response.

    This function is typically called by error handling middleware.
    For most cases, raise HTTPException which FastAPI will convert.

    Args:
        error_type: Error type (VALIDATION_ERROR, NOT_FOUND, UNAUTHORIZED, etc.)
        message: Human-readable error message
        code: Machine-readable error code for client handling
        status_code: HTTP status code
        details: Optional list of detailed error information
        request_id: Optional request ID for tracking

    Returns:
        ErrorResponse with standardized error information

    Example:
        >>> response = error_response(
        ...     error_type="VALIDATION_ERROR",
        ...     message="Request validation failed",
        ...     code="INVALID_EMAIL",
        ...     status_code=400,
        ...     details=[
        ...         ErrorDetail(field="email", message="Invalid format", code="INVALID_FORMAT")
        ...     ]
        ... )
    """
    return ErrorResponse(
        type=error_type,
        message=message,
        code=code,
        status_code=status_code,
        request_id=request_id or get_request_id_from_context(),
        details=details,
    )


def validation_error_response(
    message: str,
    field_errors: Dict[str, str],
    request_id: Optional[str] = None,
) -> ErrorResponse:
    """
    Build a validation error response from field-level errors.

    Args:
        message: Overall validation message
        field_errors: Dict of field name -> error message
        request_id: Optional request ID for tracking

    Returns:
        ErrorResponse with validation error details

    Example:
        >>> response = validation_error_response(
        ...     message="Validation failed",
        ...     field_errors={
        ...         "email": "Invalid email format",
        ...         "password": "Password too short"
        ...     }
        ... )
    """
    details = [
        ErrorDetail(
            field=field,
            message=error_msg,
            code=f"INVALID_{field.upper()}",
        )
        for field, error_msg in field_errors.items()
    ]

    return error_response(
        error_type="VALIDATION_ERROR",
        message=message,
        code="VALIDATION_FAILED",
        status_code=400,
        details=details,
        request_id=request_id,
    )


def not_found_error_response(
    resource: str,
    request_id: Optional[str] = None,
) -> ErrorResponse:
    """
    Build a 404 not found error response.

    Args:
        resource: Resource that was not found (e.g., "Item", "User")
        request_id: Optional request ID for tracking

    Returns:
        ErrorResponse for 404 errors

    Example:
        >>> response = not_found_error_response("Item")
    """
    return error_response(
        error_type="NOT_FOUND",
        message=f"{resource} not found",
        code=f"{resource.upper()}_NOT_FOUND",
        status_code=404,
        request_id=request_id,
    )


def unauthorized_error_response(
    message: str = "Unauthorized",
    request_id: Optional[str] = None,
) -> ErrorResponse:
    """
    Build a 401 unauthorized error response.

    Args:
        message: Error message
        request_id: Optional request ID for tracking

    Returns:
        ErrorResponse for 401 errors

    Example:
        >>> response = unauthorized_error_response("Invalid credentials")
    """
    return error_response(
        error_type="UNAUTHORIZED",
        message=message,
        code="UNAUTHORIZED",
        status_code=401,
        request_id=request_id,
    )


def forbidden_error_response(
    message: str = "Forbidden",
    request_id: Optional[str] = None,
) -> ErrorResponse:
    """
    Build a 403 forbidden error response.

    Args:
        message: Error message
        request_id: Optional request ID for tracking

    Returns:
        ErrorResponse for 403 errors

    Example:
        >>> response = forbidden_error_response("You don't have permission")
    """
    return error_response(
        error_type="FORBIDDEN",
        message=message,
        code="FORBIDDEN",
        status_code=403,
        request_id=request_id,
    )


def conflict_error_response(
    message: str,
    code: str = "CONFLICT",
    request_id: Optional[str] = None,
) -> ErrorResponse:
    """
    Build a 409 conflict error response.

    Args:
        message: Error message
        code: Error code for programmatic handling
        request_id: Optional request ID for tracking

    Returns:
        ErrorResponse for 409 errors

    Example:
        >>> response = conflict_error_response("Email already exists")
    """
    return error_response(
        error_type="CONFLICT",
        message=message,
        code=code,
        status_code=409,
        request_id=request_id,
    )


def server_error_response(
    message: str = "Internal server error",
    request_id: Optional[str] = None,
) -> ErrorResponse:
    """
    Build a 500 internal server error response.

    Args:
        message: Error message
        request_id: Optional request ID for tracking

    Returns:
        ErrorResponse for 500 errors

    Example:
        >>> response = server_error_response("Database connection failed")
    """
    return error_response(
        error_type="SERVER_ERROR",
        message=message,
        code="INTERNAL_SERVER_ERROR",
        status_code=500,
        request_id=request_id,
    )


# ============================================================================
# Convenience HTTP Exception Builders
# ============================================================================


def raise_not_found(resource: str) -> None:
    """
    Raise a 404 Not Found exception.

    Args:
        resource: Resource that was not found

    Raises:
        HTTPException: 404 status with standard format

    Example:
        >>> if not item:
        ...     raise_not_found("Item")
    """
    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail=f"{resource} not found",
    )


def raise_unauthorized(message: str = "Unauthorized") -> None:
    """
    Raise a 401 Unauthorized exception.

    Args:
        message: Error message

    Raises:
        HTTPException: 401 status with standard format

    Example:
        >>> if not current_user:
        ...     raise_unauthorized("Invalid credentials")
    """
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=message,
    )


def raise_forbidden(message: str = "Forbidden") -> None:
    """
    Raise a 403 Forbidden exception.

    Args:
        message: Error message

    Raises:
        HTTPException: 403 status with standard format

    Example:
        >>> if user.role != "admin":
        ...     raise_forbidden("Admin access required")
    """
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail=message,
    )


def raise_bad_request(message: str) -> None:
    """
    Raise a 400 Bad Request exception.

    Args:
        message: Error message

    Raises:
        HTTPException: 400 status with standard format

    Example:
        >>> if not email:
        ...     raise_bad_request("Email is required")
    """
    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail=message,
    )


def raise_conflict(message: str) -> None:
    """
    Raise a 409 Conflict exception.

    Args:
        message: Error message

    Raises:
        HTTPException: 409 status with standard format

    Example:
        >>> if user_exists:
        ...     raise_conflict("Email already registered")
    """
    raise HTTPException(
        status_code=status.HTTP_409_CONFLICT,
        detail=message,
    )


# ============================================================================
# Pagination Parameter Validation
# ============================================================================


def validate_pagination_params(
    page: int,
    per_page: int,
    max_per_page: int = 500,
) -> tuple[int, int]:
    """
    Validate and constrain pagination parameters.

    Args:
        page: Page number (should be >= 1)
        per_page: Items per page
        max_per_page: Maximum allowed per_page value

    Returns:
        Tuple of (validated_page, validated_per_page)

    Raises:
        HTTPException: If parameters are invalid

    Example:
        >>> page, per_page = validate_pagination_params(1, 20)
    """
    if page < 1:
        raise_bad_request("Page must be >= 1")

    if per_page < 1:
        raise_bad_request("per_page must be >= 1")

    if per_page > max_per_page:
        raise_bad_request(f"per_page cannot exceed {max_per_page}")

    return page, per_page


def offset_from_pagination(page: int, per_page: int) -> int:
    """
    Calculate database offset from page and per_page.

    Args:
        page: Page number (1-indexed)
        per_page: Items per page

    Returns:
        Offset for use in SQL queries

    Example:
        >>> offset = offset_from_pagination(page=2, per_page=20)
        >>> offset
        20
    """
    return (page - 1) * per_page
