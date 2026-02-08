"""
Patron Notification Event Handlers

These handlers listen to domain events on the message bus and create
patron-facing live notifications. They bridge the event sourcing
infrastructure with the notification system.

Each handler:
  1. Receives a domain event from the message bus
  2. Creates a PatronNotification record for the patron's in-app feed
  3. Logs the notification for observability

These are registered in event_wiring.py during application startup.
"""

from __future__ import annotations

import logging
from datetime import datetime, timezone

from app.domain.shared.events.base import DomainEvent

logger = logging.getLogger(__name__)


def _format_due_date(iso_date: str) -> str:
    """Format an ISO date string for patron-facing display."""
    try:
        dt = datetime.fromisoformat(iso_date)
        return dt.strftime("%B %d, %Y")
    except (ValueError, TypeError):
        return iso_date or "unknown"


def _format_cents(amount_cents: int) -> str:
    """Format cents as a dollar amount string."""
    dollars = amount_cents / 100
    return f"${dollars:.2f}"


async def handle_hold_ready_notification(event: DomainEvent) -> None:
    """
    HoldReady -> Notify patron that their hold is available for pickup.

    Creates an in-app notification with pickup details and expiration date.
    """
    patron_id = getattr(event, "patron_id", "")
    hold_id = getattr(event, "hold_id", "")
    expires_date = _format_due_date(getattr(event, "expires_date", ""))
    pickup_branch = getattr(event, "pickup_branch_id", "")

    logger.info(
        f"[Notification] HoldReady: patron={patron_id}, hold={hold_id}, "
        f"pickup_branch={pickup_branch}"
    )

    from app.services.patron_notification_service import patron_notification_service

    await patron_notification_service.create_notification_from_event(
        patron_id=patron_id,
        category="hold_available",
        title="Your hold is ready for pickup!",
        message=(
            f"Great news! Your held item is now available. "
            f"Please pick it up by {expires_date}."
        ),
        event=event,
        related_hold_id=hold_id,
        action_url="/my-account/holds",
        action_label="View My Holds",
    )


async def handle_hold_expired_notification(event: DomainEvent) -> None:
    """
    HoldExpired -> Notify patron that their hold expired without pickup.
    """
    patron_id = getattr(event, "patron_id", "")
    hold_id = getattr(event, "hold_id", "")

    logger.info(
        f"[Notification] HoldExpired: patron={patron_id}, hold={hold_id}"
    )

    from app.services.patron_notification_service import patron_notification_service

    await patron_notification_service.create_notification_from_event(
        patron_id=patron_id,
        category="hold_expiring",
        title="Your hold has expired",
        message=(
            "Your held item was not picked up in time and has expired. "
            "You can place a new hold if you still want this item."
        ),
        event=event,
        related_hold_id=hold_id,
        action_url="/my-account/holds",
        action_label="Place a New Hold",
    )


async def handle_overdue_notification(event: DomainEvent) -> None:
    """
    LoanBecameOverdue -> Notify patron about an overdue item.
    """
    patron_id = getattr(event, "patron_id", "")
    loan_id = getattr(event, "loan_id", event.aggregate_id)
    days_overdue = getattr(event, "days_overdue", 0)
    due_date = _format_due_date(getattr(event, "due_date", ""))

    logger.info(
        f"[Notification] LoanBecameOverdue: patron={patron_id}, "
        f"loan={loan_id}, days_overdue={days_overdue}"
    )

    from app.services.patron_notification_service import patron_notification_service

    await patron_notification_service.create_notification_from_event(
        patron_id=patron_id,
        category="overdue_notice",
        title="You have an overdue item",
        message=(
            f"An item that was due on {due_date} is now "
            f"{days_overdue} day(s) overdue. Please return it as soon as possible."
        ),
        event=event,
        related_loan_id=loan_id,
        action_url="/my-account/checkouts",
        action_label="View My Checkouts",
    )


async def handle_fine_assessed_notification(event: DomainEvent) -> None:
    """
    FineAssessed -> Notify patron about a new fine on their account.
    """
    patron_id = getattr(event, "patron_id", "")
    fine_id = getattr(event, "fine_id", "")
    amount_cents = getattr(event, "amount_cents", 0)
    fine_type = getattr(event, "fine_type", "")
    reason = getattr(event, "reason", "")

    logger.info(
        f"[Notification] FineAssessed: patron={patron_id}, "
        f"fine={fine_id}, amount={amount_cents}c, type={fine_type}"
    )

    amount_str = _format_cents(amount_cents)

    from app.services.patron_notification_service import patron_notification_service

    await patron_notification_service.create_notification_from_event(
        patron_id=patron_id,
        category="fine_assessed",
        title=f"Fine of {amount_str} added to your account",
        message=(
            f"A {fine_type} fine of {amount_str} has been assessed. "
            f"{reason}" if reason else
            f"A {fine_type} fine of {amount_str} has been assessed on your account."
        ),
        event=event,
        related_fine_id=fine_id,
        action_url="/my-account/fines",
        action_label="View My Fines",
    )


async def handle_checkout_notification(event: DomainEvent) -> None:
    """
    ItemCheckedOut -> Notify patron with checkout receipt and due date.
    """
    patron_id = getattr(event, "patron_id", "")
    loan_id = getattr(event, "loan_id", event.aggregate_id)
    due_date = _format_due_date(getattr(event, "due_date", ""))

    logger.info(
        f"[Notification] ItemCheckedOut: patron={patron_id}, "
        f"loan={loan_id}, due_date={due_date}"
    )

    from app.services.patron_notification_service import patron_notification_service

    await patron_notification_service.create_notification_from_event(
        patron_id=patron_id,
        category="checkout_receipt",
        title="Item checked out successfully",
        message=f"Your item is due back by {due_date}. Enjoy!",
        event=event,
        related_loan_id=loan_id,
        action_url="/my-account/checkouts",
        action_label="View My Checkouts",
    )


async def handle_account_blocked_notification(event: DomainEvent) -> None:
    """
    PatronAccountBlocked -> Notify patron their account has been blocked.
    """
    patron_id = getattr(event, "patron_id", "")
    total_owed = _format_cents(getattr(event, "total_owed_cents", 0))

    logger.info(
        f"[Notification] PatronAccountBlocked: patron={patron_id}"
    )

    from app.services.patron_notification_service import patron_notification_service

    await patron_notification_service.create_notification_from_event(
        patron_id=patron_id,
        category="account_blocked",
        title="Your account has been restricted",
        message=(
            f"Your library account has been restricted due to an outstanding "
            f"balance of {total_owed}. Please visit the library or pay online "
            f"to restore full access."
        ),
        event=event,
        action_url="/my-account/fines",
        action_label="View Balance",
    )


async def handle_account_unblocked_notification(event: DomainEvent) -> None:
    """
    PatronAccountUnblocked -> Notify patron their account is restored.
    """
    patron_id = getattr(event, "patron_id", "")

    logger.info(
        f"[Notification] PatronAccountUnblocked: patron={patron_id}"
    )

    from app.services.patron_notification_service import patron_notification_service

    await patron_notification_service.create_notification_from_event(
        patron_id=patron_id,
        category="account_unblocked",
        title="Your account access has been restored",
        message=(
            "Your library account is no longer restricted. "
            "You can now check out items and place holds again."
        ),
        event=event,
        action_url="/my-account",
        action_label="Go to My Account",
    )
