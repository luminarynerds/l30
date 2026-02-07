"""
Bridge Repositories - wrap existing SQLAlchemy models behind DDD repository interfaces.

During migration, these bridges allow the new domain layer to work while
the old database schema and models are still in use. As migration completes,
these bridges are replaced with event-sourced repository implementations.

Usage:
    # During migration, inject bridge repositories
    loan_repo = BridgeLoanRepository(session)
    service = CirculationDomainService(loan_repo, hold_repo)

    # After migration, switch to event-sourced
    loan_repo = EventSourcedLoanRepository(event_store, session)
"""

from __future__ import annotations

import logging
from datetime import date
from typing import Any

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.circulation.aggregates import Loan, HoldRequest
from app.domain.circulation.repositories import LoanRepository, HoldRepository
from app.domain.circulation.value_objects import LoanStatus, HoldStatus
from app.domain.circulation.events import ItemCheckedOut
from app.domain.shared.events.base import DomainEvent, EventMetadata

logger = logging.getLogger(__name__)


class BridgeLoanRepository(LoanRepository):
    """
    Bridge implementation that reads/writes through the existing Checkout model
    while presenting the new Loan aggregate interface.

    This allows the CirculationDomainService to work with the existing database
    schema during the migration period.
    """

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_by_id(self, aggregate_id: str) -> Loan | None:
        """
        Load a Loan aggregate from the existing checkout table.
        Translates the SQLAlchemy model into a domain aggregate.
        """
        from app.models.circulation import Checkout

        result = await self._session.execute(
            select(Checkout).where(Checkout.id == int(aggregate_id))
        )
        checkout = result.scalar_one_or_none()
        if checkout is None:
            return None

        return self._to_aggregate(checkout)

    async def save(self, aggregate: Loan) -> None:
        """
        Save a Loan aggregate by writing to the existing checkout table.
        Translates domain events into model mutations.
        """
        from app.models.circulation import Checkout, CheckoutStatus

        # Map domain status to legacy enum
        status_map = {
            LoanStatus.ACTIVE: CheckoutStatus.active,
            LoanStatus.RETURNED: CheckoutStatus.returned,
            LoanStatus.OVERDUE: CheckoutStatus.overdue,
            LoanStatus.LOST: CheckoutStatus.lost,
            LoanStatus.CLAIMS_RETURNED: CheckoutStatus.claims_returned,
            LoanStatus.DAMAGED: CheckoutStatus.damaged,
            LoanStatus.RETURNED_DAMAGED: CheckoutStatus.returned_damaged,
        }

        result = await self._session.execute(
            select(Checkout).where(Checkout.id == int(aggregate.id))
        )
        checkout = result.scalar_one_or_none()

        if checkout is None:
            # New checkout - create from aggregate state
            checkout = Checkout(
                user_id=int(aggregate.patron_id),
                item_copy_id=int(aggregate.item_copy_id),
                status=status_map.get(aggregate.status, CheckoutStatus.active),
                due_date=date.fromisoformat(aggregate.due_date) if aggregate.due_date else None,
                renewal_count=aggregate.renewal_count,
            )
            self._session.add(checkout)
        else:
            # Update existing checkout
            checkout.status = status_map.get(aggregate.status, checkout.status)
            if aggregate.due_date:
                checkout.due_date = date.fromisoformat(aggregate.due_date)
            checkout.renewal_count = aggregate.renewal_count
            if aggregate.return_date:
                checkout.returned_at = date.fromisoformat(aggregate.return_date)

        aggregate.clear_events()

    async def get_events(self, aggregate_id: str) -> list:
        """Bridge doesn't use event sourcing — return empty list."""
        return []

    async def append_events(
        self, aggregate_id: str, events: list, expected_version: int
    ) -> None:
        """Bridge doesn't use event sourcing — no-op."""
        pass

    async def find_active_by_patron(self, patron_id: str) -> list[Loan]:
        from app.models.circulation import Checkout, CheckoutStatus

        result = await self._session.execute(
            select(Checkout).where(
                Checkout.user_id == int(patron_id),
                Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
            )
        )
        return [self._to_aggregate(c) for c in result.scalars().all()]

    async def find_overdue(self, limit: int = 100) -> list[Loan]:
        from app.models.circulation import Checkout, CheckoutStatus

        result = await self._session.execute(
            select(Checkout)
            .where(Checkout.status == CheckoutStatus.overdue)
            .limit(limit)
        )
        return [self._to_aggregate(c) for c in result.scalars().all()]

    async def find_by_item_copy(self, item_copy_id: str) -> Loan | None:
        from app.models.circulation import Checkout, CheckoutStatus

        result = await self._session.execute(
            select(Checkout).where(
                Checkout.item_copy_id == int(item_copy_id),
                Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
            )
        )
        checkout = result.scalar_one_or_none()
        return self._to_aggregate(checkout) if checkout else None

    async def count_active_by_patron(self, patron_id: str) -> int:
        from app.models.circulation import Checkout, CheckoutStatus

        result = await self._session.execute(
            select(func.count(Checkout.id)).where(
                Checkout.user_id == int(patron_id),
                Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
            )
        )
        return result.scalar() or 0

    def _to_aggregate(self, checkout: Any) -> Loan:
        """Translate a legacy Checkout model to a Loan aggregate."""
        loan = Loan()
        loan._id = str(checkout.id)
        loan.patron_id = str(checkout.user_id)
        loan.item_copy_id = str(checkout.item_copy_id)
        loan.catalog_item_id = str(getattr(checkout, "catalog_item_id", ""))
        loan.due_date = checkout.due_date.isoformat() if checkout.due_date else ""
        loan.renewal_count = checkout.renewal_count or 0
        loan.checkout_date = (
            checkout.created_at.date().isoformat()
            if hasattr(checkout, "created_at") and checkout.created_at
            else ""
        )

        # Map legacy status to domain status
        status_str = str(checkout.status.value) if hasattr(checkout.status, "value") else str(checkout.status)
        status_map = {
            "active": LoanStatus.ACTIVE,
            "returned": LoanStatus.RETURNED,
            "overdue": LoanStatus.OVERDUE,
            "lost": LoanStatus.LOST,
            "claims_returned": LoanStatus.CLAIMS_RETURNED,
            "damaged": LoanStatus.DAMAGED,
            "returned_damaged": LoanStatus.RETURNED_DAMAGED,
        }
        loan.status = status_map.get(status_str, LoanStatus.ACTIVE)
        return loan


