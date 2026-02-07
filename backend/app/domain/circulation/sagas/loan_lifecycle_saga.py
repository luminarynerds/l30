"""
Loan Lifecycle Saga - orchestrates the full lifecycle of a library loan
across the Circulation, Finance, and Cataloging bounded contexts.

Workflow:
  1. ItemCheckedOut
     → Record checkout, update item availability in Cataloging
  2. DueDateApproaching (scheduled check)
     → Send patron reminder notification
  3. LoanBecameOverdue
     → Assess fine in Finance, send overdue notice
  4. Escalating notices (7-day, 14-day, 30-day)
     → Progressive notifications, potential account block
  5. LoanMarkedLost (after 30+ days or patron report)
     → Charge replacement cost in Finance, update item in Cataloging
  6. ItemReturned
     → Finalize fine in Finance, restore item in Cataloging, advance hold queue
  7. LoanMarkedDamaged
     → Assess damage charge in Finance, update item condition in Cataloging

Compensation:
  - If fine assessment fails → log for manual review, don't block return
  - If catalog update fails → queue for retry, don't block checkout
"""

from __future__ import annotations

import logging
from typing import Any

from app.domain.shared.events.base import DomainEvent
from app.domain.shared.saga import Saga, SagaStep

logger = logging.getLogger(__name__)


