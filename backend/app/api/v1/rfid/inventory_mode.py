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



@router.post("/inventory/start", response_model=RFIDSessionResponse, status_code=status.HTTP_201_CREATED)
async def start_inventory_session(
    request: InventoryScanRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Start an inventory scanning session."""
    require_staff(current_user)

    session = await rfid_service.start_inventory_session(
        db=db,
        reader_id=request.reader_id,
        operator=current_user,
        inventory_audit_id=request.inventory_audit_id,
        target_location=request.target_location,
        create_audit=request.create_audit,
        audit_name=request.audit_name,
    )
    await db.commit()
    await db.refresh(session)
    return session


@router.post("/inventory/scan/{session_id}")
async def process_inventory_scan(
    session_id: int,
    scan_in: RFIDScanCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Process a scan during inventory mode."""
    require_staff(current_user)

    result = await rfid_service.process_inventory_scan(
        db=db,
        session_id=session_id,
        tag_id=scan_in.tag_id,
        found_at_location=scan_in.found_at_location,
        signal_strength=scan_in.signal_strength,
    )
    await db.commit()

    # Broadcast scan event via WebSocket
    scan_event = create_scan_event(
        session_id=session_id,
        tag_id=scan_in.tag_id,
        item_barcode=result.get("item_barcode"),
        item_title=result.get("item_title"),
        is_registered=result.get("registered", False),
        is_misplaced=result.get("is_misplaced", False),
        expected_location=result.get("expected_location"),
        found_at_location=result.get("found_at_location"),
        signal_strength=scan_in.signal_strength,
    )
    await rfid_ws_manager.broadcast_scan(scan_event)

    return result


