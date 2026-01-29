"""
WebSocket Manager for Real-time RFID Scanning.

Provides real-time updates to connected clients when tags are scanned,
security alerts trigger, or session status changes.
"""

import asyncio
import json
import logging
from datetime import datetime, timezone
from typing import Optional
from collections import defaultdict

from fastapi import WebSocket, WebSocketDisconnect
from pydantic import BaseModel

logger = logging.getLogger(__name__)


class RFIDScanEvent(BaseModel):
    """Event sent when a tag is scanned."""
    event_type: str = "scan"
    session_id: int
    tag_id: str
    item_barcode: Optional[str] = None
    item_title: Optional[str] = None
    is_registered: bool = False
    is_misplaced: bool = False
    expected_location: Optional[str] = None
    found_at_location: Optional[str] = None
    signal_strength: Optional[float] = None
    timestamp: str


class SecurityAlertEvent(BaseModel):
    """Event sent when a security alert is triggered."""
    event_type: str = "security_alert"
    alert_id: int
    reader_id: int
    reader_name: Optional[str] = None
    reader_location: Optional[str] = None
    alert_type: str
    tag_id: Optional[str] = None
    item_barcode: Optional[str] = None
    item_title: Optional[str] = None
    timestamp: str


class SessionStatusEvent(BaseModel):
    """Event sent when session status changes."""
    event_type: str = "session_status"
    session_id: int
    status: str  # started, ended, updated
    tags_scanned: int = 0
    tags_processed: int = 0
    tags_failed: int = 0
    timestamp: str


class ReaderStatusEvent(BaseModel):
    """Event sent when reader status changes."""
    event_type: str = "reader_status"
    reader_id: int
    reader_name: str
    status: str  # online, offline, error
    last_error: Optional[str] = None
    timestamp: str


class BatchProgressEvent(BaseModel):
    """Event sent during batch operations to show progress."""
    event_type: str = "batch_progress"
    session_id: int
    operation: str  # checkout, checkin
    total_items: int
    processed: int
    successful: int
    failed: int
    current_item: Optional[dict] = None
    timestamp: str


class RFIDWebSocketManager:
    """
    Manages WebSocket connections for real-time RFID updates.

    Supports multiple subscription types:
    - session:{session_id} - Updates for a specific session
    - reader:{reader_id} - Updates from a specific reader
    - security - All security alerts
    - all - All events (for monitoring dashboards)
    """

    def __init__(self):
        # Map of subscription_key -> set of websockets
        self._subscriptions: dict[str, set[WebSocket]] = defaultdict(set)
        # Map of websocket -> set of subscriptions
        self._websocket_subscriptions: dict[WebSocket, set[str]] = defaultdict(set)
        # Lock for thread-safe operations
        self._lock = asyncio.Lock()

    async def connect(self, websocket: WebSocket, subscriptions: list[str] | None = None):
        """
        Accept a WebSocket connection and subscribe to channels.

        Args:
            websocket: The WebSocket connection
            subscriptions: List of channels to subscribe to (e.g., ["session:1", "security"])
        """
        await websocket.accept()

        async with self._lock:
            # Default to "all" if no subscriptions specified
            if not subscriptions:
                subscriptions = ["all"]

            for sub in subscriptions:
                self._subscriptions[sub].add(websocket)
                self._websocket_subscriptions[websocket].add(sub)

        logger.info(f"WebSocket connected with subscriptions: {subscriptions}")

    async def disconnect(self, websocket: WebSocket):
        """Remove a WebSocket connection and clean up subscriptions."""
        async with self._lock:
            subs = self._websocket_subscriptions.get(websocket, set())
            for sub in subs:
                self._subscriptions[sub].discard(websocket)
                # Clean up empty subscription sets
                if not self._subscriptions[sub]:
                    del self._subscriptions[sub]

            if websocket in self._websocket_subscriptions:
                del self._websocket_subscriptions[websocket]

        logger.info("WebSocket disconnected")

    async def subscribe(self, websocket: WebSocket, channel: str):
        """Subscribe a connection to a channel."""
        async with self._lock:
            self._subscriptions[channel].add(websocket)
            self._websocket_subscriptions[websocket].add(channel)
        logger.debug(f"WebSocket subscribed to: {channel}")

    async def unsubscribe(self, websocket: WebSocket, channel: str):
        """Unsubscribe a connection from a channel."""
        async with self._lock:
            self._subscriptions[channel].discard(websocket)
            self._websocket_subscriptions[websocket].discard(channel)
            if not self._subscriptions[channel]:
                del self._subscriptions[channel]
        logger.debug(f"WebSocket unsubscribed from: {channel}")

    async def _broadcast_to_channels(self, channels: list[str], message: dict):
        """Broadcast a message to multiple channels."""
        websockets_to_notify = set()

        async with self._lock:
            for channel in channels:
                websockets_to_notify.update(self._subscriptions.get(channel, set()))

        # Send to all relevant websockets
        disconnected = []
        for websocket in websockets_to_notify:
            try:
                await websocket.send_json(message)
            except Exception as e:
                logger.warning(f"Failed to send to WebSocket: {e}")
                disconnected.append(websocket)

        # Clean up disconnected websockets
        for ws in disconnected:
            await self.disconnect(ws)

    async def broadcast_scan(self, event: RFIDScanEvent):
        """Broadcast a scan event to relevant subscribers."""
        channels = [
            f"session:{event.session_id}",
            "all",
        ]
        await self._broadcast_to_channels(channels, event.model_dump())

    async def broadcast_security_alert(self, event: SecurityAlertEvent):
        """Broadcast a security alert to relevant subscribers."""
        channels = [
            f"reader:{event.reader_id}",
            "security",
            "all",
        ]
        await self._broadcast_to_channels(channels, event.model_dump())

    async def broadcast_session_status(self, event: SessionStatusEvent):
        """Broadcast session status change to relevant subscribers."""
        channels = [
            f"session:{event.session_id}",
            "all",
        ]
        await self._broadcast_to_channels(channels, event.model_dump())

    async def broadcast_reader_status(self, event: ReaderStatusEvent):
        """Broadcast reader status change to relevant subscribers."""
        channels = [
            f"reader:{event.reader_id}",
            "all",
        ]
        await self._broadcast_to_channels(channels, event.model_dump())

    async def broadcast_batch_progress(self, event: BatchProgressEvent):
        """Broadcast batch operation progress to relevant subscribers."""
        channels = [
            f"session:{event.session_id}",
            "all",
        ]
        await self._broadcast_to_channels(channels, event.model_dump())

    @property
    def active_connections(self) -> int:
        """Return the number of active WebSocket connections."""
        return len(self._websocket_subscriptions)

    def get_subscription_stats(self) -> dict:
        """Get statistics about current subscriptions."""
        return {
            "total_connections": self.active_connections,
            "subscriptions": {
                channel: len(sockets)
                for channel, sockets in self._subscriptions.items()
            }
        }


