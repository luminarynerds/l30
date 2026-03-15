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



@router.get("/dashboard", response_model=RFIDDashboardStats)
async def get_dashboard(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get RFID system dashboard statistics."""
    require_staff(current_user)

    stats = await rfid_service.get_rfid_dashboard_stats(db)

    # Convert models to response objects
    recent_sessions = []
    for session in stats["recent_sessions"]:
        response = RFIDSessionResponse.model_validate(session)
        response.reader_name = session.reader.name if session.reader else None
        response.operator_name = (
            f"{session.operator.first_name} {session.operator.last_name}"
            if session.operator else None
        )
        recent_sessions.append(response)

    recent_alerts = []
    for alert in stats["recent_alerts"]:
        response = SecurityAlertResponse.model_validate(alert)
        response.reader_name = alert.reader.name if alert.reader else None
        response.reader_location = alert.reader.location if alert.reader else None
        recent_alerts.append(response)

    return RFIDDashboardStats(
        total_readers=stats["total_readers"],
        readers_online=stats["readers_online"],
        readers_offline=stats["readers_offline"],
        readers_error=stats["readers_error"],
        total_tags=stats["total_tags"],
        active_tags=stats["active_tags"],
        total_sessions_today=stats["total_sessions_today"],
        items_processed_today=stats["items_processed_today"],
        security_alerts_today=stats["security_alerts_today"],
        unresolved_alerts=stats["unresolved_alerts"],
        recent_sessions=recent_sessions,
        recent_alerts=recent_alerts,
    )


