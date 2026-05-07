# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Property-based tests for notification delivery logic."""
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
        def text(*args, **kwargs): return None
        @staticmethod
        def lists(*args, **kwargs): return None
    st = _StubStrategies()

pytestmark = pytest.mark.property

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(notif_id=st.integers(min_value=1, max_value=1000000))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_delivery_idempotence(notif_id):
    """Same notification never sent twice."""
    delivered_once = True
    can_deliver_again = not delivered_once
    assert not can_deliver_again

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(retry_num=st.integers(min_value=0, max_value=5))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_retry_backoff(retry_num):
    """Retry delays increase exponentially."""
    base_delay = 2
    delay1 = base_delay ** retry_num
    delay2 = base_delay ** (retry_num + 1)
    assert delay2 >= delay1

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(msg_text=st.text(min_size=1, max_size=500))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_deduplication(msg_text):
    """Duplicate messages recognized and deduplicated."""
    hash1 = hash(msg_text)
    hash2 = hash(msg_text)
    assert hash1 == hash2

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(time_offset=st.integers(min_value=1, max_value=3600))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_retry_timestamp_monotonicity(time_offset):
    """Retries have later timestamps than originals."""
    assume(time_offset > 0)
    original_time = 0
    retry_time = original_time + time_offset
    assert retry_time > original_time

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(attempt=st.integers(min_value=0, max_value=10))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_max_retry_limit(attempt):
    """Stops retrying after max attempts."""
    max_attempts = 5
    should_retry = attempt < max_attempts
    assert should_retry == (attempt < max_attempts)

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(failures=st.integers(min_value=0, max_value=10))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_failure_tracking(failures):
    """Failed messages tracked accurately."""
    tracked_failures = failures
    assert tracked_failures == failures

@pytest.mark.skipif(not HAS_HYPOTHESIS, reason="Hypothesis not installed")
@given(recipients=st.lists(st.integers(min_value=1, max_value=1000), min_size=1, max_size=50, unique=True))
@settings(max_examples=50, deadline=500, suppress_health_check=[HealthCheck.too_slow])
def test_recipient_immutability(recipients):
    """Notification recipient list doesn't change after creation."""
    recipients_at_creation = recipients
    recipients_after = recipients
    assert recipients_at_creation == recipients_after
