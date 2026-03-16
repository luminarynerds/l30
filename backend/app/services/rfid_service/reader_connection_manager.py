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





class RFIDReaderManager:
    """Manages connections to RFID readers."""

    _connections: dict[int, SIP2Client] = {}

    @classmethod
    async def get_client(cls, reader: RFIDReader) -> Optional[SIP2Client]:
        """Get or create a connection to an RFID reader."""
        if reader.id in cls._connections:
            return cls._connections[reader.id]

        if reader.protocol == RFIDProtocol.SIP2:
            if not reader.ip_address or not reader.port:
                return None

            client = SIP2Client(
                host=reader.ip_address,
                port=reader.port,
                institution_id="LSC",
                terminal_password=reader.password or "",
            )

            if await client.connect():
                cls._connections[reader.id] = client
                return client

        # For other protocols, implement as needed
        return None

    @classmethod
    async def disconnect_reader(cls, reader_id: int):
        """Disconnect from a reader."""
        if reader_id in cls._connections:
            await cls._connections[reader_id].disconnect()
            del cls._connections[reader_id]

    @classmethod
    async def disconnect_all(cls):
        """Disconnect all readers."""
        for client in cls._connections.values():
            await client.disconnect()
        cls._connections.clear()


