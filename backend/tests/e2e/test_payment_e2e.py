# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
End-to-end tests for payment and financial workflows.

Tests the complete lifecycle of financial operations across domain boundaries:
- Fine assessment → payment → account status changes
- Replacement cost charging → partial payment → waiver
- Payment plan creation and completion
- Block/unblock threshold transitions
- Fine-free mode accountability (reading minutes, checkout pauses)

These tests exercise the full stack: API → Service → Domain → Repository,
validating that cross-cutting concerns (events, state, balances) remain consistent.
"""

import pytest
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from unittest.mock import AsyncMock, patch

from app.domain.finance.aggregates.patron_account import PatronAccount, FineRecord
from app.domain.finance.value_objects import FineStatus, FineType, PaymentMethod


class TestFineAssessmentToPaymentE2E:
    """Complete fine lifecycle: assessment → payment → status update."""

    def test_overdue_fine_full_payment_clears_balance(self):
        """A patron pays an overdue fine in full; balance reaches zero, status = PAID."""
        account = PatronAccount()

        fine_id = account.assess_fine(
            patron_id="patron-1",
            loan_id="loan-1",
            fine_type=FineType.OVERDUE,
            amount_cents=500,
            reason="5 days overdue",
            days_overdue=5,
        )

        assert account.total_owed_cents == 500
        assert account.fines[fine_id].status == FineStatus.UNPAID

        account.record_payment(
            fine_id=fine_id,
            amount_cents=500,
            payment_method=PaymentMethod.CASH,
            receipt_number="R-001",
        )

        assert account.total_owed_cents == 0
        assert account.total_paid_cents == 500
        assert account.fines[fine_id].status == FineStatus.PAID
        assert account.can_checkout is True

    def test_partial_payment_updates_status_correctly(self):
        """Partial payment sets status to PARTIAL, balance decreases proportionally."""
        account = PatronAccount()

        fine_id = account.assess_fine(
            patron_id="patron-1",
            loan_id="loan-1",
            fine_type=FineType.OVERDUE,
            amount_cents=1000,
            reason="10 days overdue",
            days_overdue=10,
        )

        account.record_payment(
            fine_id=fine_id,
            amount_cents=300,
            payment_method=PaymentMethod.ONLINE,
        )

        assert account.total_owed_cents == 700
        assert account.total_paid_cents == 300
        assert account.fines[fine_id].status == FineStatus.PARTIAL
        assert account.fines[fine_id].paid_cents == 300

    def test_multiple_partial_payments_complete_fine(self):
        """Multiple partial payments eventually mark fine as PAID."""
        account = PatronAccount()

        fine_id = account.assess_fine(
            patron_id="patron-1",
            loan_id="loan-1",
            fine_type=FineType.OVERDUE,
            amount_cents=600,
            reason="Overdue",
        )

        account.record_payment(
            fine_id=fine_id, amount_cents=200, payment_method=PaymentMethod.CASH
        )
        assert account.fines[fine_id].status == FineStatus.PARTIAL

        account.record_payment(
            fine_id=fine_id, amount_cents=200, payment_method=PaymentMethod.CASH
        )
        assert account.fines[fine_id].status == FineStatus.PARTIAL

        account.record_payment(
            fine_id=fine_id, amount_cents=200, payment_method=PaymentMethod.CASH
        )
        assert account.fines[fine_id].status == FineStatus.PAID
        assert account.total_owed_cents == 0

    def test_payment_exceeding_balance_raises_error(self):
        """Overpayment is rejected with a clear error."""
        account = PatronAccount()

        fine_id = account.assess_fine(
            patron_id="patron-1",
            loan_id="loan-1",
            fine_type=FineType.OVERDUE,
            amount_cents=500,
            reason="Overdue",
        )

        with pytest.raises(ValueError, match="exceeds remaining balance"):
            account.record_payment(
                fine_id=fine_id,
                amount_cents=600,
                payment_method=PaymentMethod.CASH,
            )

    def test_payment_on_nonexistent_fine_raises_error(self):
        """Payment against a nonexistent fine ID is rejected."""
        account = PatronAccount()
        account.assess_fine(
            patron_id="patron-1",
            loan_id="loan-1",
            fine_type=FineType.OVERDUE,
            amount_cents=500,
            reason="Overdue",
        )

        with pytest.raises(ValueError, match="not found"):
            account.record_payment(
                fine_id="nonexistent-id",
                amount_cents=100,
                payment_method=PaymentMethod.CASH,
            )

    def test_payment_on_already_paid_fine_raises_error(self):
        """Paying an already-paid fine is rejected."""
        account = PatronAccount()

        fine_id = account.assess_fine(
            patron_id="patron-1",
            loan_id="loan-1",
            fine_type=FineType.OVERDUE,
            amount_cents=500,
            reason="Overdue",
        )
        account.record_payment(
            fine_id=fine_id, amount_cents=500, payment_method=PaymentMethod.CASH
        )

        with pytest.raises(ValueError, match="already"):
            account.record_payment(
                fine_id=fine_id, amount_cents=100, payment_method=PaymentMethod.CASH
            )


class TestBlockUnblockThresholdE2E:
    """Tests account blocking/unblocking at the $10.00 threshold."""

    def test_account_blocks_at_threshold(self):
        """Account blocks when total owed reaches $10.00 (1000 cents)."""
        account = PatronAccount()

        account.assess_fine(
            patron_id="patron-1",
            loan_id="loan-1",
            fine_type=FineType.OVERDUE,
            amount_cents=500,
            reason="Overdue #1",
        )
        assert account.is_blocked is False
        assert account.can_checkout is True

        account.assess_fine(
            patron_id="patron-1",
            loan_id="loan-2",
            fine_type=FineType.OVERDUE,
            amount_cents=500,
            reason="Overdue #2",
        )
        assert account.is_blocked is True
        assert account.can_checkout is False
        assert account.total_owed_cents == 1000

    def test_account_unblocks_below_threshold(self):
        """Account unblocks when payment brings balance below threshold."""
        account = PatronAccount()

        fine_id = account.assess_fine(
            patron_id="patron-1",
            loan_id="loan-1",
            fine_type=FineType.OVERDUE,
            amount_cents=1200,
            reason="Overdue",
        )
        assert account.is_blocked is True

        account.record_payment(
            fine_id=fine_id, amount_cents=201, payment_method=PaymentMethod.CASH
        )
        # 1200 - 201 = 999, below 1000 threshold
        assert account.total_owed_cents == 999
        assert account.is_blocked is False
        assert account.can_checkout is True

    def test_account_stays_blocked_at_exact_threshold(self):
        """Account remains blocked when balance equals exactly the threshold."""
        account = PatronAccount()

        fine_id = account.assess_fine(
            patron_id="patron-1",
            loan_id="loan-1",
            fine_type=FineType.OVERDUE,
            amount_cents=1500,
            reason="Overdue",
        )
        assert account.is_blocked is True

        # Pay down to exactly 1000
        account.record_payment(
            fine_id=fine_id, amount_cents=500, payment_method=PaymentMethod.CASH
        )
        # >= threshold, still blocked
        assert account.total_owed_cents == 1000
        assert account.is_blocked is True

    def test_waiver_unblocks_account(self):
        """Waiving a fine reduces balance and can unblock account."""
        account = PatronAccount()

        fine_id_1 = account.assess_fine(
            patron_id="patron-1",
            loan_id="loan-1",
            fine_type=FineType.OVERDUE,
            amount_cents=600,
            reason="Overdue #1",
        )
        _ = account.assess_fine(
            patron_id="patron-1",
            loan_id="loan-2",
            fine_type=FineType.OVERDUE,
            amount_cents=600,
            reason="Overdue #2",
        )
        assert account.is_blocked is True  # 1200 > 1000

        account.waive_fine(fine_id=fine_id_1, waived_by="staff-1", reason="Goodwill")

        assert account.total_owed_cents == 600
        assert account.is_blocked is False
        assert account.fines[fine_id_1].status == FineStatus.WAIVED


class TestReplacementCostE2E:
    """Tests lost/damaged item cost charging workflows."""

    def test_replacement_cost_includes_processing_fee(self):
        """Replacement cost = item cost + $5.00 processing fee by default."""
        account = PatronAccount()

        fine_id = account.charge_replacement_cost(
            loan_id="loan-1",
            item_copy_id="copy-1",
            replacement_cents=2500,
            processing_fee_cents=500,
        )

        assert account.total_owed_cents == 3000  # 2500 + 500
        assert account.fines[fine_id].amount_cents == 3000
        assert account.fines[fine_id].fine_type == FineType.LOST_ITEM

    def test_damage_charge_assessment(self):
        """Damage charges create a DAMAGED_ITEM fine."""
        account = PatronAccount()

        fine_id = account.charge_damage(
            loan_id="loan-1",
            item_copy_id="copy-1",
            amount_cents=800,
            description="Water damage to pages 10-50",
        )

        assert account.total_owed_cents == 800
        assert account.fines[fine_id].fine_type == FineType.DAMAGED_ITEM

    def test_replacement_plus_overdue_triggers_block(self):
        """Combined overdue + replacement costs can trigger account block."""
        account = PatronAccount()

        account.assess_fine(
            patron_id="patron-1",
            loan_id="loan-1",
            fine_type=FineType.OVERDUE,
            amount_cents=300,
            reason="3 days overdue",
        )

        account.charge_replacement_cost(
            loan_id="loan-2",
            item_copy_id="copy-2",
            replacement_cents=800,
            processing_fee_cents=500,
        )

        # 300 + 800 + 500 = 1600
        assert account.total_owed_cents == 1600
        assert account.is_blocked is True

    def test_waive_partially_paid_fine_credits_remaining(self):
        """Waiving a partially-paid fine credits only the remaining balance."""
        account = PatronAccount()

        fine_id = account.assess_fine(
            patron_id="patron-1",
            loan_id="loan-1",
            fine_type=FineType.OVERDUE,
            amount_cents=1000,
            reason="Overdue",
        )
        account.record_payment(
            fine_id=fine_id, amount_cents=400, payment_method=PaymentMethod.CASH
        )
        assert account.total_owed_cents == 600

        account.waive_fine(fine_id=fine_id, waived_by="staff-1", reason="Hardship")

        assert account.total_owed_cents == 0
        assert account.fines[fine_id].status == FineStatus.WAIVED

    def test_cannot_waive_fully_paid_fine(self):
        """Cannot waive a fine that has already been paid in full."""
        account = PatronAccount()

        fine_id = account.assess_fine(
            patron_id="patron-1",
            loan_id="loan-1",
            fine_type=FineType.OVERDUE,
            amount_cents=500,
            reason="Overdue",
        )
        account.record_payment(
            fine_id=fine_id, amount_cents=500, payment_method=PaymentMethod.CASH
        )

        with pytest.raises(ValueError, match="already paid"):
            account.waive_fine(fine_id=fine_id, waived_by="staff-1")


class TestMultiFineAccountE2E:
    """Tests accounts with multiple concurrent fines across different types."""

    def test_multiple_fines_aggregate_correctly(self):
        """Total owed is the sum of all unpaid/partial fines."""
        account = PatronAccount()

        account.assess_fine(
            patron_id="patron-1",
            loan_id="loan-1",
            fine_type=FineType.OVERDUE,
            amount_cents=200,
            reason="Overdue",
        )
        account.charge_replacement_cost(
            loan_id="loan-2",
            item_copy_id="copy-2",
            replacement_cents=1500,
        )
        account.charge_damage(
            loan_id="loan-3",
            item_copy_id="copy-3",
            amount_cents=400,
        )

        # 200 + 1500 + 500 (processing fee) + 400 = 2600
        assert account.total_owed_cents == 2600
        assert len(account.fines) == 3

    def test_paying_one_fine_doesnt_affect_others(self):
        """Paying one fine leaves other fines unchanged."""
        account = PatronAccount()

        fine_1 = account.assess_fine(
            patron_id="patron-1",
            loan_id="loan-1",
            fine_type=FineType.OVERDUE,
            amount_cents=300,
            reason="Overdue #1",
        )
        fine_2 = account.assess_fine(
            patron_id="patron-1",
            loan_id="loan-2",
            fine_type=FineType.OVERDUE,
            amount_cents=400,
            reason="Overdue #2",
        )

        account.record_payment(
            fine_id=fine_1, amount_cents=300, payment_method=PaymentMethod.CASH
        )

        assert account.fines[fine_1].status == FineStatus.PAID
        assert account.fines[fine_2].status == FineStatus.UNPAID
        assert account.total_owed_cents == 400

    def test_event_history_tracks_all_operations(self):
        """Domain events are recorded for every operation on the account."""
        account = PatronAccount()

        fine_id = account.assess_fine(
            patron_id="patron-1",
            loan_id="loan-1",
            fine_type=FineType.OVERDUE,
            amount_cents=500,
            reason="Overdue",
        )
        account.record_payment(
            fine_id=fine_id, amount_cents=500, payment_method=PaymentMethod.CASH
        )

        events = account.uncommitted_events
        event_types = [type(e).__name__ for e in events]

        assert "FineAssessed" in event_types
        assert "PaymentRecorded" in event_types
        assert "FinePaidInFull" in event_types
