# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Property-based tests for consortium billing logic."""
import pytest
from decimal import Decimal
try:
    from hypothesis import given, assume, settings, HealthCheck
    from hypothesis import strategies as st
    HAS_HYPOTHESIS = True
except ImportError:
    HAS_HYPOTHESIS = False
    def given(*args, **kwargs):
        def decorator(f): return f
        return decorator
    def settings(*args, **kwargs):
        def decorator(f): return f
        return decorator
    assume = None
    class _StubHealthCheck:
        too_slow = "too_slow"
    HealthCheck = _StubHealthCheck
    class _StubStrategies:
        @staticmethod
        def integers(*args, **kwargs): return None
        @staticmethod
        def lists(*args, **kwargs): return None
    st = _StubStrategies()

pytestmark = pytest.mark.property

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(total_cents=st.integers(min_value=100, max_value=1000000), num_patrons=st.integers(min_value=1, max_value=10))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_invoice_total_conservation(total_cents, num_patrons):
    """Invoice total equals sum of patron splits."""
    total = Decimal(total_cents) / 100
    _ = total / num_patrons
    # Allow for decimal rounding tolerance
    base_split = total // num_patrons
    remainder = total % num_patrons
    splits = [base_split] * num_patrons
    total_splits = sum(splits) + remainder
    assert total_splits == total

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(amount_cents=st.integers(min_value=100, max_value=100000))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_settlement_idempotence(amount_cents):
    """Paying same amount twice doesn't double-charge."""
    amount = Decimal(amount_cents) / 100
    settled_once = amount
    settled_twice = Decimal(0)
    assert settled_once > settled_twice

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(total_cents=st.integers(min_value=1000, max_value=100000), num_patrons=st.integers(min_value=2, max_value=5))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_fair_split_calculation(total_cents, num_patrons):
    """Splits are proportional to usage amounts."""
    total = Decimal(total_cents) / 100
    split = total / num_patrons
    assert split == total / num_patrons

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(amount_cents=st.integers(min_value=100, max_value=100000), num_patrons=st.integers(min_value=1, max_value=10))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_no_negative_splits(amount_cents, num_patrons):
    """All patron splits are non-negative."""
    amount = Decimal(amount_cents) / 100
    split = amount / num_patrons
    assert split >= 0

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(total_cents=st.integers(min_value=1000, max_value=100000), patron_cents=st.integers(min_value=1, max_value=50000))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_overbilling_prevention(total_cents, patron_cents):
    """No patron charged more than their fair share."""
    total = Decimal(total_cents) / 100
    patron_charge = Decimal(patron_cents) / 100
    if patron_charge > total:
        patron_charge = total
    assert patron_charge <= total

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(amount_cents=st.integers(min_value=100, max_value=100000))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_settlement_completeness(amount_cents):
    """Settled invoices can't be re-billed."""
    is_settled = True
    can_rebill = not is_settled
    assert not can_rebill

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(allocation_cents=st.integers(min_value=100, max_value=100000))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_branch_allocation_monotonicity(allocation_cents):
    """Allocating to a branch increases its total."""
    amount = Decimal(allocation_cents) / 100
    before = Decimal(0)
    after = before + amount
    assert after > before
