# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
NCIP (NISO Circulation Interchange Protocol) Service

Implements NCIP 2.0 for interlibrary loan operations between libraries.
"""

from .messages import (
    NCIPMessage,
    NCIPMessageType,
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
    NCIPProblem,
)
from .client import NCIPClient
from .service import NCIPService

__all__ = [
    "NCIPMessage",
    "NCIPMessageType",
    "LookupItemRequest",
    "LookupItemResponse",
    "LookupUserRequest",
    "LookupUserResponse",
    "RequestItemRequest",
    "RequestItemResponse",
    "CheckOutItemRequest",
    "CheckOutItemResponse",
    "CheckInItemRequest",
    "CheckInItemResponse",
    "AcceptItemRequest",
    "AcceptItemResponse",
    "CancelRequestItemRequest",
    "CancelRequestItemResponse",
    "NCIPProblem",
    "NCIPClient",
    "NCIPService",
]
