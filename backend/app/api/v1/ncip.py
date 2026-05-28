# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""NCIP Protocol API Endpoint

Exposes the NCIP responder service over HTTP for interlibrary loan.
"""

from app.core.logging import get_logger

from fastapi import APIRouter, Depends, Request, Response, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...services.ncip.service import NCIPService

logger = get_logger(__name__)

router = APIRouter(prefix="/ncip", tags=["ncip"])


@router.post(
    "",
    summary="NCIP message endpoint",
    response_class=Response,
)
async def handle_ncip_message(
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> Response:
    """Process an incoming NCIP XML message and return XML response."""
    body = await request.body()
    if not body:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Request body is required (NCIP XML message)",
        )

    xml_request = body.decode("utf-8")
    logger.info("Received NCIP request (%d bytes)", len(xml_request))

    service = NCIPService(db=db, agency_id="L30")
    xml_response = await service.process_message(xml_request)

    return Response(content=xml_response, media_type="application/xml")


@router.get("/status", summary="NCIP service status")
async def ncip_status() -> dict:
    """Check if the NCIP endpoint is operational."""
    return {
        "status": "operational",
        "protocol": "NCIP 2.0",
        "supported_messages": [
            "LookupItemRequest",
            "LookupUserRequest",
            "RequestItemRequest",
            "CheckOutItemRequest",
            "CheckInItemRequest",
            "AcceptItemRequest",
            "CancelRequestItemRequest",
        ],
    }
