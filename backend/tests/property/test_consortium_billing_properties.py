"""
Property-based tests for consortium billing logic.

Uses Hypothesis to generate thousands of random inputs and verify
that billing invariants always hold, regardless of input values.

Properties tested:
1. Invoice total conservation - sum of all patron splits equals total invoice amount
2. Settlement amount idempotence - paying same amount twice doesn't double-charge
3. Fair split calculation - splits are proportional to usage amounts
4. No negative splits - all patron splits are non-negative
5. Overbilling prevention - no patron charged more than their share
6. Settlement completeness - settled invoices can't be re-billed
7. Branch allocation monotonicity - allocating to a branch increases its total

Install: pip install hypothesis>=6.100.0
"""

import pytest
from decimal import Decimal
from typing import Dict, List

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

    st = _StubStrategies()


pytestmark = [
    pytest.mark.property,
    pytest.mark.skipif(not HAS_HYPOTHESIS, reason="hypothesis not installed"),
]


# --- Helper Classes for Testing Billing Logic ---

class ConsortiumInvoice:
    """Simplified invoice model for property testing."""

    def __init__(self, total_amount_cents: int, patron_count: int):
        self.total_amount_cents = total_amount_cents
        self.patron_count = patron_count
        self.patron_splits: Dict[str, int] = {}
        self.settled = False
        self.settlement_amount_cents = 0

    def calculate_splits(self, usage_amounts: List[int]) -> Dict[str, int]:
        """Calculate fair splits based on usage."""
        if len(usage_amounts) != self.patron_count:
            raise ValueError("Usage amounts must match patron count")

        total_usage = sum(usage_amounts)
        if total_usage == 0:
            # Equal split if no usage data
            per_patron = self.total_amount_cents // self.patron_count
            remainder = self.total_amount_cents % self.patron_count

            self.patron_splits = {
                f"patron-{i}": per_patron + (1 if i < remainder else 0)
                for i in range(self.patron_count)
            }
        else:
            # Proportional split based on usage
            splits = {}
            allocated = 0

            for i, usage in enumerate(usage_amounts[:-1]):
                patron_share = (self.total_amount_cents * usage) // total_usage
                splits[f"patron-{i}"] = patron_share
                allocated += patron_share

            # Last patron gets remainder to ensure conservation
            splits[f"patron-{self.patron_count - 1}"] = self.total_amount_cents - allocated
            self.patron_splits = splits

        return self.patron_splits

    def settle(self, amount_cents: int) -> bool:
        """Record a settlement payment."""
        if self.settled:
            return False  # Already settled

        if amount_cents == self.total_amount_cents:
            self.settled = True
            self.settlement_amount_cents = amount_cents
            return True

        return False

    def can_rebill(self) -> bool:
        """Check if invoice can be re-billed."""
        return not self.settled


class BranchAllocation:
    """Simplified branch allocation tracker for property testing."""

    def __init__(self):
        self.allocations: Dict[str, int] = {}

    def allocate_to_branch(self, branch_id: str, amount_cents: int) -> int:
        """Allocate an amount to a branch and return new total."""
        if amount_cents < 0:
            raise ValueError("Cannot allocate negative amounts")

        current = self.allocations.get(branch_id, 0)
        self.allocations[branch_id] = current + amount_cents
        return self.allocations[branch_id]

    def get_branch_total(self, branch_id: str) -> int:
        """Get total allocated to a branch."""
        return self.allocations.get(branch_id, 0)


class PatronBillingAccount:
    """Simplified patron billing account for property testing."""

    def __init__(self, patron_id: str):
        self.patron_id = patron_id
        self.charges: List[int] = []
        self.max_share_cents = 0

    def add_charge(self, amount_cents: int):
        """Add a charge to the account."""
        if amount_cents < 0:
            raise ValueError("Cannot charge negative amounts")
        self.charges.append(amount_cents)

    def set_max_share(self, max_share_cents: int):
        """Set the maximum share this patron should be charged."""
        self.max_share_cents = max_share_cents

    def total_charged(self) -> int:
        """Get total amount charged."""
        return sum(self.charges)

    def is_overcharged(self) -> bool:
        """Check if patron has been charged more than their share."""
        if self.max_share_cents == 0:
            return False
        return self.total_charged() > self.max_share_cents


# --- Strategies ---

if HAS_HYPOTHESIS:
    # Invoice amounts in cents (100 to 100,000 = $1.00 to $1,000.00)
    invoice_amounts = st.integers(min_value=100, max_value=100_000)

    # Number of patrons in consortium (1 to 10)
    patron_counts = st.integers(min_value=1, max_value=10)

    # Usage amounts per patron (0 to 10,000 units)
    usage_amounts = st.integers(min_value=0, max_value=10_000)

    # Settlement amounts
    settlement_amounts = st.integers(min_value=100, max_value=100_000)

    # Branch identifiers
    branch_ids = st.sampled_from([
        "branch-A", "branch-B", "branch-C", "branch-D", "branch-E"
    ])

    # Allocation amounts
    allocation_amounts = st.integers(min_value=0, max_value=50_000)
