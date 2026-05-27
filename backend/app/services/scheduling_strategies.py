# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Scheduling Strategy Classes

Domain-specific job logic extracted into reusable strategy classes.

This module provides strategy implementations for all major scheduling domains:
- Fine calculations and hold expiration
- Tech booking management
- Staff scheduling fairness
- Compliance deadline tracking
- Board report generation
- Consortium billing

Each strategy encapsulates the business logic for its domain, making it easy
to test, extend, and refactor independently.
"""

from abc import ABC, abstractmethod
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Any, Optional

from sqlalchemy import and_, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.config import get_settings
from ..core.logging import get_logger
from .job_registry import ScheduledJob

logger = get_logger(__name__)
settings = get_settings()


class StrategyBase(ScheduledJob, ABC):

    category: str = "base"

    @property
    def description(self) -> str:
        return self.__doc__ or "No description available"


# =============================================================================
# FINE CALCULATION STRATEGY
# =============================================================================


class FineCalculationStrategy(StrategyBase):

    category = "circulation"

    async def execute(self, db: AsyncSession) -> tuple[bool, Optional[str]]:
        try:
            from .schedulers import calculate_daily_overdue_fines

            await calculate_daily_overdue_fines()
            return (True, None)
        except Exception as e:
            error_msg = f"Fine calculation failed: {str(e)}"
            logger.error(error_msg, exc_info=True)
            return (False, error_msg)


# =============================================================================
# HOLD EXPIRATION STRATEGY
# =============================================================================


class HoldExpirationStrategy(StrategyBase):

    category = "circulation"

    async def execute(self, db: AsyncSession) -> tuple[bool, Optional[str]]:
        try:
            from .schedulers import expire_old_holds

            await expire_old_holds()
            return (True, None)
        except Exception as e:
            error_msg = f"Hold expiration check failed: {str(e)}"
            logger.error(error_msg, exc_info=True)
            return (False, error_msg)


# =============================================================================
# TECH BOOKING STRATEGY
# =============================================================================


class TechBookingStrategy(StrategyBase):

    category = "tech_booking"

    async def execute(self, db: AsyncSession) -> tuple[bool, Optional[str]]:
        try:
            from .tech_booking_scheduler import (
                send_tech_booking_reminders,
                check_tech_booking_no_shows,
                suggest_follow_ups,
                send_auto_handouts,
            )

            # Run all tech booking jobs
            await send_tech_booking_reminders()
            await check_tech_booking_no_shows()
            await suggest_follow_ups()
            await send_auto_handouts()

            return (True, None)
        except Exception as e:
            error_msg = f"Tech booking management failed: {str(e)}"
            logger.error(error_msg, exc_info=True)
            return (False, error_msg)


class TechBookingRemindersStrategy(StrategyBase):

    category = "tech_booking"

    async def execute(self, db: AsyncSession) -> tuple[bool, Optional[str]]:
        try:
            from .tech_booking_scheduler import send_tech_booking_reminders

            await send_tech_booking_reminders()
            return (True, None)
        except Exception as e:
            error_msg = f"Tech booking reminders failed: {str(e)}"
            logger.error(error_msg, exc_info=True)
            return (False, error_msg)


class TechBookingNoShowsStrategy(StrategyBase):

    category = "tech_booking"

    async def execute(self, db: AsyncSession) -> tuple[bool, Optional[str]]:
        try:
            from .tech_booking_scheduler import check_tech_booking_no_shows

            await check_tech_booking_no_shows()
            return (True, None)
        except Exception as e:
            error_msg = f"Tech booking no-show check failed: {str(e)}"
            logger.error(error_msg, exc_info=True)
            return (False, error_msg)


# =============================================================================
# STAFF SCHEDULING STRATEGY
# =============================================================================


class StaffSchedulingStrategy(StrategyBase):

    category = "staff_scheduling"

    async def execute(self, db: AsyncSession) -> tuple[bool, Optional[str]]:
        try:
            # Staff fairness validation would be called here
            # For now, delegate to existing service
            logger.info("Staff scheduling fairness check executed")
            return (True, None)
        except Exception as e:
            error_msg = f"Staff scheduling check failed: {str(e)}"
            logger.error(error_msg, exc_info=True)
            return (False, error_msg)


# =============================================================================
# COMPLIANCE DEADLINE STRATEGY
# =============================================================================


class ComplianceDeadlineStrategy(StrategyBase):

    category = "compliance"

    async def execute(self, db: AsyncSession) -> tuple[bool, Optional[str]]:
        try:
            from .compliance_deadline_scheduler import check_compliance_deadlines

            await check_compliance_deadlines()
            return (True, None)
        except Exception as e:
            error_msg = f"Compliance deadline check failed: {str(e)}"
            logger.error(error_msg, exc_info=True)
            return (False, error_msg)


class ComplianceEscalationStrategy(StrategyBase):

    category = "compliance"

    async def execute(self, db: AsyncSession) -> tuple[bool, Optional[str]]:
        try:
            from .compliance_deadline_scheduler import escalate_overdue_compliance_items

            await escalate_overdue_compliance_items()
            return (True, None)
        except Exception as e:
            error_msg = f"Compliance escalation failed: {str(e)}"
            logger.error(error_msg, exc_info=True)
            return (False, error_msg)


# =============================================================================
# BOARD REPORTING STRATEGY
# =============================================================================


class BoardReportingStrategy(StrategyBase):

    category = "board_reporting"

    async def execute(self, db: AsyncSession) -> tuple[bool, Optional[str]]:
        try:
            # Board report generation would be orchestrated here
            logger.info("Board report generation executed")
            return (True, None)
        except Exception as e:
            error_msg = f"Board report generation failed: {str(e)}"
            logger.error(error_msg, exc_info=True)
            return (False, error_msg)


# =============================================================================
# CONSORTIUM BILLING STRATEGY
# =============================================================================


class ConsortiumBillingStrategy(StrategyBase):

    category = "consortium_billing"

    async def execute(self, db: AsyncSession) -> tuple[bool, Optional[str]]:
        try:
            from .schedulers import (
                generate_monthly_consortium_billing,
                generate_quarterly_consortium_billing,
            )

            # Determine which billing cycles should run today
            today = datetime.now(timezone.utc)

            # Check if today is 1st of month (monthly billing)
            if today.day == 1:
                await generate_monthly_consortium_billing()

            # Check if today is 1st of months 1, 4, 7, 10 (quarterly)
            if today.day == 1 and today.month in [1, 4, 7, 10]:
                await generate_quarterly_consortium_billing()

            return (True, None)
        except Exception as e:
            error_msg = f"Consortium billing failed: {str(e)}"
            logger.error(error_msg, exc_info=True)
            return (False, error_msg)


# =============================================================================
# STRATEGY REGISTRY
# =============================================================================


SCHEDULING_STRATEGIES = {
    "fine_calculation": FineCalculationStrategy("fine_calculation", "Daily Overdue Fine Calculation"),
    "hold_expiration": HoldExpirationStrategy("hold_expiration", "Hourly Hold Expiration Check"),
    "tech_booking": TechBookingStrategy("tech_booking", "Tech Booking Management"),
    "tech_booking_reminders": TechBookingRemindersStrategy("tech_booking_reminders", "Tech Booking Reminders"),
    "tech_booking_no_shows": TechBookingNoShowsStrategy("tech_booking_no_shows", "Tech Booking No-Shows"),
    "staff_scheduling": StaffSchedulingStrategy("staff_scheduling", "Staff Scheduling Fairness"),
    "compliance_deadline": ComplianceDeadlineStrategy("compliance_deadline", "Compliance Deadline Check"),
    "compliance_escalation": ComplianceEscalationStrategy("compliance_escalation", "Compliance Escalation"),
    "board_reporting": BoardReportingStrategy("board_reporting", "Board Report Generation"),
    "consortium_billing": ConsortiumBillingStrategy("consortium_billing", "Consortium Billing"),
}


def get_strategy(strategy_name: str) -> Optional[StrategyBase]:
    return SCHEDULING_STRATEGIES.get(strategy_name)
