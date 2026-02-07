"""
Message Bus - routes commands and events to their handlers.

The message bus is the central nervous system for inter-context communication.
It decouples bounded contexts by routing messages without direct dependencies.

Architecture:
  Commands → exactly one handler (returns result)
  Events   → zero or more handlers (fire-and-forget)

Usage:
    bus = MessageBus()
    bus.register_command_handler(CheckOutItem, checkout_handler)
    bus.register_event_handler(ItemCheckedOut, notify_patron)
    bus.register_event_handler(ItemCheckedOut, update_availability)

    result = await bus.handle_command(CheckOutItem(patron_id=..., item_id=...))
    await bus.publish_event(ItemCheckedOut(checkout_id=..., ...))
"""

from __future__ import annotations

import logging
from typing import Any, Callable, Coroutine, Type

from app.domain.shared.events.base import DomainEvent
from .commands import Command

logger = logging.getLogger(__name__)

CommandHandler = Callable[[Command], Coroutine[Any, Any, Any]]
EventHandler = Callable[[DomainEvent], Coroutine[Any, Any, None]]


class MessageBus:
    """
    In-process message bus for command/event routing between bounded contexts.

    For production at scale, this can be swapped with an external message broker
    (RabbitMQ, Redis Streams, etc.) by implementing the same interface.
    """

    def __init__(self) -> None:
        self._command_handlers: dict[str, CommandHandler] = {}
        self._event_handlers: dict[str, list[EventHandler]] = {}
        self._middleware: list[Callable] = []

    def register_command_handler(
        self, command_type: Type[Command], handler: CommandHandler
    ) -> None:
        """Register a handler for a command type. Only one handler per command."""
        type_name = command_type.__name__
        if type_name in self._command_handlers:
            raise ValueError(
                f"Command handler already registered for {type_name}. "
                f"Commands must have exactly one handler."
            )
        self._command_handlers[type_name] = handler
        logger.debug(f"Registered command handler for {type_name}")

    def register_event_handler(
        self, event_type: Type[DomainEvent], handler: EventHandler
    ) -> None:
        """Register a handler for an event type. Multiple handlers allowed."""
        type_name = event_type.__name__
        if type_name not in self._event_handlers:
            self._event_handlers[type_name] = []
        self._event_handlers[type_name].append(handler)
        logger.debug(f"Registered event handler for {type_name}")

    async def handle_command(self, command: Command) -> Any:
        """
        Route a command to its handler and return the result.

        Raises ValueError if no handler is registered.
        """
        handler = self._command_handlers.get(command.command_type)
        if handler is None:
            raise ValueError(f"No handler registered for command: {command.command_type}")

        logger.info(f"Handling command: {command.command_type} [{command.command_id}]")
        try:
            result = await handler(command)
            logger.info(f"Command handled: {command.command_type} [{command.command_id}]")
            return result
        except Exception as e:
            logger.error(
                f"Command failed: {command.command_type} [{command.command_id}]: {e}",
                exc_info=True,
            )
            raise

    async def publish_event(self, event: DomainEvent) -> None:
        """
        Publish a domain event to all registered handlers.

        Handlers are invoked sequentially. A failing handler does not
        prevent other handlers from running (errors are logged).
        """
        handlers = self._event_handlers.get(event.event_type, [])
        if not handlers:
            logger.debug(f"No handlers for event: {event.event_type}")
            return

        logger.info(
            f"Publishing event: {event.event_type} [{event.event_id}] "
            f"to {len(handlers)} handler(s)"
        )
        for handler in handlers:
            try:
                await handler(event)
            except Exception as e:
                logger.error(
                    f"Event handler failed for {event.event_type}: {e}",
                    exc_info=True,
                )

    async def publish_events(self, events: list[DomainEvent]) -> None:
        """Publish multiple events in order."""
        for event in events:
            await self.publish_event(event)

    def get_registered_commands(self) -> list[str]:
        """List all registered command types."""
        return list(self._command_handlers.keys())

    def get_registered_events(self) -> list[str]:
        """List all registered event types with handler counts."""
        return list(self._event_handlers.keys())
