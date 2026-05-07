# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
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


class SIP2Command(str, Enum):
    """SIP2 command codes for requests and responses."""

    # SC -> ACS (Requests)
    PATRON_STATUS_REQUEST = "23"
    CHECKOUT_REQUEST = "11"
    CHECKIN_REQUEST = "09"
    BLOCK_PATRON_REQUEST = "01"
    SC_STATUS_REQUEST = "99"
    REQUEST_ACS_RESEND = "97"
    LOGIN_REQUEST = "93"
    PATRON_INFO_REQUEST = "63"
    END_PATRON_SESSION = "35"
    FEE_PAID = "37"
    ITEM_INFO_REQUEST = "17"
    ITEM_STATUS_UPDATE = "19"
    PATRON_ENABLE = "25"
    HOLD_REQUEST = "15"
    RENEW_REQUEST = "29"
    RENEW_ALL_REQUEST = "65"

    # ACS -> SC (Responses)
    PATRON_STATUS_RESPONSE = "24"
    CHECKOUT_RESPONSE = "12"
    CHECKIN_RESPONSE = "10"
    ACS_STATUS_RESPONSE = "98"
    LOGIN_RESPONSE = "94"
    PATRON_INFO_RESPONSE = "64"
    END_SESSION_RESPONSE = "36"
    FEE_PAID_RESPONSE = "38"
    ITEM_INFO_RESPONSE = "18"
    ITEM_STATUS_UPDATE_RESPONSE = "20"
    PATRON_ENABLE_RESPONSE = "26"
    HOLD_RESPONSE = "16"
    RENEW_RESPONSE = "30"
    RENEW_ALL_RESPONSE = "66"


class SIP2FieldID(str, Enum):
    """SIP2 variable-length field identifiers."""

    # Patron fields
    PATRON_ID = "AA"
    PATRON_NAME = "AE"
    PATRON_PWD = "AD"
    HOME_ADDRESS = "BD"
    EMAIL = "BE"
    HOME_PHONE = "BF"
    SCREEN_MESSAGE = "AF"
    PRINT_LINE = "AG"

    # Item fields
    ITEM_ID = "AB"
    TITLE_ID = "AJ"
    CURRENT_LOCATION = "AP"
    PERMANENT_LOCATION = "AQ"
    ITEM_PROPERTIES = "CH"
    MEDIA_TYPE = "CK"
    HOLD_PICKUP_DATE = "CM"

    # Transaction fields
    DUE_DATE = "AH"
    RECALL_DATE = "CJ"
    HOLD_QUEUE_LENGTH = "CF"
    FEE_AMOUNT = "BV"
    FEE_TYPE = "BT"
    CURRENCY_TYPE = "BH"

    # Circulation fields
    CHECKOUT_DATE = "CG"
    TRANSACTION_DATE = "CI"
    EXPIRATION_DATE = "BW"
    PICKUP_LOCATION = "BS"

    # Payment
    PAYMENT_TYPE = "CC"
    TRANSACTION_ID = "BK"
    FEE_IDENTIFIER = "CG"

    # Status flags
    VALID_PATRON = "BL"
    VALID_PATRON_PWD = "CQ"
    RENEWAL_OK = "BK"

    # Counts
    HOLD_ITEMS_COUNT = "BU"
    OVERDUE_ITEMS_COUNT = "BY"
    CHARGED_ITEMS_COUNT = "BZ"
    FINE_ITEMS_COUNT = "CA"
    RECALL_ITEMS_COUNT = "CB"
    UNAVAILABLE_HOLDS_COUNT = "CC"

    # Lists
    HOLD_ITEMS = "AS"
    OVERDUE_ITEMS = "AT"
    CHARGED_ITEMS = "AU"
    FINE_ITEMS = "AV"
    RECALL_ITEMS = "BU"
    UNAVAILABLE_HOLD_ITEMS = "CD"

    # Terminal/Institution
    INSTITUTION_ID = "AO"
    LIBRARY_NAME = "AM"
    TERMINAL_PWD = "AC"
    TERMINAL_LOCATION = "AN"

    # Misc
    SEQUENCE_NUMBER = "AY"
    CHECKSUM = "AZ"
    LOGIN_USER_ID = "CN"
    LOGIN_PWD = "CO"
    BLOCKED_CARD_MSG = "AL"
    SORT_BIN = "CL"


@dataclass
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
        parts = [str(self.command)]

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


