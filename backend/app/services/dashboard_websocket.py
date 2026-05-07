# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
WebSocket connection manager for real-time dashboard updates.
Handles client connections, broadcasts, and message routing.
"""
import asyncio
import json
import logging
from datetime import datetime, timezone
from typing import Dict, Set, Optional
from fastapi import WebSocket
import uuid

logger = logging.getLogger(__name__)


class DashboardWebSocketManager:
    """Manage WebSocket connections and broadcast updates."""

    def __init__(self):
        # connection_id -> WebSocket
        self.active_connections: Dict[str, WebSocket] = {}
        # user_id -> set of connection_ids
        self.user_connections: Dict[int, Set[str]] = {}

    async def connect(self, websocket: WebSocket) -> str:
        """Accept and register a new WebSocket connection."""
        await websocket.accept()
        connection_id = str(uuid.uuid4())
        self.active_connections[connection_id] = websocket
        logger.info(f"WebSocket connected: {connection_id}")
        return connection_id

    async def disconnect(self, connection_id: str) -> None:
        """Unregister a WebSocket connection."""
        if connection_id in self.active_connections:
            del self.active_connections[connection_id]

        # Remove from user tracking
        for user_id in list(self.user_connections.keys()):
            self.user_connections[user_id].discard(connection_id)
            if not self.user_connections[user_id]:
                del self.user_connections[user_id]

        logger.info(f"WebSocket disconnected: {connection_id}")

    async def register_user(self, user_id: int, connection_id: str) -> None:
        """Register a connection to a user."""
        if user_id not in self.user_connections:
            self.user_connections[user_id] = set()
        self.user_connections[user_id].add(connection_id)

    async def send_personal_message(self, message: dict, connection_id: str) -> None:
        """Send a message to a specific connection."""
        if connection_id not in self.active_connections:
            return

        try:
            websocket = self.active_connections[connection_id]
            await websocket.send_json(message)
        except Exception as e:
            logger.warning(f"Failed to send personal message: {e}")
            await self.disconnect(connection_id)

    async def broadcast_update(
        self,
        update_type: str,
        data: dict,
        category: str = "update",
    ) -> None:
        """Broadcast an update to all connected clients."""
        message = {
            "type": "update",
            "update_type": update_type,
            "category": category,
            "data": data,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }

        if not self.active_connections:
            return

        # Send to all connections concurrently
        connection_items = list(self.active_connections.items())

        async def _send(connection_id: str, websocket: WebSocket):
            await websocket.send_json(message)

        results = await asyncio.gather(
            *[_send(cid, ws) for cid, ws in connection_items],
            return_exceptions=True,
        )

        # Clean up disconnected clients
        disconnected = []
        for (connection_id, _ws), result in zip(connection_items, results):
            if isinstance(result, Exception):
                logger.warning(f"Failed to broadcast to {connection_id}: {result}")
                disconnected.append(connection_id)

        for connection_id in disconnected:
            await self.disconnect(connection_id)

        logger.debug(
            f"Broadcast {update_type} to {len(self.active_connections)} clients"
        )

    async def broadcast_to_user(
        self,
        user_id: int,
        update_type: str,
        data: dict,
        category: str = "update",
    ) -> None:
        """Broadcast to a specific user's connections."""
        if user_id not in self.user_connections:
            return

        message = {
            "type": "update",
            "update_type": update_type,
            "category": category,
            "data": data,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }

        for connection_id in list(self.user_connections[user_id]):
            await self.send_personal_message(message, connection_id)

    async def get_stats(self) -> dict:
        """Get connection statistics."""
        return {
            "total_connections": len(self.active_connections),
            "total_users": len(self.user_connections),
            "users": {
                user_id: len(connections)
                for user_id, connections in self.user_connections.items()
            },
        }


# Global WebSocket manager instance
dashboard_ws_manager = DashboardWebSocketManager()
