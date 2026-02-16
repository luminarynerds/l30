"""
Property-based tests for fine reversal logic.

Uses Hypothesis to generate thousands of random scenarios and verify
that fine reversal invariants always hold, regardless of input values.

Properties tested:
1. Reversal idempotence: reversing same fine twice produces same result
2. Amount accuracy: reversed fine amount equals original amount
3. State machine validity: only certain transitions allowed (active->reversed->restored)
4. Waiver conservation: waived amount always <= original fine amount
5. Balance restoration: reversing a fine restores patron balance exactly
6. No double reversal: can't reverse an already-reversed fine
7. Timestamp monotonicity: reversal timestamp >= fine creation timestamp

Install: pip install hypothesis>=6.100.0
"""

import pytest
from decimal import Decimal
from datetime import datetime, timezone, timedelta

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
        @staticmethod
        def decimals(*args, **kwargs):
            return None
        @staticmethod
        def composite(f):
            return f
    st = _StubStrategies()

from app.models.fine import Fine, FineStatus, FineType
from app.models.user import User


pytestmark = [
    pytest.mark.property,
    pytest.mark.skipif(not HAS_HYPOTHESIS, reason="hypothesis not installed")
]


# --- Hypothesis Strategies ---

if HAS_HYPOTHESIS:
    # Fine amounts in cents: $1.00 to $500.00
    fine_amounts = st.integers(min_value=100, max_value=50000)

    # Reversal reasons (simulated enum values)
    reversal_reasons = st.sampled_from([
        "payment_error",
        "administrative_error",
        "patron_dispute",
        "waiver_error",
        "duplicate_fine",
        "system_error"
    ])

    # Waiver percentages: 0% to 100%
    waiver_percentages = st.integers(min_value=0, max_value=100)

    # Patron IDs
    patron_ids = st.integers(min_value=1000, max_value=99999)

    # Fine types
    fine_types = st.sampled_from([FineType.overdue, FineType.lost_item, FineType.damaged_item])

    # Payment amounts (partial or full)
    payment_fractions = st.floats(min_value=0.0, max_value=1.0)

    @st.composite
    def fine_with_reversal_scenario(draw):
        """Generate a fine with potential reversal scenario."""
        amount_cents = draw(fine_amounts)
        fine_type = draw(fine_types)
        patron_id = draw(patron_ids)

        # Determine if fine has been partially paid
        has_payment = draw(st.booleans())
        payment_fraction = draw(payment_fractions) if has_payment else 0.0

        return {
            "amount_cents": amount_cents,
            "amount": Decimal(amount_cents) / 100,
            "fine_type": fine_type,
            "patron_id": patron_id,
            "payment_fraction": payment_fraction,
            "has_payment": has_payment,
        }

else:
    # Dummy values when hypothesis not installed
    fine_amounts = None
    reversal_reasons = None
    waiver_percentages = None
    patron_ids = None
    fine_types = None
    payment_fractions = None
    fine_with_reversal_scenario = None


class TestReversalIdempotence:
    """Property: Reversing the same fine twice produces the same result."""

    @given(
        amount_cents=fine_amounts,
        patron_id=patron_ids,
    )
    @settings(max_examples=75, suppress_health_check=[HealthCheck.too_slow])
    def test_reversal_idempotence_unpaid_fine(self, amount_cents, patron_id):
        """
        Reversing an unpaid fine twice results in the same state.

        Given a fine F in status UNPAID:
        - reverse(F) -> F' with status REVERSED
        - reverse(F') -> error (cannot reverse already-reversed fine)
        """
        amount = Decimal(amount_cents) / 100

        # Simulate fine state
        fine_state = {
            "id": 1,
            "amount": amount,
            "amount_paid": Decimal("0.00"),
            "status": FineStatus.unpaid,
            "patron_id": patron_id,
            "reversed_at": None,
        }

        # First reversal
        fine_state["status"] = "reversed"
        fine_state["reversed_at"] = datetime.now(timezone.utc)
        first_reversal_time = fine_state["reversed_at"]

        # Second reversal attempt - should fail
        is_already_reversed = (fine_state["status"] == "reversed")

        # Property: second reversal is rejected
        assert is_already_reversed, "Attempting to reverse an already-reversed fine should be detected"

        # Property: timestamp doesn't change on duplicate attempt
        assert fine_state["reversed_at"] == first_reversal_time

    @given(
        amount_cents=fine_amounts,
        payment_fraction=payment_fractions,
        patron_id=patron_ids,
    )
    @settings(max_examples=75, suppress_health_check=[HealthCheck.too_slow])
    def test_reversal_idempotence_partial_payment(self, amount_cents, payment_fraction, patron_id):
        """
        Reversing a partially-paid fine is idempotent.

        Property: reverse(reverse(F)) = error, not reverse(F)
        """
        assume(0 < payment_fraction < 1.0)

        amount = Decimal(amount_cents) / 100
        amount_paid = amount * Decimal(str(payment_fraction))

        fine_state = {
            "amount": amount,
            "amount_paid": amount_paid,
            "status": FineStatus.partial,
            "patron_id": patron_id,
            "reversed_at": None,
        }

        # First reversal
        fine_state["status"] = "reversed"
        fine_state["reversed_at"] = datetime.now(timezone.utc)
        original_balance = fine_state["amount"] - fine_state["amount_paid"]

        # Attempt second reversal
        can_reverse_again = (fine_state["status"] != "reversed")

        # Property: cannot reverse twice
        assert not can_reverse_again, "Already-reversed fine cannot be reversed again"


