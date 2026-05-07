# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
NCIP Message Parser and Generator

Implements NISO Circulation Interchange Protocol (NCIP) version 2.02
for interlibrary loan operations.

NCIP uses XML for message encoding and supports operations like:
- LookupItem/LookupUser: Query item/patron information
- RequestItem: Place ILL requests
- CheckOutItem/CheckInItem: Circulation for ILL materials
- AcceptItem: Accept incoming ILL materials
- CancelRequestItem: Cancel ILL requests

Reference: NISO Z39.83-2012
"""

import logging
from dataclasses import dataclass, field
from datetime import datetime
from enum import Enum
from typing import Optional
from xml.etree import ElementTree as ET

logger = logging.getLogger(__name__)


# NCIP XML namespace
NCIP_NS = "http://www.niso.org/2008/ncip"
NCIP_NS_PREFIX = "{" + NCIP_NS + "}"


class NCIPMessageType(str, Enum):
    """NCIP message types for ILL operations."""

    # Lookup Services
    LOOKUP_ITEM = "LookupItem"
    LOOKUP_ITEM_RESPONSE = "LookupItemResponse"
    LOOKUP_USER = "LookupUser"
    LOOKUP_USER_RESPONSE = "LookupUserResponse"

    # Request Services
    REQUEST_ITEM = "RequestItem"
    REQUEST_ITEM_RESPONSE = "RequestItemResponse"
    CANCEL_REQUEST_ITEM = "CancelRequestItem"
    CANCEL_REQUEST_ITEM_RESPONSE = "CancelRequestItemResponse"

    # Circulation Services for ILL
    CHECK_OUT_ITEM = "CheckOutItem"
    CHECK_OUT_ITEM_RESPONSE = "CheckOutItemResponse"
    CHECK_IN_ITEM = "CheckInItem"
    CHECK_IN_ITEM_RESPONSE = "CheckInItemResponse"
    ACCEPT_ITEM = "AcceptItem"
    ACCEPT_ITEM_RESPONSE = "AcceptItemResponse"

    # Item Services
    ITEM_SHIPPED = "ItemShipped"
    ITEM_SHIPPED_RESPONSE = "ItemShippedResponse"
    ITEM_RECEIVED = "ItemReceived"
    ITEM_RECEIVED_RESPONSE = "ItemReceivedResponse"

    # Update Services
    UPDATE_REQUEST_ITEM = "UpdateRequestItem"
    UPDATE_REQUEST_ITEM_RESPONSE = "UpdateRequestItemResponse"


class NCIPRequestType(str, Enum):
    """Types of ILL requests."""

    LOAN = "Loan"
    COPY = "Copy"
    COPY_NON_RETURNABLE = "CopyNonReturnable"


class NCIPProblemType(str, Enum):
    """NCIP standard problem types."""

    UNKNOWN_ITEM = "Unknown Item"
    UNKNOWN_USER = "Unknown User"
    USER_BLOCKED = "User Blocked"
    ITEM_NOT_AVAILABLE = "Item Not Available"
    ITEM_NOT_CHECKED_OUT = "Item Not Checked Out"
    REQUEST_ALREADY_EXISTS = "Request Already Exists"
    NO_SUCH_REQUEST = "No Such Request"
    INVALID_MESSAGE = "Invalid Message"
    GENERAL_PROCESSING_ERROR = "General Processing Error"
    AUTHENTICATION_FAILED = "Authentication Failed"


@dataclass
class NCIPAgencyId:
    """Identifies a library/agency in NCIP messages."""

    agency_id: str
    agency_id_type: str = "ISIL"  # ISO 15511 Library Identifier

    def to_xml(self, parent: ET.Element) -> ET.Element:
        """Convert to XML element."""
        agency = ET.SubElement(parent, f"{NCIP_NS_PREFIX}AgencyId")
        id_type = ET.SubElement(agency, f"{NCIP_NS_PREFIX}AgencyIdType")
        id_type.text = self.agency_id_type
        id_value = ET.SubElement(agency, f"{NCIP_NS_PREFIX}AgencyIdValue")
        id_value.text = self.agency_id
        return agency

    @classmethod
    def from_xml(cls, element: ET.Element) -> "NCIPAgencyId":
        """Parse from XML element."""
        id_type_elem = element.find(f"{NCIP_NS_PREFIX}AgencyIdType")
        id_value_elem = element.find(f"{NCIP_NS_PREFIX}AgencyIdValue")
        return cls(
            agency_id=id_value_elem.text if id_value_elem is not None else "",
            agency_id_type=id_type_elem.text if id_type_elem is not None else "ISIL",
        )


@dataclass
class NCIPItemId:
    """Identifies an item in NCIP messages."""

    item_identifier: str
    agency_id: Optional[NCIPAgencyId] = None
    item_identifier_type: str = "Barcode"

    def to_xml(self, parent: ET.Element) -> ET.Element:
        """Convert to XML element."""
        item_id = ET.SubElement(parent, f"{NCIP_NS_PREFIX}ItemId")
        if self.agency_id:
            self.agency_id.to_xml(item_id)
        id_type = ET.SubElement(item_id, f"{NCIP_NS_PREFIX}ItemIdentifierType")
        id_type.text = self.item_identifier_type
        id_value = ET.SubElement(item_id, f"{NCIP_NS_PREFIX}ItemIdentifierValue")
        id_value.text = self.item_identifier
        return item_id

    @classmethod
    def from_xml(cls, element: ET.Element) -> "NCIPItemId":
        """Parse from XML element."""
        agency_elem = element.find(f"{NCIP_NS_PREFIX}AgencyId")
        id_type_elem = element.find(f"{NCIP_NS_PREFIX}ItemIdentifierType")
        id_value_elem = element.find(f"{NCIP_NS_PREFIX}ItemIdentifierValue")
        return cls(
            item_identifier=id_value_elem.text if id_value_elem is not None else "",
            agency_id=NCIPAgencyId.from_xml(agency_elem) if agency_elem is not None else None,
            item_identifier_type=id_type_elem.text if id_type_elem is not None else "Barcode",
        )


@dataclass
class NCIPUserId:
    """Identifies a user/patron in NCIP messages."""

    user_identifier: str
    agency_id: Optional[NCIPAgencyId] = None
    user_identifier_type: str = "Barcode"

    def to_xml(self, parent: ET.Element) -> ET.Element:
        """Convert to XML element."""
        user_id = ET.SubElement(parent, f"{NCIP_NS_PREFIX}UserId")
        if self.agency_id:
            self.agency_id.to_xml(user_id)
        id_type = ET.SubElement(user_id, f"{NCIP_NS_PREFIX}UserIdentifierType")
        id_type.text = self.user_identifier_type
        id_value = ET.SubElement(user_id, f"{NCIP_NS_PREFIX}UserIdentifierValue")
        id_value.text = self.user_identifier
        return user_id

    @classmethod
    def from_xml(cls, element: ET.Element) -> "NCIPUserId":
        """Parse from XML element."""
        agency_elem = element.find(f"{NCIP_NS_PREFIX}AgencyId")
        id_type_elem = element.find(f"{NCIP_NS_PREFIX}UserIdentifierType")
        id_value_elem = element.find(f"{NCIP_NS_PREFIX}UserIdentifierValue")
        return cls(
            user_identifier=id_value_elem.text if id_value_elem is not None else "",
            agency_id=NCIPAgencyId.from_xml(agency_elem) if agency_elem is not None else None,
            user_identifier_type=id_type_elem.text if id_type_elem is not None else "Barcode",
        )


@dataclass
class NCIPProblem:
    """NCIP problem/error element."""

    problem_type: NCIPProblemType
    problem_detail: Optional[str] = None
    problem_element: Optional[str] = None
    problem_value: Optional[str] = None

    def to_xml(self, parent: ET.Element) -> ET.Element:
        """Convert to XML element."""
        problem = ET.SubElement(parent, f"{NCIP_NS_PREFIX}Problem")
        ptype = ET.SubElement(problem, f"{NCIP_NS_PREFIX}ProblemType")
        ptype.text = str(self.problem_type)
        if self.problem_detail:
            detail = ET.SubElement(problem, f"{NCIP_NS_PREFIX}ProblemDetail")
            detail.text = self.problem_detail
        if self.problem_element:
            elem = ET.SubElement(problem, f"{NCIP_NS_PREFIX}ProblemElement")
            elem.text = self.problem_element
        if self.problem_value:
            val = ET.SubElement(problem, f"{NCIP_NS_PREFIX}ProblemValue")
            val.text = self.problem_value
        return problem

    @classmethod
    def from_xml(cls, element: ET.Element) -> "NCIPProblem":
        """Parse from XML element."""
        ptype_elem = element.find(f"{NCIP_NS_PREFIX}ProblemType")
        detail_elem = element.find(f"{NCIP_NS_PREFIX}ProblemDetail")
        pelem_elem = element.find(f"{NCIP_NS_PREFIX}ProblemElement")
        pval_elem = element.find(f"{NCIP_NS_PREFIX}ProblemValue")

        problem_type = NCIPProblemType.GENERAL_PROCESSING_ERROR
        if ptype_elem is not None and ptype_elem.text:
            try:
                problem_type = NCIPProblemType(ptype_elem.text)
            except ValueError:
                logger.warning("Unknown NCIP problem type: %s", ptype_elem.text)
                pass

        return cls(
            problem_type=problem_type,
            problem_detail=detail_elem.text if detail_elem is not None else None,
            problem_element=pelem_elem.text if pelem_elem is not None else None,
            problem_value=pval_elem.text if pval_elem is not None else None,
        )


@dataclass
class BibliographicDescription:
    """Bibliographic information about an item."""

    title: Optional[str] = None
    author: Optional[str] = None
    publisher: Optional[str] = None
    publication_date: Optional[str] = None
    isbn: Optional[str] = None
    issn: Optional[str] = None
    edition: Optional[str] = None
    language: Optional[str] = None
    medium_type: Optional[str] = None

    def to_xml(self, parent: ET.Element) -> ET.Element:
        """Convert to XML element."""
        bib = ET.SubElement(parent, f"{NCIP_NS_PREFIX}BibliographicDescription")
        if self.title:
            title = ET.SubElement(bib, f"{NCIP_NS_PREFIX}Title")
            title.text = self.title
        if self.author:
            author = ET.SubElement(bib, f"{NCIP_NS_PREFIX}Author")
            author.text = self.author
        if self.publisher:
            publisher = ET.SubElement(bib, f"{NCIP_NS_PREFIX}Publisher")
            publisher.text = self.publisher
        if self.publication_date:
            pubdate = ET.SubElement(bib, f"{NCIP_NS_PREFIX}PublicationDate")
            pubdate.text = self.publication_date
        if self.isbn:
            bibid = ET.SubElement(bib, f"{NCIP_NS_PREFIX}BibliographicItemId")
            id_code = ET.SubElement(bibid, f"{NCIP_NS_PREFIX}BibliographicItemIdentifierCode")
            id_code.text = "ISBN"
            id_value = ET.SubElement(bibid, f"{NCIP_NS_PREFIX}BibliographicItemIdentifier")
            id_value.text = self.isbn
        if self.issn:
            bibid = ET.SubElement(bib, f"{NCIP_NS_PREFIX}BibliographicItemId")
            id_code = ET.SubElement(bibid, f"{NCIP_NS_PREFIX}BibliographicItemIdentifierCode")
            id_code.text = "ISSN"
            id_value = ET.SubElement(bibid, f"{NCIP_NS_PREFIX}BibliographicItemIdentifier")
            id_value.text = self.issn
        if self.edition:
            edition = ET.SubElement(bib, f"{NCIP_NS_PREFIX}Edition")
            edition.text = self.edition
        if self.language:
            lang = ET.SubElement(bib, f"{NCIP_NS_PREFIX}Language")
            lang.text = self.language
        if self.medium_type:
            medium = ET.SubElement(bib, f"{NCIP_NS_PREFIX}MediumType")
            medium.text = self.medium_type
        return bib

    @classmethod
    def from_xml(cls, element: ET.Element) -> "BibliographicDescription":
        """Parse from XML element."""
        title_elem = element.find(f"{NCIP_NS_PREFIX}Title")
        author_elem = element.find(f"{NCIP_NS_PREFIX}Author")
        publisher_elem = element.find(f"{NCIP_NS_PREFIX}Publisher")
        pubdate_elem = element.find(f"{NCIP_NS_PREFIX}PublicationDate")
        edition_elem = element.find(f"{NCIP_NS_PREFIX}Edition")
        lang_elem = element.find(f"{NCIP_NS_PREFIX}Language")
        medium_elem = element.find(f"{NCIP_NS_PREFIX}MediumType")

        # Extract ISBN/ISSN from BibliographicItemId elements
        isbn = None
        issn = None
        for bibid in element.findall(f"{NCIP_NS_PREFIX}BibliographicItemId"):
            code_elem = bibid.find(f"{NCIP_NS_PREFIX}BibliographicItemIdentifierCode")
            value_elem = bibid.find(f"{NCIP_NS_PREFIX}BibliographicItemIdentifier")
            if code_elem is not None and value_elem is not None:
                if code_elem.text == "ISBN":
                    isbn = value_elem.text
                elif code_elem.text == "ISSN":
                    issn = value_elem.text

        return cls(
            title=title_elem.text if title_elem is not None else None,
            author=author_elem.text if author_elem is not None else None,
            publisher=publisher_elem.text if publisher_elem is not None else None,
            publication_date=pubdate_elem.text if pubdate_elem is not None else None,
            isbn=isbn,
            issn=issn,
            edition=edition_elem.text if edition_elem is not None else None,
            language=lang_elem.text if lang_elem is not None else None,
            medium_type=medium_elem.text if medium_elem is not None else None,
        )


@dataclass
class NCIPMessage:
    """Base class for NCIP messages."""

    message_type: NCIPMessageType
    from_agency: Optional[NCIPAgencyId] = None
    to_agency: Optional[NCIPAgencyId] = None

    def to_xml(self) -> str:
        """Convert message to XML string."""
        root = ET.Element(
            f"{NCIP_NS_PREFIX}NCIPMessage",
            attrib={
                "xmlns": NCIP_NS,
                "version": "http://www.niso.org/schemas/ncip/v2_02/ncip_v2_02.xsd",
            },
        )
        self._build_xml(root)
        return ET.tostring(root, encoding="unicode", xml_declaration=True)

    def _build_xml(self, root: ET.Element) -> None:
        """Build the XML structure. Override in subclasses."""
        pass

    @classmethod
    def from_xml(cls, xml_string: str) -> "NCIPMessage":
        """Parse XML string into appropriate message type."""
        root = ET.fromstring(xml_string)
        # Remove namespace prefix for easier parsing
        for elem in root.iter():
            if elem.tag.startswith(NCIP_NS_PREFIX):
                elem.tag = elem.tag[len(NCIP_NS_PREFIX):]

        # Determine message type from first child element
        for child in root:
            msg_type_str = child.tag
            if msg_type_str in [t.value for t in NCIPMessageType]:
                msg_type = NCIPMessageType(msg_type_str)
                return cls._parse_message(msg_type, child)

        raise ValueError("Unknown NCIP message type")

    @classmethod
    def _parse_message(cls, msg_type: NCIPMessageType, element: ET.Element) -> "NCIPMessage":
        """Parse specific message type."""
        parsers = {
            NCIPMessageType.LOOKUP_ITEM: LookupItemRequest.parse,
            NCIPMessageType.LOOKUP_ITEM_RESPONSE: LookupItemResponse.parse,
            NCIPMessageType.LOOKUP_USER: LookupUserRequest.parse,
            NCIPMessageType.LOOKUP_USER_RESPONSE: LookupUserResponse.parse,
            NCIPMessageType.REQUEST_ITEM: RequestItemRequest.parse,
            NCIPMessageType.REQUEST_ITEM_RESPONSE: RequestItemResponse.parse,
            NCIPMessageType.CHECK_OUT_ITEM: CheckOutItemRequest.parse,
            NCIPMessageType.CHECK_OUT_ITEM_RESPONSE: CheckOutItemResponse.parse,
            NCIPMessageType.CHECK_IN_ITEM: CheckInItemRequest.parse,
            NCIPMessageType.CHECK_IN_ITEM_RESPONSE: CheckInItemResponse.parse,
            NCIPMessageType.ACCEPT_ITEM: AcceptItemRequest.parse,
            NCIPMessageType.ACCEPT_ITEM_RESPONSE: AcceptItemResponse.parse,
            NCIPMessageType.CANCEL_REQUEST_ITEM: CancelRequestItemRequest.parse,
            NCIPMessageType.CANCEL_REQUEST_ITEM_RESPONSE: CancelRequestItemResponse.parse,
        }
        parser = parsers.get(msg_type)
        if parser:
            return parser(element)
        raise ValueError(f"No parser for message type: {msg_type}")


@dataclass
class LookupItemRequest(NCIPMessage):
    """Request to look up item information."""

    item_id: NCIPItemId = field(default_factory=lambda: NCIPItemId(""))
    item_element_types: list[str] = field(default_factory=list)

    def __post_init__(self):
        self.message_type = NCIPMessageType.LOOKUP_ITEM

    def _build_xml(self, root: ET.Element) -> None:
        lookup = ET.SubElement(root, f"{NCIP_NS_PREFIX}LookupItem")
        if self.from_agency:
            init = ET.SubElement(lookup, f"{NCIP_NS_PREFIX}InitiationHeader")
            from_agency = ET.SubElement(init, f"{NCIP_NS_PREFIX}FromAgencyId")
            self.from_agency.to_xml(from_agency)
            if self.to_agency:
                to_agency = ET.SubElement(init, f"{NCIP_NS_PREFIX}ToAgencyId")
                self.to_agency.to_xml(to_agency)
        self.item_id.to_xml(lookup)
        for elem_type in self.item_element_types:
            elem = ET.SubElement(lookup, f"{NCIP_NS_PREFIX}ItemElementType")
            elem.text = elem_type

    @classmethod
    def parse(cls, element: ET.Element) -> "LookupItemRequest":
        item_id_elem = element.find("ItemId")
        item_id = NCIPItemId.from_xml(item_id_elem) if item_id_elem is not None else NCIPItemId("")
        elem_types = [e.text for e in element.findall("ItemElementType") if e.text]
        return cls(item_id=item_id, item_element_types=elem_types)


@dataclass
class LookupItemResponse(NCIPMessage):
    """Response to item lookup request."""

    item_id: Optional[NCIPItemId] = None
    bibliographic_description: Optional[BibliographicDescription] = None
    circulation_status: Optional[str] = None
    item_description: Optional[str] = None
    hold_queue_length: Optional[int] = None
    problem: Optional[NCIPProblem] = None

    def __post_init__(self):
        self.message_type = NCIPMessageType.LOOKUP_ITEM_RESPONSE

    def _build_xml(self, root: ET.Element) -> None:
        response = ET.SubElement(root, f"{NCIP_NS_PREFIX}LookupItemResponse")
        if self.problem:
            self.problem.to_xml(response)
        else:
            if self.item_id:
                self.item_id.to_xml(response)
            if self.bibliographic_description:
                item_opt = ET.SubElement(response, f"{NCIP_NS_PREFIX}ItemOptionalFields")
                self.bibliographic_description.to_xml(item_opt)
                if self.circulation_status:
                    circ = ET.SubElement(item_opt, f"{NCIP_NS_PREFIX}CirculationStatus")
                    circ.text = self.circulation_status
                if self.hold_queue_length is not None:
                    hold = ET.SubElement(item_opt, f"{NCIP_NS_PREFIX}HoldQueueLength")
                    hold.text = str(self.hold_queue_length)

    @classmethod
    def parse(cls, element: ET.Element) -> "LookupItemResponse":
        problem_elem = element.find("Problem")
        if problem_elem is not None:
            return cls(problem=NCIPProblem.from_xml(problem_elem))

        item_id_elem = element.find("ItemId")
        item_id = NCIPItemId.from_xml(item_id_elem) if item_id_elem is not None else None

        bib_elem = element.find(".//BibliographicDescription")
        bib_desc = BibliographicDescription.from_xml(bib_elem) if bib_elem is not None else None

        circ_elem = element.find(".//CirculationStatus")
        hold_elem = element.find(".//HoldQueueLength")

        return cls(
            item_id=item_id,
            bibliographic_description=bib_desc,
            circulation_status=circ_elem.text if circ_elem is not None else None,
            hold_queue_length=int(hold_elem.text) if hold_elem is not None and hold_elem.text else None,
        )


@dataclass
class LookupUserRequest(NCIPMessage):
    """Request to look up user/patron information."""

    user_id: NCIPUserId = field(default_factory=lambda: NCIPUserId(""))
    user_element_types: list[str] = field(default_factory=list)

    def __post_init__(self):
        self.message_type = NCIPMessageType.LOOKUP_USER

    def _build_xml(self, root: ET.Element) -> None:
        lookup = ET.SubElement(root, f"{NCIP_NS_PREFIX}LookupUser")
        if self.from_agency:
            init = ET.SubElement(lookup, f"{NCIP_NS_PREFIX}InitiationHeader")
            from_agency = ET.SubElement(init, f"{NCIP_NS_PREFIX}FromAgencyId")
            self.from_agency.to_xml(from_agency)
            if self.to_agency:
                to_agency = ET.SubElement(init, f"{NCIP_NS_PREFIX}ToAgencyId")
                self.to_agency.to_xml(to_agency)
        self.user_id.to_xml(lookup)
        for elem_type in self.user_element_types:
            elem = ET.SubElement(lookup, f"{NCIP_NS_PREFIX}UserElementType")
            elem.text = elem_type

    @classmethod
    def parse(cls, element: ET.Element) -> "LookupUserRequest":
        user_id_elem = element.find("UserId")
        user_id = NCIPUserId.from_xml(user_id_elem) if user_id_elem is not None else NCIPUserId("")
        elem_types = [e.text for e in element.findall("UserElementType") if e.text]
        return cls(user_id=user_id, user_element_types=elem_types)


@dataclass
class LookupUserResponse(NCIPMessage):
    """Response to user lookup request."""

    user_id: Optional[NCIPUserId] = None
    user_name: Optional[str] = None
    user_address: Optional[str] = None
    user_email: Optional[str] = None
    user_privilege_status: Optional[str] = None
    block_or_trap: list[str] = field(default_factory=list)
    problem: Optional[NCIPProblem] = None

    def __post_init__(self):
        self.message_type = NCIPMessageType.LOOKUP_USER_RESPONSE

    def _build_xml(self, root: ET.Element) -> None:
        response = ET.SubElement(root, f"{NCIP_NS_PREFIX}LookupUserResponse")
        if self.problem:
            self.problem.to_xml(response)
        else:
            if self.user_id:
                self.user_id.to_xml(response)
            if self.user_name:
                user_opt = ET.SubElement(response, f"{NCIP_NS_PREFIX}UserOptionalFields")
                name_info = ET.SubElement(user_opt, f"{NCIP_NS_PREFIX}NameInformation")
                personal = ET.SubElement(name_info, f"{NCIP_NS_PREFIX}PersonalNameInformation")
                unstr = ET.SubElement(personal, f"{NCIP_NS_PREFIX}UnstructuredPersonalUserName")
                unstr.text = self.user_name
            if self.user_privilege_status:
                priv = ET.SubElement(response, f"{NCIP_NS_PREFIX}UserPrivilegeStatus")
                status = ET.SubElement(priv, f"{NCIP_NS_PREFIX}UserPrivilegeStatusType")
                status.text = self.user_privilege_status
            for block in self.block_or_trap:
                block_elem = ET.SubElement(response, f"{NCIP_NS_PREFIX}BlockOrTrap")
                type_elem = ET.SubElement(block_elem, f"{NCIP_NS_PREFIX}BlockOrTrapType")
                type_elem.text = block

    @classmethod
    def parse(cls, element: ET.Element) -> "LookupUserResponse":
        problem_elem = element.find("Problem")
        if problem_elem is not None:
            return cls(problem=NCIPProblem.from_xml(problem_elem))

        user_id_elem = element.find("UserId")
        user_id = NCIPUserId.from_xml(user_id_elem) if user_id_elem is not None else None

        name_elem = element.find(".//UnstructuredPersonalUserName")
        status_elem = element.find(".//UserPrivilegeStatusType")
        blocks = [b.find("BlockOrTrapType").text for b in element.findall("BlockOrTrap")
                  if b.find("BlockOrTrapType") is not None and b.find("BlockOrTrapType").text]

        return cls(
            user_id=user_id,
            user_name=name_elem.text if name_elem is not None else None,
            user_privilege_status=status_elem.text if status_elem is not None else None,
            block_or_trap=blocks,
        )


@dataclass
class RequestItemRequest(NCIPMessage):
    """Request to place an ILL request for an item."""

    user_id: NCIPUserId = field(default_factory=lambda: NCIPUserId(""))
    item_id: Optional[NCIPItemId] = None
    bibliographic_description: Optional[BibliographicDescription] = None
    request_type: NCIPRequestType = NCIPRequestType.LOAN
    need_before_date: Optional[datetime] = None
    pickup_location: Optional[str] = None
    request_scope_type: str = "Bibliographic Item"

    def __post_init__(self):
        self.message_type = NCIPMessageType.REQUEST_ITEM

    def _build_xml(self, root: ET.Element) -> None:
        request = ET.SubElement(root, f"{NCIP_NS_PREFIX}RequestItem")
        if self.from_agency:
            init = ET.SubElement(request, f"{NCIP_NS_PREFIX}InitiationHeader")
            from_agency = ET.SubElement(init, f"{NCIP_NS_PREFIX}FromAgencyId")
            self.from_agency.to_xml(from_agency)
            if self.to_agency:
                to_agency = ET.SubElement(init, f"{NCIP_NS_PREFIX}ToAgencyId")
                self.to_agency.to_xml(to_agency)
        self.user_id.to_xml(request)
        if self.item_id:
            self.item_id.to_xml(request)
        if self.bibliographic_description:
            bib_info = ET.SubElement(request, f"{NCIP_NS_PREFIX}BibliographicId")
            self.bibliographic_description.to_xml(bib_info)
        req_type = ET.SubElement(request, f"{NCIP_NS_PREFIX}RequestType")
        req_type.text = str(self.request_type)
        scope = ET.SubElement(request, f"{NCIP_NS_PREFIX}RequestScopeType")
        scope.text = self.request_scope_type
        if self.need_before_date:
            need = ET.SubElement(request, f"{NCIP_NS_PREFIX}NeedBeforeDate")
            need.text = self.need_before_date.isoformat()
        if self.pickup_location:
            pickup = ET.SubElement(request, f"{NCIP_NS_PREFIX}PickupLocation")
            pickup.text = self.pickup_location

    @classmethod
    def parse(cls, element: ET.Element) -> "RequestItemRequest":
        user_id_elem = element.find("UserId")
        user_id = NCIPUserId.from_xml(user_id_elem) if user_id_elem is not None else NCIPUserId("")

        item_id_elem = element.find("ItemId")
        item_id = NCIPItemId.from_xml(item_id_elem) if item_id_elem is not None else None

        bib_elem = element.find(".//BibliographicDescription")
        bib_desc = BibliographicDescription.from_xml(bib_elem) if bib_elem is not None else None

        req_type_elem = element.find("RequestType")
        req_type = NCIPRequestType.LOAN
        if req_type_elem is not None and req_type_elem.text:
            try:
                req_type = NCIPRequestType(req_type_elem.text)
            except ValueError:
                logger.warning("Unknown NCIP request type: %s", req_type_elem.text)
                pass

        need_elem = element.find("NeedBeforeDate")
        need_date = None
        if need_elem is not None and need_elem.text:
            try:
                need_date = datetime.fromisoformat(need_elem.text)
            except ValueError:
                logger.warning("Failed to parse NCIP NeedBeforeDate: %s", need_elem.text)
                pass

        pickup_elem = element.find("PickupLocation")

        return cls(
            user_id=user_id,
            item_id=item_id,
            bibliographic_description=bib_desc,
            request_type=req_type,
            need_before_date=need_date,
            pickup_location=pickup_elem.text if pickup_elem is not None else None,
        )


@dataclass
class RequestItemResponse(NCIPMessage):
    """Response to ILL request."""

    request_id: Optional[str] = None
    item_id: Optional[NCIPItemId] = None
    user_id: Optional[NCIPUserId] = None
    request_type: Optional[NCIPRequestType] = None
    date_available: Optional[datetime] = None
    hold_queue_position: Optional[int] = None
    problem: Optional[NCIPProblem] = None

    def __post_init__(self):
        self.message_type = NCIPMessageType.REQUEST_ITEM_RESPONSE

    def _build_xml(self, root: ET.Element) -> None:
        response = ET.SubElement(root, f"{NCIP_NS_PREFIX}RequestItemResponse")
        if self.problem:
            self.problem.to_xml(response)
        else:
            if self.request_id:
                req_id = ET.SubElement(response, f"{NCIP_NS_PREFIX}RequestId")
                req_id_val = ET.SubElement(req_id, f"{NCIP_NS_PREFIX}RequestIdentifierValue")
                req_id_val.text = self.request_id
            if self.item_id:
                self.item_id.to_xml(response)
            if self.user_id:
                self.user_id.to_xml(response)
            if self.request_type:
                req_type = ET.SubElement(response, f"{NCIP_NS_PREFIX}RequestType")
                req_type.text = str(self.request_type)
            if self.hold_queue_position is not None:
                pos = ET.SubElement(response, f"{NCIP_NS_PREFIX}HoldQueuePosition")
                pos.text = str(self.hold_queue_position)

    @classmethod
    def parse(cls, element: ET.Element) -> "RequestItemResponse":
        problem_elem = element.find("Problem")
        if problem_elem is not None:
            return cls(problem=NCIPProblem.from_xml(problem_elem))

        req_id_elem = element.find(".//RequestIdentifierValue")
        item_id_elem = element.find("ItemId")
        user_id_elem = element.find("UserId")
        req_type_elem = element.find("RequestType")
        pos_elem = element.find("HoldQueuePosition")

        req_type = None
        if req_type_elem is not None and req_type_elem.text:
            try:
                req_type = NCIPRequestType(req_type_elem.text)
            except ValueError:
                logger.warning("Unknown NCIP request type in RequestItemResponse: %s", req_type_elem.text)
                pass

        return cls(
            request_id=req_id_elem.text if req_id_elem is not None else None,
            item_id=NCIPItemId.from_xml(item_id_elem) if item_id_elem is not None else None,
            user_id=NCIPUserId.from_xml(user_id_elem) if user_id_elem is not None else None,
            request_type=req_type,
            hold_queue_position=int(pos_elem.text) if pos_elem is not None and pos_elem.text else None,
        )


@dataclass
class CheckOutItemRequest(NCIPMessage):
    """Request to check out an ILL item."""

    user_id: NCIPUserId = field(default_factory=lambda: NCIPUserId(""))
    item_id: NCIPItemId = field(default_factory=lambda: NCIPItemId(""))
    request_id: Optional[str] = None
    desired_date_due: Optional[datetime] = None

    def __post_init__(self):
        self.message_type = NCIPMessageType.CHECK_OUT_ITEM

    def _build_xml(self, root: ET.Element) -> None:
        checkout = ET.SubElement(root, f"{NCIP_NS_PREFIX}CheckOutItem")
        if self.from_agency:
            init = ET.SubElement(checkout, f"{NCIP_NS_PREFIX}InitiationHeader")
            from_agency = ET.SubElement(init, f"{NCIP_NS_PREFIX}FromAgencyId")
            self.from_agency.to_xml(from_agency)
            if self.to_agency:
                to_agency = ET.SubElement(init, f"{NCIP_NS_PREFIX}ToAgencyId")
                self.to_agency.to_xml(to_agency)
        self.user_id.to_xml(checkout)
        self.item_id.to_xml(checkout)
        if self.request_id:
            req_id = ET.SubElement(checkout, f"{NCIP_NS_PREFIX}RequestId")
            req_id_val = ET.SubElement(req_id, f"{NCIP_NS_PREFIX}RequestIdentifierValue")
            req_id_val.text = self.request_id
        if self.desired_date_due:
            due = ET.SubElement(checkout, f"{NCIP_NS_PREFIX}DesiredDateDue")
            due.text = self.desired_date_due.isoformat()

    @classmethod
    def parse(cls, element: ET.Element) -> "CheckOutItemRequest":
        user_id_elem = element.find("UserId")
        item_id_elem = element.find("ItemId")
        req_id_elem = element.find(".//RequestIdentifierValue")
        due_elem = element.find("DesiredDateDue")

        due_date = None
        if due_elem is not None and due_elem.text:
            try:
                due_date = datetime.fromisoformat(due_elem.text)
            except ValueError:
                logger.warning("Failed to parse NCIP DesiredDateDue: %s", due_elem.text)
                pass

        return cls(
            user_id=NCIPUserId.from_xml(user_id_elem) if user_id_elem is not None else NCIPUserId(""),
            item_id=NCIPItemId.from_xml(item_id_elem) if item_id_elem is not None else NCIPItemId(""),
            request_id=req_id_elem.text if req_id_elem is not None else None,
            desired_date_due=due_date,
        )


@dataclass
class CheckOutItemResponse(NCIPMessage):
    """Response to checkout request."""

    item_id: Optional[NCIPItemId] = None
    user_id: Optional[NCIPUserId] = None
    date_due: Optional[datetime] = None
    renewal_count: Optional[int] = None
    problem: Optional[NCIPProblem] = None

    def __post_init__(self):
        self.message_type = NCIPMessageType.CHECK_OUT_ITEM_RESPONSE

    def _build_xml(self, root: ET.Element) -> None:
        response = ET.SubElement(root, f"{NCIP_NS_PREFIX}CheckOutItemResponse")
        if self.problem:
            self.problem.to_xml(response)
        else:
            if self.item_id:
                self.item_id.to_xml(response)
            if self.user_id:
                self.user_id.to_xml(response)
            if self.date_due:
                due = ET.SubElement(response, f"{NCIP_NS_PREFIX}DateDue")
                due.text = self.date_due.isoformat()
            if self.renewal_count is not None:
                renew = ET.SubElement(response, f"{NCIP_NS_PREFIX}RenewalCount")
                renew.text = str(self.renewal_count)

    @classmethod
    def parse(cls, element: ET.Element) -> "CheckOutItemResponse":
        problem_elem = element.find("Problem")
        if problem_elem is not None:
            return cls(problem=NCIPProblem.from_xml(problem_elem))

        item_id_elem = element.find("ItemId")
        user_id_elem = element.find("UserId")
        due_elem = element.find("DateDue")
        renew_elem = element.find("RenewalCount")

        due_date = None
        if due_elem is not None and due_elem.text:
            try:
                due_date = datetime.fromisoformat(due_elem.text)
            except ValueError:
                logger.warning("Failed to parse NCIP DateDue: %s", due_elem.text)
                pass

        return cls(
            item_id=NCIPItemId.from_xml(item_id_elem) if item_id_elem is not None else None,
            user_id=NCIPUserId.from_xml(user_id_elem) if user_id_elem is not None else None,
            date_due=due_date,
            renewal_count=int(renew_elem.text) if renew_elem is not None and renew_elem.text else None,
        )


@dataclass
class CheckInItemRequest(NCIPMessage):
    """Request to check in an ILL item."""

    item_id: NCIPItemId = field(default_factory=lambda: NCIPItemId(""))
    request_id: Optional[str] = None
    item_element_types: list[str] = field(default_factory=list)

    def __post_init__(self):
        self.message_type = NCIPMessageType.CHECK_IN_ITEM

    def _build_xml(self, root: ET.Element) -> None:
        checkin = ET.SubElement(root, f"{NCIP_NS_PREFIX}CheckInItem")
        if self.from_agency:
            init = ET.SubElement(checkin, f"{NCIP_NS_PREFIX}InitiationHeader")
            from_agency = ET.SubElement(init, f"{NCIP_NS_PREFIX}FromAgencyId")
            self.from_agency.to_xml(from_agency)
            if self.to_agency:
                to_agency = ET.SubElement(init, f"{NCIP_NS_PREFIX}ToAgencyId")
                self.to_agency.to_xml(to_agency)
        self.item_id.to_xml(checkin)
        if self.request_id:
            req_id = ET.SubElement(checkin, f"{NCIP_NS_PREFIX}RequestId")
            req_id_val = ET.SubElement(req_id, f"{NCIP_NS_PREFIX}RequestIdentifierValue")
            req_id_val.text = self.request_id

    @classmethod
    def parse(cls, element: ET.Element) -> "CheckInItemRequest":
        item_id_elem = element.find("ItemId")
        req_id_elem = element.find(".//RequestIdentifierValue")

        return cls(
            item_id=NCIPItemId.from_xml(item_id_elem) if item_id_elem is not None else NCIPItemId(""),
            request_id=req_id_elem.text if req_id_elem is not None else None,
        )


@dataclass
class CheckInItemResponse(NCIPMessage):
    """Response to checkin request."""

    item_id: Optional[NCIPItemId] = None
    routing_information: Optional[str] = None
    problem: Optional[NCIPProblem] = None

    def __post_init__(self):
        self.message_type = NCIPMessageType.CHECK_IN_ITEM_RESPONSE

    def _build_xml(self, root: ET.Element) -> None:
        response = ET.SubElement(root, f"{NCIP_NS_PREFIX}CheckInItemResponse")
        if self.problem:
            self.problem.to_xml(response)
        else:
            if self.item_id:
                self.item_id.to_xml(response)
            if self.routing_information:
                routing = ET.SubElement(response, f"{NCIP_NS_PREFIX}RoutingInformation")
                routing_dest = ET.SubElement(routing, f"{NCIP_NS_PREFIX}RoutingInstructions")
                routing_dest.text = self.routing_information

    @classmethod
    def parse(cls, element: ET.Element) -> "CheckInItemResponse":
        problem_elem = element.find("Problem")
        if problem_elem is not None:
            return cls(problem=NCIPProblem.from_xml(problem_elem))

        item_id_elem = element.find("ItemId")
        routing_elem = element.find(".//RoutingInstructions")

        return cls(
            item_id=NCIPItemId.from_xml(item_id_elem) if item_id_elem is not None else None,
            routing_information=routing_elem.text if routing_elem is not None else None,
        )


@dataclass
class AcceptItemRequest(NCIPMessage):
    """Request to accept an incoming ILL item from another library."""

    item_id: NCIPItemId = field(default_factory=lambda: NCIPItemId(""))
    request_id: Optional[str] = None
    user_id: Optional[NCIPUserId] = None
    pickup_location: Optional[str] = None
    date_for_return: Optional[datetime] = None
    bibliographic_description: Optional[BibliographicDescription] = None

    def __post_init__(self):
        self.message_type = NCIPMessageType.ACCEPT_ITEM

    def _build_xml(self, root: ET.Element) -> None:
        accept = ET.SubElement(root, f"{NCIP_NS_PREFIX}AcceptItem")
        if self.from_agency:
            init = ET.SubElement(accept, f"{NCIP_NS_PREFIX}InitiationHeader")
            from_agency = ET.SubElement(init, f"{NCIP_NS_PREFIX}FromAgencyId")
            self.from_agency.to_xml(from_agency)
            if self.to_agency:
                to_agency = ET.SubElement(init, f"{NCIP_NS_PREFIX}ToAgencyId")
                self.to_agency.to_xml(to_agency)
        self.item_id.to_xml(accept)
        if self.request_id:
            req_id = ET.SubElement(accept, f"{NCIP_NS_PREFIX}RequestId")
            req_id_val = ET.SubElement(req_id, f"{NCIP_NS_PREFIX}RequestIdentifierValue")
            req_id_val.text = self.request_id
        if self.user_id:
            self.user_id.to_xml(accept)
        if self.pickup_location:
            pickup = ET.SubElement(accept, f"{NCIP_NS_PREFIX}PickupLocation")
            pickup.text = self.pickup_location
        if self.date_for_return:
            return_date = ET.SubElement(accept, f"{NCIP_NS_PREFIX}DateForReturn")
            return_date.text = self.date_for_return.isoformat()
        if self.bibliographic_description:
            item_opt = ET.SubElement(accept, f"{NCIP_NS_PREFIX}ItemOptionalFields")
            self.bibliographic_description.to_xml(item_opt)

    @classmethod
    def parse(cls, element: ET.Element) -> "AcceptItemRequest":
        item_id_elem = element.find("ItemId")
        req_id_elem = element.find(".//RequestIdentifierValue")
        user_id_elem = element.find("UserId")
        pickup_elem = element.find("PickupLocation")
        return_elem = element.find("DateForReturn")
        bib_elem = element.find(".//BibliographicDescription")

        return_date = None
        if return_elem is not None and return_elem.text:
            try:
                return_date = datetime.fromisoformat(return_elem.text)
            except ValueError:
                logger.warning("Failed to parse NCIP DateForReturn: %s", return_elem.text)
                pass

        return cls(
            item_id=NCIPItemId.from_xml(item_id_elem) if item_id_elem is not None else NCIPItemId(""),
            request_id=req_id_elem.text if req_id_elem is not None else None,
            user_id=NCIPUserId.from_xml(user_id_elem) if user_id_elem is not None else None,
            pickup_location=pickup_elem.text if pickup_elem is not None else None,
            date_for_return=return_date,
            bibliographic_description=BibliographicDescription.from_xml(bib_elem) if bib_elem is not None else None,
        )


@dataclass
class AcceptItemResponse(NCIPMessage):
    """Response to accept item request."""

    item_id: Optional[NCIPItemId] = None
    request_id: Optional[str] = None
    problem: Optional[NCIPProblem] = None

    def __post_init__(self):
        self.message_type = NCIPMessageType.ACCEPT_ITEM_RESPONSE

    def _build_xml(self, root: ET.Element) -> None:
        response = ET.SubElement(root, f"{NCIP_NS_PREFIX}AcceptItemResponse")
        if self.problem:
            self.problem.to_xml(response)
        else:
            if self.item_id:
                self.item_id.to_xml(response)
            if self.request_id:
                req_id = ET.SubElement(response, f"{NCIP_NS_PREFIX}RequestId")
                req_id_val = ET.SubElement(req_id, f"{NCIP_NS_PREFIX}RequestIdentifierValue")
                req_id_val.text = self.request_id

    @classmethod
    def parse(cls, element: ET.Element) -> "AcceptItemResponse":
        problem_elem = element.find("Problem")
        if problem_elem is not None:
            return cls(problem=NCIPProblem.from_xml(problem_elem))

        item_id_elem = element.find("ItemId")
        req_id_elem = element.find(".//RequestIdentifierValue")

        return cls(
            item_id=NCIPItemId.from_xml(item_id_elem) if item_id_elem is not None else None,
            request_id=req_id_elem.text if req_id_elem is not None else None,
        )


@dataclass
class CancelRequestItemRequest(NCIPMessage):
    """Request to cancel an ILL request."""

    user_id: Optional[NCIPUserId] = None
    item_id: Optional[NCIPItemId] = None
    request_id: Optional[str] = None
    request_type: Optional[NCIPRequestType] = None

    def __post_init__(self):
        self.message_type = NCIPMessageType.CANCEL_REQUEST_ITEM

    def _build_xml(self, root: ET.Element) -> None:
        cancel = ET.SubElement(root, f"{NCIP_NS_PREFIX}CancelRequestItem")
        if self.from_agency:
            init = ET.SubElement(cancel, f"{NCIP_NS_PREFIX}InitiationHeader")
            from_agency = ET.SubElement(init, f"{NCIP_NS_PREFIX}FromAgencyId")
            self.from_agency.to_xml(from_agency)
            if self.to_agency:
                to_agency = ET.SubElement(init, f"{NCIP_NS_PREFIX}ToAgencyId")
                self.to_agency.to_xml(to_agency)
        if self.user_id:
            self.user_id.to_xml(cancel)
        if self.item_id:
            self.item_id.to_xml(cancel)
        if self.request_id:
            req_id = ET.SubElement(cancel, f"{NCIP_NS_PREFIX}RequestId")
            req_id_val = ET.SubElement(req_id, f"{NCIP_NS_PREFIX}RequestIdentifierValue")
            req_id_val.text = self.request_id
        if self.request_type:
            req_type = ET.SubElement(cancel, f"{NCIP_NS_PREFIX}RequestType")
            req_type.text = str(self.request_type)

    @classmethod
    def parse(cls, element: ET.Element) -> "CancelRequestItemRequest":
        user_id_elem = element.find("UserId")
        item_id_elem = element.find("ItemId")
        req_id_elem = element.find(".//RequestIdentifierValue")
        req_type_elem = element.find("RequestType")

        req_type = None
        if req_type_elem is not None and req_type_elem.text:
            try:
                req_type = NCIPRequestType(req_type_elem.text)
            except ValueError:
                logger.warning("Unknown NCIP request type in CancelRequestItem: %s", req_type_elem.text)
                pass

        return cls(
            user_id=NCIPUserId.from_xml(user_id_elem) if user_id_elem is not None else None,
            item_id=NCIPItemId.from_xml(item_id_elem) if item_id_elem is not None else None,
            request_id=req_id_elem.text if req_id_elem is not None else None,
            request_type=req_type,
        )


@dataclass
class CancelRequestItemResponse(NCIPMessage):
    """Response to cancel request."""

    user_id: Optional[NCIPUserId] = None
    item_id: Optional[NCIPItemId] = None
    request_id: Optional[str] = None
    problem: Optional[NCIPProblem] = None

    def __post_init__(self):
        self.message_type = NCIPMessageType.CANCEL_REQUEST_ITEM_RESPONSE

    def _build_xml(self, root: ET.Element) -> None:
        response = ET.SubElement(root, f"{NCIP_NS_PREFIX}CancelRequestItemResponse")
        if self.problem:
            self.problem.to_xml(response)
        else:
            if self.user_id:
                self.user_id.to_xml(response)
            if self.item_id:
                self.item_id.to_xml(response)
            if self.request_id:
                req_id = ET.SubElement(response, f"{NCIP_NS_PREFIX}RequestId")
                req_id_val = ET.SubElement(req_id, f"{NCIP_NS_PREFIX}RequestIdentifierValue")
                req_id_val.text = self.request_id

    @classmethod
    def parse(cls, element: ET.Element) -> "CancelRequestItemResponse":
        problem_elem = element.find("Problem")
        if problem_elem is not None:
            return cls(problem=NCIPProblem.from_xml(problem_elem))

        user_id_elem = element.find("UserId")
        item_id_elem = element.find("ItemId")
        req_id_elem = element.find(".//RequestIdentifierValue")

        return cls(
            user_id=NCIPUserId.from_xml(user_id_elem) if user_id_elem is not None else None,
            item_id=NCIPItemId.from_xml(item_id_elem) if item_id_elem is not None else None,
            request_id=req_id_elem.text if req_id_elem is not None else None,
        )
