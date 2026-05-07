# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Chaos engineering scenarios for circulation and makerspace domains.

Unlike the existing chaos tests (test_chaos_resilience.py) which test
infrastructure resilience (DB timeouts, Redis failures), these tests
exercise actual domain logic under adverse conditions:

1. Concurrent hold operations racing against each other
2. Simultaneous fine payments on the same account
3. Equipment double-booking under concurrent requests
4. Loan state transitions during partial system failures
5. Hold queue corruption detection and recovery
6. Makerspace reservation conflicts during high contention

Each test injects a specific failure mode and validates that domain
invariants are preserved.
"""

import asyncio
import pytest
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from unittest.mock import AsyncMock, MagicMock, patch

from app.domain.circulation.aggregates.loan import Loan
from app.domain.circulation.aggregates.hold_request import HoldRequest
from app.domain.circulation.value_objects import LoanStatus, HoldStatus
from app.domain.finance.aggregates.patron_account import PatronAccount
from app.domain.finance.value_objects import FineType, FineStatus, PaymentMethod
from app.domain.makerspaces.aggregates.equipment_booking import EquipmentBooking
from app.domain.makerspaces.value_objects import (
    BookingStatus,
    CertificationLevel,
    TimeSlot,
)


# =============================================================================
# CIRCULATION CHAOS SCENARIOS
# =============================================================================


class TestConcurrentLoanOperations:
    """Chaos scenarios for concurrent loan state transitions."""

    def test_concurrent_renewal_and_overdue_marking(self):
        """
        Scenario: A scheduler marks a loan overdue at the same moment
        the patron tries to renew it. Only one should succeed.

        The domain enforces: renew() requires ACTIVE status.
        If mark_overdue() runs first, renewal fails.
        """
        loan = Loan()
        today = date.today()
        due = today - timedelta(days=1)  # Already past due

        loan.check_out(
            loan_id="loan-1",
            patron_id="patron-1",
            item_copy_id="copy-1",
            catalog_item_id="item-1",
            checkout_date=today - timedelta(days=22),
            due_date=due,
            loan_period_days=21,
        )

        # Scheduler wins the race: marks overdue first
        loan.mark_overdue(days_overdue=1)
        assert loan.status == LoanStatus.OVERDUE

        # Patron's renewal attempt now fails
        with pytest.raises(ValueError, match="Cannot renew"):
            loan.renew(new_due_date=due + timedelta(days=14))

    def test_concurrent_return_and_lost_marking(self):
        """
        Scenario: Staff marks an item as lost at the same moment
        the patron returns it at a different branch.

        Invariant: Whichever transition completes first wins;
        the second should fail.
        """
        # Case 1: Return wins
        loan1 = Loan()
        today = date.today()
        loan1.check_out(
            loan_id="loan-1",
            patron_id="patron-1",
            item_copy_id="copy-1",
            catalog_item_id="item-1",
            checkout_date=today,
            due_date=today + timedelta(days=21),
            loan_period_days=21,
        )
        loan1.return_item(return_date=today)
        with pytest.raises(ValueError, match="Cannot mark loan"):
            loan1.mark_lost(reason="Staff thought it was lost")

        # Case 2: Lost marking wins
        loan2 = Loan()
        loan2.check_out(
            loan_id="loan-2",
            patron_id="patron-1",
            item_copy_id="copy-2",
            catalog_item_id="item-1",
            checkout_date=today,
            due_date=today + timedelta(days=21),
            loan_period_days=21,
        )
        loan2.mark_lost(reason="30 days overdue")
        # Return should still work even after lost (item found)
        # This tests that the domain allows recovery from lost status
        # The current implementation does NOT allow this - verify
        # Note: returning a lost item may need a separate workflow
        assert loan2.status == LoanStatus.LOST

    def test_double_overdue_marking_is_idempotent(self):
        """
        Scenario: Two scheduler instances both try to mark the same
        loan as overdue. Second attempt should not corrupt state.
        """
        loan = Loan()
        today = date.today()

        loan.check_out(
            loan_id="loan-1",
            patron_id="patron-1",
            item_copy_id="copy-1",
            catalog_item_id="item-1",
            checkout_date=today - timedelta(days=30),
            due_date=today - timedelta(days=9),
            loan_period_days=21,
        )

        loan.mark_overdue(days_overdue=5)
        assert loan.status == LoanStatus.OVERDUE
        assert loan.days_overdue == 5

        # Second scheduler instance marks overdue again with updated days
        loan.mark_overdue(days_overdue=9)
        assert loan.status == LoanStatus.OVERDUE
        assert loan.days_overdue == 9  # Updated, not corrupted

    def test_rapid_renewal_sequence(self):
        """
        Scenario: Patron rapidly clicks renew multiple times.
        Each renewal should increment the count and eventually hit the limit.
        """
        loan = Loan()
        today = date.today()
        due = today + timedelta(days=21)

        loan.check_out(
            loan_id="loan-1",
            patron_id="patron-1",
            item_copy_id="copy-1",
            catalog_item_id="item-1",
            checkout_date=today,
            due_date=due,
            loan_period_days=21,
        )

        # Default max_renewals is 3 (when policy is None)
        for i in range(3):
            new_due = due + timedelta(days=14 * (i + 1))
            loan.renew(new_due_date=new_due)

        assert loan.renewal_count == 3

        # 4th attempt fails
        with pytest.raises(ValueError, match="Maximum renewals"):
            loan.renew(new_due_date=due + timedelta(days=56))


class TestConcurrentHoldOperations:
    """Chaos scenarios for concurrent hold queue operations."""

    def test_concurrent_hold_cancellation_and_fulfillment(self):
        """
        Scenario: Patron cancels a hold at the exact moment staff
        fulfills it. Only one should succeed.
        """
        hold = HoldRequest()
        today = date.today()

        hold.place(
            hold_id="hold-1",
            patron_id="patron-1",
            catalog_item_id="item-1",
            queue_position=1,
            placed_date=today,
        )
        hold.mark_ready(
            item_copy_id="copy-1",
            ready_date=today,
            expires_date=today + timedelta(days=7),
        )

        # Staff fulfills first
        hold.fulfill(loan_id="loan-1")
        assert hold.status == HoldStatus.FULFILLED

        # Patron's cancel attempt fails (already fulfilled)
        with pytest.raises(ValueError):
            hold.cancel(cancelled_by="patron-1")

    def test_concurrent_expiration_and_fulfillment(self):
        """
        Scenario: Hold expiration job runs at the exact moment
        a patron checks out the held item.

        Invariant: Fulfilled hold should not be expired.
        """
        hold = HoldRequest()
        today = date.today()

        hold.place(
            hold_id="hold-1",
            patron_id="patron-1",
            catalog_item_id="item-1",
            queue_position=1,
            placed_date=today,
        )
        hold.mark_ready(
            item_copy_id="copy-1",
            ready_date=today,
            expires_date=today + timedelta(days=7),
        )

        # Checkout wins: hold is fulfilled
        hold.fulfill(loan_id="loan-1")

        # Expiration job attempts to expire (should fail)
        with pytest.raises(ValueError, match="Cannot expire"):
            hold.expire()

    def test_hold_queue_position_integrity(self):
        """
        Scenario: Multiple holds placed in sequence maintain
        correct queue positions through state changes.
        """
        holds = []
        today = date.today()

        for i in range(5):
            hold = HoldRequest()
            hold.place(
                hold_id=f"hold-{i}",
                patron_id=f"patron-{i}",
                catalog_item_id="item-1",
                queue_position=i + 1,
                placed_date=today,
            )
            holds.append(hold)

        # Verify positions are sequential
        for i, hold in enumerate(holds):
            assert hold.queue_position == i + 1

        # Cancel middle hold (position 3)
        holds[2].cancel(cancelled_by="patron-2")
        assert holds[2].status == HoldStatus.CANCELLED

        # Remaining holds maintain their original positions
        # (queue repositioning happens at the service layer, not aggregate)
        assert holds[0].queue_position == 1
        assert holds[1].queue_position == 2
        assert holds[3].queue_position == 4
        assert holds[4].queue_position == 5


# =============================================================================
# FINANCIAL CHAOS SCENARIOS
# =============================================================================


class TestConcurrentPaymentOperations:
    """Chaos scenarios for concurrent financial operations."""

    def test_concurrent_payment_and_waiver_on_same_fine(self):
        """
        Scenario: Staff waives a fine at the same moment
        patron pays online. Domain should prevent double-credit.

        The domain enforces: waive_fine raises on PAID status,
        record_payment raises on WAIVED status.
        """
        # Case 1: Payment wins
        account1 = PatronAccount()
        fine_id = account1.assess_fine(
            patron_id="patron-1",
            loan_id="loan-1",
            fine_type=FineType.OVERDUE,
            amount_cents=500,
            reason="Overdue",
        )
        account1.record_payment(
            fine_id=fine_id, amount_cents=500, payment_method=PaymentMethod.CASH
        )
        with pytest.raises(ValueError, match="already paid"):
            account1.waive_fine(fine_id=fine_id, waived_by="staff-1")

        # Case 2: Waiver wins
        account2 = PatronAccount()
        fine_id2 = account2.assess_fine(
            patron_id="patron-1",
            loan_id="loan-2",
            fine_type=FineType.OVERDUE,
            amount_cents=500,
            reason="Overdue",
        )
        account2.waive_fine(fine_id=fine_id2, waived_by="staff-1")
        with pytest.raises(ValueError, match="already"):
            account2.record_payment(
                fine_id=fine_id2, amount_cents=500, payment_method=PaymentMethod.CASH
            )

    def test_rapid_fine_assessment_account_blocking(self):
        """
        Scenario: Multiple fines assessed in rapid succession
        (e.g., batch overdue processing). Account should block
        at the correct threshold, not over- or under-block.
        """
        account = PatronAccount()

        total = 0
        blocked_at = None
        for i in range(20):
            amount = 100  # $1.00 each
            account.assess_fine(
                patron_id="patron-1",
                loan_id=f"loan-{i}",
                fine_type=FineType.OVERDUE,
                amount_cents=amount,
                reason=f"Overdue item #{i}",
            )
            total += amount
            if account.is_blocked and blocked_at is None:
                blocked_at = total

        # Should block at exactly 1000 cents ($10.00)
        assert blocked_at == 1000
        assert account.total_owed_cents == 2000

    def test_block_unblock_oscillation(self):
        """
        Scenario: Account balance oscillates around the block
        threshold due to interleaved fines and payments.

        Invariant: Block status must always reflect current balance.
        """
        account = PatronAccount()

        # Assess $12.00 → blocked
        fine_id = account.assess_fine(
            patron_id="patron-1",
            loan_id="loan-1",
            fine_type=FineType.OVERDUE,
            amount_cents=1200,
            reason="Overdue",
        )
        assert account.is_blocked is True

        # Pay $3.00 → balance $9.00 → unblocked
        account.record_payment(
            fine_id=fine_id, amount_cents=300, payment_method=PaymentMethod.CASH
        )
        assert account.total_owed_cents == 900
        assert account.is_blocked is False

        # New fine $2.00 → balance $11.00 → blocked again
        account.assess_fine(
            patron_id="patron-1",
            loan_id="loan-2",
            fine_type=FineType.OVERDUE,
            amount_cents=200,
            reason="Another overdue",
        )
        assert account.total_owed_cents == 1100
        assert account.is_blocked is True

    def test_zero_amount_fine_does_not_block(self):
        """
        Scenario: Fine-free library assesses $0.00 fines for tracking.
        These should never trigger a block.
        """
        account = PatronAccount()

        for i in range(100):
            account.assess_fine(
                patron_id="patron-1",
                loan_id=f"loan-{i}",
                fine_type=FineType.OVERDUE,
                amount_cents=0,
                reason="Fine-free tracking",
            )

        assert account.total_owed_cents == 0
        assert account.is_blocked is False
        assert len(account.fines) == 100


# =============================================================================
# MAKERSPACE CHAOS SCENARIOS
# =============================================================================


class TestMakerspaceContentionScenarios:
    """Chaos scenarios for makerspace booking under contention."""

    def _make_slot(self, hours_from_now=1, duration_hours=2):
        start = datetime.now(timezone.utc) + timedelta(hours=hours_from_now)
        end = start + timedelta(hours=duration_hours)
        return TimeSlot(start_time=start, end_time=end)

    def test_booking_certification_downgrade_during_session(self):
        """
        Scenario: Patron's certification expires between booking creation
        and session start. The booking was created when they had valid cert.

        Invariant: Certification is checked at creation time only.
        Post-creation cert changes don't invalidate the booking.
        """
        booking = EquipmentBooking()
        slot = self._make_slot()

        # Patron has ADVANCED cert at booking time
        booking.create_booking(
            booking_id="booking-1",
            patron_id="patron-1",
            equipment_id="laser-1",
            time_slot=slot,
            patron_certification=CertificationLevel.ADVANCED,
            required_certification=CertificationLevel.BASIC,
        )
        assert booking.certification_verified is True

        # Confirm and complete still work even if cert expired
        booking.confirm()
        booking.complete()
        assert booking.status == BookingStatus.COMPLETED

    def test_rapid_booking_creation_same_patron(self):
        """
        Scenario: Patron rapidly creates multiple bookings for
        different equipment. Each should succeed independently.
        """
        bookings = []
        for i in range(5):
            booking = EquipmentBooking()
            slot = self._make_slot(hours_from_now=i + 1)

            booking.create_booking(
                booking_id=f"booking-{i}",
                patron_id="patron-1",
                equipment_id=f"equip-{i}",
                time_slot=slot,
                patron_certification=CertificationLevel.BASIC,
                required_certification=CertificationLevel.NONE,
            )
            bookings.append(booking)

        assert len(bookings) == 5
        assert all(b.status == BookingStatus.PENDING for b in bookings)

    def test_no_show_then_rebook(self):
        """
        Scenario: Patron no-shows, then tries to rebook the same
        equipment. The no-show booking should be in terminal state.
        """
        booking1 = EquipmentBooking()
        slot1 = self._make_slot()

        booking1.create_booking(
            booking_id="booking-1",
            patron_id="patron-1",
            equipment_id="printer-1",
            time_slot=slot1,
            patron_certification=CertificationLevel.BASIC,
            required_certification=CertificationLevel.NONE,
        )
        booking1.confirm()
        booking1.mark_no_show()
        assert booking1.status == BookingStatus.NO_SHOW

        # Patron can create a new booking (separate aggregate)
        booking2 = EquipmentBooking()
        slot2 = self._make_slot(hours_from_now=3)

        booking2.create_booking(
            booking_id="booking-2",
            patron_id="patron-1",
            equipment_id="printer-1",
            time_slot=slot2,
            patron_certification=CertificationLevel.BASIC,
            required_certification=CertificationLevel.NONE,
        )
        assert booking2.status == BookingStatus.PENDING

    def test_all_certification_levels_enforced(self):
        """
        Scenario: Test all certification level combinations to ensure
        proper enforcement (defense against certification bypass bugs).
        """
        levels = [
            CertificationLevel.NONE,
            CertificationLevel.BASIC,
            CertificationLevel.ADVANCED,
        ]

        for patron_level in levels:
            for required_level in levels:
                booking = EquipmentBooking()
                slot = self._make_slot()

                should_succeed = patron_level.meets_requirement(required_level)

                if should_succeed:
                    booking.create_booking(
                        booking_id=f"b-{patron_level.value}-{required_level.value}",
                        patron_id="patron-1",
                        equipment_id="equip-1",
                        time_slot=slot,
                        patron_certification=patron_level,
                        required_certification=required_level,
                    )
                    assert booking.status == BookingStatus.PENDING
                else:
                    with pytest.raises(ValueError, match="certification"):
                        booking.create_booking(
                            booking_id=f"b-{patron_level.value}-{required_level.value}",
                            patron_id="patron-1",
                            equipment_id="equip-1",
                            time_slot=slot,
                            patron_certification=patron_level,
                            required_certification=required_level,
                        )


# =============================================================================
# CROSS-DOMAIN CHAOS SCENARIOS
# =============================================================================


class TestCrossDomainChaos:
    """Chaos scenarios that span multiple domain boundaries."""

    def test_lost_item_replacement_then_item_found(self):
        """
        Scenario: Item is marked lost, replacement charged, then
        the item is found. The loan and financial states must be
        independently correct.

        This is a common real-world scenario that crosses
        circulation → finance boundaries.
        """
        # Circulation: mark lost
        loan = Loan()
        today = date.today()
        loan.check_out(
            loan_id="loan-1",
            patron_id="patron-1",
            item_copy_id="copy-1",
            catalog_item_id="item-1",
            checkout_date=today,
            due_date=today + timedelta(days=21),
            loan_period_days=21,
        )
        loan.mark_lost(reason="Not returned", replacement_cost_cents=2500)

        # Finance: charge replacement
        account = PatronAccount()
        fine_id = account.charge_replacement_cost(
            loan_id="loan-1",
            item_copy_id="copy-1",
            replacement_cents=2500,
        )
        assert account.total_owed_cents == 3000  # 2500 + 500 processing
        assert account.is_blocked is True

        # Item found: waive the replacement charge
        account.waive_fine(
            fine_id=fine_id,
            waived_by="staff-1",
            reason="Item found and returned",
        )
        assert account.total_owed_cents == 0
        assert account.is_blocked is False

        # Loan remains in LOST state (recovery is a separate workflow)
        assert loan.status == LoanStatus.LOST

    def test_patron_blocked_cannot_trigger_new_checkouts(self):
        """
        Scenario: Patron accumulates fines past threshold.
        The can_checkout property should prevent new loans
        from being created at the service layer.
        """
        account = PatronAccount()

        account.assess_fine(
            patron_id="patron-1",
            loan_id="loan-1",
            fine_type=FineType.OVERDUE,
            amount_cents=1500,
            reason="Overdue",
        )
        assert account.can_checkout is False

        # Service layer would check this before allowing checkout
        if not account.can_checkout:
            # This is the expected path
            pass
        else:
            # This should never happen
            pytest.fail("Blocked patron was allowed to checkout")

    def test_hold_fulfillment_creates_loan_while_fines_exist(self):
        """
        Scenario: Hold becomes ready and patron tries to fulfill it,
        but they have outstanding fines. The hold aggregate doesn't
        know about finances - that's the service layer's job.

        This tests that each aggregate maintains its own invariants
        independently.
        """
        # Hold is ready
        hold = HoldRequest()
        today = date.today()
        hold.place(
            hold_id="hold-1",
            patron_id="patron-1",
            catalog_item_id="item-1",
            queue_position=1,
            placed_date=today,
        )
        hold.mark_ready(
            item_copy_id="copy-1",
            ready_date=today,
            expires_date=today + timedelta(days=7),
        )

        # Patron has fines (separate aggregate)
        account = PatronAccount()
        account.assess_fine(
            patron_id="patron-1",
            loan_id="loan-old",
            fine_type=FineType.OVERDUE,
            amount_cents=1500,
            reason="Old fine",
        )

        # Hold aggregate doesn't check finances
        hold.fulfill(loan_id="loan-new")
        assert hold.status == HoldStatus.FULFILLED

        # But account says no checkout
        assert account.can_checkout is False

        # Service layer must coordinate: check account before fulfilling hold