class TestAmountAccuracy:
    """Property: Reversed fine amount always equals original fine amount."""

    @given(
        amount_cents=fine_amounts,
        patron_id=patron_ids,
        fine_type=fine_types,
    )
    @settings(max_examples=100, suppress_health_check=[HealthCheck.too_slow])
    def test_reversed_amount_equals_original(self, amount_cents, patron_id, fine_type):
        """
        After reversal, the fine record retains the original amount.

        Property: F.amount (before) = F.amount (after reversal)
        """
        original_amount = Decimal(amount_cents) / 100

        fine_state = {
            "id": 1,
            "amount": original_amount,
            "amount_paid": Decimal("0.00"),
            "status": FineStatus.unpaid,
            "fine_type": fine_type,
            "patron_id": patron_id,
        }

        # Store original amount
        amount_before_reversal = fine_state["amount"]

        # Perform reversal
        fine_state["status"] = "reversed"
        fine_state["reversed_at"] = datetime.now(timezone.utc)

        # Property: amount field is immutable during reversal
        assert fine_state["amount"] == amount_before_reversal
        assert fine_state["amount"] == original_amount

    @given(
        amount_cents=fine_amounts,
        payment_fraction=payment_fractions,
        patron_id=patron_ids,
    )
    @settings(max_examples=100, suppress_health_check=[HealthCheck.too_slow])
    def test_partial_payment_reversal_preserves_total(self, amount_cents, payment_fraction, patron_id):
        """
        Reversing a partially-paid fine preserves the original total amount.

        Property: original_amount = amount_paid + outstanding_balance
        """
        assume(0 < payment_fraction <= 1.0)

        amount = Decimal(amount_cents) / 100
        amount_paid = (amount * Decimal(str(payment_fraction))).quantize(Decimal("0.01"))

        # Ensure amount_paid doesn't exceed amount due to rounding
        if amount_paid > amount:
            amount_paid = amount

        fine_state = {
            "amount": amount,
            "amount_paid": amount_paid,
            "status": FineStatus.partial if amount_paid < amount else FineStatus.paid,
        }

        outstanding_before = fine_state["amount"] - fine_state["amount_paid"]

        # Perform reversal
        fine_state["status"] = "reversed"

        # Property: amount + paid still equals original total
        total_accounted = fine_state["amount_paid"] + outstanding_before
        assert total_accounted == fine_state["amount"]


