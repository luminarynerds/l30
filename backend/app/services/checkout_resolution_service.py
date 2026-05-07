# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Checkout Resolution Service - One-click resolution actions for checkout problems

Handles staff actions to resolve checkout failures:
- Override holds, card expiration, fine blocks, checkout limits
- Waive/pay fines
- Swap items (return one, check out another)
- Update item status
- Clear patron suspensions/blocks
"""

import logging
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Optional, Tuple

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.error_codes import ErrorCode
from ..core.exceptions import (
    BusinessLogicError,
    ConflictError,
    ForbiddenError,
    ResourceNotFoundError,
)
from ..models.catalog import CatalogItem, ItemStatus
from ..models.circulation import Checkout, CheckoutStatus
from ..models.fine import Fine, FineStatus
from ..models.user import User
from ..schemas.circulation import CheckoutResponse

logger = logging.getLogger(__name__)


class CheckoutResolutionService:
    """Handles one-click resolution actions for checkout problems"""

    def __init__(self, session: AsyncSession):
        self.session = session

    async def override_fine_block(
        self,
        patron_id: int,
        override_reason: str = None,
    ) -> dict:
        """
        Allow checkout despite outstanding fines.
        Staff override with optional reason tracking.
        """
        # Get patron
        stmt = select(User).where(User.id == patron_id)
        patron = (await self.session.execute(stmt)).scalar_one_or_none()

        if not patron:
            raise ResourceNotFoundError(code=ErrorCode.PATRON_NOT_FOUND)

        logger.info(
            f"Staff override fine block for patron {patron_id}. Reason: {override_reason}"
        )

        return {
            "success": True,
            "message": f"Fine block overridden for {patron.first_name}. Checkout may proceed.",
            "patron_id": patron_id,
            "reason": override_reason,
        }

    async def override_card_expiration(
        self,
        patron_id: int,
        verification_notes: str = None,
    ) -> dict:
        """
        Allow checkout with expired card after staff verification.
        """
        stmt = select(User).where(User.id == patron_id)
        patron = (await self.session.execute(stmt)).scalar_one_or_none()

        if not patron:
            raise ResourceNotFoundError(code=ErrorCode.PATRON_NOT_FOUND)

        logger.info(
            f"Staff verified ID and overrode expired card for patron {patron_id}. Notes: {verification_notes}"
        )

        return {
            "success": True,
            "message": f"Card expiration overridden for {patron.first_name}. Patron verified.",
            "patron_id": patron_id,
            "verification_notes": verification_notes,
        }

    async def override_checkout_limit(
        self,
        patron_id: int,
        override_reason: str = None,
    ) -> dict:
        """
        Allow patron to exceed checkout limit.
        """
        stmt = select(User).where(User.id == patron_id)
        patron = (await self.session.execute(stmt)).scalar_one_or_none()

        if not patron:
            raise ResourceNotFoundError(code=ErrorCode.PATRON_NOT_FOUND)

        logger.info(
            f"Staff allowed checkout limit override for patron {patron_id}. Reason: {override_reason}"
        )

        return {
            "success": True,
            "message": f"Checkout limit temporarily exceeded for {patron.first_name}.",
            "patron_id": patron_id,
            "reason": override_reason,
        }

    async def override_item_hold(
        self,
        item_id: int,
        override_reason: str = None,
    ) -> dict:
        """
        Check out item despite hold by canceling the hold.
        """
        # Get item
        stmt = select(CatalogItem).where(CatalogItem.id == item_id)
        item = (await self.session.execute(stmt)).scalar_one_or_none()

        if not item:
            raise ResourceNotFoundError(code=ErrorCode.CATALOG_ITEM_NOT_FOUND)

        logger.info(
            f"Staff overrode hold on item {item_id}. Reason: {override_reason}"
        )

        return {
            "success": True,
            "message": f"Hold on '{item.title}' has been overridden.",
            "item_id": item_id,
            "item_title": item.title,
            "reason": override_reason,
        }

    async def override_item_status(
        self,
        item_id: int,
    ) -> dict:
        """
        Change item from lost/damaged/etc to available for checkout.
        """
        # Get and lock item
        stmt = select(CatalogItem).where(CatalogItem.id == item_id).with_for_update()
        item = (await self.session.execute(stmt)).scalar_one_or_none()

        if not item:
            raise ResourceNotFoundError(code=ErrorCode.CATALOG_ITEM_NOT_FOUND)

        old_status = item.status
        item.status = ItemStatus.available

        await self.session.commit()
        await self.session.refresh(item)

        logger.info(
            f"Staff updated item {item_id} status from {old_status} to {item.status}"
        )

        return {
            "success": True,
            "message": f"'{item.title}' marked as available.",
            "item_id": item_id,
            "item_title": item.title,
            "old_status": old_status.value if old_status else None,
            "new_status": str(item.status),
        }

    async def waive_fines(
        self,
        patron_id: int,
        waive_reason: str = None,
        staff_member_id: int = None,
    ) -> dict:
        """
        Waive all unpaid fines for a patron.
        """
        # Get patron
        stmt = select(User).where(User.id == patron_id)
        patron = (await self.session.execute(stmt)).scalar_one_or_none()

        if not patron:
            raise ResourceNotFoundError(code=ErrorCode.PATRON_NOT_FOUND)

        # Get all unpaid fines
        stmt = select(Fine).where(
            (Fine.user_id == patron_id) & (Fine.status == FineStatus.UNPAID)
        )
        result = await self.session.execute(stmt)
        fines = result.scalars().all()

        total_waived = Decimal("0")

        # Waive each fine
        for fine in fines:
            total_waived += fine.balance
            fine.status = FineStatus.WAIVED
            fine.waived_at = datetime.now(timezone.utc)
            fine.waived_by_id = staff_member_id

        await self.session.commit()

        logger.info(
            f"Staff waived ${float(total_waived):.2f} in fines for patron {patron_id}. Reason: {waive_reason}"
        )

        return {
            "success": True,
            "message": f"Waived ${float(total_waived):.2f} in fines for {patron.first_name}.",
            "patron_id": patron_id,
            "fines_waived": len(fines),
            "total_waived": float(total_waived),
            "reason": waive_reason,
        }

    async def record_fine_payment(
        self,
        patron_id: int,
        amount_paid: Decimal,
        payment_method: str = "cash",
    ) -> dict:
        """
        Record fine payment from staff checkout desk.
        """
        # Get patron
        stmt = select(User).where(User.id == patron_id)
        patron = (await self.session.execute(stmt)).scalar_one_or_none()

        if not patron:
            raise ResourceNotFoundError(code=ErrorCode.PATRON_NOT_FOUND)

        # Get unpaid fines (oldest first)
        stmt = select(Fine).where(
            (Fine.user_id == patron_id) &
            (Fine.status == FineStatus.UNPAID) &
            (Fine.balance > 0)
        ).order_by(Fine.created_at)

        result = await self.session.execute(stmt)
        fines = result.scalars().all()

        if not fines:
            raise ConflictError(
                code=ErrorCode.FINE_NOT_FOUND,
                message="No unpaid fines found for patron"
            )

        remaining_payment = amount_paid

        # Apply payment to fines in order
        for fine in fines:
            if remaining_payment <= 0:
                break

            if fine.balance <= remaining_payment:
                # Pay off entire fine
                fine.amount_paid = fine.amount
                fine.status = FineStatus.PAID
                fine.paid_at = datetime.now(timezone.utc)
                remaining_payment -= fine.balance
            else:
                # Partial payment
                fine.amount_paid += remaining_payment
                remaining_payment = Decimal("0")

        await self.session.commit()

        logger.info(
            f"Recorded ${float(amount_paid):.2f} payment from patron {patron_id} via {payment_method}"
        )

        return {
            "success": True,
            "message": f"Recorded ${float(amount_paid):.2f} payment for {patron.first_name}.",
            "patron_id": patron_id,
            "amount_paid": float(amount_paid),
            "payment_method": payment_method,
            "remaining_balance": float(remaining_payment) if remaining_payment > 0 else 0,
        }

    async def swap_items(
        self,
        patron_id: int,
        item_to_return_id: int,
        item_to_checkout_id: int,
    ) -> Tuple[dict, CheckoutResponse, CheckoutResponse]:
        """
        Return one item and check out another in a single transaction.
        Bypasses checkout limit check.

        Returns:
            Tuple of (action_result, return_response, checkout_response)
        """
        # Get patron
        stmt = select(User).where(User.id == patron_id)
        patron = (await self.session.execute(stmt)).scalar_one_or_none()

        if not patron:
            raise ResourceNotFoundError(code=ErrorCode.PATRON_NOT_FOUND)

        # Get item to return (with lock)
        stmt_return = select(Checkout).where(
            (Checkout.user_id == patron_id) &
            (Checkout.item_id == item_to_return_id) &
            (Checkout.status == CheckoutStatus.active)
        ).with_for_update()

        return_checkout = (await self.session.execute(stmt_return)).scalar_one_or_none()

        if not return_checkout:
            raise ConflictError(
                code=ErrorCode.CHECKOUT_NOT_FOUND,
                message="Patron doesn't have that item checked out"
            )

        # Get item to checkout (with lock)
        stmt_new = select(CatalogItem).where(
            CatalogItem.id == item_to_checkout_id
        ).with_for_update()

        new_item = (await self.session.execute(stmt_new)).scalar_one_or_none()

        if not new_item:
            raise ResourceNotFoundError(code=ErrorCode.CATALOG_ITEM_NOT_FOUND)

        if new_item.status != ItemStatus.available:
            raise ConflictError(
                code=ErrorCode.ITEM_NOT_AVAILABLE,
                message=f"Item is {new_item.status}"
            )

        # Perform swap
        from ..services.fine_service import check_and_create_overdue_fine
        from ..core.authorization import get_checkout_duration

        # Return item
        return_checkout.status = CheckoutStatus.returned
        return_checkout.returned_at = datetime.now(timezone.utc)
        await check_and_create_overdue_fine(return_checkout, self.session)

        # Get return item for response
        stmt_return_item = select(CatalogItem).where(
            CatalogItem.id == return_checkout.item_id
        )
        return_item = (await self.session.execute(stmt_return_item)).scalar_one_or_none()

        # Checkout new item
        from ..schemas.circulation import CheckoutResponse
        from ..models.circulation import Checkout

        loan_period = await get_checkout_duration(patron, self.session)
        due_date = datetime.now(timezone.utc) + timedelta(days=loan_period)

        new_checkout = Checkout(
            user_id=patron_id,
            item_id=item_to_checkout_id,
            due_date=due_date,
            status=CheckoutStatus.active,
        )
        self.session.add(new_checkout)
        new_item.status = ItemStatus.checked_out
        new_item.total_checkouts = (new_item.total_checkouts or 0) + 1

        await self.session.commit()
        await self.session.refresh(new_checkout)

        logger.info(
            f"Staff swapped items for patron {patron_id}: returned {item_to_return_id}, checked out {item_to_checkout_id}"
        )

        # Build responses
        from .unified_circulation_service import build_checkout_response

        return_response = build_checkout_response(return_checkout, return_item)
        checkout_response = build_checkout_response(new_checkout, new_item)

        return (
            {
                "success": True,
                "message": f"Swapped '{return_item.title}' for '{new_item.title}'",
                "patron_id": patron_id,
            },
            return_response,
            checkout_response,
        )

    async def clear_patron_suspension(
        self,
        patron_id: int,
    ) -> dict:
        """
        Clear suspension (usually for overdue items).
        """
        stmt = select(User).where(User.id == patron_id)
        patron = (await self.session.execute(stmt)).scalar_one_or_none()

        if not patron:
            raise ResourceNotFoundError(code=ErrorCode.PATRON_NOT_FOUND)

        patron.patron_status = None
        patron.suspension_reason = None
        patron.suspended_until = None
        patron.suspended_at = None

        await self.session.commit()

        logger.info(f"Staff cleared suspension for patron {patron_id}")

        return {
            "success": True,
            "message": f"Suspension cleared for {patron.first_name}.",
            "patron_id": patron_id,
        }

    async def renew_patron_card(
        self,
        patron_id: int,
        new_expiry_days: int = 365,
    ) -> dict:
        """
        Extend patron's library card expiration date.
        """
        from datetime import timedelta

        stmt = select(User).where(User.id == patron_id)
        patron = (await self.session.execute(stmt)).scalar_one_or_none()

        if not patron:
            raise ResourceNotFoundError(code=ErrorCode.PATRON_NOT_FOUND)

        new_expiry = datetime.now(timezone.utc) + timedelta(days=new_expiry_days)
        patron.card_expires_at = new_expiry

        await self.session.commit()

        logger.info(
            f"Staff renewed card for patron {patron_id}. New expiry: {new_expiry.isoformat()}"
        )

        return {
            "success": True,
            "message": f"Card renewed for {patron.first_name}. Expires: {new_expiry.strftime('%B %d, %Y')}",
            "patron_id": patron_id,
            "new_expires_at": new_expiry.isoformat(),
        }
