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



@router.get("/shelf-read/start", response_model=RFIDSessionResponse, status_code=status.HTTP_201_CREATED)
@router.post("/shelf-read/start", response_model=RFIDSessionResponse, status_code=status.HTTP_201_CREATED)
async def start_shelf_read(
    request: ShelfReadRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Start a shelf reading session."""
    require_staff(current_user)

    session = await rfid_service.start_shelf_read_session(
        db=db,
        reader_id=request.reader_id,
        operator=current_user,
        target_location=request.target_location,
    )
    await db.commit()
    await db.refresh(session)
    return session


@router.get("/shelf-read/{session_id}/results", response_model=ShelfReadResult)
async def get_shelf_read_results(
    session_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get results of a shelf reading session."""
    require_staff(current_user)

    results = await rfid_service.get_shelf_read_results(db, session_id)
    return ShelfReadResult(**results)


