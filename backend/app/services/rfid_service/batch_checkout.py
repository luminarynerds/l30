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





async def batch_checkout(
    db: AsyncSession,
    reader_id: int,
    patron_id: int,
    tag_ids: list[str],
    operator: User,
    progress_callback: Optional[callable] = None,
) -> dict:
    """Process batch checkout for multiple items via RFID.

    This handles the common use case of placing a stack of items on the
    reader pad and checking them all out at once.

    Args:
        progress_callback: Optional async callback(session_id, total, processed,
                          successful, failed, current_item) for real-time updates.
    """
    # Get patron
    patron_result = await db.execute(
        select(User).where(User.id == patron_id)
    )
    patron = patron_result.scalar_one_or_none()
    if not patron:
        raise ResourceNotFoundError(code=ErrorCode.PATRON_NOT_FOUND, message="Patron not found")

    # Create session
    session = await create_session(
        db=db,
        session_type=RFIDSessionType.BATCH_CHECKOUT,
        reader_id=reader_id,
        operator=operator,
        patron_id=patron_id,
    )

    results = []
    successful = 0
    failed = 0
    total = len(tag_ids)

    for idx, tag_id in enumerate(tag_ids):
        result = await _process_single_checkout(db, session.id, tag_id, patron, operator)
        results.append(result)
        if result["success"]:
            successful += 1
        else:
            failed += 1

        # Broadcast progress if callback provided
        if progress_callback:
            await progress_callback(
                session.id, total, idx + 1, successful, failed,
                {"tag_id": tag_id, **result}
            )

    # Update session stats
    session.tags_processed = successful
    session.tags_failed = failed

    # End session
    session.is_active = False
    session.ended_at = utc_now()

    return {
        "session_id": session.id,
        "patron_id": patron_id,
        "total_items": len(tag_ids),
        "successful": successful,
        "failed": failed,
        "results": results,
    }


async def _process_single_checkout(
    db: AsyncSession,
    session_id: int,
    tag_id: str,
    patron: User,
    operator: User,
) -> dict:
    """Process a single item checkout."""
    # Record scan
    scan = await record_scan(db, session_id, tag_id)

    # Try to resolve tag
    tag_data = await resolve_tag_to_item(db, tag_id)

    if not tag_data:
        scan.processed = True
        scan.process_result = "tag_not_found"
        scan.error_message = "Tag not registered in system"
        return {
            "tag_id": tag_id,
            "item_barcode": None,
            "item_title": None,
            "success": False,
            "message": "Tag not registered in system",
            "checkout_id": None,
            "due_date": None,
        }

    tag, copy, catalog_item = tag_data

    # Check if item is available
    if catalog_item.status != ItemStatus.available:
        scan.processed = True
        scan.process_result = "not_available"
        scan.error_message = f"Item not available (status: {catalog_item.status.value})"
        return {
            "tag_id": tag_id,
            "item_barcode": copy.barcode,
            "item_title": catalog_item.title,
            "success": False,
            "message": f"Item not available (status: {catalog_item.status.value})",
            "checkout_id": None,
            "due_date": None,
        }

    try:
        # Create checkout
        checkout = await create_checkout(
            user=patron,
            item_id=catalog_item.id,
            db=db,
        )

        # Link checkout to item copy
        checkout.item_copy_id = copy.id

        # Desensitize tag (turn off security)
        tag.security_bit = False
        tag.updated_at = utc_now()

        scan.processed = True
        scan.process_result = "checkout_success"
        scan.processed_at = utc_now()

        return {
            "tag_id": tag_id,
            "item_barcode": copy.barcode,
            "item_title": catalog_item.title,
            "success": True,
            "message": "Checkout successful",
            "checkout_id": checkout.id,
            "due_date": checkout.due_date,
        }
    except APIError as e:
        scan.processed = True
        scan.process_result = "checkout_failed"
        scan.error_message = e.message
        return {
            "tag_id": tag_id,
            "item_barcode": copy.barcode,
            "item_title": catalog_item.title,
            "success": False,
            "message": e.message,
            "checkout_id": None,
            "due_date": None,
        }