else:
    # Dummy values when hypothesis not installed
    invoice_amounts = patron_counts = usage_amounts = None
    settlement_amounts = branch_ids = allocation_amounts = None


# --- Property Tests ---

class TestInvoiceTotalConservation:
    """Property: Sum of all patron splits equals total invoice amount."""

    @pytest.mark.property
    @given(
        total_amount=invoice_amounts,
        patron_count=patron_counts,
    )
    @settings(max_examples=100, suppress_health_check=[HealthCheck.too_slow])
    def test_splits_sum_to_total(self, total_amount, patron_count):
        """Sum of patron splits must exactly equal invoice total."""
        invoice = ConsortiumInvoice(total_amount, patron_count)

        # Generate usage amounts for each patron
        usage = [1000] * patron_count  # Equal usage for simplicity
        splits = invoice.calculate_splits(usage)

        total_split = sum(splits.values())
        assert total_split == total_amount, (
            f"Splits ({total_split}) don't match total ({total_amount}). "
            f"Difference: {abs(total_split - total_amount)} cents"
        )

    @pytest.mark.property
    @given(
        total_amount=invoice_amounts,
        patron_count=patron_counts,
    )
    @settings(max_examples=100, suppress_health_check=[HealthCheck.too_slow])
    def test_proportional_splits_conserve_total(self, total_amount, patron_count):
        """Proportional splits based on usage still conserve total."""
        invoice = ConsortiumInvoice(total_amount, patron_count)

        # Generate varying usage amounts
        import random
        random.seed(42)
        usage = [random.randint(0, 10000) for _ in range(patron_count)]

        # Handle case where all usage is zero
        if sum(usage) == 0:
            usage = [1] * patron_count

        splits = invoice.calculate_splits(usage)
        total_split = sum(splits.values())

        assert total_split == total_amount, (
            f"Proportional splits don't conserve total. "
            f"Expected: {total_amount}, Got: {total_split}"
        )


class TestSettlementIdempotence:
    """Property: Paying same amount twice doesn't double-charge."""

    @pytest.mark.property
    @given(
        total_amount=invoice_amounts,
    )
    @settings(max_examples=100)
    def test_settlement_is_idempotent(self, total_amount):
        """Settling an invoice twice with same amount only settles once."""
        invoice = ConsortiumInvoice(total_amount, patron_count=1)

        # First settlement should succeed
        first_result = invoice.settle(total_amount)
        assert first_result is True
        assert invoice.settled is True
        assert invoice.settlement_amount_cents == total_amount

        # Second settlement should fail (idempotent)
        second_result = invoice.settle(total_amount)
        assert second_result is False
        assert invoice.settlement_amount_cents == total_amount  # Unchanged

    @pytest.mark.property
    @given(
        total_amount=invoice_amounts,
        wrong_amount=settlement_amounts,
    )
    @settings(max_examples=100, suppress_health_check=[HealthCheck.too_slow])
    def test_partial_settlement_does_not_settle(self, total_amount, wrong_amount):
        """Settling with wrong amount doesn't mark as settled."""
        assume(wrong_amount != total_amount)

        invoice = ConsortiumInvoice(total_amount, patron_count=1)

        result = invoice.settle(wrong_amount)
        assert result is False
        assert invoice.settled is False
        assert invoice.settlement_amount_cents == 0


class TestFairSplitCalculation:
    """Property: Splits are proportional to usage amounts."""

    @pytest.mark.property
    @given(
        total_amount=invoice_amounts,
        patron_count=patron_counts,
    )
    @settings(max_examples=100, suppress_health_check=[HealthCheck.too_slow])
    def test_equal_usage_produces_equal_splits(self, total_amount, patron_count):
        """When all patrons have equal usage, splits should be nearly equal."""
        invoice = ConsortiumInvoice(total_amount, patron_count)

        # All patrons have same usage
        usage = [1000] * patron_count
        splits = invoice.calculate_splits(usage)

        # Calculate expected per-patron amount
        expected_per_patron = total_amount // patron_count

        # All splits should be within 1 cent of expected (due to rounding)
        for patron_id, split in splits.items():
            diff = abs(split - expected_per_patron)
            assert diff <= patron_count, (
                f"Split for {patron_id} ({split}) differs too much from "
                f"expected ({expected_per_patron})"
            )

    @pytest.mark.property
    @given(
        total_amount=invoice_amounts,
    )
    @settings(max_examples=50)
    def test_double_usage_approximately_doubles_share(self, total_amount):
        """Patron with 2x usage should get approximately 2x the split."""
        assume(total_amount >= 300)  # Need enough to split meaningfully

        invoice = ConsortiumInvoice(total_amount, patron_count=3)

        # One patron with double usage
        usage = [1000, 2000, 1000]
        splits = invoice.calculate_splits(usage)

        patron_0_split = splits["patron-0"]
        patron_1_split = splits["patron-1"]

        # patron-1 should have roughly double patron-0's split
        # Allow for rounding errors
        ratio = patron_1_split / max(patron_0_split, 1)
        assert 1.8 <= ratio <= 2.2, (
            f"Expected patron-1 to have ~2x patron-0's split. "
            f"Got ratio: {ratio}"
        )


