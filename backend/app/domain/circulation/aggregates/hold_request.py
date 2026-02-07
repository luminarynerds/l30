"""
HoldRequest Aggregate Root - manages the lifecycle of a hold on an item.

A hold goes through these stages:
  Placed (pending) → Ready (item available for pickup) → Fulfilled (checked out)
                   → Cancelled (by patron/staff/system)
                   → Expired (not picked up in time)
"""

from __future__ import annotations

from datetime import date

from app.domain.shared.events.base import DomainEvent
from app.domain.shared.interfaces.aggregate import AggregateRoot
from app.domain.circulation.events import (
    HoldPlaced,
    HoldReady,
    HoldFulfilled,
    HoldCancelled,
    HoldExpired,
)
from app.domain.circulation.value_objects import HoldStatus


class HoldRequest(AggregateRoot):
    """
    Aggregate root for hold request lifecycle.

    Invariants:
    - A hold can only become ready if currently pending
    - A hold can only be fulfilled if currently ready
    - A cancelled or expired hold cannot be reactivated
    - Only one active hold per patron per catalog item
    """

    def __init__(self) -> None:
        super().__init__()
        self.patron_id: str = ""
        self.catalog_item_id: str = ""
        self.item_copy_id: str | None = None
        self.status: HoldStatus = HoldStatus.PENDING
        self.queue_position: int = 0
        self.placed_date: str = ""
        self.ready_date: str | None = None
        self.expires_date: str | None = None
        self.pickup_branch_id: str = ""
        self.resulting_loan_id: str | None = None

    # --- Commands ---

    def place(
        self,
        hold_id: str,
        patron_id: str,
        catalog_item_id: str,
        queue_position: int,
        placed_date: date,
        pickup_branch_id: str = "",
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """Place a new hold request."""
        self._apply(
            HoldPlaced(
                hold_id=hold_id,
                patron_id=patron_id,
                catalog_item_id=catalog_item_id,
                queue_position=queue_position,
                placed_date=placed_date.isoformat(),
                pickup_branch_id=pickup_branch_id,
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )

    def mark_ready(
        self,
        item_copy_id: str,
        ready_date: date,
        expires_date: date,
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """Mark the hold as ready for pickup."""
        if self.status != HoldStatus.PENDING:
            raise ValueError(
                f"Cannot mark hold {self._id} as ready: status is {self.status}"
            )

        self._apply(
            HoldReady(
                hold_id=self._id,
                patron_id=self.patron_id,
                catalog_item_id=self.catalog_item_id,
                item_copy_id=item_copy_id,
                ready_date=ready_date.isoformat(),
                expires_date=expires_date.isoformat(),
                pickup_branch_id=self.pickup_branch_id,
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )

    def fulfill(
        self,
        loan_id: str,
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """Fulfill the hold when the patron checks out the item."""
        if self.status != HoldStatus.READY:
            raise ValueError(
                f"Cannot fulfill hold {self._id}: status is {self.status}"
            )

        self._apply(
            HoldFulfilled(
                hold_id=self._id,
                patron_id=self.patron_id,
                catalog_item_id=self.catalog_item_id,
                loan_id=loan_id,
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )

    def cancel(
        self,
        cancelled_by: str,
        reason: str = "",
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """Cancel the hold."""
        if self.status in (HoldStatus.FULFILLED, HoldStatus.CANCELLED, HoldStatus.EXPIRED):
            raise ValueError(
                f"Cannot cancel hold {self._id}: status is {self.status}"
            )

        self._apply(
            HoldCancelled(
                hold_id=self._id,
                patron_id=self.patron_id,
                catalog_item_id=self.catalog_item_id,
                cancelled_by=cancelled_by,
                reason=reason,
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )

    def expire(
        self,
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """Expire the hold (patron didn't pick up in time)."""
        if self.status != HoldStatus.READY:
            raise ValueError(
                f"Cannot expire hold {self._id}: status is {self.status}"
            )

        self._apply(
            HoldExpired(
                hold_id=self._id,
                patron_id=self.patron_id,
                catalog_item_id=self.catalog_item_id,
                item_copy_id=self.item_copy_id or "",
                expired_date=date.today().isoformat(),
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )

    # --- Event Application ---

    def _when(self, event: DomainEvent) -> None:
        if isinstance(event, HoldPlaced):
            self._id = event.hold_id
            self.patron_id = event.patron_id
            self.catalog_item_id = event.catalog_item_id
            self.queue_position = event.queue_position
            self.placed_date = event.placed_date
            self.pickup_branch_id = event.pickup_branch_id
            self.status = HoldStatus.PENDING
        elif isinstance(event, HoldReady):
            self.item_copy_id = event.item_copy_id
            self.ready_date = event.ready_date
            self.expires_date = event.expires_date
            self.status = HoldStatus.READY
        elif isinstance(event, HoldFulfilled):
            self.resulting_loan_id = event.loan_id
            self.status = HoldStatus.FULFILLED
        elif isinstance(event, HoldCancelled):
            self.status = HoldStatus.CANCELLED
        elif isinstance(event, HoldExpired):
            self.status = HoldStatus.EXPIRED
