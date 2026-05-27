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

    total: int
    page: int
    per_page: int
    total_pages: int
    offset: int
    limit: int


class PaginationHelper:

    @staticmethod
    def calculate_total_pages(total: int, per_page: int) -> int:
        if total == 0:
            return 1
        return ceil(total / per_page)

    @staticmethod
    def calculate_offset(page: int, per_page: int) -> int:
        return (page - 1) * per_page

    @staticmethod
    def get_pagination_metadata(
        total: int, page: int, per_page: int
    ) -> PaginationMetadata:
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
        if page < 1:
            raise ValueError("Page must be >= 1")
        if per_page < 1:
            raise ValueError("Per page must be >= 1")
        if per_page > max_per_page:
            raise ValueError(f"Per page cannot exceed {max_per_page}")

        return page, per_page


class SimplePaginatedResponse(BaseModel, Generic[T]):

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
        pages = PaginationHelper.calculate_total_pages(total, per_page)
        return SimplePaginatedResponse(
            items=items,
            total=total,
            page=page,
            per_page=per_page,
            pages=pages,
        )
