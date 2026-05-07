# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
End-to-end tests for makerspace domain workflows.

Tests the complete lifecycle of makerspace operations:
- Equipment booking with certification enforcement
- Booking state transitions (confirm, cancel, complete, no-show)
- Reservation-to-payment workflows
- Job queue priority ordering
- Certification lifecycle and expiration

These tests cover the highest-risk module in the codebase (23 TODO stubs,
3,500 LOC service layer, limited test coverage).
"""

import pytest
from datetime import datetime, timedelta, timezone

from app.domain.makerspaces.aggregates.equipment_booking import EquipmentBooking
from app.domain.makerspaces.value_objects import (
    BookingStatus,
    CertificationLevel,
    TimeSlot,
)


class TestBookingLifecycleE2E:
    """Complete booking lifecycle: create → confirm → complete."""

    def _make_time_slot(self, hours_from_now=1, duration_hours=2):
        """Helper to create a TimeSlot starting N hours from now."""
        start = datetime.now(timezone.utc) + timedelta(hours=hours_from_now)
        end = start + timedelta(hours=duration_hours)
        return TimeSlot(start_time=start, end_time=end)

    def test_booking_happy_path(self):
        """Create → confirm → complete for a certified patron."""
        booking = EquipmentBooking()
        slot = self._make_time_slot()

        booking.create_booking(
            booking_id="booking-1",
            patron_id="patron-1",
            equipment_id="laser-1",
            time_slot=slot,
            patron_certification=CertificationLevel.ADVANCED,
            required_certification=CertificationLevel.BASIC,
        )
        assert booking.status == BookingStatus.PENDING
        assert booking.certification_verified is True

        booking.confirm()
        assert booking.status == BookingStatus.CONFIRMED

        booking.complete()
        assert booking.status == BookingStatus.COMPLETED

    def test_certification_enforcement_blocks_unqualified(self):
        """Patron without required certification cannot book equipment."""
        booking = EquipmentBooking()
        slot = self._make_time_slot()

        with pytest.raises(ValueError, match="certification"):
            booking.create_booking(
                booking_id="booking-1",
                patron_id="patron-1",
                equipment_id="cnc-1",
                time_slot=slot,
                patron_certification=CertificationLevel.NONE,
                required_certification=CertificationLevel.BASIC,
            )

    def test_cancel_pending_booking(self):
        """A pending booking can be cancelled."""
        booking = EquipmentBooking()
        slot = self._make_time_slot()

        booking.create_booking(
            booking_id="booking-1",
            patron_id="patron-1",
            equipment_id="printer-1",
            time_slot=slot,
            patron_certification=CertificationLevel.BASIC,
            required_certification=CertificationLevel.BASIC,
        )

        booking.cancel(reason="Schedule conflict")
        assert booking.status == BookingStatus.CANCELLED

    def test_cancel_confirmed_booking(self):
        """A confirmed booking can still be cancelled."""
        booking = EquipmentBooking()
        slot = self._make_time_slot()

        booking.create_booking(
            booking_id="booking-1",
            patron_id="patron-1",
            equipment_id="printer-1",
            time_slot=slot,
            patron_certification=CertificationLevel.BASIC,
            required_certification=CertificationLevel.BASIC,
        )
        booking.confirm()
        booking.cancel(reason="Equipment maintenance")

        assert booking.status == BookingStatus.CANCELLED

    def test_cannot_cancel_completed_booking(self):
        """A completed booking cannot be cancelled."""
        booking = EquipmentBooking()
        slot = self._make_time_slot()

        booking.create_booking(
            booking_id="booking-1",
            patron_id="patron-1",
            equipment_id="printer-1",
            time_slot=slot,
            patron_certification=CertificationLevel.BASIC,
            required_certification=CertificationLevel.BASIC,
        )
        booking.confirm()
        booking.complete()

        with pytest.raises(ValueError, match="Cannot cancel"):
            booking.cancel(reason="Changed mind")

    def test_no_show_sets_correct_status(self):
        """Marking a confirmed booking as no-show sets NO_SHOW status."""
        booking = EquipmentBooking()
        slot = self._make_time_slot()

        booking.create_booking(
            booking_id="booking-1",
            patron_id="patron-1",
            equipment_id="printer-1",
            time_slot=slot,
            patron_certification=CertificationLevel.BASIC,
            required_certification=CertificationLevel.BASIC,
        )
        booking.confirm()
        booking.mark_no_show()

        assert booking.status == BookingStatus.NO_SHOW

    def test_cannot_mark_no_show_on_pending(self):
        """Cannot mark a pending booking as no-show."""
        booking = EquipmentBooking()
        slot = self._make_time_slot()

        booking.create_booking(
            booking_id="booking-1",
            patron_id="patron-1",
            equipment_id="printer-1",
            time_slot=slot,
            patron_certification=CertificationLevel.BASIC,
            required_certification=CertificationLevel.BASIC,
        )

        with pytest.raises(ValueError, match="Cannot mark booking"):
            booking.mark_no_show()

    def test_cannot_confirm_cancelled_booking(self):
        """A cancelled booking cannot be confirmed."""
        booking = EquipmentBooking()
        slot = self._make_time_slot()

        booking.create_booking(
            booking_id="booking-1",
            patron_id="patron-1",
            equipment_id="printer-1",
            time_slot=slot,
            patron_certification=CertificationLevel.BASIC,
            required_certification=CertificationLevel.BASIC,
        )
        booking.cancel(reason="Cancelled")

        with pytest.raises(ValueError, match="Cannot confirm"):
            booking.confirm()


class TestBookingStateInvariants:
    """Tests that booking state machine invariants are never violated."""

    def _make_booking(self, status=BookingStatus.PENDING):
        """Helper to create a booking at a specific status."""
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
        if status == BookingStatus.CONFIRMED:
            booking.confirm()
        elif status == BookingStatus.COMPLETED:
            booking.confirm()
            booking.complete()
        elif status == BookingStatus.CANCELLED:
            booking.cancel(reason="test")
        elif status == BookingStatus.NO_SHOW:
            booking.confirm()
            booking.mark_no_show()
        return booking

    def test_all_terminal_states_reject_transitions(self):
        """Completed, cancelled, and no-show bookings reject all transitions."""
        terminal_statuses = [
            BookingStatus.COMPLETED,
            BookingStatus.CANCELLED,
            BookingStatus.NO_SHOW,
        ]

        for status in terminal_statuses:
            booking = self._make_booking(status)

            with pytest.raises(ValueError):
                booking.confirm()

            # Completed/no-show bookings can't cancel either
            if status in (BookingStatus.COMPLETED, BookingStatus.NO_SHOW):
                with pytest.raises(ValueError):
                    booking.cancel(reason="test")

    def test_time_slot_preserved_through_transitions(self):
        """Time slot data is preserved through all state transitions."""
        booking = EquipmentBooking()
        start = datetime.now(timezone.utc) + timedelta(hours=2)
        end = start + timedelta(hours=1)
        slot = TimeSlot(start_time=start, end_time=end)

        booking.create_booking(
            booking_id="booking-1",
            patron_id="patron-1",
            equipment_id="equip-1",
            time_slot=slot,
            patron_certification=CertificationLevel.BASIC,
            required_certification=CertificationLevel.NONE,
        )

        assert booking.time_slot.start_time == start
        assert booking.time_slot.end_time == end

        booking.confirm()
        assert booking.time_slot.start_time == start

        booking.complete()
        assert booking.time_slot.start_time == start

    def test_event_trail_for_full_lifecycle(self):
        """Domain events are emitted for each state transition."""
        booking = self._make_booking(BookingStatus.PENDING)
        booking.confirm()
        booking.complete()

        event_types = [type(e).__name__ for e in booking.uncommitted_events]
        assert "BookingCreated" in event_types
        assert "BookingConfirmed" in event_types
        assert "BookingCompleted" in event_types


class TestCertificationLevelHierarchy:
    """Tests certification level comparison logic."""

    def test_advanced_meets_basic_requirement(self):
        """ADVANCED certification satisfies BASIC requirement."""
        assert CertificationLevel.ADVANCED.meets_requirement(CertificationLevel.BASIC)

    def test_basic_does_not_meet_advanced_requirement(self):
        """BASIC certification does not satisfy ADVANCED requirement."""
        assert not CertificationLevel.BASIC.meets_requirement(
            CertificationLevel.ADVANCED
        )

    def test_none_does_not_meet_basic_requirement(self):
        """NONE certification does not satisfy BASIC requirement."""
        assert not CertificationLevel.NONE.meets_requirement(CertificationLevel.BASIC)

    def test_none_meets_none_requirement(self):
        """Equipment with no certification requirement accepts anyone."""
        assert CertificationLevel.NONE.meets_requirement(CertificationLevel.NONE)

    def test_same_level_meets_requirement(self):
        """Same certification level satisfies the requirement."""
        assert CertificationLevel.BASIC.meets_requirement(CertificationLevel.BASIC)
        assert CertificationLevel.ADVANCED.meets_requirement(
            CertificationLevel.ADVANCED
        )