# Global WebSocket manager instance
rfid_ws_manager = RFIDWebSocketManager()


def utc_now_iso() -> str:
    """Get current UTC time as ISO string."""
    return datetime.now(timezone.utc).isoformat()


# Helper functions for creating events

def create_scan_event(
    session_id: int,
    tag_id: str,
    item_barcode: str | None = None,
    item_title: str | None = None,
    is_registered: bool = False,
    is_misplaced: bool = False,
    expected_location: str | None = None,
    found_at_location: str | None = None,
    signal_strength: float | None = None,
) -> RFIDScanEvent:
    """Create a scan event for broadcasting."""
    return RFIDScanEvent(
        session_id=session_id,
        tag_id=tag_id,
        item_barcode=item_barcode,
        item_title=item_title,
        is_registered=is_registered,
        is_misplaced=is_misplaced,
        expected_location=expected_location,
        found_at_location=found_at_location,
        signal_strength=signal_strength,
        timestamp=utc_now_iso(),
    )


def create_security_alert_event(
    alert_id: int,
    reader_id: int,
    alert_type: str,
    reader_name: str | None = None,
    reader_location: str | None = None,
    tag_id: str | None = None,
    item_barcode: str | None = None,
    item_title: str | None = None,
) -> SecurityAlertEvent:
    """Create a security alert event for broadcasting."""
    return SecurityAlertEvent(
        alert_id=alert_id,
        reader_id=reader_id,
        reader_name=reader_name,
        reader_location=reader_location,
        alert_type=alert_type,
        tag_id=tag_id,
        item_barcode=item_barcode,
        item_title=item_title,
        timestamp=utc_now_iso(),
    )


def create_session_status_event(
    session_id: int,
    status: str,
    tags_scanned: int = 0,
    tags_processed: int = 0,
    tags_failed: int = 0,
) -> SessionStatusEvent:
    """Create a session status event for broadcasting."""
    return SessionStatusEvent(
        session_id=session_id,
        status=status,
        tags_scanned=tags_scanned,
        tags_processed=tags_processed,
        tags_failed=tags_failed,
        timestamp=utc_now_iso(),
    )


def create_reader_status_event(
    reader_id: int,
    reader_name: str,
    status: str,
    last_error: str | None = None,
) -> ReaderStatusEvent:
    """Create a reader status event for broadcasting."""
    return ReaderStatusEvent(
        reader_id=reader_id,
        reader_name=reader_name,
        status=status,
        last_error=last_error,
        timestamp=utc_now_iso(),
    )


def create_batch_progress_event(
    session_id: int,
    operation: str,
    total_items: int,
    processed: int,
    successful: int,
    failed: int,
    current_item: dict | None = None,
) -> BatchProgressEvent:
    """Create a batch progress event for broadcasting."""
    return BatchProgressEvent(
        session_id=session_id,
        operation=operation,
        total_items=total_items,
        processed=processed,
        successful=successful,
        failed=failed,
        current_item=current_item,
        timestamp=utc_now_iso(),
    )
