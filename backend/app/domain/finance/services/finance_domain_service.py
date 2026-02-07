"""
Finance Domain Service - handles fine assessment and payment workflows.

Listens to Circulation events to assess fines automatically.
"""

from __future__ import annotations

from app.domain.finance.aggregates.patron_account import PatronAccount
from app.domain.finance.policies import FineCalculationPolicy, DailyRatePolicy
from app.domain.finance.repositories import PatronAccountRepository
from app.domain.finance.value_objects import FineType, PaymentMethod


class FinanceDomainService:
    """
    Orchestrates financial operations.

    Responds to Circulation events:
    - LoanBecameOverdue → calculate and assess fine
    - LoanMarkedLost → charge replacement cost
    - LoanMarkedDamaged → assess damage charge
    - ItemReturned → finalize fine accrual
    """

    def __init__(
        self,
        account_repo: PatronAccountRepository,
        default_policy: FineCalculationPolicy | None = None,
    ) -> None:
        self._account_repo = account_repo
        self._default_policy = default_policy or DailyRatePolicy()

    async def assess_overdue_fine(
        self,
        patron_id: str,
        loan_id: str,
        days_overdue: int,
        item_type: str = "",
        patron_role: str = "",
        actor_id: str | None = None,
    ) -> str | None:
        """Calculate and assess an overdue fine using the configured policy."""
        calculation = self._default_policy.calculate(
            days_overdue=days_overdue,
            item_type=item_type,
            patron_role=patron_role,
        )

        if calculation.amount.is_zero():
            return None

        account = await self._get_or_create_account(patron_id)
        fine_id = account.assess_fine(
            patron_id=patron_id,
            loan_id=loan_id,
            fine_type=FineType.OVERDUE,
            amount_cents=calculation.amount.to_cents(),
            reason=f"Overdue: {days_overdue} days",
            days_overdue=days_overdue,
            policy_applied=calculation.policy_applied,
            actor_id=actor_id,
        )
        await self._account_repo.save(account)
        return fine_id

    async def charge_lost_item(
        self,
        patron_id: str,
        loan_id: str,
        item_copy_id: str,
        replacement_cost_cents: int,
        processing_fee_cents: int = 500,
        actor_id: str | None = None,
    ) -> str:
        """Charge replacement cost for a lost item."""
        account = await self._get_or_create_account(patron_id)
        fine_id = account.charge_replacement_cost(
            loan_id=loan_id,
            item_copy_id=item_copy_id,
            replacement_cents=replacement_cost_cents,
            processing_fee_cents=processing_fee_cents,
            actor_id=actor_id,
        )
        await self._account_repo.save(account)
        return fine_id

    async def charge_damage(
        self,
        patron_id: str,
        loan_id: str,
        item_copy_id: str,
        amount_cents: int,
        description: str = "",
        actor_id: str | None = None,
    ) -> str:
        """Assess a damage charge."""
        account = await self._get_or_create_account(patron_id)
        fine_id = account.charge_damage(
            loan_id=loan_id,
            item_copy_id=item_copy_id,
            amount_cents=amount_cents,
            description=description,
            actor_id=actor_id,
        )
        await self._account_repo.save(account)
        return fine_id

    async def record_payment(
        self,
        patron_id: str,
        fine_id: str,
        amount_cents: int,
        payment_method: PaymentMethod,
        receipt_number: str = "",
        actor_id: str | None = None,
    ) -> None:
        """Record a payment toward a fine."""
        account = await self._get_or_create_account(patron_id)
        account.record_payment(
            fine_id=fine_id,
            amount_cents=amount_cents,
            payment_method=payment_method,
            receipt_number=receipt_number,
            actor_id=actor_id,
        )
        await self._account_repo.save(account)

    async def waive_fine(
        self,
        patron_id: str,
        fine_id: str,
        waived_by: str,
        reason: str = "",
        actor_id: str | None = None,
    ) -> None:
        """Waive a fine."""
        account = await self._get_or_create_account(patron_id)
        account.waive_fine(
            fine_id=fine_id,
            waived_by=waived_by,
            reason=reason,
            actor_id=actor_id,
        )
        await self._account_repo.save(account)

    async def check_can_checkout(self, patron_id: str) -> bool:
        """Check if patron is financially eligible to check out items."""
        account = await self._account_repo.get_by_id(patron_id)
        if account is None:
            return True  # No financial history = no blocks
        return account.can_checkout

    async def _get_or_create_account(self, patron_id: str) -> PatronAccount:
        account = await self._account_repo.get_by_id(patron_id)
        if account is None:
            account = PatronAccount()
            account._id = patron_id
            account.patron_id = patron_id
        return account
