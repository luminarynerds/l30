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





async def program_tag(
    db: AsyncSession,
    item_barcode: str,
    reader_id: int,
    user: User,
    tag_type: str = "ISO 15693",
    include_item_data: bool = True,
) -> dict:
    """Program a new RFID tag for a library item.

    This simulates the tag programming process. In production, this would
    communicate with the RFID reader to write data to the tag.
    """
    # Verify reader exists and is online
    reader = await get_reader(db, reader_id)
    if reader.status != RFIDReaderStatus.ONLINE:
        raise BusinessLogicError(
            code=ErrorCode.INVALID_STATE,
            message=f"Reader is not online (status: {reader.status.value})"
        )

    # Verify item exists
    copy_result = await db.execute(
        select(ItemCopy)
        .where(ItemCopy.barcode == item_barcode)
        .options(selectinload(ItemCopy.catalog_item))
    )
    copy = copy_result.scalar_one_or_none()
    if not copy:
        raise ResourceNotFoundError(code=ErrorCode.CATALOG_ITEM_NOT_FOUND, message="Item not found with this barcode")

    # Check if tag already exists for this barcode
    existing_tag = await get_tag_by_barcode(db, item_barcode)
    if existing_tag:
        raise ConflictError(
            code=ErrorCode.RESOURCE_ALREADY_EXISTS,
            message="An active RFID tag already exists for this item"
        )

    # Generate unique tag ID (in production, this comes from the physical tag)
    tag_id = secrets.token_hex(12).upper()

    # Prepare tag data
    tag_data = {}
    if include_item_data and copy.catalog_item:
        tag_data = {
            "title": copy.catalog_item.title[:100] if copy.catalog_item.title else "",
            "author": copy.catalog_item.author[:50] if copy.catalog_item.author else "",
            "isbn": copy.catalog_item.isbn or "",
            "item_type": copy.catalog_item.item_type.value if copy.catalog_item.item_type else "",
        }

    # Create tag record
    tag = RFIDTag(
        tag_id=tag_id,
        item_barcode=item_barcode,
        security_bit=True,  # Active by default
        eas_enabled=True,
        tag_type=tag_type,
        programmed_by_id=user.id,
        programmed_by_reader_id=reader_id,
        tag_data=tag_data,
    )
    db.add(tag)
    await db.flush()

    logger.info(f"Programmed RFID tag {tag_id} for item {item_barcode}")

    return {
        "success": True,
        "tag_id": tag_id,
        "message": f"Tag programmed successfully for {copy.catalog_item.title if copy.catalog_item else item_barcode}",
        "tag": tag,
    }


async def deactivate_tag(
    db: AsyncSession,
    tag_id: str,
    user: User,
    reason: str,
) -> RFIDTag:
    """Deactivate an RFID tag."""
    tag = await get_tag_by_id(db, tag_id)
    if not tag:
        raise ResourceNotFoundError(code=ErrorCode.RESOURCE_NOT_FOUND, message="RFID tag not found")

    tag.is_active = False
    tag.deactivated_at = utc_now()
    tag.deactivation_reason = reason

    logger.info(f"Deactivated RFID tag {tag_id}: {reason}")
    return tag


async def update_tag_security(
    db: AsyncSession,
    tag_id: str,
    security_bit: bool,
) -> RFIDTag:
    """Update the security bit on an RFID tag.

    security_bit=True means item is secured (not checked out)
    security_bit=False means item is desensitized (checked out)
    """
    tag = await get_tag_by_id(db, tag_id)
    if not tag:
        raise ResourceNotFoundError(code=ErrorCode.RESOURCE_NOT_FOUND, message="RFID tag not found")

    tag.security_bit = security_bit
    tag.updated_at = utc_now()

    logger.info(f"Updated security bit for tag {tag_id} to {security_bit}")
    return tag


