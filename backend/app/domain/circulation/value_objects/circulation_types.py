"""
Value objects for the Circulation bounded context.
"""

from __future__ import annotations

import enum
from dataclasses import dataclass
from datetime import date, timedelta

from app.domain.shared.value_objects.base import ValueObject


class LoanStatus(str, enum.Enum):
    ACTIVE = "active"
    RETURNED = "returned"
    OVERDUE = "overdue"
    LOST = "lost"
    LOST_BY_PATRON = "lost_by_patron"
    LOST_IN_TRANSIT = "lost_in_transit"
    CLAIMS_RETURNED = "claims_returned"
    DAMAGED = "damaged"
    RETURNED_DAMAGED = "returned_damaged"


class HoldStatus(str, enum.Enum):
    PENDING = "pending"
    READY = "ready"
    FULFILLED = "fulfilled"
    CANCELLED = "cancelled"
    EXPIRED = "expired"


@dataclass(frozen=True)
class LoanPeriod(ValueObject):
    """How long a patron can keep an item, based on role and item type."""

    days: int
    renewable: bool = True
    max_renewals: int = 3
    grace_period_days: int = 0

    @property
    def duration(self) -> timedelta:
        return timedelta(days=self.days)

    def due_date_from(self, checkout_date: date) -> date:
        return checkout_date + self.duration


@dataclass(frozen=True)
class RenewalPolicy(ValueObject):
    """Rules for renewing a loan."""

    max_renewals: int = 3
    extension_days: int = 14
    blocked_if_holds_exist: bool = True
    blocked_if_overdue: bool = True


@dataclass(frozen=True)
class PatronCheckoutLimits(ValueObject):
    """Per-patron limits on active checkouts and holds."""

    max_checkouts: int = 50
    max_holds: int = 15
    max_overdue_before_block: int = 5
    fine_block_threshold_cents: int = 1000  # $10.00
