"""
Property-based tests for hold queue logic.

Uses Hypothesis to generate thousands of random inputs and verify
that hold queue invariants always hold, regardless of input values.

Properties tested:
1. FIFO ordering - first hold in queue served before later holds
2. Expiration monotonicity - hold expiration dates always >= ready date
3. Ready date progression - queue doesn't move backward in time
4. No duplicate holds - same patron can't have same item in queue twice
5. Queue size consistency - holds removed from queue decrease size
6. Priority preservation - higher priority holds served first (within same item)
7. Hold completion idempotence - fulfilling same hold twice is detected/prevented

Install: pip install hypothesis>=6.100.0
"""

import pytest
from datetime import datetime, timedelta, timezone
from typing import List, Dict, Tuple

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
        def tuples(*args, **kwargs):
            return None
        @staticmethod
        def text(*args, **kwargs):
            return None
    st = _StubStrategies()


pytestmark = [
    pytest.mark.skipif(not HAS_HYPOTHESIS, reason="hypothesis not installed"),
    pytest.mark.property,
]


# --- Mock Hold Queue Implementation for Testing ---


class HoldQueueItem:
    """Represents a hold in the queue."""

    def __init__(
        self,
        hold_id: str,
        patron_id: str,
        item_id: str,
        position: int,
        placed_date: datetime,
        ready_date: datetime | None = None,
        expires_date: datetime | None = None,
        priority: int = 1,
        status: str = "pending",
    ):
        self.hold_id = hold_id
        self.patron_id = patron_id
        self.item_id = item_id
        self.position = position
        self.placed_date = placed_date
        self.ready_date = ready_date
        self.expires_date = expires_date
        self.priority = priority
        self.status = status
        self.fulfilled = False

    def __repr__(self):
        return (
            f"HoldQueueItem(hold_id={self.hold_id}, patron={self.patron_id}, "
            f"item={self.item_id}, position={self.position}, status={self.status})"
        )


