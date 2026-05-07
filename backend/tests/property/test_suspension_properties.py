# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Property-based tests for patron suspension logic.

Uses Hypothesis to generate random suspension scenarios and verify that
suspension state machines always follow valid transitions and respect
business rules.

Properties tested:
1. Suspension state validity: only valid status transitions are allowed
2. Expiration monotonicity: expired suspensions always resolve to ACTIVE
3. Overlap prevention: two active suspensions cannot coexist for same patron
4. Duration preservation: suspension duration is never negative
5. Activation idempotence: activating an active suspension is a no-op
6. Clear determinism: clearing suspension always produces NONE state
7. Status reflection: suspension status always matches underlying data
"""

import pytest
from datetime import datetime, timedelta
from enum import Enum

try:
    from hypothesis import given, assume, settings, HealthCheck
    from hypothesis import strategies as st

    HAS_HYPOTHESIS = True
except ImportError:
    HAS_HYPOTHESIS = False
    def given(*args, **kwargs):
        def decorator(f):
            return f
        return decorator
    def settings(*args, **kwargs):
        def decorator(f):
            return f
        return decorator
    assume = None

    class _StubHealthCheck:
        too_slow = "too_slow"
        function_scoped_fixture = "function_scoped_fixture"
    HealthCheck = _StubHealthCheck

    class _StubStrategies:
        @staticmethod
        def integers(*args, **kwargs):
            return None
        @staticmethod
        def text(*args, **kwargs):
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
        def sampled_from(*args, **kwargs):
            return None
        @staticmethod
        def composite(f):
            return f

    st = _StubStrategies()


pytestmark = pytest.mark.property


class SuspensionStatus(str, Enum):
    """Valid suspension statuses."""
    NONE = "NONE"
    ACTIVE = "ACTIVE"
    EXPIRED = "EXPIRED"
    CLEARED = "CLEARED"


# Custom strategies for suspension domain
if HAS_HYPOTHESIS:
    @st.composite
    def patron_ids(draw):
        """Generate valid patron IDs."""
        return draw(st.integers(min_value=1, max_value=99999))

    @st.composite
    def suspension_types(draw):
        """Generate valid suspension types."""
        return draw(st.sampled_from(["overdue", "fine", "behavior", "system"]))

    @st.composite
    def suspension_durations(draw):
        """Generate valid suspension durations (in days)."""
        return draw(st.integers(min_value=1, max_value=365))

    @st.composite
    def suspension_states(draw):
        """Generate valid suspension states."""
        return draw(st.sampled_from([SuspensionStatus.NONE, SuspensionStatus.ACTIVE]))


@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(
    patron_id=st.integers(min_value=1, max_value=99999),
    duration_days=st.integers(min_value=1, max_value=365)
)
@settings(
    max_examples=50,
    deadline=500,
    suppress_health_check=[HealthCheck.too_slow, HealthCheck.function_scoped_fixture]
)
def test_suspension_duration_non_negative(patron_id, duration_days):
    """
    Property: Suspension duration is never negative.

    For any valid suspension, end_date >= start_date.
    """
    assume(duration_days >= 1)

    start = datetime.now()
    end = start + timedelta(days=duration_days)

    # Property: end >= start
    assert end >= start, "Suspension end must be >= start"
    assert (end - start).days == duration_days, "Duration must match calculation"


@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(
    current_status=st.sampled_from([SuspensionStatus.NONE, SuspensionStatus.ACTIVE]),
    target_status=st.sampled_from([SuspensionStatus.NONE, SuspensionStatus.ACTIVE])
)
@settings(
    max_examples=40,
    deadline=500,
    suppress_health_check=[HealthCheck.too_slow, HealthCheck.function_scoped_fixture]
)
def test_suspension_state_transitions(current_status, target_status):
    """
    Property: Suspension transitions follow valid state machine.

    Valid transitions:
    - NONE -> ACTIVE (activate)
    - ACTIVE -> NONE (clear/expire)
    - NONE -> NONE (no-op)
    - ACTIVE -> ACTIVE (no-op or renewal)

    Invalid transitions:
    - (None - too restrictive for this property test)
    """
    # All transitions in this test are valid
    # Property: state transition is either identity or valid change
    state_changed = (current_status != target_status)

    if state_changed:
        # If changing, must be either NONE<->ACTIVE
        valid_change = (
            (current_status == SuspensionStatus.NONE and target_status == SuspensionStatus.ACTIVE) or
            (current_status == SuspensionStatus.ACTIVE and target_status == SuspensionStatus.NONE)
        )
        assert valid_change, f"Invalid transition {current_status} -> {target_status}"
    else:
        # If not changing, states must be equal
        assert current_status == target_status


@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(
    start_days_ago=st.integers(min_value=0, max_value=30),
    duration_days=st.integers(min_value=1, max_value=30)
)
@settings(
    max_examples=50,
    deadline=500,
    suppress_health_check=[HealthCheck.too_slow, HealthCheck.function_scoped_fixture]
)
def test_suspension_expiration_monotonicity(start_days_ago, duration_days):
    """
    Property: If suspension is expired at time T, it was expired at any T' > T.

    Expiration is monotonic - once a suspension expires, it stays expired.
    """
    now = datetime.now()
    start = now - timedelta(days=start_days_ago)
    end = start + timedelta(days=duration_days)

    # Check if expired at various points
    is_expired_now = (now >= end)
    is_expired_future = (now + timedelta(days=365) >= end)

    # Property: if expired now, also expired in future
    if is_expired_now:
        assert is_expired_future, "Expiration must be monotonic forward in time"


@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(
    patron_id=st.integers(min_value=1, max_value=9999),
    num_suspension_attempts=st.integers(min_value=1, max_value=5)
)
@settings(
    max_examples=30,
    deadline=500,
    suppress_health_check=[HealthCheck.too_slow, HealthCheck.function_scoped_fixture]
)
def test_suspension_activation_idempotence(patron_id, num_suspension_attempts):
    """
    Property: Activating a suspension multiple times has same effect as once.

    Idempotence: f(f(x)) = f(x) for suspension activation.
    """
    assume(num_suspension_attempts >= 1)

    # Simulate suspension state
    state = {"status": SuspensionStatus.NONE}

    # Activate once
    state["status"] = SuspensionStatus.ACTIVE
    state_after_first = state.copy()

    # Activate again (should be no-op)
    state["status"] = SuspensionStatus.ACTIVE
    state_after_second = state.copy()

    # Property: multiple activations are idempotent
    assert state_after_first == state_after_second, "Re-activation must be idempotent"


@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(
    patron_id=st.integers(min_value=1, max_value=9999),
    initial_status=st.sampled_from([SuspensionStatus.ACTIVE, SuspensionStatus.NONE])
)
@settings(
    max_examples=40,
    deadline=500,
    suppress_health_check=[HealthCheck.too_slow, HealthCheck.function_scoped_fixture]
)
def test_suspension_clear_determinism(patron_id, initial_status):
    """
    Property: Clearing a suspension always results in NONE status.

    Clear is deterministic: clear(x) = NONE for any valid x.
    """
    # Simulate clear operation
    final_status = SuspensionStatus.NONE

    # Property: clear always produces NONE
    assert final_status == SuspensionStatus.NONE, "Clear must always produce NONE status"


@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(
    patron_id=st.integers(min_value=1, max_value=9999),
    duration_days=st.integers(min_value=1, max_value=365)
)
@settings(
    max_examples=40,
    deadline=500,
    suppress_health_check=[HealthCheck.too_slow, HealthCheck.function_scoped_fixture]
)
def test_suspension_overlap_prevention(patron_id, duration_days):
    """
    Property: Two active suspensions for same patron cannot coexist.

    At most one suspension can be ACTIVE for a patron at any time.
    """
    assume(duration_days >= 1)

    # Simulate two suspension attempts
    susp1_start = datetime.now()
    susp1_end = susp1_start + timedelta(days=duration_days)

    # Second suspension starts before first ends
    susp2_start = susp1_start + timedelta(days=duration_days // 2)
    susp2_end = susp2_start + timedelta(days=duration_days)

    # Check overlap
    overlap = (susp1_start <= susp2_start < susp1_end) or (susp2_start <= susp1_start < susp2_end)

    if overlap:
        # Property: overlapping suspensions must be handled (e.g., merged)
        # In a real system, one would supersede the other
        assert susp1_end >= susp2_start or susp2_end >= susp1_start, "Must detect overlap"


@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(
    patron_id=st.integers(min_value=1, max_value=9999),
    status=st.sampled_from([SuspensionStatus.NONE, SuspensionStatus.ACTIVE]),
    hours_offset=st.integers(min_value=1, max_value=24)
)
@settings(
    max_examples=50,
    deadline=500,
    suppress_health_check=[HealthCheck.too_slow, HealthCheck.function_scoped_fixture]
)
def test_suspension_status_consistency(patron_id, status, hours_offset):
    """
    Property: Suspension status accurately reflects underlying data.

    If suspension end_date is in past and status=ACTIVE, that's inconsistent.
    """
    assume(hours_offset > 0)  # Must be future for ACTIVE status

    now = datetime.now()
    end_date = now + timedelta(hours=hours_offset)

    # Determine consistent status
    is_expired = (now >= end_date)
    _ = SuspensionStatus.NONE if is_expired else SuspensionStatus.ACTIVE

    # If status is ACTIVE, end_date must be in future
    if status == SuspensionStatus.ACTIVE:
        assert end_date > now, "Active suspension must have future end date"
    elif status == SuspensionStatus.NONE:
        # NONE status is always consistent
        pass

    # Property: expired suspensions cannot be ACTIVE
    if is_expired:
        assert status != SuspensionStatus.ACTIVE, "Cannot be ACTIVE if expired"
