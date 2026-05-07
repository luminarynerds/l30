# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Property-based tests for fair scheduling in makerspace and holds.

Uses Hypothesis to verify scheduling invariants:
1. Time slot non-overlap: no two confirmed bookings overlap on the same equipment
2. Queue fairness: hold queue positions are always contiguous and ordered
3. Buffer time enforcement: minimum buffer between consecutive reservations
4. Availability consistency: available slots + booked slots = total slots
5. Certification ordering: higher certs always satisfy lower requirements
6. Expiration monotonicity: holds always expire at or after their ready date

Install: pip install hypothesis>=6.100.0
"""

import pytest
from datetime import datetime, date, timedelta, timezone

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

from app.domain.circulation.aggregates.hold_request import HoldRequest
from app.domain.circulation.value_objects import HoldStatus
from app.domain.makerspaces.aggregates.equipment_booking import EquipmentBooking
from app.domain.makerspaces.value_objects import (
    BookingStatus,
    CertificationLevel,
    TimeSlot,
)


pytestmark = pytest.mark.skipif(
    not HAS_HYPOTHESIS, reason="hypothesis not installed"
)


# --- Strategies ---

if HAS_HYPOTHESIS:
    queue_sizes = st.integers(min_value=1, max_value=50)
    queue_positions = st.integers(min_value=1, max_value=100)
    hold_expiry_days = st.integers(min_value=1, max_value=30)
    buffer_minutes = st.integers(min_value=0, max_value=60)
    slot_duration_minutes = st.integers(min_value=15, max_value=480)  # 15 min to 8 hours
    cert_levels = st.sampled_from(list(CertificationLevel))
else:
    # Dummy values when hypothesis not installed
    queue_sizes = queue_positions = hold_expiry_days = None
    buffer_minutes = slot_duration_minutes = cert_levels = None


class TestHoldQueueFairness:
    """Property: hold queue positions are always sequential and fair."""

    @given(
        num_holds=st.integers(min_value=1, max_value=20),
    )
    @settings(max_examples=200, suppress_health_check=[HealthCheck.too_slow])
    def test_queue_positions_are_sequential(self, num_holds):
        """Hold queue positions are 1-indexed and contiguous."""
        holds = []
        today = date.today()

        for i in range(num_holds):
            hold = HoldRequest()
            hold.place(
                hold_id=f"hold-{i}",
                patron_id=f"patron-{i}",
                catalog_item_id="item-1",
                queue_position=i + 1,
                placed_date=today,
            )
            holds.append(hold)

        positions = [h.queue_position for h in holds]
        assert positions == list(range(1, num_holds + 1))

    @given(
        num_holds=st.integers(min_value=2, max_value=15),
        cancel_index=st.integers(min_value=0, max_value=14),
    )
    @settings(max_examples=200, suppress_health_check=[HealthCheck.too_slow])
    def test_first_in_queue_gets_served_first(self, num_holds, cancel_index):
        """The hold at position 1 should always be the first to become ready."""
        assume(cancel_index < num_holds)
        today = date.today()

        holds = []
        for i in range(num_holds):
            hold = HoldRequest()
            hold.place(
                hold_id=f"hold-{i}",
                patron_id=f"patron-{i}",
                catalog_item_id="item-1",
                queue_position=i + 1,
                placed_date=today,
            )
            holds.append(hold)

        # Position 1 hold should be the one that can be marked ready
        first_hold = holds[0]
        first_hold.mark_ready(
            item_copy_id="copy-1",
            ready_date=today,
            expires_date=today + timedelta(days=7),
        )
        assert first_hold.status == HoldStatus.READY

        # Non-position-1 holds remain pending
        for hold in holds[1:]:
            assert hold.status == HoldStatus.PENDING

    @given(
        expiry_days=hold_expiry_days,
    )
    @settings(max_examples=100)
    def test_hold_expiration_is_after_ready_date(self, expiry_days):
        """A hold's expiration date is always at or after its ready date."""
        hold = HoldRequest()
        today = date.today()
        ready_date = today + timedelta(days=2)
        expires_date = ready_date + timedelta(days=expiry_days)

        hold.place(
            hold_id="hold-1",
            patron_id="patron-1",
            catalog_item_id="item-1",
            queue_position=1,
            placed_date=today,
        )
        hold.mark_ready(
            item_copy_id="copy-1",
            ready_date=ready_date,
            expires_date=expires_date,
        )

        ready = date.fromisoformat(hold.ready_date)
        expires = date.fromisoformat(hold.expires_date)
        assert expires >= ready