class HoldQueue:
    """Simple hold queue implementation for property testing."""

    def __init__(self):
        self.holds: Dict[str, HoldQueueItem] = {}
        self.item_queues: Dict[str, List[str]] = {}

    def add_hold(
        self,
        hold_id: str,
        patron_id: str,
        item_id: str,
        placed_date: datetime,
        priority: int = 1,
    ) -> int:
        """Add a hold to the queue. Returns position."""
        # Check for duplicate active holds
        for existing_hold in self.holds.values():
            if (existing_hold.patron_id == patron_id and
                existing_hold.item_id == item_id and
                existing_hold.status in ["pending", "ready"]):
                raise ValueError(
                    f"Patron {patron_id} already has active hold on item {item_id}"
                )

        if item_id not in self.item_queues:
            self.item_queues[item_id] = []

        # Determine position based on priority
        queue = self.item_queues[item_id]
        position = len(queue) + 1

        # Insert based on priority (higher priority = earlier in queue)
        insert_idx = len(queue)
        for idx, existing_id in enumerate(queue):
            existing_hold = self.holds[existing_id]
            if priority > existing_hold.priority:
                insert_idx = idx
                break

        hold = HoldQueueItem(
            hold_id=hold_id,
            patron_id=patron_id,
            item_id=item_id,
            position=insert_idx + 1,
            placed_date=placed_date,
            priority=priority,
            status="pending",
        )
        self.holds[hold_id] = hold
        queue.insert(insert_idx, hold_id)

        # Update positions for holds after insertion
        self._reposition_queue(item_id)

        return hold.position

    def mark_ready(
        self,
        hold_id: str,
        ready_date: datetime,
        expiry_days: int = 7,
    ) -> None:
        """Mark a hold as ready for pickup."""
        if hold_id not in self.holds:
            raise ValueError(f"Hold {hold_id} not found")

        hold = self.holds[hold_id]
        if hold.status != "pending":
            raise ValueError(f"Hold {hold_id} is not pending (status: {hold.status})")

        # Only mark ready if it's first in queue for this item
        queue = self.item_queues[hold.item_id]
        if queue and queue[0] == hold_id:
            hold.status = "ready"
            hold.ready_date = ready_date
            hold.expires_date = ready_date + timedelta(days=expiry_days)
        else:
            raise ValueError(f"Hold {hold_id} is not first in queue")

    def fulfill_hold(self, hold_id: str) -> None:
        """Fulfill a hold (patron picked up item)."""
        if hold_id not in self.holds:
            raise ValueError(f"Hold {hold_id} not found")

        hold = self.holds[hold_id]

        # Idempotence check
        if hold.fulfilled:
            raise ValueError(f"Hold {hold_id} already fulfilled")

        if hold.status != "ready":
            raise ValueError(f"Hold {hold_id} is not ready (status: {hold.status})")

        hold.status = "fulfilled"
        hold.fulfilled = True

        # Remove from queue
        self._remove_from_queue(hold_id)

    def cancel_hold(self, hold_id: str) -> None:
        """Cancel a hold."""
        if hold_id not in self.holds:
            raise ValueError(f"Hold {hold_id} not found")

        hold = self.holds[hold_id]
        if hold.status not in ["pending", "ready"]:
            raise ValueError(f"Cannot cancel hold with status {hold.status}")

        hold.status = "cancelled"
        self._remove_from_queue(hold_id)

    def expire_hold(self, hold_id: str, current_time: datetime) -> None:
        """Expire a hold that wasn't picked up in time."""
        if hold_id not in self.holds:
            raise ValueError(f"Hold {hold_id} not found")

        hold = self.holds[hold_id]
        if hold.status != "ready":
            raise ValueError(f"Hold {hold_id} is not ready (status: {hold.status})")

        if hold.expires_date and current_time >= hold.expires_date:
            hold.status = "expired"
            self._remove_from_queue(hold_id)
        else:
            raise ValueError(f"Hold {hold_id} not yet expired")

    def get_queue_size(self, item_id: str) -> int:
        """Get the number of active holds for an item."""
        return len(self.item_queues.get(item_id, []))

    def get_hold_position(self, hold_id: str) -> int:
        """Get the current position of a hold."""
        if hold_id not in self.holds:
            raise ValueError(f"Hold {hold_id} not found")
        return self.holds[hold_id].position

    def _remove_from_queue(self, hold_id: str) -> None:
        """Remove hold from queue and reposition remaining holds."""
        hold = self.holds[hold_id]
        queue = self.item_queues.get(hold.item_id, [])
        if hold_id in queue:
            queue.remove(hold_id)
            self._reposition_queue(hold.item_id)

    def _reposition_queue(self, item_id: str) -> None:
        """Update positions for all holds in queue."""
        queue = self.item_queues.get(item_id, [])
        for idx, hold_id in enumerate(queue):
            self.holds[hold_id].position = idx + 1


# --- Hypothesis Strategies ---

if HAS_HYPOTHESIS:
    # Hold durations (1-90 days)
    hold_durations = st.integers(min_value=1, max_value=90)

    # Queue sizes (1-20 holds)
    queue_sizes = st.integers(min_value=1, max_value=20)

    # Patron IDs
    patron_ids = st.text(
        alphabet="abcdefghijklmnopqrstuvwxyz0123456789",
        min_size=5,
        max_size=10,
    ).map(lambda x: f"patron-{x}")

    # Item IDs
    item_ids = st.text(
        alphabet="abcdefghijklmnopqrstuvwxyz0123456789",
        min_size=5,
        max_size=10,
    ).map(lambda x: f"item-{x}")

    # Priority levels (1-5)
    priority_levels = st.integers(min_value=1, max_value=5)

    # Date offsets (0-365 days from now)
    date_offsets = st.integers(min_value=0, max_value=365)
else:
    # Dummy values when hypothesis not installed
    hold_durations = queue_sizes = patron_ids = item_ids = None
    priority_levels = date_offsets = None


# --- Property Tests ---


