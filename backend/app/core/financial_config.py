# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Centralized Financial Configuration Module

This module consolidates all hardcoded financial thresholds, charges, and rates
used throughout the library system. It provides a single source of truth for:
- Fine calculations and tier structures
- Item replacement and damage charges
- SMS and processing fees
- Claim limits

All values can be overridden via environment variables for flexibility across
different deployment environments.

Environment Variables:
    FINE_BASE_DAILY_RATE: Base daily fine rate (default: 0.25)
    FINE_MAX_PER_USER: Maximum fine per user (default: 25.00)
    FINE_TIER_1_RATE: Tier 1 daily rate (default: 0.25)
    FINE_TIER_1_MAX_DAYS: Maximum days for Tier 1 (default: 7)
    FINE_TIER_2_RATE: Tier 2 daily rate (default: 0.50)
    FINE_TIER_2_MAX_DAYS: Maximum days for Tier 2 (default: 14)
    FINE_TIER_3_RATE: Tier 3 daily rate (default: 1.00)
    ITEM_REPLACEMENT_COST: Default replacement cost for lost items (default: 25.00)
    DAMAGE_CHARGE_MINOR: Damage charge for minor damage (default: 0.00)
    DAMAGE_CHARGE_MODERATE: Damage charge for moderate damage (default: 0.25)
    DAMAGE_CHARGE_MAJOR: Damage charge for major damage (default: 0.50)
    DAMAGE_CHARGE_DESTROYED: Damage charge for destroyed items (default: 1.00)
    PROCESSING_FEE: Processing fee for claims (default: 5.00)
    MAX_CLAIMS_PER_YEAR: Maximum claims per patron per year (default: 3)
    SMS_COST_PER_SEGMENT_CENTS: Cost per SMS segment in cents (default: 1)
    SMS_MAX_SEGMENTS_PER_MESSAGE: Maximum segments per SMS message (default: 3)
