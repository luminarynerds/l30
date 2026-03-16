"""
RFID Reader Service for Bébé Memorial Library.

Handles RFID reader communication, tag programming, batch operations,
security gate integration, and inventory scanning.

Supports:
- SIP2 (Standard Interchange Protocol 2)
- NCIP (NISO Circulation Interchange Protocol)
- REST API (modern readers)
- TCP Socket (raw communication)
"""

import asyncio
import logging
import secrets
import socket
from datetime import datetime, timedelta
from typing import Optional

from sqlalchemy import and_, func, Integer, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..core.error_codes import ErrorCode
from ..core.exceptions import (
    APIError,
    BusinessLogicError,
    ConflictError,
    ResourceNotFoundError,
    ValidationError,
)
from ..models.catalog import CatalogItem, ItemStatus
from ..models.circulation import Checkout, CheckoutStatus
from ..models.inventory import ItemCopy, InventoryAudit, AuditScan, ItemCondition
from ..models.rfid import (
    RFIDReader, RFIDReaderStatus, RFIDReaderType, RFIDProtocol,
    RFIDTag, RFIDSession, RFIDSessionType, RFIDScan,
    SecurityAlert, SecurityAlertType,
)
from ..models.user import User, UserRole
from .checkout_service import create_checkout, return_checkout
from app.core.datetime_utils import utc_now

logger = logging.getLogger(__name__)





async def create_session(
    db: AsyncSession,
    session_type: RFIDSessionType,
    reader_id: int,
    operator: User,
    patron_id: Optional[int] = None,
    inventory_audit_id: Optional[int] = None,
    target_location: Optional[str] = None,
) -> RFIDSession:
    """Create a new RFID session."""
    # Verify reader exists
    await get_reader(db, reader_id)

    session = RFIDSession(
        session_type=session_type,
        reader_id=reader_id,
        operator_id=operator.id,
        patron_id=patron_id,
        inventory_audit_id=inventory_audit_id,
        target_location=target_location,
    )
    db.add(session)
    await db.flush()

    logger.info(f"Created RFID session {session.id} of type {session_type.value}")
    return session


async def end_session(db: AsyncSession, session_id: int) -> RFIDSession:
    """End an active RFID session."""
    result = await db.execute(
        select(RFIDSession).where(RFIDSession.id == session_id)
    )
    session = result.scalar_one_or_none()
    if not session:
        raise ResourceNotFoundError(code=ErrorCode.RESOURCE_NOT_FOUND, message="Session not found")

    if not session.is_active:
        raise BusinessLogicError(code=ErrorCode.INVALID_STATE, message="Session is already ended")

    session.is_active = False
    session.ended_at = utc_now()

    logger.info(f"Ended RFID session {session_id}")
    return session


async def record_scan(
    db: AsyncSession,
    session_id: int,
    tag_id: str,
    signal_strength: Optional[float] = None,
    antenna_id: Optional[int] = None,
    found_at_location: Optional[str] = None,
) -> RFIDScan:
    """Record a tag scan in a session."""
    # Get session
    session_result = await db.execute(
        select(RFIDSession)
        .where(RFIDSession.id == session_id)
        .with_for_update()
    )
    session = session_result.scalar_one_or_none()
    if not session:
        raise ResourceNotFoundError(code=ErrorCode.RESOURCE_NOT_FOUND, message="Session not found")

    if not session.is_active:
        raise BusinessLogicError(code=ErrorCode.INVALID_STATE, message="Session is not active")

    # Try to resolve tag
    tag_data = await resolve_tag_to_item(db, tag_id)

    scan = RFIDScan(
        session_id=session_id,
        tag_id=tag_id.upper(),
        signal_strength=signal_strength,
        antenna_id=antenna_id,
        found_at_location=found_at_location,
    )

    if tag_data:
        tag, copy, catalog_item = tag_data
        scan.rfid_tag_id = tag.id
        scan.item_barcode = tag.item_barcode
        scan.item_title = catalog_item.title if catalog_item else None
        scan.expected_location = copy.location

        # Check if misplaced
        if found_at_location and copy.location:
            scan.is_misplaced = found_at_location.lower() != copy.location.lower()

        # Update tag read stats
        tag.last_read_at = utc_now()
        tag.read_count += 1

    db.add(scan)
    session.tags_scanned += 1

    return scan


