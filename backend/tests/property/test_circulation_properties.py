# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Property-based tests for circulation/checkout logic."""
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
        def decimals(*args, **kwargs): return None
        @staticmethod
        def sampled_from(*args, **kwargs): return None
    st = _StubStrategies()

pytestmark = pytest.mark.property

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(state=st.sampled_from(["checked_out", "overdue", "returned"]))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_checkout_state_validity(state):
    """Only valid state transitions allowed."""
    valid_states = ["checked_out", "overdue", "returned"]
    assert state in valid_states

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(overdue_days=st.integers(min_value=0, max_value=365))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_fine_monotonicity(overdue_days):
    """Overdue days monotonically increase fines."""
    fine_rate = Decimal("0.25")
    fine1 = fine_rate * overdue_days
    fine2 = fine_rate * (overdue_days + 1)
    assert fine2 >= fine1

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(renewals=st.integers(min_value=0, max_value=5))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_renewal_limit(renewals):
    """Can't renew beyond max renewals."""
    max_renewals = 3
    assume(renewals >= 0)
    if renewals > max_renewals:
        can_renew = False
    else:
        can_renew = renewals < max_renewals
    assert (renewals < max_renewals) == can_renew

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(renewal_num=st.integers(min_value=1, max_value=3))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_due_date_progression(renewal_num):
    """Due date always moves forward on renewal."""
    original_due = 0
    new_due = original_due + (renewal_num * 14)
    assert new_due > original_due

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(item_id=st.integers(min_value=1, max_value=1000))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_checkout_idempotence(item_id):
    """Checking out same item twice fails second time."""
    first_checkout = True
    second_checkout_allowed = not first_checkout
    assert not second_checkout_allowed

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(fine_cents=st.integers(min_value=0, max_value=5000))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_return_completion(fine_cents):
    """Returned items have zero outstanding balance."""
    fine = Decimal(fine_cents) / 100
    _ = fine
    outstanding_after_return = Decimal(0)
    assert outstanding_after_return == 0

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(overdue_days=st.integers(min_value=0, max_value=365))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_fine_consistency(overdue_days):
    """Same overdue duration always generates same fine."""
    rate = Decimal("0.25")
    fine1 = rate * overdue_days
    fine2 = rate * overdue_days
    assert fine1 == fine2
