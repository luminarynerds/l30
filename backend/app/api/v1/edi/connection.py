import json
import logging
from decimal import Decimal
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, func, and_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from ....core.database import get_db
from ....core.pagination_config import PaginationDefaults
from ....core.shortcuts import get_or_404
from ....models.acquisition import PurchaseOrder, Vendor
from ....models.edi import *
from ....models.user import User, UserRole
from ....schemas.edi import *
from ....services.edi import EDIProcessor, EDIReconciliation, EDITransport
from ..auth import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter()

@router.get("/test-connection", response_model=TestConnectionResponse)
@router.post("/test-connection", response_model=TestConnectionResponse)
async def test_connection(
    request: TestConnectionRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Test EDI connection for a vendor"""
    require_admin(current_user)

    result = await db.execute(
        select(VendorEDIProfile)
        .where(VendorEDIProfile.vendor_id == request.vendor_id)
    )
    profile = result.scalar_one_or_none()

    if not profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="EDI profile not found")

    transport = EDITransport(profile)
    test_result = await transport.test_connection()

    connectivity_status = "connected" if test_result.success else "disconnected"
    authentication_result = test_result.auth_status if test_result.success else None

    return TestConnectionResponse(
        success=test_result.success,
        message=test_result.message,
        connectivity_status=connectivity_status,
        latency_ms=test_result.latency_ms,
        authentication_result=authentication_result,
        details={
            "host": profile.transport_host,
            "port": profile.transport_port,
            "protocol": profile.transport_protocol.value,
            "error": test_result.error
        } if not test_result.success else None
    )