"""

import os
from enum import Enum
from typing import Optional
from dataclasses import dataclass
from decimal import Decimal


class DamageLevel(str, Enum):
    """Enumeration of item damage levels and their corresponding charge percentages."""
    NONE = "none"           # 0% charge
    MINOR = "minor"         # 25% charge
    MODERATE = "moderate"   # 50% charge
    MAJOR = "major"         # 50% charge (same as moderate in the audit)
    DESTROYED = "destroyed" # 100% charge


@dataclass
class FineTier:
    """
    Represents a tier in the fine structure.

    Attributes:
        tier_number: The tier level (1, 2, or 3)
        daily_rate: The daily fine rate for this tier (in dollars)
        min_days: The minimum number of days to enter this tier (inclusive)
        max_days: The maximum number of days this tier applies to (inclusive)
    """
    tier_number: int
    daily_rate: float
    min_days: int
    max_days: int

    def __str__(self) -> str:
        return f"Tier {self.tier_number}: ${self.daily_rate:.2f}/day (days {self.min_days}-{self.max_days})"


@dataclass
class SMSConfiguration:
    """
    Configuration for SMS/notification costs.

    Attributes:
        cost_per_segment_cents: Cost per SMS segment in cents
        max_segments_per_message: Maximum number of SMS segments allowed per message
    """
    cost_per_segment_cents: int
    max_segments_per_message: int

    def get_max_message_cost_cents(self) -> int:
        """Calculate the maximum cost for a single SMS message in cents."""
        return self.cost_per_segment_cents * self.max_segments_per_message

    def get_max_message_cost_dollars(self) -> float:
        """Calculate the maximum cost for a single SMS message in dollars."""
        return self.get_max_message_cost_cents() / 100.0


@dataclass
class DamageCharges:
    """
    Configuration for item damage charges as percentages of replacement cost.

    Attributes:
        none_damage: Charge percentage for items with no damage (0.0 = 0%)
        minor_damage: Charge percentage for minor damage (0.25 = 25%)
        moderate_damage: Charge percentage for moderate damage (0.50 = 50%)
        major_damage: Charge percentage for major damage (0.50 = 50%)
        destroyed: Charge percentage for destroyed items (1.0 = 100%)
    """
    none_damage: float
    minor_damage: float
    moderate_damage: float
    major_damage: float
    destroyed: float

    def get_charge_percentage(self, damage_level: DamageLevel) -> float:
        """
        Get the charge percentage for a specific damage level.

        Args:
            damage_level: The DamageLevel enum value

        Returns:
            The charge percentage as a decimal (0.0 to 1.0)
        """
        charge_map = {
            DamageLevel.NONE: self.none_damage,
            DamageLevel.MINOR: self.minor_damage,
            DamageLevel.MODERATE: self.moderate_damage,
            DamageLevel.MAJOR: self.major_damage,
            DamageLevel.DESTROYED: self.destroyed,
        }
        return charge_map.get(damage_level, 0.0)

    def get_charge_amount(self, damage_level: DamageLevel, replacement_cost: float) -> float:
        """
        Calculate the charge amount for a damaged item.

        Args:
            damage_level: The DamageLevel enum value
            replacement_cost: The cost to replace the item

        Returns:
            The charge amount in dollars
        """
        percentage = self.get_charge_percentage(damage_level)
        return replacement_cost * percentage


class FinancialConfig:
    """
    Centralized configuration for all financial settings in the library system.

    This class provides:
    - Fine tier structure and calculations
    - Replacement and damage charge amounts
    - Processing fees
    - Claim limits
    - SMS costs

    All values are initialized from environment variables with sensible defaults.
    """

    # Fine Configuration
    FINE_BASE_DAILY_RATE = float(os.getenv("FINE_BASE_DAILY_RATE", "0.25"))
    FINE_MAX_PER_USER = float(os.getenv("FINE_MAX_PER_USER", "25.00"))

    # Fine Tier Configuration
    # Tier 1: Days 1-7 at $0.25/day
    FINE_TIER_1_RATE = float(os.getenv("FINE_TIER_1_RATE", "0.25"))
    FINE_TIER_1_MAX_DAYS = int(os.getenv("FINE_TIER_1_MAX_DAYS", "7"))

    # Tier 2: Days 8-14 at $0.50/day
    FINE_TIER_2_RATE = float(os.getenv("FINE_TIER_2_RATE", "0.50"))
    FINE_TIER_2_MAX_DAYS = int(os.getenv("FINE_TIER_2_MAX_DAYS", "14"))

    # Tier 3: Days 15+ at $1.00/day
    FINE_TIER_3_RATE = float(os.getenv("FINE_TIER_3_RATE", "1.00"))

    # Item Replacement and Damage Configuration
    # Default cost to replace a lost item
    ITEM_REPLACEMENT_COST = float(os.getenv("ITEM_REPLACEMENT_COST", "25.00"))

    # Damage charges as percentages of replacement cost
    # 0% = no charge, 25% = 25% of replacement cost, etc.
    DAMAGE_CHARGE_NONE = float(os.getenv("DAMAGE_CHARGE_NONE", "0.0"))
    DAMAGE_CHARGE_MINOR = float(os.getenv("DAMAGE_CHARGE_MINOR", "0.25"))
    DAMAGE_CHARGE_MODERATE = float(os.getenv("DAMAGE_CHARGE_MODERATE", "0.50"))
    DAMAGE_CHARGE_MAJOR = float(os.getenv("DAMAGE_CHARGE_MAJOR", "0.50"))
    DAMAGE_CHARGE_DESTROYED = float(os.getenv("DAMAGE_CHARGE_DESTROYED", "1.00"))

    # Processing and Administrative Fees
    PROCESSING_FEE = float(os.getenv("PROCESSING_FEE", "5.00"))

    # Claim Limits
    MAX_CLAIMS_PER_YEAR = int(os.getenv("MAX_CLAIMS_PER_YEAR", "3"))

    # SMS/Notification Configuration
    SMS_COST_PER_SEGMENT_CENTS = int(os.getenv("SMS_COST_PER_SEGMENT_CENTS", "1"))
    SMS_MAX_SEGMENTS_PER_MESSAGE = int(os.getenv("SMS_MAX_SEGMENTS_PER_MESSAGE", "3"))

    @classmethod
    def get_fine_tiers(cls) -> list[FineTier]:
        """
        Get the complete fine tier structure.

        Returns a list of FineTier objects representing the progressive fine structure:
        - Tier 1: Days 1-7 at the Tier 1 rate
        - Tier 2: Days 8-max(Tier 2) at the Tier 2 rate
        - Tier 3: Days max(Tier 2)+1+ at the Tier 3 rate

        Returns:
            List of FineTier objects in order
        """
        return [
            FineTier(
                tier_number=1,
                daily_rate=cls.FINE_TIER_1_RATE,
                min_days=1,
                max_days=cls.FINE_TIER_1_MAX_DAYS,
            ),
            FineTier(
                tier_number=2,
                daily_rate=cls.FINE_TIER_2_RATE,
                min_days=cls.FINE_TIER_1_MAX_DAYS + 1,
                max_days=cls.FINE_TIER_2_MAX_DAYS,
            ),
            FineTier(
                tier_number=3,
                daily_rate=cls.FINE_TIER_3_RATE,
                min_days=cls.FINE_TIER_2_MAX_DAYS + 1,
                max_days=999,  # No upper limit, continues indefinitely
            ),
        ]

    @classmethod
    def get_fine_tier_for_days_overdue(cls, days_overdue: int) -> FineTier:
        """
        Get the appropriate fine tier for a given number of days overdue.

        Args:
            days_overdue: Number of days an item is overdue

        Returns:
            The FineTier object that applies to this duration

        Raises:
            ValueError: If days_overdue is not positive
        """
        if days_overdue < 1:
            raise ValueError("Days overdue must be at least 1")

        tiers = cls.get_fine_tiers()
        for tier in tiers:
            if tier.min_days <= days_overdue <= tier.max_days:
                return tier

        # Default to the highest tier (should not reach here in normal operation)
        return tiers[-1]

    @classmethod
    def calculate_fine_for_days(cls, days_overdue: int) -> float:
        """
        Calculate the total fine for a given number of days overdue.

        This uses the tiered fine structure:
        - Days 1-7: $0.25/day
        - Days 8-14: $0.50/day
        - Days 15+: $1.00/day

        The fine is capped at FINE_MAX_PER_USER.

        Args:
            days_overdue: Number of days an item is overdue

        Returns:
            The calculated fine amount in dollars, capped at the maximum

        Example:
            - 5 days overdue = 5 * $0.25 = $1.25
            - 10 days overdue = 7 * $0.25 + 3 * $0.50 = $1.75 + $1.50 = $3.25
            - 20 days overdue = 7 * $0.25 + 7 * $0.50 + 6 * $1.00 = $1.75 + $3.50 + $6.00 = $11.25
        """
        if days_overdue < 1:
            return 0.0

        total_fine = 0.0
        days_processed = 0
        tiers = cls.get_fine_tiers()

        for tier in tiers:
            if days_processed >= days_overdue:
                break

            # Calculate how many days of this tier apply
            days_in_tier = min(
                tier.max_days - days_processed,
                days_overdue - days_processed,
            )

            # Add the fine for this tier
            total_fine += days_in_tier * tier.daily_rate
            days_processed += days_in_tier

        # Cap the fine at the maximum allowed per user
        return min(total_fine, cls.FINE_MAX_PER_USER)

    @classmethod
    def get_damage_charges(cls) -> DamageCharges:
        """
        Get the damage charge configuration.

        Returns:
            DamageCharges object containing all damage charge percentages
        """
        return DamageCharges(
            none_damage=cls.DAMAGE_CHARGE_NONE,
            minor_damage=cls.DAMAGE_CHARGE_MINOR,
            moderate_damage=cls.DAMAGE_CHARGE_MODERATE,
            major_damage=cls.DAMAGE_CHARGE_MAJOR,
            destroyed=cls.DAMAGE_CHARGE_DESTROYED,
        )

    @classmethod
    def get_damage_charge_amount(
        cls, damage_level: DamageLevel, replacement_cost: Optional[float] = None
    ) -> float:
        """
        Calculate the charge amount for a damaged item.

        Args:
            damage_level: The DamageLevel enum value
            replacement_cost: The cost to replace the item. If None, uses ITEM_REPLACEMENT_COST

        Returns:
            The charge amount in dollars

        Example:
            - Minor damage on $25 item = $25 * 0.25 = $6.25
            - Destroyed item = $25 * 1.00 = $25.00
        """
        if replacement_cost is None:
            replacement_cost = cls.ITEM_REPLACEMENT_COST

        charges = cls.get_damage_charges()
        return charges.get_charge_amount(damage_level, replacement_cost)

    @classmethod
    def get_sms_config(cls) -> SMSConfiguration:
        """
        Get the SMS configuration.

        Returns:
            SMSConfiguration object containing SMS cost settings
        """
        return SMSConfiguration(
            cost_per_segment_cents=cls.SMS_COST_PER_SEGMENT_CENTS,
            max_segments_per_message=cls.SMS_MAX_SEGMENTS_PER_MESSAGE,
        )

    @classmethod
    def get_config_summary(cls) -> dict:
        """
        Get a summary of all financial configuration values.

        Returns:
            Dictionary containing all current configuration settings
        """
        sms_config = cls.get_sms_config()
        damage_charges = cls.get_damage_charges()
        fine_tiers = cls.get_fine_tiers()

        return {
            "fines": {
                "base_daily_rate": cls.FINE_BASE_DAILY_RATE,
                "max_per_user": cls.FINE_MAX_PER_USER,
                "tiers": [
                    {
                        "tier": tier.tier_number,
                        "daily_rate": tier.daily_rate,
                        "min_days": tier.min_days,
                        "max_days": tier.max_days,
                    }
                    for tier in fine_tiers
                ],
            },
            "replacement_and_damage": {
                "default_replacement_cost": cls.ITEM_REPLACEMENT_COST,
                "damage_charges": {
                    "none": damage_charges.none_damage,
                    "minor": damage_charges.minor_damage,
                    "moderate": damage_charges.moderate_damage,
                    "major": damage_charges.major_damage,
                    "destroyed": damage_charges.destroyed,
                },
            },
            "fees": {
                "processing_fee": cls.PROCESSING_FEE,
            },
            "claims": {
                "max_per_year": cls.MAX_CLAIMS_PER_YEAR,
            },
            "sms": {
                "cost_per_segment_cents": sms_config.cost_per_segment_cents,
                "max_segments_per_message": sms_config.max_segments_per_message,
                "max_message_cost_dollars": sms_config.get_max_message_cost_dollars(),
            },
        }


# Initialize a module-level instance for convenience
config = FinancialConfig()