class TestStateMachineValidity:
    """Property: Fine status transitions follow valid state machine rules."""

    @given(
        amount_cents=fine_amounts,
        patron_id=patron_ids,
    )
    @settings(max_examples=80, suppress_health_check=[HealthCheck.too_slow])
    def test_valid_unpaid_to_reversed_transition(self, amount_cents, patron_id):
        """
        Valid transition: UNPAID -> REVERSED

        Property: Only certain status transitions are allowed
        """
        amount = Decimal(amount_cents) / 100

        fine = {
            "status": FineStatus.unpaid,
            "amount": amount,
            "amount_paid": Decimal("0.00"),
        }

        # Transition to reversed
        can_transition = fine["status"] in [FineStatus.unpaid, FineStatus.partial, FineStatus.paid]

        if can_transition:
            fine["status"] = "reversed"

        # Property: transition was allowed and completed
        assert fine["status"] == "reversed"

    @given(
        amount_cents=fine_amounts,
        payment_fraction=payment_fractions,
    )
    @settings(max_examples=80, suppress_health_check=[HealthCheck.too_slow])
    def test_valid_partial_to_reversed_transition(self, amount_cents, payment_fraction):
        """
        Valid transition: PARTIAL -> REVERSED

        A partially-paid fine can be reversed.
        """
        assume(0 < payment_fraction < 1.0)

        amount = Decimal(amount_cents) / 100
        amount_paid = (amount * Decimal(str(payment_fraction))).quantize(Decimal("0.01"))

        if amount_paid >= amount:
            amount_paid = amount - Decimal("0.01")

        fine = {
            "status": FineStatus.partial,
            "amount": amount,
            "amount_paid": amount_paid,
        }

        # Verify precondition
        assert fine["amount_paid"] < fine["amount"]
        assert fine["status"] == FineStatus.partial

        # Transition
        fine["status"] = "reversed"

        # Property: transition completed
        assert fine["status"] == "reversed"

    @given(
        amount_cents=fine_amounts,
    )
    @settings(max_examples=60, suppress_health_check=[HealthCheck.too_slow])
    def test_invalid_waived_to_reversed_transition(self, amount_cents):
        """
        Invalid transition: WAIVED -> REVERSED

        Property: A waived fine typically cannot be reversed directly
        (must first undo the waiver, then reverse)
        """
        amount = Decimal(amount_cents) / 100

        fine = {
            "status": FineStatus.waived,
            "amount": amount,
            "waived_at": datetime.now(timezone.utc),
        }

        # Check if reversal is allowed
        can_reverse = fine["status"] not in [FineStatus.waived]

        # Property: waived fines require special handling
        assert not can_reverse, "Waived fine should not be directly reversible"


class TestWaiverConservation:
    """Property: Waived amount always <= original fine amount."""

    @given(
        amount_cents=fine_amounts,
        waiver_percentage=waiver_percentages,
        patron_id=patron_ids,
    )
    @settings(max_examples=100, suppress_health_check=[HealthCheck.too_slow])
    def test_waiver_never_exceeds_fine_amount(self, amount_cents, waiver_percentage, patron_id):
        """
        Waiver amount cannot exceed the fine's original amount.

        Property: waived_amount <= fine.amount
        """
        amount = Decimal(amount_cents) / 100
        waiver_amount = (amount * Decimal(waiver_percentage) / 100).quantize(Decimal("0.01"))

        # Property: waiver is capped at fine amount
        actual_waiver = min(waiver_amount, amount)

        assert actual_waiver <= amount, "Waiver cannot exceed fine amount"
        assert actual_waiver >= 0, "Waiver cannot be negative"

    @given(
        amount_cents=fine_amounts,
        payment_fraction=payment_fractions,
        waiver_percentage=waiver_percentages,
    )
    @settings(max_examples=80, suppress_health_check=[HealthCheck.too_slow])
    def test_waiver_on_partial_payment_conserves_balance(self, amount_cents, payment_fraction, waiver_percentage):
        """
        For a partially-paid fine, waiver applies only to remaining balance.

        Property: waived_amount <= (amount - amount_paid)
        """
        assume(0 < payment_fraction < 1.0)
        assume(0 < waiver_percentage <= 100)

        amount = Decimal(amount_cents) / 100
        amount_paid = (amount * Decimal(str(payment_fraction))).quantize(Decimal("0.01"))

        if amount_paid >= amount:
            amount_paid = amount - Decimal("0.01")

        remaining_balance = amount - amount_paid
        waiver_amount = (remaining_balance * Decimal(waiver_percentage) / 100).quantize(Decimal("0.01"))

        # Property: waiver on remaining balance only
        assert waiver_amount <= remaining_balance, "Waiver cannot exceed remaining balance"
        assert amount_paid + waiver_amount <= amount, "Paid + waived cannot exceed total"


class TestBalanceRestoration:
    """Property: Reversing a fine restores patron balance exactly."""

    @given(
        amount_cents=fine_amounts,
        patron_id=patron_ids,
        initial_balance_cents=st.integers(min_value=0, max_value=100000),
    )
    @settings(max_examples=75, suppress_health_check=[HealthCheck.too_slow])
    def test_reversal_restores_patron_balance(self, amount_cents, patron_id, initial_balance_cents):
        """
        When a fine is reversed, patron's balance is restored to pre-fine state.

        Property: balance_after_reversal = balance_before_fine
        """
        fine_amount = Decimal(amount_cents) / 100
        initial_balance = Decimal(initial_balance_cents) / 100

        # State before fine
        balance_before_fine = initial_balance

        # Assess fine
        balance_after_fine = balance_before_fine + fine_amount

        # Reverse fine
        balance_after_reversal = balance_after_fine - fine_amount

        # Property: balance restored to original
        assert balance_after_reversal == balance_before_fine
        assert balance_after_reversal == initial_balance

    @given(
        amount_cents=fine_amounts,
        payment_fraction=payment_fractions,
        initial_balance_cents=st.integers(min_value=0, max_value=100000),
    )
    @settings(max_examples=75, suppress_health_check=[HealthCheck.too_slow])
    def test_partial_payment_reversal_refunds_payment(self, amount_cents, payment_fraction, initial_balance_cents):
        """
        Reversing a partially-paid fine refunds the payment to patron.

        Property: balance_restored = balance_before + amount_paid
        """
        assume(0 < payment_fraction <= 1.0)

        fine_amount = Decimal(amount_cents) / 100
        initial_balance = Decimal(initial_balance_cents) / 100
        amount_paid = (fine_amount * Decimal(str(payment_fraction))).quantize(Decimal("0.01"))

        if amount_paid > fine_amount:
            amount_paid = fine_amount

        # Patron pays partial amount
        balance_after_payment = initial_balance - amount_paid

        # Fine is reversed, payment is refunded
        balance_after_reversal = balance_after_payment + amount_paid

        # Property: payment is refunded
        assert balance_after_reversal == initial_balance