class SIP2Parser:
    """Parser for SIP2 messages."""

    @staticmethod
    def parse(raw_message: str) -> SIP2Message:
        """
        Parse a raw SIP2 message into a structured object.

        Args:
            raw_message: Raw SIP2 message string

        Returns:
            Parsed SIP2Message object
        """
        # Clean up message
        message = raw_message.strip().rstrip("\r\n")

        if len(message) < 2:
            raise ValueError("SIP2 message too short")

        # Extract command code
        command_code = message[:2]
        try:
            command = SIP2Command(command_code)
        except ValueError:
            raise ValueError(f"Unknown SIP2 command: {command_code}")

        # Parse based on command type
        parser_method = getattr(
            SIP2Parser, f"_parse_{command.name.lower()}", None
        )

        if parser_method:
            return parser_method(message, command)

        # Generic parsing for unknown commands
        return SIP2Parser._parse_generic(message, command)

    @staticmethod
    def _extract_variable_fields(message: str, start_pos: int) -> dict[str, str]:
        """Extract variable-length fields from message."""
        fields = {}
        remaining = message[start_pos:]

        # Handle checksum
        checksum = None
        if "AZ" in remaining:
            parts = remaining.rsplit("AZ", 1)
            remaining = parts[0]
            if len(parts) > 1:
                checksum = parts[1][:4]

        # Handle sequence number
        sequence = None
        if "AY" in remaining:
            parts = remaining.rsplit("AY", 1)
            remaining = parts[0]
            if len(parts) > 1 and parts[1]:
                try:
                    sequence = int(parts[1][0])
                except (ValueError, IndexError) as e:
                    logger.warning("Failed to parse SIP2 sequence number: %s", e)
                    pass

        # Parse variable fields (delimited by |)
        parts = remaining.split("|")
        for part in parts:
            if len(part) >= 2:
                field_id = part[:2]
                value = part[2:]
                fields[field_id] = value

        if checksum:
            fields["_checksum"] = checksum
        if sequence is not None:
            fields["_sequence"] = str(sequence)

        return fields

    @staticmethod
    def _parse_generic(message: str, command: SIP2Command) -> SIP2Message:
        """Generic parser for messages without specific handlers."""
        variable_fields = SIP2Parser._extract_variable_fields(message, 2)

        return SIP2Message(
            command=command,
            variable_fields=variable_fields,
            raw_message=message,
        )

    @staticmethod
    def _parse_login_request(message: str, command: SIP2Command) -> SIP2Message:
        """
        Parse Login Request (93).

        Format: 93<UID algorithm><PWD algorithm>CN<login user id>|CO<login password>|
        """
        fixed_fields = {
            "uid_algorithm": message[2:3] if len(message) > 2 else "0",
            "pwd_algorithm": message[3:4] if len(message) > 3 else "0",
        }

        variable_fields = SIP2Parser._extract_variable_fields(message, 4)

        return SIP2Message(
            command=command,
            fixed_fields=fixed_fields,
            variable_fields=variable_fields,
            raw_message=message,
        )

    @staticmethod
    def _parse_sc_status_request(message: str, command: SIP2Command) -> SIP2Message:
        """
        Parse SC Status Request (99).

        Format: 99<status code><max print width><protocol version>
        """
        fixed_fields = {
            "status_code": message[2:3] if len(message) > 2 else "0",
            "max_print_width": message[3:6] if len(message) > 5 else "080",
            "protocol_version": message[6:10] if len(message) > 9 else "2.00",
        }

        return SIP2Message(
            command=command,
            fixed_fields=fixed_fields,
            raw_message=message,
        )

    @staticmethod
    def _parse_patron_status_request(message: str, command: SIP2Command) -> SIP2Message:
        """
        Parse Patron Status Request (23).

        Format: 23<language><transaction date>AO<institution>|AA<patron id>|AC<terminal pwd>|AD<patron pwd>|
        """
        fixed_fields = {
            "language": message[2:5] if len(message) > 4 else "001",
            "transaction_date": message[5:23] if len(message) > 22 else "",
        }

        variable_fields = SIP2Parser._extract_variable_fields(message, 23)

        return SIP2Message(
            command=command,
            fixed_fields=fixed_fields,
            variable_fields=variable_fields,
            raw_message=message,
        )

    @staticmethod
    def _parse_patron_info_request(message: str, command: SIP2Command) -> SIP2Message:
        """
        Parse Patron Information Request (63).

        Format: 63<language><transaction date><summary>AO<institution>|AA<patron id>|
        """
        fixed_fields = {
            "language": message[2:5] if len(message) > 4 else "001",
            "transaction_date": message[5:23] if len(message) > 22 else "",
            "summary": message[23:33] if len(message) > 32 else "          ",
        }

        variable_fields = SIP2Parser._extract_variable_fields(message, 33)

        return SIP2Message(
            command=command,
            fixed_fields=fixed_fields,
            variable_fields=variable_fields,
            raw_message=message,
        )

    @staticmethod
    def _parse_checkout_request(message: str, command: SIP2Command) -> SIP2Message:
        """
        Parse Checkout Request (11).

        Format: 11<SC renewal policy><no block><transaction date><nb due date>AO<institution>|AA<patron>|AB<item>|
        """
        fixed_fields = {
            "sc_renewal_policy": message[2:3] if len(message) > 2 else "N",
            "no_block": message[3:4] if len(message) > 3 else "N",
            "transaction_date": message[4:22] if len(message) > 21 else "",
            "nb_due_date": message[22:40] if len(message) > 39 else "",
        }

        variable_fields = SIP2Parser._extract_variable_fields(message, 40)

        return SIP2Message(
            command=command,
            fixed_fields=fixed_fields,
            variable_fields=variable_fields,
            raw_message=message,
        )

    @staticmethod
    def _parse_checkin_request(message: str, command: SIP2Command) -> SIP2Message:
        """
        Parse Checkin Request (09).

        Format: 09<no block><transaction date><return date>AP<current location>|AO<institution>|AB<item>|
        """
        fixed_fields = {
            "no_block": message[2:3] if len(message) > 2 else "N",
            "transaction_date": message[3:21] if len(message) > 20 else "",
            "return_date": message[21:39] if len(message) > 38 else "",
        }

        variable_fields = SIP2Parser._extract_variable_fields(message, 39)

        return SIP2Message(
            command=command,
            fixed_fields=fixed_fields,
            variable_fields=variable_fields,
            raw_message=message,
        )

    @staticmethod
    def _parse_item_info_request(message: str, command: SIP2Command) -> SIP2Message:
        """
        Parse Item Information Request (17).

        Format: 17<transaction date>AO<institution>|AB<item>|AC<terminal pwd>|
        """
        fixed_fields = {
            "transaction_date": message[2:20] if len(message) > 19 else "",
        }

        variable_fields = SIP2Parser._extract_variable_fields(message, 20)

        return SIP2Message(
            command=command,
            fixed_fields=fixed_fields,
            variable_fields=variable_fields,
            raw_message=message,
        )

    @staticmethod
    def _parse_fee_paid(message: str, command: SIP2Command) -> SIP2Message:
        """
        Parse Fee Paid Request (37).

        Format: 37<transaction date><fee type><payment type><currency type>
        """
        fixed_fields = {
            "transaction_date": message[2:20] if len(message) > 19 else "",
            "fee_type": message[20:22] if len(message) > 21 else "01",
            "payment_type": message[22:24] if len(message) > 23 else "00",
            "currency_type": message[24:27] if len(message) > 26 else "USD",
        }

        variable_fields = SIP2Parser._extract_variable_fields(message, 27)

        return SIP2Message(
            command=command,
            fixed_fields=fixed_fields,
            variable_fields=variable_fields,
            raw_message=message,
        )

    @staticmethod
    def _parse_end_patron_session(message: str, command: SIP2Command) -> SIP2Message:
        """
        Parse End Patron Session Request (35).

        Format: 35<transaction date>AO<institution>|AA<patron>|
        """
        fixed_fields = {
            "transaction_date": message[2:20] if len(message) > 19 else "",
        }

        variable_fields = SIP2Parser._extract_variable_fields(message, 20)

        return SIP2Message(
            command=command,
            fixed_fields=fixed_fields,
            variable_fields=variable_fields,
            raw_message=message,
        )

    @staticmethod
    def _parse_hold_request(message: str, command: SIP2Command) -> SIP2Message:
        """
        Parse Hold Request (15).

        Format: 15<hold mode><transaction date>BW<expiration>|BS<pickup location>|...
        """
        fixed_fields = {
            "hold_mode": message[2:3] if len(message) > 2 else "+",
            "transaction_date": message[3:21] if len(message) > 20 else "",
        }

        variable_fields = SIP2Parser._extract_variable_fields(message, 21)

        return SIP2Message(
            command=command,
            fixed_fields=fixed_fields,
            variable_fields=variable_fields,
            raw_message=message,
        )

    @staticmethod
    def _parse_renew_all_request(message: str, command: SIP2Command) -> SIP2Message:
        """
        Parse Renew All Request (65).

        Format: 65<transaction date>AO<institution>|AA<patron>|AD<patron pwd>|
        """
        fixed_fields = {
            "transaction_date": message[2:20] if len(message) > 19 else "",
        }

        variable_fields = SIP2Parser._extract_variable_fields(message, 20)

        return SIP2Message(
            command=command,
            fixed_fields=fixed_fields,
            variable_fields=variable_fields,
            raw_message=message,
        )

    @staticmethod
    def _parse_block_patron_request(message: str, command: SIP2Command) -> SIP2Message:
        """
        Parse Block Patron Request (01).

        Format: 01<card retained><transaction date>AO<institution>|AL<blocked msg>|AA<patron>|AC<terminal pwd>|
        """
        fixed_fields = {
            "card_retained": message[2:3] if len(message) > 2 else "N",
            "transaction_date": message[3:21] if len(message) > 20 else "",
        }

        variable_fields = SIP2Parser._extract_variable_fields(message, 21)

        return SIP2Message(
            command=command,
            fixed_fields=fixed_fields,
            variable_fields=variable_fields,
            raw_message=message,
        )

    @staticmethod
    def _parse_patron_enable(message: str, command: SIP2Command) -> SIP2Message:
        """
        Parse Patron Enable Request (25).

        Format: 25<transaction date>AO<institution>|AA<patron>|
        """
        fixed_fields = {
            "transaction_date": message[2:20] if len(message) > 19 else "",
        }

        variable_fields = SIP2Parser._extract_variable_fields(message, 20)

        return SIP2Message(
            command=command,
            fixed_fields=fixed_fields,
            variable_fields=variable_fields,
            raw_message=message,
        )

    @staticmethod
    def _parse_item_status_update(message: str, command: SIP2Command) -> SIP2Message:
        """
        Parse Item Status Update Request (19).

        Format: 19<transaction date>AO<institution>|AB<item>|CH<item properties>|
        """
        fixed_fields = {
            "transaction_date": message[2:20] if len(message) > 19 else "",
        }

        variable_fields = SIP2Parser._extract_variable_fields(message, 20)

        return SIP2Message(
            command=command,
            fixed_fields=fixed_fields,
            variable_fields=variable_fields,
            raw_message=message,
        )

    @staticmethod
    def _parse_renew_request(message: str, command: SIP2Command) -> SIP2Message:
        """
        Parse Renew Request (29).

        Format: 29<third party allowed><no block><transaction date><nb due date>AO<institution>|AA<patron>|
        """
        fixed_fields = {
            "third_party_allowed": message[2:3] if len(message) > 2 else "N",
            "no_block": message[3:4] if len(message) > 3 else "N",
            "transaction_date": message[4:22] if len(message) > 21 else "",
            "nb_due_date": message[22:40] if len(message) > 39 else "",
        }

        variable_fields = SIP2Parser._extract_variable_fields(message, 40)

        return SIP2Message(
            command=command,
            fixed_fields=fixed_fields,
            variable_fields=variable_fields,
            raw_message=message,
        )


