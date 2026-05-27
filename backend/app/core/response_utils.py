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
    return f"req_{uuid.uuid4().hex}"


def get_request_id_from_context() -> Optional[str]:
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
    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail=f"{resource} not found",
    )


def raise_unauthorized(message: str = "Unauthorized") -> None:
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=message,
    )


def raise_forbidden(message: str = "Forbidden") -> None:
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail=message,
    )


def raise_bad_request(message: str) -> None:
    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail=message,
    )


def raise_conflict(message: str) -> None:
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
    if page < 1:
        raise_bad_request("Page must be >= 1")

    if per_page < 1:
        raise_bad_request("per_page must be >= 1")

    if per_page > max_per_page:
        raise_bad_request(f"per_page cannot exceed {max_per_page}")

    return page, per_page


def offset_from_pagination(page: int, per_page: int) -> int:
    return (page - 1) * per_page
