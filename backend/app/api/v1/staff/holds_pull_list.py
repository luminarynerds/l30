# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Holds pull list endpoint -- shelf-order sorted list for shelvers."""
from app.core.logging import get_logger

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload

from ....core.database import get_db
from ....models.catalog import CatalogItem
from ....models.circulation import Hold, HoldStatus
from ....models.multi_branch import Branch
from ....models.user import User
from ..dependencies import require_staff

router = APIRouter(prefix="/staff/holds", tags=["staff-holds"])
logger = get_logger(__name__)

class PullListItem(BaseModel):
    id: int
    title: str
    author: str | None = None
    call_number: str | None = None
    patron_initials: str
    expires_at: str | None = None
    pickup_location: str | None = None


def _initials(first_name: str | None, last_name: str | None) -> str:
    parts = []
    if first_name:
        parts.append(first_name[0].upper() + ".")
    if last_name:
        parts.append(last_name[0].upper() + ".")
    return "".join(parts) or "?"

@router.get("/pull-list", response_model=list[PullListItem])
async def get_holds_pull_list(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Return pending holds sorted by call number for shelf pulling."""
    try:
        result = await db.execute(
            select(Hold)
            .where(Hold.status == HoldStatus.pending)
            .options(
                joinedload(Hold.item),
                joinedload(Hold.user),
                joinedload(Hold.pickup_location),
            )
            .join(Hold.item)
            .order_by(CatalogItem.call_number.asc().nullslast())
        )
        holds = result.unique().scalars().all()

        items = []
        for h in holds:
            item: CatalogItem = h.item
            patron: User = h.user
            branch: Branch | None = h.pickup_location
            items.append(
                PullListItem(
                    id=h.id,
                    title=item.title,
                    author=item.author,
                    call_number=item.call_number,
                    patron_initials=_initials(patron.first_name, patron.last_name),
                    expires_at=h.expires_at.isoformat() if h.expires_at else None,
                    pickup_location=branch.name if branch else None,
                )
            )

        return items
    except Exception:
        logger.exception("Failed to fetch holds pull list")
        raise
