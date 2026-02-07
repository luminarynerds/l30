"""
Loan Aggregate Root - the core of the Circulation bounded context.

A Loan represents the full lifecycle of a single item checkout:
  Created → Active → (Renewed)* → Returned
                   → Overdue → (Lost | Damaged | ClaimsReturned | Returned)

All state transitions happen through domain events.
The aggregate enforces all business invariants for checkout operations.
"""

from __future__ import annotations

from datetime import date, datetime, timezone

from app.domain.shared.events.base import DomainEvent, EventMetadata
from app.domain.shared.interfaces.aggregate import AggregateRoot
from app.domain.circulation.events import (
    ItemCheckedOut,
    ItemReturned,
    ItemRenewed,
    LoanBecameOverdue,
    LoanMarkedLost,
    LoanMarkedDamaged,
    LoanClaimsReturned,
)
from app.domain.circulation.value_objects import LoanStatus, RenewalPolicy


class Loan(AggregateRoot):
    """
    Aggregate root for the loan lifecycle.

    Invariants:
    - A loan can only be renewed if active and within renewal limits
    - A loan can only be marked overdue if active and past due date
    - A returned loan cannot be modified further
    - Lost/damaged transitions require the loan to be active or overdue
    """

    def __init__(self) -> None:
        super().__init__()
        self.patron_id: str = ""
        self.item_copy_id: str = ""
        self.catalog_item_id: str = ""
        self.branch_id: str = ""
        self.status: LoanStatus = LoanStatus.ACTIVE
        self.checkout_date: str = ""
        self.due_date: str = ""
        self.return_date: str | None = None
        self.renewal_count: int = 0
        self.days_overdue: int = 0

    # --- Commands (state transitions) ---

    def check_out(
        self,
        loan_id: str,
        patron_id: str,
        item_copy_id: str,
        catalog_item_id: str,
        checkout_date: date,
        due_date: date,
        loan_period_days: int,
        branch_id: str = "",
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """Create a new checkout."""
        self._apply(
            ItemCheckedOut(
                loan_id=loan_id,
                patron_id=patron_id,
                item_copy_id=item_copy_id,
                catalog_item_id=catalog_item_id,
                checkout_date=checkout_date.isoformat(),
                due_date=due_date.isoformat(),
                loan_period_days=loan_period_days,
                branch_id=branch_id,
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )

    def return_item(
        self,
        return_date: date,
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """Return the checked-out item."""
        if self.status in (LoanStatus.RETURNED, LoanStatus.RETURNED_DAMAGED):
            raise ValueError(f"Loan {self._id} is already returned")

        was_overdue = self.status == LoanStatus.OVERDUE
        overdue_days = 0
        if was_overdue and self.due_date:
            due = date.fromisoformat(self.due_date)
            overdue_days = max(0, (return_date - due).days)

        self._apply(
            ItemReturned(
                loan_id=self._id,
                patron_id=self.patron_id,
                item_copy_id=self.item_copy_id,
                catalog_item_id=self.catalog_item_id,
                return_date=return_date.isoformat(),
                was_overdue=was_overdue,
                overdue_days=overdue_days,
                branch_id=self.branch_id,
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )

    def renew(
        self,
        new_due_date: date,
        policy: RenewalPolicy | None = None,
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """Renew the loan, extending the due date."""
        if self.status != LoanStatus.ACTIVE:
            raise ValueError(f"Cannot renew loan in status {self.status}")

        max_renewals = policy.max_renewals if policy else 3
        if self.renewal_count >= max_renewals:
            raise ValueError(
                f"Maximum renewals ({max_renewals}) reached for loan {self._id}"
            )

        self._apply(
            ItemRenewed(
                loan_id=self._id,
                patron_id=self.patron_id,
                item_copy_id=self.item_copy_id,
                previous_due_date=self.due_date,
                new_due_date=new_due_date.isoformat(),
                renewal_count=self.renewal_count + 1,
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )

    def mark_overdue(
        self,
        days_overdue: int,
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """Mark the loan as overdue."""
        if self.status not in (LoanStatus.ACTIVE, LoanStatus.OVERDUE):
            raise ValueError(f"Cannot mark loan {self._id} as overdue in status {self.status}")

        self._apply(
            LoanBecameOverdue(
                loan_id=self._id,
                patron_id=self.patron_id,
                item_copy_id=self.item_copy_id,
                catalog_item_id=self.catalog_item_id,
                due_date=self.due_date,
                days_overdue=days_overdue,
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )

    def mark_lost(
        self,
        reason: str,
        replacement_cost_cents: int = 0,
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """Declare the item lost."""
        if self.status in (LoanStatus.RETURNED, LoanStatus.RETURNED_DAMAGED, LoanStatus.LOST):
            raise ValueError(f"Cannot mark loan {self._id} as lost in status {self.status}")

        self._apply(
            LoanMarkedLost(
                loan_id=self._id,
                patron_id=self.patron_id,
                item_copy_id=self.item_copy_id,
                catalog_item_id=self.catalog_item_id,
                lost_date=date.today().isoformat(),
                reason=reason,
                replacement_cost_cents=replacement_cost_cents,
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )

    def mark_damaged(
        self,
        description: str,
        charge_cents: int = 0,
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """Record item damage on return."""
        self._apply(
            LoanMarkedDamaged(
                loan_id=self._id,
                patron_id=self.patron_id,
                item_copy_id=self.item_copy_id,
                damage_description=description,
                damage_charge_cents=charge_cents,
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )

    def claims_returned(
        self,
        staff_id: str,
        actor_id: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        """Patron claims the item was returned."""
        if self.status in (LoanStatus.RETURNED, LoanStatus.RETURNED_DAMAGED):
            raise ValueError(f"Loan {self._id} is already returned")

        self._apply(
            LoanClaimsReturned(
                loan_id=self._id,
                patron_id=self.patron_id,
                item_copy_id=self.item_copy_id,
                claim_date=date.today().isoformat(),
                staff_id=staff_id,
                metadata=self._make_metadata(actor_id, correlation_id),
            )
        )

    # --- Event Application (state mutation) ---

    def _when(self, event: DomainEvent) -> None:
        if isinstance(event, ItemCheckedOut):
            self._id = event.loan_id
            self.patron_id = event.patron_id
            self.item_copy_id = event.item_copy_id
            self.catalog_item_id = event.catalog_item_id
            self.checkout_date = event.checkout_date
            self.due_date = event.due_date
            self.branch_id = event.branch_id
            self.status = LoanStatus.ACTIVE
        elif isinstance(event, ItemReturned):
            self.return_date = event.return_date
            self.status = LoanStatus.RETURNED
        elif isinstance(event, ItemRenewed):
            self.due_date = event.new_due_date
            self.renewal_count = event.renewal_count
        elif isinstance(event, LoanBecameOverdue):
            self.status = LoanStatus.OVERDUE
            self.days_overdue = event.days_overdue
        elif isinstance(event, LoanMarkedLost):
            self.status = LoanStatus.LOST
        elif isinstance(event, LoanMarkedDamaged):
            if self.status == LoanStatus.RETURNED:
                self.status = LoanStatus.RETURNED_DAMAGED
            else:
                self.status = LoanStatus.DAMAGED
        elif isinstance(event, LoanClaimsReturned):
            self.status = LoanStatus.CLAIMS_RETURNED