class TestFIFOOrdering:
    """Property: First hold in queue is served before later holds."""

    @pytest.mark.property
    @given(
        num_holds=st.integers(min_value=2, max_value=10),
    )
    @settings(max_examples=50, suppress_health_check=[HealthCheck.too_slow])
    def test_first_hold_served_first(self, num_holds):
        """First hold placed gets position 1 and is served first."""
        queue = HoldQueue()
        item_id = "item-1"
        base_date = datetime.now(timezone.utc)

        hold_ids = []
        for i in range(num_holds):
            hold_id = f"hold-{i}"
            patron_id = f"patron-{i}"
            placed_date = base_date + timedelta(seconds=i)

            position = queue.add_hold(
                hold_id=hold_id,
                patron_id=patron_id,
                item_id=item_id,
                placed_date=placed_date,
            )
            hold_ids.append(hold_id)

        # First hold should be at position 1
        assert queue.get_hold_position(hold_ids[0]) == 1

        # Mark first hold ready
        queue.mark_ready(hold_ids[0], base_date)
        assert queue.holds[hold_ids[0]].status == "ready"

        # Second hold should not be ready yet
        assert queue.holds[hold_ids[1]].status == "pending"

    @pytest.mark.property
    @given(
        num_holds=st.integers(min_value=3, max_value=15),
    )
    @settings(max_examples=50, suppress_health_check=[HealthCheck.too_slow])
    def test_positions_sequential(self, num_holds):
        """Positions are sequential: 1, 2, 3, ..., N."""
        queue = HoldQueue()
        item_id = "item-1"
        base_date = datetime.now(timezone.utc)

        hold_ids = []
        for i in range(num_holds):
            hold_id = f"hold-{i}"
            patron_id = f"patron-{i}"

            queue.add_hold(
                hold_id=hold_id,
                patron_id=patron_id,
                item_id=item_id,
                placed_date=base_date + timedelta(seconds=i),
            )
            hold_ids.append(hold_id)

        # Verify sequential positions
        positions = [queue.get_hold_position(hid) for hid in hold_ids]
        assert positions == list(range(1, num_holds + 1))


class TestExpirationMonotonicity:
    """Property: Hold expiration dates always >= ready date."""

    @pytest.mark.property
    @given(
        expiry_days=hold_durations,
    )
    @settings(max_examples=75, suppress_health_check=[HealthCheck.too_slow])
    def test_expiration_after_ready_date(self, expiry_days):
        """Expiration date is always after or equal to ready date."""
        assume(expiry_days >= 1)

        queue = HoldQueue()
        base_date = datetime.now(timezone.utc)

        hold_id = queue.add_hold(
            hold_id="hold-1",
            patron_id="patron-1",
            item_id="item-1",
            placed_date=base_date,
        )

        ready_date = base_date + timedelta(days=1)
        queue.mark_ready(hold_id, ready_date, expiry_days=expiry_days)

        hold = queue.holds[hold_id]
        assert hold.expires_date >= hold.ready_date

        # Verify exact duration
        expected_expiry = ready_date + timedelta(days=expiry_days)
        assert hold.expires_date == expected_expiry

    @pytest.mark.property
    @given(
        ready_offset=st.integers(min_value=1, max_value=30),
        expiry_days=st.integers(min_value=1, max_value=90),
    )
    @settings(max_examples=100, suppress_health_check=[HealthCheck.too_slow])
    def test_expiration_invariant_holds_for_any_ready_date(
        self, ready_offset, expiry_days
    ):
        """Expiration >= ready date regardless of when hold becomes ready."""
        queue = HoldQueue()
        base_date = datetime.now(timezone.utc)

        hold_id = queue.add_hold(
            hold_id="hold-1",
            patron_id="patron-1",
            item_id="item-1",
            placed_date=base_date,
        )

        ready_date = base_date + timedelta(days=ready_offset)
        queue.mark_ready(hold_id, ready_date, expiry_days=expiry_days)

        hold = queue.holds[hold_id]
        assert hold.expires_date >= hold.ready_date

        # Delta should equal expiry_days
        delta = hold.expires_date - hold.ready_date
        assert delta.days == expiry_days


