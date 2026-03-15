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



@router.get("/tags", response_model=RFIDTagListResponse)
async def list_tags(
    item_barcode: Optional[str] = Query(None),
    is_active: Optional[bool] = Query(None),
    security_bit: Optional[bool] = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List RFID tags with optional filters."""
    require_staff(current_user)

    query = select(RFIDTag)
    count_query = select(func.count(RFIDTag.id))

    if item_barcode:
        query = query.where(RFIDTag.item_barcode == item_barcode)
        count_query = count_query.where(RFIDTag.item_barcode == item_barcode)

    if is_active is not None:
        query = query.where(RFIDTag.is_active == is_active)
        count_query = count_query.where(RFIDTag.is_active == is_active)

    if security_bit is not None:
        query = query.where(RFIDTag.security_bit == security_bit)
        count_query = count_query.where(RFIDTag.security_bit == security_bit)

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    offset = (page - 1) * per_page
    query = query.offset(offset).limit(per_page).order_by(RFIDTag.created_at.desc())

    result = await db.execute(query)
    tags = result.scalars().all()

    return {
        "items": [RFIDTagResponse.model_validate(t) for t in tags],
        "total": total,
        "page": page,
        "per_page": per_page,
    }


@router.get("/tags/{tag_id}", response_model=RFIDTagResponse)
async def get_tag(
    tag_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get RFID tag details by tag ID (hex)."""
    require_staff(current_user)

    tag = await rfid_service.get_tag_by_id(db, tag_id)
    if not tag:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Tag not found")

    # Enrich with item info
    tag_data = await rfid_service.resolve_tag_to_item(db, tag_id)
    response = RFIDTagResponse.model_validate(tag)
    if tag_data:
        _, copy, catalog_item = tag_data
        response.item_title = catalog_item.title if catalog_item else None
        response.item_author = catalog_item.author if catalog_item else None

    return response


@router.get("/tags/program", response_model=RFIDTagProgramResponse, status_code=status.HTTP_201_CREATED)
@router.post("/tags/program", response_model=RFIDTagProgramResponse, status_code=status.HTTP_201_CREATED)
async def program_tag(
    request: RFIDTagProgramRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Program a new RFID tag for a library item."""
    require_staff(current_user)

    result = await rfid_service.program_tag(
        db=db,
        item_barcode=request.item_barcode,
        reader_id=request.reader_id,
        user=current_user,
        tag_type=request.tag_type or "ISO 15693",
        include_item_data=request.include_item_data,
    )

    await db.commit()

    return RFIDTagProgramResponse(
        success=result["success"],
        tag_id=result["tag_id"],
        message=result["message"],
        tag=RFIDTagResponse.model_validate(result["tag"]) if result.get("tag") else None,
    )


@router.patch("/tags/{tag_id}", response_model=RFIDTagResponse)
async def update_tag(
    tag_id: str,
    tag_in: RFIDTagUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update RFID tag settings."""
    require_staff(current_user)

    tag = await rfid_service.get_tag_by_id(db, tag_id)
    if not tag:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Tag not found")

    update_data = tag_in.model_dump(exclude_unset=True)

    # Handle deactivation
    if update_data.get("is_active") is False and tag.is_active:
        if not update_data.get("deactivation_reason"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="Deactivation reason required"
            )
        tag.deactivated_at = rfid_service.utc_now()

    for field, value in update_data.items():
        setattr(tag, field, value)

    await db.commit()
    await db.refresh(tag)
    return tag


@router.get("/tags/{tag_id}/security", response_model=RFIDTagResponse)
@router.post("/tags/{tag_id}/security", response_model=RFIDTagResponse)
async def set_tag_security(
    tag_id: str,
    security_bit: bool = Query(..., description="True=secured, False=desensitized"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Set the security bit on an RFID tag."""
    require_staff(current_user)

    tag = await rfid_service.update_tag_security(db, tag_id, security_bit)
    await db.commit()
    await db.refresh(tag)
    return tag


@router.get("/tags/lookup/{barcode}", response_model=RFIDTagResponse)
async def lookup_tag_by_barcode(
    barcode: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Look up RFID tag by item barcode."""
    require_staff(current_user)

    tag = await rfid_service.get_tag_by_barcode(db, barcode)
    if not tag:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No RFID tag found for this barcode")
    return tag


