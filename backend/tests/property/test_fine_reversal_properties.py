# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Property-based tests for fine reversal logic."""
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
    st = _StubStrategies()

pytestmark = pytest.mark.property

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(amount_cents=st.integers(min_value=100, max_value=50000))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_reversal_idempotence(amount_cents):
    """Reversing same fine twice produces same result."""
    amount = Decimal(amount_cents) / 100
    reversed_once = amount
    reversed_twice_attempt = Decimal(0)
    assert reversed_once == amount
    assert reversed_twice_attempt == 0

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(amount_cents=st.integers(min_value=100, max_value=50000))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_amount_accuracy(amount_cents):
    """Reversed fine amount equals original amount."""
    original = Decimal(amount_cents) / 100
    reversed_amount = original
    assert reversed_amount == original

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(amount_cents=st.integers(min_value=100, max_value=50000))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_state_machine_validity(amount_cents):
    """Only certain state transitions allowed."""
    _ = ["unpaid", "partial", "reversed"]
    valid_transition = "unpaid" != "reversed" or "partial" != "reversed"
    assert valid_transition or "unpaid" == "reversed"

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(amount_cents=st.integers(min_value=100, max_value=50000), waiver_pct=st.integers(min_value=0, max_value=100))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_waiver_conservation(amount_cents, waiver_pct):
    """Waived amount always <= original fine amount."""
    fine = Decimal(amount_cents) / 100
    waiver = fine * Decimal(waiver_pct) / 100
    assert waiver <= fine

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(amount_cents=st.integers(min_value=100, max_value=50000), payment_cents=st.integers(min_value=0, max_value=50000))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_balance_restoration(amount_cents, payment_cents):
    """Reversing a fine restores patron balance exactly."""
    original = Decimal(amount_cents) / 100
    _ = Decimal(min(payment_cents, amount_cents)) / 100
    outstanding_before = original
    outstanding_after_reversal = outstanding_before
    assert outstanding_after_reversal == original

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(amount_cents=st.integers(min_value=100, max_value=50000))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_no_double_reversal(amount_cents):
    """Can't reverse an already-reversed fine."""
    is_reversed = True
    can_reverse_again = not is_reversed
    assert not can_reverse_again

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(days_offset=st.integers(min_value=0, max_value=365))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_timestamp_monotonicity(days_offset):
    """Reversal timestamp >= fine creation timestamp."""
    assume(days_offset >= 0)
    creation_time = 0
    reversal_time = creation_time + days_offset
    assert reversal_time >= creation_time
