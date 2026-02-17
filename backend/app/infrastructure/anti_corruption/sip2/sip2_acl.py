"""
SIP2 Protocol Anti-Corruption Layer

Translates between the SIP2 self-checkout kiosk protocol and our
domain model. SIP2 uses fixed-field message formats with 2-digit
command codes - this layer shields the domain from those details.

SIP2 message flow (simplified):
  SC (self-checkout) → ACS (automated circulation system)
  - 11 Checkout Request → 12 Checkout Response
  - 09 Checkin Request → 10 Checkin Response
  - 63 Patron Info Request → 64 Patron Info Response
  - 17 Item Info Request → 18 Item Info Response

Our domain only deals with Loan and HoldRequest aggregates.
This ACL handles the protocol translation.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any

logger = logging.getLogger(__name__)


# --- Domain-side DTOs (what our domain sees) ---


@dataclass
class SIP2CheckoutRequest:
    """Domain-friendly representation of a SIP2 checkout request."""

    patron_barcode: str
    item_barcode: str
    terminal_id: str
    institution_id: str
    no_block: bool = False  # SIP2 'no block' flag for offline mode


@dataclass
class SIP2CheckoutResponse:
    """Domain-friendly response to send back to the SIP2 terminal."""

    success: bool
    patron_id: str = ""
    item_title: str = ""
    due_date: str = ""
    error_message: str = ""
    renewal: bool = False
    magnetic_media: bool = False
    desensitize: bool = True


@dataclass
class SIP2CheckinRequest:
    """Domain-friendly checkin from SIP2."""

    item_barcode: str
    terminal_id: str
    institution_id: str
    return_date: str = ""
    current_location: str = ""


@dataclass
class SIP2CheckinResponse:
    """Domain-friendly checkin response."""

    success: bool
    alert: bool = False  # Sound alarm (e.g., hold triggered)
    item_title: str = ""
    permanent_location: str = ""
    destination: str = ""  # Where to route the item
    hold_patron_name: str = ""
    error_message: str = ""


@dataclass
class SIP2PatronInfo:
    """Domain-friendly patron status for SIP2 terminals."""

    patron_id: str
    name: str
    valid: bool
    charged_items_count: int = 0
    fine_items_count: int = 0
    hold_items_count: int = 0
    overdue_items_count: int = 0
    fee_amount_cents: int = 0
    charge_privileges_denied: bool = False
    renewal_privileges_denied: bool = False
    recall_privileges_denied: bool = False
    hold_privileges_denied: bool = False
    too_many_items_charged: bool = False
    too_many_items_overdue: bool = False
    too_many_renewals: bool = False
    too_many_claims_returned: bool = False
    too_many_items_lost: bool = False
    excessive_fines: bool = False


class SIP2AntiCorruptionLayer:
    """
    Translates between SIP2 protocol messages and domain operations.

    Inbound: SIP2 raw messages → domain DTOs → domain commands
    Outbound: domain results → domain DTOs → SIP2 response messages
    """

    # SIP2 command codes
    CHECKOUT_REQUEST = "11"
    CHECKOUT_RESPONSE = "12"
    CHECKIN_REQUEST = "09"
    CHECKIN_RESPONSE = "10"
    PATRON_INFO_REQUEST = "63"
    PATRON_INFO_RESPONSE = "64"
    ITEM_INFO_REQUEST = "17"
    ITEM_INFO_RESPONSE = "18"

    # SIP2 date format
    DATE_FORMAT = "%Y%m%d    %H%M%S"

    def parse_checkout_request(self, raw_message: str) -> SIP2CheckoutRequest:
        """
        Parse a SIP2 checkout request (command 11) into a domain DTO.

        SIP2 format: 11<no_block><transaction_date><expiry_date>
                     AO<institution>|AA<patron>|AB<item>|AC<terminal_password>|
        """
        fields = self._parse_variable_fields(raw_message)
        fixed_part = raw_message[:2 + 1 + 18]  # command + no_block + date

        return SIP2CheckoutRequest(
            patron_barcode=fields.get("AA", ""),
            item_barcode=fields.get("AB", ""),
            terminal_id=fields.get("AP", ""),
            institution_id=fields.get("AO", ""),
            no_block=raw_message[2:3] == "Y",
        )

    def build_checkout_response(self, response: SIP2CheckoutResponse) -> str:
        """
        Build a SIP2 checkout response (command 12) from domain result.

        SIP2 format: 12<ok><renewal_ok><magnetic_media><desensitize><date>
                     AO<institution>|AA<patron>|AB<item>|AH<due_date>|
        """
        ok = "1" if response.success else "0"
        renewal = "Y" if response.renewal else "N"
        magnetic = "Y" if response.magnetic_media else "N"
        desensitize = "Y" if response.desensitize else "U"
        now = datetime.now(timezone.utc).strftime(self.DATE_FORMAT)

        msg = f"12{ok}{renewal}{magnetic}{desensitize}{now}"
        msg += f"AA{response.patron_id}|"
        if response.item_title:
            msg += f"AJ{response.item_title}|"
        if response.due_date:
            msg += f"AH{response.due_date}|"
        if response.error_message:
            msg += f"AF{response.error_message}|"
        return msg

    def parse_checkin_request(self, raw_message: str) -> SIP2CheckinRequest:
        """Parse a SIP2 checkin request (command 09) into a domain DTO."""
        fields = self._parse_variable_fields(raw_message)
        return SIP2CheckinRequest(
            item_barcode=fields.get("AB", ""),
            terminal_id=fields.get("AP", ""),
            institution_id=fields.get("AO", ""),
            return_date=fields.get("", ""),
            current_location=fields.get("AP", ""),
        )

    def build_checkin_response(self, response: SIP2CheckinResponse) -> str:
        """Build a SIP2 checkin response (command 10) from domain result."""
        ok = "1" if response.success else "0"
        resensitize = "Y"
        magnetic = "N"
        alert = "Y" if response.alert else "N"
        now = datetime.now(timezone.utc).strftime(self.DATE_FORMAT)

        msg = f"10{ok}{resensitize}{magnetic}{alert}{now}"
        if response.item_title:
            msg += f"AJ{response.item_title}|"
        if response.permanent_location:
            msg += f"AQ{response.permanent_location}|"
        if response.destination:
            msg += f"CT{response.destination}|"
        if response.hold_patron_name:
            msg += f"CY{response.hold_patron_name}|"
        if response.error_message:
            msg += f"AF{response.error_message}|"
        return msg

    def build_patron_info_response(self, info: SIP2PatronInfo) -> str:
        """Build a SIP2 patron info response (command 64)."""
        # Build 14-character patron status flags
        flags = ""
        flags += "Y" if info.charge_privileges_denied else " "
        flags += "Y" if info.renewal_privileges_denied else " "
        flags += "Y" if info.recall_privileges_denied else " "
        flags += "Y" if info.hold_privileges_denied else " "
        flags += "Y" if info.too_many_items_charged else " "
        flags += "Y" if info.too_many_items_overdue else " "
        flags += "Y" if info.too_many_renewals else " "
        flags += "Y" if info.too_many_claims_returned else " "
        flags += "Y" if info.too_many_items_lost else " "
        flags += "Y" if info.excessive_fines else " "
        flags += " " * 4  # Reserved flags

        now = datetime.now(timezone.utc).strftime(self.DATE_FORMAT)
        msg = f"64{flags}000{now}"
        msg += f"AA{info.patron_id}|"
        msg += f"AE{info.name}|"
        msg += f"BV{info.fee_amount_cents / 100:.2f}|"
        msg += f"BL{'Y' if info.valid else 'N'}|"
        return msg

    def _parse_variable_fields(self, raw_message: str) -> dict[str, str]:
        """Parse SIP2 variable-length fields (AX=value|BX=value|...)."""
        fields: dict[str, str] = {}
        # Find the start of variable fields (after fixed fields, first |)
        parts = raw_message.split("|")
        for part in parts:
            if len(part) >= 2:
                field_id = part[:2]
                value = part[2:]
                fields[field_id] = value
        return fields
