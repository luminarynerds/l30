# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Pagination Utilities

Centralized pagination handling for API endpoints.
Provides reusable PaginationParams class and helper functions for consistent
pagination across all list endpoints.

Usage:
    from fastapi import APIRouter, Depends
    from core.pagination import PaginationParams

    @router.get("/items")
    async def list_items(
        pagination: PaginationParams = Depends(),
        db: AsyncSession = Depends(get_db),
    ):
        # Calculate offset and limit
        offset = pagination.offset
        limit = pagination.limit

        # Query with pagination
        query = select(Item).offset(offset).limit(limit)
        result = await db.execute(query)
        items = result.scalars().all()

        return {
            "items": items,
            "page": pagination.page,
            "page_size": pagination.page_size,
            "offset": offset,
            "limit": limit,
        }
"""

from typing import Tuple
from pydantic import BaseModel, Field, field_validator

from .pagination_config import PaginationDefaults


class PaginationParams(BaseModel):
    """
    Standardized pagination parameters for API endpoints.

    Attributes:
        page: Page number (1-indexed, default: 1)
        page_size: Number of items per page (default: 20, max: 100)

    Properties:
        offset: Calculated offset for database queries
        limit: Alias for page_size (same as limit in SQL LIMIT clause)
    """

    page: int = Field(
        default=1,
        ge=1,
        description="Page number (1-indexed)",
    )
    page_size: int = Field(
        default=PaginationDefaults.DEFAULT_PAGE_SIZE,
        ge=1,
        le=PaginationDefaults.MAX_PAGE_SIZE,
        description=f"Results per page (max: {PaginationDefaults.MAX_PAGE_SIZE})",
    )

    @field_validator("page")
    @classmethod
    def validate_page(cls, v: int) -> int:
        """Ensure page is at least 1."""
        if v < 1:
            raise ValueError("page must be at least 1")
        return v

    @field_validator("page_size")
    @classmethod
    def validate_page_size(cls, v: int) -> int:
        """Ensure page_size is within valid range."""
        if v < 1:
            raise ValueError("page_size must be at least 1")
        if v > PaginationDefaults.MAX_PAGE_SIZE:
            raise ValueError(
                f"page_size cannot exceed {PaginationDefaults.MAX_PAGE_SIZE}"
            )
        return v

    @property
    def offset(self) -> int:
        """
        Calculate database offset from page number.

        Returns:
            Offset value for use in SQL queries
        """
        return (self.page - 1) * self.page_size

    @property
    def limit(self) -> int:
        """
        Alias for page_size.

        Returns:
            Limit value for use in SQL queries (same as page_size)
        """
        return self.page_size


def calculate_pagination(
    page: int = 1,
    page_size: int = PaginationDefaults.DEFAULT_PAGE_SIZE,
) -> Tuple[int, int]:
    """
    Calculate pagination offset and limit from page parameters.

    This is a helper function for cases where you don't want to use
    the Depends() pattern with PaginationParams.

    Args:
        page: Page number (1-indexed, default: 1)
        page_size: Results per page (default: 20)

    Returns:
        Tuple of (offset, limit) for use in database queries

    Raises:
        ValueError: If page < 1 or page_size < 1 or page_size > MAX_PAGE_SIZE

    Example:
        offset, limit = calculate_pagination(page=2, page_size=50)
        query = query.offset(offset).limit(limit)
    """
    if page < 1:
        raise ValueError("page must be at least 1")
    if page_size < 1:
        raise ValueError("page_size must be at least 1")
    if page_size > PaginationDefaults.MAX_PAGE_SIZE:
        raise ValueError(
            f"page_size cannot exceed {PaginationDefaults.MAX_PAGE_SIZE}"
        )

    offset = (page - 1) * page_size
    limit = page_size

    return offset, limit


def calculate_total_pages(total_items: int, page_size: int) -> int:
    """
    Calculate total number of pages.

    Args:
        total_items: Total count of items
        page_size: Items per page

    Returns:
        Total number of pages

    Example:
        total_pages = calculate_total_pages(total=150, page_size=20)
        # Returns 8
    """
    if page_size <= 0:
        return 0
    return (total_items + page_size - 1) // page_size