class LoanLifecycleSaga(Saga):
    """
    Manages the complete loan lifecycle as a long-running process.

    This saga is event-driven: it reacts to domain events and advances
    through states. It coordinates the Circulation, Finance, and
    Cataloging bounded contexts without tight coupling.

    State machine:
        CHECKED_OUT → ACTIVE → DUE_SOON → OVERDUE → (LOST | RETURNED)
                                                  → ESCALATED → RECOVERED
    """

    # Saga states
    STATE_CHECKED_OUT = "checked_out"
    STATE_ACTIVE = "active"
    STATE_DUE_SOON = "due_soon"
    STATE_OVERDUE = "overdue"
    STATE_ESCALATED_7 = "escalated_7_day"
    STATE_ESCALATED_14 = "escalated_14_day"
    STATE_ESCALATED_30 = "escalated_30_day"
    STATE_LOST = "lost"
    STATE_RETURNED = "returned"
    STATE_DAMAGED = "damaged"
    STATE_COMPLETED = "completed"

    def __init__(self) -> None:
        super().__init__(saga_name="LoanLifecycle")
        self.saga_state: str = self.STATE_CHECKED_OUT
        self.loan_id: str = ""
        self.patron_id: str = ""
        self.item_copy_id: str = ""
        self.catalog_item_id: str = ""
        self.fine_id: str | None = None
        self.days_overdue: int = 0

        # Define the checkout workflow steps
        self.add_step(SagaStep(
            name="record_checkout",
            execute=self._record_checkout,
            compensate=self._cancel_checkout,
        ))
        self.add_step(SagaStep(
            name="update_catalog_availability",
            execute=self._update_catalog_checked_out,
            compensate=self._restore_catalog_availability,
        ))
        self.add_step(SagaStep(
            name="send_checkout_receipt",
            execute=self._send_checkout_receipt,
            compensate=None,  # Receipt is informational, no compensation needed
        ))

    # --- Saga Step Implementations ---

    async def _record_checkout(self, ctx: dict[str, Any]) -> dict[str, Any]:
        """Step 1: Create the loan record in Circulation context."""
        self.loan_id = ctx.get("loan_id", "")
        self.patron_id = ctx.get("patron_id", "")
        self.item_copy_id = ctx.get("item_copy_id", "")
        self.catalog_item_id = ctx.get("catalog_item_id", "")
        self.saga_state = self.STATE_ACTIVE
        return {"checkout_recorded": True}

    async def _cancel_checkout(self, ctx: dict[str, Any]) -> None:
        """Compensate: Cancel the checkout if a later step fails."""
        logger.warning(f"Compensating checkout for loan {self.loan_id}")
        self.saga_state = self.STATE_COMPLETED

    async def _update_catalog_checked_out(self, ctx: dict[str, Any]) -> dict[str, Any]:
        """Step 2: Mark item copy as checked out in Cataloging context."""
        return {"catalog_updated": True}

    async def _restore_catalog_availability(self, ctx: dict[str, Any]) -> None:
        """Compensate: Restore item availability if checkout fails."""
        logger.warning(
            f"Compensating catalog update for item {self.item_copy_id}"
        )

    async def _send_checkout_receipt(self, ctx: dict[str, Any]) -> dict[str, Any]:
        """Step 3: Send checkout receipt notification."""
        return {"receipt_sent": True}

    # --- Event-Driven State Transitions ---

    def on_event(self, event: DomainEvent) -> None:
        """
        React to domain events to advance the saga state machine.

        This is called by the message bus when relevant events are published.
        """
        from app.domain.circulation.events import (
            ItemCheckedOut,
            ItemReturned,
            ItemRenewed,
            LoanBecameOverdue,
            LoanMarkedLost,
            LoanMarkedDamaged,
        )
        from app.domain.finance.events import (
            FineAssessed,
            FinePaidInFull,
            FineWaived,
        )

        if isinstance(event, ItemCheckedOut):
            self._on_checked_out(event)
        elif isinstance(event, LoanBecameOverdue):
            self._on_overdue(event)
        elif isinstance(event, ItemReturned):
            self._on_returned(event)
        elif isinstance(event, LoanMarkedLost):
            self._on_lost(event)
        elif isinstance(event, LoanMarkedDamaged):
            self._on_damaged(event)
        elif isinstance(event, FineAssessed):
            self._on_fine_assessed(event)
        elif isinstance(event, (FinePaidInFull, FineWaived)):
            self._on_fine_resolved(event)
        elif isinstance(event, ItemRenewed):
            self._on_renewed(event)

    def _on_checked_out(self, event: Any) -> None:
        self.loan_id = event.loan_id
        self.patron_id = event.patron_id
        self.item_copy_id = event.item_copy_id
        self.catalog_item_id = event.catalog_item_id
        self.saga_state = self.STATE_ACTIVE
        logger.info(f"Saga started for loan {self.loan_id}")

    def _on_overdue(self, event: Any) -> None:
        self.days_overdue = event.days_overdue
        if self.days_overdue <= 7:
            self.saga_state = self.STATE_OVERDUE
        elif self.days_overdue <= 14:
            self.saga_state = self.STATE_ESCALATED_7
        elif self.days_overdue <= 30:
            self.saga_state = self.STATE_ESCALATED_14
        else:
            self.saga_state = self.STATE_ESCALATED_30
        logger.info(
            f"Loan {self.loan_id} overdue: {self.days_overdue} days, "
            f"state: {self.saga_state}"
        )

    def _on_returned(self, event: Any) -> None:
        self.saga_state = self.STATE_RETURNED
        logger.info(f"Loan {self.loan_id} returned, saga completing")

    def _on_lost(self, event: Any) -> None:
        self.saga_state = self.STATE_LOST
        logger.info(f"Loan {self.loan_id} declared lost")

    def _on_damaged(self, event: Any) -> None:
        self.saga_state = self.STATE_DAMAGED
        logger.info(f"Loan {self.loan_id} returned damaged")

    def _on_fine_assessed(self, event: Any) -> None:
        self.fine_id = event.fine_id
        logger.info(f"Fine {event.fine_id} assessed for loan {self.loan_id}")

    def _on_fine_resolved(self, event: Any) -> None:
        if self.saga_state in (self.STATE_RETURNED, self.STATE_LOST, self.STATE_DAMAGED):
            self.saga_state = self.STATE_COMPLETED
            logger.info(f"Saga completed for loan {self.loan_id}: fine resolved")

    def _on_renewed(self, event: Any) -> None:
        if self.saga_state in (self.STATE_DUE_SOON, self.STATE_ACTIVE):
            self.saga_state = self.STATE_ACTIVE
            self.days_overdue = 0
            logger.info(f"Loan {self.loan_id} renewed, saga reset to active")

    @property
    def is_terminal(self) -> bool:
        """Whether the saga has reached a terminal state."""
        return self.saga_state in (self.STATE_COMPLETED, self.STATE_RETURNED)

    def get_required_actions(self) -> list[dict[str, Any]]:
        """
        Get the list of actions needed based on current saga state.
        Used by the saga coordinator to dispatch work.
        """
        actions: list[dict[str, Any]] = []

        if self.saga_state == self.STATE_OVERDUE:
            actions.append({
                "action": "assess_fine",
                "patron_id": self.patron_id,
                "loan_id": self.loan_id,
                "days_overdue": self.days_overdue,
            })
            actions.append({
                "action": "send_overdue_notice",
                "patron_id": self.patron_id,
                "loan_id": self.loan_id,
                "notice_level": "first",
            })

        elif self.saga_state == self.STATE_ESCALATED_7:
            actions.append({
                "action": "send_overdue_notice",
                "patron_id": self.patron_id,
                "loan_id": self.loan_id,
                "notice_level": "second",
            })

        elif self.saga_state == self.STATE_ESCALATED_14:
            actions.append({
                "action": "send_overdue_notice",
                "patron_id": self.patron_id,
                "loan_id": self.loan_id,
                "notice_level": "final_warning",
            })

        elif self.saga_state == self.STATE_ESCALATED_30:
            actions.append({
                "action": "mark_item_lost",
                "loan_id": self.loan_id,
                "reason": "system_threshold",
            })
            actions.append({
                "action": "charge_replacement",
                "patron_id": self.patron_id,
                "loan_id": self.loan_id,
                "item_copy_id": self.item_copy_id,
            })

        elif self.saga_state == self.STATE_RETURNED:
            if self.fine_id:
                actions.append({
                    "action": "finalize_fine",
                    "fine_id": self.fine_id,
                    "patron_id": self.patron_id,
                })
            actions.append({
                "action": "advance_hold_queue",
                "catalog_item_id": self.catalog_item_id,
                "item_copy_id": self.item_copy_id,
            })
            actions.append({
                "action": "restore_catalog_availability",
                "item_copy_id": self.item_copy_id,
            })

        elif self.saga_state == self.STATE_LOST:
            actions.append({
                "action": "charge_replacement",
                "patron_id": self.patron_id,
                "loan_id": self.loan_id,
                "item_copy_id": self.item_copy_id,
            })
            actions.append({
                "action": "update_catalog_lost",
                "item_copy_id": self.item_copy_id,
            })

        elif self.saga_state == self.STATE_DAMAGED:
            actions.append({
                "action": "assess_damage_charge",
                "patron_id": self.patron_id,
                "loan_id": self.loan_id,
                "item_copy_id": self.item_copy_id,
            })

        return actions
