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



@router.get("/batch-checkin", response_model=dict)
async def get_batch_checkin_info(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get information about batch checkin operation."""
    require_staff(current_user)

    return {
        "max_items_per_batch": 50,
        "requires_reader_id": True,
        "supports_progress_tracking": True,
        "returns_detailed_results": True,
    }


@router.post("/batch-checkin", response_model=BatchCheckinResponse)
async def batch_checkin(
    request: BatchCheckinRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Process batch checkin for multiple items via RFID."""
    require_staff(current_user)

    result = await rfid_service.batch_checkin(
        db=db,
        reader_id=request.reader_id,
        tag_ids=request.tag_ids,
        operator=current_user,
        progress_callback=_create_batch_progress_callback("checkin"),
    )
    await db.commit()
    return BatchCheckinResponse(**result)


