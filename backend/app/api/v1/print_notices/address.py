from datetime import datetime, timezone
from decimal import Decimal
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from fastapi.responses import FileResponse, Response
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....core.rate_limit import limiter
from ....utils.range_response import create_range_response
from ....models.print_notice import *
from ....models.user import AddressStatus, NoticePreference, User, UserRole
from ....schemas.print_notice import *
from ....services.address_service import validate_address
from ....services.print_notice_service import PrintNoticeService
from ..dependencies import require_staff

router = APIRouter()

# =============================================================================

@router.get("/validate-address", response_model=AddressValidationResponse)
@router.post("/validate-address", response_model=AddressValidationResponse)
async def validate_patron_address(
    address_data: AddressValidationRequest,
    staff_user: User = Depends(require_staff),
):
    """
    Validate and normalize an address to USPS standards.

    Returns validation status, any errors/warnings, and the normalized address.
    """
    result = validate_address(
        address_data.address_line1,
        address_data.address_line2,
        address_data.city,
        address_data.state,
        address_data.zip_code,
        address_data.country,
    )

    normalized = None
    if result.normalized_address:
        from ...schemas.print_notice import AddressBase
        normalized = AddressBase(
            address_line1=result.normalized_address.line1,
            address_line2=result.normalized_address.line2,
            city=result.normalized_address.city,
            state=result.normalized_address.state,
            zip_code=result.normalized_address.zip_code if not result.normalized_address.zip_plus4
                else f"{result.normalized_address.zip_code}-{result.normalized_address.zip_plus4}",
            country=result.normalized_address.country,
        )

    return AddressValidationResponse(
        is_valid=result.is_valid,
        errors=result.errors,
        warnings=result.warnings,
        normalized_address=normalized,
    )


