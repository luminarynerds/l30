"""
PatronAccount Aggregate Root - financial ledger for a patron.

Tracks all fines, payments, waivers, and account status.
The patron account is the single source of truth for "can this patron check out?"
from a financial perspective.
"""

from __future__ import annotations

import uuid
from dataclasses import dataclass, field
from decimal import Decimal

from app.domain.shared.events.base import DomainEvent
from app.domain.shared.interfaces.aggregate import AggregateRoot
from app.domain.shared.value_objects.base import Money
from app.domain.finance.events import (
    FineAssessed,
    FineWaived,
    PaymentRecorded,
    FinePaidInFull,
    ReplacementCostCharged,
    DamageChargeAssessed,
    PatronAccountBlocked,
    PatronAccountUnblocked,
    PaymentPlanCreated,
    PaymentPlanCompleted,
)
from app.domain.finance.value_objects import FineStatus, FineType, PaymentMethod


@dataclass
class FineRecord:
    """In-memory representation of a fine within the aggregate."""

    fine_id: str
    fine_type: FineType
    amount_cents: int
    paid_cents: int = 0
    status: FineStatus = FineStatus.UNPAID
    loan_id: str = ""
    reason: str = ""


class PatronAccount(AggregateRoot):
    """
    Aggregate root for a patron's financial account.

    Invariants:
    - Total owed is always the sum of unpaid/partial fines
    - Account is blocked when total owed exceeds threshold
    - Account is unblocked when total owed drops below threshold
    - A fine can only be waived if not already paid in full
    - Payments cannot exceed the remaining balance on a fine
    """

    BLOCK_THRESHOLD_CENTS = 1000  # $10.00 default

    def __init__(self) -> None:
        super().__init__()
        self.patron_id: str = ""
        self.fines: dict[str, FineRecord] = {}
        self.total_owed_cents: int = 0
        self.total_paid_cents: int = 0
        self.is_blocked: bool = False
        self.active_payment_plan_id: str | None = None

    # --- Commands ---

    def assess_fine(
        self,
        patron_id: str,
        loan_id: str,
        fine_type: FineType,
        amount_cents: int,
        reason: str = "",
        days_overdue: int = 0,
        policy_applied: str = "",
        actor_id: str | None = None,
    ) -> str:
        """Assess a new fine against this patron's account."""
        fine_id = str(uuid.uuid4())
        self._apply(
            FineAssessed(
                fine_id=fine_id,
                patron_id=patron_id,
                loan_id=loan_id,
                fine_type=fine_type.value,
                amount_cents=amount_cents,
                reason=reason,
                days_overdue=days_overdue,
                policy_applied=policy_applied,
                metadata=self._make_metadata(actor_id),
            )
        )
        self._check_block_status(actor_id)
        return fine_id

    def record_payment(
        self,
        fine_id: str,
        amount_cents: int,
        payment_method: PaymentMethod,
        receipt_number: str = "",
        actor_id: str | None = None,
    ) -> None:
        """Record a payment toward a specific fine."""
        fine = self.fines.get(fine_id)
        if fine is None:
            raise ValueError(f"Fine {fine_id} not found on patron account")
        if fine.status in (FineStatus.PAID, FineStatus.WAIVED):
            raise ValueError(f"Fine {fine_id} is already {fine.status}")

        remaining = fine.amount_cents - fine.paid_cents
        if amount_cents > remaining:
            raise ValueError(
                f"Payment {amount_cents} exceeds remaining balance {remaining} on fine {fine_id}"
            )

        payment_id = str(uuid.uuid4())
        self._apply(
            PaymentRecorded(
                payment_id=payment_id,
                fine_id=fine_id,
                patron_id=self.patron_id,
                amount_cents=amount_cents,
                payment_method=payment_method.value,
                receipt_number=receipt_number,
                metadata=self._make_metadata(actor_id),
            )
        )

        # Check if fine is now fully paid
        updated_fine = self.fines[fine_id]
        if updated_fine.paid_cents >= updated_fine.amount_cents:
            self._apply(
                FinePaidInFull(
                    fine_id=fine_id,
                    patron_id=self.patron_id,
                    total_paid_cents=updated_fine.paid_cents,
                    metadata=self._make_metadata(actor_id),
                )
            )

        self._check_unblock_status(actor_id)

    def waive_fine(
        self,
        fine_id: str,
        waived_by: str,
        reason: str = "",
        actor_id: str | None = None,
    ) -> None:
        """Waive a fine entirely."""
        fine = self.fines.get(fine_id)
        if fine is None:
            raise ValueError(f"Fine {fine_id} not found")
        if fine.status == FineStatus.PAID:
            raise ValueError(f"Cannot waive fine {fine_id}: already paid in full")

        self._apply(
            FineWaived(
                fine_id=fine_id,
                patron_id=self.patron_id,
                amount_cents=fine.amount_cents - fine.paid_cents,
                waived_by=waived_by,
                reason=reason,
                metadata=self._make_metadata(actor_id),
            )
        )
        self._check_unblock_status(actor_id)

    def charge_replacement_cost(
        self,
        loan_id: str,
        item_copy_id: str,
        replacement_cents: int,
        processing_fee_cents: int = 500,
        actor_id: str | None = None,
    ) -> str:
        """Charge replacement cost for a lost item."""
        fine_id = str(uuid.uuid4())
        self._apply(
            ReplacementCostCharged(
                fine_id=fine_id,
                patron_id=self.patron_id,
                loan_id=loan_id,
                item_copy_id=item_copy_id,
                amount_cents=replacement_cents + processing_fee_cents,
                processing_fee_cents=processing_fee_cents,
                metadata=self._make_metadata(actor_id),
            )
        )
        self._check_block_status(actor_id)
        return fine_id

    def charge_damage(
        self,
        loan_id: str,
        item_copy_id: str,
        amount_cents: int,
        description: str = "",
        actor_id: str | None = None,
    ) -> str:
        """Assess a damage charge."""
        fine_id = str(uuid.uuid4())
        self._apply(
            DamageChargeAssessed(
                fine_id=fine_id,
                patron_id=self.patron_id,
                loan_id=loan_id,
                item_copy_id=item_copy_id,
                amount_cents=amount_cents,
                damage_description=description,
                metadata=self._make_metadata(actor_id),
            )
        )
        self._check_block_status(actor_id)
        return fine_id

    def _check_block_status(self, actor_id: str | None = None) -> None:
        """Block account if over threshold."""
        if not self.is_blocked and self.total_owed_cents >= self.BLOCK_THRESHOLD_CENTS:
            self._apply(
                PatronAccountBlocked(
                    patron_id=self.patron_id,
                    total_owed_cents=self.total_owed_cents,
                    block_threshold_cents=self.BLOCK_THRESHOLD_CENTS,
                    reason="Outstanding fines exceed threshold",
                    metadata=self._make_metadata(actor_id),
                )
            )

    def _check_unblock_status(self, actor_id: str | None = None) -> None:
        """Unblock account if under threshold."""
        if self.is_blocked and self.total_owed_cents < self.BLOCK_THRESHOLD_CENTS:
            self._apply(
                PatronAccountUnblocked(
                    patron_id=self.patron_id,
                    remaining_balance_cents=self.total_owed_cents,
                    metadata=self._make_metadata(actor_id),
                )
            )

    @property
    def can_checkout(self) -> bool:
        """Whether this patron is allowed to check out items."""
        return not self.is_blocked

    @property
    def outstanding_balance(self) -> Money:
        return Money.from_cents(self.total_owed_cents)

    # --- Event Application ---

    def _when(self, event: DomainEvent) -> None:
        if isinstance(event, FineAssessed):
            self.patron_id = event.patron_id
            self._id = event.patron_id
            self.fines[event.fine_id] = FineRecord(
                fine_id=event.fine_id,
                fine_type=FineType(event.fine_type),
                amount_cents=event.amount_cents,
                loan_id=event.loan_id,
                reason=event.reason,
            )
            self.total_owed_cents += event.amount_cents

        elif isinstance(event, PaymentRecorded):
            fine = self.fines[event.fine_id]
            fine.paid_cents += event.amount_cents
            if fine.paid_cents < fine.amount_cents:
                fine.status = FineStatus.PARTIAL
            self.total_owed_cents -= event.amount_cents
            self.total_paid_cents += event.amount_cents

        elif isinstance(event, FinePaidInFull):
            self.fines[event.fine_id].status = FineStatus.PAID

        elif isinstance(event, FineWaived):
            fine = self.fines[event.fine_id]
            self.total_owed_cents -= (fine.amount_cents - fine.paid_cents)
            fine.status = FineStatus.WAIVED

        elif isinstance(event, ReplacementCostCharged):
            self.fines[event.fine_id] = FineRecord(
                fine_id=event.fine_id,
                fine_type=FineType.LOST_ITEM,
                amount_cents=event.amount_cents,
                loan_id=event.loan_id,
            )
            self.total_owed_cents += event.amount_cents

        elif isinstance(event, DamageChargeAssessed):
            self.fines[event.fine_id] = FineRecord(
                fine_id=event.fine_id,
                fine_type=FineType.DAMAGED_ITEM,
                amount_cents=event.amount_cents,
                loan_id=event.loan_id,
            )
            self.total_owed_cents += event.amount_cents

        elif isinstance(event, PatronAccountBlocked):
            self.is_blocked = True

        elif isinstance(event, PatronAccountUnblocked):
            self.is_blocked = False

        elif isinstance(event, PaymentPlanCreated):
            self.active_payment_plan_id = event.plan_id

        elif isinstance(event, PaymentPlanCompleted):
            self.active_payment_plan_id = None
