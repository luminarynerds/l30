"""Fine Policy Configuration System

This module provides a comprehensive fine policy system for the library,
allowing configuration of fine amounts, grace periods, maximum fines, and
special handling for different user categories.

Key features:
- Configurable fine rates (daily, weekly, tiered)
- Grace periods for overdue items
- Maximum fine caps per user
- Special policies for children (reading minutes)
- Item-specific fine multipliers (reference materials, equipment)
- Bulk operation and batch processing support
"""

from decimal import Decimal
from dataclasses import dataclass
from enum import Enum
from datetime import timedelta
from typing import Optional


class FineCalculationMethod(str, Enum):
    """Method for calculating fines."""
    flat_daily = "flat_daily"  # Fixed amount per day
    tiered = "tiered"  # Different rates after N days
    weekly = "weekly"  # Fixed amount per week
    diminishing = "diminishing"  # Rate decreases over time


class ItemCategory(str, Enum):
    """Item categories with optional fine multipliers."""
    regular = "regular"  # Standard books, media (1.0x)
    reference = "reference"  # Reference materials (2.0x)
    equipment = "equipment"  # Equipment, tech (3.0x)
    dvd = "dvd"  # Movies (1.5x)
    ebook = "ebook"  # No physical overdue (0x)


@dataclass
class FineTierConfig:
    """Configuration for a fine tier (used in tiered calculation method)."""
    days_threshold: int  # Fine applies starting at this day
    daily_rate: Decimal  # Rate per day in this tier
    description: str  # Human-readable description


@dataclass
class FinePolicy:
    """Comprehensive fine policy configuration.

    This dataclass encapsulates all fine policy settings for the library.
    It can be created from database configuration or used as defaults.
    """

    # Basic configuration
    calculation_method: FineCalculationMethod = FineCalculationMethod.flat_daily
    base_daily_rate: Decimal = Decimal("0.25")  # Default per-day fine

    # Grace period (before fines accrue)
    grace_hours: int = 0  # No grace by default
    grace_days: int = 0  # Alternative: whole day grace

    # Weekly option (if calculation_method is weekly)
    weekly_rate: Optional[Decimal] = None

    # Tiered configuration (if calculation_method is tiered)
    tiers: list[FineTierConfig] = None

    # Maximum fine constraints
    max_fine_per_item: Optional[Decimal] = None  # Max per checkout
    max_fine_per_day: Optional[Decimal] = None  # Max total per day system-wide
    max_daily_accumulation: Optional[Decimal] = None  # Max per item per day
    max_fine_per_user: Optional[Decimal] = None  # Max total owed by user

    # Item category multipliers
    item_category_multipliers: dict[ItemCategory, Decimal] = None

    # Special handling
    weekend_free: bool = False  # Don't charge fines on weekends
    holiday_free: bool = False  # Don't charge fines on holidays

    # Reading minutes alternative (for children)
    use_reading_minutes: bool = False
    minutes_per_day_overdue: int = 10
    max_reading_minutes_owed: int = 60

    # User exemptions
    fine_exempt_roles: list[str] = None  # Roles that don't accrue fines

    # Notification thresholds
    notify_after_days_overdue: int = 1
    notify_again_after_days: int = 3  # Re-notify if still overdue

    # Waiver configuration
    waive_under_cents: int = 5  # Auto-waive fines under this amount
    waive_first_offense: bool = False  # First overdue waived per user

    def __post_init__(self):
        """Initialize default values for mutable fields."""
        if self.tiers is None:
            self.tiers = []
        if self.item_category_multipliers is None:
            self.item_category_multipliers = {
                ItemCategory.regular: Decimal("1.0"),
                ItemCategory.reference: Decimal("2.0"),
                ItemCategory.equipment: Decimal("3.0"),
                ItemCategory.dvd: Decimal("1.5"),
                ItemCategory.ebook: Decimal("0.0"),
            }
        if self.fine_exempt_roles is None:
            self.fine_exempt_roles = []

    def get_grace_period_timedelta(self) -> timedelta:
        """Get grace period as timedelta."""
        if self.grace_days > 0:
            return timedelta(days=self.grace_days)
        return timedelta(hours=self.grace_hours)

    def get_item_multiplier(self, category: ItemCategory) -> Decimal:
        """Get fine multiplier for an item category."""
        return self.item_category_multipliers.get(category, Decimal("1.0"))

    def validate(self) -> list[str]:
        """Validate policy configuration.

        Returns:
            List of validation errors (empty if valid)
        """
        errors = []

        if self.base_daily_rate < Decimal("0"):
            errors.append("base_daily_rate must be non-negative")

        if self.grace_hours < 0:
            errors.append("grace_hours must be non-negative")

        if self.grace_days < 0:
            errors.append("grace_days must be non-negative")

        if self.calculation_method == FineCalculationMethod.tiered and not self.tiers:
            errors.append("tiers must be configured for tiered calculation method")

        if self.calculation_method == FineCalculationMethod.weekly and not self.weekly_rate:
            errors.append("weekly_rate must be set for weekly calculation method")

        if self.max_fine_per_item and self.max_fine_per_item < Decimal("0"):
            errors.append("max_fine_per_item must be non-negative")

        if self.max_fine_per_user and self.max_fine_per_user < Decimal("0"):
            errors.append("max_fine_per_user must be non-negative")

        if any(m < Decimal("0") for m in self.item_category_multipliers.values()):
            errors.append("item_category_multipliers must be non-negative")

        return errors


