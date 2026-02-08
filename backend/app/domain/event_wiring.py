"""
Event Wiring - connects bounded contexts via the message bus.

This module configures the event-driven communication between contexts
as defined in the context map. It registers all cross-context event
handlers on the message bus.

Call `wire_domain_events(bus)` during application startup to establish
all inter-context subscriptions.
"""

from __future__ import annotations

import logging
from typing import Any

from app.domain.shared.events.base import DomainEvent
from app.infrastructure.message_bus import MessageBus

# Import events from each context
from app.domain.circulation.events import (
    ItemCheckedOut,
    ItemReturned,
    LoanBecameOverdue,
    LoanMarkedLost,
    LoanMarkedDamaged,
    HoldExpired,
    HoldReady,
)
from app.domain.finance.events import (
    FineAssessed,
    PatronAccountBlocked,
    PatronAccountUnblocked,
)
from app.domain.publishing.events.publishing_events import EbookPublished

# Import patron notification handlers
from app.domain.circulation.handlers import (
    handle_hold_ready_notification,
    handle_overdue_notification,
    handle_fine_assessed_notification,
    handle_checkout_notification,
    handle_hold_expired_notification,
    handle_account_blocked_notification,
    handle_account_unblocked_notification,
)

logger = logging.getLogger(__name__)


def wire_domain_events(bus: MessageBus) -> None:
    """
    Register all cross-context event handlers on the message bus.

    This is the single place that defines how bounded contexts
    communicate via events. Adding new integrations means adding
    new handler registrations here.
    """

    # ───────────────────────────────────────────────────────────
    # Circulation → Finance
    # When loans become overdue/lost/damaged, Finance assesses fines
    # ───────────────────────────────────────────────────────────

    bus.register_event_handler(LoanBecameOverdue, _handle_overdue_for_finance)
    bus.register_event_handler(LoanMarkedLost, _handle_lost_for_finance)
    bus.register_event_handler(LoanMarkedDamaged, _handle_damaged_for_finance)
    bus.register_event_handler(ItemReturned, _handle_return_for_finance)

    # ───────────────────────────────────────────────────────────
    # Circulation → Cataloging
    # When items are checked out/returned, update catalog availability
    # ───────────────────────────────────────────────────────────

    bus.register_event_handler(ItemCheckedOut, _handle_checkout_for_catalog)
    bus.register_event_handler(ItemReturned, _handle_return_for_catalog)
    bus.register_event_handler(HoldExpired, _handle_hold_expired_for_catalog)

    # ───────────────────────────────────────────────────────────
    # Finance → Circulation
    # When accounts are blocked/unblocked, Circulation enforces it
    # ───────────────────────────────────────────────────────────

    bus.register_event_handler(PatronAccountBlocked, _handle_account_blocked)
    bus.register_event_handler(PatronAccountUnblocked, _handle_account_unblocked)

    # ───────────────────────────────────────────────────────────
    # Publishing → Cataloging
    # When an ebook is published, add it to the catalog
    # ───────────────────────────────────────────────────────────

    bus.register_event_handler(EbookPublished, _handle_ebook_published_for_catalog)

    # ───────────────────────────────────────────────────────────
    # Patron Live Notifications
    # Domain events → in-app notifications for the patron's feed
    # ───────────────────────────────────────────────────────────

    bus.register_event_handler(HoldReady, handle_hold_ready_notification)
    bus.register_event_handler(HoldExpired, handle_hold_expired_notification)
    bus.register_event_handler(LoanBecameOverdue, handle_overdue_notification)
    bus.register_event_handler(FineAssessed, handle_fine_assessed_notification)
    bus.register_event_handler(ItemCheckedOut, handle_checkout_notification)
    bus.register_event_handler(PatronAccountBlocked, handle_account_blocked_notification)
    bus.register_event_handler(PatronAccountUnblocked, handle_account_unblocked_notification)

    logger.info("Domain event wiring complete: all cross-context handlers registered")


