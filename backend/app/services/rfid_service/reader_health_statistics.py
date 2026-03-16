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





async def update_reader_heartbeat(
    db: AsyncSession,
    reader_id: int,
    status: RFIDReaderStatus = RFIDReaderStatus.ONLINE,
    error: Optional[str] = None,
) -> RFIDReader:
    """Update reader heartbeat and status."""
    reader = await get_reader(db, reader_id)
    reader.last_heartbeat = utc_now()
    reader.status = status
    if error:
        reader.last_error = error
    elif status == RFIDReaderStatus.ONLINE:
        reader.last_error = None
    return reader


async def get_rfid_dashboard_stats(db: AsyncSession) -> dict:
    """Get RFID system dashboard statistics."""
    # Reader stats
    reader_result = await db.execute(
        select(
            func.count(RFIDReader.id).label("total"),
            func.sum(func.cast(RFIDReader.status == RFIDReaderStatus.ONLINE, Integer)).label("online"),
            func.sum(func.cast(RFIDReader.status == RFIDReaderStatus.OFFLINE, Integer)).label("offline"),
            func.sum(func.cast(RFIDReader.status == RFIDReaderStatus.ERROR, Integer)).label("error"),
        )
        .where(RFIDReader.is_active == True)
    )
    reader_stats = reader_result.one()

    # Tag stats
    tag_result = await db.execute(
        select(
            func.count(RFIDTag.id).label("total"),
            func.sum(func.cast(RFIDTag.is_active == True, Integer)).label("active"),
        )
    )
    tag_stats = tag_result.one()

    # Today's stats
    today_start = utc_now().replace(hour=0, minute=0, second=0, microsecond=0)

    session_result = await db.execute(
        select(func.count(RFIDSession.id))
        .where(RFIDSession.started_at >= today_start)
    )
    sessions_today = session_result.scalar() or 0

    scan_result = await db.execute(
        select(func.count(RFIDScan.id))
        .where(RFIDScan.scanned_at >= today_start, RFIDScan.processed == True)
    )
    items_processed_today = scan_result.scalar() or 0

    # Alert stats
    alert_today_result = await db.execute(
        select(func.count(SecurityAlert.id))
        .where(SecurityAlert.created_at >= today_start)
    )
    alerts_today = alert_today_result.scalar() or 0

    unresolved_result = await db.execute(
        select(func.count(SecurityAlert.id))
        .where(SecurityAlert.is_resolved == False)
    )
    unresolved_alerts = unresolved_result.scalar() or 0

    # Recent sessions
    recent_sessions_result = await db.execute(
        select(RFIDSession)
        .order_by(RFIDSession.started_at.desc())
        .limit(5)
        .options(
            selectinload(RFIDSession.reader),
            selectinload(RFIDSession.operator),
        )
    )
    recent_sessions = recent_sessions_result.scalars().all()

    # Recent alerts
    recent_alerts = await get_unresolved_alerts(db, limit=5)

    return {
        "total_readers": reader_stats.total or 0,
        "readers_online": reader_stats.online or 0,
        "readers_offline": reader_stats.offline or 0,
        "readers_error": reader_stats.error or 0,
        "total_tags": tag_stats.total or 0,
        "active_tags": tag_stats.active or 0,
        "total_sessions_today": sessions_today,
        "items_processed_today": items_processed_today,
        "security_alerts_today": alerts_today,
        "unresolved_alerts": unresolved_alerts,
        "recent_sessions": recent_sessions,
        "recent_alerts": recent_alerts,
    }
