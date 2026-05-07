# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
NCIP Service

Handles incoming NCIP requests from other libraries for interlibrary loan
operations. Acts as an NCIP responder/server.
"""

import logging
from datetime import datetime, timedelta
from typing import Optional

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.catalog import CatalogItem, ItemStatus
from app.models.circulation import Checkout, Hold
from app.models.user import User

from .messages import (
    NCIPMessage,
    NCIPAgencyId,
    NCIPItemId,
    NCIPUserId,
    NCIPProblem,
    NCIPProblemType,
    BibliographicDescription,
    LookupItemRequest,
    LookupItemResponse,
    LookupUserRequest,
    LookupUserResponse,
    RequestItemRequest,
    RequestItemResponse,
    CheckOutItemRequest,
    CheckOutItemResponse,
    CheckInItemRequest,
    CheckInItemResponse,
    AcceptItemRequest,
    AcceptItemResponse,
    CancelRequestItemRequest,
    CancelRequestItemResponse,
    NCIPRequestType,
)

logger = logging.getLogger(__name__)


class NCIPService:
    """
    Service for handling incoming NCIP requests.

    Implements the responder side of NCIP for interlibrary loan,
    allowing other libraries to:
    - Look up items in our catalog
    - Look up patrons (limited info for ILL purposes)
    - Request items for ILL
    - Track ILL checkouts and returns
    """

    def __init__(
        self,
        db: AsyncSession,
        agency_id: str,
        agency_id_type: str = "ISIL",
    ):
        self.db = db
        self.agency = NCIPAgencyId(
            agency_id=agency_id,
            agency_id_type=agency_id_type,
        )

    async def process_message(self, xml_request: str) -> str:
        """
        Process an incoming NCIP XML request and return response.

        Args:
            xml_request: Raw XML request string

        Returns:
            XML response string
        """
        try:
            message = NCIPMessage.from_xml(xml_request)
            logger.info(f"Processing NCIP message: {message.message_type}")

            # Route to appropriate handler
            handlers = {
                "LookupItemRequest": self.handle_lookup_item,
                "LookupUserRequest": self.handle_lookup_user,
                "RequestItemRequest": self.handle_request_item,
                "CheckOutItemRequest": self.handle_checkout_item,
                "CheckInItemRequest": self.handle_checkin_item,
                "AcceptItemRequest": self.handle_accept_item,
                "CancelRequestItemRequest": self.handle_cancel_request,
            }

            handler = handlers.get(type(message).__name__)
            if handler:
                response = await handler(message)
                return response.to_xml()
            else:
                logger.warning(f"Unhandled NCIP message type: {type(message).__name__}")
                return self._error_response(
                    NCIPProblemType.GENERAL_PROCESSING_ERROR,
                    "Unsupported message type",
                )

        except Exception as e:
            logger.error(f"Error processing NCIP request: {e}")
            return self._error_response(
                NCIPProblemType.GENERAL_PROCESSING_ERROR,
                str(e),
            )

    def _error_response(self, problem_type: NCIPProblemType, detail: str) -> str:
        """Generate generic error response XML."""
        from xml.etree import ElementTree as ET
        from .messages import NCIP_NS, NCIP_NS_PREFIX

        root = ET.Element(
            f"{NCIP_NS_PREFIX}NCIPMessage",
            attrib={"xmlns": NCIP_NS},
        )
        problem_resp = ET.SubElement(root, f"{NCIP_NS_PREFIX}ProblemResponse")
        problem = NCIPProblem(
            problem_type=problem_type,
            problem_detail=detail,
        )
        problem.to_xml(problem_resp)
        return ET.tostring(root, encoding="unicode", xml_declaration=True)

    async def handle_lookup_item(self, request: LookupItemRequest) -> LookupItemResponse:
        """Handle LookupItem request - return item information."""
        item_identifier = request.item_id.item_identifier

        # Look up by barcode or ISBN depending on identifier type
        if request.item_id.item_identifier_type == "ISBN":
            stmt = select(CatalogItem).where(CatalogItem.isbn == item_identifier)
        else:
            stmt = select(CatalogItem).where(CatalogItem.barcode == item_identifier)

        result = await self.db.execute(stmt)
        item = result.scalar_one_or_none()

        if not item:
            return LookupItemResponse(
                problem=NCIPProblem(
                    problem_type=NCIPProblemType.UNKNOWN_ITEM,
                    problem_detail=f"Item not found: {item_identifier}",
                    problem_element="ItemId",
                    problem_value=item_identifier,
                )
            )

        # Map internal status to NCIP circulation status
        circulation_status = self._map_item_status(item.status)

        # Count holds
        count_stmt = select(func.count(Hold.id)).where(
            Hold.item_id == item.id,
            Hold.is_active == True,
        )
        count_result = await self.db.execute(count_stmt)
        hold_count = count_result.scalar_one()

        return LookupItemResponse(
            item_id=NCIPItemId(
                item_identifier=item.barcode or str(item.id),
                agency_id=self.agency,
            ),
            bibliographic_description=BibliographicDescription(
                title=item.title,
                author=item.author,
                publisher=item.publisher,
                publication_date=str(item.publication_year) if item.publication_year else None,
                isbn=item.isbn,
                language="eng",
            ),
            circulation_status=circulation_status,
            hold_queue_length=hold_count,
        )

    def _map_item_status(self, status: ItemStatus) -> str:
        """Map internal ItemStatus to NCIP CirculationStatus."""
        status_map = {
            ItemStatus.available: "Available On Shelf",
            ItemStatus.checked_out: "On Loan",
            ItemStatus.on_hold: "On Hold",
            ItemStatus.in_transit: "In Transit Between Library Locations",
            ItemStatus.lost: "Missing",
            ItemStatus.damaged: "Waiting To Be Reshelved",
            ItemStatus.lost_by_patron: "Missing",
            ItemStatus.lost_in_transit: "Missing",
            ItemStatus.claims_returned: "Claimed Returned",
            ItemStatus.damaged_repairable: "In Process",
            ItemStatus.damaged_withdrawn: "Not Available",
            ItemStatus.in_mending: "In Process",
        }
        return status_map.get(status, "Not Available")

    async def handle_lookup_user(self, request: LookupUserRequest) -> LookupUserResponse:
        """
        Handle LookupUser request - return limited patron information for ILL.

        Note:
            For privacy, we only return minimal information needed for ILL:
            - User name
            - Whether user is in good standing (can borrow)
            - Any blocks that would prevent ILL
        """
        user_identifier = request.user_id.user_identifier

        stmt = select(User).where(User.library_card_number == user_identifier)
        result = await self.db.execute(stmt)
        user = result.scalar_one_or_none()

        if not user:
            return LookupUserResponse(
                problem=NCIPProblem(
                    problem_type=NCIPProblemType.UNKNOWN_USER,
                    problem_detail=f"User not found: {user_identifier}",
                    problem_element="UserId",
                    problem_value=user_identifier,
                )
            )

        # Check for blocks
        blocks = []
        if not user.is_active:
            blocks.append("Account Inactive")
        if hasattr(user, 'is_blocked') and user.is_blocked:
            blocks.append("Account Blocked")
        if hasattr(user, 'fines_balance') and user.fines_balance and user.fines_balance > 10.00:
            blocks.append("Excessive Fines")

        privilege_status = "In Good Standing" if not blocks else "Blocked"

        return LookupUserResponse(
            user_id=NCIPUserId(
                user_identifier=user.library_card_number or str(user.id),
                agency_id=self.agency,
            ),
            user_name=f"{user.first_name} {user.last_name}" if hasattr(user, 'first_name') else user.email,
            user_privilege_status=privilege_status,
            block_or_trap=blocks,
        )

    async def handle_request_item(self, request: RequestItemRequest) -> RequestItemResponse:
        """Handle RequestItem - process ILL request from another library."""
        item = None
        if request.item_id:
            stmt = select(CatalogItem).where(
                CatalogItem.barcode == request.item_id.item_identifier
            )
            result = await self.db.execute(stmt)
            item = result.scalar_one_or_none()
        elif request.bibliographic_description:
            if request.bibliographic_description.isbn:
                stmt = select(CatalogItem).where(
                    CatalogItem.isbn == request.bibliographic_description.isbn
                )
                result = await self.db.execute(stmt)
                item = result.scalar_one_or_none()
            if not item and request.bibliographic_description.title:
                safe_title = request.bibliographic_description.title.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
                stmt = select(CatalogItem).where(
                    CatalogItem.title.ilike(f"%{safe_title}%")
                )
                result = await self.db.execute(stmt)
                item = result.scalar_one_or_none()

        if not item:
            return RequestItemResponse(
                problem=NCIPProblem(
                    problem_type=NCIPProblemType.UNKNOWN_ITEM,
                    problem_detail="Requested item not found in catalog",
                )
            )

        if item.status not in [ItemStatus.available, ItemStatus.on_hold]:
            return RequestItemResponse(
                problem=NCIPProblem(
                    problem_type=NCIPProblemType.ITEM_NOT_AVAILABLE,
                    problem_detail=f"Item not available for ILL: {item.status}",
                )
            )

        request_id = f"ILL-{datetime.now().strftime('%Y%m%d%H%M%S')}-{item.id}"

        count_stmt = select(func.count(Hold.id)).where(
            Hold.item_id == item.id,
            Hold.is_active == True,
        )
        count_result = await self.db.execute(count_stmt)
        hold_count = count_result.scalar_one()

        logger.info(f"ILL request created: {request_id} for item {item.barcode}")

        return RequestItemResponse(
            request_id=request_id,
            item_id=NCIPItemId(
                item_identifier=item.barcode or str(item.id),
                agency_id=self.agency,
            ),
            user_id=request.user_id,
            request_type=request.request_type,
            hold_queue_position=hold_count + 1,
        )

    async def handle_checkout_item(self, request: CheckOutItemRequest) -> CheckOutItemResponse:
        """Handle CheckOutItem - check out ILL item to requesting library's patron."""
        stmt = select(CatalogItem).where(
            CatalogItem.barcode == request.item_id.item_identifier
        )
        result = await self.db.execute(stmt)
        item = result.scalar_one_or_none()

        if not item:
            return CheckOutItemResponse(
                problem=NCIPProblem(
                    problem_type=NCIPProblemType.UNKNOWN_ITEM,
                    problem_detail="Item not found",
                )
            )

        if item.status != ItemStatus.available:
            return CheckOutItemResponse(
                problem=NCIPProblem(
                    problem_type=NCIPProblemType.ITEM_NOT_AVAILABLE,
                    problem_detail=f"Item not available: {item.status}",
                )
            )

        due_date = request.desired_date_due or (datetime.now() + timedelta(days=28))

        logger.info(f"ILL checkout: {item.barcode} due {due_date.isoformat()}")

        return CheckOutItemResponse(
            item_id=NCIPItemId(
                item_identifier=item.barcode or str(item.id),
                agency_id=self.agency,
            ),
            user_id=request.user_id,
            date_due=due_date,
            renewal_count=0,
        )

    async def handle_checkin_item(self, request: CheckInItemRequest) -> CheckInItemResponse:
        """Handle CheckInItem - process return of ILL item."""
        stmt = select(CatalogItem).where(
            CatalogItem.barcode == request.item_id.item_identifier
        )
        result = await self.db.execute(stmt)
        item = result.scalar_one_or_none()

        if not item:
            return CheckInItemResponse(
                problem=NCIPProblem(
                    problem_type=NCIPProblemType.UNKNOWN_ITEM,
                    problem_detail="Item not found",
                )
            )

        logger.info(f"ILL checkin: {item.barcode}")

        return CheckInItemResponse(
            item_id=NCIPItemId(
                item_identifier=item.barcode or str(item.id),
                agency_id=self.agency,
            ),
            routing_information=f"Return to {item.location or 'Main Library'}",
        )

    async def handle_accept_item(self, request: AcceptItemRequest) -> AcceptItemResponse:
        """Handle AcceptItem - acknowledge receipt of ILL item from another library."""
        logger.info(
            f"Accepting ILL item: {request.item_id.item_identifier} "
            f"for request {request.request_id}"
        )

        return AcceptItemResponse(
            item_id=request.item_id,
            request_id=request.request_id,
        )

    async def handle_cancel_request(self, request: CancelRequestItemRequest) -> CancelRequestItemResponse:
        """Handle CancelRequestItem - cancel pending ILL request."""
        if not request.request_id:
            return CancelRequestItemResponse(
                problem=NCIPProblem(
                    problem_type=NCIPProblemType.NO_SUCH_REQUEST,
                    problem_detail="Request ID is required for cancellation",
                )
            )

        logger.info(f"Canceling ILL request: {request.request_id}")

        return CancelRequestItemResponse(
            user_id=request.user_id,
            item_id=request.item_id,
            request_id=request.request_id,
        )
