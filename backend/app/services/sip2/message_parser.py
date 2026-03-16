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
from .message_core import SIP2Message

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