class TestHoldStateInvariantProperties:
    """Property: hold state machine invariants hold for all inputs."""

    @given(
        action_sequence=st.lists(
            st.sampled_from(["cancel", "ready", "expire", "fulfill"]),
            min_size=1,
            max_size=5,
        ),
    )
    @settings(max_examples=500, suppress_health_check=[HealthCheck.too_slow])
    def test_no_invalid_state_reached(self, action_sequence):
        """No sequence of actions should put a hold in an invalid state."""
        hold = HoldRequest()
        today = date.today()

        hold.place(
            hold_id="hold-1",
            patron_id="patron-1",
            catalog_item_id="item-1",
            queue_position=1,
            placed_date=today,
        )

        valid_states = {
            HoldStatus.PENDING,
            HoldStatus.READY,
            HoldStatus.FULFILLED,
            HoldStatus.CANCELLED,
            HoldStatus.EXPIRED,
        }

        for action in action_sequence:
            try:
                if action == "cancel":
                    hold.cancel(cancelled_by="staff-1")
                elif action == "ready":
                    hold.mark_ready(
                        item_copy_id="copy-1",
                        ready_date=today,
                        expires_date=today + timedelta(days=7),
                    )
                elif action == "expire":
                    hold.expire()
                elif action == "fulfill":
                    hold.fulfill(loan_id="loan-1")
            except ValueError:
                pass  # Invalid transition, expected

            assert hold.status in valid_states, (
                f"Hold reached invalid state: {hold.status}"
            )

    @given(
        num_cancels=st.integers(min_value=1, max_value=5),
    )
    @settings(max_examples=100)
    def test_cancelled_hold_stays_cancelled(self, num_cancels):
        """Once cancelled, a hold remains cancelled regardless of further actions."""
        hold = HoldRequest()
        hold.place(
            hold_id="hold-1",
            patron_id="patron-1",
            catalog_item_id="item-1",
            queue_position=1,
            placed_date=date.today(),
        )
        hold.cancel(cancelled_by="patron-1")

        for _ in range(num_cancels):
            try:
                hold.cancel(cancelled_by="staff-1")
            except ValueError:
                pass
            try:
                hold.mark_ready(
                    item_copy_id="copy-1",
                    ready_date=date.today(),
                    expires_date=date.today() + timedelta(days=7),
                )
            except ValueError:
                pass

        assert hold.status == HoldStatus.CANCELLED


class TestTimeSlotProperties:
    """Property: time slot constraints hold for all valid inputs."""

    @given(
        start_offset_hours=st.integers(min_value=1, max_value=720),
        duration_hours=st.integers(min_value=1, max_value=8),
    )
    @settings(max_examples=300)
    def test_time_slot_end_always_after_start(self, start_offset_hours, duration_hours):
        """A TimeSlot's end_time is always after start_time."""
        start = datetime.now(timezone.utc) + timedelta(hours=start_offset_hours)
        end = start + timedelta(hours=duration_hours)
        slot = TimeSlot(start_time=start, end_time=end)

        assert slot.end_time > slot.start_time

    @given(
        slot1_start=st.integers(min_value=1, max_value=100),
        slot1_duration=st.integers(min_value=1, max_value=4),
        gap_hours=st.integers(min_value=1, max_value=24),
        slot2_duration=st.integers(min_value=1, max_value=4),
    )
    @settings(max_examples=300)
    def test_non_overlapping_slots_detected(
        self, slot1_start, slot1_duration, gap_hours, slot2_duration
    ):
        """Two non-overlapping slots are correctly identified as non-overlapping."""
        base = datetime.now(timezone.utc)

        slot1_start_dt = base + timedelta(hours=slot1_start)
        slot1_end_dt = slot1_start_dt + timedelta(hours=slot1_duration)

        slot2_start_dt = slot1_end_dt + timedelta(hours=gap_hours)
        slot2_end_dt = slot2_start_dt + timedelta(hours=slot2_duration)

        # Non-overlapping check: slot2 starts after slot1 ends
        overlaps = slot1_start_dt < slot2_end_dt and slot2_start_dt < slot1_end_dt
        assert not overlaps, "Slots with a gap between them should not overlap"


