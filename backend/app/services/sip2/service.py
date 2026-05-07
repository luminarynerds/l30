# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
SIP2 Service

Handles SIP2 protocol business logic for self-checkout kiosk integration.
Integrates with existing circulation services for checkout, checkin, and renewal operations.
"""

import hashlib
import secrets
from datetime import datetime, timezone
from decimal import Decimal
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.config import get_settings
from ...core.logging import get_logger
from ...models.catalog import CatalogItem, ItemStatus
from ...models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ...models.fine import Fine, FineStatus
from ...models.sip2 import SIP2CommandType, SIP2Transaction
from ...models.user import PatronStatus, User
from ..checkout_service import create_checkout, renew_checkout, return_checkout, send_pending_hold_notification
from ..fine_service import get_user_fines_summary
from .messages import (
    SIP2Command,
    SIP2FieldID,
    SIP2Message,
    SIP2Parser,
    SIP2ResponseBuilder,
    format_sip2_date,
    verify_checksum,
)

# Lazy import to avoid circular dependency
_place_hold = None


def _get_place_hold():
    global _place_hold
    if _place_hold is None:
        from ..unified_circulation_service import place_hold
        _place_hold = place_hold
    return _place_hold

logger = get_logger(__name__)
settings = get_settings()


class SIP2FieldMapping:
    """
    Maps SIP2 fields to internal data model fields.

    This class provides configuration for how SIP2 protocol fields
    correspond to the library system's data model.
    """

    # Patron field mappings
    PATRON_ID_FIELD = "library_card"  # Use library_card as SIP2 patron ID
    PATRON_NAME_FORMAT = "{last_name}, {first_name}"

    # Item field mappings
    ITEM_ID_FIELD = "id"  # Use item ID or barcode
    ITEM_TITLE_FIELD = "title"

    # Status mappings
    ITEM_STATUS_TO_SIP2 = {
        ItemStatus.available: 3,  # Available
        ItemStatus.checked_out: 4,  # Charged
        ItemStatus.on_hold: 8,  # Waiting on hold shelf
        ItemStatus.in_transit: 10,  # In transit
        ItemStatus.lost: 12,  # Lost
        ItemStatus.damaged: 1,  # Other
        ItemStatus.damaged_withdrawn: 1,  # Other
        ItemStatus.claims_returned: 9,  # Returned
        ItemStatus.lost_by_patron: 12,  # Lost
        ItemStatus.lost_in_transit: 12,  # Lost
        ItemStatus.damaged_repairable: 6,  # In process
        ItemStatus.in_mending: 6,  # In process
    }

    # Media type mappings
    ITEM_TYPE_TO_MEDIA = {
        "book": "001",  # Book
        "audiobook": "006",  # Audio
        "dvd": "005",  # Video tape
        "cd": "006",  # Audio
        "magazine": "002",  # Magazine
        "ebook": "001",  # Book (electronic)
        "other": "000",  # Other
    }


class SIP2Session:
    """Represents an authenticated SIP2 terminal session."""

    def __init__(
        self,
        session_id: str,
        terminal_id: str,
        institution_id: str,
        authenticated: bool = False,
    ):
        self.session_id = session_id
        self.terminal_id = terminal_id
        self.institution_id = institution_id
        self.authenticated = authenticated
        self.created_at = datetime.now(timezone.utc)
        self.last_activity = datetime.now(timezone.utc)
        self.transaction_count = 0

    def update_activity(self) -> None:
        """Update last activity timestamp."""
        self.last_activity = datetime.now(timezone.utc)
        self.transaction_count += 1


class SIP2Service:
    """
    SIP2 protocol service for self-checkout kiosk integration.

    Handles:
    - Terminal authentication (Login 93/94)
    - Patron validation (Patron Status 23/24)
    - Checkout operations (11/12)
    - Checkin operations (09/10)
    - Renewal operations (29/30)
    - Item information queries (17/18)
    - Transaction logging
    """

    def __init__(self):
        """Initialize SIP2 service."""
        self.sessions: dict[str, SIP2Session] = {}
        self.field_mapping = SIP2FieldMapping()
        self.logger = logger

        # Configuration from settings
        self._institution_id = getattr(settings, "sip2_institution_id", "LSC")
        self._library_name = getattr(settings, "sip2_library_name", "My Library")
        self._terminal_password = getattr(settings, "sip2_terminal_password", "")
        self._require_checksum = getattr(settings, "sip2_require_checksum", True)
        self._require_login = getattr(settings, "sip2_require_login", True)

    async def handle_message(
        self,
        raw_message: str,
        session: SIP2Session,
        db: AsyncSession,
    ) -> str:
        """
        Process an incoming SIP2 message and return the response.

        Args:
            raw_message: Raw SIP2 message from terminal
            session: Current SIP2 session
            db: Database session

        Returns:
            SIP2 response message string
        """
        request_id = secrets.token_hex(8)
        start_time = datetime.now(timezone.utc)

        try:
            # Verify checksum if required
            if self._require_checksum and not verify_checksum(raw_message):
                self.logger.warning(
                    "SIP2 checksum verification failed",
                    extra={
                        "request_id": request_id,
                        "session_id": session.session_id,
                        "message_preview": raw_message[:50],
                    },
                )
                return self._error_response("Checksum verification failed")

            # Parse message
            message = SIP2Parser.parse(raw_message)

            # Extract IDs for logging
            patron_id = message.variable_fields.get(SIP2FieldID.PATRON_ID.value)
            item_id = message.variable_fields.get(SIP2FieldID.ITEM_ID.value)

            self.logger.info(
                "SIP2 message received",
                extra={
                    "request_id": request_id,
                    "session_id": session.session_id,
                    "command": message.command.name,
                    "institution": message.variable_fields.get(SIP2FieldID.INSTITUTION_ID.value, ""),
                },
            )

            # Check authentication for protected commands
            if self._require_login and not session.authenticated:
                if message.command not in [
                    SIP2Command.LOGIN_REQUEST,
                    SIP2Command.SC_STATUS_REQUEST,
                ]:
                    self.logger.warning(
                        "SIP2 unauthenticated access attempt",
                        extra={
                            "request_id": request_id,
                            "session_id": session.session_id,
                            "command": message.command.name,
                        },
                    )
                    return self._error_response("Authentication required")

            # Route to handler
            handler = self._get_handler(message.command)
            if handler:
                response = await handler(message, session, db, request_id)
                session.update_activity()

                # Determine success from response
                response_str = response.to_sip2()
                success = self._is_successful_response(response)

                # Log transaction to database
                await self._log_transaction(
                    db=db,
                    session=session,
                    command=message.command,
                    request=raw_message,
                    response=response_str,
                    request_id=request_id,
                    success=success,
                    patron_id=patron_id,
                    item_id=item_id,
                    start_time=start_time,
                )

                return response_str
            else:
                self.logger.warning(
                    "SIP2 unhandled command",
                    extra={
                        "request_id": request_id,
                        "command": message.command.name,
                    },
                )
                return self._error_response(f"Unsupported command: {message.command}")

        except ValueError as e:
            self.logger.error(
                "SIP2 parse error",
                extra={
                    "request_id": request_id,
                    "error": str(e),
                    "message_preview": raw_message[:100],
                },
            )
            return self._error_response(f"Parse error: {str(e)}")

        except Exception as e:
            self.logger.error(
                "SIP2 handler error",
                extra={
                    "request_id": request_id,
                    "error": str(e),
                },
                exc_info=True,
            )
            return self._error_response("Internal error")

    def _get_handler(self, command: SIP2Command):
        """Get handler method for a SIP2 command."""
        handlers = {
            SIP2Command.LOGIN_REQUEST: self._handle_login,
            SIP2Command.SC_STATUS_REQUEST: self._handle_sc_status,
            SIP2Command.PATRON_STATUS_REQUEST: self._handle_patron_status,
            SIP2Command.PATRON_INFO_REQUEST: self._handle_patron_info,
            SIP2Command.CHECKOUT_REQUEST: self._handle_checkout,
            SIP2Command.CHECKIN_REQUEST: self._handle_checkin,
            SIP2Command.ITEM_INFO_REQUEST: self._handle_item_info,
            SIP2Command.RENEW_REQUEST: self._handle_renew,
            SIP2Command.END_PATRON_SESSION: self._handle_end_session,
            SIP2Command.FEE_PAID: self._handle_fee_paid,
            SIP2Command.HOLD_REQUEST: self._handle_hold,
            SIP2Command.BLOCK_PATRON_REQUEST: self._handle_block_patron,
            SIP2Command.PATRON_ENABLE: self._handle_patron_enable,
            SIP2Command.ITEM_STATUS_UPDATE: self._handle_item_status_update,
            SIP2Command.RENEW_ALL_REQUEST: self._handle_renew_all,
        }
        return handlers.get(command)

    def _is_successful_response(self, response: SIP2Message) -> bool:
        """
        Determine if a SIP2 response indicates success.

        Checks the 'ok' fixed field for response types that have it.
        """
        # Commands with OK field in position 01
        if response.command in [
            SIP2Command.LOGIN_RESPONSE,
            SIP2Command.CHECKOUT_RESPONSE,
            SIP2Command.CHECKIN_RESPONSE,
            SIP2Command.RENEW_RESPONSE,
        ]:
            ok_value = response.fixed_fields.get("01_ok") or response.fixed_fields.get("ok")
            return ok_value == "1"

        # ACS Status is always considered successful if returned
        if response.command == SIP2Command.ACS_STATUS_RESPONSE:
            return True

        # Patron status - check if valid patron
        if response.command == SIP2Command.PATRON_STATUS_RESPONSE:
            valid_patron = response.variable_fields.get(SIP2FieldID.VALID_PATRON.value)
            return valid_patron == "Y"

        # Item info - consider successful if item found (status != 01)
        if response.command == SIP2Command.ITEM_INFO_RESPONSE:
            status = response.fixed_fields.get("01_circulation_status")
            return status != "01"  # 01 = unknown/error

        # Default to true for other responses
        return True

    def _error_response(self, message: str) -> str:
        """Generate a generic error response."""
        # SIP2 doesn't have a standard error response, so we use ACS status
        response = SIP2ResponseBuilder.acs_status_response(
            online=True,
            checkin_ok=False,
            checkout_ok=False,
            institution_id=self._institution_id,
            library_name=self._library_name,
        )
        response.variable_fields[SIP2FieldID.SCREEN_MESSAGE.value] = message
        return response.to_sip2()

    # Handler methods

    async def _handle_login(
        self,
        message: SIP2Message,
        session: SIP2Session,
        db: AsyncSession,
        request_id: str,
    ) -> SIP2Message:
        """
        Handle Login Request (93).

        Authenticates the SIP2 terminal.
        """
        login_user_id = message.variable_fields.get(SIP2FieldID.LOGIN_USER_ID.value, "")
        login_password = message.variable_fields.get(SIP2FieldID.LOGIN_PWD.value, "")

        # Validate terminal credentials
        # In production, these would be stored in the database
        valid = self._validate_terminal_credentials(login_user_id, login_password)

        if valid:
            session.authenticated = True
            session.terminal_id = login_user_id
            self.logger.info(
                "SIP2 terminal authenticated",
                extra={
                    "request_id": request_id,
                    "terminal_id": login_user_id,
                    "session_id": session.session_id,
                },
            )
        else:
            self.logger.warning(
                "SIP2 terminal authentication failed",
                extra={
                    "request_id": request_id,
                    "terminal_id": login_user_id,
                },
            )

        return SIP2ResponseBuilder.login_response(ok=valid)

    def _validate_terminal_credentials(self, user_id: str, password: str) -> bool:
        """Validate SIP2 terminal credentials."""
        if not self._terminal_password:
            logger.warning(
                "SIP2 terminal password not configured — accepting all connections. "
                "Set SIP2_TERMINAL_PASSWORD to secure terminal access."
            )
            return True

        return password == self._terminal_password

    async def _handle_sc_status(
        self,
        message: SIP2Message,
        session: SIP2Session,
        db: AsyncSession,
        request_id: str,
    ) -> SIP2Message:
        """
        Handle SC Status Request (99).

        Returns ACS capabilities and status.
        """
        return SIP2ResponseBuilder.acs_status_response(
            online=True,
            checkin_ok=True,
            checkout_ok=True,
            renewal_ok=True,
            status_update_ok=False,
            offline_ok=False,
            institution_id=self._institution_id,
            library_name=self._library_name,
            # Supported messages: patron status, checkout, checkin, etc.
            supported_messages="YNYYYYYNNYNNN",
        )

    async def _handle_patron_status(
        self,
        message: SIP2Message,
        session: SIP2Session,
        db: AsyncSession,
        request_id: str,
    ) -> SIP2Message:
        """
        Handle Patron Status Request (23).

        Returns patron status including blocks, fines, and validation.
        """
        patron_id = message.variable_fields.get(SIP2FieldID.PATRON_ID.value, "")
        patron_pwd = message.variable_fields.get(SIP2FieldID.PATRON_PWD.value, "")

        # Look up patron
        patron = await self._get_patron(db, patron_id)

        if not patron:
            self.logger.info(
                "SIP2 patron not found",
                extra={
                    "request_id": request_id,
                    "patron_id": patron_id,
                },
            )
            return SIP2ResponseBuilder.patron_status_response(
                patron_valid=False,
                patron_status="Y             ",  # Charge privileges denied
                institution_id=self._institution_id,
                patron_id=patron_id,
                patron_name="",
                valid_patron=False,
                valid_patron_pwd=False,
                screen_message="Patron not found",
            )

        # Validate patron password if provided
        valid_pwd = True
        if patron_pwd:
            valid_pwd = await self._validate_patron_password(patron, patron_pwd, db)

        # Build patron status (14 characters)
        status = self._build_patron_status(patron)

        # Get fine balance
        fee_amount = ""
        try:
            fines_summary = await get_user_fines_summary(patron.id, db)
            balance = fines_summary.get("total_balance", 0)
            if balance > 0:
                fee_amount = f"{balance:.2f}"
        except Exception as e:
            logger.warning("Failed to retrieve patron fines summary for SIP2 response: %s", e)
            pass

        patron_name = self.field_mapping.PATRON_NAME_FORMAT.format(
            first_name=patron.first_name,
            last_name=patron.last_name,
        )

        self.logger.info(
            "SIP2 patron status returned",
            extra={
                "request_id": request_id,
                "patron_id": patron_id,
                "valid_patron": True,
                "valid_pwd": valid_pwd,
            },
        )

        return SIP2ResponseBuilder.patron_status_response(
            patron_valid=True,
            patron_status=status,
            institution_id=self._institution_id,
            patron_id=patron_id,
            patron_name=patron_name,
            valid_patron=True,
            valid_patron_pwd=valid_pwd,
            fee_amount=fee_amount,
        )

    async def _handle_patron_info(
        self,
        message: SIP2Message,
        session: SIP2Session,
        db: AsyncSession,
        request_id: str,
    ) -> SIP2Message:
        """
        Handle Patron Information Request (63).

        Returns detailed patron information including item lists.
        The 10-char summary field indicates which list(s) the SC wants:
        Position 0: hold items, 1: overdue items, 2: charged items,
        3: fine items, 4: recall items, 5: unavailable hold items
        """
        patron_id = message.variable_fields.get(SIP2FieldID.PATRON_ID.value, "")
        patron_pwd = message.variable_fields.get(SIP2FieldID.PATRON_PWD.value, "")
        summary = message.fixed_fields.get("summary", "          ")

        patron = await self._get_patron(db, patron_id)

        if not patron:
            return SIP2ResponseBuilder.patron_info_response(
                patron_status="Y             ",
                institution_id=self._institution_id,
                patron_id=patron_id,
                patron_name="",
                valid_patron=False,
                valid_patron_pwd=False,
                screen_message="Patron not found",
            )

        valid_pwd = True
        if patron_pwd:
            valid_pwd = await self._validate_patron_password(patron, patron_pwd, db)

        status = self._build_patron_status(patron)
        patron_name = self.field_mapping.PATRON_NAME_FORMAT.format(
            first_name=patron.first_name,
            last_name=patron.last_name,
        )

        # Get counts
        hold_result = await db.execute(
            select(Hold).where(
                Hold.user_id == patron.id,
                Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
            )
        )
        holds = hold_result.scalars().all()

        overdue_result = await db.execute(
            select(Checkout).where(
                Checkout.user_id == patron.id,
                Checkout.status == CheckoutStatus.overdue,
            )
        )
        overdue_checkouts = overdue_result.scalars().all()

        charged_result = await db.execute(
            select(Checkout).where(
                Checkout.user_id == patron.id,
                Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
            )
        )
        charged_checkouts = charged_result.scalars().all()

        # Get fine info
        fee_amount = ""
        fine_items_count = 0
        try:
            fines_summary = await get_user_fines_summary(patron.id, db)
            balance = fines_summary.get("total_balance", 0)
            fine_items_count = fines_summary.get("unpaid_count", 0)
            if balance > 0:
                fee_amount = f"{balance:.2f}"
        except Exception as e:
            logger.warning("Failed to get fines for SIP2 patron info: %s", e)

        # Build item lists based on summary field request
        hold_items = None
        overdue_items = None
        charged_items = None

        if len(summary) > 0 and summary[0] == "Y":
            hold_items = [str(h.item_id) for h in holds if h.item_id]
        if len(summary) > 1 and summary[1] == "Y":
            overdue_items = [str(c.item_id or c.item_copy_id or "") for c in overdue_checkouts]
        if len(summary) > 2 and summary[2] == "Y":
            charged_items = [str(c.item_id or c.item_copy_id or "") for c in charged_checkouts]

        return SIP2ResponseBuilder.patron_info_response(
            patron_status=status,
            institution_id=self._institution_id,
            patron_id=patron_id,
            patron_name=patron_name,
            hold_items_count=len(holds),
            overdue_items_count=len(overdue_checkouts),
            charged_items_count=len(charged_checkouts),
            fine_items_count=fine_items_count,
            hold_items=hold_items,
            overdue_items=overdue_items,
            charged_items=charged_items,
            fee_amount=fee_amount,
            home_address=patron.address or "" if hasattr(patron, "address") else "",
            email=patron.email or "",
            home_phone=patron.phone or "" if hasattr(patron, "phone") else "",
            valid_patron=True,
            valid_patron_pwd=valid_pwd,
        )

    async def _handle_checkout(
        self,
        message: SIP2Message,
        session: SIP2Session,
        db: AsyncSession,
        request_id: str,
    ) -> SIP2Message:
        """
        Handle Checkout Request (11).

        Process item checkout for a patron.
        """
        patron_id = message.variable_fields.get(SIP2FieldID.PATRON_ID.value, "")
        item_id = message.variable_fields.get(SIP2FieldID.ITEM_ID.value, "")

        # Look up patron
        patron = await self._get_patron(db, patron_id)
        if not patron:
            self.logger.warning(
                "SIP2 checkout failed - patron not found",
                extra={
                    "request_id": request_id,
                    "patron_id": patron_id,
                    "item_id": item_id,
                },
            )
            return SIP2ResponseBuilder.checkout_response(
                ok=False,
                institution_id=self._institution_id,
                patron_id=patron_id,
                item_id=item_id,
                screen_message="Patron not found",
            )

        # Look up item
        item = await self._get_item(db, item_id)
        if not item:
            self.logger.warning(
                "SIP2 checkout failed - item not found",
                extra={
                    "request_id": request_id,
                    "patron_id": patron_id,
                    "item_id": item_id,
                },
            )
            return SIP2ResponseBuilder.checkout_response(
                ok=False,
                institution_id=self._institution_id,
                patron_id=patron_id,
                item_id=item_id,
                screen_message="Item not found",
            )

        # Attempt checkout using existing service
        try:
            checkout_result = await create_checkout(patron, item.id, db)
            checkout = checkout_result.checkout
            await db.commit()
            await checkout_result.release_lock()

            self.logger.info(
                "SIP2 checkout successful",
                extra={
                    "request_id": request_id,
                    "patron_id": patron_id,
                    "item_id": item_id,
                    "checkout_id": checkout.id,
                    "due_date": checkout.due_date.isoformat(),
                },
            )

            return SIP2ResponseBuilder.checkout_response(
                ok=True,
                renewal_ok=True,
                institution_id=self._institution_id,
                patron_id=patron_id,
                item_id=item_id,
                title=item.title or "",
                due_date=checkout.due_date,
            )

        except Exception as e:
            await db.rollback()
            error_message = str(e)

            # Extract user-friendly message from HTTPException
            if hasattr(e, "detail"):
                error_message = e.detail

            self.logger.warning(
                "SIP2 checkout failed",
                extra={
                    "request_id": request_id,
                    "patron_id": patron_id,
                    "item_id": item_id,
                    "error": error_message,
                },
            )

            return SIP2ResponseBuilder.checkout_response(
                ok=False,
                institution_id=self._institution_id,
                patron_id=patron_id,
                item_id=item_id,
                title=item.title or "",
                screen_message=error_message[:255],
            )

    async def _handle_checkin(
        self,
        message: SIP2Message,
        session: SIP2Session,
        db: AsyncSession,
        request_id: str,
    ) -> SIP2Message:
        """
        Handle Checkin Request (09).

        Process item return.
        """
        item_id = message.variable_fields.get(SIP2FieldID.ITEM_ID.value, "")
        message.variable_fields.get(SIP2FieldID.CURRENT_LOCATION.value, "")

        # Look up item
        item = await self._get_item(db, item_id)
        if not item:
            self.logger.warning(
                "SIP2 checkin failed - item not found",
                extra={
                    "request_id": request_id,
                    "item_id": item_id,
                },
            )
            return SIP2ResponseBuilder.checkin_response(
                ok=False,
                institution_id=self._institution_id,
                item_id=item_id,
                screen_message="Item not found",
            )

        # Find active checkout for this item
        result = await db.execute(
            select(Checkout)
            .where(
                Checkout.item_id == item.id,
                Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
            )
        )
        checkout = result.scalar_one_or_none()

        if not checkout:
            self.logger.info(
                "SIP2 checkin - no active checkout",
                extra={
                    "request_id": request_id,
                    "item_id": item_id,
                },
            )
            return SIP2ResponseBuilder.checkin_response(
                ok=True,  # Item wasn't checked out, but that's OK
                institution_id=self._institution_id,
                item_id=item_id,
                title=item.title or "",
                permanent_location=item.call_number or "",
                screen_message="Item was not checked out",
            )

        # Get patron for return processing
        result = await db.execute(
            select(User).where(User.id == checkout.user_id)
        )
        patron = result.scalar_one_or_none()

        try:
            # Process return using existing service
            ret_result = await return_checkout(checkout, db, patron)
            await db.commit()

            # Send hold-ready notification after commit
            await send_pending_hold_notification(ret_result.pending_notification)

            # Check if item has a hold (alert flag)
            result = await db.execute(
                select(Hold)
                .where(
                    Hold.item_id == item.id,
                    Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
                )
            )
            has_hold = result.scalar_one_or_none() is not None

            self.logger.info(
                "SIP2 checkin successful",
                extra={
                    "request_id": request_id,
                    "item_id": item_id,
                    "checkout_id": checkout.id,
                    "has_hold": has_hold,
                },
            )

            return SIP2ResponseBuilder.checkin_response(
                ok=True,
                alert=has_hold,
                institution_id=self._institution_id,
                item_id=item_id,
                title=item.title or "",
                permanent_location=item.call_number or "",
                patron_id=patron.library_card if patron else "",
                sort_bin="HOLD" if has_hold else "",
            )

        except Exception as e:
            await db.rollback()
            self.logger.error(
                "SIP2 checkin failed",
                extra={
                    "request_id": request_id,
                    "item_id": item_id,
                    "error": str(e),
                },
            )

            return SIP2ResponseBuilder.checkin_response(
                ok=False,
                institution_id=self._institution_id,
                item_id=item_id,
                title=item.title or "",
                screen_message=f"Checkin failed: {str(e)[:200]}",
            )

    async def _handle_item_info(
        self,
        message: SIP2Message,
        session: SIP2Session,
        db: AsyncSession,
        request_id: str,
    ) -> SIP2Message:
        """
        Handle Item Information Request (17).

        Returns item status and details.
        """
        item_id = message.variable_fields.get(SIP2FieldID.ITEM_ID.value, "")

        # Look up item
        item = await self._get_item(db, item_id)
        if not item:
            self.logger.info(
                "SIP2 item info - item not found",
                extra={
                    "request_id": request_id,
                    "item_id": item_id,
                },
            )
            return SIP2ResponseBuilder.item_info_response(
                circulation_status=1,  # Other/unknown
                item_id=item_id,
                title="",
                screen_message="Item not found",
            )

        # Get circulation status
        circ_status = self.field_mapping.ITEM_STATUS_TO_SIP2.get(item.status, 1)

        # Get hold queue length
        result = await db.execute(
            select(Hold)
            .where(
                Hold.item_id == item.id,
                Hold.status == HoldStatus.pending,
            )
        )
        holds = result.scalars().all()
        hold_queue_length = len(holds)

        # Get due date if checked out
        due_date = None
        if item.status == ItemStatus.checked_out:
            result = await db.execute(
                select(Checkout)
                .where(
                    Checkout.item_id == item.id,
                    Checkout.status == CheckoutStatus.active,
                )
            )
            checkout = result.scalar_one_or_none()
            if checkout:
                due_date = checkout.due_date

        # Get media type
        media_type = self.field_mapping.ITEM_TYPE_TO_MEDIA.get(
            item.item_type.lower() if item.item_type else "other",
            "000",
        )

        self.logger.info(
            "SIP2 item info returned",
            extra={
                "request_id": request_id,
                "item_id": item_id,
                "status": circ_status,
                "hold_queue": hold_queue_length,
            },
        )

        return SIP2ResponseBuilder.item_info_response(
            circulation_status=circ_status,
            transaction_date=datetime.now(timezone.utc),
            hold_queue_length=hold_queue_length,
            due_date=due_date,
            item_id=item_id,
            title=item.title or "",
            owner=self._institution_id,
            media_type=media_type,
            permanent_location=item.call_number or "",
        )

    async def _handle_renew(
        self,
        message: SIP2Message,
        session: SIP2Session,
        db: AsyncSession,
        request_id: str,
    ) -> SIP2Message:
        """
        Handle Renew Request (29).

        Renew a checked out item.
        """
        patron_id = message.variable_fields.get(SIP2FieldID.PATRON_ID.value, "")
        item_id = message.variable_fields.get(SIP2FieldID.ITEM_ID.value, "")

        # Look up patron
        patron = await self._get_patron(db, patron_id)
        if not patron:
            return SIP2ResponseBuilder.renew_response(
                ok=False,
                institution_id=self._institution_id,
                patron_id=patron_id,
                item_id=item_id,
                screen_message="Patron not found",
            )

        # Look up item
        item = await self._get_item(db, item_id)
        if not item:
            return SIP2ResponseBuilder.renew_response(
                ok=False,
                institution_id=self._institution_id,
                patron_id=patron_id,
                item_id=item_id,
                screen_message="Item not found",
            )

        # Find checkout for this patron and item
        result = await db.execute(
            select(Checkout)
            .where(
                Checkout.user_id == patron.id,
                Checkout.item_id == item.id,
                Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
            )
        )
        checkout = result.scalar_one_or_none()

        if not checkout:
            self.logger.info(
                "SIP2 renew failed - no active checkout",
                extra={
                    "request_id": request_id,
                    "patron_id": patron_id,
                    "item_id": item_id,
                },
            )
            return SIP2ResponseBuilder.renew_response(
                ok=False,
                institution_id=self._institution_id,
                patron_id=patron_id,
                item_id=item_id,
                title=item.title or "",
                screen_message="Item not checked out to this patron",
            )

        try:
            await renew_checkout(checkout, patron, db)
            await db.commit()

            self.logger.info(
                "SIP2 renew successful",
                extra={
                    "request_id": request_id,
                    "patron_id": patron_id,
                    "item_id": item_id,
                    "new_due_date": checkout.due_date.isoformat(),
                    "renewal_count": checkout.renewal_count,
                },
            )

            return SIP2ResponseBuilder.renew_response(
                ok=True,
                renewal_ok=True,
                institution_id=self._institution_id,
                patron_id=patron_id,
                item_id=item_id,
                title=item.title or "",
                due_date=checkout.due_date,
            )

        except Exception as e:
            await db.rollback()
            error_message = str(e)
            if hasattr(e, "detail"):
                error_message = e.detail

            self.logger.warning(
                "SIP2 renew failed",
                extra={
                    "request_id": request_id,
                    "patron_id": patron_id,
                    "item_id": item_id,
                    "error": error_message,
                },
            )

            return SIP2ResponseBuilder.renew_response(
                ok=False,
                renewal_ok=False,
                institution_id=self._institution_id,
                patron_id=patron_id,
                item_id=item_id,
                title=item.title or "",
                screen_message=error_message[:255],
            )

    async def _handle_end_session(
        self,
        message: SIP2Message,
        session: SIP2Session,
        db: AsyncSession,
        request_id: str,
    ) -> SIP2Message:
        """
        Handle End Patron Session Request (35).

        Ends the patron's session on the self-check terminal.
        """
        patron_id = message.variable_fields.get(SIP2FieldID.PATRON_ID.value, "")

        self.logger.info(
            "SIP2 end patron session",
            extra={
                "request_id": request_id,
                "session_id": session.session_id,
                "patron_id": patron_id,
            },
        )

        return SIP2ResponseBuilder.end_session_response(
            end_session=True,
            institution_id=self._institution_id,
            patron_id=patron_id,
            screen_message="Session ended",
        )

    async def _handle_fee_paid(
        self,
        message: SIP2Message,
        session: SIP2Session,
        db: AsyncSession,
        request_id: str,
    ) -> SIP2Message:
        """
        Handle Fee Paid Request (37).

        Records a fee payment made at the self-check terminal.
        """
        patron_id = message.variable_fields.get(SIP2FieldID.PATRON_ID.value, "")
        fee_amount_str = message.variable_fields.get(SIP2FieldID.FEE_AMOUNT.value, "0")
        message.fixed_fields.get("fee_type", "01")
        message.fixed_fields.get("payment_type", "00")

        patron = await self._get_patron(db, patron_id)
        if not patron:
            return SIP2ResponseBuilder.fee_paid_response(
                payment_accepted=False,
                institution_id=self._institution_id,
                patron_id=patron_id,
                screen_message="Patron not found",
            )

        try:
            fee_amount = Decimal(fee_amount_str)
        except Exception:
            return SIP2ResponseBuilder.fee_paid_response(
                payment_accepted=False,
                institution_id=self._institution_id,
                patron_id=patron_id,
                screen_message="Invalid fee amount",
            )

        # Find unpaid fines for this patron
        result = await db.execute(
            select(Fine).where(
                Fine.user_id == patron.id,
                Fine.status.in_([FineStatus.unpaid, FineStatus.partial]),
            ).order_by(Fine.created_at)
        )
        unpaid_fines = result.scalars().all()

        if not unpaid_fines:
            return SIP2ResponseBuilder.fee_paid_response(
                payment_accepted=False,
                institution_id=self._institution_id,
                patron_id=patron_id,
                screen_message="No outstanding fines",
            )

        # Apply payment across fines (oldest first)
        remaining = fee_amount
        for fine in unpaid_fines:
            if remaining <= 0:
                break
            balance = fine.amount - (fine.amount_paid or Decimal("0"))
            if balance <= 0:
                continue
            payment = min(remaining, balance)
            fine.amount_paid = (fine.amount_paid or Decimal("0")) + payment
            if fine.amount_paid >= fine.amount:
                fine.status = FineStatus.paid
            else:
                fine.status = FineStatus.partial
            remaining -= payment

        try:
            await db.commit()

            self.logger.info(
                "SIP2 fee payment processed",
                extra={
                    "request_id": request_id,
                    "patron_id": patron_id,
                    "amount": str(fee_amount),
                    "remaining": str(remaining),
                },
            )

            transaction_id = secrets.token_hex(8)
            return SIP2ResponseBuilder.fee_paid_response(
                payment_accepted=True,
                institution_id=self._institution_id,
                patron_id=patron_id,
                transaction_id=transaction_id,
            )

        except Exception as e:
            await db.rollback()
            self.logger.error(
                "SIP2 fee payment failed",
                extra={
                    "request_id": request_id,
                    "patron_id": patron_id,
                    "error": str(e),
                },
            )
            return SIP2ResponseBuilder.fee_paid_response(
                payment_accepted=False,
                institution_id=self._institution_id,
                patron_id=patron_id,
                screen_message="Payment processing failed",
            )

    async def _handle_hold(
        self,
        message: SIP2Message,
        session: SIP2Session,
        db: AsyncSession,
        request_id: str,
    ) -> SIP2Message:
        """
        Handle Hold Request (15).

        Place (+), cancel (-), or modify (*) a hold.
        """
        hold_mode = message.fixed_fields.get("hold_mode", "+")
        patron_id = message.variable_fields.get(SIP2FieldID.PATRON_ID.value, "")
        item_id = message.variable_fields.get(SIP2FieldID.ITEM_ID.value, "")
        pickup_location = message.variable_fields.get(SIP2FieldID.PICKUP_LOCATION.value, "")

        patron = await self._get_patron(db, patron_id)
        if not patron:
            return SIP2ResponseBuilder.hold_response(
                ok=False,
                institution_id=self._institution_id,
                patron_id=patron_id,
                item_id=item_id,
                screen_message="Patron not found",
            )

        item = await self._get_item(db, item_id)
        if not item:
            return SIP2ResponseBuilder.hold_response(
                ok=False,
                institution_id=self._institution_id,
                patron_id=patron_id,
                item_id=item_id,
                screen_message="Item not found",
            )

        if hold_mode == "+":
            # Place hold
            try:
                place_hold_fn = _get_place_hold()
                hold = await place_hold_fn(patron, item.id, db)
                await db.commit()

                # Get queue position
                result = await db.execute(
                    select(Hold).where(
                        Hold.item_id == item.id,
                        Hold.status == HoldStatus.pending,
                    )
                )
                queue = result.scalars().all()
                position = len(queue)

                self.logger.info(
                    "SIP2 hold placed",
                    extra={
                        "request_id": request_id,
                        "patron_id": patron_id,
                        "item_id": item_id,
                        "position": position,
                    },
                )

                return SIP2ResponseBuilder.hold_response(
                    ok=True,
                    institution_id=self._institution_id,
                    patron_id=patron_id,
                    item_id=item_id,
                    title=item.title or "",
                    queue_position=position,
                    pickup_location=pickup_location,
                )

            except Exception as e:
                await db.rollback()
                error_msg = e.detail if hasattr(e, "detail") else str(e)
                return SIP2ResponseBuilder.hold_response(
                    ok=False,
                    institution_id=self._institution_id,
                    patron_id=patron_id,
                    item_id=item_id,
                    title=item.title or "",
                    screen_message=error_msg[:255],
                )

        elif hold_mode == "-":
            # Cancel hold
            result = await db.execute(
                select(Hold).where(
                    Hold.user_id == patron.id,
                    Hold.item_id == item.id,
                    Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
                )
            )
            hold = result.scalar_one_or_none()

            if not hold:
                return SIP2ResponseBuilder.hold_response(
                    ok=False,
                    institution_id=self._institution_id,
                    patron_id=patron_id,
                    item_id=item_id,
                    screen_message="No active hold found",
                )

            hold.status = HoldStatus.cancelled
            await db.commit()

            self.logger.info(
                "SIP2 hold cancelled",
                extra={
                    "request_id": request_id,
                    "patron_id": patron_id,
                    "item_id": item_id,
                },
            )

            return SIP2ResponseBuilder.hold_response(
                ok=True,
                institution_id=self._institution_id,
                patron_id=patron_id,
                item_id=item_id,
                title=item.title or "",
            )

        else:
            # Modify (*) - not commonly supported, return success with current info
            return SIP2ResponseBuilder.hold_response(
                ok=False,
                institution_id=self._institution_id,
                patron_id=patron_id,
                item_id=item_id,
                screen_message="Hold modification not supported",
            )

    async def _handle_block_patron(
        self,
        message: SIP2Message,
        session: SIP2Session,
        db: AsyncSession,
        request_id: str,
    ) -> SIP2Message:
        """
        Handle Block Patron Request (01).

        Sent when a self-check machine confiscates a card or detects misuse.
        Block the patron account and log the event.
        No SIP2 response is defined for this message (one-way).
        We return an ACS status as acknowledgment.
        """
        patron_id = message.variable_fields.get(SIP2FieldID.PATRON_ID.value, "")
        blocked_msg = message.variable_fields.get(SIP2FieldID.BLOCKED_CARD_MSG.value, "")
        card_retained = message.fixed_fields.get("card_retained", "N")

        patron = await self._get_patron(db, patron_id)

        if patron:
            # Block the patron's account
            patron.patron_status = PatronStatus.BLOCKED
            await db.commit()

            self.logger.warning(
                "SIP2 patron blocked",
                extra={
                    "request_id": request_id,
                    "patron_id": patron_id,
                    "card_retained": card_retained,
                    "message": blocked_msg,
                },
            )
        else:
            self.logger.warning(
                "SIP2 block patron - patron not found",
                extra={
                    "request_id": request_id,
                    "patron_id": patron_id,
                },
            )

        # SIP2 spec says no response for Block Patron, but we need to return
        # something for the protocol handler. Return patron status.
        return SIP2ResponseBuilder.patron_status_response(
            patron_valid=patron is not None,
            patron_status="Y             " if patron else "              ",
            institution_id=self._institution_id,
            patron_id=patron_id,
            patron_name="",
            valid_patron=patron is not None,
            valid_patron_pwd=False,
            screen_message=f"Patron blocked: {blocked_msg}" if patron else "Patron not found",
        )

    async def _handle_patron_enable(
        self,
        message: SIP2Message,
        session: SIP2Session,
        db: AsyncSession,
        request_id: str,
    ) -> SIP2Message:
        """
        Handle Patron Enable Request (25).

        Re-enables a patron account that was previously blocked.
        """
        patron_id = message.variable_fields.get(SIP2FieldID.PATRON_ID.value, "")

        patron = await self._get_patron(db, patron_id)

        if not patron:
            return SIP2ResponseBuilder.patron_enable_response(
                patron_status="Y             ",
                institution_id=self._institution_id,
                patron_id=patron_id,
                patron_name="",
                valid_patron=False,
                screen_message="Patron not found",
            )

        patron_name = self.field_mapping.PATRON_NAME_FORMAT.format(
            first_name=patron.first_name,
            last_name=patron.last_name,
        )

        # Note: We don't auto-enable blocked patrons via SIP2 for security.
        # Staff should use the web interface for that.
        # We just report current status.
        status = self._build_patron_status(patron)

        self.logger.info(
            "SIP2 patron enable request",
            extra={
                "request_id": request_id,
                "patron_id": patron_id,
                "current_status": patron.patron_status if hasattr(patron, "patron_status") else "unknown",
            },
        )

        return SIP2ResponseBuilder.patron_enable_response(
            patron_status=status,
            institution_id=self._institution_id,
            patron_id=patron_id,
            patron_name=patron_name,
            valid_patron=True,
            screen_message="Contact staff to re-enable account" if not patron.is_active else "Account active",
        )

    async def _handle_item_status_update(
        self,
        message: SIP2Message,
        session: SIP2Session,
        db: AsyncSession,
        request_id: str,
    ) -> SIP2Message:
        """
        Handle Item Status Update Request (19).

        Allows SC to update item properties (e.g., security marker).
        """
        item_id = message.variable_fields.get(SIP2FieldID.ITEM_ID.value, "")
        item_properties = message.variable_fields.get(SIP2FieldID.ITEM_PROPERTIES.value, "")

        item = await self._get_item(db, item_id)

        if not item:
            return SIP2ResponseBuilder.item_status_update_response(
                item_properties_ok=False,
                item_id=item_id,
                screen_message="Item not found",
            )

        self.logger.info(
            "SIP2 item status update",
            extra={
                "request_id": request_id,
                "item_id": item_id,
                "properties": item_properties,
            },
        )

        # Acknowledge the update but don't modify item — security
        # marker updates should come through proper staff workflows.
        return SIP2ResponseBuilder.item_status_update_response(
            item_properties_ok=True,
            item_id=item_id,
            title=item.title or "",
        )

    async def _handle_renew_all(
        self,
        message: SIP2Message,
        session: SIP2Session,
        db: AsyncSession,
        request_id: str,
    ) -> SIP2Message:
        """
        Handle Renew All Request (65).

        Renews all items currently checked out to the patron.
        """
        patron_id = message.variable_fields.get(SIP2FieldID.PATRON_ID.value, "")

        patron = await self._get_patron(db, patron_id)
        if not patron:
            return SIP2ResponseBuilder.renew_all_response(
                ok=False,
                institution_id=self._institution_id,
                screen_message="Patron not found",
            )

        # Get all active checkouts
        result = await db.execute(
            select(Checkout).where(
                Checkout.user_id == patron.id,
                Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
            )
        )
        checkouts = result.scalars().all()

        if not checkouts:
            return SIP2ResponseBuilder.renew_all_response(
                ok=True,
                renewed_count=0,
                unrenewed_count=0,
                institution_id=self._institution_id,
                screen_message="No items to renew",
            )

        renewed = []
        unrenewed = []

        for checkout in checkouts:
            try:
                await renew_checkout(checkout, patron, db)
                renewed.append(str(checkout.item_id or checkout.item_copy_id or checkout.id))
            except Exception as e:
                unrenewed.append(str(checkout.item_id or checkout.item_copy_id or checkout.id))
                self.logger.debug(
                    "SIP2 renew all - item failed",
                    extra={
                        "request_id": request_id,
                        "checkout_id": checkout.id,
                        "error": str(e),
                    },
                )

        try:
            await db.commit()
        except Exception:
            await db.rollback()
            return SIP2ResponseBuilder.renew_all_response(
                ok=False,
                institution_id=self._institution_id,
                screen_message="Renewal processing failed",
            )

        self.logger.info(
            "SIP2 renew all completed",
            extra={
                "request_id": request_id,
                "patron_id": patron_id,
                "renewed": len(renewed),
                "unrenewed": len(unrenewed),
            },
        )

        return SIP2ResponseBuilder.renew_all_response(
            ok=len(renewed) > 0,
            renewed_count=len(renewed),
            unrenewed_count=len(unrenewed),
            institution_id=self._institution_id,
            renewed_items=renewed,
            unrenewed_items=unrenewed,
        )

    # Helper methods

    async def _get_patron(self, db: AsyncSession, patron_id: str) -> User | None:
        """
        Look up a patron by library card or ID.

        Args:
            db: Database session
            patron_id: Patron identifier (library card number or user ID)

        Returns:
            User object or None
        """
        # Try library card first
        result = await db.execute(
            select(User).where(User.library_card == patron_id, User.is_active == True)
        )
        patron = result.scalar_one_or_none()

        if patron:
            return patron

        # Try by ID if numeric
        if patron_id.isdigit():
            result = await db.execute(
                select(User).where(User.id == int(patron_id), User.is_active == True)
            )
            patron = result.scalar_one_or_none()

        return patron

    async def _get_item(self, db: AsyncSession, item_id: str) -> CatalogItem | None:
        """
        Look up an item by barcode, ID, or ISBN.

        Self-check kiosks typically send item barcodes, so we check
        barcode first, then fall back to numeric ID and ISBN.

        Args:
            db: Database session
            item_id: Item identifier (barcode, ID, or ISBN)

        Returns:
            CatalogItem object or None
        """
        # Try by barcode first (most common from kiosks)
        result = await db.execute(
            select(CatalogItem).where(CatalogItem.barcode == item_id)
        )
        item = result.scalar_one_or_none()
        if item:
            return item

        # Try by numeric ID
        if item_id.isdigit():
            result = await db.execute(
                select(CatalogItem).where(CatalogItem.id == int(item_id))
            )
            item = result.scalar_one_or_none()
            if item:
                return item

        # Try by ISBN as last resort
        result = await db.execute(
            select(CatalogItem).where(CatalogItem.isbn == item_id)
        )
        return result.scalar_one_or_none()

    async def _validate_patron_password(
        self,
        patron: User,
        password: str,
        db: AsyncSession,
    ) -> bool:
        """
        Validate patron password.

        For SIP2, this could be a PIN or the full password.
        """
        from ...core.security import verify_password_async

        # Try to verify against stored password hash
        try:
            return await verify_password_async(password, patron.password_hash)
        except Exception:
            return False

    def _build_patron_status(self, patron: User) -> str:
        """
        Build 14-character patron status string.

        Each position indicates a specific problem:
        Y = problem exists, space = no problem

        Positions:
         0: charge privileges denied
         1: renewal privileges denied
         2: recall privileges denied
         3: hold privileges denied
         4: card reported lost
         5: too many items charged
         6: too many items overdue
         7: too many renewals
         8: too many claims of items returned
         9: too many items lost
        10: excessive outstanding fines
        11: excessive outstanding fees
        12: recall overdue
        13: too many items billed
        """
        status = list("              ")  # 14 spaces (no problems)

        # Position 0: charge privileges denied
        if not patron.is_active:
            status[0] = "Y"

        # Position 1: renewal privileges denied
        if hasattr(patron, "patron_status") and patron.patron_status == PatronStatus.BLOCKED:
            status[0] = "Y"
            status[1] = "Y"
            status[3] = "Y"  # Also deny holds

        # Position 4: card reported lost
        if hasattr(patron, "is_card_expired") and patron.is_card_expired():
            status[4] = "Y"

        return "".join(status)

    async def _log_transaction(
        self,
        db: AsyncSession,
        session: SIP2Session,
        command: SIP2Command,
        request: str,
        response: str,
        request_id: str,
        success: bool = True,
        error_message: str | None = None,
        patron_id: str | None = None,
        item_id: str | None = None,
        user_id: int | None = None,
        catalog_item_id: int | None = None,
        checkout_id: int | None = None,
        transaction_data: dict | None = None,
        start_time: datetime | None = None,
    ) -> None:
        """
        Log SIP2 transaction to database.

        Creates a record in the SIP2 transaction log for auditing.
        """
        try:
            # Map SIP2Command to SIP2CommandType enum
            command_type = None
            try:
                command_type = SIP2CommandType(command.value)
            except ValueError:
                self.logger.warning(f"Unknown command type for logging: {command.value}")

            # Calculate processing time
            processing_time_ms = None
            if start_time:
                processing_time_ms = int(
                    (datetime.now(timezone.utc) - start_time).total_seconds() * 1000
                )

            # Create transaction record
            transaction = SIP2Transaction(
                session_id=session.session_id,
                terminal_id=session.terminal_id or None,
                institution_id=session.institution_id or None,
                request_id=request_id,
                command=command_type,
                patron_id=patron_id,
                item_id=item_id,
                user_id=user_id,
                catalog_item_id=catalog_item_id,
                checkout_id=checkout_id,
                success=success,
                error_message=error_message[:500] if error_message else None,
                request_message=request[:2000] if request else None,  # Truncate for storage
                response_message=response[:2000] if response else None,
                transaction_data=transaction_data,
                created_at=start_time or datetime.now(timezone.utc),
                response_at=datetime.now(timezone.utc),
                processing_time_ms=processing_time_ms,
            )

            db.add(transaction)
            await db.flush()  # Flush but don't commit (let caller decide)

            self.logger.info(
                "SIP2 transaction logged",
                extra={
                    "request_id": request_id,
                    "session_id": session.session_id,
                    "terminal_id": session.terminal_id,
                    "command": command.name,
                    "success": success,
                    "processing_time_ms": processing_time_ms,
                },
            )

        except Exception as e:
            # Don't fail the main transaction if logging fails
            self.logger.error(
                "Failed to log SIP2 transaction",
                extra={
                    "request_id": request_id,
                    "error": str(e),
                },
                exc_info=True,
            )

    def create_session(self, client_address: tuple[str, int]) -> SIP2Session:
        """Create a new SIP2 session for a client connection."""
        session_id = secrets.token_hex(16)
        session = SIP2Session(
            session_id=session_id,
            terminal_id="",
            institution_id=self._institution_id,
            authenticated=not self._require_login,
        )
        self.sessions[session_id] = session

        self.logger.info(
            "SIP2 session created",
            extra={
                "session_id": session_id,
                "client_address": f"{client_address[0]}:{client_address[1]}",
            },
        )

        return session

    def close_session(self, session_id: str) -> None:
        """Close and remove a SIP2 session."""
        if session_id in self.sessions:
            session = self.sessions.pop(session_id)
            self.logger.info(
                "SIP2 session closed",
                extra={
                    "session_id": session_id,
                    "terminal_id": session.terminal_id,
                    "transaction_count": session.transaction_count,
                },
            )


# Singleton instance
sip2_service = SIP2Service()