# ───────────────────────────────────────────────────────────────────────────
# Handler implementations
# These are thin adapters that translate events into context-specific actions.
# The actual business logic lives in the domain services.
# ───────────────────────────────────────────────────────────────────────────


async def _handle_overdue_for_finance(event: DomainEvent) -> None:
    """Circulation → Finance: Assess overdue fine."""
    logger.info(
        f"[Circulation→Finance] LoanBecameOverdue: loan={event.aggregate_id}, "  # type: ignore
        f"days={getattr(event, 'days_overdue', 0)}"
    )
    # In production: inject FinanceDomainService and call assess_overdue_fine()


async def _handle_lost_for_finance(event: DomainEvent) -> None:
    """Circulation → Finance: Charge replacement cost for lost item."""
    logger.info(
        f"[Circulation→Finance] LoanMarkedLost: loan={event.aggregate_id}, "
        f"replacement_cost={getattr(event, 'replacement_cost_cents', 0)}"
    )
    # In production: inject FinanceDomainService and call charge_lost_item()


async def _handle_damaged_for_finance(event: DomainEvent) -> None:
    """Circulation → Finance: Assess damage charge."""
    logger.info(
        f"[Circulation→Finance] LoanMarkedDamaged: loan={event.aggregate_id}"
    )
    # In production: inject FinanceDomainService and call charge_damage()


async def _handle_return_for_finance(event: DomainEvent) -> None:
    """Circulation → Finance: Finalize fine accrual on item return."""
    logger.info(
        f"[Circulation→Finance] ItemReturned: loan={event.aggregate_id}, "
        f"was_overdue={getattr(event, 'was_overdue', False)}"
    )
    # In production: finalize any active fine for this loan


async def _handle_checkout_for_catalog(event: DomainEvent) -> None:
    """Circulation → Cataloging: Mark item copy as checked out."""
    logger.info(
        f"[Circulation→Cataloging] ItemCheckedOut: "
        f"copy={getattr(event, 'item_copy_id', '')}"
    )
    # In production: inject CatalogingDomainService, update copy status


async def _handle_return_for_catalog(event: DomainEvent) -> None:
    """Circulation → Cataloging: Restore item copy availability."""
    logger.info(
        f"[Circulation→Cataloging] ItemReturned: "
        f"copy={getattr(event, 'item_copy_id', '')}"
    )
    # In production: inject CatalogingDomainService, restore copy status


async def _handle_hold_expired_for_catalog(event: DomainEvent) -> None:
    """Circulation → Cataloging: Release item from expired hold."""
    logger.info(
        f"[Circulation→Cataloging] HoldExpired: "
        f"copy={getattr(event, 'item_copy_id', '')}"
    )
    # In production: inject CatalogingDomainService, restore copy status


async def _handle_account_blocked(event: DomainEvent) -> None:
    """Finance → Circulation: Block patron from checkouts."""
    logger.info(
        f"[Finance→Circulation] PatronAccountBlocked: "
        f"patron={getattr(event, 'patron_id', '')}"
    )
    # In production: update patron checkout eligibility cache


async def _handle_account_unblocked(event: DomainEvent) -> None:
    """Finance → Circulation: Restore patron checkout privileges."""
    logger.info(
        f"[Finance→Circulation] PatronAccountUnblocked: "
        f"patron={getattr(event, 'patron_id', '')}"
    )
    # In production: update patron checkout eligibility cache


async def _handle_ebook_published_for_catalog(event: DomainEvent) -> None:
    """Publishing → Cataloging: Add published ebook to catalog."""
    logger.info(
        f"[Publishing→Cataloging] EbookPublished: "
        f"submission={getattr(event, 'submission_id', '')}, "
        f"catalog_item={getattr(event, 'catalog_item_id', '')}"
    )
    # In production: inject CatalogingDomainService, create catalog record
