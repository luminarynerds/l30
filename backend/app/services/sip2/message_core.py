"""
SIP2 Message Parser and Generator

Implements the 3M Standard Interchange Protocol version 2.00 (SIP2) for
communication between Automated Circulation Systems (ACS) and self-checkout
terminals (SC).

Message Format:
- 2-digit command identifier
- Fixed-length fields (position-based)
- Variable-length fields (2-char ID + value + '|')
- Checksum (optional): 'AZ' + 4-char hex checksum
- Sequence number (optional): 'AY' + 1-digit sequence
"""

import logging
from dataclasses import dataclass, field
from datetime import datetime
from enum import Enum
from typing import Any

logger = logging.getLogger(__name__)



from .message_enums import SIP2Command, SIP2FieldID

class SIP2Message:
    """Base class for SIP2 messages."""

    command: SIP2Command
    fixed_fields: dict[str, str] = field(default_factory=dict)
    variable_fields: dict[str, str] = field(default_factory=dict)
    sequence_number: int | None = None
    checksum: str | None = None
    raw_message: str = ""

    def to_sip2(self, include_checksum: bool = True) -> str:
        """Serialize message to SIP2 format."""
        parts = [self.command.value]

        # Add fixed fields in order
        for key in sorted(self.fixed_fields.keys()):
            parts.append(self.fixed_fields[key])

        # Add variable fields
        for field_id, value in self.variable_fields.items():
            if value is not None:
                parts.append(f"{field_id}{value}|")

        message = "".join(parts)

        # Add sequence number if present
        if self.sequence_number is not None:
            message += f"AY{self.sequence_number}"

        # Calculate and add checksum
        if include_checksum:
            checksum = calculate_checksum(message)
            message += f"AZ{checksum}"

        return message + "\r"


def calculate_checksum(message: str) -> str:
    """
    Calculate SIP2 checksum.

    The checksum is calculated as follows:
    1. Sum all character ASCII values
    2. Take modulo 65536
    3. Compute two's complement (negate and add 1)
    4. Take last 4 hex digits
    """
    total = sum(ord(c) for c in message)
    check = (-total) & 0xFFFF
    return f"{check:04X}"


def verify_checksum(message: str) -> bool:
    """Verify SIP2 message checksum."""
    if "AZ" not in message:
        return True  # No checksum to verify

    parts = message.rsplit("AZ", 1)
    if len(parts) != 2:
        return True

    body = parts[0] + "AZ"
    provided_checksum = parts[1][:4]
    calculated = calculate_checksum(body)

    return provided_checksum.upper() == calculated.upper()


def format_sip2_date(dt: datetime | None) -> str:
    """Format datetime as SIP2 timestamp (YYYYMMDDZZZZHHMMSS)."""
    if dt is None:
        dt = datetime.now()
    # SIP2 uses YYYYMMDD    HHMMSS format (4 spaces for timezone)
    return dt.strftime("%Y%m%d    %H%M%S")


def parse_sip2_date(date_str: str) -> datetime | None:
    """Parse SIP2 timestamp to datetime."""
    if not date_str or len(date_str) < 8:
        return None

    try:
        # Handle various SIP2 date formats
        date_str = date_str.strip()

        if len(date_str) >= 18:
            # Full format: YYYYMMDDZZZZHHMMSS
            return datetime.strptime(
                date_str[:8] + date_str[12:18], "%Y%m%d%H%M%S"
            )
        elif len(date_str) >= 8:
            # Date only: YYYYMMDD
            return datetime.strptime(date_str[:8], "%Y%m%d")
    except ValueError:
        logger.warning("Failed to parse SIP2 date: %s", date_str)
        pass

    return None


