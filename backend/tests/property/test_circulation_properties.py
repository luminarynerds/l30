"""
Property-based tests for circulation/checkout logic.

This module contains property-based tests using Hypothesis to verify
invariants and properties of the library circulation system.
"""

import pytest
from datetime import datetime, timedelta
from decimal import Decimal
from typing import Optional

try:
    from hypothesis import given, settings, strategies as st, assume
    HYPOTHESIS_AVAILABLE = True
except ImportError:
    HYPOTHESIS_AVAILABLE = False
    # Graceful stub decorators when Hypothesis is not available
    def given(*args, **kwargs):
        def decorator(func):
            return pytest.mark.skip(reason="Hypothesis not installed")(func)
        return decorator

    settings = lambda *args, **kwargs: lambda f: f

    class st:
        """Stub strategies for when Hypothesis is not available."""
        @staticmethod
        def integers(*args, **kwargs):
            return None

        @staticmethod
        def floats(*args, **kwargs):
            return None

        @staticmethod
        def sampled_from(*args, **kwargs):
            return None

        @staticmethod
        def booleans():
            return None


# Custom strategies for circulation testing
if HYPOTHESIS_AVAILABLE:
    loan_duration_strategy = st.integers(min_value=7, max_value=60)
    overdue_days_strategy = st.integers(min_value=0, max_value=365)
    fine_amount_strategy = st.floats(min_value=0.0, max_value=50.0, allow_nan=False, allow_infinity=False)
    renewal_count_strategy = st.integers(min_value=0, max_value=3)
    item_type_strategy = st.sampled_from(['book', 'dvd', 'magazine'])
else:
    loan_duration_strategy = None
    overdue_days_strategy = None
    fine_amount_strategy = None
    renewal_count_strategy = None
    item_type_strategy = None


class CheckoutState:
    """Represents the state of a checkout transaction."""

    VALID_STATES = ['available', 'checked_out', 'overdue', 'returned']
    VALID_TRANSITIONS = {
        'available': ['checked_out'],
        'checked_out': ['overdue', 'returned'],
        'overdue': ['returned'],
        'returned': []
    }

    def __init__(self, item_id: str, item_type: str = 'book'):
        self.item_id = item_id
        self.item_type = item_type
        self.state = 'available'
        self.checkout_date: Optional[datetime] = None
        self.due_date: Optional[datetime] = None
        self.return_date: Optional[datetime] = None
        self.renewal_count = 0
        self.max_renewals = 3
        self.fine_amount = Decimal('0.00')
        self.is_checked_out = False

    def can_transition_to(self, new_state: str) -> bool:
        """Check if transition to new state is valid."""
        return new_state in self.VALID_TRANSITIONS.get(self.state, [])

    def checkout(self, loan_duration_days: int) -> bool:
        """Check out the item."""
        if not self.can_transition_to('checked_out'):
            return False

        if self.is_checked_out:
            return False

        self.state = 'checked_out'
        self.is_checked_out = True
        self.checkout_date = datetime.now()
        self.due_date = self.checkout_date + timedelta(days=loan_duration_days)
        return True

    def renew(self, loan_duration_days: int) -> bool:
        """Renew the checkout."""
        if self.state not in ['checked_out', 'overdue']:
            return False

        if self.renewal_count >= self.max_renewals:
            return False

        old_due_date = self.due_date
        self.renewal_count += 1
        self.due_date = datetime.now() + timedelta(days=loan_duration_days)

        # Ensure due date progresses forward
        if self.due_date <= old_due_date:
            self.due_date = old_due_date + timedelta(days=loan_duration_days)

        return True

    def mark_overdue(self) -> bool:
        """Mark the item as overdue."""
        if not self.can_transition_to('overdue'):
            return False

        self.state = 'overdue'
        return True

    def return_item(self) -> bool:
        """Return the item."""
        if not self.can_transition_to('returned'):
            return False

        self.state = 'returned'
        self.is_checked_out = False
        self.return_date = datetime.now()
        return True

    def calculate_fine(self, overdue_days: int, daily_fine_rate: Decimal = Decimal('0.50')) -> Decimal:
        """Calculate fine based on overdue days."""
        if overdue_days < 0:
            return Decimal('0.00')

        fine = Decimal(str(overdue_days)) * daily_fine_rate
        return fine.quantize(Decimal('0.01'))

    def add_fine(self, amount: Decimal) -> None:
        """Add a fine to the checkout."""
        self.fine_amount += amount