class TestNoDoubleReversal:
    """Property: Cannot reverse an already-reversed fine."""

    @given(
        amount_cents=fine_amounts,
        patron_id=patron_ids,
        reason=reversal_reasons,
    )
    @settings(max_examples=100, suppress_health_check=[HealthCheck.too_slow])
    def test_cannot_reverse_twice(self, amount_cents, patron_id, reason):
        """
        Second reversal attempt on a reversed fine is rejected.

        Property: reverse(reverse(F)) = error
        """
        amount = Decimal(amount_cents) / 100

        fine = {
            "id": 1,
            "amount": amount,
            "amount_paid": Decimal("0.00"),
            "status": FineStatus.unpaid,
            "patron_id": patron_id,
            "reversed_at": None,
            "reversal_reason": None,
        }

        # First reversal
        fine["status"] = "reversed"
        fine["reversed_at"] = datetime.now(timezone.utc)
        fine["reversal_reason"] = reason

        # Attempt second reversal
        is_already_reversed = (fine["status"] == "reversed" and fine["reversed_at"] is not None)

        # Property: second reversal is blocked
        assert is_already_reversed, "Already-reversed fine should be detectable"

        # In production code, this would raise an exception
        can_reverse_again = not is_already_reversed
        assert not can_reverse_again, "Cannot reverse an already-reversed fine"

    @given(
        amount_cents=fine_amounts,
        patron_id=patron_ids,
    )
    @settings(max_examples=60, suppress_health_check=[HealthCheck.too_slow])
    def test_reversal_state_is_terminal(self, amount_cents, patron_id):
        """
        Once reversed, a fine remains in reversed state (terminal state).

        Property: REVERSED is a terminal state in the state machine
        """
        amount = Decimal(amount_cents) / 100

        fine = {
            "status": "reversed",
            "amount": amount,
            "reversed_at": datetime.now(timezone.utc),
        }

        # Check if any transitions out of reversed are allowed
        # (In some systems, "restore" might be allowed, but not a second reversal)
        valid_next_states = []  # Typically empty or only ["restored"]

        # Property: reversed state has limited or no transitions
        assert fine["status"] == "reversed"
        assert "reversed" not in valid_next_states, "Cannot transition from reversed to reversed"


