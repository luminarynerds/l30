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



@router.get("/security/alerts", response_model=SecurityAlertListResponse)
async def list_security_alerts(
    reader_id: Optional[int] = Query(None),
    is_resolved: Optional[bool] = Query(None),
    alert_type: Optional[SecurityAlertType] = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List security alerts."""
    require_staff(current_user)

    query = select(SecurityAlert)
    count_query = select(func.count(SecurityAlert.id))

    if reader_id:
        query = query.where(SecurityAlert.reader_id == reader_id)
        count_query = count_query.where(SecurityAlert.reader_id == reader_id)

    if is_resolved is not None:
        query = query.where(SecurityAlert.is_resolved == is_resolved)
        count_query = count_query.where(SecurityAlert.is_resolved == is_resolved)

    if alert_type:
        query = query.where(SecurityAlert.alert_type == alert_type)
        count_query = count_query.where(SecurityAlert.alert_type == alert_type)

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    offset = (page - 1) * per_page
    query = (
        query
        .offset(offset)
        .limit(per_page)
        .order_by(SecurityAlert.created_at.desc())
        .options(
            selectinload(SecurityAlert.reader),
            selectinload(SecurityAlert.resolved_by),
        )
    )

    result = await db.execute(query)
    alerts = result.scalars().all()

    items = []
    for alert in alerts:
        response = SecurityAlertResponse.model_validate(alert)
        response.reader_name = alert.reader.name if alert.reader else None
        response.reader_location = alert.reader.location if alert.reader else None
        response.resolved_by_name = (
            f"{alert.resolved_by.first_name} {alert.resolved_by.last_name}"
            if alert.resolved_by else None
        )
        items.append(response)

    return {"items": items, "total": total, "page": page, "per_page": per_page}


@router.post("/security/alerts", response_model=SecurityAlertResponse, status_code=status.HTTP_201_CREATED)
async def create_security_alert(
    alert_in: SecurityAlertCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a security alert (typically from gate sensor)."""
    require_staff(current_user)

    alert = await rfid_service.handle_security_alert(
        db=db,
        reader_id=alert_in.reader_id,
        tag_id=alert_in.tag_id,
        signal_strength=alert_in.signal_strength,
    )
    await db.commit()

    # Load reader for response
    result = await db.execute(
        select(SecurityAlert)
        .where(SecurityAlert.id == alert.id)
        .options(selectinload(SecurityAlert.reader))
    )
    alert = result.scalar_one()

    # Broadcast security alert via WebSocket
    ws_event = create_security_alert_event(
        alert_id=alert.id,
        reader_id=alert.reader_id,
        alert_type=alert.alert_type.value,
        reader_name=alert.reader.name if alert.reader else None,
        reader_location=alert.reader.location if alert.reader else None,
        tag_id=alert.tag_id,
        item_barcode=alert.item_barcode,
        item_title=alert.item_title,
    )
    await rfid_ws_manager.broadcast_security_alert(ws_event)

    return alert


@router.get("/security/alerts/{alert_id}/resolve", response_model=SecurityAlertResponse)
@router.post("/security/alerts/{alert_id}/resolve", response_model=SecurityAlertResponse)
async def resolve_security_alert(
    alert_id: int,
    resolve_in: SecurityAlertResolve,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Resolve a security alert."""
    require_staff(current_user)

    alert = await rfid_service.resolve_security_alert(
        db=db,
        alert_id=alert_id,
        user=current_user,
        resolution_notes=resolve_in.resolution_notes,
    )
    await db.commit()
    await db.refresh(alert)
    return alert


