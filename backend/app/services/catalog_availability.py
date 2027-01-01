# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Copy counts shared by public catalog details, branch lists and search cards."""

from dataclasses import dataclass

from sqlalchemy import case, func, literal, or_, select
from sqlalchemy.sql import Select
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


def copy_availability(ids: list[int] | Select) -> Select:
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
    reserved = func.coalesce(holds.c.reserved, 0)
    free = copies.c.usable - func.coalesce(loans.c.borrowed, 0) - reserved
    circulating = CatalogItem.status.in_((ItemStatus.available, ItemStatus.checked_out))

    # Preserve explicit catalog restrictions. Bind every case arm as the
    # database enum so PostgreSQL can compare it with the stored status.
    def state(value: ItemStatus):
        return literal(value, type_=CatalogItem.status.type)

    held = CatalogItem.status == ItemStatus.on_hold
    effective = case(
        (~(circulating | held), CatalogItem.status),
        # A reservation cannot make a damaged or withdrawn copy usable.
        ((copies.c.usable == 0) & (copies.c.damaged > 0), state(ItemStatus.damaged)),
        (copies.c.usable == 0, state(ItemStatus.withdrawn)),
        (held, state(ItemStatus.on_hold)),
        (free > 0, state(ItemStatus.available)),
        (reserved > 0, state(ItemStatus.on_hold)),
        else_=state(ItemStatus.checked_out),
    )
    return (
        select(
            copies.c.item_id,
            copies.c.total,
            free.label("free"),
            reserved.label("reserved"),
            case((circulating & (free > 0), free), else_=0).label("available"),
            func.coalesce(loans.c.on_loan, 0).label("on_loan"),
            effective.label("status"),
            (reserved + func.coalesce(loans.c.unbound, 0)).label("unassigned"),
        )
        .join_from(copies, CatalogItem, CatalogItem.id == copies.c.item_id)
        .outerjoin(loans, loans.c.item_id == copies.c.item_id)
        .outerjoin(holds, holds.c.item_id == copies.c.item_id)
    )


async def load_copy_counts(db: AsyncSession, ids: list[int]) -> dict[int, CopyCounts]:
    if not ids:
        return {}
    return {
        row.item_id: CopyCounts(
            total=row.total,
            available=row.available,
            on_loan=row.on_loan,
            status=row.status,
            unassigned=row.unassigned,
        )
        for row in await db.execute(copy_availability(ids))
    }
