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





async def start_inventory_session(
    db: AsyncSession,
    reader_id: int,
    operator: User,
    inventory_audit_id: Optional[int] = None,
    target_location: Optional[str] = None,
    create_audit: bool = False,
    audit_name: Optional[str] = None,
) -> RFIDSession:
    """Start an inventory scanning session with a handheld reader."""
    # Create audit if requested and no ID provided
    if create_audit and not inventory_audit_id:
        audit = InventoryAudit(
            name=audit_name or f"RFID Inventory Scan - {utc_now().strftime('%Y-%m-%d %H:%M')}",
            location_filter=target_location,
            created_by_id=operator.id,
        )

        # Count expected items
        count_query = select(func.count(ItemCopy.id)).where(
            ItemCopy.condition != ItemCondition.WITHDRAWN
        )
        if target_location:
            count_query = count_query.where(
                ItemCopy.location.ilike(f"%{target_location}%")
            )
        count_result = await db.execute(count_query)
        audit.items_expected = count_result.scalar() or 0

        db.add(audit)
        await db.flush()
        inventory_audit_id = audit.id

    session = await create_session(
        db=db,
        session_type=RFIDSessionType.INVENTORY_SCAN,
        reader_id=reader_id,
        operator=operator,
        inventory_audit_id=inventory_audit_id,
        target_location=target_location,
    )

    return session


async def process_inventory_scan(
    db: AsyncSession,
    session_id: int,
    tag_id: str,
    found_at_location: Optional[str] = None,
    signal_strength: Optional[float] = None,
) -> dict:
    """Process a scan during inventory mode."""
    # Get session
    session_result = await db.execute(
        select(RFIDSession)
        .where(RFIDSession.id == session_id)
        .with_for_update()
    )
    session = session_result.scalar_one_or_none()
    if not session:
        raise ResourceNotFoundError(code=ErrorCode.RESOURCE_NOT_FOUND, message="Session not found")

    if session.session_type != RFIDSessionType.INVENTORY_SCAN:
        raise ValidationError(code=ErrorCode.INVALID_PARAMETER, message="Session is not an inventory session")

    # Record scan
    scan = await record_scan(
        db=db,
        session_id=session_id,
        tag_id=tag_id,
        signal_strength=signal_strength,
        found_at_location=found_at_location or session.target_location,
    )

    # If linked to audit, record audit scan too
    if session.inventory_audit_id and scan.rfid_tag_id:
        tag_data = await resolve_tag_to_item(db, tag_id)
        if tag_data:
            tag, copy, _ = tag_data

            # Check if already scanned in this audit
            existing_result = await db.execute(
                select(AuditScan)
                .where(
                    AuditScan.audit_id == session.inventory_audit_id,
                    AuditScan.item_copy_id == copy.id,
                )
            )

            if not existing_result.scalar_one_or_none():
                # Create audit scan record
                is_misplaced = False
                if found_at_location and copy.location:
                    is_misplaced = found_at_location.lower() != copy.location.lower()

                audit_scan = AuditScan(
                    audit_id=session.inventory_audit_id,
                    item_copy_id=copy.id,
                    found_at_location=found_at_location,
                    is_misplaced=is_misplaced,
                    scanned_by_id=session.operator_id,
                )
                db.add(audit_scan)

                # Update audit stats
                audit_result = await db.execute(
                    select(InventoryAudit)
                    .where(InventoryAudit.id == session.inventory_audit_id)
                    .with_for_update()
                )
                audit = audit_result.scalar_one_or_none()
                if audit:
                    audit.items_found += 1
                    if is_misplaced:
                        audit.items_misplaced += 1

    scan.processed = True
    scan.process_result = "inventory_recorded"
    scan.processed_at = utc_now()
    session.tags_processed += 1

    return {
        "scan_id": scan.id,
        "tag_id": tag_id,
        "item_barcode": scan.item_barcode,
        "item_title": scan.item_title,
        "expected_location": scan.expected_location,
        "found_at_location": scan.found_at_location,
        "is_misplaced": scan.is_misplaced,
        "registered": scan.rfid_tag_id is not None,
    }