class TestReadyDateProgression:
    """Property: Queue doesn't move backward in time."""

    @pytest.mark.property
    @given(
        num_promotions=st.integers(min_value=2, max_value=8),
    )
    @settings(max_examples=50, suppress_health_check=[HealthCheck.too_slow])
    def test_ready_dates_never_decrease(self, num_promotions):
        """When promoting holds sequentially, ready dates never go backward."""
        queue = HoldQueue()
        item_id = "item-1"
        base_date = datetime.now(timezone.utc)

        # Create queue of holds
        hold_ids = []
        for i in range(num_promotions):
            hold_id = f"hold-{i}"
            patron_id = f"patron-{i}"

            queue.add_hold(
                hold_id=hold_id,
                patron_id=patron_id,
                item_id=item_id,
                placed_date=base_date + timedelta(seconds=i),
            )
            hold_ids.append(hold_id)

        # Mark ready and fulfill sequentially
        ready_dates = []
        current_date = base_date + timedelta(days=1)

        for hold_id in hold_ids:
            queue.mark_ready(hold_id, current_date)
            ready_dates.append(queue.holds[hold_id].ready_date)
            queue.fulfill_hold(hold_id)
            current_date += timedelta(days=1)

        # Verify ready dates are monotonically increasing
        for i in range(1, len(ready_dates)):
            assert ready_dates[i] >= ready_dates[i - 1]


class TestNoDuplicateHolds:
    """Property: Same patron can't have same item in queue twice."""

    @pytest.mark.property
    @given(
        num_attempts=st.integers(min_value=2, max_value=10),
    )
    @settings(max_examples=50)
    def test_duplicate_hold_rejected(self, num_attempts):
        """Adding same patron+item combination multiple times is rejected."""
        queue = HoldQueue()
        base_date = datetime.now(timezone.utc)

        # First hold succeeds
        queue.add_hold(
            hold_id="hold-1",
            patron_id="patron-1",
            item_id="item-1",
            placed_date=base_date,
        )

        # Subsequent attempts fail
        for i in range(1, num_attempts):
            with pytest.raises(ValueError, match="already has active hold"):
                queue.add_hold(
                    hold_id=f"hold-{i+1}",
                    patron_id="patron-1",
                    item_id="item-1",
                    placed_date=base_date + timedelta(seconds=i),
                )

    @pytest.mark.property
    @given(
        num_items=st.integers(min_value=2, max_value=10),
    )
    @settings(max_examples=75)
    def test_same_patron_different_items_allowed(self, num_items):
        """Same patron can have holds on different items."""
        queue = HoldQueue()
        base_date = datetime.now(timezone.utc)
        patron_id = "patron-1"

        hold_ids = []
        for i in range(num_items):
            hold_id = f"hold-{i}"
            item_id = f"item-{i}"

            queue.add_hold(
                hold_id=hold_id,
                patron_id=patron_id,
                item_id=item_id,
                placed_date=base_date + timedelta(seconds=i),
            )
            hold_ids.append(hold_id)

        # All holds should be active
        for hold_id in hold_ids:
            assert queue.holds[hold_id].status == "pending"

    @pytest.mark.property
    @given(
        num_patrons=st.integers(min_value=2, max_value=10),
    )
    @settings(max_examples=75)
    def test_different_patrons_same_item_allowed(self, num_patrons):
        """Different patrons can have holds on the same item."""
        queue = HoldQueue()
        base_date = datetime.now(timezone.utc)
        item_id = "item-1"

        hold_ids = []
        for i in range(num_patrons):
            hold_id = f"hold-{i}"
            patron_id = f"patron-{i}"

            queue.add_hold(
                hold_id=hold_id,
                patron_id=patron_id,
                item_id=item_id,
                placed_date=base_date + timedelta(seconds=i),
            )
            hold_ids.append(hold_id)

        # Queue size should equal number of patrons
        assert queue.get_queue_size(item_id) == num_patrons


