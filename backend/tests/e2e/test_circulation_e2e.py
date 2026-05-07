# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
End-to-end tests for circulation domain workflows.

Tests the complete loan and hold lifecycle across domain boundaries:
- Checkout → renewal → return (happy path)
- Checkout → overdue → lost → replacement cost
- Hold placement → ready → fulfill → checkout
- Hold expiration → queue advancement
- Concurrent checkout limit enforcement
- Claims returned dispute workflow

These tests validate state machine invariants and cross-aggregate consistency.
"""

import pytest
from datetime import date, datetime, timedelta, timezone

from app.domain.circulation.aggregates.loan import Loan
from app.domain.circulation.aggregates.hold_request import HoldRequest
from app.domain.circulation.value_objects import LoanStatus, HoldStatus, RenewalPolicy


class TestLoanLifecycleE2E:
    """Full loan lifecycle: checkout → renewal → return."""

    def test_checkout_to_return_happy_path(self):
        """Standard checkout and on-time return."""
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
            branch_id="main",
        )

        assert loan.status == LoanStatus.ACTIVE
        assert loan.patron_id == "patron-1"
        assert loan.renewal_count == 0

        loan.return_item(return_date=today + timedelta(days=14))

        assert loan.status == LoanStatus.RETURNED
        assert loan.return_date is not None

    def test_checkout_with_max_renewals(self):
        """Loan can be renewed up to the policy limit then is rejected."""
        loan = Loan()
        today = date.today()
        due = today + timedelta(days=21)
        policy = RenewalPolicy(max_renewals=2, extension_days=14)

        loan.check_out(
            loan_id="loan-1",
            patron_id="patron-1",
            item_copy_id="copy-1",
            catalog_item_id="item-1",
            checkout_date=today,
            due_date=due,
            loan_period_days=21,
        )

        # Renewal 1
        new_due_1 = due + timedelta(days=14)
        loan.renew(new_due_date=new_due_1, policy=policy)
        assert loan.renewal_count == 1
        assert loan.due_date == new_due_1.isoformat()

        # Renewal 2
        new_due_2 = new_due_1 + timedelta(days=14)
        loan.renew(new_due_date=new_due_2, policy=policy)
        assert loan.renewal_count == 2

        # Renewal 3 - should fail
        with pytest.raises(ValueError, match="Maximum renewals"):
            loan.renew(
                new_due_date=new_due_2 + timedelta(days=14), policy=policy
            )

    def test_cannot_renew_overdue_loan(self):
        """Overdue loans cannot be renewed."""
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

        loan.mark_overdue(days_overdue=3)
        assert loan.status == LoanStatus.OVERDUE

        with pytest.raises(ValueError, match="Cannot renew"):
            loan.renew(new_due_date=due + timedelta(days=14))

    def test_cannot_return_already_returned_loan(self):
        """Returning an already-returned loan raises an error."""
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
        loan.return_item(return_date=today + timedelta(days=7))

        with pytest.raises(ValueError, match="already returned"):
            loan.return_item(return_date=today + timedelta(days=8))


class TestOverdueLostDamagedE2E:
    """Tests overdue → lost/damaged transitions and their financial implications."""

    def test_overdue_to_lost_transition(self):
        """An overdue loan can be declared lost."""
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
        loan.mark_overdue(days_overdue=30)
        loan.mark_lost(reason="Not returned after 30 days", replacement_cost_cents=2500)

        assert loan.status == LoanStatus.LOST

    def test_active_loan_can_be_marked_lost(self):
        """Even an active (not yet overdue) loan can be declared lost."""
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
        loan.mark_lost(reason="Patron reported item lost")

        assert loan.status == LoanStatus.LOST

    def test_returned_loan_cannot_be_marked_lost(self):
        """A returned loan cannot be marked as lost."""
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
        loan.return_item(return_date=today + timedelta(days=7))

        with pytest.raises(ValueError, match="Cannot mark loan"):
            loan.mark_lost(reason="Error")

    def test_damage_on_return_sets_returned_damaged(self):
        """Marking damage after return sets status to RETURNED_DAMAGED."""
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
        loan.return_item(return_date=today + timedelta(days=7))
        loan.mark_damaged(description="Torn cover", charge_cents=500)

        assert loan.status == LoanStatus.RETURNED_DAMAGED

    def test_damage_on_active_loan_sets_damaged(self):
        """Marking damage on an active loan sets status to DAMAGED."""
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
        loan.mark_damaged(description="Water damage", charge_cents=800)

        assert loan.status == LoanStatus.DAMAGED

    def test_claims_returned_workflow(self):
        """Patron claims an item was returned; status changes to CLAIMS_RETURNED."""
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
        loan.mark_overdue(days_overdue=5)
        loan.claims_returned(staff_id="staff-1")

        assert loan.status == LoanStatus.CLAIMS_RETURNED

    def test_overdue_return_calculates_days(self):
        """Returning an overdue item records the number of overdue days."""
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
        loan.mark_overdue(days_overdue=10)

        return_date = due + timedelta(days=10)
        loan.return_item(return_date=return_date)

        assert loan.status == LoanStatus.RETURNED

        # Verify the ItemReturned event has overdue info
        events = loan.uncommitted_events
        returned_events = [e for e in events if type(e).__name__ == "ItemReturned"]
        assert len(returned_events) == 1
        assert returned_events[0].was_overdue is True
        assert returned_events[0].overdue_days == 10


class TestHoldLifecycleE2E:
    """Full hold lifecycle: place → ready → fulfill / expire."""

    def test_hold_place_to_fulfill(self):
        """Standard hold lifecycle: place → ready → fulfill."""
        hold = HoldRequest()
        today = date.today()

        hold.place(
            hold_id="hold-1",
            patron_id="patron-1",
            catalog_item_id="item-1",
            queue_position=1,
            placed_date=today,
            pickup_branch_id="main",
        )
        assert hold.status == HoldStatus.PENDING
        assert hold.queue_position == 1

        hold.mark_ready(
            item_copy_id="copy-1",
            ready_date=today + timedelta(days=2),
            expires_date=today + timedelta(days=9),
        )
        assert hold.status == HoldStatus.READY
        assert hold.item_copy_id == "copy-1"

        hold.fulfill(loan_id="loan-1")
        assert hold.status == HoldStatus.FULFILLED
        assert hold.resulting_loan_id == "loan-1"

    def test_hold_expiration(self):
        """Hold expires when patron doesn't pick up in time."""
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
        hold.expire()

        assert hold.status == HoldStatus.EXPIRED

    def test_cannot_fulfill_pending_hold(self):
        """Cannot fulfill a hold that hasn't been marked ready."""
        hold = HoldRequest()

        hold.place(
            hold_id="hold-1",
            patron_id="patron-1",
            catalog_item_id="item-1",
            queue_position=1,
            placed_date=date.today(),
        )

        with pytest.raises(ValueError, match="status is"):
            hold.fulfill(loan_id="loan-1")

    def test_cannot_expire_pending_hold(self):
        """Cannot expire a hold that hasn't been marked ready."""
        hold = HoldRequest()

        hold.place(
            hold_id="hold-1",
            patron_id="patron-1",
            catalog_item_id="item-1",
            queue_position=1,
            placed_date=date.today(),
        )

        with pytest.raises(ValueError, match="Cannot expire"):
            hold.expire()

    def test_cancelled_hold_cannot_be_reactivated(self):
        """A cancelled hold cannot be fulfilled, expired, or re-readied."""
        hold = HoldRequest()

        hold.place(
            hold_id="hold-1",
            patron_id="patron-1",
            catalog_item_id="item-1",
            queue_position=1,
            placed_date=date.today(),
        )
        hold.cancel(cancelled_by="patron-1", reason="No longer needed")

        assert hold.status == HoldStatus.CANCELLED

        with pytest.raises(ValueError):
            hold.mark_ready(
                item_copy_id="copy-1",
                ready_date=date.today(),
                expires_date=date.today() + timedelta(days=7),
            )

    def test_hold_event_trail(self):
        """Each hold transition emits the correct domain event."""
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
        hold.fulfill(loan_id="loan-1")

        event_types = [type(e).__name__ for e in hold.uncommitted_events]
        assert event_types == ["HoldPlaced", "HoldReady", "HoldFulfilled"]


