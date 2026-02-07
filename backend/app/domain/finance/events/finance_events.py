"""
Domain events for the Finance bounded context.
"""

from __future__ import annotations

from dataclasses import dataclass

from app.domain.shared.events.base import DomainEvent, EventMetadata
from app.domain.shared.events.registry import EventRegistry


@EventRegistry.register
@dataclass(frozen=True)
class FineAssessed(DomainEvent):
    """A fine has been assessed against a patron's account."""

    fine_id: str = ""
    patron_id: str = ""
    loan_id: str = ""
    fine_type: str = ""  # FineType value
    amount_cents: int = 0
    reason: str = ""
    days_overdue: int = 0
    policy_applied: str = ""

    @property
    def aggregate_type(self) -> str:
        return "PatronAccount"

    @property
    def aggregate_id(self) -> str:
        return self.patron_id


@EventRegistry.register
@dataclass(frozen=True)
class FineWaived(DomainEvent):
    """A fine has been waived by staff."""

    fine_id: str = ""
    patron_id: str = ""
    amount_cents: int = 0
    waived_by: str = ""
    reason: str = ""

    @property
    def aggregate_type(self) -> str:
        return "PatronAccount"

    @property
    def aggregate_id(self) -> str:
        return self.patron_id


@EventRegistry.register
@dataclass(frozen=True)
class PaymentRecorded(DomainEvent):
    """A payment has been made toward a fine."""

    payment_id: str = ""
    fine_id: str = ""
    patron_id: str = ""
    amount_cents: int = 0
    payment_method: str = ""
    receipt_number: str = ""

    @property
    def aggregate_type(self) -> str:
        return "PatronAccount"

    @property
    def aggregate_id(self) -> str:
        return self.patron_id


@EventRegistry.register
@dataclass(frozen=True)
class FinePaidInFull(DomainEvent):
    """A fine has been fully paid off."""

    fine_id: str = ""
    patron_id: str = ""
    total_paid_cents: int = 0

    @property
    def aggregate_type(self) -> str:
        return "PatronAccount"

    @property
    def aggregate_id(self) -> str:
        return self.patron_id


@EventRegistry.register
@dataclass(frozen=True)
class ReplacementCostCharged(DomainEvent):
    """Replacement cost charged for a lost item."""

    fine_id: str = ""
    patron_id: str = ""
    loan_id: str = ""
    item_copy_id: str = ""
    amount_cents: int = 0
    processing_fee_cents: int = 0

    @property
    def aggregate_type(self) -> str:
        return "PatronAccount"

    @property
    def aggregate_id(self) -> str:
        return self.patron_id


@EventRegistry.register
@dataclass(frozen=True)
class DamageChargeAssessed(DomainEvent):
    """Charge assessed for item damage."""

    fine_id: str = ""
    patron_id: str = ""
    loan_id: str = ""
    item_copy_id: str = ""
    amount_cents: int = 0
    damage_description: str = ""

    @property
    def aggregate_type(self) -> str:
        return "PatronAccount"

    @property
    def aggregate_id(self) -> str:
        return self.patron_id


@EventRegistry.register
@dataclass(frozen=True)
class PatronAccountBlocked(DomainEvent):
    """A patron's checkout privileges have been blocked due to outstanding fines."""

    patron_id: str = ""
    total_owed_cents: int = 0
    block_threshold_cents: int = 0
    reason: str = ""

    @property
    def aggregate_type(self) -> str:
        return "PatronAccount"

    @property
    def aggregate_id(self) -> str:
        return self.patron_id


@EventRegistry.register
@dataclass(frozen=True)
class PatronAccountUnblocked(DomainEvent):
    """A patron's account has been unblocked after paying down fines."""

    patron_id: str = ""
    remaining_balance_cents: int = 0

    @property
    def aggregate_type(self) -> str:
        return "PatronAccount"

    @property
    def aggregate_id(self) -> str:
        return self.patron_id


@EventRegistry.register
@dataclass(frozen=True)
class PaymentPlanCreated(DomainEvent):
    """A payment plan has been created for a patron with large outstanding balance."""

    plan_id: str = ""
    patron_id: str = ""
    total_amount_cents: int = 0
    installment_count: int = 0
    installment_amount_cents: int = 0
    frequency: str = ""  # weekly, biweekly, monthly

    @property
    def aggregate_type(self) -> str:
        return "PatronAccount"

    @property
    def aggregate_id(self) -> str:
        return self.patron_id


@EventRegistry.register
@dataclass(frozen=True)
class PaymentPlanCompleted(DomainEvent):
    """All installments of a payment plan have been paid."""

    plan_id: str = ""
    patron_id: str = ""
    total_paid_cents: int = 0

    @property
    def aggregate_type(self) -> str:
        return "PatronAccount"

    @property
    def aggregate_id(self) -> str:
        return self.patron_id
