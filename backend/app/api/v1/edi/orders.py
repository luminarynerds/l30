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

@router.get("/send-order", response_model=SendEDIOrderResponse)
@router.post("/send-order", response_model=SendEDIOrderResponse)
async def send_edi_order(
    request: SendEDIOrderRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Send a purchase order via EDI"""
    require_staff(current_user)

    processor = EDIProcessor(db)
    success, transaction, message = await processor.send_purchase_order(
        request.purchase_order_id
    )

    return SendEDIOrderResponse(
        success=success,
        transaction_id=transaction.id if transaction else None,
        interchange_control_number=transaction.interchange_control_number if transaction else None,
        message=message,
        error=message if not success else None
    )


