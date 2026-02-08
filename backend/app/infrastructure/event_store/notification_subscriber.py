"""
Event store subscriber that forwards domain events to the patron WebSocket manager.

Registers with the EventStore pub/sub system so that when services append
notification events, they are automatically dispatched to connected patrons.

Usage (during app startup):
    from app.infrastructure.event_store.notification_subscriber import register_notification_subscribers
    register_notification_subscribers(event_store)
"""

from __future__ import annotations

import logging

from app.domain.shared.events.base import DomainEvent
from .notification_events import EVENT_CHANNEL_MAP

logger = logging.getLogger(__name__)


async def _forward_to_websocket(event: DomainEvent) -> None:
    """
    Event handler that forwards notification events to the WebSocket manager.

    Imported lazily to avoid circular imports at module load time.
    """
    from app.core.websocket import patron_ws_manager

    channel = EVENT_CHANNEL_MAP.get(event.event_type)
    if channel is None:
        return  # Not a notification event

    # Extract patron_id from the event data
    patron_id = getattr(event, "patron_id", None)
    if patron_id is None:
        logger.warning(
            f"Notification event {event.event_type} has no patron_id, skipping"
        )
        return

    data = event.to_dict()
    # Remove metadata from the payload sent to clients
    data.pop("metadata", None)

    delivered = await patron_ws_manager.notify_user(
        user_id=patron_id,
        channel=channel,
        event_type=event.event_type,
        data=data,
    )

    logger.debug(
        f"Forwarded {event.event_type} to patron {patron_id} "
        f"on channel '{channel}' ({delivered} connection(s))"
    )


def register_notification_subscribers(event_store) -> None:
    """
    Register WebSocket notification handlers with the event store.

    Subscribes to each notification event type so the WebSocket manager
    is notified whenever these events are appended.
    """
    for event_type in EVENT_CHANNEL_MAP:
        event_store.subscribe(event_type, _forward_to_websocket)
        logger.info(f"Registered WebSocket subscriber for {event_type}")

    logger.info(
        f"Notification subscriber registered for {len(EVENT_CHANNEL_MAP)} event types"
    )