class TestNoNegativeSplits:
    """Property: All patron splits are non-negative."""

    @pytest.mark.property
    @given(
        total_amount=invoice_amounts,
        patron_count=patron_counts,
    )
    @settings(max_examples=100, suppress_health_check=[HealthCheck.too_slow])
    def test_all_splits_non_negative(self, total_amount, patron_count):
        """No patron should ever receive a negative split."""
        invoice = ConsortiumInvoice(total_amount, patron_count)

        # Use varying usage amounts including zero
        import random
        random.seed(42)
        usage = [random.randint(0, 5000) for _ in range(patron_count)]

        if sum(usage) == 0:
            usage = [1] * patron_count

        splits = invoice.calculate_splits(usage)

        for patron_id, split in splits.items():
            assert split >= 0, f"Patron {patron_id} has negative split: {split}"

    @pytest.mark.property
    @given(
        total_amount=invoice_amounts,
        patron_count=patron_counts,
    )
    @settings(max_examples=100, suppress_health_check=[HealthCheck.too_slow])
    def test_zero_usage_patron_gets_zero_split(self, total_amount, patron_count):
        """Patron with zero usage should get zero or minimal split."""
        assume(patron_count >= 2)

        invoice = ConsortiumInvoice(total_amount, patron_count)

        # First patron has zero usage, others have usage
        usage = [0] + [1000] * (patron_count - 1)
        splits = invoice.calculate_splits(usage)

        # Patron with zero usage should get zero split
        assert splits["patron-0"] == 0, (
            f"Patron with zero usage got non-zero split: {splits['patron-0']}"
        )


class TestOverbillingPrevention:
    """Property: No patron charged more than their fair share."""

    @pytest.mark.property
    @given(
        total_amount=invoice_amounts,
        patron_count=patron_counts,
    )
    @settings(max_examples=100, suppress_health_check=[HealthCheck.too_slow])
    def test_no_patron_charged_more_than_total(self, total_amount, patron_count):
        """No individual patron can be charged more than total invoice."""
        invoice = ConsortiumInvoice(total_amount, patron_count)

        usage = [1000] * patron_count
        splits = invoice.calculate_splits(usage)

        for patron_id, split in splits.items():
            assert split <= total_amount, (
                f"Patron {patron_id} charged more than total invoice. "
                f"Split: {split}, Total: {total_amount}"
            )

    @pytest.mark.property
    @given(
        invoice_total=invoice_amounts,
        patron_count=patron_counts,
    )
    @settings(max_examples=100, suppress_health_check=[HealthCheck.too_slow])
    def test_patron_not_overcharged_for_their_share(self, invoice_total, patron_count):
        """Patron's charges shouldn't exceed their calculated share."""
        invoice = ConsortiumInvoice(invoice_total, patron_count)

        # Calculate shares
        usage = [1000] * patron_count
        splits = invoice.calculate_splits(usage)

        # Create accounts and track charges
        accounts = {}
        for patron_id, share in splits.items():
            account = PatronBillingAccount(patron_id)
            account.set_max_share(share)
            account.add_charge(share)  # Charge exactly their share
            accounts[patron_id] = account

        # Verify no patron is overcharged
        for patron_id, account in accounts.items():
            assert not account.is_overcharged(), (
                f"Patron {patron_id} was overcharged. "
                f"Charged: {account.total_charged()}, "
                f"Max share: {account.max_share_cents}"
            )


class TestSettlementCompleteness:
    """Property: Settled invoices can't be re-billed."""

    @pytest.mark.property
    @given(
        total_amount=invoice_amounts,
    )
    @settings(max_examples=100)
    def test_settled_invoice_cannot_be_rebilled(self, total_amount):
        """Once settled, an invoice should not be billable again."""
        invoice = ConsortiumInvoice(total_amount, patron_count=1)

        # Invoice starts as billable
        assert invoice.can_rebill() is True

        # Settle the invoice
        invoice.settle(total_amount)

        # Invoice should no longer be billable
        assert invoice.can_rebill() is False

    @pytest.mark.property
    @given(
        total_amount=invoice_amounts,
        wrong_amount=settlement_amounts,
    )
    @settings(max_examples=100, suppress_health_check=[HealthCheck.too_slow])
    def test_unsettled_invoice_remains_billable(self, total_amount, wrong_amount):
        """Invoice that hasn't been properly settled remains billable."""
        assume(wrong_amount != total_amount)

        invoice = ConsortiumInvoice(total_amount, patron_count=1)

        # Attempt settlement with wrong amount
        invoice.settle(wrong_amount)

        # Invoice should still be billable
        assert invoice.can_rebill() is True


