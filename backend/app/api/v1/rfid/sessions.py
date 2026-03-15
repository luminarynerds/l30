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



@router.post("/sessions", response_model=RFIDSessionResponse, status_code=status.HTTP_201_CREATED)
async def create_session(
    session_in: RFIDSessionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new RFID session."""
    require_staff(current_user)

    session = await rfid_service.create_session(
        db=db,
        session_type=session_in.session_type,
        reader_id=session_in.reader_id,
        operator=current_user,
        patron_id=session_in.patron_id,
        inventory_audit_id=session_in.inventory_audit_id,
        target_location=session_in.target_location,
    )
    await db.commit()
    await db.refresh(session)
    return session


@router.get("/sessions/{session_id}", response_model=RFIDSessionResponse)
async def get_session(
    session_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get session details."""
    require_staff(current_user)

    result = await db.execute(
        select(RFIDSession)
        .where(RFIDSession.id == session_id)
        .options(
            selectinload(RFIDSession.reader),
            selectinload(RFIDSession.operator),
            selectinload(RFIDSession.patron),
        )
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")

    response = RFIDSessionResponse.model_validate(session)
    response.reader_name = session.reader.name if session.reader else None
    response.operator_name = f"{session.operator.first_name} {session.operator.last_name}" if session.operator else None
    response.patron_name = f"{session.patron.first_name} {session.patron.last_name}" if session.patron else None

    return response


@router.get("/sessions/{session_id}/end", response_model=RFIDSessionResponse)
@router.post("/sessions/{session_id}/end", response_model=RFIDSessionResponse)
async def end_session(
    session_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """End an active session."""
    require_staff(current_user)

    session = await rfid_service.end_session(db, session_id)
    await db.commit()
    await db.refresh(session)
    return session


@router.get("/sessions/{session_id}/scans", response_model=list[RFIDScanResponse])
async def get_session_scans(
    session_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get all scans for a session."""
    require_staff(current_user)

    result = await db.execute(
        select(RFIDScan)
        .where(RFIDScan.session_id == session_id)
        .order_by(RFIDScan.scanned_at.desc())
    )
    scans = result.scalars().all()
    return [RFIDScanResponse.model_validate(s) for s in scans]


@router.get("/sessions/{session_id}/scan", response_model=RFIDScanResponse, status_code=status.HTTP_201_CREATED)
@router.post("/sessions/{session_id}/scan", response_model=RFIDScanResponse, status_code=status.HTTP_201_CREATED)
async def record_scan(
    session_id: int,
    scan_in: RFIDScanCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Record a tag scan in a session."""
    require_staff(current_user)

    scan = await rfid_service.record_scan(
        db=db,
        session_id=session_id,
        tag_id=scan_in.tag_id,
        signal_strength=scan_in.signal_strength,
        antenna_id=scan_in.antenna_id,
        found_at_location=scan_in.found_at_location,
    )
    await db.commit()
    await db.refresh(scan)

    # Broadcast scan event via WebSocket
    scan_event = create_scan_event(
        session_id=session_id,
        tag_id=scan_in.tag_id,
        item_barcode=scan.item_barcode,
        item_title=scan.item_title,
        is_registered=scan.rfid_tag_id is not None,
        is_misplaced=scan.is_misplaced or False,
        expected_location=scan.expected_location,
        found_at_location=scan.found_at_location,
        signal_strength=scan.signal_strength,
    )
    await rfid_ws_manager.broadcast_scan(scan_event)

    return scan