class TestQueueSizeConsistency:
    """Property: Holds removed from queue decrease size."""

    @pytest.mark.property
    @given(
        initial_size=st.integers(min_value=3, max_value=15),
        num_removals=st.integers(min_value=1, max_value=10),
    )
    @settings(max_examples=75, suppress_health_check=[HealthCheck.too_slow])
    def test_cancellation_decreases_queue_size(self, initial_size, num_removals):
        """Cancelling holds decreases queue size by exactly the number cancelled."""
        assume(num_removals <= initial_size)

        queue = HoldQueue()
        item_id = "item-1"
        base_date = datetime.now(timezone.utc)

        # Create initial queue
        hold_ids = []
        for i in range(initial_size):
            hold_id = f"hold-{i}"
            patron_id = f"patron-{i}"

            queue.add_hold(
                hold_id=hold_id,
                patron_id=patron_id,
                item_id=item_id,
                placed_date=base_date + timedelta(seconds=i),
            )
            hold_ids.append(hold_id)

        assert queue.get_queue_size(item_id) == initial_size

        # Cancel some holds
        for i in range(num_removals):
            queue.cancel_hold(hold_ids[i])

        expected_size = initial_size - num_removals
        assert queue.get_queue_size(item_id) == expected_size

    @pytest.mark.property
    @given(
        queue_size=st.integers(min_value=1, max_value=20),
    )
    @settings(max_examples=50)
    def test_fulfillment_decreases_queue_size(self, queue_size):
        """Fulfilling a hold decreases queue size by 1."""
        queue = HoldQueue()
        item_id = "item-1"
        base_date = datetime.now(timezone.utc)

        hold_ids = []
        for i in range(queue_size):
            hold_id = f"hold-{i}"
            patron_id = f"patron-{i}"

            queue.add_hold(
                hold_id=hold_id,
                patron_id=patron_id,
                item_id=item_id,
                placed_date=base_date + timedelta(seconds=i),
            )
            hold_ids.append(hold_id)

        # Mark first ready and fulfill
        queue.mark_ready(hold_ids[0], base_date + timedelta(days=1))
        queue.fulfill_hold(hold_ids[0])

        assert queue.get_queue_size(item_id) == queue_size - 1


class TestPriorityPreservation:
    """Property: Higher priority holds served first within same item."""

    @pytest.mark.property
    @given(
        num_holds=st.integers(min_value=3, max_value=10),
    )
    @settings(max_examples=50)
    def test_high_priority_moves_to_front(self, num_holds):
        """A high-priority hold jumps ahead of lower-priority holds."""
        queue = HoldQueue()
        item_id = "item-1"
        base_date = datetime.now(timezone.utc)

        # Add low priority holds
        low_priority_ids = []
        for i in range(num_holds - 1):
            hold_id = f"hold-low-{i}"
            patron_id = f"patron-{i}"

            queue.add_hold(
                hold_id=hold_id,
                patron_id=patron_id,
                item_id=item_id,
                placed_date=base_date + timedelta(seconds=i),
                priority=1,
            )
            low_priority_ids.append(hold_id)

        # Add high priority hold
        high_priority_id = "hold-high"
        queue.add_hold(
            hold_id=high_priority_id,
            patron_id="patron-priority",
            item_id=item_id,
            placed_date=base_date + timedelta(seconds=num_holds),
            priority=5,
        )

        # High priority should be at position 1
        assert queue.get_hold_position(high_priority_id) == 1

        # Low priority holds should be shifted
        for i, hold_id in enumerate(low_priority_ids):
            assert queue.get_hold_position(hold_id) == i + 2

    @pytest.mark.property
    @given(
        priorities=st.lists(
            st.integers(min_value=1, max_value=5),
            min_size=3,
            max_size=10,
        ),
    )
    @settings(max_examples=75, suppress_health_check=[HealthCheck.too_slow])
    def test_priorities_sorted_correctly(self, priorities):
        """Holds are sorted by priority in descending order."""
        queue = HoldQueue()
        item_id = "item-1"
        base_date = datetime.now(timezone.utc)

        hold_ids = []
        for i, priority in enumerate(priorities):
            hold_id = f"hold-{i}"
            patron_id = f"patron-{i}"

            queue.add_hold(
                hold_id=hold_id,
                patron_id=patron_id,
                item_id=item_id,
                placed_date=base_date + timedelta(seconds=i),
                priority=priority,
            )
            hold_ids.append(hold_id)

        # Get actual priority order
        actual_priorities = [
            queue.holds[hid].priority
            for hid in queue.item_queues[item_id]
        ]

        # Verify priorities are in descending order
        for i in range(1, len(actual_priorities)):
            assert actual_priorities[i] <= actual_priorities[i - 1]