# Default library fine policy
DEFAULT_FINE_POLICY = FinePolicy(
    calculation_method=FineCalculationMethod.flat_daily,
    base_daily_rate=Decimal("0.25"),
    grace_hours=0,
    max_fine_per_item=Decimal("10.00"),
    max_fine_per_user=Decimal("25.00"),
    notify_after_days_overdue=1,
    notify_again_after_days=3,
    waive_under_cents=5,
)

# Children/youth policy with reading minutes
CHILDREN_FINE_POLICY = FinePolicy(
    use_reading_minutes=True,
    minutes_per_day_overdue=10,
    max_reading_minutes_owed=60,
    base_daily_rate=Decimal("0.00"),  # No monetary fine
    notify_after_days_overdue=2,
)

# Tiered policy (escalating fines)
TIERED_FINE_POLICY = FinePolicy(
    calculation_method=FineCalculationMethod.tiered,
    tiers=[
        FineTierConfig(days_threshold=0, daily_rate=Decimal("0.25"), description="Days 1-7: $0.25/day"),
        FineTierConfig(days_threshold=7, daily_rate=Decimal("0.50"), description="Days 8-14: $0.50/day"),
        FineTierConfig(days_threshold=14, daily_rate=Decimal("1.00"), description="Days 15+: $1.00/day"),
    ],
    max_fine_per_item=Decimal("15.00"),
)


def get_default_fine_policy() -> FinePolicy:
    """Get the default fine policy for the library.

    Returns:
        FinePolicy instance with default settings
    """
    return DEFAULT_FINE_POLICY


def create_tiered_fine_policy(
    tier_configs: list[tuple[int, Decimal]],
    max_fine_per_item: Optional[Decimal] = None
) -> FinePolicy:
    """Create a tiered fine policy from configuration.

    Args:
        tier_configs: List of (days_threshold, daily_rate) tuples
        max_fine_per_item: Optional cap on per-item fines

    Returns:
        FinePolicy with tiered calculation method
    """
    tiers = [
        FineTierConfig(
            days_threshold=days,
            daily_rate=rate,
            description=f"Day {days}+: ${rate}/day"
        )
        for days, rate in sorted(tier_configs)
    ]

    return FinePolicy(
        calculation_method=FineCalculationMethod.tiered,
        tiers=tiers,
        max_fine_per_item=max_fine_per_item,
    )
