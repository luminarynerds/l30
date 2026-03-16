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





async def batch_checkin(
    db: AsyncSession,
    reader_id: int,
    tag_ids: list[str],
    operator: User,
    progress_callback: Optional[callable] = None,
) -> dict:
    """Process batch checkin for multiple items via RFID.

    Args:
        progress_callback: Optional async callback(session_id, total, processed,
                          successful, failed, current_item) for real-time updates.
    """
    # Create session
    session = await create_session(
        db=db,
        session_type=RFIDSessionType.BATCH_CHECKIN,
        reader_id=reader_id,
        operator=operator,
    )

    results = []
    successful = 0
    failed = 0
    items_with_holds = 0
    items_with_fines = 0
    total = len(tag_ids)

    for idx, tag_id in enumerate(tag_ids):
        result = await _process_single_checkin(db, session.id, tag_id, operator)
        results.append(result)
        if result["success"]:
            successful += 1
            if result.get("next_hold_patron"):
                items_with_holds += 1
            if result.get("fine_amount"):
                items_with_fines += 1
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
        "total_items": len(tag_ids),
        "successful": successful,
        "failed": failed,
        "items_with_holds": items_with_holds,
        "items_with_fines": items_with_fines,
        "results": results,
    }


async def _process_single_checkin(
    db: AsyncSession,
    session_id: int,
    tag_id: str,
    operator: User,
) -> dict:
    """Process a single item checkin."""
    from .fine_service import check_and_create_overdue_fine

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
            "was_overdue": False,
            "fine_amount": None,
            "next_hold_patron": None,
        }

    tag, copy, catalog_item = tag_data

    # Find active checkout for this item
    checkout_result = await db.execute(
        select(Checkout)
        .where(
            Checkout.item_id == catalog_item.id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
        .options(selectinload(Checkout.user))
        .with_for_update()
    )
    checkout = checkout_result.scalar_one_or_none()

    if not checkout:
        # Item wasn't checked out - just resensitize
        tag.security_bit = True
        tag.updated_at = utc_now()

        scan.processed = True
        scan.process_result = "not_checked_out"
        return {
            "tag_id": tag_id,
            "item_barcode": copy.barcode,
            "item_title": catalog_item.title,
            "success": True,
            "message": "Item was not checked out - resensitized",
            "was_overdue": False,
            "fine_amount": None,
            "next_hold_patron": None,
        }

    # Check for overdue
    was_overdue = checkout.status == CheckoutStatus.overdue or checkout.due_date < utc_now()
    fine_amount = None

    try:
        # Process return
        item = await return_checkout(checkout, db, operator)

        # Check for fines
        if was_overdue:
            # Fine may have been created by return_checkout
            from ..models.fine import Fine, FineStatus
            fine_result = await db.execute(
                select(Fine)
                .where(
                    Fine.checkout_id == checkout.id,
                    Fine.status == FineStatus.unpaid,
                )
            )
            fine = fine_result.scalar_one_or_none()
            if fine:
                fine_amount = float(fine.amount)

        # Resensitize tag
        tag.security_bit = True
        tag.updated_at = utc_now()

        # Check for next hold
        next_hold_patron = None
        if item and item.status == ItemStatus.on_hold:
            from ..models.circulation import Hold, HoldStatus
            hold_result = await db.execute(
                select(Hold)
                .where(Hold.item_id == catalog_item.id, Hold.status == HoldStatus.ready)
                .options(selectinload(Hold.user))
            )
            hold = hold_result.scalar_one_or_none()
            if hold and hold.user:
                next_hold_patron = f"{hold.user.first_name} {hold.user.last_name}"

        scan.processed = True
        scan.process_result = "checkin_success"
        scan.processed_at = utc_now()

        return {
            "tag_id": tag_id,
            "item_barcode": copy.barcode,
            "item_title": catalog_item.title,
            "success": True,
            "message": "Checkin successful",
            "was_overdue": was_overdue,
            "fine_amount": fine_amount,
            "next_hold_patron": next_hold_patron,
        }
    except APIError as e:
        scan.processed = True
        scan.process_result = "checkin_failed"
        scan.error_message = e.message
        return {
            "tag_id": tag_id,
            "item_barcode": copy.barcode,
            "item_title": catalog_item.title,
            "success": False,
            "message": e.message,
            "was_overdue": False,
            "fine_amount": None,
            "next_hold_patron": None,
        }