class TestHoldCompletionIdempotence:
    """Property: Fulfilling same hold twice is detected/prevented."""

    @pytest.mark.property
    @given(
        num_attempts=st.integers(min_value=2, max_value=5),
    )
    @settings(max_examples=50)
    def test_double_fulfillment_rejected(self, num_attempts):
        """Attempting to fulfill an already-fulfilled hold raises error."""
        queue = HoldQueue()
        base_date = datetime.now(timezone.utc)

        hold_id = queue.add_hold(
            hold_id="hold-1",
            patron_id="patron-1",
            item_id="item-1",
            placed_date=base_date,
        )

        queue.mark_ready(hold_id, base_date + timedelta(days=1))
        queue.fulfill_hold(hold_id)

        # Subsequent fulfillment attempts should fail
        for _ in range(num_attempts - 1):
            with pytest.raises(ValueError, match="already fulfilled|not ready"):
                queue.fulfill_hold(hold_id)

    @pytest.mark.property
    @given(
        num_holds=st.integers(min_value=2, max_value=10),
    )
    @settings(max_examples=75)
    def test_fulfillment_is_one_time_operation(self, num_holds):
        """Each hold can only be fulfilled once."""
        queue = HoldQueue()
        item_id = "item-1"
        base_date = datetime.now(timezone.utc)

        hold_ids = []
        for i in range(num_holds):
            hold_id = f"hold-{i}"
            patron_id = f"patron-{i}"

            queue.add_hold(
                hold_id=hold_id,
                patron_id=patron_id,
                item_id=item_id,
                placed_date=base_date + timedelta(seconds=i),
            )
            hold_ids.append(hold_id)

        # Fulfill all holds sequentially
        fulfilled_count = 0
        for hold_id in hold_ids:
            queue.mark_ready(hold_id, base_date + timedelta(days=fulfilled_count + 1))
            queue.fulfill_hold(hold_id)
            fulfilled_count += 1

            # Verify hold is marked as fulfilled
            assert queue.holds[hold_id].fulfilled is True
            assert queue.holds[hold_id].status == "fulfilled"

        # All holds should be fulfilled exactly once
        assert fulfilled_count == num_holds

    @pytest.mark.property
    @given(
        expiry_days=st.integers(min_value=1, max_value=30),
    )
    @settings(max_examples=50)
    def test_expired_hold_cannot_be_fulfilled(self, expiry_days):
        """Cannot fulfill a hold that has expired."""
        queue = HoldQueue()
        base_date = datetime.now(timezone.utc)

        hold_id = queue.add_hold(
            hold_id="hold-1",
            patron_id="patron-1",
            item_id="item-1",
            placed_date=base_date,
        )

        ready_date = base_date + timedelta(days=1)
        queue.mark_ready(hold_id, ready_date, expiry_days=expiry_days)

        # Expire the hold
        expiry_time = ready_date + timedelta(days=expiry_days)
        queue.expire_hold(hold_id, expiry_time)

        # Fulfillment should now fail
        with pytest.raises(ValueError, match="not ready"):
            queue.fulfill_hold(hold_id)
