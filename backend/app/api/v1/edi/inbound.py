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

@router.get("/process-inbound", response_model=ProcessInboundResponse)
@router.post("/process-inbound", response_model=ProcessInboundResponse)
async def process_inbound_messages(
    request: ProcessInboundRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Process inbound EDI messages from vendors"""
    require_staff(current_user)

    processor = EDIProcessor(db)
    results = await processor.process_inbound_messages(request.vendor_id)

    return ProcessInboundResponse(
        vendors_processed=results["vendors_processed"],
        files_processed=results["files_processed"],
        transactions_created=results["transactions_created"],
        errors=results["errors"]
    )


