"""NCIP Protocol API Endpoint

Exposes the NCIP responder service over HTTP for interlibrary loan.
"""

import logging

from fastapi import APIRouter, Request, Response, HTTPException, status
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from ...core.config import get_settings
from ...services.ncip.service import NCIPService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/ncip", tags=["ncip"])


@router.post(
    "",
    summary="NCIP message endpoint",
    response_class=Response,
)
async def handle_ncip_message(request: Request) -> Response:
    """Process an incoming NCIP XML message and return XML response."""
    body = await request.body()
    if not body:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Request body is required (NCIP XML message)",
        )

    xml_request = body.decode("utf-8")
    logger.info("Received NCIP request (%d bytes)", len(xml_request))

    settings = get_settings()
    # NCIP service uses sync SQLAlchemy; convert async URL to sync
    sync_url = settings.database_url.replace("postgresql+asyncpg://", "postgresql://")
    engine = create_engine(sync_url)
    db = Session(engine)

    try:
        agency_id = getattr(settings, "NCIP_AGENCY_ID", "L30")
        service = NCIPService(db=db, agency_id=agency_id)
        xml_response = service.process_message(xml_request)
    finally:
        db.close()
        engine.dispose()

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