class BridgeHoldRepository(HoldRepository):
    """
    Bridge implementation that reads/writes through the existing Hold model
    while presenting the new HoldRequest aggregate interface.
    """

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_by_id(self, aggregate_id: str) -> HoldRequest | None:
        from app.models.circulation import Hold

        result = await self._session.execute(
            select(Hold).where(Hold.id == int(aggregate_id))
        )
        hold = result.scalar_one_or_none()
        if hold is None:
            return None
        return self._to_aggregate(hold)

    async def save(self, aggregate: HoldRequest) -> None:
        from app.models.circulation import Hold, HoldStatus as LegacyHoldStatus

        status_map = {
            HoldStatus.PENDING: LegacyHoldStatus.pending,
            HoldStatus.READY: LegacyHoldStatus.ready,
            HoldStatus.FULFILLED: LegacyHoldStatus.fulfilled,
            HoldStatus.CANCELLED: LegacyHoldStatus.cancelled,
            HoldStatus.EXPIRED: LegacyHoldStatus.expired,
        }

        result = await self._session.execute(
            select(Hold).where(Hold.id == int(aggregate.id))
        )
        hold = result.scalar_one_or_none()

        if hold is None:
            hold = Hold(
                user_id=int(aggregate.patron_id),
                catalog_item_id=int(aggregate.catalog_item_id),
                status=status_map.get(aggregate.status, LegacyHoldStatus.pending),
                position=aggregate.queue_position,
            )
            self._session.add(hold)
        else:
            hold.status = status_map.get(aggregate.status, hold.status)
            hold.position = aggregate.queue_position

        aggregate.clear_events()

    async def get_events(self, aggregate_id: str) -> list:
        return []

    async def append_events(
        self, aggregate_id: str, events: list, expected_version: int
    ) -> None:
        pass

    async def find_active_by_patron(self, patron_id: str) -> list[HoldRequest]:
        from app.models.circulation import Hold, HoldStatus as LegacyHoldStatus

        result = await self._session.execute(
            select(Hold).where(
                Hold.user_id == int(patron_id),
                Hold.status.in_([LegacyHoldStatus.pending, LegacyHoldStatus.ready]),
            )
        )
        return [self._to_aggregate(h) for h in result.scalars().all()]

    async def find_by_catalog_item(
        self, catalog_item_id: str, status: HoldStatus | None = None
    ) -> list[HoldRequest]:
        from app.models.circulation import Hold, HoldStatus as LegacyHoldStatus

        query = select(Hold).where(
            Hold.catalog_item_id == int(catalog_item_id)
        )
        if status is not None:
            status_map = {
                HoldStatus.PENDING: LegacyHoldStatus.pending,
                HoldStatus.READY: LegacyHoldStatus.ready,
                HoldStatus.FULFILLED: LegacyHoldStatus.fulfilled,
                HoldStatus.CANCELLED: LegacyHoldStatus.cancelled,
                HoldStatus.EXPIRED: LegacyHoldStatus.expired,
            }
            query = query.where(Hold.status == status_map.get(status))
        result = await self._session.execute(query)
        return [self._to_aggregate(h) for h in result.scalars().all()]

    async def find_expired_ready(self) -> list[HoldRequest]:
        from app.models.circulation import Hold, HoldStatus as LegacyHoldStatus
        from datetime import datetime, timezone

        result = await self._session.execute(
            select(Hold).where(
                Hold.status == LegacyHoldStatus.ready,
                Hold.expires_at < datetime.now(timezone.utc),
            )
        )
        return [self._to_aggregate(h) for h in result.scalars().all()]

    async def count_active_by_patron(self, patron_id: str) -> int:
        from app.models.circulation import Hold, HoldStatus as LegacyHoldStatus

        result = await self._session.execute(
            select(func.count(Hold.id)).where(
                Hold.user_id == int(patron_id),
                Hold.status.in_([LegacyHoldStatus.pending, LegacyHoldStatus.ready]),
            )
        )
        return result.scalar() or 0

    async def get_next_queue_position(self, catalog_item_id: str) -> int:
        from app.models.circulation import Hold

        result = await self._session.execute(
            select(func.max(Hold.position)).where(
                Hold.catalog_item_id == int(catalog_item_id)
            )
        )
        max_pos = result.scalar()
        return (max_pos or 0) + 1

    def _to_aggregate(self, hold: Any) -> HoldRequest:
        """Translate a legacy Hold model to a HoldRequest aggregate."""
        hr = HoldRequest()
        hr._id = str(hold.id)
        hr.patron_id = str(hold.user_id)
        hr.catalog_item_id = str(hold.catalog_item_id)
        hr.queue_position = hold.position or 0
        hr.pickup_branch_id = str(getattr(hold, "pickup_branch_id", "") or "")

        status_str = str(hold.status.value) if hasattr(hold.status, "value") else str(hold.status)
        status_map = {
            "pending": HoldStatus.PENDING,
            "ready": HoldStatus.READY,
            "fulfilled": HoldStatus.FULFILLED,
            "cancelled": HoldStatus.CANCELLED,
            "expired": HoldStatus.EXPIRED,
        }
        hr.status = status_map.get(status_str, HoldStatus.PENDING)
        return hr