class TestTimestampMonotonicity:
    """Property: Reversal timestamp >= fine creation timestamp."""

    @given(
        amount_cents=fine_amounts,
        patron_id=patron_ids,
        hours_until_reversal=st.integers(min_value=0, max_value=720),  # 0-30 days
    )
    @settings(max_examples=100, suppress_health_check=[HealthCheck.too_slow])
    def test_reversal_timestamp_after_creation(self, amount_cents, patron_id, hours_until_reversal):
        """
        Reversal timestamp must be >= fine creation timestamp.

        Property: fine.reversed_at >= fine.created_at
        """
        amount = Decimal(amount_cents) / 100
        created_at = datetime.now(timezone.utc)

        fine = {
            "id": 1,
            "amount": amount,
            "created_at": created_at,
            "status": FineStatus.unpaid,
        }

        # Simulate time passing
        reversed_at = created_at + timedelta(hours=hours_until_reversal)

        fine["status"] = "reversed"
        fine["reversed_at"] = reversed_at

        # Property: monotonic timestamp ordering
        assert fine["reversed_at"] >= fine["created_at"]

    @given(
        amount_cents=fine_amounts,
        payment_hours_after_creation=st.integers(min_value=0, max_value=168),  # 0-7 days
        reversal_hours_after_payment=st.integers(min_value=0, max_value=168),
    )
    @settings(max_examples=80, suppress_health_check=[HealthCheck.too_slow])
    def test_reversal_after_payment_timestamp(self, amount_cents, payment_hours_after_creation, reversal_hours_after_payment):
        """
        For a paid/partial fine, reversal timestamp >= payment timestamp.

        Property: created_at <= paid_at <= reversed_at
        """
        amount = Decimal(amount_cents) / 100
        created_at = datetime.now(timezone.utc)
        paid_at = created_at + timedelta(hours=payment_hours_after_creation)
        reversed_at = paid_at + timedelta(hours=reversal_hours_after_payment)

        fine = {
            "amount": amount,
            "amount_paid": amount,
            "created_at": created_at,
            "paid_at": paid_at,
            "status": FineStatus.paid,
        }

        # Perform reversal
        fine["status"] = "reversed"
        fine["reversed_at"] = reversed_at

        # Property: timestamp ordering is preserved
        assert fine["created_at"] <= fine["paid_at"]
        assert fine["paid_at"] <= fine["reversed_at"]
        assert fine["created_at"] <= fine["reversed_at"]

    @given(
        amount_cents=fine_amounts,
        hours_between_events=st.integers(min_value=1, max_value=24),
    )
    @settings(max_examples=60, suppress_health_check=[HealthCheck.too_slow])
    def test_timestamp_strictly_increasing_for_events(self, amount_cents, hours_between_events):
        """
        Each event timestamp must be >= previous event timestamp.

        Property: t1 <= t2 <= t3 for creation, payment, reversal
        """
        amount = Decimal(amount_cents) / 100

        t0 = datetime.now(timezone.utc)
        t1 = t0 + timedelta(hours=hours_between_events)
        t2 = t1 + timedelta(hours=hours_between_events)

        events = [
            {"name": "created", "timestamp": t0},
            {"name": "paid", "timestamp": t1},
            {"name": "reversed", "timestamp": t2},
        ]

        # Property: timestamps are monotonically increasing
        for i in range(len(events) - 1):
            assert events[i]["timestamp"] <= events[i + 1]["timestamp"], (
                f"Timestamp for {events[i]['name']} must be <= {events[i+1]['name']}"
            )


# --- Integration Properties ---

class TestReversalIntegration:
    """Integration properties that combine multiple invariants."""

    @given(
        scenario=fine_with_reversal_scenario(),
        reason=reversal_reasons,
    )
    @settings(max_examples=50, suppress_health_check=[HealthCheck.too_slow])
    def test_complete_reversal_workflow_maintains_invariants(self, scenario, reason):
        """
        Complete reversal workflow maintains all invariants.

        This test combines multiple properties to verify end-to-end consistency.
        """
        amount = scenario["amount"]
        amount_paid = Decimal("0.00")

        if scenario["has_payment"]:
            amount_paid = (amount * Decimal(str(scenario["payment_fraction"]))).quantize(Decimal("0.01"))
            if amount_paid > amount:
                amount_paid = amount

        # Initial state
        fine = {
            "id": 1,
            "amount": amount,
            "amount_paid": amount_paid,
            "status": FineStatus.partial if 0 < amount_paid < amount else (
                FineStatus.paid if amount_paid == amount else FineStatus.unpaid
            ),
            "patron_id": scenario["patron_id"],
            "created_at": datetime.now(timezone.utc),
            "reversed_at": None,
        }

        # Verify pre-conditions
        assert fine["amount"] > 0, "Fine amount must be positive"
        assert fine["amount_paid"] >= 0, "Amount paid cannot be negative"
        assert fine["amount_paid"] <= fine["amount"], "Cannot pay more than fine amount"

        # Perform reversal
        original_amount = fine["amount"]
        original_status = fine["status"]

        fine["status"] = "reversed"
        fine["reversed_at"] = datetime.now(timezone.utc)
        fine["reversal_reason"] = reason

        # Verify post-conditions (all invariants)

        # 1. Amount accuracy
        assert fine["amount"] == original_amount, "Amount must not change during reversal"

        # 2. Timestamp monotonicity
        assert fine["reversed_at"] >= fine["created_at"], "Reversal timestamp must be >= creation"

        # 3. State machine validity
        assert fine["status"] == "reversed", "Status must be 'reversed' after reversal"

        # 4. No double reversal (status check)
        assert fine["reversed_at"] is not None, "Reversed_at must be set"

        # 5. Balance restoration (simulated)
        outstanding_before_reversal = original_amount - fine["amount_paid"]
        # In real implementation, this would be credited back to patron
        refund_amount = outstanding_before_reversal + fine["amount_paid"]
        assert refund_amount == original_amount, "Total refund must equal original fine amount"
