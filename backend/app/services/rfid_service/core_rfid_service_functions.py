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





async def get_reader(db: AsyncSession, reader_id: int) -> RFIDReader:
    """Get reader by ID or raise 404."""
    result = await db.execute(
        select(RFIDReader).where(RFIDReader.id == reader_id)
    )
    reader = result.scalar_one_or_none()
    if not reader:
        raise ResourceNotFoundError(code=ErrorCode.RESOURCE_NOT_FOUND, message="RFID reader not found")
    return reader


async def get_tag_by_id(db: AsyncSession, tag_id: str) -> Optional[RFIDTag]:
    """Get RFID tag by tag ID."""
    result = await db.execute(
        select(RFIDTag)
        .where(RFIDTag.tag_id == tag_id.upper(), RFIDTag.is_active == True)
        .options(selectinload(RFIDTag.item_copy))
    )
    return result.scalar_one_or_none()


async def get_tag_by_barcode(db: AsyncSession, barcode: str) -> Optional[RFIDTag]:
    """Get RFID tag by item barcode."""
    result = await db.execute(
        select(RFIDTag)
        .where(RFIDTag.item_barcode == barcode, RFIDTag.is_active == True)
    )
    return result.scalar_one_or_none()


async def resolve_tag_to_item(db: AsyncSession, tag_id: str) -> Optional[tuple[RFIDTag, ItemCopy, CatalogItem]]:
    """Resolve a tag ID to its associated item copy and catalog item."""
    result = await db.execute(
        select(RFIDTag)
        .where(RFIDTag.tag_id == tag_id.upper(), RFIDTag.is_active == True)
    )
    tag = result.scalar_one_or_none()
    if not tag:
        return None

    # Get item copy
    copy_result = await db.execute(
        select(ItemCopy)
        .where(ItemCopy.barcode == tag.item_barcode)
        .options(selectinload(ItemCopy.catalog_item))
    )
    copy = copy_result.scalar_one_or_none()
    if not copy:
        return None

    return (tag, copy, copy.catalog_item)


