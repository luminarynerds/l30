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





async def start_shelf_read_session(
    db: AsyncSession,
    reader_id: int,
    operator: User,
    target_location: str,
) -> RFIDSession:
    """Start a shelf reading session to verify items are in correct location."""
    session = await create_session(
        db=db,
        session_type=RFIDSessionType.SHELF_READ,
        reader_id=reader_id,
        operator=operator,
        target_location=target_location,
    )
    return session


async def get_shelf_read_results(
    db: AsyncSession,
    session_id: int,
) -> dict:
    """Get results of a shelf reading session."""
    session_result = await db.execute(
        select(RFIDSession)
        .where(RFIDSession.id == session_id)
        .options(selectinload(RFIDSession.scans))
    )
    session = session_result.scalar_one_or_none()
    if not session:
        raise ResourceNotFoundError(code=ErrorCode.RESOURCE_NOT_FOUND, message="Session not found")

    misplaced_items = []
    unknown_tags = []
    items_in_correct_location = 0

    for scan in session.scans:
        if scan.rfid_tag_id is None:
            unknown_tags.append(scan.tag_id)
        elif scan.is_misplaced:
            misplaced_items.append({
                "tag_id": scan.tag_id,
                "barcode": scan.item_barcode,
                "title": scan.item_title,
                "expected_location": scan.expected_location,
                "found_at_location": scan.found_at_location,
            })
        else:
            items_in_correct_location += 1

    return {
        "session_id": session_id,
        "location": session.target_location,
        "items_scanned": session.tags_scanned,
        "items_in_correct_location": items_in_correct_location,
        "items_misplaced": len(misplaced_items),
        "items_not_in_catalog": len(unknown_tags),
        "misplaced_items": misplaced_items,
        "unknown_tags": unknown_tags,
    }


