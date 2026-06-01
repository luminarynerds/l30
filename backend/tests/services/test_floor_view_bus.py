# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Regression tests for floor_view_bus subscriber connection handling.

The subscriber loop reconnects on error. Historically it created a fresh
``pubsub`` on every retry without closing the previous one, leaking a pooled
connection each cycle until ``redis.asyncio``'s default ``max_connections=100``
pool was exhausted and the loop wedged permanently on
``ConnectionError("Too many connections")``. These tests pin the contract that
every pubsub the loop opens is released (``__aexit__``) on the way out.
"""

from __future__ import annotations

import asyncio
from unittest.mock import AsyncMock, MagicMock

import pytest

from app.services import floor_view_bus


class _FakePubSub:
    """Async-context-manager pubsub whose listen() fails once, simulating a
    dropped connection. Records whether it was closed via ``__aexit__``."""

    def __init__(self) -> None:
        self.subscribe = AsyncMock()
        self.closed = False

    async def __aenter__(self) -> "_FakePubSub":
        return self

    async def __aexit__(self, *exc_info) -> bool:
        self.closed = True
        return False

    async def listen(self):  # noqa: D401 - async generator
        raise RuntimeError("simulated connection drop")
        yield  # pragma: no cover - makes this an async generator


@pytest.mark.asyncio
async def test_subscriber_releases_pubsub_on_every_retry(monkeypatch):
    """Each retry must close its pubsub (return the connection to the pool)."""
    created: list[_FakePubSub] = []

    def _pubsub_factory():
        ps = _FakePubSub()
        created.append(ps)
        return ps

    fake_client = MagicMock()
    fake_client.pubsub = MagicMock(side_effect=_pubsub_factory)

    monkeypatch.setattr(floor_view_bus, "_get_redis", AsyncMock(return_value=fake_client))

    # Break out of the infinite loop after 3 retry cycles by cancelling from
    # within the backoff sleep.
    sleeps = {"n": 0}

    async def _fake_sleep(_seconds):
        sleeps["n"] += 1
        if sleeps["n"] >= 3:
            raise asyncio.CancelledError
    monkeypatch.setattr(floor_view_bus.asyncio, "sleep", _fake_sleep)

    with pytest.raises(asyncio.CancelledError):
        await floor_view_bus._subscriber_loop()

    # Three cycles ran; every pubsub opened was closed -> no connection leak.
    assert len(created) == 3
    assert all(ps.closed for ps in created), "a pubsub was not released on retry (connection leak)"
    assert all(ps.subscribe.await_count == 1 for ps in created)


@pytest.mark.asyncio
async def test_subscriber_broadcasts_message_then_releases(monkeypatch):
    """A delivered message is broadcast locally, and the pubsub is still closed."""
    delivered: list[str] = []
    monkeypatch.setattr(
        floor_view_bus, "_broadcast_local",
        AsyncMock(side_effect=lambda data: delivered.append(data)),
    )

    class _OneMessagePubSub(_FakePubSub):
        async def listen(self):
            yield {"type": "message", "data": "{\"type\":\"ping\"}"}
            raise RuntimeError("drop after one message")

    ps = _OneMessagePubSub()
    fake_client = MagicMock()
    fake_client.pubsub = MagicMock(return_value=ps)
    monkeypatch.setattr(floor_view_bus, "_get_redis", AsyncMock(return_value=fake_client))

    async def _cancel_sleep(_seconds):
        raise asyncio.CancelledError
    monkeypatch.setattr(floor_view_bus.asyncio, "sleep", _cancel_sleep)

    with pytest.raises(asyncio.CancelledError):
        await floor_view_bus._subscriber_loop()

    assert delivered == ["{\"type\":\"ping\"}"]
    assert ps.closed, "pubsub was not released after message delivery"
