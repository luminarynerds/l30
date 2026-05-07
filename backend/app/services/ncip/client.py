# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
NCIP Client

HTTP client for communicating with remote NCIP servers for interlibrary loan
operations. Supports NCIP 2.0 over HTTP/HTTPS.
"""

import logging
from dataclasses import dataclass
from datetime import datetime
from typing import Optional
from xml.etree import ElementTree as ET

import httpx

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


class NCIPClientError(Exception):
    """Base exception for NCIP client errors."""

    pass


class NCIPConnectionError(NCIPClientError):
    """Connection to NCIP server failed."""

    pass


class NCIPResponseError(NCIPClientError):
    """Invalid response from NCIP server."""

    pass


@dataclass
class NCIPServerConfig:
    """Configuration for connecting to an NCIP server."""

    url: str
    agency_id: str
    agency_id_type: str = "ISIL"
    username: Optional[str] = None
    password: Optional[str] = None
    timeout_seconds: float = 30.0
    verify_ssl: bool = True


class NCIPClient:
    """
    Client for communicating with NCIP servers.

    Supports interlibrary loan operations including:
    - Looking up items and users at remote libraries
    - Placing and canceling ILL requests
    - Checking out/in ILL items
    - Accepting incoming ILL items
    """

    def __init__(self, config: NCIPServerConfig, local_agency_id: str):
        """
        Initialize NCIP client.

        Args:
            config: Remote server configuration
            local_agency_id: This library's agency identifier
        """
        self.config = config
        self.local_agency = NCIPAgencyId(
            agency_id=local_agency_id,
            agency_id_type="ISIL",
        )
        self.remote_agency = NCIPAgencyId(
            agency_id=config.agency_id,
            agency_id_type=config.agency_id_type,
        )

    async def _send_request(self, message: NCIPMessage) -> str:
        """
        Send NCIP request and return response XML.

        Args:
            message: NCIP message to send

        Returns:
            Response XML string

        Raises:
            NCIPConnectionError: If connection fails
            NCIPResponseError: If response is invalid
        """
        # Set agency headers on message
        message.from_agency = self.local_agency
        message.to_agency = self.remote_agency

        xml_request = message.to_xml()
        logger.debug(f"Sending NCIP request to {self.config.url}: {xml_request[:500]}...")

        try:
            async with httpx.AsyncClient(
                timeout=self.config.timeout_seconds,
                verify=self.config.verify_ssl,
            ) as client:
                auth = None
                if self.config.username and self.config.password:
                    auth = (self.config.username, self.config.password)

                response = await client.post(
                    self.config.url,
                    content=xml_request,
                    headers={
                        "Content-Type": "application/xml",
                        "Accept": "application/xml",
                    },
                    auth=auth,
                )

                response.raise_for_status()
                return response.text

        except httpx.ConnectError as e:
            logger.error(f"NCIP connection error to {self.config.url}: {e}")
            raise NCIPConnectionError(f"Failed to connect to NCIP server: {e}")
        except httpx.HTTPStatusError as e:
            logger.error(f"NCIP HTTP error: {e.response.status_code}")
            raise NCIPConnectionError(f"NCIP server returned error: {e.response.status_code}")
        except Exception as e:
            logger.error(f"NCIP request failed: {e}")
            raise NCIPClientError(f"NCIP request failed: {e}")

    async def lookup_item(
        self,
        item_identifier: str,
        item_identifier_type: str = "Barcode",
    ) -> LookupItemResponse:
        """
        Look up item information at remote library.

        Args:
            item_identifier: Item barcode or other identifier
            item_identifier_type: Type of identifier (default: Barcode)

        Returns:
            LookupItemResponse with item details or problem
        """
        request = LookupItemRequest(
            item_id=NCIPItemId(
                item_identifier=item_identifier,
                item_identifier_type=item_identifier_type,
                agency_id=self.remote_agency,
            ),
            item_element_types=[
                "Bibliographic Description",
                "Circulation Status",
                "Hold Queue Length",
                "Item Description",
            ],
        )

        response_xml = await self._send_request(request)

        try:
            return LookupItemResponse.parse(ET.fromstring(response_xml).find(".//{*}LookupItemResponse"))
        except Exception as e:
            logger.error(f"Failed to parse LookupItemResponse: {e}")
            return LookupItemResponse(
                problem=NCIPProblem(
                    problem_type=NCIPProblemType.GENERAL_PROCESSING_ERROR,
                    problem_detail=f"Failed to parse response: {e}",
                )
            )

    async def lookup_user(
        self,
        user_identifier: str,
        user_identifier_type: str = "Barcode",
    ) -> LookupUserResponse:
        """
        Look up user/patron information at remote library.

        Args:
            user_identifier: User barcode or other identifier
            user_identifier_type: Type of identifier (default: Barcode)

        Returns:
            LookupUserResponse with user details or problem
        """
        request = LookupUserRequest(
            user_id=NCIPUserId(
                user_identifier=user_identifier,
                user_identifier_type=user_identifier_type,
                agency_id=self.remote_agency,
            ),
            user_element_types=[
                "Name Information",
                "User Address Information",
                "User Privilege",
                "Block Or Trap",
            ],
        )

        response_xml = await self._send_request(request)

        try:
            return LookupUserResponse.parse(ET.fromstring(response_xml).find(".//{*}LookupUserResponse"))
        except Exception as e:
            logger.error(f"Failed to parse LookupUserResponse: {e}")
            return LookupUserResponse(
                problem=NCIPProblem(
                    problem_type=NCIPProblemType.GENERAL_PROCESSING_ERROR,
                    problem_detail=f"Failed to parse response: {e}",
                )
            )

    async def request_item(
        self,
        user_identifier: str,
        item_identifier: Optional[str] = None,
        title: Optional[str] = None,
        author: Optional[str] = None,
        isbn: Optional[str] = None,
        request_type: NCIPRequestType = NCIPRequestType.LOAN,
        need_before_date: Optional[datetime] = None,
        pickup_location: Optional[str] = None,
    ) -> RequestItemResponse:
        """
        Place an interlibrary loan request.

        Args:
            user_identifier: Requesting patron's identifier
            item_identifier: Specific item barcode (optional)
            title: Requested title (for bibliographic-level request)
            author: Author name
            isbn: ISBN for identification
            request_type: Type of request (Loan, Copy, etc.)
            need_before_date: Date by which item is needed
            pickup_location: Where patron will pick up item

        Returns:
            RequestItemResponse with request ID or problem
        """
        bib_desc = None
        if title or author or isbn:
            bib_desc = BibliographicDescription(
                title=title,
                author=author,
                isbn=isbn,
            )

        item_id = None
        if item_identifier:
            item_id = NCIPItemId(
                item_identifier=item_identifier,
                agency_id=self.remote_agency,
            )

        request = RequestItemRequest(
            user_id=NCIPUserId(
                user_identifier=user_identifier,
                agency_id=self.local_agency,
            ),
            item_id=item_id,
            bibliographic_description=bib_desc,
            request_type=request_type,
            need_before_date=need_before_date,
            pickup_location=pickup_location,
        )

        response_xml = await self._send_request(request)

        try:
            return RequestItemResponse.parse(ET.fromstring(response_xml).find(".//{*}RequestItemResponse"))
        except Exception as e:
            logger.error(f"Failed to parse RequestItemResponse: {e}")
            return RequestItemResponse(
                problem=NCIPProblem(
                    problem_type=NCIPProblemType.GENERAL_PROCESSING_ERROR,
                    problem_detail=f"Failed to parse response: {e}",
                )
            )

    async def cancel_request_item(
        self,
        request_id: str,
        user_identifier: Optional[str] = None,
        item_identifier: Optional[str] = None,
    ) -> CancelRequestItemResponse:
        """
        Cancel an existing ILL request.

        Args:
            request_id: The request identifier to cancel
            user_identifier: User who made the request
            item_identifier: Item that was requested

        Returns:
            CancelRequestItemResponse confirming cancellation or problem
        """
        user_id = None
        if user_identifier:
            user_id = NCIPUserId(
                user_identifier=user_identifier,
                agency_id=self.local_agency,
            )

        item_id = None
        if item_identifier:
            item_id = NCIPItemId(
                item_identifier=item_identifier,
                agency_id=self.remote_agency,
            )

        request = CancelRequestItemRequest(
            user_id=user_id,
            item_id=item_id,
            request_id=request_id,
        )

        response_xml = await self._send_request(request)

        try:
            return CancelRequestItemResponse.parse(
                ET.fromstring(response_xml).find(".//{*}CancelRequestItemResponse")
            )
        except Exception as e:
            logger.error(f"Failed to parse CancelRequestItemResponse: {e}")
            return CancelRequestItemResponse(
                problem=NCIPProblem(
                    problem_type=NCIPProblemType.GENERAL_PROCESSING_ERROR,
                    problem_detail=f"Failed to parse response: {e}",
                )
            )

    async def checkout_item(
        self,
        user_identifier: str,
        item_identifier: str,
        request_id: Optional[str] = None,
        desired_date_due: Optional[datetime] = None,
    ) -> CheckOutItemResponse:
        """
        Check out an ILL item to a patron.

        Args:
            user_identifier: Patron's identifier
            item_identifier: Item barcode
            request_id: Associated ILL request ID
            desired_date_due: Requested due date

        Returns:
            CheckOutItemResponse with due date or problem
        """
        request = CheckOutItemRequest(
            user_id=NCIPUserId(
                user_identifier=user_identifier,
                agency_id=self.local_agency,
            ),
            item_id=NCIPItemId(
                item_identifier=item_identifier,
                agency_id=self.remote_agency,
            ),
            request_id=request_id,
            desired_date_due=desired_date_due,
        )

        response_xml = await self._send_request(request)

        try:
            return CheckOutItemResponse.parse(ET.fromstring(response_xml).find(".//{*}CheckOutItemResponse"))
        except Exception as e:
            logger.error(f"Failed to parse CheckOutItemResponse: {e}")
            return CheckOutItemResponse(
                problem=NCIPProblem(
                    problem_type=NCIPProblemType.GENERAL_PROCESSING_ERROR,
                    problem_detail=f"Failed to parse response: {e}",
                )
            )

    async def checkin_item(
        self,
        item_identifier: str,
        request_id: Optional[str] = None,
    ) -> CheckInItemResponse:
        """
        Check in an ILL item (return to owning library).

        Args:
            item_identifier: Item barcode
            request_id: Associated ILL request ID

        Returns:
            CheckInItemResponse with routing info or problem
        """
        request = CheckInItemRequest(
            item_id=NCIPItemId(
                item_identifier=item_identifier,
                agency_id=self.remote_agency,
            ),
            request_id=request_id,
        )

        response_xml = await self._send_request(request)

        try:
            return CheckInItemResponse.parse(ET.fromstring(response_xml).find(".//{*}CheckInItemResponse"))
        except Exception as e:
            logger.error(f"Failed to parse CheckInItemResponse: {e}")
            return CheckInItemResponse(
                problem=NCIPProblem(
                    problem_type=NCIPProblemType.GENERAL_PROCESSING_ERROR,
                    problem_detail=f"Failed to parse response: {e}",
                )
            )

    async def accept_item(
        self,
        item_identifier: str,
        request_id: Optional[str] = None,
        user_identifier: Optional[str] = None,
        pickup_location: Optional[str] = None,
        date_for_return: Optional[datetime] = None,
        title: Optional[str] = None,
        author: Optional[str] = None,
    ) -> AcceptItemResponse:
        """
        Accept an incoming ILL item from another library.

        Args:
            item_identifier: Item barcode assigned by lending library
            request_id: ILL request ID
            user_identifier: Requesting patron
            pickup_location: Where patron will pick up
            date_for_return: Due date to return to lending library
            title: Title for verification
            author: Author for verification

        Returns:
            AcceptItemResponse confirming acceptance or problem
        """
        user_id = None
        if user_identifier:
            user_id = NCIPUserId(
                user_identifier=user_identifier,
                agency_id=self.local_agency,
            )

        bib_desc = None
        if title or author:
            bib_desc = BibliographicDescription(
                title=title,
                author=author,
            )

        request = AcceptItemRequest(
            item_id=NCIPItemId(
                item_identifier=item_identifier,
                agency_id=self.remote_agency,
            ),
            request_id=request_id,
            user_id=user_id,
            pickup_location=pickup_location,
            date_for_return=date_for_return,
            bibliographic_description=bib_desc,
        )

        response_xml = await self._send_request(request)

        try:
            return AcceptItemResponse.parse(ET.fromstring(response_xml).find(".//{*}AcceptItemResponse"))
        except Exception as e:
            logger.error(f"Failed to parse AcceptItemResponse: {e}")
            return AcceptItemResponse(
                problem=NCIPProblem(
                    problem_type=NCIPProblemType.GENERAL_PROCESSING_ERROR,
                    problem_detail=f"Failed to parse response: {e}",
                )
            )