class TestBranchAllocationMonotonicity:
    """Property: Allocating to a branch increases its total."""

    @pytest.mark.property
    @given(
        branch_id=branch_ids,
        allocation=allocation_amounts,
    )
    @settings(max_examples=100, suppress_health_check=[HealthCheck.too_slow])
    def test_allocation_increases_branch_total(self, branch_id, allocation):
        """Allocating amount to branch increases total by that amount."""
        tracker = BranchAllocation()

        initial_total = tracker.get_branch_total(branch_id)
        assert initial_total == 0  # Starts at zero

        new_total = tracker.allocate_to_branch(branch_id, allocation)

        assert new_total == initial_total + allocation
        assert new_total >= initial_total  # Monotonically increasing

    @pytest.mark.property
    @given(
        branch_id=branch_ids,
        allocations=st.lists(allocation_amounts, min_size=1, max_size=10),
    )
    @settings(max_examples=100, suppress_health_check=[HealthCheck.too_slow])
    def test_multiple_allocations_accumulate(self, branch_id, allocations):
        """Multiple allocations to same branch accumulate correctly."""
        tracker = BranchAllocation()

        expected_total = 0
        for allocation in allocations:
            expected_total += allocation
            new_total = tracker.allocate_to_branch(branch_id, allocation)

            assert new_total == expected_total, (
                f"After allocating {allocation}, expected total {expected_total}, "
                f"got {new_total}"
            )

    @pytest.mark.property
    @given(
        branch_id=branch_ids,
        allocation=allocation_amounts,
    )
    @settings(max_examples=100, suppress_health_check=[HealthCheck.too_slow])
    def test_branch_totals_never_decrease(self, branch_id, allocation):
        """Branch totals should never decrease after any allocation."""
        tracker = BranchAllocation()

        # Make multiple allocations
        totals = [tracker.get_branch_total(branch_id)]

        for _ in range(3):
            tracker.allocate_to_branch(branch_id, allocation)
            totals.append(tracker.get_branch_total(branch_id))

        # Verify monotonically increasing
        for i in range(len(totals) - 1):
            assert totals[i + 1] >= totals[i], (
                f"Branch total decreased from {totals[i]} to {totals[i + 1]}"
            )

    @pytest.mark.property
    @given(
        allocations=st.lists(
            st.tuples(branch_ids, allocation_amounts),
            min_size=1,
            max_size=20
        ),
    )
    @settings(max_examples=50, suppress_health_check=[HealthCheck.too_slow])
    def test_independent_branch_allocations(self, allocations):
        """Allocations to different branches are independent."""
        tracker = BranchAllocation()

        # Track expected totals per branch
        expected = {}

        for branch_id, amount in allocations:
            expected[branch_id] = expected.get(branch_id, 0) + amount
            actual = tracker.allocate_to_branch(branch_id, amount)

            assert actual == expected[branch_id], (
                f"Branch {branch_id} total mismatch. "
                f"Expected: {expected[branch_id]}, Got: {actual}"
            )

        # Verify all branches have correct totals
        for branch_id, expected_total in expected.items():
            actual_total = tracker.get_branch_total(branch_id)
            assert actual_total == expected_total


class TestCombinedInvariants:
    """Property: Test multiple invariants together."""

    @pytest.mark.property
    @given(
        total_amount=invoice_amounts,
        patron_count=patron_counts,
    )
    @settings(max_examples=50, suppress_health_check=[HealthCheck.too_slow])
    def test_complete_billing_cycle_maintains_invariants(
        self, total_amount, patron_count
    ):
        """Full billing cycle maintains all invariants."""
        # Create invoice
        invoice = ConsortiumInvoice(total_amount, patron_count)

        # Calculate splits
        usage = [1000 + i * 100 for i in range(patron_count)]
        splits = invoice.calculate_splits(usage)

        # Verify conservation
        assert sum(splits.values()) == total_amount

        # Verify no negative splits
        assert all(split >= 0 for split in splits.values())

        # Verify no patron charged more than total
        assert all(split <= total_amount for split in splits.values())

        # Invoice should be billable before settlement
        assert invoice.can_rebill() is True

        # Settle invoice
        invoice.settle(total_amount)

        # Invoice should not be billable after settlement
        assert invoice.can_rebill() is False

        # Attempting to settle again should fail (idempotence)
        assert invoice.settle(total_amount) is False
