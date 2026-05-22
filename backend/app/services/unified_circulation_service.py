# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Unified Circulation Service - Consolidated checkout/checkin/renewal logic

Eliminates 700+ lines of duplication between patron and staff circulation endpoints.
Provides role-based conditional logic for fine checks, notifications, and overrides.

Key Design:
- Single service methods with optional parameters for role-based behavior
- Centralized business rules (checkout limits, hold processing, status transitions)
- Shared response builders and helper functions
- Clear RBAC separation at router level (thin dependency injection)
"""

import logging
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Optional, Tuple

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.authorization import (
    check_card_expiration,
    check_fine_block,
    get_checkout_duration,
    get_checkout_limit,
    get_hold_limit,
    get_user_role_settings,
)
from ..core.error_codes import ErrorCode
from ..core.exceptions import (
    BusinessLogicError,
    ConflictError,
    ForbiddenError,
    ResourceNotFoundError,
)
from ..core.cache import invalidate_catalog_cache, get_redis, _acquire_lock, _release_lock
from ..models.catalog import CatalogItem, ItemStatus
from ..models.inventory import ItemCopy
from ..models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ..models.multi_branch import Branch
from ..models.user import User
from ..schemas.circulation import CheckoutResponse, HoldResponse, NextHoldInfo
from .checkout_problem_resolution import CheckoutProblemResolver, problem_details_to_dict
from app.core.datetime_utils import utc_now

logger = logging.getLogger(__name__)

HOLD_EXPIRY_DAYS = 7

# Distributed lock timeout for item copy checkout (seconds)
_CHECKOUT_LOCK_TIMEOUT = 10


@dataclass
class BumpedHoldNotification:
    """A bumped-patron email deferred until after the caller commits."""
    to_email: str
    first_name: str
    book_title: str
    book_author: Optional[str]
    disposition: str  # "bump_to_front" | "cancel"


async def send_bumped_hold_notification(notification: BumpedHoldNotification) -> None:
    """Send a deferred bumped-hold email. Safe to call after commit; never raises."""
    from ..core.email import (
        send_hold_bumped_to_front_notification,
        send_hold_released_notification,
    )
    try:
        if notification.disposition == "bump_to_front":
            await send_hold_bumped_to_front_notification(
                notification.to_email, notification.first_name,
                notification.book_title, notification.book_author,
            )
        else:
            await send_hold_released_notification(
                notification.to_email, notification.first_name,
                notification.book_title, notification.book_author,
            )
    except Exception:
        logger.exception("Failed to send bumped-hold notification")


# =============================================================================
# HELPERS
# =============================================================================


async def get_user_hold_expiry(user: User, db: AsyncSession) -> int:
    """Get hold expiry in days based on user role settings."""
    settings = await get_user_role_settings(user, db)
    return settings.hold_duration_days if settings else HOLD_EXPIRY_DAYS


def build_checkout_response(checkout: Checkout, item: CatalogItem) -> CheckoutResponse:
    """Consolidate response building (eliminates ~50 lines of duplication)."""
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


# =============================================================================
# CHECKOUT OPERATIONS
# =============================================================================


async def checkout_item(
    patron: User,
    item_id: int,
    db: AsyncSession,
    is_staff_operation: bool = False,
    item_copy_id: Optional[int] = None,
    override_hold: bool = False,
    hold_disposition: Optional[str] = None,
    staff_user: Optional[User] = None,
    deferred_notifications: Optional[list] = None,
) -> Tuple[CheckoutResponse, CatalogItem]:
    """
    Universal checkout handler (RBAC variant).

    Args:
        patron: Patron being checked out for
        item_id: Item to checkout
        db: Database session
        is_staff_operation: If True, skip fine checks (staff override)
        item_copy_id: Optional ID of the specific item copy being checked out

    Returns:
        (CheckoutResponse, Item) tuple

    Raises:
        Domain exceptions on validation failures
    """

    # Acquire distributed lock on item copy to prevent concurrent checkouts
    redis_client = None
    lock_key = None
    lock_token = None

    if item_copy_id is not None:
        redis_client = await get_redis()
        if redis_client is not None:
            lock_key = f"checkout:item_copy:{item_copy_id}"
            lock_token = await _acquire_lock(redis_client, lock_key, _CHECKOUT_LOCK_TIMEOUT)
            if lock_token is None:
                raise ConflictError(
                    code=ErrorCode.ITEM_CHECKED_OUT,
                    message="This item copy is currently being checked out by another request",
                )

    try:
        # CRITICAL: Check patron status (deceased, blocked, suspended)
        # These checks apply even for staff operations (no override for deceased/blocked)
        from ..services.suspension_service import check_patron_suspension_status

        can_circulate, reason, error_code = await check_patron_suspension_status(patron, db)
        if not can_circulate:
            # Staff can override suspended status but NOT deceased or blocked
            if is_staff_operation and error_code == ErrorCode.PATRON_ACCOUNT_SUSPENDED:
                logger.info(f"Staff override for suspended patron {patron.id} checkout")
            else:
                raise ForbiddenError(
                    code=error_code or ErrorCode.PATRON_BLOCKED,
                    message=reason or "Patron account cannot perform circulation operations."
                )

        # ROLE-BASED: Check card expiration (staff can override expired cards)
        if not is_staff_operation:
            card_valid, days_remaining = await check_card_expiration(patron, db)
            if not card_valid:
                days_expired = abs(days_remaining) if days_remaining is not None else 0

                # Get intelligent problem resolution
                resolver = CheckoutProblemResolver(db)
                problem = await resolver.resolve_problem(
                    ErrorCode.PATRON_CARD_EXPIRED,
                    patron,
                    context={"days_expired": days_expired},
                )

                raise ForbiddenError(
                    code=ErrorCode.PATRON_CARD_EXPIRED,
                    message=(
                        f"Your library card has expired ({days_expired} days ago). "
                        f"Please visit the circulation desk to renew your card."
                    ),
                    details=[{"problem": problem_details_to_dict(problem)}] if problem else None,
                )

        # ROLE-BASED: Patron accountability check (staff can override)
        if not is_staff_operation:
            from ..services.fine_service import FINE_FREE_MODE, OVERDUE_CHECKOUT_PAUSE_DAYS

            can_proceed, balance_or_count = await check_fine_block(patron, db)
            if not can_proceed:
                # Get intelligent problem resolution
                resolver = CheckoutProblemResolver(db)
                problem = await resolver.resolve_problem(
                    ErrorCode.PATRON_HAS_OUTSTANDING_FINE,
                    patron,
                    context={
                        "overdue_count": int(balance_or_count) if FINE_FREE_MODE else 0,
                        "fine_balance": float(balance_or_count) if not FINE_FREE_MODE else 0,
                    },
                )

                if FINE_FREE_MODE and balance_or_count > 0:
                    # In fine-free mode, the "balance" is actually the count of long-overdue items
                    count = int(balance_or_count)
                    raise ForbiddenError(
                        code=ErrorCode.PATRON_HAS_OUTSTANDING_FINE,
                        message=(
                            f"You have {count} item(s) that have been overdue for more than "
                            f"{OVERDUE_CHECKOUT_PAUSE_DAYS} days. Please return them to resume "
                            f"checking out new items. We're happy to help if you need assistance!"
                        ),
                        details=[{"problem": problem_details_to_dict(problem)}] if problem else None,
                    )
                else:
                    # Legacy mode or lost/damaged item costs
                    raise ForbiddenError(
                        code=ErrorCode.PATRON_HAS_OUTSTANDING_FINE,
                        message=f"Outstanding balance (${balance_or_count:.2f}) for lost or damaged items. Please visit the circulation desk for assistance.",
                        details=[{"problem": problem_details_to_dict(problem)}] if problem else None,
                    )

        # COMMON: Check if patron is active (staff can see this)
        if not patron.is_active:
            raise ForbiddenError(code=ErrorCode.PATRON_BLOCKED, message="Patron account is blocked")

        # COMMON: Check checkout limit with FOR UPDATE lock
        max_checkouts = await get_checkout_limit(patron, db)
        current_count_result = await db.execute(
            select(func.count())
            .select_from(Checkout)
            .where(
                Checkout.user_id == patron.id,
                Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
            )
        )
        current_count = current_count_result.scalar() or 0
        if current_count >= max_checkouts:
            # Get intelligent problem resolution
            resolver = CheckoutProblemResolver(db)
            problem = await resolver.resolve_problem(
                ErrorCode.QUOTA_EXCEEDED,
                patron,
                context={"current_count": current_count, "max_checkouts": max_checkouts},
            )

            raise BusinessLogicError(
                code=ErrorCode.QUOTA_EXCEEDED,
                message=f"Checkout limit reached ({current_count}/{max_checkouts}). Return some items first.",
                details=[{"problem": problem_details_to_dict(problem)}] if problem else None,
            )

        # COMMON: Lock item and fetch
        item_result = await db.execute(
            select(CatalogItem).where(CatalogItem.id == item_id).with_for_update()
        )
        item = item_result.scalar_one_or_none()
        if not item:
            raise ResourceNotFoundError(code=ErrorCode.CATALOG_ITEM_NOT_FOUND, message="Item not found")

        # ROLE-BASED: Handle holds. Staff may override a hold belonging to
        # another patron when a walk-in has the physical copy in hand.
        if item.status == ItemStatus.on_hold:
            own_hold_result = await db.execute(
                select(Hold).where(
                    Hold.item_id == item.id,
                    Hold.user_id == patron.id,
                    Hold.status == HoldStatus.ready,
                )
            )
            own_hold = own_hold_result.scalar_one_or_none()

            if own_hold:
                # Patron's own ready hold -- fulfill it and proceed.
                own_hold.status = HoldStatus.fulfilled
            else:
                # The ready hold belongs to a different patron.
                other_hold_result = await db.execute(
                    select(Hold)
                    .where(
                        Hold.item_id == item.id,
                        Hold.status == HoldStatus.ready,
                    )
                    .order_by(Hold.position)
                    .with_for_update()
                )
                other_hold = other_hold_result.scalars().first()

                if override_hold:
                    if not is_staff_operation:
                        raise ForbiddenError(
                            code=ErrorCode.ITEM_ON_HOLD,
                            message="Overriding a hold is a staff-only action.",
                        )
                    if hold_disposition not in ("bump_to_front", "cancel"):
                        raise BusinessLogicError(
                            code=ErrorCode.ITEM_ON_HOLD,
                            message=(
                                "A hold disposition (bump_to_front or cancel) "
                                "is required to override a hold."
                            ),
                        )
                    if other_hold is not None:
                        bumped_user = await db.get(User, other_hold.user_id)
                        bumped_title = item.title
                        bumped_author = item.author

                        if hold_disposition == "bump_to_front":
                            # Keep the hold; send the patron to the front of
                            # the queue as pending. The normal return flow
                            # re-promotes them when the walk-in returns it.
                            other_hold.status = HoldStatus.pending
                            other_hold.notified_at = None
                            other_hold.expires_at = None
                            other_hold.shelf_slot = None
                            other_hold.qr_pickup_code = None
                        else:  # cancel
                            other_hold.status = HoldStatus.cancelled
                            other_hold.cancelled_at = utc_now()
                            other_hold.cancelled_by = "staff"
                            other_hold.cancellation_reason = (
                                "Released by staff -- copy checked out in person."
                            )
                            remaining_result = await db.execute(
                                select(Hold)
                                .where(
                                    Hold.item_id == item.id,
                                    Hold.status.in_(
                                        [HoldStatus.pending, HoldStatus.ready]
                                    ),
                                )
                                .order_by(Hold.position)
                                .with_for_update()
                            )
                            for idx, h in enumerate(
                                remaining_result.scalars().all(), start=1
                            ):
                                h.position = idx

                        from . import operations_audit_service as ops_audit
                        await ops_audit.log_hold_overridden(
                            db,
                            staff=staff_user,
                            bumped_patron=bumped_user,
                            item=item,
                            hold=other_hold,
                            disposition=hold_disposition,
                        )

                        if (
                            deferred_notifications is not None
                            and bumped_user is not None
                            and bumped_user.email
                        ):
                            deferred_notifications.append(
                                BumpedHoldNotification(
                                    to_email=bumped_user.email,
                                    first_name=bumped_user.first_name,
                                    book_title=bumped_title,
                                    book_author=bumped_author,
                                    disposition=hold_disposition,
                                )
                            )
                    else:
                        raise BusinessLogicError(
                            code=ErrorCode.ITEM_ON_HOLD,
                            message=(
                                "This item is marked on hold but has no active "
                                "hold to override. Ask a supervisor to check the "
                                "item's status."
                            ),
                        )
                    # Fall through: checkout proceeds; item -> checked_out below.

                elif is_staff_operation:
                    resolver = CheckoutProblemResolver(db)
                    problem = await resolver.resolve_problem(
                        ErrorCode.ITEM_ON_HOLD, patron, item,
                    )
                    bumped_user = (
                        await db.get(User, other_hold.user_id)
                        if other_hold else None
                    )
                    queue_count = (await db.execute(
                        select(func.count())
                        .select_from(Hold)
                        .where(
                            Hold.item_id == item.id,
                            Hold.status.in_(
                                [HoldStatus.pending, HoldStatus.ready]
                            ),
                        )
                    )).scalar() or 0
                    if bumped_user:
                        _last = (bumped_user.last_name or "").strip()
                        _suffix = f" {_last[0]}." if _last else ""
                        held_patron_name = f"{bumped_user.first_name}{_suffix}"
                    else:
                        held_patron_name = "another patron"
                    hold_override_block = {
                        "hold_id": other_hold.id if other_hold else None,
                        "held_patron_name": held_patron_name,
                        "patron_on_way": bool(
                            other_hold.patron_on_way if other_hold else False
                        ),
                        "queue_length": queue_count,
                    }
                    detail = {"hold_override": hold_override_block}
                    if problem:
                        detail["problem"] = problem_details_to_dict(problem)
                    raise ConflictError(
                        code=ErrorCode.ITEM_ON_HOLD,
                        message="Item is on hold for another patron",
                        details=[detail],
                    )
                else:
                    resolver = CheckoutProblemResolver(db)
                    problem = await resolver.resolve_problem(
                        ErrorCode.ITEM_ON_HOLD, patron, item,
                    )
                    raise ConflictError(
                        code=ErrorCode.ITEM_ON_HOLD,
                        message="Item is on hold for another patron",
                        details=[{"problem": problem_details_to_dict(problem)}] if problem else None,
                    )

        elif item.status != ItemStatus.available:
            # Get intelligent problem resolution
            resolver = CheckoutProblemResolver(db)
            problem = await resolver.resolve_problem(
                ErrorCode.ITEM_NOT_AVAILABLE,
                patron,
                item,
            )

            raise ConflictError(
                code=ErrorCode.ITEM_NOT_AVAILABLE,
                message=f"Item not available (status: {item.status})",
                details=[{"problem": problem_details_to_dict(problem)}] if problem else None,
            )

        # COMMON: Check for duplicate checkout (any patron)
        existing = await db.execute(
            select(Checkout).where(
                Checkout.item_id == item.id,
                Checkout.status == CheckoutStatus.active,
            )
        )
        existing_checkout = existing.scalar_one_or_none()
        if existing_checkout:
            if existing_checkout.user_id == patron.id:
                raise ConflictError(code=ErrorCode.CHECKOUT_EXISTS, message="You already have this item checked out")
            else:
                raise ConflictError(code=ErrorCode.ITEM_CHECKED_OUT, message="This item is already checked out by another patron")

        # Check for existing active checkout by item_copy_id if provided
        if item_copy_id is not None:
            existing_copy = await db.execute(
                select(Checkout)
                .where(
                    Checkout.item_copy_id == item_copy_id,
                    Checkout.status == CheckoutStatus.active,
                )
                .with_for_update()
            )
            if existing_copy.scalar_one_or_none():
                raise ConflictError(
                    code=ErrorCode.ITEM_CHECKED_OUT,
                    message="This item copy is already checked out",
                )

        # COMMON: Create checkout
        from . import operations_audit_service as ops_audit

        loan_period = await get_checkout_duration(patron, db)
        due_date = utc_now() + timedelta(days=loan_period)
        checkout = Checkout(
            user_id=patron.id,
            item_id=item.id,
            item_copy_id=item_copy_id,
            due_date=due_date,
            status=CheckoutStatus.active,
        )
        db.add(checkout)
        item.status = ItemStatus.checked_out
        item.total_checkouts = (item.total_checkouts or 0) + 1

        await db.flush()

        # Audit: record the checkout
        await ops_audit.log_checkout_created(
            db, patron=patron, item=item, checkout=checkout,
        )

        await db.flush()
        await db.refresh(checkout)
        await invalidate_catalog_cache()

        return build_checkout_response(checkout, item), item
    finally:
        # Always release the distributed lock after the transaction completes
        if redis_client is not None and lock_key is not None and lock_token is not None:
            try:
                await _release_lock(redis_client, lock_key, lock_token)
            except Exception:
                logger.warning(
                    "Failed to release checkout lock for item_copy_id=%s",
                    item_copy_id,
                )


# =============================================================================
# CHECKIN OPERATIONS
# =============================================================================


async def checkin_item(
    checkout_id: int,
    patron_id: int,
    db: AsyncSession,
    send_notifications: bool = False,
) -> Tuple[CheckoutResponse, CatalogItem]:
    """
    Unified checkin handler (patron and staff use same logic).

    Args:
        checkout_id: Checkout to return
        patron_id: Patron ID (enforced for patrons)
        db: Database session
        send_notifications: Send hold ready emails (staff only)

    Returns:
        (CheckoutResponse, Item) tuple
    """
    from ..services.fine_service import check_and_create_overdue_fine

    # Lock checkout (patron can only checkin their own)
    result = await db.execute(
        select(Checkout)
        .where(Checkout.id == checkout_id, Checkout.user_id == patron_id)
        .with_for_update()
    )
    checkout = result.scalar_one_or_none()
    if not checkout:
        raise ResourceNotFoundError(code=ErrorCode.CHECKOUT_NOT_FOUND, message="Checkout not found")

    if checkout.status not in [CheckoutStatus.active, CheckoutStatus.overdue]:
        raise ConflictError(code=ErrorCode.INVALID_STATE, message="Not active")

    # Lock item
    item_result = await db.execute(
        select(CatalogItem)
        .where(CatalogItem.id == checkout.item_id)
        .with_for_update()
    )
    item = item_result.scalar_one_or_none()

    # Create fine BEFORE changing status (fine_service checks status is active/overdue)
    await check_and_create_overdue_fine(checkout, db)

    checkout.status = CheckoutStatus.returned
    checkout.returned_at = utc_now()

    # Common: Process hold queue
    next_hold = await _process_hold_queue(item, db)

    # ROLE-BASED: Send notification only for staff checkins
    if send_notifications and next_hold:
        await _send_hold_notification(next_hold, item, db)

    # Log activity for the patron's reading shelf feed
    from ..services.reading_activity_service import ReadingActivityService
    await ReadingActivityService.log_book_returned(
        db, user_id=patron_id, catalog_item_id=item.id, title=item.title,
    )

    # Common: Check if returning items should lift a suspension
    from ..services.suspension_service import check_and_lift_on_return
    await check_and_lift_on_return(patron_id, db)

    await db.flush()
    await db.refresh(checkout)
    await invalidate_catalog_cache()

    return build_checkout_response(checkout, item), item


async def checkin_by_barcode(
    barcode: str,
    db: AsyncSession,
    send_notifications: bool = True,
) -> Tuple[CheckoutResponse, CatalogItem, Optional[NextHoldInfo]]:
    """
    Checkin by barcode (staff only, no patron context).

    Args:
        barcode: Item barcode
        db: Database session
        send_notifications: Send notifications to patrons

    Returns:
        (CheckoutResponse, Item, NextHoldInfo|None) — third element populated
        when the just-returned item promoted a pending hold to ready, so the
        staff desk can trap it for the hold shelf at the moment of check-in.
    """
    from ..services.fine_service import check_and_create_overdue_fine

    normalized = barcode.replace("-", "")
    # Look up item copy by barcode first, then fall back to catalog item
    copy_result = await db.execute(
        select(ItemCopy).where(
            (ItemCopy.barcode == barcode) | (ItemCopy.barcode == normalized)
        )
    )
    copy = copy_result.scalar_one_or_none()
    if copy:
        item_result = await db.execute(select(CatalogItem).where(CatalogItem.id == copy.catalog_item_id))
        item = item_result.scalar_one_or_none()
    else:
        item_result = await db.execute(
            select(CatalogItem).where(
                (CatalogItem.barcode == barcode) | (CatalogItem.barcode == normalized)
            )
        )
        item = item_result.scalar_one_or_none()
    if not item:
        raise ResourceNotFoundError(code=ErrorCode.CATALOG_ITEM_NOT_FOUND, message="Item not found")

    # Find active checkout
    checkout_result = await db.execute(
        select(Checkout).where(
            Checkout.item_id == item.id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
    )
    checkout = checkout_result.scalar_one_or_none()
    if not checkout:
        raise ResourceNotFoundError(code=ErrorCode.CHECKOUT_NOT_FOUND, message="No active checkout")

    # Create fine before marking returned
    await check_and_create_overdue_fine(checkout, db)

    # Save user_id before changing status
    patron_id = checkout.user_id

    checkout.status = CheckoutStatus.returned
    checkout.returned_at = utc_now()

    # Process hold queue with notifications
    next_hold = await _process_hold_queue(item, db)
    if send_notifications and next_hold:
        await _send_hold_notification(next_hold, item, db)

    # Build a small projection of the next-up hold for the staff response.
    # Done here (not in the route) because the route would otherwise need to
    # access next_hold.user — a lazy relationship that 500s with MissingGreenlet
    # outside a sync greenlet context. Loading the user explicitly via db.get
    # keeps Pydantic away from the ORM relationship entirely.
    next_hold_info: Optional[NextHoldInfo] = None
    if next_hold:
        hold_user = await db.get(User, next_hold.user_id)
        if hold_user:
            last_initial = (hold_user.last_name or "").strip()
            last_initial = (last_initial[0] + ".") if last_initial else ""
            next_hold_info = NextHoldInfo(
                hold_id=next_hold.id,
                patron_first_name=hold_user.first_name or "",
                patron_last_initial=last_initial,
                shelf_slot=next_hold.shelf_slot,
                expires_at=next_hold.expires_at,
                item_title=item.title,
            )

    # Log activity for the patron's reading shelf feed
    from ..services.reading_activity_service import ReadingActivityService
    await ReadingActivityService.log_book_returned(
        db, user_id=patron_id, catalog_item_id=item.id, title=item.title,
    )

    # Check if returning items should lift a suspension
    from ..services.suspension_service import check_and_lift_on_return
    await check_and_lift_on_return(patron_id, db)

    await db.flush()
    await db.refresh(checkout)
    # refresh item too: build_checkout_response reads item.title/.author, which
    # can trigger MissingGreenlet outside a request context if item state was
    # expired by upstream refresh/commit operations.
    await db.refresh(item)
    await invalidate_catalog_cache()

    return build_checkout_response(checkout, item), item, next_hold_info


# =============================================================================
# RENEWAL OPERATIONS
# =============================================================================


async def renew_checkout(
    checkout_id: int,
    patron_id: int,
    db: AsyncSession,
    allow_override: bool = False,
) -> Tuple[CheckoutResponse, CatalogItem]:
    """
    Unified renewal handler (RBAC variant).

    Args:
        checkout_id: Checkout to renew
        patron_id: Patron ID
        db: Database session
        allow_override: Skip fine check (staff only)

    Returns:
        (CheckoutResponse, Item) tuple
    """

    # Lock checkout
    result = await db.execute(
        select(Checkout)
        .where(Checkout.id == checkout_id, Checkout.user_id == patron_id)
        .with_for_update()
    )
    checkout = result.scalar_one_or_none()
    if not checkout:
        raise ResourceNotFoundError(code=ErrorCode.CHECKOUT_NOT_FOUND, message="Checkout not found")

    if checkout.status not in [CheckoutStatus.active, CheckoutStatus.overdue]:
        raise ConflictError(code=ErrorCode.INVALID_STATE, message="Not active")

    # Get patron for checks
    patron = await db.get(User, patron_id)

    # CRITICAL: Check patron status (deceased, blocked, suspended)
    if patron:
        from ..services.suspension_service import check_patron_suspension_status

        can_circulate, reason, error_code = await check_patron_suspension_status(patron, db)
        if not can_circulate:
            # Staff can override suspended status but NOT deceased or blocked
            if allow_override and error_code == ErrorCode.PATRON_ACCOUNT_SUSPENDED:
                logger.info(f"Staff override for suspended patron {patron.id} renewal")
            else:
                raise ForbiddenError(
                    code=error_code or ErrorCode.PATRON_BLOCKED,
                    message=reason or "Patron account cannot perform renewal operations."
                )

    # ROLE-BASED: Check accountability (skip for staff override)
    if not allow_override:
        from ..services.fine_service import FINE_FREE_MODE, OVERDUE_CHECKOUT_PAUSE_DAYS

        # Check card expiration for renewal
        card_valid, days_remaining = await check_card_expiration(patron, db)
        if not card_valid:
            days_expired = abs(days_remaining) if days_remaining is not None else 0
            raise ForbiddenError(
                code=ErrorCode.PATRON_CARD_EXPIRED,
                message=(
                    f"Your library card has expired ({days_expired} days ago). "
                    f"Please visit the circulation desk to renew your card before renewing items."
                ),
            )

        can_proceed, balance_or_count = await check_fine_block(patron, db)
        if not can_proceed:
            if FINE_FREE_MODE and balance_or_count > 0:
                count = int(balance_or_count)
                raise ForbiddenError(
                    code=ErrorCode.PATRON_HAS_OUTSTANDING_FINE,
                    message=(
                        f"You have {count} item(s) overdue for more than {OVERDUE_CHECKOUT_PAUSE_DAYS} days. "
                        f"Please return them to renew other items."
                    ),
                )
            else:
                raise ForbiddenError(
                    code=ErrorCode.PATRON_HAS_OUTSTANDING_FINE,
                    message=f"Outstanding balance (${balance_or_count:.2f}) for lost or damaged items blocks renewal.",
                )

    # Check renewal limit before allowing renewal
    await check_renewal_limit(checkout, patron, db)

    # Block renewal if other patrons have pending holds on this item
    pending_holds_result = await db.execute(
        select(func.count())
        .select_from(Hold)
        .where(
            Hold.item_id == checkout.item_id,
            Hold.status == HoldStatus.pending,
        )
    )
    if (pending_holds_result.scalar() or 0) > 0:
        raise ConflictError(
            code=ErrorCode.ITEM_ON_HOLD,
            message="Cannot renew - item has pending holds",
        )

    # Common: Extend due date using patron already fetched above
    loan_period = await get_checkout_duration(patron, db) if patron else 21

    item = await db.get(CatalogItem, checkout.item_id)

    checkout.due_date = utc_now() + timedelta(days=loan_period)
    checkout.renewal_count += 1
    checkout.status = CheckoutStatus.active

    await db.flush()
    await db.refresh(checkout)

    return build_checkout_response(checkout, item), item


# =============================================================================
# INTERNAL HELPERS
# =============================================================================


async def _process_hold_queue(
    item: CatalogItem, db: AsyncSession
) -> Optional[Hold]:
    """
    Process expired holds and promote next pending hold (CONSOLIDATED LOGIC).
    This replaced the duplicated logic that appeared in 4 different endpoints.
    """
    from ..services.hold_service import process_expired_holds

    # Process expired holds
    await process_expired_holds(db, item_id=item.id)

    # Find and promote next pending hold (with row lock to prevent double-promotion)
    hold_result = await db.execute(
        select(Hold)
        .where(Hold.item_id == item.id, Hold.status == HoldStatus.pending)
        .order_by(Hold.position)
        .with_for_update()
    )
    next_hold = hold_result.scalar_one_or_none()

    if next_hold:
        item.status = ItemStatus.on_hold
        next_hold.status = HoldStatus.ready
        next_hold.notified_at = utc_now()

        hold_user = await db.get(User, next_hold.user_id)
        hold_expiry = await get_user_hold_expiry(hold_user, db) if hold_user else HOLD_EXPIRY_DAYS
        next_hold.expires_at = utc_now() + timedelta(days=hold_expiry)
    else:
        item.status = ItemStatus.available

    return next_hold


async def _send_hold_notification(
    hold: Hold, item: CatalogItem, db: AsyncSession
) -> bool:
    """Send hold ready notification to patron."""
    from ..core.email import send_hold_ready_notification

    user = await db.get(User, hold.user_id)
    if not user or not user.email:
        return False

    try:
        expires_at_formatted = (
            hold.expires_at.strftime("%B %d, %Y") if hold.expires_at else "7 days"
        )
        return await send_hold_ready_notification(
            to_email=user.email,
            first_name=user.first_name,
            book_title=item.title,
            book_author=item.author,
            pickup_location=item.location,
            expires_at=expires_at_formatted,
        )
    except (ValueError, TypeError, AttributeError, OSError) as e:
        logger.error(
            f"Failed to send hold notification: {e}",
            extra={"error_type": type(e).__name__, "user_id": user.id},
        )
        return False


# =============================================================================
# HOLD PLACEMENT OPERATIONS
# =============================================================================


async def place_hold(
    patron: User,
    item_id: int,
    db: AsyncSession,
) -> Tuple[Optional["HoldResponse"], CatalogItem]:
    """
    Place a hold on an item for a patron.

    Args:
        patron: Patron placing the hold
        item_id: Item to place hold on
        db: Database session

    Returns:
        (HoldResponse, Item) tuple
    """
    from ..schemas.circulation import HoldResponse

    # CRITICAL: Check patron status (deceased, blocked, suspended)
    from ..services.suspension_service import check_patron_suspension_status

    can_circulate, reason, error_code = await check_patron_suspension_status(patron, db)
    if not can_circulate:
        raise ForbiddenError(
            code=error_code or ErrorCode.PATRON_BLOCKED,
            message=reason or "Patron account cannot place holds."
        )

    # Check hold limit (age-group aware)
    max_holds = await get_hold_limit(patron, db)

    result = await db.execute(
        select(Hold)
        .where(
            Hold.user_id == patron.id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
        .with_for_update()
    )
    active_holds = result.scalars().all()

    if len(active_holds) >= max_holds:
        raise BusinessLogicError(
            code=ErrorCode.QUOTA_EXCEEDED,
            message=f"Hold limit reached ({len(active_holds)}/{max_holds}). Cancel existing holds first.",
        )

    # Check card expiration for placing holds
    card_valid, days_remaining = await check_card_expiration(patron, db)
    if not card_valid:
        days_expired = abs(days_remaining) if days_remaining is not None else 0
        raise ForbiddenError(
            code=ErrorCode.PATRON_CARD_EXPIRED,
            message=(
                f"Your library card has expired ({days_expired} days ago). "
                f"Please visit the circulation desk to renew your card before placing holds."
            ),
        )

    # Check for accountability block
    from ..services.fine_service import FINE_FREE_MODE, OVERDUE_CHECKOUT_PAUSE_DAYS

    can_proceed, balance_or_count = await check_fine_block(patron, db)
    if not can_proceed:
        if FINE_FREE_MODE and balance_or_count > 0:
            count = int(balance_or_count)
            raise ForbiddenError(
                code=ErrorCode.PATRON_HAS_OUTSTANDING_FINE,
                message=(
                    f"You have {count} item(s) overdue for more than {OVERDUE_CHECKOUT_PAUSE_DAYS} days. "
                    f"Please return them to place new holds."
                ),
            )
        else:
            raise ForbiddenError(
                code=ErrorCode.PATRON_HAS_OUTSTANDING_FINE,
                message=f"Outstanding balance (${balance_or_count:.2f}) for lost or damaged items blocks hold placement.",
            )

    # Lock item and check status
    item_result = await db.execute(
        select(CatalogItem).where(CatalogItem.id == item_id).with_for_update()
    )
    item = item_result.scalar_one_or_none()

    if not item:
        raise ResourceNotFoundError(code=ErrorCode.CATALOG_ITEM_NOT_FOUND, message="Item not found")

    # Check for duplicate active hold
    existing_hold = await db.execute(
        select(Hold).where(
            Hold.user_id == patron.id,
            Hold.item_id == item_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
    )
    if existing_hold.scalar_one_or_none():
        raise ConflictError(code=ErrorCode.HOLD_EXISTS, message="Already have active hold on this item")

    # Check for existing active checkout
    existing_checkout = await db.execute(
        select(Checkout).where(
            Checkout.user_id == patron.id,
            Checkout.item_id == item_id,
            Checkout.status == CheckoutStatus.active,
        )
    )
    if existing_checkout.scalar_one_or_none():
        raise ConflictError(code=ErrorCode.CHECKOUT_EXISTS, message="Already have this item checked out")

    # Get next position
    position_result = await db.execute(
        select(Hold)
        .where(
            Hold.item_id == item_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
        .with_for_update()
    )
    existing_holds = position_result.scalars().all()
    next_position = max((h.position for h in existing_holds), default=0) + 1

    pickup_location_id = patron.home_branch_id
    if pickup_location_id is not None:
        branch = await db.scalar(select(Branch.id).where(Branch.id == pickup_location_id))
        if branch is None:
            raise BusinessLogicError(
                code=ErrorCode.INVALID_INPUT,
                message=f"Invalid pickup_location_id: {pickup_location_id}",
            )

    # Create hold
    hold = Hold(
        user_id=patron.id,
        item_id=item_id,
        pickup_location_id=pickup_location_id,
        position=next_position,
        status=HoldStatus.pending,
    )

    # If item is available, mark as ready immediately
    if item.status == ItemStatus.available:
        item.status = ItemStatus.on_hold
        hold.status = HoldStatus.ready
        hold.notified_at = utc_now()
        hold_expiry = await get_user_hold_expiry(patron, db)
        hold.expires_at = utc_now() + timedelta(days=hold_expiry)

    db.add(hold)
    await db.flush()
    await db.refresh(hold)

    hold_response = HoldResponse(
        id=hold.id,
        user_id=hold.user_id,
        item_id=hold.item_id,
        status=hold.status,
        position=hold.position,
        pickup_location_id=hold.pickup_location_id,
        created_at=hold.created_at,
        notified_at=hold.notified_at,
        expires_at=hold.expires_at,
        item_title=item.title,
        item_author=item.author,
    )

    return hold_response, item


# =============================================================================
# CHECKOUT HISTORY OPERATIONS
# =============================================================================


async def get_checkout_history(
    patron_id: int,
    db: AsyncSession,
    limit: int = 50,
    offset: int = 0,
) -> Tuple[list, int]:
    """
    Get checkout history for a patron.

    Args:
        patron_id: Patron ID
        db: Database session
        limit: Result limit
        offset: Result offset

    Returns:
        (List[CheckoutResponse], total_count) tuple
    """
    from ..models.catalog import CatalogItem

    # Get patron to check history tracking
    patron = await db.get(User, patron_id)
    if not patron or not patron.track_reading_history:
        return [], 0

    # Count total
    count_result = await db.execute(
        select(func.count(Checkout.id)).where(Checkout.user_id == patron_id)
    )
    total_count = count_result.scalar() or 0

    # Get paginated results
    result = await db.execute(
        select(Checkout, CatalogItem)
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(Checkout.user_id == patron_id)
        .order_by(Checkout.checked_out_at.desc())
        .limit(limit)
        .offset(offset)
    )
    rows = result.all()

    responses = [
        build_checkout_response(checkout, item) for checkout, item in rows
    ]

    return responses, total_count


# =============================================================================
# RENEWAL LIMITS OPERATIONS
# =============================================================================


async def get_renewal_limit_for_user(
    patron: User,
    db: AsyncSession,
) -> int:
    """Get maximum renewal count allowed for a patron based on role."""
    from ..core.authorization import get_max_renewals

    return await get_max_renewals(patron, db)


async def check_renewal_limit(
    checkout: Checkout,
    patron: User,
    db: AsyncSession,
) -> bool:
    """
    Check if checkout can be renewed (not exceeded renewal limit).

    Returns:
        True if renewal is allowed, False otherwise
    """
    max_renewals = await get_renewal_limit_for_user(patron, db)

    if checkout.renewal_count >= max_renewals:
        raise BusinessLogicError(
            code=ErrorCode.QUOTA_EXCEEDED,
            message=f"Renewal limit reached ({checkout.renewal_count}/{max_renewals})",
        )

    return True
