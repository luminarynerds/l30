"""
Circulation Domain Service - orchestrates operations that span multiple aggregates.

Domain services handle operations that don't naturally belong to a single aggregate.
For example, checking out an item involves both the Loan aggregate and the HoldRequest
aggregate (to fulfill a hold).
"""

from __future__ import annotations

import uuid
from datetime import date, timedelta

from app.domain.circulation.aggregates import Loan, HoldRequest
from app.domain.circulation.repositories import LoanRepository, HoldRepository
from app.domain.circulation.value_objects import (
    LoanPeriod,
    RenewalPolicy,
    PatronCheckoutLimits,
    HoldStatus,
)
from app.domain.shared.events.base import DomainEvent


class CirculationDomainService:
    """
    Coordinates complex circulation operations that cross aggregate boundaries.

    This service enforces cross-aggregate invariants like checkout limits
    and hold-to-checkout transitions.
    """

    def __init__(
        self,
        loan_repo: LoanRepository,
        hold_repo: HoldRepository,
    ) -> None:
        self._loan_repo = loan_repo
        self._hold_repo = hold_repo

    async def checkout_item(
        self,
        patron_id: str,
        item_copy_id: str,
        catalog_item_id: str,
        loan_period: LoanPeriod,
        limits: PatronCheckoutLimits,
        branch_id: str = "",
        fulfilling_hold_id: str | None = None,
        actor_id: str | None = None,
    ) -> Loan:
        """
        Check out an item to a patron.

        Enforces:
        - Checkout limits
        - Creates the loan aggregate
        - Fulfills a hold if this checkout satisfies one
        """
        # Enforce checkout limit
        active_count = await self._loan_repo.count_active_by_patron(patron_id)
        if active_count >= limits.max_checkouts:
            raise ValueError(
                f"Patron {patron_id} has reached checkout limit "
                f"({active_count}/{limits.max_checkouts})"
            )

        # Ensure item isn't already checked out
        existing = await self._loan_repo.find_by_item_copy(item_copy_id)
        if existing is not None:
            raise ValueError(f"Item copy {item_copy_id} is already checked out")

        # Create the loan
        loan = Loan()
        checkout_date = date.today()
        due_date = loan_period.due_date_from(checkout_date)
        loan_id = str(uuid.uuid4())

        loan.check_out(
            loan_id=loan_id,
            patron_id=patron_id,
            item_copy_id=item_copy_id,
            catalog_item_id=catalog_item_id,
            checkout_date=checkout_date,
            due_date=due_date,
            loan_period_days=loan_period.days,
            branch_id=branch_id,
            actor_id=actor_id,
        )
        await self._loan_repo.save(loan)

        # Fulfill the hold if applicable
        if fulfilling_hold_id:
            hold = await self._hold_repo.get_by_id(fulfilling_hold_id)
            if hold and hold.status == HoldStatus.READY:
                hold.fulfill(loan_id=loan_id, actor_id=actor_id)
                await self._hold_repo.save(hold)

        return loan

    async def return_item(
        self,
        loan_id: str,
        return_date: date | None = None,
        actor_id: str | None = None,
    ) -> Loan:
        """Return a checked-out item."""
        loan = await self._loan_repo.get_by_id(loan_id)
        if loan is None:
            raise ValueError(f"Loan {loan_id} not found")

        loan.return_item(
            return_date=return_date or date.today(),
            actor_id=actor_id,
        )
        await self._loan_repo.save(loan)
        return loan

    async def renew_loan(
        self,
        loan_id: str,
        policy: RenewalPolicy,
        actor_id: str | None = None,
    ) -> Loan:
        """Renew a loan, extending its due date."""
        loan = await self._loan_repo.get_by_id(loan_id)
        if loan is None:
            raise ValueError(f"Loan {loan_id} not found")

        # Check if holds exist and block renewal if policy requires it
        if policy.blocked_if_holds_exist:
            holds = await self._hold_repo.find_by_catalog_item(
                loan.catalog_item_id, status=HoldStatus.PENDING
            )
            if holds:
                raise ValueError(
                    f"Cannot renew loan {loan_id}: pending holds exist for this item"
                )

        new_due_date = date.fromisoformat(loan.due_date) + timedelta(
            days=policy.extension_days
        )
        loan.renew(new_due_date=new_due_date, policy=policy, actor_id=actor_id)
        await self._loan_repo.save(loan)
        return loan

    async def place_hold(
        self,
        patron_id: str,
        catalog_item_id: str,
        limits: PatronCheckoutLimits,
        pickup_branch_id: str = "",
        actor_id: str | None = None,
    ) -> HoldRequest:
        """Place a hold on a catalog item."""
        # Enforce hold limit
        active_count = await self._hold_repo.count_active_by_patron(patron_id)
        if active_count >= limits.max_holds:
            raise ValueError(
                f"Patron {patron_id} has reached hold limit "
                f"({active_count}/{limits.max_holds})"
            )

        queue_position = await self._hold_repo.get_next_queue_position(catalog_item_id)
        hold = HoldRequest()
        hold_id = str(uuid.uuid4())

        hold.place(
            hold_id=hold_id,
            patron_id=patron_id,
            catalog_item_id=catalog_item_id,
            queue_position=queue_position,
            placed_date=date.today(),
            pickup_branch_id=pickup_branch_id,
            actor_id=actor_id,
        )
        await self._hold_repo.save(hold)
        return hold

    async def process_expired_holds(self) -> list[HoldRequest]:
        """Find and expire holds that are past their pickup window."""
        expired_holds = await self._hold_repo.find_expired_ready()
        for hold in expired_holds:
            hold.expire()
            await self._hold_repo.save(hold)
        return expired_holds

    def collect_events(self, *aggregates: Loan | HoldRequest) -> list[DomainEvent]:
        """Collect uncommitted events from aggregates for publishing."""
        events: list[DomainEvent] = []
        for aggregate in aggregates:
            events.extend(aggregate.uncommitted_events)
        return events