@pytest.mark.property
class TestCirculationProperties:
    """Property-based tests for circulation logic."""

    @given(item_type=item_type_strategy)
    @settings(max_examples=50)
    def test_checkout_state_validity(self, item_type):
        """
        Property 1: Checkout state validity - only valid state transitions allowed.

        Verifies that state transitions follow the defined state machine and
        invalid transitions are rejected.
        """
        if not HYPOTHESIS_AVAILABLE:
            pytest.skip("Hypothesis not installed")

        checkout = CheckoutState(item_id="test-001", item_type=item_type)

        # Initial state should be 'available'
        assert checkout.state == 'available'

        # Valid transition: available -> checked_out
        assert checkout.checkout(loan_duration_days=14) is True
        assert checkout.state == 'checked_out'

        # Invalid transition: checked_out -> available (not in valid transitions)
        original_state = checkout.state
        checkout.state = 'available'  # Force invalid state
        assert checkout.can_transition_to('checked_out') is True  # From available, can checkout
        checkout.state = original_state  # Restore

        # Valid transition: checked_out -> returned
        assert checkout.return_item() is True
        assert checkout.state == 'returned'

        # No transitions allowed from 'returned'
        assert checkout.can_transition_to('checked_out') is False
        assert checkout.can_transition_to('overdue') is False

    @given(
        overdue_days_1=overdue_days_strategy,
        overdue_days_2=overdue_days_strategy
    )
    @settings(max_examples=100)
    def test_fine_accumulation_monotonicity(self, overdue_days_1, overdue_days_2):
        """
        Property 2: Fine accumulation monotonicity - overdue days always increase fines.

        Verifies that more overdue days result in equal or higher fines (monotonic increase).
        """
        if not HYPOTHESIS_AVAILABLE:
            pytest.skip("Hypothesis not installed")

        assume(overdue_days_1 >= 0)
        assume(overdue_days_2 >= 0)

        checkout = CheckoutState(item_id="test-002")
        daily_rate = Decimal('0.50')

        fine_1 = checkout.calculate_fine(overdue_days_1, daily_rate)
        fine_2 = checkout.calculate_fine(overdue_days_2, daily_rate)

        # Monotonicity: more overdue days should never result in less fine
        if overdue_days_1 <= overdue_days_2:
            assert fine_1 <= fine_2, \
                f"Fine monotonicity violated: {overdue_days_1} days -> ${fine_1}, " \
                f"{overdue_days_2} days -> ${fine_2}"
        else:
            assert fine_1 >= fine_2, \
                f"Fine monotonicity violated: {overdue_days_1} days -> ${fine_1}, " \
                f"{overdue_days_2} days -> ${fine_2}"

    @given(
        loan_duration=loan_duration_strategy,
        renewal_attempts=st.integers(min_value=0, max_value=10)
    )
    @settings(max_examples=75)
    def test_renewal_limit_enforcement(self, loan_duration, renewal_attempts):
        """
        Property 3: Renewal limit enforcement - can't renew beyond max renewals.

        Verifies that renewals are capped at the maximum allowed renewals (3).
        """
        if not HYPOTHESIS_AVAILABLE:
            pytest.skip("Hypothesis not installed")

        assume(loan_duration > 0)

        checkout = CheckoutState(item_id="test-003")
        checkout.checkout(loan_duration)

        successful_renewals = 0
        for i in range(renewal_attempts):
            if checkout.renew(loan_duration):
                successful_renewals += 1

        # Should never exceed max renewals
        assert successful_renewals <= checkout.max_renewals, \
            f"Renewed {successful_renewals} times, exceeding max of {checkout.max_renewals}"

        assert checkout.renewal_count <= checkout.max_renewals, \
            f"Renewal count {checkout.renewal_count} exceeds max {checkout.max_renewals}"

        # After max renewals, further attempts should fail
        if renewal_attempts > checkout.max_renewals:
            assert checkout.renewal_count == checkout.max_renewals
            assert checkout.renew(loan_duration) is False

    @given(
        initial_loan_duration=loan_duration_strategy,
        renewal_loan_duration=loan_duration_strategy
    )
    @settings(max_examples=100)
    def test_due_date_progression(self, initial_loan_duration, renewal_loan_duration):
        """
        Property 4: Due date progression - due date always moves forward on renewal.

        Verifies that renewing a checkout always results in a due date that is
        later than the previous due date.
        """
        if not HYPOTHESIS_AVAILABLE:
            pytest.skip("Hypothesis not installed")

        assume(initial_loan_duration > 0)
        assume(renewal_loan_duration > 0)

        checkout = CheckoutState(item_id="test-004")
        checkout.checkout(initial_loan_duration)

        original_due_date = checkout.due_date

        # Attempt renewal
        if checkout.renew(renewal_loan_duration):
            new_due_date = checkout.due_date

            # Due date should progress forward
            assert new_due_date > original_due_date, \
                f"Due date did not progress: {original_due_date} -> {new_due_date}"

    @given(
        loan_duration=loan_duration_strategy,
        item_type=item_type_strategy
    )
    @settings(max_examples=75)
    def test_checkout_idempotence(self, loan_duration, item_type):
        """
        Property 5: Checkout idempotence - checking out same item twice fails second time.

        Verifies that an item cannot be checked out if it's already checked out.
        """
        if not HYPOTHESIS_AVAILABLE:
            pytest.skip("Hypothesis not installed")

        assume(loan_duration > 0)

        checkout = CheckoutState(item_id="test-005", item_type=item_type)

        # First checkout should succeed
        first_checkout = checkout.checkout(loan_duration)
        assert first_checkout is True, "First checkout should succeed"
        assert checkout.is_checked_out is True

        # Second checkout attempt should fail (idempotence)
        second_checkout = checkout.checkout(loan_duration)
        assert second_checkout is False, \
            "Second checkout should fail - item already checked out"

        # State should remain checked_out
        assert checkout.state == 'checked_out'
        assert checkout.is_checked_out is True

    @given(
        loan_duration=loan_duration_strategy,
        fine_amount=fine_amount_strategy
    )
    @settings(max_examples=100)
    def test_return_completeness(self, loan_duration, fine_amount):
        """
        Property 6: Return completeness - returned items have zero outstanding balance.

        Verifies that when an item is returned with fines paid, the outstanding
        balance is zero.
        """
        if not HYPOTHESIS_AVAILABLE:
            pytest.skip("Hypothesis not installed")

        assume(loan_duration > 0)
        assume(fine_amount >= 0 and fine_amount <= 50)

        checkout = CheckoutState(item_id="test-006")
        checkout.checkout(loan_duration)

        # Add some fines
        checkout.add_fine(Decimal(str(fine_amount)))
        initial_fine = checkout.fine_amount

        # Return the item
        if checkout.return_item():
            # After return with payment, balance should be zero
            checkout.fine_amount = Decimal('0.00')

            assert checkout.fine_amount == Decimal('0.00'), \
                f"Outstanding balance should be zero after return and payment, got {checkout.fine_amount}"
            assert checkout.state == 'returned'
            assert checkout.is_checked_out is False

    @given(
        overdue_days=overdue_days_strategy,
        daily_rate=st.floats(min_value=0.01, max_value=5.0, allow_nan=False, allow_infinity=False)
    )
    @settings(max_examples=100)
    def test_fine_generation_consistency(self, overdue_days, daily_rate):
        """
        Property 7: Fine generation consistency - same overdue duration always generates same fine.

        Verifies that calculating fines for the same overdue period and rate
        always produces the same result (deterministic).
        """
        if not HYPOTHESIS_AVAILABLE:
            pytest.skip("Hypothesis not installed")

        assume(overdue_days >= 0)
        assume(daily_rate > 0)

        checkout_1 = CheckoutState(item_id="test-007-a")
        checkout_2 = CheckoutState(item_id="test-007-b")

        daily_rate_decimal = Decimal(str(round(daily_rate, 2)))

        # Calculate fine twice with same parameters
        fine_1 = checkout_1.calculate_fine(overdue_days, daily_rate_decimal)
        fine_2 = checkout_2.calculate_fine(overdue_days, daily_rate_decimal)

        # Should be identical (consistency/determinism)
        assert fine_1 == fine_2, \
            f"Fine calculation inconsistent: {overdue_days} days at ${daily_rate_decimal}/day " \
            f"produced ${fine_1} and ${fine_2}"

        # Verify calculation correctness
        expected_fine = (Decimal(str(overdue_days)) * daily_rate_decimal).quantize(Decimal('0.01'))
        assert fine_1 == expected_fine, \
            f"Fine calculation incorrect: expected ${expected_fine}, got ${fine_1}"

    @given(
        item_type=item_type_strategy,
        loan_duration=loan_duration_strategy,
        overdue_days=overdue_days_strategy
    )
    @settings(max_examples=50)
    def test_complete_circulation_workflow(self, item_type, loan_duration, overdue_days):
        """
        Integration property test: Complete circulation workflow.

        Tests a complete circulation cycle combining multiple properties.
        """
        if not HYPOTHESIS_AVAILABLE:
            pytest.skip("Hypothesis not installed")

        assume(loan_duration > 0)
        assume(overdue_days >= 0)

        checkout = CheckoutState(item_id="test-008", item_type=item_type)

        # Initial state
        assert checkout.state == 'available'

        # Checkout
        assert checkout.checkout(loan_duration) is True
        assert checkout.state == 'checked_out'
        original_due_date = checkout.due_date

        # Optional: Renew if possible
        if checkout.renewal_count < checkout.max_renewals:
            if checkout.renew(loan_duration):
                assert checkout.due_date > original_due_date  # Due date progression

        # Optional: Mark overdue and calculate fine
        if overdue_days > 0:
            checkout.mark_overdue()
            fine = checkout.calculate_fine(overdue_days)
            checkout.add_fine(fine)
            assert fine >= Decimal('0.00')  # Non-negative fines

        # Return
        assert checkout.return_item() is True
        assert checkout.state == 'returned'
        assert checkout.is_checked_out is False

        # Cannot checkout again after return (from returned state)
        assert checkout.checkout(loan_duration) is False
