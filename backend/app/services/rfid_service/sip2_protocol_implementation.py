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





class SIP2Client:
    """SIP2 Protocol Client for RFID reader communication.

    SIP2 is the Standard Interchange Protocol used by most library automation systems.
    This client implements the core messages needed for RFID operations.
    """

    # SIP2 Message codes
    PATRON_STATUS_REQUEST = "23"
    PATRON_STATUS_RESPONSE = "24"
    CHECKOUT = "11"
    CHECKOUT_RESPONSE = "12"
    CHECKIN = "09"
    CHECKIN_RESPONSE = "10"
    ITEM_INFO_REQUEST = "17"
    ITEM_INFO_RESPONSE = "18"
    SC_STATUS = "99"
    ACS_STATUS = "98"

    def __init__(self, host: str, port: int, institution_id: str = "LSC",
                 terminal_password: str = "", timeout: float = 5.0):
        self.host = host
        self.port = port
        self.institution_id = institution_id
        self.terminal_password = terminal_password
        self.timeout = timeout
        self._socket: Optional[socket.socket] = None
        self._sequence = 0

    async def connect(self) -> bool:
        """Establish connection to SIP2 server."""
        try:
            loop = asyncio.get_event_loop()
            self._socket = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            self._socket.settimeout(self.timeout)
            await loop.run_in_executor(
                None, self._socket.connect, (self.host, self.port)
            )
            logger.info(f"SIP2 connected to {self.host}:{self.port}")
            return True
        except (socket.error, ConnectionError, OSError, TimeoutError) as e:
            logger.error(
                f"SIP2 connection failed: {e}",
                extra={"error_type": type(e).__name__, "host": self.host, "port": self.port},
            )
            return False

    async def disconnect(self):
        """Close SIP2 connection."""
        if self._socket:
            try:
                self._socket.close()
            except (socket.error, OSError):
                # Socket cleanup errors are non-critical
                pass
            self._socket = None

    def _build_message(self, command: str, fields: dict) -> str:
        """Build a SIP2 message with proper formatting."""
        self._sequence = (self._sequence + 1) % 10

        message_parts = [command]
        for key, value in fields.items():
            if value is not None:
                message_parts.append(f"{key}{value}|")

        message = "".join(message_parts)
        # Add sequence and checksum
        message += f"AY{self._sequence}AZ"
        checksum = self._calculate_checksum(message)
        message += checksum
        return message + "\r"

    def _calculate_checksum(self, message: str) -> str:
        """Calculate SIP2 checksum."""
        total = sum(ord(c) for c in message)
        checksum = (~total + 1) & 0xFFFF
        return f"{checksum:04X}"

    def _parse_response(self, response: str) -> dict:
        """Parse SIP2 response into a dictionary."""
        result = {"raw": response, "code": response[:2] if len(response) >= 2 else ""}

        # Parse fixed fields based on response type
        # Parse variable fields (|XX value|)
        parts = response.split("|")
        for part in parts[1:]:
            if len(part) >= 2:
                field_id = part[:2]
                field_value = part[2:]
                result[field_id] = field_value

        return result

    async def _send_receive(self, message: str) -> Optional[dict]:
        """Send message and receive response."""
        if not self._socket:
            return None

        try:
            loop = asyncio.get_event_loop()
            await loop.run_in_executor(
                None, self._socket.sendall, message.encode("utf-8")
            )

            response = await loop.run_in_executor(
                None, self._socket.recv, 4096
            )
            return self._parse_response(response.decode("utf-8"))
        except Exception as e:
            logger.error(f"SIP2 communication error: {e}")
            return None

    async def checkout_item(self, patron_id: str, item_barcode: str,
                           no_block: bool = False) -> dict:
        """Send checkout request via SIP2."""
        fields = {
            "AO": self.institution_id,
            "AA": patron_id,
            "AB": item_barcode,
            "AC": self.terminal_password,
        }

        # Build checkout message (11)
        now = utc_now()
        date_str = now.strftime("%Y%m%d    %H%M%S")
        nb_flag = "Y" if no_block else "N"

        message = f"{self.CHECKOUT}{nb_flag}N{date_str}"
        for key, value in fields.items():
            message += f"|{key}{value}"
        message += f"|AY{self._sequence}AZ"
        message += self._calculate_checksum(message) + "\r"

        response = await self._send_receive(message)
        if response and response.get("code") == self.CHECKOUT_RESPONSE:
            return {
                "success": response.get("raw", "")[2] == "1",
                "message": response.get("AF", ""),
                "due_date": response.get("AH", ""),
            }
        return {"success": False, "message": "SIP2 communication failed"}

    async def checkin_item(self, item_barcode: str,
                          return_location: str = "") -> dict:
        """Send checkin request via SIP2."""
        fields = {
            "AO": self.institution_id,
            "AB": item_barcode,
            "AC": self.terminal_password,
            "AP": return_location,
        }

        now = utc_now()
        date_str = now.strftime("%Y%m%d    %H%M%S")

        message = f"{self.CHECKIN}NN{date_str}{date_str}"
        for key, value in fields.items():
            if value:
                message += f"|{key}{value}"
        message += f"|AY{self._sequence}AZ"
        message += self._calculate_checksum(message) + "\r"

        response = await self._send_receive(message)
        if response and response.get("code") == self.CHECKIN_RESPONSE:
            return {
                "success": response.get("raw", "")[2] == "1",
                "message": response.get("AF", ""),
                "alert": response.get("raw", "")[3] == "Y",
            }
        return {"success": False, "message": "SIP2 communication failed"}

    async def get_item_info(self, item_barcode: str) -> dict:
        """Request item information via SIP2."""
        now = utc_now()
        date_str = now.strftime("%Y%m%d    %H%M%S")

        message = f"{self.ITEM_INFO_REQUEST}{date_str}"
        message += f"|AO{self.institution_id}"
        message += f"|AB{item_barcode}"
        message += f"|AC{self.terminal_password}"
        message += f"|AY{self._sequence}AZ"
        message += self._calculate_checksum(message) + "\r"

        response = await self._send_receive(message)
        if response and response.get("code") == self.ITEM_INFO_RESPONSE:
            return {
                "found": True,
                "title": response.get("AJ", ""),
                "circulation_status": response.get("raw", "")[2:4] if len(response.get("raw", "")) > 3 else "",
                "location": response.get("AQ", ""),
            }
        return {"found": False}


