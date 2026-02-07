"""
Domain events for the Circulation bounded context.

These events represent state transitions in the loan and hold lifecycles.
They are published to the event store and message bus for cross-context communication.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date, datetime

from app.domain.shared.events.base import DomainEvent, EventMetadata
from app.domain.shared.events.registry import EventRegistry


# --- Loan Events ---


@EventRegistry.register
@dataclass(frozen=True)
class ItemCheckedOut(DomainEvent):
    """A patron has checked out an item copy."""

    loan_id: str = ""
    patron_id: str = ""
    item_copy_id: str = ""
    catalog_item_id: str = ""
    checkout_date: str = ""  # ISO date
    due_date: str = ""  # ISO date
    loan_period_days: int = 0
    branch_id: str = ""

    @property
    def aggregate_type(self) -> str:
        return "Loan"

    @property
    def aggregate_id(self) -> str:
        return self.loan_id


@EventRegistry.register
@dataclass(frozen=True)
class ItemReturned(DomainEvent):
    """A checked-out item has been returned."""

    loan_id: str = ""
    patron_id: str = ""
    item_copy_id: str = ""
    catalog_item_id: str = ""
    return_date: str = ""  # ISO date
    was_overdue: bool = False
    overdue_days: int = 0
    branch_id: str = ""

    @property
    def aggregate_type(self) -> str:
        return "Loan"

    @property
    def aggregate_id(self) -> str:
        return self.loan_id


@EventRegistry.register
@dataclass(frozen=True)
class ItemRenewed(DomainEvent):
    """A loan has been renewed, extending the due date."""

    loan_id: str = ""
    patron_id: str = ""
    item_copy_id: str = ""
    previous_due_date: str = ""
    new_due_date: str = ""
    renewal_count: int = 0

    @property
    def aggregate_type(self) -> str:
        return "Loan"

    @property
    def aggregate_id(self) -> str:
        return self.loan_id


@EventRegistry.register
@dataclass(frozen=True)
class LoanBecameOverdue(DomainEvent):
    """A loan has passed its due date without return."""

    loan_id: str = ""
    patron_id: str = ""
    item_copy_id: str = ""
    catalog_item_id: str = ""
    due_date: str = ""
    days_overdue: int = 0

    @property
    def aggregate_type(self) -> str:
        return "Loan"

    @property
    def aggregate_id(self) -> str:
        return self.loan_id


@EventRegistry.register
@dataclass(frozen=True)
class LoanMarkedLost(DomainEvent):
    """An item has been declared lost (by patron or system after threshold)."""

    loan_id: str = ""
    patron_id: str = ""
    item_copy_id: str = ""
    catalog_item_id: str = ""
    lost_date: str = ""
    reason: str = ""  # "patron_reported", "system_threshold", "in_transit"
    replacement_cost_cents: int = 0

    @property
    def aggregate_type(self) -> str:
        return "Loan"

    @property
    def aggregate_id(self) -> str:
        return self.loan_id


@EventRegistry.register
@dataclass(frozen=True)
class LoanMarkedDamaged(DomainEvent):
    """An item has been returned with damage."""

    loan_id: str = ""
    patron_id: str = ""
    item_copy_id: str = ""
    damage_description: str = ""
    damage_charge_cents: int = 0

    @property
    def aggregate_type(self) -> str:
        return "Loan"

    @property
    def aggregate_id(self) -> str:
        return self.loan_id


@EventRegistry.register
@dataclass(frozen=True)
class LoanClaimsReturned(DomainEvent):
    """Patron claims they returned an item that shows as checked out."""

    loan_id: str = ""
    patron_id: str = ""
    item_copy_id: str = ""
    claim_date: str = ""
    staff_id: str = ""

    @property
    def aggregate_type(self) -> str:
        return "Loan"

    @property
    def aggregate_id(self) -> str:
        return self.loan_id


# --- Hold Events ---


@EventRegistry.register
@dataclass(frozen=True)
class HoldPlaced(DomainEvent):
    """A patron has placed a hold on a catalog item."""

    hold_id: str = ""
    patron_id: str = ""
    catalog_item_id: str = ""
    queue_position: int = 0
    placed_date: str = ""
    pickup_branch_id: str = ""

    @property
    def aggregate_type(self) -> str:
        return "HoldRequest"

    @property
    def aggregate_id(self) -> str:
        return self.hold_id


@EventRegistry.register
@dataclass(frozen=True)
class HoldReady(DomainEvent):
    """A held item is available for pickup."""

    hold_id: str = ""
    patron_id: str = ""
    catalog_item_id: str = ""
    item_copy_id: str = ""
    ready_date: str = ""
    expires_date: str = ""
    pickup_branch_id: str = ""

    @property
    def aggregate_type(self) -> str:
        return "HoldRequest"

    @property
    def aggregate_id(self) -> str:
        return self.hold_id


@EventRegistry.register
@dataclass(frozen=True)
class HoldFulfilled(DomainEvent):
    """A hold has been fulfilled — patron picked up the item."""

    hold_id: str = ""
    patron_id: str = ""
    catalog_item_id: str = ""
    loan_id: str = ""  # The resulting checkout

    @property
    def aggregate_type(self) -> str:
        return "HoldRequest"

    @property
    def aggregate_id(self) -> str:
        return self.hold_id


@EventRegistry.register
@dataclass(frozen=True)
class HoldCancelled(DomainEvent):
    """A hold was cancelled by the patron or staff."""

    hold_id: str = ""
    patron_id: str = ""
    catalog_item_id: str = ""
    cancelled_by: str = ""  # "patron", "staff", "system"
    reason: str = ""

    @property
    def aggregate_type(self) -> str:
        return "HoldRequest"

    @property
    def aggregate_id(self) -> str:
        return self.hold_id


@EventRegistry.register
@dataclass(frozen=True)
class HoldExpired(DomainEvent):
    """A ready hold expired because the patron didn't pick it up."""

    hold_id: str = ""
    patron_id: str = ""
    catalog_item_id: str = ""
    item_copy_id: str = ""
    expired_date: str = ""

    @property
    def aggregate_type(self) -> str:
        return "HoldRequest"

    @property
    def aggregate_id(self) -> str:
        return self.hold_id
