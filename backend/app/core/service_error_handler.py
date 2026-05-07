# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Service Error Handler Decorator

Provides a reusable decorator for consistent error handling across API endpoints.
Captures and converts service exceptions to appropriate HTTP responses.

Usage:
    from fastapi import APIRouter
    from core.service_error_handler import handle_service_errors
    from core.exceptions import APIError

    @router.get("/items/{item_id}")
    @handle_service_errors()
    async def get_item(item_id: int):
        # Service call that may raise APIError
        return await service.get_item(item_id)

    @router.post("/items")
    @handle_service_errors("Failed to create item")
    async def create_item(data: ItemCreate):
        return await service.create_item(data)

    @router.put("/items/{item_id}")
    @handle_service_errors(status_code=422)
    async def update_item(item_id: int, data: ItemUpdate):
        return await service.update_item(item_id, data)
"""

import logging
import functools
from typing import Callable, Optional, Any, TypeVar, Union
from fastapi import HTTPException, status

from .exceptions import APIError

logger = logging.getLogger(__name__)

F = TypeVar("F", bound=Callable[..., Any])


def handle_service_errors(
    message: Optional[str] = None,
    status_code: Optional[int] = None,
    log_level: str = "error",
) -> Callable[[F], F]:
    """
    Decorator to handle service exceptions in API endpoints.

    Captures and converts exceptions to appropriate HTTP responses:
    - HTTPException: Re-raised as-is (don't swallow)
    - APIError: Converted to HTTPException with mapped status codes
    - Generic Exception: Logged and converted to HTTPException(500)

    Args:
        message: Custom error message for generic exceptions (overrides default)
        status_code: Override HTTP status code for generic exceptions (default: 500)
        log_level: Logging level for errors (default: "error", options: "debug", "warning")

    Returns:
        Decorated function that handles exceptions transparently

    Example:
        @router.get("/items/{item_id}")
        @handle_service_errors()
        async def get_item(item_id: int):
            return await service.get_item(item_id)

        @router.post("/items")
        @handle_service_errors("Item creation failed")
        async def create_item(data: ItemCreate):
            return await service.create_item(data)
    """

    def decorator(func: F) -> F:
        """Wraps async and sync functions transparently."""

        # Check if function is async
        if asyncio_iscoroutinefunction(func):

            @functools.wraps(func)
            async def async_wrapper(*args: Any, **kwargs: Any) -> Any:
                try:
                    return await func(*args, **kwargs)
                except HTTPException:
                    # Re-raise HTTPException as-is
                    raise
                except APIError as e:
                    # Convert APIError to HTTPException
                    _log_api_error(func.__name__, e, log_level)
                    raise HTTPException(
                        status_code=e.status_code,
                        detail=e.message,
                        headers=e.headers,
                    )
                except Exception as e:
                    # Catch generic exceptions
                    _log_generic_error(func.__name__, e, log_level)
                    http_status = status_code or status.HTTP_500_INTERNAL_SERVER_ERROR
                    error_message = message or "An unexpected error occurred"
                    raise HTTPException(
                        status_code=http_status,
                        detail=error_message,
                    )

            return async_wrapper  # type: ignore

        else:
            # Sync version
            @functools.wraps(func)
            def sync_wrapper(*args: Any, **kwargs: Any) -> Any:
                try:
                    return func(*args, **kwargs)
                except HTTPException:
                    # Re-raise HTTPException as-is
                    raise
                except APIError as e:
                    # Convert APIError to HTTPException
                    _log_api_error(func.__name__, e, log_level)
                    raise HTTPException(
                        status_code=e.status_code,
                        detail=e.message,
                        headers=e.headers,
                    )
                except Exception as e:
                    # Catch generic exceptions
                    _log_generic_error(func.__name__, e, log_level)
                    http_status = status_code or status.HTTP_500_INTERNAL_SERVER_ERROR
                    error_message = message or "An unexpected error occurred"
                    raise HTTPException(
                        status_code=http_status,
                        detail=error_message,
                    )

            return sync_wrapper  # type: ignore

    return decorator


def _log_api_error(
    func_name: str,
    error: APIError,
    log_level: str = "error",
) -> None:
    """
    Log API error with context.

    Args:
        func_name: Name of the function raising the error
        error: The APIError instance
        log_level: Logging level to use
    """
    log_func = getattr(logger, log_level, logger.error)
    log_func(
        f"API error in {func_name}",
        extra={
            "error_code": error.code.value if hasattr(error.code, "value") else str(error.code),
            "status_code": error.status_code,
            "message": error.message,
            "details": error.details,
        },
    )


def _log_generic_error(
    func_name: str,
    error: Exception,
    log_level: str = "error",
) -> None:
    """
    Log generic exception with context.

    Args:
        func_name: Name of the function raising the error
        error: The exception instance
        log_level: Logging level to use
    """
    log_func = getattr(logger, log_level, logger.error)
    log_func(
        f"Unhandled exception in {func_name}",
        exc_info=True,
        extra={
            "error_type": error.__class__.__name__,
            "error_message": str(error),
        },
    )


# Import asyncio for checking if function is coroutine
import asyncio


def asyncio_iscoroutinefunction(func: Any) -> bool:
    """
    Check if a function is async.

    Uses asyncio.iscoroutinefunction but also handles edge cases.
    """
    return asyncio.iscoroutinefunction(func)
