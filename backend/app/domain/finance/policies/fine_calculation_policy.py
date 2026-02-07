"""
Fine Calculation Policies - Strategy pattern for computing fines.

Different libraries use different fine policies. This keeps the policy
logic in the domain while allowing configuration-driven selection.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from decimal import Decimal

from app.domain.shared.value_objects.base import Money
from app.domain.finance.value_objects.finance_types import FineCalculation, FineType


class FineCalculationPolicy(ABC):
    """Base interface for fine calculation strategies."""

    @abstractmethod
    def calculate(
        self,
        days_overdue: int,
        item_type: str = "",
        patron_role: str = "",
    ) -> FineCalculation:
        """Calculate the fine amount based on overdue days and item/patron context."""
        ...


class DailyRatePolicy(FineCalculationPolicy):
    """Simple daily rate: $X per day overdue, with optional cap."""

    def __init__(
        self,
        daily_rate_cents: int = 25,
        max_fine_cents: int = 2500,
        grace_period_days: int = 0,
    ) -> None:
        self.daily_rate_cents = daily_rate_cents
        self.max_fine_cents = max_fine_cents
        self.grace_period_days = grace_period_days

    def calculate(
        self,
        days_overdue: int,
        item_type: str = "",
        patron_role: str = "",
    ) -> FineCalculation:
        effective_days = max(0, days_overdue - self.grace_period_days)
        if effective_days == 0:
            return FineCalculation(
                fine_type=FineType.OVERDUE,
                amount=Money.zero(),
                days_overdue=days_overdue,
                policy_applied="daily_rate",
                grace_period_applied=True,
            )

        raw_amount = effective_days * self.daily_rate_cents
        cap_applied = raw_amount > self.max_fine_cents
        final_amount = min(raw_amount, self.max_fine_cents)

        return FineCalculation(
            fine_type=FineType.OVERDUE,
            amount=Money.from_cents(final_amount),
            days_overdue=days_overdue,
            policy_applied="daily_rate",
            grace_period_applied=self.grace_period_days > 0,
            cap_applied=cap_applied,
        )


class ProgressiveRatePolicy(FineCalculationPolicy):
    """Rate increases over time: e.g., $0.10/day first week, $0.25/day after."""

    def __init__(
        self,
        tiers: list[tuple[int, int]] | None = None,
        max_fine_cents: int = 5000,
        grace_period_days: int = 0,
    ) -> None:
        # tiers: list of (up_to_days, rate_cents_per_day)
        self.tiers = tiers or [(7, 10), (14, 25), (9999, 50)]
        self.max_fine_cents = max_fine_cents
        self.grace_period_days = grace_period_days

    def calculate(
        self,
        days_overdue: int,
        item_type: str = "",
        patron_role: str = "",
    ) -> FineCalculation:
        effective_days = max(0, days_overdue - self.grace_period_days)
        if effective_days == 0:
            return FineCalculation(
                fine_type=FineType.OVERDUE,
                amount=Money.zero(),
                days_overdue=days_overdue,
                policy_applied="progressive",
                grace_period_applied=True,
            )

        total_cents = 0
        remaining_days = effective_days
        for up_to_days, rate in self.tiers:
            applicable_days = min(remaining_days, up_to_days)
            total_cents += applicable_days * rate
            remaining_days -= applicable_days
            if remaining_days <= 0:
                break

        cap_applied = total_cents > self.max_fine_cents
        final_amount = min(total_cents, self.max_fine_cents)

        return FineCalculation(
            fine_type=FineType.OVERDUE,
            amount=Money.from_cents(final_amount),
            days_overdue=days_overdue,
            policy_applied="progressive",
            grace_period_applied=self.grace_period_days > 0,
            cap_applied=cap_applied,
        )
