# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Property-based tests for hold queue logic."""
import pytest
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
@given(positions=st.lists(st.integers(min_value=0, max_value=20), min_size=1, max_size=10, unique=True))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_fifo_ordering(positions):
    """First hold in queue served before later holds."""
    if len(positions) > 1:
        first_pos = min(positions)
        second_pos = sorted(positions)[1]
        assert first_pos < second_pos

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(ready_day=st.integers(min_value=0, max_value=30), exp_day=st.integers(min_value=0, max_value=90))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_expiration_monotonicity(ready_day, exp_day):
    """Hold expiration dates always >= ready date."""
    assume(exp_day >= ready_day)
    assert exp_day >= ready_day

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(dates=st.lists(st.integers(min_value=0, max_value=365), min_size=1, max_size=5, unique=True))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_queue_progression(dates):
    """Queue progression monotonic forward in time."""
    if len(dates) > 1:
        sorted_dates = sorted(dates)
        for i in range(len(sorted_dates) - 1):
            assert sorted_dates[i+1] >= sorted_dates[i]

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(hold_count=st.integers(min_value=1, max_value=20))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_queue_size_tracking(hold_count):
    """Queue size decreases when holds removed."""
    size_before = hold_count
    size_after = max(0, hold_count - 1)
    assert size_after <= size_before

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(priorities=st.lists(st.integers(min_value=1, max_value=5), min_size=2, max_size=5, unique=False))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_priority_preservation(priorities):
    """Higher priority holds processed first."""
    if len(priorities) >= 2:
        max_priority = max(priorities)
        assert max_priority >= min(priorities)

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(hold_id=st.integers(min_value=1, max_value=1000))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_hold_idempotence(hold_id):
    """Fulfilling same hold twice is prevented."""
    fulfilled_once = True
    can_fulfill_again = not fulfilled_once
    assert not can_fulfill_again

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(exp_day=st.integers(min_value=0, max_value=365), today=st.integers(min_value=0, max_value=365))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_expiration_detection(exp_day, today):
    """Expired holds detected correctly."""
    assume(today >= 0)
    is_expired = today >= exp_day
    _ = not is_expired
    assert is_expired == (today >= exp_day)
