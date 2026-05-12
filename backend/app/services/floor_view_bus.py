# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Pub/sub event bus for the staff Public Computers Floor View.

Architecture
------------
Multiple gunicorn workers each maintain a local set of connected staff
WebSockets. When a session-lifecycle event fires (end, reopen, extend,
status change), the originating worker publishes a small JSON payload to
a Redis channel. Every worker has a background subscriber that fans the
event out to its locally-connected sockets.

This keeps the in-process connection state simple while making sure all
clients see all events, regardless of which worker they're attached to
or which worker handled the originating request.

Event payloads are intentionally tiny — clients refetch the full
`/staff/floor-view` state on any event, which is cheap and avoids any
diff-merge complexity on the frontend.
"""

from __future__ import annotations

import asyncio
import json
import logging
from dataclasses import dataclass, field
from typing import Any, Optional

import redis.asyncio as aioredis
from fastapi import WebSocket

from ..core.config import get_settings

logger = logging.getLogger(__name__)

FLOOR_EVENT_CHANNEL = "l30:floor:events"


@dataclass
class _BusState:
    """Per-process registry of locally-connected staff WebSockets."""
    sockets: set[WebSocket] = field(default_factory=set)
    lock: asyncio.Lock = field(default_factory=asyncio.Lock)
    subscriber_task: Optional[asyncio.Task] = None
    redis_client: Optional[aioredis.Redis] = None


_state = _BusState()


async def _get_redis() -> aioredis.Redis:
    if _state.redis_client is None:
        settings = get_settings()
        _state.redis_client = aioredis.from_url(
            settings.redis_url, decode_responses=True,
        )
    return _state.redis_client


async def connect(websocket: WebSocket) -> None:
    """Register a freshly-accepted WebSocket as a floor-view subscriber."""
    async with _state.lock:
        _state.sockets.add(websocket)
    logger.info("floor_bus connect total=%d", len(_state.sockets))


async def disconnect(websocket: WebSocket) -> None:
    """Drop a WebSocket from the local registry."""
    async with _state.lock:
        _state.sockets.discard(websocket)
    logger.info("floor_bus disconnect total=%d", len(_state.sockets))


async def publish(event_type: str, **payload: Any) -> None:
    """Publish an event to every worker (including this one).

    Safe to call from any request handler. Errors are swallowed (and
    logged) so that primary request flow is never blocked by pub/sub
    issues.
    """
    try:
        message = json.dumps({"type": event_type, **payload})
        redis_client = await _get_redis()
        await redis_client.publish(FLOOR_EVENT_CHANNEL, message)
    except Exception as exc:  # noqa: BLE001 — never let pub/sub break the API
        logger.warning("floor_bus publish failed type=%s err=%s", event_type, exc)


async def _broadcast_local(message: str) -> None:
    """Send a serialized message to every locally-connected socket.

    Sockets that fail to receive (closed, broken pipe) are pruned.
    """
    async with _state.lock:
        targets = list(_state.sockets)
    if not targets:
        return
    dead: list[WebSocket] = []
    for ws in targets:
        try:
            await ws.send_text(message)
        except Exception:  # noqa: BLE001
            dead.append(ws)
    if dead:
        async with _state.lock:
            for ws in dead:
                _state.sockets.discard(ws)


async def _subscriber_loop() -> None:
    """Long-running task: read events from Redis and fan out locally.

    Reconnects with backoff on Redis failures so a transient outage
    doesn't permanently kill the live updates.
    """
    backoff = 1.0
    while True:
        try:
            redis_client = await _get_redis()
            pubsub = redis_client.pubsub()
            await pubsub.subscribe(FLOOR_EVENT_CHANNEL)
            logger.info("floor_bus subscriber connected channel=%s", FLOOR_EVENT_CHANNEL)
            backoff = 1.0
            async for message in pubsub.listen():
                if message.get("type") != "message":
                    continue
                data = message.get("data")
                if not isinstance(data, str):
                    continue
                await _broadcast_local(data)
        except asyncio.CancelledError:
            logger.info("floor_bus subscriber cancelled")
            raise
        except Exception as exc:  # noqa: BLE001
            logger.warning("floor_bus subscriber error err=%s backoff=%.1fs", exc, backoff)
            await asyncio.sleep(backoff)
            backoff = min(backoff * 2, 30.0)


def start_subscriber() -> None:
    """Idempotently start the per-worker Redis subscriber task.

    Called from the FastAPI lifespan/startup hook.
    """
    if _state.subscriber_task is None or _state.subscriber_task.done():
        loop = asyncio.get_event_loop()
        _state.subscriber_task = loop.create_task(_subscriber_loop())
        logger.info("floor_bus subscriber task started")


async def stop_subscriber() -> None:
    """Cancel the subscriber task (called on shutdown)."""
    if _state.subscriber_task and not _state.subscriber_task.done():
        _state.subscriber_task.cancel()
        try:
            await _state.subscriber_task
        except (asyncio.CancelledError, Exception):
            pass
    if _state.redis_client is not None:
        try:
            await _state.redis_client.close()
        except Exception:
            pass
