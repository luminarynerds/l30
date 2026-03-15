"""
RFID API routes for Bébé Memorial Library.
Handles RFID reader management, tag operations, batch circulation, and security.
"""

from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status, WebSocket, WebSocketDisconnect
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....models.rfid import (
    RFIDReader, RFIDReaderStatus, RFIDReaderType,
    RFIDTag, RFIDSession, RFIDSessionType, RFIDScan,
    SecurityAlert, SecurityAlertType,
)
from ....models.user import User, UserRole
from ....schemas.rfid import (
    RFIDReaderCreate, RFIDReaderUpdate, RFIDReaderResponse, RFIDReaderStatusUpdate,
    RFIDReaderListResponse,
    RFIDTagCreate, RFIDTagUpdate, RFIDTagResponse, RFIDTagProgramRequest, RFIDTagProgramResponse,
    RFIDTagListResponse,
    RFIDSessionCreate, RFIDSessionResponse, RFIDSessionSummary,
    RFIDScanCreate, RFIDScanResponse, RFIDScanBatchRequest, RFIDScanBatchResponse,
    BatchCheckoutRequest, BatchCheckoutResponse,
    BatchCheckinRequest, BatchCheckinResponse,
    SecurityAlertCreate, SecurityAlertResponse, SecurityAlertResolve,
    SecurityAlertListResponse,
    InventoryScanRequest, ShelfReadRequest, ShelfReadResult,
    MissingItemsRequest, MissingItemResponse,
    ReaderCommandRequest, ReaderCommandResponse,
    RFIDDashboardStats,
)
from ....services import rfid_service
from ....services.rfid_websocket import (
    rfid_ws_manager,
    create_scan_event,
    create_security_alert_event,
    create_session_status_event,
    create_batch_progress_event,
)
from ..auth import get_current_user


router = APIRouter()

from .common import *



@router.websocket("/ws")
async def rfid_websocket(
    websocket: WebSocket,
    subscriptions: Optional[str] = Query(None),
    session_id: Optional[str] = Query(None, alias="sessionId"),
):
    """
    WebSocket endpoint for real-time RFID updates with reconnection support.

    Connect with optional subscription channels:
    - session:{session_id} - Updates for a specific session
    - reader:{reader_id} - Updates from a specific reader
    - security - All security alerts
    - all - All events (default)

    Query parameters:
    - subscriptions: Comma-separated list of channels (e.g., "session:1,security")
    - sessionId: Session ID from previous connection for reconnection support

    Example: /api/v1/rfid/ws?subscriptions=session:1,security
    Reconnect: /api/v1/rfid/ws?sessionId=abc123&subscriptions=session:1,security

    Messages sent to clients:
    - session_init: Sent on connect with session ID and queued message count
    - queue_delivered: Sent after delivering queued messages on reconnect
    - scan: Tag was scanned
    - security_alert: Security gate triggered
    - session_status: Session started/ended/updated
    - reader_status: Reader came online/offline
    - batch_progress: Progress during batch checkout/checkin

    Features:
    - Messages are queued for up to 5 minutes during disconnection
    - Maximum 100 messages queued per client
    - Session preserved for 10 minutes after disconnect
    - Oldest messages dropped when queue is full (graceful degradation)
    """
    # Parse subscriptions
    sub_list = None
    if subscriptions:
        sub_list = [s.strip() for s in subscriptions.split(",") if s.strip()]

    # Connect with optional session_id for reconnection
    assigned_session_id = await rfid_ws_manager.connect(
        websocket,
        sub_list,
        session_id=session_id
    )

    try:
        while True:
            # Handle incoming messages (for subscription management)
            data = await websocket.receive_json()

            if data.get("action") == "subscribe":
                channel = data.get("channel")
                if channel:
                    await rfid_ws_manager.subscribe(websocket, channel)
                    await websocket.send_json({
                        "event_type": "subscribed",
                        "channel": channel,
                    })

            elif data.get("action") == "unsubscribe":
                channel = data.get("channel")
                if channel:
                    await rfid_ws_manager.unsubscribe(websocket, channel)
                    await websocket.send_json({
                        "event_type": "unsubscribed",
                        "channel": channel,
                    })

            elif data.get("action") == "ping":
                await websocket.send_json({"event_type": "pong"})

            elif data.get("action") == "get_session_info":
                # Allow client to query their session info
                session_info = rfid_ws_manager.get_session_info(assigned_session_id)
                await websocket.send_json({
                    "event_type": "session_info",
                    "session": session_info,
                })

            elif data.get("action") == "terminate_session":
                # Client explicitly wants to end session (e.g., logout)
                await rfid_ws_manager.terminate_session(assigned_session_id)
                await websocket.send_json({
                    "event_type": "session_terminated",
                    "session_id": assigned_session_id,
                })
                # Close the connection after termination
                await websocket.close()
                break

    except WebSocketDisconnect:
        await rfid_ws_manager.disconnect(websocket)
    except Exception:
        await rfid_ws_manager.disconnect(websocket)


@router.get("/ws/session/{session_id}")
async def get_websocket_session_info(
    session_id: str,
    current_user: User = Depends(get_current_user),
):
    """Get information about a specific WebSocket session (admin only)."""
    require_admin(current_user)
    session_info = rfid_ws_manager.get_session_info(session_id)
    if not session_info:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")
    return session_info


@router.delete("/ws/session/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
async def terminate_websocket_session(
    session_id: str,
    current_user: User = Depends(get_current_user),
):
    """Terminate a WebSocket session (admin only)."""
    require_admin(current_user)
    session_info = rfid_ws_manager.get_session_info(session_id)
    if not session_info:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")
    await rfid_ws_manager.terminate_session(session_id)
    return None


@router.get("/ws/stats")
async def websocket_stats(
    current_user: User = Depends(get_current_user),
):
    """Get WebSocket connection statistics (admin only)."""
    require_admin(current_user)
    return rfid_ws_manager.get_subscription_stats()