class SIP2ResponseBuilder:
    """Builder for SIP2 response messages."""

    @staticmethod
    def login_response(ok: bool) -> SIP2Message:
        """
        Build Login Response (94).

        Format: 94<ok>
        """
        return SIP2Message(
            command=SIP2Command.LOGIN_RESPONSE,
            fixed_fields={"ok": "1" if ok else "0"},
        )

    @staticmethod
    def acs_status_response(
        online: bool = True,
        checkin_ok: bool = True,
        checkout_ok: bool = True,
        renewal_ok: bool = True,
        status_update_ok: bool = False,
        offline_ok: bool = False,
        acs_timeout: int = 999,
        retries: int = 3,
        protocol_version: str = "2.00",
        institution_id: str = "",
        library_name: str = "",
        supported_messages: str = "YYYYYYYYYYYYYY",
    ) -> SIP2Message:
        """
        Build ACS Status Response (98).

        Format: 98<online status><checkin ok><checkout ok><ACS renewal><status update ok><offline ok>
                <timeout><retries><date/time><protocol version>
        """
        fixed_fields = {
            "01_online_status": "Y" if online else "N",
            "02_checkin_ok": "Y" if checkin_ok else "N",
            "03_checkout_ok": "Y" if checkout_ok else "N",
            "04_acs_renewal_ok": "Y" if renewal_ok else "N",
            "05_status_update_ok": "Y" if status_update_ok else "N",
            "06_offline_ok": "Y" if offline_ok else "N",
            "07_timeout": f"{acs_timeout:03d}",
            "08_retries": f"{retries:03d}",
            "09_date_time": format_sip2_date(datetime.now()),
            "10_protocol_version": protocol_version,
        }

        variable_fields = {
            SIP2FieldID.INSTITUTION_ID.value: institution_id,
            SIP2FieldID.LIBRARY_NAME.value: library_name,
            "BX": supported_messages,  # Supported messages
        }

        return SIP2Message(
            command=SIP2Command.ACS_STATUS_RESPONSE,
            fixed_fields=fixed_fields,
            variable_fields=variable_fields,
        )

    @staticmethod
    def patron_status_response(
        patron_valid: bool = True,
        patron_status: str = "              ",  # 14 spaces = no problems
        language: str = "001",
        transaction_date: datetime | None = None,
        institution_id: str = "",
        patron_id: str = "",
        patron_name: str = "",
        valid_patron: bool = True,
        valid_patron_pwd: bool = True,
        fee_amount: str = "",
        screen_message: str = "",
        print_line: str = "",
    ) -> SIP2Message:
        """
        Build Patron Status Response (24).

        Format: 24<patron status><language><transaction date>AO<institution>|AA<patron>|AE<name>|

        Patron status is 14 characters:
        - charge privileges denied
        - renewal privileges denied
        - recall privileges denied
        - hold privileges denied
        - card reported lost
        - too many items charged
        - too many items overdue
        - too many renewals
        - too many claims of items returned
        - too many items lost
        - excessive outstanding fines
        - excessive outstanding fees
        - recall overdue
        - too many items billed
        """
        fixed_fields = {
            "01_patron_status": patron_status,
            "02_language": language,
            "03_transaction_date": format_sip2_date(transaction_date),
        }

        variable_fields = {
            SIP2FieldID.INSTITUTION_ID.value: institution_id,
            SIP2FieldID.PATRON_ID.value: patron_id,
            SIP2FieldID.PATRON_NAME.value: patron_name,
            SIP2FieldID.VALID_PATRON.value: "Y" if valid_patron else "N",
            SIP2FieldID.VALID_PATRON_PWD.value: "Y" if valid_patron_pwd else "N",
        }

        if fee_amount:
            variable_fields[SIP2FieldID.FEE_AMOUNT.value] = fee_amount

        if screen_message:
            variable_fields[SIP2FieldID.SCREEN_MESSAGE.value] = screen_message

        if print_line:
            variable_fields[SIP2FieldID.PRINT_LINE.value] = print_line

        return SIP2Message(
            command=SIP2Command.PATRON_STATUS_RESPONSE,
            fixed_fields=fixed_fields,
            variable_fields=variable_fields,
        )

    @staticmethod
    def checkout_response(
        ok: bool = True,
        renewal_ok: bool = True,
        magnetic_media: bool | None = None,
        desensitize: bool | None = None,
        transaction_date: datetime | None = None,
        institution_id: str = "",
        patron_id: str = "",
        item_id: str = "",
        title: str = "",
        due_date: datetime | None = None,
        screen_message: str = "",
        print_line: str = "",
    ) -> SIP2Message:
        """
        Build Checkout Response (12).

        Format: 12<ok><renewal ok><magnetic media><desensitize><transaction date>
        """
        fixed_fields = {
            "01_ok": "1" if ok else "0",
            "02_renewal_ok": "Y" if renewal_ok else "N",
            "03_magnetic_media": "Y" if magnetic_media else ("N" if magnetic_media is False else "U"),
            "04_desensitize": "Y" if desensitize else ("N" if desensitize is False else "U"),
            "05_transaction_date": format_sip2_date(transaction_date),
        }

        variable_fields = {
            SIP2FieldID.INSTITUTION_ID.value: institution_id,
            SIP2FieldID.PATRON_ID.value: patron_id,
            SIP2FieldID.ITEM_ID.value: item_id,
            SIP2FieldID.TITLE_ID.value: title,
        }

        if due_date:
            variable_fields[SIP2FieldID.DUE_DATE.value] = format_sip2_date(due_date)

        if screen_message:
            variable_fields[SIP2FieldID.SCREEN_MESSAGE.value] = screen_message

        if print_line:
            variable_fields[SIP2FieldID.PRINT_LINE.value] = print_line

        return SIP2Message(
            command=SIP2Command.CHECKOUT_RESPONSE,
            fixed_fields=fixed_fields,
            variable_fields=variable_fields,
        )

    @staticmethod
    def checkin_response(
        ok: bool = True,
        resensitize: bool = True,
        magnetic_media: bool | None = None,
        alert: bool = False,
        transaction_date: datetime | None = None,
        institution_id: str = "",
        item_id: str = "",
        permanent_location: str = "",
        title: str = "",
        sort_bin: str = "",
        patron_id: str = "",
        media_type: str = "",
        screen_message: str = "",
        print_line: str = "",
    ) -> SIP2Message:
        """
        Build Checkin Response (10).

        Format: 10<ok><resensitize><magnetic media><alert><transaction date>
        """
        fixed_fields = {
            "01_ok": "1" if ok else "0",
            "02_resensitize": "Y" if resensitize else "N",
            "03_magnetic_media": "Y" if magnetic_media else ("N" if magnetic_media is False else "U"),
            "04_alert": "Y" if alert else "N",
            "05_transaction_date": format_sip2_date(transaction_date),
        }

        variable_fields = {
            SIP2FieldID.INSTITUTION_ID.value: institution_id,
            SIP2FieldID.ITEM_ID.value: item_id,
            SIP2FieldID.PERMANENT_LOCATION.value: permanent_location,
            SIP2FieldID.TITLE_ID.value: title,
        }

        if sort_bin:
            variable_fields[SIP2FieldID.SORT_BIN.value] = sort_bin

        if patron_id:
            variable_fields[SIP2FieldID.PATRON_ID.value] = patron_id

        if media_type:
            variable_fields[SIP2FieldID.MEDIA_TYPE.value] = media_type

        if screen_message:
            variable_fields[SIP2FieldID.SCREEN_MESSAGE.value] = screen_message

        if print_line:
            variable_fields[SIP2FieldID.PRINT_LINE.value] = print_line

        return SIP2Message(
            command=SIP2Command.CHECKIN_RESPONSE,
            fixed_fields=fixed_fields,
            variable_fields=variable_fields,
        )

    @staticmethod
    def item_info_response(
        circulation_status: int = 3,  # 03 = available
        security_marker: int = 0,
        fee_type: int = 0,
        transaction_date: datetime | None = None,
        hold_queue_length: int = 0,
        due_date: datetime | None = None,
        recall_date: datetime | None = None,
        hold_pickup_date: datetime | None = None,
        item_id: str = "",
        title: str = "",
        owner: str = "",
        currency_type: str = "USD",
        fee_amount: str = "",
        media_type: str = "",
        permanent_location: str = "",
        current_location: str = "",
        item_properties: str = "",
        screen_message: str = "",
        print_line: str = "",
    ) -> SIP2Message:
        """
        Build Item Information Response (18).

        Format: 18<circulation status><security marker><fee type><transaction date>

        Circulation status codes:
        01 = other
        02 = on order
        03 = available
        04 = charged (checked out)
        05 = charged, not to be recalled
        06 = in process
        07 = recalled
        08 = waiting on hold shelf
        09 = waiting to be reshelved
        10 = in transit
        11 = claimed returned
        12 = lost
        13 = missing
        """
        fixed_fields = {
            "01_circulation_status": f"{circulation_status:02d}",
            "02_security_marker": f"{security_marker:02d}",
            "03_fee_type": f"{fee_type:02d}",
            "04_transaction_date": format_sip2_date(transaction_date),
        }

        variable_fields = {
            SIP2FieldID.ITEM_ID.value: item_id,
            SIP2FieldID.TITLE_ID.value: title,
        }

        if hold_queue_length > 0:
            variable_fields[SIP2FieldID.HOLD_QUEUE_LENGTH.value] = str(hold_queue_length)

        if due_date:
            variable_fields[SIP2FieldID.DUE_DATE.value] = format_sip2_date(due_date)

        if recall_date:
            variable_fields[SIP2FieldID.RECALL_DATE.value] = format_sip2_date(recall_date)

        if hold_pickup_date:
            variable_fields[SIP2FieldID.HOLD_PICKUP_DATE.value] = format_sip2_date(hold_pickup_date)

        if owner:
            variable_fields[SIP2FieldID.INSTITUTION_ID.value] = owner

        if fee_amount:
            variable_fields[SIP2FieldID.FEE_AMOUNT.value] = fee_amount
            variable_fields[SIP2FieldID.CURRENCY_TYPE.value] = currency_type

        if media_type:
            variable_fields[SIP2FieldID.MEDIA_TYPE.value] = media_type

        if permanent_location:
            variable_fields[SIP2FieldID.PERMANENT_LOCATION.value] = permanent_location

        if current_location:
            variable_fields[SIP2FieldID.CURRENT_LOCATION.value] = current_location

        if item_properties:
            variable_fields[SIP2FieldID.ITEM_PROPERTIES.value] = item_properties

        if screen_message:
            variable_fields[SIP2FieldID.SCREEN_MESSAGE.value] = screen_message

        if print_line:
            variable_fields[SIP2FieldID.PRINT_LINE.value] = print_line

        return SIP2Message(
            command=SIP2Command.ITEM_INFO_RESPONSE,
            fixed_fields=fixed_fields,
            variable_fields=variable_fields,
        )

    @staticmethod
    def renew_response(
        ok: bool = True,
        renewal_ok: bool = True,
        magnetic_media: bool | None = None,
        desensitize: bool | None = None,
        transaction_date: datetime | None = None,
        institution_id: str = "",
        patron_id: str = "",
        item_id: str = "",
        title: str = "",
        due_date: datetime | None = None,
        fee_type: str = "",
        fee_amount: str = "",
        screen_message: str = "",
        print_line: str = "",
    ) -> SIP2Message:
        """
        Build Renew Response (30).

        Format: 30<ok><renewal ok><magnetic media><desensitize><transaction date>
        """
        fixed_fields = {
            "01_ok": "1" if ok else "0",
            "02_renewal_ok": "Y" if renewal_ok else "N",
            "03_magnetic_media": "Y" if magnetic_media else ("N" if magnetic_media is False else "U"),
            "04_desensitize": "Y" if desensitize else ("N" if desensitize is False else "U"),
            "05_transaction_date": format_sip2_date(transaction_date),
        }

        variable_fields = {
            SIP2FieldID.INSTITUTION_ID.value: institution_id,
            SIP2FieldID.PATRON_ID.value: patron_id,
            SIP2FieldID.ITEM_ID.value: item_id,
            SIP2FieldID.TITLE_ID.value: title,
        }

        if due_date:
            variable_fields[SIP2FieldID.DUE_DATE.value] = format_sip2_date(due_date)

        if fee_type:
            variable_fields[SIP2FieldID.FEE_TYPE.value] = fee_type

        if fee_amount:
            variable_fields[SIP2FieldID.FEE_AMOUNT.value] = fee_amount

        if screen_message:
            variable_fields[SIP2FieldID.SCREEN_MESSAGE.value] = screen_message

        if print_line:
            variable_fields[SIP2FieldID.PRINT_LINE.value] = print_line

        return SIP2Message(
            command=SIP2Command.RENEW_RESPONSE,
            fixed_fields=fixed_fields,
            variable_fields=variable_fields,
        )

    @staticmethod
    def end_session_response(
        end_session: bool = True,
        transaction_date: datetime | None = None,
        institution_id: str = "",
        patron_id: str = "",
        screen_message: str = "",
    ) -> SIP2Message:
        """
        Build End Session Response (36).

        Format: 36<end session><transaction date>AO<institution>|AA<patron>|AF<screen message>|
        """
        fixed_fields = {
            "01_end_session": "Y" if end_session else "N",
            "02_transaction_date": format_sip2_date(transaction_date),
        }

        variable_fields = {
            SIP2FieldID.INSTITUTION_ID.value: institution_id,
            SIP2FieldID.PATRON_ID.value: patron_id,
        }

        if screen_message:
            variable_fields[SIP2FieldID.SCREEN_MESSAGE.value] = screen_message

        return SIP2Message(
            command=SIP2Command.END_SESSION_RESPONSE,
            fixed_fields=fixed_fields,
            variable_fields=variable_fields,
        )

    @staticmethod
    def fee_paid_response(
        payment_accepted: bool = True,
        transaction_date: datetime | None = None,
        institution_id: str = "",
        patron_id: str = "",
        transaction_id: str = "",
        screen_message: str = "",
    ) -> SIP2Message:
        """
        Build Fee Paid Response (38).

        Format: 38<payment accepted><transaction date>AO<institution>|AA<patron>|
        """
        fixed_fields = {
            "01_payment_accepted": "Y" if payment_accepted else "N",
            "02_transaction_date": format_sip2_date(transaction_date),
        }

        variable_fields = {
            SIP2FieldID.INSTITUTION_ID.value: institution_id,
            SIP2FieldID.PATRON_ID.value: patron_id,
        }

        if transaction_id:
            variable_fields[SIP2FieldID.TRANSACTION_ID.value] = transaction_id

        if screen_message:
            variable_fields[SIP2FieldID.SCREEN_MESSAGE.value] = screen_message

        return SIP2Message(
            command=SIP2Command.FEE_PAID_RESPONSE,
            fixed_fields=fixed_fields,
            variable_fields=variable_fields,
        )

    @staticmethod
    def hold_response(
        ok: bool = True,
        available: bool = False,
        transaction_date: datetime | None = None,
        expiration_date: datetime | None = None,
        queue_position: int = 0,
        pickup_location: str = "",
        institution_id: str = "",
        patron_id: str = "",
        item_id: str = "",
        title: str = "",
        screen_message: str = "",
    ) -> SIP2Message:
        """
        Build Hold Response (16).

        Format: 16<ok><available><transaction date><expiration date>
        """
        fixed_fields = {
            "01_ok": "1" if ok else "0",
            "02_available": "Y" if available else "N",
            "03_transaction_date": format_sip2_date(transaction_date),
        }

        variable_fields = {
            SIP2FieldID.INSTITUTION_ID.value: institution_id,
            SIP2FieldID.PATRON_ID.value: patron_id,
            SIP2FieldID.ITEM_ID.value: item_id,
            SIP2FieldID.TITLE_ID.value: title,
        }

        if expiration_date:
            variable_fields[SIP2FieldID.EXPIRATION_DATE.value] = format_sip2_date(expiration_date)

        if queue_position > 0:
            variable_fields[SIP2FieldID.HOLD_QUEUE_LENGTH.value] = str(queue_position)

        if pickup_location:
            variable_fields[SIP2FieldID.PICKUP_LOCATION.value] = pickup_location

        if screen_message:
            variable_fields[SIP2FieldID.SCREEN_MESSAGE.value] = screen_message

        return SIP2Message(
            command=SIP2Command.HOLD_RESPONSE,
            fixed_fields=fixed_fields,
            variable_fields=variable_fields,
        )

    @staticmethod
    def patron_enable_response(
        patron_status: str = "              ",
        language: str = "001",
        transaction_date: datetime | None = None,
        institution_id: str = "",
        patron_id: str = "",
        patron_name: str = "",
        valid_patron: bool = True,
        valid_patron_pwd: bool = True,
        screen_message: str = "",
    ) -> SIP2Message:
        """
        Build Patron Enable Response (26).

        Format: 26<patron status><language><transaction date>AO<institution>|AA<patron>|
        """
        fixed_fields = {
            "01_patron_status": patron_status,
            "02_language": language,
            "03_transaction_date": format_sip2_date(transaction_date),
        }

        variable_fields = {
            SIP2FieldID.INSTITUTION_ID.value: institution_id,
            SIP2FieldID.PATRON_ID.value: patron_id,
            SIP2FieldID.PATRON_NAME.value: patron_name,
            SIP2FieldID.VALID_PATRON.value: "Y" if valid_patron else "N",
            SIP2FieldID.VALID_PATRON_PWD.value: "Y" if valid_patron_pwd else "N",
        }

        if screen_message:
            variable_fields[SIP2FieldID.SCREEN_MESSAGE.value] = screen_message

        return SIP2Message(
            command=SIP2Command.PATRON_ENABLE_RESPONSE,
            fixed_fields=fixed_fields,
            variable_fields=variable_fields,
        )

    @staticmethod
    def item_status_update_response(
        item_properties_ok: bool = True,
        transaction_date: datetime | None = None,
        item_id: str = "",
        title: str = "",
        item_properties: str = "",
        screen_message: str = "",
    ) -> SIP2Message:
        """
        Build Item Status Update Response (20).

        Format: 20<item properties ok><transaction date>AB<item>|
        """
        fixed_fields = {
            "01_item_properties_ok": "1" if item_properties_ok else "0",
            "02_transaction_date": format_sip2_date(transaction_date),
        }

        variable_fields = {
            SIP2FieldID.ITEM_ID.value: item_id,
            SIP2FieldID.TITLE_ID.value: title,
        }

        if item_properties:
            variable_fields[SIP2FieldID.ITEM_PROPERTIES.value] = item_properties

        if screen_message:
            variable_fields[SIP2FieldID.SCREEN_MESSAGE.value] = screen_message

        return SIP2Message(
            command=SIP2Command.ITEM_STATUS_UPDATE_RESPONSE,
            fixed_fields=fixed_fields,
            variable_fields=variable_fields,
        )

    @staticmethod
    def renew_all_response(
        ok: bool = True,
        renewed_count: int = 0,
        unrenewed_count: int = 0,
        transaction_date: datetime | None = None,
        institution_id: str = "",
        renewed_items: list[str] | None = None,
        unrenewed_items: list[str] | None = None,
        screen_message: str = "",
    ) -> SIP2Message:
        """
        Build Renew All Response (66).

        Format: 66<ok><renewed count><unrenewed count><transaction date>
        """
        fixed_fields = {
            "01_ok": "1" if ok else "0",
            "02_renewed_count": f"{renewed_count:04d}",
            "03_unrenewed_count": f"{unrenewed_count:04d}",
            "04_transaction_date": format_sip2_date(transaction_date),
        }

        variable_fields = {
            SIP2FieldID.INSTITUTION_ID.value: institution_id,
        }

        # Add renewed item list
        if renewed_items:
            for item_id in renewed_items:
                # BM = renewed items (each as separate field)
                variable_fields[f"BM{item_id}"] = ""

        # Add unrenewed item list
        if unrenewed_items:
            for item_id in unrenewed_items:
                # BN = unrenewed items
                variable_fields[f"BN{item_id}"] = ""

        if screen_message:
            variable_fields[SIP2FieldID.SCREEN_MESSAGE.value] = screen_message

        return SIP2Message(
            command=SIP2Command.RENEW_ALL_RESPONSE,
            fixed_fields=fixed_fields,
            variable_fields=variable_fields,
        )

    @staticmethod
    def patron_info_response(
        patron_status: str = "              ",
        language: str = "001",
        transaction_date: datetime | None = None,
        hold_items_count: int = 0,
        overdue_items_count: int = 0,
        charged_items_count: int = 0,
        fine_items_count: int = 0,
        recall_items_count: int = 0,
        unavailable_holds_count: int = 0,
        institution_id: str = "",
        patron_id: str = "",
        patron_name: str = "",
        hold_items: list[str] | None = None,
        overdue_items: list[str] | None = None,
        charged_items: list[str] | None = None,
        fine_items: list[str] | None = None,
        home_address: str = "",
        email: str = "",
        home_phone: str = "",
        fee_amount: str = "",
        valid_patron: bool = True,
        valid_patron_pwd: bool = True,
        currency_type: str = "USD",
        screen_message: str = "",
    ) -> SIP2Message:
        """
        Build Patron Information Response (64).

        Format: 64<patron status><language><transaction date><hold count><overdue count>
                <charged count><fine count><recall count><unavail holds count>
        """
        fixed_fields = {
            "01_patron_status": patron_status,
            "02_language": language,
            "03_transaction_date": format_sip2_date(transaction_date),
            "04_hold_items_count": f"{hold_items_count:04d}",
            "05_overdue_items_count": f"{overdue_items_count:04d}",
            "06_charged_items_count": f"{charged_items_count:04d}",
            "07_fine_items_count": f"{fine_items_count:04d}",
            "08_recall_items_count": f"{recall_items_count:04d}",
            "09_unavailable_holds_count": f"{unavailable_holds_count:04d}",
        }

        variable_fields = {
            SIP2FieldID.INSTITUTION_ID.value: institution_id,
            SIP2FieldID.PATRON_ID.value: patron_id,
            SIP2FieldID.PATRON_NAME.value: patron_name,
            SIP2FieldID.VALID_PATRON.value: "Y" if valid_patron else "N",
            SIP2FieldID.VALID_PATRON_PWD.value: "Y" if valid_patron_pwd else "N",
        }

        if home_address:
            variable_fields[SIP2FieldID.HOME_ADDRESS.value] = home_address
        if email:
            variable_fields[SIP2FieldID.EMAIL.value] = email
        if home_phone:
            variable_fields[SIP2FieldID.HOME_PHONE.value] = home_phone

        if fee_amount:
            variable_fields[SIP2FieldID.FEE_AMOUNT.value] = fee_amount
            variable_fields[SIP2FieldID.CURRENCY_TYPE.value] = currency_type

        # Item lists (each item as separate field with same code)
        if hold_items:
            for item in hold_items:
                variable_fields[f"AS{item}"] = ""
        if overdue_items:
            for item in overdue_items:
                variable_fields[f"AT{item}"] = ""
        if charged_items:
            for item in charged_items:
                variable_fields[f"AU{item}"] = ""
        if fine_items:
            for item in fine_items:
                variable_fields[f"AV{item}"] = ""

        if screen_message:
            variable_fields[SIP2FieldID.SCREEN_MESSAGE.value] = screen_message

        return SIP2Message(
            command=SIP2Command.PATRON_INFO_RESPONSE,
            fixed_fields=fixed_fields,
            variable_fields=variable_fields,
        )