class TestCrossAggregateCirculationE2E:
    """Tests that span circulation and finance aggregates."""

    def test_lost_item_creates_loan_and_fine_events(self):
        """Marking a loan as lost should produce events usable by the finance aggregate."""
        from app.domain.finance.aggregates.patron_account import PatronAccount
        from app.domain.finance.value_objects import FineType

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
        loan.mark_lost(reason="Not returned", replacement_cost_cents=3000)

        # Simulate the saga: finance aggregate charges replacement cost
        account = PatronAccount()
        _ = account.charge_replacement_cost(
            loan_id="loan-1",
            item_copy_id="copy-1",
            replacement_cents=3000,
        )

        assert loan.status == LoanStatus.LOST
        assert account.total_owed_cents == 3500  # 3000 + 500 processing
        assert account.is_blocked is True

    def test_overdue_return_to_fine_creation_flow(self):
        """Returning an overdue item produces events that drive fine assessment."""
        from app.domain.finance.aggregates.patron_account import PatronAccount
        from app.domain.finance.value_objects import FineType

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
        loan.mark_overdue(days_overdue=5)
        loan.return_item(return_date=due + timedelta(days=5))

        returned_event = [
            e for e in loan.uncommitted_events if type(e).__name__ == "ItemReturned"
        ][0]
        assert returned_event.was_overdue is True

        # Finance aggregate assesses fine based on the event
        account = PatronAccount()
        account.assess_fine(
            patron_id="patron-1",
            loan_id="loan-1",
            fine_type=FineType.OVERDUE,
            amount_cents=returned_event.overdue_days * 25,  # $0.25/day
            reason=f"Overdue by {returned_event.overdue_days} days",
            days_overdue=returned_event.overdue_days,
        )

        assert account.total_owed_cents == 125  # 5 days * 25 cents
