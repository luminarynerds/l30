# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later

from app.core.logging import get_logger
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

logger = get_logger(__name__)


class NCIPClientError(Exception):

    pass


class NCIPConnectionError(NCIPClientError):

    pass


class NCIPResponseError(NCIPClientError):

    pass


@dataclass
class NCIPServerConfig:

    url: str
    agency_id: str
    agency_id_type: str = "ISIL"
    username: Optional[str] = None
    password: Optional[str] = None
    timeout_seconds: float = 30.0
    verify_ssl: bool = True


class NCIPClient:

    def __init__(self, config: NCIPServerConfig, local_agency_id: str):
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
            raise NCIPConnectionError(f"Failed to connect to NCIP server: {e}") from e
        except httpx.HTTPStatusError as e:
            logger.error(f"NCIP HTTP error: {e.response.status_code}")
            raise NCIPConnectionError(f"NCIP server returned error: {e.response.status_code}") from e
        except Exception as e:
            logger.error(f"NCIP request failed: {e}")
            raise NCIPClientError(f"NCIP request failed: {e}") from e

    async def lookup_item(
        self,
        item_identifier: str,
        item_identifier_type: str = "Barcode",
    ) -> LookupItemResponse:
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
        except Exception as e:  # noqa: BLE001  # protocol boundary - must return NCIPProblem not raise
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
        except Exception as e:  # noqa: BLE001  # protocol boundary - must return NCIPProblem not raise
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
        except Exception as e:  # noqa: BLE001  # protocol boundary - must return NCIPProblem not raise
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
        except Exception as e:  # noqa: BLE001  # protocol boundary - must return NCIPProblem not raise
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
        except Exception as e:  # noqa: BLE001  # protocol boundary - must return NCIPProblem not raise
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
        except Exception as e:  # noqa: BLE001  # protocol boundary - must return NCIPProblem not raise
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
        except Exception as e:  # noqa: BLE001  # protocol boundary - must return NCIPProblem not raise
            logger.error(f"Failed to parse AcceptItemResponse: {e}")
            return AcceptItemResponse(
                problem=NCIPProblem(
                    problem_type=NCIPProblemType.GENERAL_PROCESSING_ERROR,
                    problem_detail=f"Failed to parse response: {e}",
                )
            )
