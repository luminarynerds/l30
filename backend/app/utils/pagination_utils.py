# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Pagination utilities for consistent pagination handling across the API.

This module provides helpers for calculating pagination metadata,
handling offset/limit calculations, and generating paginated responses.
"""

from math import ceil
from typing import Any, Generic, NamedTuple, Optional, TypeVar

from pydantic import BaseModel, Field

T = TypeVar("T")


class PaginationMetadata(NamedTuple):
    """Pagination metadata for paginated responses."""

    total: int
    page: int
    per_page: int
    total_pages: int
    offset: int
    limit: int


class PaginationHelper:
    """Helper class for pagination calculations."""

    @staticmethod
    def calculate_total_pages(total: int, per_page: int) -> int:
        """
        Calculate the total number of pages for a paginated result set.

        Args:
            total: Total number of items in the result set
            per_page: Number of items per page

        Returns:
            int: Total number of pages required

        Examples:
            >>> PaginationHelper.calculate_total_pages(100, 20)
            5
            >>> PaginationHelper.calculate_total_pages(101, 20)
            6
            >>> PaginationHelper.calculate_total_pages(0, 20)
            1
        """
        if total == 0:
            return 1
        return ceil(total / per_page)

    @staticmethod
    def calculate_offset(page: int, per_page: int) -> int:
        """
        Calculate the offset for a given page and per_page value.

        Args:
            page: The page number (1-indexed)
            per_page: Number of items per page

        Returns:
            int: The offset for use in database queries

        Examples:
            >>> PaginationHelper.calculate_offset(1, 20)
            0
            >>> PaginationHelper.calculate_offset(2, 20)
            20
            >>> PaginationHelper.calculate_offset(3, 50)
            100
        """
        return (page - 1) * per_page

    @staticmethod
    def get_pagination_metadata(
        total: int, page: int, per_page: int
    ) -> PaginationMetadata:
        """
        Get complete pagination metadata for a response.

        Args:
            total: Total number of items in the result set
            page: The requested page number (1-indexed)
            per_page: Number of items per page

        Returns:
            PaginationMetadata: Complete pagination information

        Examples:
            >>> metadata = PaginationHelper.get_pagination_metadata(100, 2, 20)
            >>> metadata.total_pages
            5
            >>> metadata.offset
            20
            >>> metadata.limit
            20
        """
        total_pages = PaginationHelper.calculate_total_pages(total, per_page)
        offset = PaginationHelper.calculate_offset(page, per_page)

        return PaginationMetadata(
            total=total,
            page=page,
            per_page=per_page,
            total_pages=total_pages,
            offset=offset,
            limit=per_page,
        )

    @staticmethod
    def validate_pagination_params(
        page: int, per_page: int, max_per_page: int = 100
    ) -> tuple[int, int]:
        """
        Validate and normalize pagination parameters.

        Args:
            page: The requested page number
            per_page: The requested number of items per page
            max_per_page: Maximum allowed items per page (default: 100)

        Returns:
            tuple: (normalized_page, normalized_per_page)

        Raises:
            ValueError: If parameters are invalid
        """
        if page < 1:
            raise ValueError("Page must be >= 1")
        if per_page < 1:
            raise ValueError("Per page must be >= 1")
        if per_page > max_per_page:
            raise ValueError(f"Per page cannot exceed {max_per_page}")

        return page, per_page


class SimplePaginatedResponse(BaseModel, Generic[T]):
    """
    Generic paginated response with flat structure.

    This is a simplified version of PaginatedResponse that uses
    a flat structure for easier API consumption.

    Example:
        {
            "items": [{"id": 1, "name": "Item 1"}, ...],
            "total": 100,
            "page": 1,
            "per_page": 20,
            "pages": 5
        }
    """

    items: list[T] = Field(..., description="List of items for this page")
    total: int = Field(..., ge=0, description="Total number of items")
    page: int = Field(..., ge=1, description="Current page number (1-indexed)")
    per_page: int = Field(..., ge=1, description="Items per page")
    pages: int = Field(..., ge=0, description="Total number of pages")

    @staticmethod
    def create(
        items: list[T],
        total: int,
        page: int,
        per_page: int,
    ) -> "SimplePaginatedResponse[T]":
        """Create a paginated response from data and pagination info."""
        pages = PaginationHelper.calculate_total_pages(total, per_page)
        return SimplePaginatedResponse(
            items=items,
            total=total,
            page=page,
            per_page=per_page,
            pages=pages,
        )
