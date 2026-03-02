"""
Value objects for the Finance bounded context.
"""

from __future__ import annotations

import enum
from dataclasses import dataclass
from decimal import Decimal

from app.domain.shared.value_objects.base import ValueObject, Money


class FineStatus(str, enum.Enum):
    UNPAID = "unpaid"
    PARTIAL = "partial"
    PAID = "paid"
    WAIVED = "waived"
    IN_COLLECTIONS = "in_collections"


class FineType(str, enum.Enum):
    OVERDUE = "overdue"
    LOST_ITEM = "lost_item"
    DAMAGED_ITEM = "damaged_item"
    PROCESSING_FEE = "processing_fee"
    OTHER = "other"


class FinePolicyType(str, enum.Enum):
    DAILY_RATE = "daily_rate"
    PROGRESSIVE = "progressive"
    TIERED = "tiered"
    MAXIMUM_CAP = "maximum_cap"


# Re-export canonical PaymentMethod from models to avoid duplicate enums.
# Supports both .cash and .CASH access via aliases.
from app.models.fine import PaymentMethod  # noqa: F401


@dataclass(frozen=True)
class FineCalculation(ValueObject):
    """Result of a fine policy calculation."""

    fine_type: FineType
    amount: Money
    days_overdue: int = 0
    policy_applied: str = ""
    grace_period_applied: bool = False
    cap_applied: bool = False