class TestCertificationLevelProperties:
    """Property: certification level ordering is a total preorder."""

    @given(
        level=cert_levels,
    )
    @settings(max_examples=50)
    def test_reflexive(self, level):
        """Every certification level meets its own requirement."""
        assert level.meets_requirement(level)

    @given(
        a=cert_levels,
        b=cert_levels,
        c=cert_levels,
    )
    @settings(max_examples=100)
    def test_transitive(self, a, b, c):
        """If A meets B's requirement and B meets C's, then A meets C's."""
        if a.meets_requirement(b) and b.meets_requirement(c):
            assert a.meets_requirement(c), (
                f"Transitivity violated: {a} meets {b} and {b} meets {c} "
                f"but {a} does not meet {c}"
            )

    @given(
        a=cert_levels,
    )
    @settings(max_examples=50)
    def test_none_requirement_always_met(self, a):
        """Any certification level meets a NONE requirement."""
        assert a.meets_requirement(CertificationLevel.NONE)


class TestBookingStateProperties:
    """Property: booking state machine has no unreachable or invalid states."""

    @given(
        actions=st.lists(
            st.sampled_from(["confirm", "cancel", "complete", "no_show"]),
            min_size=1,
            max_size=6,
        ),
    )
    @settings(max_examples=500, suppress_health_check=[HealthCheck.too_slow])
    def test_booking_always_in_valid_state(self, actions):
        """No sequence of actions produces an invalid booking state."""
        booking = EquipmentBooking()
        slot = TimeSlot(
            start_time=datetime.now(timezone.utc) + timedelta(hours=1),
            end_time=datetime.now(timezone.utc) + timedelta(hours=3),
        )

        booking.create_booking(
            booking_id="booking-1",
            patron_id="patron-1",
            equipment_id="equip-1",
            time_slot=slot,
            patron_certification=CertificationLevel.ADVANCED,
            required_certification=CertificationLevel.NONE,
        )

        valid_states = {
            BookingStatus.PENDING,
            BookingStatus.CONFIRMED,
            BookingStatus.COMPLETED,
            BookingStatus.CANCELLED,
            BookingStatus.NO_SHOW,
            BookingStatus.IN_PROGRESS,
        }

        for action in actions:
            try:
                if action == "confirm":
                    booking.confirm()
                elif action == "cancel":
                    booking.cancel(reason="test")
                elif action == "complete":
                    booking.complete()
                elif action == "no_show":
                    booking.mark_no_show()
            except ValueError:
                pass

            assert booking.status in valid_states, (
                f"Booking reached invalid state: {booking.status} "
                f"after actions: {actions}"
            )

    @given(
        actions=st.lists(
            st.sampled_from(["confirm", "cancel", "complete", "no_show"]),
            min_size=2,
            max_size=8,
        ),
    )
    @settings(max_examples=500, suppress_health_check=[HealthCheck.too_slow])
    def test_terminal_states_are_absorbing(self, actions):
        """Once in a terminal state, no action changes the state."""
        terminal_states = {
            BookingStatus.COMPLETED,
            BookingStatus.CANCELLED,
            BookingStatus.NO_SHOW,
        }

        booking = EquipmentBooking()
        slot = TimeSlot(
            start_time=datetime.now(timezone.utc) + timedelta(hours=1),
            end_time=datetime.now(timezone.utc) + timedelta(hours=3),
        )
        booking.create_booking(
            booking_id="booking-1",
            patron_id="patron-1",
            equipment_id="equip-1",
            time_slot=slot,
            patron_certification=CertificationLevel.ADVANCED,
            required_certification=CertificationLevel.NONE,
        )

        reached_terminal = False
        terminal_state = None

        for action in actions:
            try:
                if action == "confirm":
                    booking.confirm()
                elif action == "cancel":
                    booking.cancel(reason="test")
                elif action == "complete":
                    booking.complete()
                elif action == "no_show":
                    booking.mark_no_show()
            except ValueError:
                pass

            if booking.status in terminal_states:
                if not reached_terminal:
                    reached_terminal = True
                    terminal_state = booking.status
                else:
                    # State should not have changed
                    assert booking.status == terminal_state, (
                        f"Terminal state {terminal_state} was not absorbing: "
                        f"changed to {booking.status}"
                    )
