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





async def handle_security_alert(
    db: AsyncSession,
    reader_id: int,
    tag_id: Optional[str],
    signal_strength: Optional[float] = None,
) -> SecurityAlert:
    """Handle a security gate alert for a non-desensitized item."""
    reader = await get_reader(db, reader_id)

    # Try to resolve tag
    item_barcode = None
    item_title = None
    alert_type = SecurityAlertType.UNAUTHORIZED_EXIT

    if tag_id:
        tag_data = await resolve_tag_to_item(db, tag_id)
        if tag_data:
            tag, copy, catalog_item = tag_data
            item_barcode = copy.barcode
            item_title = catalog_item.title if catalog_item else None

            # Check if tag should have triggered alert
            if not tag.security_bit:
                # Tag is desensitized but triggered alert - might be false alarm
                alert_type = SecurityAlertType.INVALID_TAG
        else:
            alert_type = SecurityAlertType.INVALID_TAG
    else:
        alert_type = SecurityAlertType.MISSING_TAG

    alert = SecurityAlert(
        reader_id=reader_id,
        alert_type=alert_type,
        tag_id=tag_id,
        item_barcode=item_barcode,
        item_title=item_title,
        description=f"Security alert at {reader.location or reader.name}",
        signal_strength=signal_strength,
    )
    db.add(alert)
    await db.flush()

    logger.warning(
        f"Security alert {alert.id}: {alert_type.value} at {reader.name} - "
        f"Tag: {tag_id}, Item: {item_barcode}"
    )

    return alert


async def resolve_security_alert(
    db: AsyncSession,
    alert_id: int,
    user: User,
    resolution_notes: str,
) -> SecurityAlert:
    """Resolve a security alert."""
    result = await db.execute(
        select(SecurityAlert).where(SecurityAlert.id == alert_id)
    )
    alert = result.scalar_one_or_none()
    if not alert:
        raise ResourceNotFoundError(code=ErrorCode.RESOURCE_NOT_FOUND, message="Security alert not found")

    if alert.is_resolved:
        raise BusinessLogicError(code=ErrorCode.INVALID_STATE, message="Alert is already resolved")

    alert.is_resolved = True
    alert.resolved_at = utc_now()
    alert.resolved_by_id = user.id
    alert.resolution_notes = resolution_notes

    logger.info(f"Resolved security alert {alert_id}: {resolution_notes}")
    return alert


async def get_unresolved_alerts(
    db: AsyncSession,
    reader_id: Optional[int] = None,
    limit: int = 50,
) -> list[SecurityAlert]:
    """Get unresolved security alerts."""
    query = select(SecurityAlert).where(SecurityAlert.is_resolved == False)

    if reader_id:
        query = query.where(SecurityAlert.reader_id == reader_id)

    query = query.order_by(SecurityAlert.created_at.desc()).limit(limit)

    result = await db.execute(query.options(selectinload(SecurityAlert.reader)))
    return list(result.scalars().all())


