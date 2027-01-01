# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Copy counts shared by public catalog details, branch lists and search cards."""

from dataclasses import dataclass

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.catalog import CatalogItem, ItemStatus
from ..models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ..models.inventory import ItemCondition, ItemCopy

UNUSABLE = (ItemCondition.WITHDRAWN, ItemCondition.DAMAGED)
ACTIVE_LOANS = (CheckoutStatus.active, CheckoutStatus.overdue)


@dataclass(frozen=True)
class CopyCounts:
    total: int
    available: int
    on_loan: int
    status: ItemStatus
    unassigned: int


async def load_copy_counts(db: AsyncSession, ids: list[int]) -> dict[int, CopyCounts]:
    """Count physical copies, active loans and ready holds independently.

    A title-only loan uses one copy without identifying its barcode. A loan
    linked to a damaged or withdrawn copy must not subtract a second copy.
    """
    usable = ItemCopy.condition.notin_(UNUSABLE)
    copies = (
        select(
            ItemCopy.catalog_item_id.label("item_id"),
            func.count().label("total"),
            func.count().filter(usable).label("usable"),
            func.count().filter(ItemCopy.condition == ItemCondition.DAMAGED).label("damaged"),
        )
        .where(ItemCopy.catalog_item_id.in_(ids))
        .group_by(ItemCopy.catalog_item_id)
        .subquery()
    )
    loans = (
        select(
            Checkout.item_id,
            func.count().label("on_loan"),
            func.count().filter(or_(ItemCopy.id.is_(None), usable)).label("borrowed"),
            func.count().filter(ItemCopy.id.is_(None)).label("unbound"),
        )
        .outerjoin(ItemCopy, Checkout.item_copy_id == ItemCopy.id)
        .where(Checkout.item_id.in_(ids), Checkout.status.in_(ACTIVE_LOANS))
        .group_by(Checkout.item_id)
        .subquery()
    )
    holds = (
        select(Hold.item_id, func.count().label("reserved"))
        .where(Hold.item_id.in_(ids), Hold.status == HoldStatus.ready)
        .group_by(Hold.item_id)
        .subquery()
    )
    query = (
        select(
            copies,
            CatalogItem.status,
            loans.c.on_loan,
            loans.c.borrowed,
            loans.c.unbound,
            holds.c.reserved,
        )
        .join_from(copies, CatalogItem, CatalogItem.id == copies.c.item_id)
        .outerjoin(loans, loans.c.item_id == copies.c.item_id)
        .outerjoin(holds, holds.c.item_id == copies.c.item_id)
    )
    result = {}
    for row in await db.execute(query):
        status = row.status
        available = 0
        reserved = row.reserved or 0
        if status in (ItemStatus.available, ItemStatus.checked_out):
            available = max(0, row.usable - (row.borrowed or 0) - reserved)
            if available:
                status = ItemStatus.available
            elif reserved:
                status = ItemStatus.on_hold
            elif not row.usable:
                status = ItemStatus.damaged if row.damaged else ItemStatus.withdrawn
            else:
                status = ItemStatus.checked_out
        result[row.item_id] = CopyCounts(
            total=row.total,
            available=available,
            on_loan=row.on_loan or 0,
            status=status,
            unassigned=reserved + (row.unbound or 0),
        )
    return result
