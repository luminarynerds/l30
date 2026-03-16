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
