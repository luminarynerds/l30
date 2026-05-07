# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Board records retention service -- legal hold checks and disposition logging."""

from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.board.retention import BoardLegalHold


async def is_under_legal_hold(
    entity_type: str, entity_id: int, db: AsyncSession
) -> bool:
    """Check if a board record is under any active legal hold."""
    query = select(BoardLegalHold).where(
        and_(
            BoardLegalHold.is_active == True,
            (
                (BoardLegalHold.entity_type == entity_type)
                & (
                    (BoardLegalHold.entity_id == entity_id)
                    | (BoardLegalHold.entity_id.is_(None))
                )
            )
            | (BoardLegalHold.entity_type.is_(None)),
        )
    )
    result = await db.execute(query)
    return result.scalar_one_or_none() is not None
