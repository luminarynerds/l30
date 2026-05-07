# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Workflow Event Integration

Hooks into the event store to automatically trigger workflows when
domain events occur (circulation, patron, catalog events).
"""
from __future__ import annotations

import logging
from typing import Dict, Any, Optional

from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.domain_events import DomainEvent
from app.models.workflows import Workflow, TriggerType
from app.services.workflow_engine import WorkflowEngine

logger = logging.getLogger(__name__)

# Map domain event types to workflow trigger event_type values
EVENT_TYPE_MAP: Dict[str, str] = {
    # Circulation events
    "ItemCheckedOut": "item_checkout",
    "ItemReturned": "item_returned",
    "ItemOverdue": "item_overdue",
    "HoldPlaced": "hold_placed",
    "HoldMatched": "hold_matched",
    "HoldCancelled": "hold_cancelled",
    # Patron events
    "PatronRegistered": "patron_registered",
    "PatronAccountExpiring": "patron_account_expiring",
    "PatronAccountExpired": "patron_account_expired",
    # Catalog events
    "ItemAdded": "item_added",
    "ItemConditionChanged": "item_condition_changed",
    "ItemDeleted": "item_deleted",
}


async def handle_domain_event(
    event: DomainEvent,
    db: AsyncSession,
) -> None:
    """
    Handle a domain event by finding and executing matching workflows.

    This is registered as a subscriber on the event store so it runs
    automatically whenever a relevant domain event is persisted.
    """
    event_type = event.event_type
    workflow_trigger = EVENT_TYPE_MAP.get(event_type)

    if not workflow_trigger:
        return  # No workflow mapping for this event type

    # Find active workflows triggered by this event type
    result = await db.execute(
        select(Workflow)
        .options(selectinload(Workflow.steps))
        .where(
            and_(
                Workflow.active == True,
                Workflow.trigger == TriggerType.event,
            )
        )
    )
    workflows = result.scalars().all()

    # Filter to workflows whose trigger_config matches this event
    matching = [
        w for w in workflows
        if (w.trigger_config or {}).get("event_type") == workflow_trigger
    ]

    if not matching:
        return

    # Build execution context from the event data
    context = _build_context(event)

    engine = WorkflowEngine(db)
    for workflow in matching:
        try:
            logger.info(
                "Auto-triggering workflow %s (%s) for event %s",
                workflow.id, workflow.name, event_type,
            )
            await engine.execute(workflow, context)
        except Exception:
            logger.exception(
                "Failed to execute workflow %s for event %s",
                workflow.id, event_type,
            )


def _build_context(event: DomainEvent) -> Dict[str, Any]:
    """Extract useful context fields from a domain event."""
    data = event.to_dict() if hasattr(event, "to_dict") else {}
    context: Dict[str, Any] = {
        "event_type": event.event_type,
        "event_id": getattr(event.metadata, "event_id", None) if hasattr(event, "metadata") else None,
    }

    # Copy common fields from event data
    for field in (
        "item_id", "patron_id", "patron_email", "patron_phone",
        "patron_type", "item_branch", "pickup_branch", "hold_id",
        "days_overdue", "fine_amount", "has_marc_record",
        "is_popular_author", "staff_id",
    ):
        if field in data:
            context[field] = data[field]

    return context


def register_workflow_subscribers(event_store, db_session_factory) -> None:
    """
    Register workflow event handlers on the event store.

    Call this during application startup to wire workflows into the
    event-driven infrastructure.

    Args:
        event_store: The EventStore instance.
        db_session_factory: An async session factory for creating DB sessions.
    """
    for domain_event_type in EVENT_TYPE_MAP:
        async def _handler(event: DomainEvent, evt_type=domain_event_type) -> None:
            async with db_session_factory() as db:
                try:
                    await handle_domain_event(event, db)
                    await db.commit()
                except Exception:
                    await db.rollback()
                    logger.exception(
                        "Workflow event handler failed for %s", evt_type,
                    )

        event_store.subscribe(domain_event_type, _handler)

    logger.info(
        "Registered workflow event subscribers for %d event types",
        len(EVENT_TYPE_MAP),
    )
