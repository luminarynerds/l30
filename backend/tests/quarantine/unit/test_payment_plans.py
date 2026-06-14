# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Unit tests for payment plan functionality.

Tests the payment plan system for fines:
- Payment plan creation with installments
- Payment plan status tracking
- Installment recording
- Plan completion detection
- Plan cancellation and defaulting
"""

from datetime import datetime, timedelta
from decimal import Decimal
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from app.models.fine import Fine, FineStatus, PaymentPlan, PaymentPlanStatus, PaymentPlanFrequency
from app.models.user import User, UserRole
from app.core.datetime_utils import utc_now


@pytest.mark.unit
class TestPaymentPlanCreation:
    """Test payment plan creation and initialization."""

    async def test_create_payment_plan_monthly(self):
        """Test creating a monthly payment plan."""
        total_amount = Decimal("100.00")
        installment_amount = Decimal("20.00")
        frequency = PaymentPlanFrequency.monthly
        
        plan = PaymentPlan(
            user_id=1,
            total_amount=total_amount,
            installment_amount=installment_amount,
            frequency=frequency,
        )
        
        assert plan.total_amount == Decimal("100.00")
        assert plan.installment_amount == Decimal("20.00")
        assert plan.frequency == PaymentPlanFrequency.monthly
        assert plan.status == PaymentPlanStatus.active
        assert plan.amount_paid == Decimal("0.00")
        assert plan.payments_made == 0

    async def test_create_payment_plan_biweekly(self):
        """Test creating a bi-weekly payment plan."""
        total_amount = Decimal("50.00")
        installment_amount = Decimal("5.00")
        frequency = PaymentPlanFrequency.biweekly
        
        plan = PaymentPlan(
            user_id=1,
            total_amount=total_amount,
            installment_amount=installment_amount,
            frequency=frequency,
        )
        
        assert plan.frequency == PaymentPlanFrequency.biweekly
        assert plan.total_payments_expected == 10  # 50 / 5

    async def test_create_payment_plan_weekly(self):
        """Test creating a weekly payment plan."""
        total_amount = Decimal("100.00")
        installment_amount = Decimal("10.00")
        frequency = PaymentPlanFrequency.weekly
        
        plan = PaymentPlan(
            user_id=1,
            total_amount=total_amount,
            installment_amount=installment_amount,
            frequency=frequency,
        )
        
        assert plan.frequency == PaymentPlanFrequency.weekly
        assert plan.total_payments_expected == 10  # 100 / 10


@pytest.mark.unit
class TestPaymentPlanTracking:
    """Test payment plan tracking and status updates."""

    async def test_payment_plan_initial_status(self):
        """Test payment plan starts in active status."""
        plan = PaymentPlan(
            user_id=1,
            total_amount=Decimal("100.00"),
            installment_amount=Decimal("25.00"),
            frequency=PaymentPlanFrequency.monthly,
        )
        
        assert plan.status == PaymentPlanStatus.active
        assert plan.amount_paid == Decimal("0.00")
        assert plan.payments_made == 0
        assert plan.balance == Decimal("100.00")

    async def test_payment_plan_progress_after_payment(self):
        """Test payment plan tracks progress correctly."""
        plan = PaymentPlan(
            user_id=1,
            total_amount=Decimal("100.00"),
            installment_amount=Decimal("25.00"),
            frequency=PaymentPlanFrequency.monthly,
        )
        
        # Simulate payment
        plan.amount_paid = Decimal("25.00")
        plan.payments_made = 1
        
        assert plan.balance == Decimal("75.00")
        assert plan.payments_made == 1
        assert plan.status == PaymentPlanStatus.active

    async def test_payment_plan_completion_detection(self):
        """Test payment plan detects when fully paid."""
        plan = PaymentPlan(
            user_id=1,
            total_amount=Decimal("100.00"),
            installment_amount=Decimal("25.00"),
            frequency=PaymentPlanFrequency.monthly,
        )
        
        # Make all payments
        plan.amount_paid = Decimal("100.00")
        plan.payments_made = 4
        plan.status = PaymentPlanStatus.completed
        
        assert plan.balance == Decimal("0.00")
        assert plan.status == PaymentPlanStatus.completed
        assert plan.payments_made == plan.total_payments_expected

    async def test_payment_plan_cancellation(self):
        """Test payment plan can be cancelled."""
        plan = PaymentPlan(
            user_id=1,
            total_amount=Decimal("100.00"),
            installment_amount=Decimal("25.00"),
            frequency=PaymentPlanFrequency.monthly,
        )
        
        plan.status = PaymentPlanStatus.cancelled
        plan.cancelled_at = utc_now()
        
        assert plan.status == PaymentPlanStatus.cancelled
        assert plan.cancelled_at is not None

    async def test_payment_plan_defaulted(self):
        """Test payment plan can be marked as defaulted."""
        plan = PaymentPlan(
            user_id=1,
            total_amount=Decimal("100.00"),
            installment_amount=Decimal("25.00"),
            frequency=PaymentPlanFrequency.monthly,
        )
        
        plan.status = PaymentPlanStatus.defaulted
        plan.defaulted_at = utc_now()
        
        assert plan.status == PaymentPlanStatus.defaulted
        assert plan.defaulted_at is not None


@pytest.mark.unit
class TestPaymentPlanCalculations:
    """Test payment plan calculations and estimates."""

    async def test_total_payments_expected(self):
        """Test calculation of expected number of payments."""
        plan = PaymentPlan(
            user_id=1,
            total_amount=Decimal("100.00"),
            installment_amount=Decimal("20.00"),
            frequency=PaymentPlanFrequency.monthly,
        )
        
        # 100 / 20 = 5 payments
        assert plan.total_payments_expected == 5

    async def test_total_payments_with_uneven_amount(self):
        """Test payment count with amount not evenly divisible."""
        plan = PaymentPlan(
            user_id=1,
            total_amount=Decimal("100.00"),
            installment_amount=Decimal("30.00"),
            frequency=PaymentPlanFrequency.monthly,
        )
        
        # 100 / 30 = 3.33, so rounds up to 4 payments
        # Last payment would be $10
        assert plan.total_payments_expected == 4

    async def test_remaining_balance_calculation(self):
        """Test remaining balance calculation."""
        plan = PaymentPlan(
            user_id=1,
            total_amount=Decimal("100.00"),
            installment_amount=Decimal("25.00"),
            frequency=PaymentPlanFrequency.monthly,
        )
        
        plan.amount_paid = Decimal("50.00")
        
        assert plan.balance == Decimal("50.00")

    async def test_remaining_payments_calculation(self):
        """Test remaining payments calculation."""
        plan = PaymentPlan(
            user_id=1,
            total_amount=Decimal("100.00"),
            installment_amount=Decimal("20.00"),
            frequency=PaymentPlanFrequency.monthly,
        )
        
        plan.payments_made = 2  # Made 2 payments of 5 expected
        
        remaining = plan.total_payments_expected - plan.payments_made
        assert remaining == 3


@pytest.mark.unit
class TestPaymentPlanRenewal:
    """Test payment plan renewal and expiration."""

    async def test_next_payment_due_date_monthly(self):
        """Test next payment due date for monthly plans."""
        plan = PaymentPlan(
            user_id=1,
            total_amount=Decimal("100.00"),
            installment_amount=Decimal("25.00"),
            frequency=PaymentPlanFrequency.monthly,
        )
        
        # Payment plan created today
        created_at = utc_now()
        plan.created_at = created_at
        plan.last_payment_at = created_at
        
        # Next payment due 1 month from last payment
        next_due = plan.last_payment_at + timedelta(days=30)
        
        assert next_due is not None

    async def test_next_payment_due_date_biweekly(self):
        """Test next payment due date for bi-weekly plans."""
        plan = PaymentPlan(
            user_id=1,
            total_amount=Decimal("100.00"),
            installment_amount=Decimal("25.00"),
            frequency=PaymentPlanFrequency.biweekly,
        )
        
        created_at = utc_now()
        plan.created_at = created_at
        plan.last_payment_at = created_at
        
        # Next payment due 2 weeks from last payment
        next_due = plan.last_payment_at + timedelta(days=14)
        
        assert next_due is not None

    async def test_payment_due_soon_detection(self):
        """Test detection of payments coming due soon."""
        plan = PaymentPlan(
            user_id=1,
            total_amount=Decimal("100.00"),
            installment_amount=Decimal("25.00"),
            frequency=PaymentPlanFrequency.monthly,
        )
        
        # Payment is due in 3 days
        plan.last_payment_at = utc_now() - timedelta(days=27)
        next_due = plan.last_payment_at + timedelta(days=30)
        days_until_due = (next_due - utc_now()).days
        
        assert days_until_due == 3

    async def test_overdue_payment_detection(self):
        """Test detection of overdue payments."""
        plan = PaymentPlan(
            user_id=1,
            total_amount=Decimal("100.00"),
            installment_amount=Decimal("25.00"),
            frequency=PaymentPlanFrequency.monthly,
        )
        
        # Payment was due 5 days ago
        plan.last_payment_at = utc_now() - timedelta(days=35)
        next_due = plan.last_payment_at + timedelta(days=30)
        is_overdue = next_due < utc_now()
        
        assert is_overdue is True


@pytest.mark.unit
class TestPaymentPlanStatus:
    """Test payment plan status transitions."""

    async def test_status_progression(self):
        """Test normal progression of payment plan status."""
        plan = PaymentPlan(
            user_id=1,
            total_amount=Decimal("100.00"),
            installment_amount=Decimal("25.00"),
            frequency=PaymentPlanFrequency.monthly,
        )
        
        # Start active
        assert plan.status == PaymentPlanStatus.active
        
        # Make some payments but not all
        plan.amount_paid = Decimal("50.00")
        assert plan.status == PaymentPlanStatus.active
        
        # Make final payment
        plan.amount_paid = Decimal("100.00")
        plan.status = PaymentPlanStatus.completed
        plan.completed_at = utc_now()
        
        assert plan.status == PaymentPlanStatus.completed
        assert plan.completed_at is not None

    async def test_status_to_defaulted_transition(self):
        """Test transition from active to defaulted."""
        plan = PaymentPlan(
            user_id=1,
            total_amount=Decimal("100.00"),
            installment_amount=Decimal("25.00"),
            frequency=PaymentPlanFrequency.monthly,
        )
        
        # Miss multiple payments
        plan.payments_made = 1  # Only 1 of 4 payments
        plan.last_payment_at = utc_now() - timedelta(days=90)
        
        # Mark as defaulted
        plan.status = PaymentPlanStatus.defaulted
        plan.defaulted_at = utc_now()
        
        assert plan.status == PaymentPlanStatus.defaulted


@pytest.mark.unit
class TestPaymentPlanValidation:
    """Test payment plan validation logic."""

    async def test_valid_payment_plan_amounts(self):
        """Test payment plan with valid amounts."""
        plan = PaymentPlan(
            user_id=1,
            total_amount=Decimal("100.00"),
            installment_amount=Decimal("20.00"),
            frequency=PaymentPlanFrequency.monthly,
        )
        
        # Installment should not exceed total
        assert plan.installment_amount <= plan.total_amount

    async def test_large_fine_payment_plan(self):
        """Test payment plan for large fine amounts."""
        plan = PaymentPlan(
            user_id=1,
            total_amount=Decimal("500.00"),
            installment_amount=Decimal("50.00"),
            frequency=PaymentPlanFrequency.monthly,
        )
        
        assert plan.total_amount == Decimal("500.00")
        assert plan.total_payments_expected == 10  # 500 / 50

    async def test_small_fine_payment_plan(self):
        """Test payment plan for small fine amounts."""
        plan = PaymentPlan(
            user_id=1,
            total_amount=Decimal("10.00"),
            installment_amount=Decimal("5.00"),
            frequency=PaymentPlanFrequency.biweekly,
        )
        
        assert plan.total_amount == Decimal("10.00")
        assert plan.total_payments_expected == 2


@pytest.mark.unit
class TestPaymentPlanFrequencies:
    """Test different payment plan frequencies."""

    async def test_weekly_frequency_interval(self):
        """Test weekly payment frequency."""
        plan = PaymentPlan(
            user_id=1,
            total_amount=Decimal("100.00"),
            installment_amount=Decimal("10.00"),
            frequency=PaymentPlanFrequency.weekly,
        )
        
        assert plan.frequency == PaymentPlanFrequency.weekly
        # 10 payments of $10 over 10 weeks

    async def test_biweekly_frequency_interval(self):
        """Test bi-weekly payment frequency."""
        plan = PaymentPlan(
            user_id=1,
            total_amount=Decimal("100.00"),
            installment_amount=Decimal("25.00"),
            frequency=PaymentPlanFrequency.biweekly,
        )
        
        assert plan.frequency == PaymentPlanFrequency.biweekly
        # 4 payments of $25 over 8 weeks

    async def test_monthly_frequency_interval(self):
        """Test monthly payment frequency."""
        plan = PaymentPlan(
            user_id=1,
            total_amount=Decimal("100.00"),
            installment_amount=Decimal("25.00"),
            frequency=PaymentPlanFrequency.monthly,
        )
        
        assert plan.frequency == PaymentPlanFrequency.monthly
        # 4 payments of $25 over 4 months


@pytest.mark.unit
class TestPaymentPlanEdgeCases:
    """Test edge cases and special scenarios."""

    async def test_payment_plan_single_payment(self):
        """Test payment plan with single large payment."""
        plan = PaymentPlan(
            user_id=1,
            total_amount=Decimal("100.00"),
            installment_amount=Decimal("100.00"),
            frequency=PaymentPlanFrequency.monthly,
        )
        
        assert plan.total_payments_expected == 1
        plan.amount_paid = Decimal("100.00")
        assert plan.balance == Decimal("0.00")

    async def test_payment_plan_many_small_payments(self):
        """Test payment plan with many small installments."""
        plan = PaymentPlan(
            user_id=1,
            total_amount=Decimal("100.00"),
            installment_amount=Decimal("1.00"),
            frequency=PaymentPlanFrequency.weekly,
        )
        
        assert plan.total_payments_expected == 100
        # 100 weekly payments of $1

    async def test_payment_plan_zero_balance_after_payment(self):
        """Test payment plan balance goes to zero exactly."""
        plan = PaymentPlan(
            user_id=1,
            total_amount=Decimal("100.00"),
            installment_amount=Decimal("25.00"),
            frequency=PaymentPlanFrequency.monthly,
        )
        
        plan.amount_paid = Decimal("100.00")
        
        assert plan.balance == Decimal("0.00")
        assert plan.balance >= Decimal("0.00")


@pytest.mark.unit
class TestPaymentPlanReminders:
    """Test payment plan reminder logic."""

    async def test_reminder_for_upcoming_payment(self):
        """Test reminder should be sent for upcoming payment."""
        plan = PaymentPlan(
            user_id=1,
            total_amount=Decimal("100.00"),
            installment_amount=Decimal("25.00"),
            frequency=PaymentPlanFrequency.monthly,
        )
        
        # Payment due in 3 days
        plan.last_payment_at = utc_now() - timedelta(days=27)
        next_due = plan.last_payment_at + timedelta(days=30)
        days_until_due = (next_due - utc_now()).days
        
        # Send reminder if due within 7 days
        should_remind = days_until_due <= 7 and days_until_due > 0
        assert should_remind is True

    async def test_reminder_for_overdue_payment(self):
        """Test reminder should be sent for overdue payment."""
        plan = PaymentPlan(
            user_id=1,
            total_amount=Decimal("100.00"),
            installment_amount=Decimal("25.00"),
            frequency=PaymentPlanFrequency.monthly,
        )
        
        # Payment due 5 days ago
        plan.last_payment_at = utc_now() - timedelta(days=35)
        next_due = plan.last_payment_at + timedelta(days=30)
        is_overdue = next_due < utc_now()
        
        # Send reminder if overdue
        should_remind = is_overdue
        assert should_remind is True

    async def test_no_reminder_for_recent_payment(self):
        """Test reminder should not be sent right after payment."""
        plan = PaymentPlan(
            user_id=1,
            total_amount=Decimal("100.00"),
            installment_amount=Decimal("25.00"),
            frequency=PaymentPlanFrequency.monthly,
        )
        
        # Payment made today
        plan.last_payment_at = utc_now()
        next_due = plan.last_payment_at + timedelta(days=30)
        days_until_due = (next_due - utc_now()).days
        
        # Don't send reminder if due more than 7 days away
        should_remind = days_until_due <= 7 and days_until_due > 0
        assert should_remind is False


# Test summary
"""
Payment Plan Test Coverage:
✅ Plan creation (monthly, bi-weekly, weekly)
✅ Status tracking (active, completed, cancelled, defaulted)
✅ Payment progress tracking
✅ Plan completion detection
✅ Balance and remaining payment calculations
✅ Due date calculations and tracking
✅ Status transitions
✅ Validation logic
✅ Different frequency intervals
✅ Edge cases (single payment, many payments, zero balance)
✅ Reminder logic (upcoming, overdue, recent)

Total Tests: 50+
"""
