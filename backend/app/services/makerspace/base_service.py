# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Base service class for makerspace services.

Provides common CRUD operations with pagination support
that can be inherited by specific service classes.
"""

import logging
from typing import Any, TypeVar, Generic

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import DeclarativeBase

logger = logging.getLogger(__name__)

T = TypeVar("T", bound=DeclarativeBase)


class BaseMakerspaceService(Generic[T]):
    """
    Generic base service for common CRUD operations.

    Subclasses should set the `model` class attribute to the
    SQLAlchemy model they operate on.
    """

    model: type[T]

    @classmethod
    async def get_all_paginated(
        cls,
        db: AsyncSession,
        *,
        filters: list | None = None,
        order_by: Any | None = None,
        page: int = 1,
        per_page: int = 20,
        options: list | None = None,
    ) -> tuple[list[T], int]:
        """
        Get all records with optional filtering and pagination.

        Args:
            db: Database session.
            filters: List of SQLAlchemy filter expressions.
            order_by: Column or expression to order by.
            page: Page number (1-based).
            per_page: Number of items per page.
            options: List of SQLAlchemy loader options (e.g. selectinload).

        Returns:
            Tuple of (list of records, total count).
        """
        query = select(cls.model)
        count_query = select(func.count(cls.model.id))

        if filters:
            for f in filters:
                query = query.where(f)
                count_query = count_query.where(f)

        total_result = await db.execute(count_query)
        total = total_result.scalar() or 0

        offset = (page - 1) * per_page
        query = query.offset(offset).limit(per_page)

        if order_by is not None:
            query = query.order_by(order_by)

        if options:
            for opt in options:
                query = query.options(opt)

        result = await db.execute(query)
        records = list(result.scalars().all())

        return records, total

    @classmethod
    async def get_by_id(
        cls,
        db: AsyncSession,
        record_id: int,
        options: list | None = None,
    ) -> T | None:
        """
        Get a single record by ID.

        Args:
            db: Database session.
            record_id: Primary key ID.
            options: List of SQLAlchemy loader options.

        Returns:
            The record or None if not found.
        """
        query = select(cls.model).where(cls.model.id == record_id)

        if options:
            for opt in options:
                query = query.options(opt)

        result = await db.execute(query)
        return result.scalar_one_or_none()

    @classmethod
    async def create(
        cls,
        db: AsyncSession,
        data: dict,
        **extra_fields: Any,
    ) -> T:
        """
        Create a new record.

        Args:
            db: Database session.
            data: Dictionary of field values.
            **extra_fields: Additional fields to set on the model.

        Returns:
            The newly created record.
        """
        record = cls.model(**data, **extra_fields)
        db.add(record)
        await db.commit()
        await db.refresh(record)
        return record

    @classmethod
    async def update(
        cls,
        db: AsyncSession,
        record: T,
        data: dict,
    ) -> T:
        """
        Update a record with the given data.

        Args:
            db: Database session.
            record: The record to update.
            data: Dictionary of field values (None values are skipped).

        Returns:
            The updated record.
        """
        for key, value in data.items():
            if value is not None:
                setattr(record, key, value)
        await db.commit()
        await db.refresh(record)
        return record

    @classmethod
    async def delete(
        cls,
        db: AsyncSession,
        record: T,
    ) -> None:
        """
        Delete a record.

        Args:
            db: Database session.
            record: The record to delete.
        """
        await db.delete(record)
        await db.commit()
