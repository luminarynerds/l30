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





async def find_missing_items(
    db: AsyncSession,
    inventory_audit_id: Optional[int] = None,
    location_filter: Optional[str] = None,
    days_since_last_seen: Optional[int] = None,
) -> list[dict]:
    """Find items that are missing (in catalog but not found in inventory scan).

    Can filter by:
    - inventory_audit_id: Items expected but not found in specific audit
    - location_filter: Items expected in specific location
    - days_since_last_seen: Items not scanned in X days
    """
    missing_items = []

    if inventory_audit_id:
        # Get items expected in audit but not scanned
        audit_result = await db.execute(
            select(InventoryAudit).where(InventoryAudit.id == inventory_audit_id)
        )
        audit = audit_result.scalar_one_or_none()
        if not audit:
            raise ResourceNotFoundError(code=ErrorCode.RESOURCE_NOT_FOUND, message="Audit not found")

        # Get all scanned item copy IDs
        scanned_result = await db.execute(
            select(AuditScan.item_copy_id)
            .where(AuditScan.audit_id == inventory_audit_id)
        )
        scanned_ids = set(row[0] for row in scanned_result.all())

        # Get expected items (not withdrawn, matching location filter)
        query = (
            select(ItemCopy)
            .where(ItemCopy.condition != ItemCondition.WITHDRAWN)
            .options(selectinload(ItemCopy.catalog_item))
        )
        if audit.location_filter:
            query = query.where(
                ItemCopy.location.ilike(f"%{audit.location_filter}%")
            )

        result = await db.execute(query)
        all_copies = result.scalars().all()
        unscanned_copies = [c for c in all_copies if c.id not in scanned_ids]

        if unscanned_copies:
            # Batch fetch RFID tags for all unscanned barcodes
            unscanned_barcodes = [c.barcode for c in unscanned_copies if c.barcode]
            tags_by_barcode = {}
            if unscanned_barcodes:
                tags_result = await db.execute(
                    select(RFIDTag).where(
                        RFIDTag.item_barcode.in_(unscanned_barcodes),
                        RFIDTag.is_active == True,
                    )
                )
                tags_by_barcode = {t.item_barcode: t for t in tags_result.scalars().all()}

            # Batch fetch active/overdue checkouts for all unscanned copy IDs
            unscanned_copy_ids = [c.id for c in unscanned_copies]
            checkouts_by_copy_id = {}
            if unscanned_copy_ids:
                checkouts_result = await db.execute(
                    select(Checkout).where(
                        Checkout.item_copy_id.in_(unscanned_copy_ids),
                        Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
                    )
                )
                checkouts_by_copy_id = {
                    co.item_copy_id: co for co in checkouts_result.scalars().all()
                }

            for copy in unscanned_copies:
                tag = tags_by_barcode.get(copy.barcode)
                checkout = checkouts_by_copy_id.get(copy.id)
                missing_items.append({
                    "item_copy_id": copy.id,
                    "barcode": copy.barcode,
                    "title": copy.catalog_item.title if copy.catalog_item else "Unknown",
                    "author": copy.catalog_item.author if copy.catalog_item else None,
                    "expected_location": copy.location,
                    "last_seen_at": tag.last_read_at if tag else None,
                    "last_seen_location": None,  # Would need scan history
                    "days_missing": None,
                    "tag_id": tag.tag_id if tag else None,
                    "checkout_status": checkout.status.value if checkout else "not_checked_out",
                })

    elif days_since_last_seen:
        # Find items with tags not scanned recently
        cutoff_date = utc_now() - timedelta(days=days_since_last_seen)

        # Use a JOIN query to fetch tags with their item copies in one roundtrip
        joined_query = (
            select(RFIDTag, ItemCopy, CatalogItem)
            .outerjoin(ItemCopy, ItemCopy.barcode == RFIDTag.item_barcode)
            .outerjoin(CatalogItem, CatalogItem.id == ItemCopy.catalog_item_id)
            .where(
                RFIDTag.is_active == True,
                or_(
                    RFIDTag.last_read_at < cutoff_date,
                    RFIDTag.last_read_at.is_(None),
                ),
            )
        )

        result = await db.execute(joined_query)
        now = utc_now()
        for tag, copy, catalog_item in result.all():
            if copy and copy.condition != ItemCondition.WITHDRAWN:
                days_missing = None
                if tag.last_read_at:
                    days_missing = (now - tag.last_read_at).days

                missing_items.append({
                    "item_copy_id": copy.id,
                    "barcode": copy.barcode,
                    "title": catalog_item.title if catalog_item else "Unknown",
                    "author": catalog_item.author if catalog_item else None,
                    "expected_location": copy.location,
                    "last_seen_at": tag.last_read_at,
                    "last_seen_location": None,
                    "days_missing": days_missing,
                    "tag_id": tag.tag_id,
                    "checkout_status": None,
                })

    else:
        # Just filter by location
        query = (
            select(ItemCopy)
            .where(ItemCopy.condition != ItemCondition.WITHDRAWN)
            .options(selectinload(ItemCopy.catalog_item))
        )
        if location_filter:
            query = query.where(
                ItemCopy.location.ilike(f"%{location_filter}%")
            )

        # This returns all items - might need pagination for large collections
        query = query.limit(500)

        result = await db.execute(query)
        all_copies = result.scalars().all()

        # Batch fetch RFID tags for all barcodes
        barcodes = [c.barcode for c in all_copies if c.barcode]
        tags_by_barcode = {}
        if barcodes:
            tags_result = await db.execute(
                select(RFIDTag).where(
                    RFIDTag.item_barcode.in_(barcodes),
                    RFIDTag.is_active == True,
                )
            )
            tags_by_barcode = {t.item_barcode: t for t in tags_result.scalars().all()}

        for copy in all_copies:
            tag = tags_by_barcode.get(copy.barcode)
            if not tag:
                # Item without RFID tag
                missing_items.append({
                    "item_copy_id": copy.id,
                    "barcode": copy.barcode,
                    "title": copy.catalog_item.title if copy.catalog_item else "Unknown",
                    "author": copy.catalog_item.author if copy.catalog_item else None,
                    "expected_location": copy.location,
                    "last_seen_at": None,
                    "last_seen_location": None,
                    "days_missing": None,
                    "tag_id": None,
                    "checkout_status": None,
                })

    return missing_items


