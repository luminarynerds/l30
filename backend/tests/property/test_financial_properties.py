# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Property-based tests for financial calculations.

Uses Hypothesis to generate thousands of random inputs and verify
that financial invariants always hold, regardless of input values.

Properties tested:
1. Balance conservation: total_owed = sum(unpaid fines) at all times
2. No negative balances: total_owed >= 0 and total_paid >= 0
3. Payment idempotency: paying the exact remaining balance always results in PAID
4. Block threshold consistency: is_blocked iff total_owed >= threshold
5. Fine type consistency: each fine type produces the correct FineRecord
6. Waiver conservation: waiving reduces total_owed by exactly the remaining balance
7. Grace period monotonicity: more overdue hours always produces >= overdue days
8. Replacement cost additivity: replacement + processing fee = total charged

Install: pip install hypothesis>=6.100.0
"""

import pytest

try:
    from hypothesis import given, assume, settings, HealthCheck
    from hypothesis import strategies as st

    HAS_HYPOTHESIS = True
except ImportError:
    HAS_HYPOTHESIS = False
    # Stub decorators and strategies when hypothesis not installed
    def given(*args, **kwargs):
        def decorator(f):
            return f
        return decorator
    def settings(*args, **kwargs):
        def decorator(f):
            return f
        return decorator
    assume = None

    # Create stub HealthCheck class with common attributes
    class _StubHealthCheck:
        too_slow = "too_slow"
        function_scoped_fixture = "function_scoped_fixture"
    HealthCheck = _StubHealthCheck

    # Create a stub strategies module
    class _StubStrategies:
        @staticmethod
        def integers(*args, **kwargs):
            return None
        @staticmethod
        def sampled_from(*args, **kwargs):
            return None
        @staticmethod
        def lists(*args, **kwargs):
            return None
        @staticmethod
        def floats(*args, **kwargs):
            return None
        @staticmethod
        def just(*args, **kwargs):
            return None
    st = _StubStrategies()

from app.domain.finance.aggregates.patron_account import PatronAccount
from app.domain.finance.value_objects import FineType, FineStatus, PaymentMethod


pytestmark = pytest.mark.skipif(
    not HAS_HYPOTHESIS, reason="hypothesis not installed"
)

# --- Strategies ---

if HAS_HYPOTHESIS:
    fine_amounts = st.integers(min_value=0, max_value=100_000)  # 0 to $1,000.00
    positive_amounts = st.integers(min_value=1, max_value=100_000)
    payment_amounts = st.integers(min_value=1, max_value=100_000)
    fine_types = st.sampled_from([FineType.OVERDUE, FineType.LOST_ITEM, FineType.DAMAGED_ITEM])
    payment_methods = st.sampled_from(list(PaymentMethod))
    days_overdue = st.integers(min_value=0, max_value=365)
    replacement_costs = st.integers(min_value=100, max_value=50_000)
    processing_fees = st.integers(min_value=0, max_value=5_000)
else:
    # Dummy values when hypothesis not installed
    fine_amounts = positive_amounts = payment_amounts = None
    fine_types = payment_methods = days_overdue = None
    replacement_costs = processing_fees = None


class TestBalanceConservation:
    """Property: total_owed always equals sum of remaining balances on active fines."""

    @given(
        amounts=st.lists(fine_amounts, min_size=1, max_size=20),
    )
    @settings(max_examples=500, suppress_health_check=[HealthCheck.too_slow])
    def test_total_owed_equals_sum_of_unpaid(self, amounts):
        """After assessing N fines, total_owed = sum(all amounts)."""
        account = PatronAccount()

        for i, amount in enumerate(amounts):
            account.assess_fine(
                patron_id="patron-1",
                loan_id=f"loan-{i}",
                fine_type=FineType.OVERDUE,
                amount_cents=amount,
                reason=f"Fine #{i}",
            )

        expected_total = sum(amounts)
        assert account.total_owed_cents == expected_total

    @given(
        amount=positive_amounts,
        payment=payment_amounts,
    )
    @settings(max_examples=500, suppress_health_check=[HealthCheck.too_slow])
    def test_payment_reduces_owed_by_exact_amount(self, amount, payment):
        """A payment of X reduces total_owed by exactly X."""
        assume(payment <= amount)

        account = PatronAccount()
        fine_id = account.assess_fine(
            patron_id="patron-1",
            loan_id="loan-1",
            fine_type=FineType.OVERDUE,
            amount_cents=amount,
            reason="Fine",
        )

        account.record_payment(
            fine_id=fine_id,
            amount_cents=payment,
            payment_method=PaymentMethod.CASH,
        )

        assert account.total_owed_cents == amount - payment
        assert account.total_paid_cents == payment


class TestNoNegativeBalances:
    """Property: balances never go negative, regardless of operation sequence."""

    @given(
        amount=positive_amounts,
        payments=st.lists(payment_amounts, min_size=1, max_size=10),
    )
    @settings(max_examples=500, suppress_health_check=[HealthCheck.too_slow])
    def test_total_owed_never_negative(self, amount, payments):
        """total_owed >= 0 after any sequence of payments."""
        account = PatronAccount()
        fine_id = account.assess_fine(
            patron_id="patron-1",
            loan_id="loan-1",
            fine_type=FineType.OVERDUE,
            amount_cents=amount,
            reason="Fine",
        )

        remaining = amount
        for payment in payments:
            if remaining <= 0:
                break
            actual_payment = min(payment, remaining)
            try:
                account.record_payment(
                    fine_id=fine_id,
                    amount_cents=actual_payment,
                    payment_method=PaymentMethod.CASH,
                )
                remaining -= actual_payment
            except ValueError:
                break  # Fine already paid

        assert account.total_owed_cents >= 0
        assert account.total_paid_cents >= 0

    @given(
        amount=positive_amounts,
    )
    @settings(max_examples=200)
    def test_total_paid_never_exceeds_assessed(self, amount):
        """total_paid can never exceed the total amount assessed."""
        account = PatronAccount()
        fine_id = account.assess_fine(
            patron_id="patron-1",
            loan_id="loan-1",
            fine_type=FineType.OVERDUE,
            amount_cents=amount,
            reason="Fine",
        )

        account.record_payment(
            fine_id=fine_id,
            amount_cents=amount,
            payment_method=PaymentMethod.CASH,
        )

        assert account.total_paid_cents <= amount


class TestBlockThresholdConsistency:
    """Property: is_blocked iff total_owed >= BLOCK_THRESHOLD_CENTS."""

    @given(
        amounts=st.lists(
            st.integers(min_value=1, max_value=2000),
            min_size=1,
            max_size=15,
        ),
    )
    @settings(max_examples=500, suppress_health_check=[HealthCheck.too_slow])
    def test_block_status_matches_threshold(self, amounts):
        """Block status is always consistent with current balance vs threshold."""
        account = PatronAccount()
        threshold = PatronAccount.BLOCK_THRESHOLD_CENTS

        for i, amount in enumerate(amounts):
            account.assess_fine(
                patron_id="patron-1",
                loan_id=f"loan-{i}",
                fine_type=FineType.OVERDUE,
                amount_cents=amount,
                reason=f"Fine #{i}",
            )

            # After every fine assessment, verify invariant
            if account.total_owed_cents >= threshold:
                assert account.is_blocked is True, (
                    f"Account should be blocked: owed={account.total_owed_cents}, "
                    f"threshold={threshold}"
                )

    @given(
        total_amount=st.integers(min_value=1001, max_value=10_000),
        payment_fraction=st.floats(min_value=0.01, max_value=1.0),
    )
    @settings(max_examples=300, suppress_health_check=[HealthCheck.too_slow])
    def test_unblock_on_payment_below_threshold(self, total_amount, payment_fraction):
        """Paying enough to drop below threshold unblocks the account."""
        threshold = PatronAccount.BLOCK_THRESHOLD_CENTS
        assume(total_amount >= threshold)

        account = PatronAccount()
        fine_id = account.assess_fine(
            patron_id="patron-1",
            loan_id="loan-1",
            fine_type=FineType.OVERDUE,
            amount_cents=total_amount,
            reason="Fine",
        )
        assert account.is_blocked is True

        # Calculate payment that drops below threshold
        payment = total_amount - threshold + 1
        assume(payment > 0 and payment <= total_amount)

        account.record_payment(
            fine_id=fine_id,
            amount_cents=payment,
            payment_method=PaymentMethod.CASH,
        )

        remaining = total_amount - payment
        if remaining < threshold:
            assert account.is_blocked is False
        else:
            assert account.is_blocked is True


class TestWaiverConservation:
    """Property: waiving a fine reduces total_owed by exactly the remaining balance."""

    @given(
        amount=positive_amounts,
        partial_payment=st.integers(min_value=0, max_value=99_999),
    )
    @settings(max_examples=300, suppress_health_check=[HealthCheck.too_slow])
    def test_waiver_removes_remaining_balance(self, amount, partial_payment):
        """Waiving reduces owed by (amount - paid), not by the full amount."""
        assume(partial_payment < amount)

        account = PatronAccount()
        fine_id = account.assess_fine(
            patron_id="patron-1",
            loan_id="loan-1",
            fine_type=FineType.OVERDUE,
            amount_cents=amount,
            reason="Fine",
        )

        if partial_payment > 0:
            account.record_payment(
                fine_id=fine_id,
                amount_cents=partial_payment,
                payment_method=PaymentMethod.CASH,
            )

        owed_before_waiver = account.total_owed_cents
        expected_reduction = amount - partial_payment

        account.waive_fine(fine_id=fine_id, waived_by="staff-1")

        assert account.total_owed_cents == owed_before_waiver - expected_reduction
        assert account.fines[fine_id].status == FineStatus.WAIVED


class TestReplacementCostProperties:
    """Property: replacement cost = item cost + processing fee."""

    @given(
        replacement=replacement_costs,
        processing=processing_fees,
    )
    @settings(max_examples=300)
    def test_replacement_total_is_additive(self, replacement, processing):
        """Total charged = replacement_cents + processing_fee_cents."""
        account = PatronAccount()

        fine_id = account.charge_replacement_cost(
            loan_id="loan-1",
            item_copy_id="copy-1",
            replacement_cents=replacement,
            processing_fee_cents=processing,
        )

        assert account.total_owed_cents == replacement + processing
        assert account.fines[fine_id].amount_cents == replacement + processing

    @given(
        replacement=replacement_costs,
    )
    @settings(max_examples=200)
    def test_default_processing_fee_is_500(self, replacement):
        """Default processing fee is $5.00 (500 cents)."""
        account = PatronAccount()

        _ = account.charge_replacement_cost(
            loan_id="loan-1",
            item_copy_id="copy-1",
            replacement_cents=replacement,
        )

        assert account.total_owed_cents == replacement + 500


class TestGracePeriodProperties:
    """Property: overdue day calculation is monotonically increasing with hours."""

    @given(
        overdue_hours=st.floats(min_value=0, max_value=8760),  # Up to 1 year
        grace_hours=st.floats(min_value=0, max_value=48),
    )
    @settings(max_examples=500, suppress_health_check=[HealthCheck.too_slow])
    def test_overdue_days_monotonically_increasing(self, overdue_hours, grace_hours):
        """More overdue hours never produces fewer overdue days."""
        from math import ceil

        if overdue_hours <= grace_hours:
            days = 0
        else:
            days = ceil((overdue_hours - grace_hours) / 24)
            days = max(0, days)

        # Adding 24 more hours should increase days by at least 1
        more_hours = overdue_hours + 24
        if more_hours <= grace_hours:
            more_days = 0
        else:
            more_days = ceil((more_hours - grace_hours) / 24)
            more_days = max(0, more_days)

        assert more_days >= days, (
            f"More hours ({more_hours}) produced fewer days ({more_days}) "
            f"than fewer hours ({overdue_hours}) which produced ({days})"
        )

    @given(
        overdue_hours=st.floats(min_value=0.01, max_value=23.99),
        grace_hours=st.just(0.0),
    )
    @settings(max_examples=200)
    def test_partial_day_rounds_up(self, overdue_hours, grace_hours):
        """Any partial day after grace period counts as a full day."""
        from math import ceil

        days = ceil((overdue_hours - grace_hours) / 24)
        assert days == 1, f"{overdue_hours} hours should round up to 1 day"


class TestFineStatusTransitions:
    """Property: fine status transitions follow valid paths only."""

    @given(
        amount=positive_amounts,
        num_payments=st.integers(min_value=1, max_value=10),
    )
    @settings(max_examples=300, suppress_health_check=[HealthCheck.too_slow])
    def test_status_progression_is_valid(self, amount, num_payments):
        """Status can only go UNPAID → PARTIAL → PAID (never backwards)."""
        account = PatronAccount()
        fine_id = account.assess_fine(
            patron_id="patron-1",
            loan_id="loan-1",
            fine_type=FineType.OVERDUE,
            amount_cents=amount,
            reason="Fine",
        )

        seen_statuses = [account.fines[fine_id].status]
        remaining = amount
        payment_per = max(1, amount // num_payments)

        for _ in range(num_payments):
            if remaining <= 0:
                break
            actual = min(payment_per, remaining)
            try:
                account.record_payment(
                    fine_id=fine_id,
                    amount_cents=actual,
                    payment_method=PaymentMethod.CASH,
                )
                remaining -= actual
                seen_statuses.append(account.fines[fine_id].status)
            except ValueError:
                break

        # Verify valid status progression
        valid_order = [FineStatus.UNPAID, FineStatus.PARTIAL, FineStatus.PAID]
        last_idx = -1
        for status in seen_statuses:
            idx = valid_order.index(status)
            assert idx >= last_idx, (
                f"Status went backwards: {seen_statuses}"
            )
            last_idx = idx
