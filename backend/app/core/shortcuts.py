# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Reusable shortcut utilities for common API patterns."""

from typing import Type, TypeVar

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import Session

T = TypeVar("T")


async def get_or_404(
    db: AsyncSession,
    model: Type[T],
    id: object,
    error_msg: str = "Resource not found",
) -> T:
    """Fetch a model instance by primary key or raise HTTP 404.

    Args:
        db: The async database session.
        model: The SQLAlchemy model class to query.
        id: The primary key value.
        error_msg: The detail message for the 404 response.

    Returns:
        The model instance.

    Raises:
        HTTPException: 404 if the object is not found.
    """
    obj = await db.get(model, id)
    if not obj:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=error_msg,
        )
    return obj


def get_or_404_sync(
    db: Session,
    model: Type[T],
    id: object,
    error_msg: str = "Resource not found",
) -> T:
    """Fetch a model instance by primary key or raise HTTP 404 (synchronous).

    Args:
        db: The synchronous database session.
        model: The SQLAlchemy model class to query.
        id: The primary key value.
        error_msg: The detail message for the 404 response.

    Returns:
        The model instance.

    Raises:
        HTTPException: 404 if the object is not found.
    """
    obj = db.get(model, id)
    if not obj:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=error_msg,
        )
    return obj
