# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Checkout Facade Service - Orchestrates complex circulation operations

Builds on unified_circulation_service.py to provide:
- Staff checkout/checkin operations
- Checkout listing with advanced filtering
- Hold and override renewal management
- Lost item detection and processing

Consolidates business logic from staff_circulation.py router.
Addresses: 7 database queries
"""

import logging
from datetime import datetime, timedelta, timezone
from typing import List, Optional, Tuple

from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.authorization import check_card_expiration, get_checkout_duration, get_user_role_settings
from ..core.cache import invalidate_catalog_cache
from ..core.error_codes import ErrorCode
from ..core.exceptions import (
    BusinessLogicError,
    ForbiddenError,
    ResourceNotFoundError,
)
from ..core.tracing import get_tracer, add_span_attributes, record_exception
from ..models.catalog import CatalogItem, ItemStatus
from ..models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ..models.user import User
from ..schemas.circulation import CheckoutResponse
from .unified_circulation_service import (
    build_checkout_response,
    checkout_item,
    utc_now,
)

logger = logging.getLogger(__name__)
tracer = get_tracer(__name__)

HOLD_EXPIRY_DAYS = 7


async def get_user_hold_expiry(user: User, db: AsyncSession) -> int:
    """Get hold expiry in days based on user role settings."""
    settings = await get_user_role_settings(user, db)
    return settings.hold_duration_days if settings else HOLD_EXPIRY_DAYS


class CheckoutFacadeService:
    """
    Business logic facade for staff circulation operations.

    Provides thin wrapper around unified_circulation_service with additional
    staff-specific operations like checkin-by-barcode and listing.
    """

    def __init__(self, db: AsyncSession):
        self.db = db

    # =========================================================================
    # Staff Checkout/Checkin
    # =========================================================================

    async def staff_checkout(
        self,
        patron_id: int,
        barcode: str,
        staff_user: User,
    ) -> dict:
        """
        Staff checkout an item FOR a patron.

        Args:
            patron_id: Patron ID
            barcode: Item barcode
            staff_user: Staff user performing checkout

        Returns:
            Dictionary with checkout response and optional warnings

        Raises:
            ResourceNotFoundError: If patron or item not found
            ForbiddenError: If patron account is blocked
        """
        with tracer.start_as_current_span("checkout.staff_checkout"):
            add_span_attributes(
                **{"checkout.patron_id": patron_id, "checkout.barcode": barcode,
                   "checkout.staff_id": staff_user.id}
            )
            warnings = []

            # Fetch patron
            with tracer.start_as_current_span("checkout.fetch_patron"):
                patron_result = await self.db.execute(
                    select(User).where(User.id == patron_id)
                )
                patron = patron_result.scalar_one_or_none()

            if not patron:
                raise ResourceNotFoundError(code=ErrorCode.PATRON_NOT_FOUND, message="Patron not found")
            if not patron.is_active:
                raise ForbiddenError(code=ErrorCode.PATRON_BLOCKED, message="Patron account is blocked")

            # Check card expiration - staff can override but should be warned
            with tracer.start_as_current_span("checkout.check_card_expiration"):
                card_valid, days_remaining = await check_card_expiration(patron, self.db)
            if not card_valid:
                days_expired = abs(days_remaining) if days_remaining is not None else 0
                add_span_attributes(**{"checkout.card_expired": True, "checkout.days_expired": days_expired})
                warnings.append(
                    f"WARNING: Patron's library card expired {days_expired} days ago. "
                    f"Consider renewing their card."
                )
                logger.warning(
                    f"Staff {staff_user.id} checking out to patron {patron_id} with expired card "
                    f"(expired {days_expired} days ago)"
                )
            elif days_remaining is not None and days_remaining <= 30:
                # Warn about cards expiring soon
                warnings.append(
                    f"NOTE: Patron's library card expires in {days_remaining} days."
                )

            # Fetch item by barcode
            with tracer.start_as_current_span("checkout.fetch_item"):
                item_result = await self.db.execute(
                    select(CatalogItem).where(CatalogItem.barcode == barcode)
                )
                item = item_result.scalar_one_or_none()

            if not item:
                raise ResourceNotFoundError(code=ErrorCode.CATALOG_ITEM_NOT_FOUND, message="Item not found with that barcode")

            add_span_attributes(**{"checkout.item_id": item.id, "checkout.item_title": item.title})

            # Use unified service with staff override
            with tracer.start_as_current_span("checkout.execute_checkout"):
                checkout_response, _ = await checkout_item(
                    patron=patron,
                    item_id=item.id,
                    db=self.db,
                    is_staff_operation=True,
                )

            return {
                "checkout": checkout_response,
                "warnings": warnings if warnings else None,
            }

    async def staff_checkin(
        self,
        checkout_id: int,
        staff_user: User,
    ) -> dict:
        """
        Staff check-in any item by checkout ID.

        Args:
            checkout_id: Checkout ID
            staff_user: Staff user performing checkin

        Returns:
            Dictionary with message and checkout response

        Raises:
            ResourceNotFoundError: If checkout not found
            BusinessLogicError: If checkout is not active
        """
        with tracer.start_as_current_span("checkout.staff_checkin"):
            add_span_attributes(
                **{"checkin.checkout_id": checkout_id, "checkin.staff_id": staff_user.id}
            )

            result = await self.db.execute(select(Checkout).where(Checkout.id == checkout_id))
            checkout = result.scalar_one_or_none()

            if not checkout:
                raise ResourceNotFoundError(code=ErrorCode.CHECKOUT_NOT_FOUND, message="Checkout not found")

            if checkout.status not in [CheckoutStatus.active, CheckoutStatus.overdue]:
                raise BusinessLogicError(code=ErrorCode.INVALID_STATE, message="This checkout is not active")

            item_result = await self.db.execute(
                select(CatalogItem).where(CatalogItem.id == checkout.item_id)
            )
            item = item_result.scalar_one_or_none()

            checkout.status = CheckoutStatus.returned
            checkout.returned_at = utc_now()

            # Process any expired holds first
            from .lifecycle import process_expired_holds

            with tracer.start_as_current_span("checkin.process_expired_holds"):
                await process_expired_holds(self.db, item_id=checkout.item_id)

            with tracer.start_as_current_span("checkin.check_next_hold"):
                hold_result = await self.db.execute(
                    select(Hold)
                    .where(Hold.item_id == checkout.item_id, Hold.status == HoldStatus.pending)
                    .order_by(Hold.position)
                )
                next_hold = hold_result.scalar_one_or_none()

            if next_hold:
                add_span_attributes(**{"checkin.has_next_hold": True, "checkin.next_hold_id": next_hold.id})
                item.status = ItemStatus.on_hold
                next_hold.status = HoldStatus.ready
                next_hold.notified_at = utc_now()
                hold_user_result = await self.db.execute(
                    select(User).where(User.id == next_hold.user_id)
                )
                hold_user = hold_user_result.scalar_one_or_none()
                hold_expiry = (
                    await get_user_hold_expiry(hold_user, self.db)
                    if hold_user
                    else HOLD_EXPIRY_DAYS
                )
                next_hold.expires_at = utc_now() + timedelta(days=hold_expiry)
            else:
                add_span_attributes(**{"checkin.has_next_hold": False})
                item.status = ItemStatus.available

            await self.db.commit()
            await self.db.refresh(checkout)

            # Invalidate cache
            with tracer.start_as_current_span("checkin.invalidate_cache"):
                await invalidate_catalog_cache()

            # Send notification if hold became ready
            if next_hold and item:
                with tracer.start_as_current_span("checkin.notify_hold_ready"):
                    await self._notify_hold_ready(next_hold, item)

            return {
                "message": "Item checked in successfully",
                "checkout": CheckoutResponse(
                    id=checkout.id,
                    user_id=checkout.user_id,
                    item_id=checkout.item_id,
                    status=checkout.status,
                    checked_out_at=checkout.checked_out_at,
                    due_date=checkout.due_date,
                    returned_at=checkout.returned_at,
                    renewal_count=checkout.renewal_count,
                    item_title=item.title if item else None,
                    item_author=item.author if item else None,
                ),
            }

    async def staff_checkin_barcode(
        self,
        barcode: str,
        staff_user: User,
    ) -> dict:
        """
        Staff check-in item by barcode.

        Args:
            barcode: Item barcode
            staff_user: Staff user performing checkin

        Returns:
            Dictionary with message and checkout response

        Raises:
            ResourceNotFoundError: If item or active checkout not found
        """
        item_result = await self.db.execute(
            select(CatalogItem).where(CatalogItem.barcode == barcode)
        )
        item = item_result.scalar_one_or_none()

        if not item:
            raise ResourceNotFoundError(code=ErrorCode.CATALOG_ITEM_NOT_FOUND, message="Item not found with that barcode")

        checkout_result = await self.db.execute(
            select(Checkout).where(
                Checkout.item_id == item.id,
                Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
            )
        )
        checkout = checkout_result.scalar_one_or_none()

        if not checkout:
            raise ResourceNotFoundError(code=ErrorCode.CHECKOUT_NOT_FOUND, message="No active checkout found for this item")

        # Check and create overdue fine
        from .circulation import check_and_create_overdue_fine

        await check_and_create_overdue_fine(checkout, self.db)

        checkout.status = CheckoutStatus.returned
        checkout.returned_at = utc_now()

        # Process expired holds
        from .lifecycle import process_expired_holds

        await process_expired_holds(self.db, item_id=item.id)

        hold_result = await self.db.execute(
            select(Hold)
            .where(Hold.item_id == item.id, Hold.status == HoldStatus.pending)
            .order_by(Hold.position)
        )
        next_hold = hold_result.scalar_one_or_none()

        if next_hold:
            item.status = ItemStatus.on_hold
            next_hold.status = HoldStatus.ready
            next_hold.notified_at = utc_now()
            hold_user_result = await self.db.execute(
                select(User).where(User.id == next_hold.user_id)
            )
            hold_user = hold_user_result.scalar_one_or_none()
            hold_expiry = (
                await get_user_hold_expiry(hold_user, self.db)
                if hold_user
                else HOLD_EXPIRY_DAYS
            )
            next_hold.expires_at = utc_now() + timedelta(days=hold_expiry)
        else:
            item.status = ItemStatus.available

        await self.db.commit()
        await self.db.refresh(checkout)

        # Invalidate cache
        await invalidate_catalog_cache()

        # Send notification
        if next_hold:
            await self._notify_hold_ready(next_hold, item)

        return {
            "message": "Item checked in successfully",
            "checkout": CheckoutResponse(
                id=checkout.id,
                user_id=checkout.user_id,
                item_id=checkout.item_id,
                status=checkout.status,
                checked_out_at=checkout.checked_out_at,
                due_date=checkout.due_date,
                returned_at=checkout.returned_at,
                renewal_count=checkout.renewal_count,
                item_title=item.title,
                item_author=item.author,
            ),
        }

    # =========================================================================
    # Checkout Listing
    # =========================================================================

    async def list_checkouts(
        self,
        patron_id: Optional[int] = None,
        status: Optional[CheckoutStatus] = None,
        overdue_only: bool = False,
        limit: int = 50,
        offset: int = 0,
        staff_user: Optional[User] = None,
    ) -> dict:
        """
        List all active checkouts with filters.

        Args:
            patron_id: Filter by patron ID
            status: Filter by status
            overdue_only: Only show overdue checkouts
            limit: Items per page
            offset: Pagination offset
            staff_user: Staff user (for authorization)

        Returns:
            Dictionary with checkouts and total_count
        """
        query = (
            select(Checkout, CatalogItem, User)
            .join(CatalogItem, Checkout.item_id == CatalogItem.id)
            .join(User, Checkout.user_id == User.id)
        )
        count_query = select(func.count(Checkout.id))

        if status:
            query = query.where(Checkout.status == status)
            count_query = count_query.where(Checkout.status == status)
        else:
            query = query.where(
                Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue])
            )
            count_query = count_query.where(
                Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue])
            )

        if patron_id:
            query = query.where(Checkout.user_id == patron_id)
            count_query = count_query.where(Checkout.user_id == patron_id)

        if overdue_only:
            now = utc_now()
            query = query.where(Checkout.due_date < now)
            count_query = count_query.where(Checkout.due_date < now)

        total_result = await self.db.execute(count_query)
        total_count = total_result.scalar() or 0

        result = await self.db.execute(
            query.order_by(Checkout.due_date).offset(offset).limit(limit)
        )
        rows = result.all()

        checkouts = [
            CheckoutResponse(
                id=checkout.id,
                user_id=checkout.user_id,
                item_id=checkout.item_id,
                status=checkout.status,
                checked_out_at=checkout.checked_out_at,
                due_date=checkout.due_date,
                returned_at=checkout.returned_at,
                renewal_count=checkout.renewal_count,
                item_title=item.title,
                item_author=item.author,
            )
            for checkout, item, user in rows
        ]

        return {"checkouts": checkouts, "total_count": total_count}

    # =========================================================================
    # Override Renewal
    # =========================================================================

    async def staff_override_renew(
        self,
        checkout_id: int,
        staff_user: User,
    ) -> CheckoutResponse:
        """
        Staff can renew a checkout even if there are holds on the item.

        Args:
            checkout_id: Checkout ID
            staff_user: Staff user performing renewal

        Returns:
            Updated CheckoutResponse

        Raises:
            ResourceNotFoundError: If checkout not found
            BusinessLogicError: If checkout is not active
        """
        result = await self.db.execute(select(Checkout).where(Checkout.id == checkout_id))
        checkout = result.scalar_one_or_none()

        if not checkout:
            raise ResourceNotFoundError(code=ErrorCode.CHECKOUT_NOT_FOUND, message="Checkout not found")

        if checkout.status not in [CheckoutStatus.active, CheckoutStatus.overdue]:
            raise BusinessLogicError(code=ErrorCode.INVALID_STATE, message="Only active checkouts can be renewed")

        patron_result = await self.db.execute(
            select(User).where(User.id == checkout.user_id)
        )
        patron = patron_result.scalar_one_or_none()

        loan_period = await get_checkout_duration(patron, self.db) if patron else 21

        item_result = await self.db.execute(
            select(CatalogItem).where(CatalogItem.id == checkout.item_id)
        )
        item = item_result.scalar_one_or_none()

        # Calculate new due date from NOW (not old due date) to handle overdue renewals
        checkout.due_date = utc_now() + timedelta(days=loan_period)
        checkout.renewal_count += 1
        checkout.status = CheckoutStatus.active

        await self.db.commit()
        await self.db.refresh(checkout)

        return CheckoutResponse(
            id=checkout.id,
            user_id=checkout.user_id,
            item_id=checkout.item_id,
            status=checkout.status,
            checked_out_at=checkout.checked_out_at,
            due_date=checkout.due_date,
            returned_at=checkout.returned_at,
            renewal_count=checkout.renewal_count,
            item_title=item.title if item else None,
            item_author=item.author if item else None,
        )

    # =========================================================================
    # Helper Methods
    # =========================================================================

    async def _notify_hold_ready(
        self,
        hold: Hold,
        item: CatalogItem,
    ) -> bool:
        """
        Send notification to patron when their hold becomes ready.

        Args:
            hold: The Hold that is now ready
            item: The CatalogItem being held

        Returns:
            True if notification was sent successfully
        """
        from ..core.email import send_hold_ready_notification

        patron_result = await self.db.execute(select(User).where(User.id == hold.user_id))
        patron = patron_result.scalar_one_or_none()

        if not patron or not patron.email:
            return False

        expires_at_formatted = (
            hold.expires_at.strftime("%B %d, %Y") if hold.expires_at else "7 days from now"
        )

        try:
            return await send_hold_ready_notification(
                to_email=patron.email,
                first_name=patron.first_name,
                book_title=item.title,
                book_author=item.author,
                pickup_location=item.location,
                expires_at=expires_at_formatted,
            )
        except (ValueError, TypeError, AttributeError, OSError) as e:
            logger.error(
                f"Failed to send hold ready notification: {e}",
                exc_info=True,
                extra={"error_type": type(e).__name__, "patron_id": patron.id, "hold_id": hold.id},
            )
            return False
