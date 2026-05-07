# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Service for fund management and fiscal year operations.

Handles:
- Fund lifecycle (creation, closure, rollover)
- Budget validation and enforcement
- Fiscal year transitions
"""
import logging
from decimal import Decimal
from typing import Optional

from sqlalchemy import select, and_
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.acquisition import Fund, FundStatus, PurchaseOrder, PurchaseOrderStatus
from ..models.user import User

logger = logging.getLogger(__name__)


class FundService:
    """Service for fund operations."""

    def __init__(self, db: AsyncSession):
        """Initialize the fund service.

        Args:
            db: Database session for operations
        """
        self.db = db

    async def can_close_fund(self, fund: Fund) -> tuple[bool, Optional[str]]:
        """Check if a fund can be closed without data integrity issues.

        A fund cannot be closed if it has:
        - Pending purchase orders
        - Purchase orders awaiting approval

        Args:
            fund: Fund to check for closure eligibility

        Returns:
            Tuple of (can_close: bool, reason: Optional[str])
            - If can_close is False, reason explains why
        """
        if fund.status == FundStatus.CLOSED:
            return False, "Fund is already closed"

        # Check for pending/unapproved purchase orders
        pending_po_result = await self.db.execute(
            select(PurchaseOrder).where(
                and_(
                    PurchaseOrder.fund_id == fund.id,
                    PurchaseOrder.status.in_([
                        PurchaseOrderStatus.PENDING_APPROVAL,
                        PurchaseOrderStatus.DRAFT,
                    ])
                )
            )
        )
        pending_pos = pending_po_result.scalars().all()

        if pending_pos:
            po_count = len(pending_pos)
            po_numbers = ", ".join(po.po_number for po in pending_pos[:5])
            reason = f"Fund has {po_count} pending purchase order(s): {po_numbers}"
            if po_count > 5:
                reason += f" (+{po_count - 5} more)"
            return False, reason

        return True, None

    async def validate_fiscal_year_match(
        self, po: PurchaseOrder, fund: Fund
    ) -> tuple[bool, Optional[str]]:
        """Validate that PO and fund fiscal years match.

        Args:
            po: Purchase order to validate
            fund: Fund to validate against

        Returns:
            Tuple of (matches: bool, reason: Optional[str])
        """
        po_year = po.order_date.year if po.order_date else None
        if po_year is None:
            return False, "Purchase order has no order date"

        if po_year != fund.fiscal_year:
            return (
                False,
                f"PO order year ({po_year}) does not match fund fiscal year ({fund.fiscal_year})",
            )

        return True, None

    async def validate_fund_not_closed(
        self, fund: Fund
    ) -> tuple[bool, Optional[str]]:
        """Validate that a fund is not closed.

        Args:
            fund: Fund to validate

        Returns:
            Tuple of (is_active: bool, reason: Optional[str])
        """
        if fund.status == FundStatus.CLOSED:
            return False, f"Fund {fund.code} is closed and cannot accept new orders"

        return True, None

    async def validate_available_budget(
        self, fund: Fund, amount: Decimal
    ) -> tuple[bool, Optional[str]]:
        """Validate that sufficient budget is available for an encumbrance.

        Args:
            fund: Fund to check budget for
            amount: Amount to encumber

        Returns:
            Tuple of (sufficient: bool, reason: Optional[str])
        """
        available = fund.available_amount
        if amount > available:
            return (
                False,
                f"Insufficient available budget. Requested: ${amount}, Available: ${available}",
            )

        return True, None

    async def prepare_fund_rollover(
        self, current_fund: Fund, next_fiscal_year: int
    ) -> tuple[Optional[Fund], Optional[str]]:
        """Prepare a fund for rollover to the next fiscal year.

        This validates that the fund can be rolled over and calculates the
        carry-forward amount, but does NOT modify the database.

        Args:
            current_fund: Current year's fund
            next_fiscal_year: Target fiscal year for rollover

        Returns:
            Tuple of (new_fund_data: Optional[dict], error: Optional[str])
            - If successful, returns dict with calculated values for new fund
            - If unsuccessful, returns None with error message
        """
        # Check if fund can be closed
        can_close, close_reason = await self.can_close_fund(current_fund)
        if not can_close:
            return None, f"Cannot perform rollover: {close_reason}"

        # Verify fiscal year progression
        if next_fiscal_year != current_fund.fiscal_year + 1:
            return (
                None,
                f"Can only rollover to next fiscal year. Current: {current_fund.fiscal_year}, Requested: {next_fiscal_year}",
            )

        # Calculate carry-forward amount
        # Unspent = allocated - spent (don't carry encumbered)
        unspent_amount = current_fund.allocated_amount - current_fund.spent_amount

        # Create new fund data (caller will save it)
        new_fund_data = {
            "code": current_fund.code.replace(str(current_fund.fiscal_year), str(next_fiscal_year)),
            "name": current_fund.name.replace(str(current_fund.fiscal_year), str(next_fiscal_year)),
            "fiscal_year": next_fiscal_year,
            "allocated_amount": max(Decimal("0"), unspent_amount),  # Can't go negative
            "encumbered_amount": Decimal("0"),
            "spent_amount": Decimal("0"),
            "status": FundStatus.ACTIVE,
            "description": current_fund.description,
        }

        return new_fund_data, None
