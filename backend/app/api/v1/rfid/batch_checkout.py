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



@router.get("/batch-checkout", response_model=dict)
async def get_batch_checkout_info(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get information about batch checkout operation."""
    require_staff(current_user)

    return {
        "max_items_per_batch": 50,
        "requires_patron_id": True,
        "requires_reader_id": True,
        "supports_progress_tracking": True,
        "returns_detailed_results": True,
    }


@router.post("/batch-checkout", response_model=BatchCheckoutResponse)
async def batch_checkout(
    request: BatchCheckoutRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Process batch checkout for multiple items via RFID."""
    require_staff(current_user)

    result = await rfid_service.batch_checkout(
        db=db,
        reader_id=request.reader_id,
        patron_id=request.patron_id,
        tag_ids=request.tag_ids,
        operator=current_user,
        progress_callback=_create_batch_progress_callback("checkout"),
    )
    await db.commit()
    return BatchCheckoutResponse(**result)


def _create_batch_progress_callback(operation: str):
    """Create a callback function for batch progress updates."""
    async def callback(session_id: int, total: int, processed: int,
                       successful: int, failed: int, current_item: dict | None):
        event = create_batch_progress_event(
            session_id=session_id,
            operation=operation,
            total_items=total,
            processed=processed,
            successful=successful,
            failed=failed,
            current_item=current_item,
        )
        await rfid_ws_manager.broadcast_batch_progress(event)
    return callback


