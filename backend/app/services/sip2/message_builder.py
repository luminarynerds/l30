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
