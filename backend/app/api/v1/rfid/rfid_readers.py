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



@router.get("/readers", response_model=RFIDReaderListResponse)
async def list_readers(
    reader_type: Optional[RFIDReaderType] = Query(None),
    status: Optional[RFIDReaderStatus] = Query(None),
    is_active: Optional[bool] = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List RFID readers with optional filters."""
    require_staff(current_user)

    query = select(RFIDReader)
    count_query = select(func.count(RFIDReader.id))

    if reader_type:
        query = query.where(RFIDReader.reader_type == reader_type)
        count_query = count_query.where(RFIDReader.reader_type == reader_type)

    if status:
        query = query.where(RFIDReader.status == status)
        count_query = count_query.where(RFIDReader.status == status)

    if is_active is not None:
        query = query.where(RFIDReader.is_active == is_active)
        count_query = count_query.where(RFIDReader.is_active == is_active)

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    offset = (page - 1) * per_page
    query = query.offset(offset).limit(per_page).order_by(RFIDReader.name)

    result = await db.execute(query)
    readers = result.scalars().all()

    return {
        "items": [RFIDReaderResponse.model_validate(r) for r in readers],
        "total": total,
        "page": page,
        "per_page": per_page,
    }


@router.post("/readers", response_model=RFIDReaderResponse, status_code=status.HTTP_201_CREATED)
async def create_reader(
    reader_in: RFIDReaderCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Register a new RFID reader."""
    require_admin(current_user)

    # Check for duplicate serial number
    existing = await db.execute(
        select(RFIDReader).where(RFIDReader.serial_number == reader_in.serial_number)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Serial number already registered")

    reader = RFIDReader(**reader_in.model_dump())
    db.add(reader)
    await db.commit()
    await db.refresh(reader)
    return reader


@router.get("/readers/{reader_id}", response_model=RFIDReaderResponse)
async def get_reader(
    reader_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get RFID reader details."""
    require_staff(current_user)

    reader = await get_or_404(db, RFIDReader, reader_id, "Reader not found")
    return reader


@router.patch("/readers/{reader_id}", response_model=RFIDReaderResponse)
async def update_reader(
    reader_id: int,
    reader_in: RFIDReaderUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update RFID reader configuration."""
    require_admin(current_user)

    reader = await get_or_404(db, RFIDReader, reader_id, "Reader not found")

    update_data = reader_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(reader, field, value)

    await db.commit()
    await db.refresh(reader)
    return reader


@router.get("/readers/{reader_id}/heartbeat", response_model=RFIDReaderResponse)
@router.post("/readers/{reader_id}/heartbeat", response_model=RFIDReaderResponse)
async def reader_heartbeat(
    reader_id: int,
    status_update: RFIDReaderStatusUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update reader heartbeat and status (called by reader or polling service)."""
    require_staff(current_user)

    reader = await rfid_service.update_reader_heartbeat(
        db=db,
        reader_id=reader_id,
        status=status_update.status,
        error=status_update.last_error,
    )
    await db.commit()
    await db.refresh(reader)
    return reader


@router.delete("/readers/{reader_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_reader(
    reader_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Deactivate an RFID reader."""
    require_admin(current_user)

    reader = await get_or_404(db, RFIDReader, reader_id, "Reader not found")

    reader.is_active = False
    await db.commit()
    return None


