"""Streaming service API endpoints for Palace Project and Kanopy integration."""

import logging
from datetime import datetime
from decimal import Decimal
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.streaming import (
    StreamingCheckoutStatus,
    StreamingContentType,
    StreamingService,
)
from ....models.user import User, UserRole
from ....schemas.streaming import (
    BulkStreamingAvailability,
    CatalogStreamingAvailability,
    CollectionDevelopmentReport,
    DeepLinkResponse,
    DefaultPatronStreamingLimitCreate,
    DefaultPatronStreamingLimitResponse,
    PatronStreamingDashboard,
    PatronStreamingLimitCreate,
    PatronStreamingLimitResponse,
    PatronStreamingLimitUpdate,
    StreamingBudgetCreate,
    StreamingBudgetResponse,
    StreamingBudgetUpdate,
    StreamingCatalogItemResponse,
    StreamingCheckoutCreate,
    StreamingCheckoutResponse,
    StreamingDashboardStats,
    StreamingServiceConfigCreate,
    StreamingServiceConfigResponse,
    StreamingServiceConfigUpdate,
    UnifiedSearchQuery,
    UnifiedSearchResponse,
)
from ....services.streaming_service import (
    BudgetExceededError,
    CheckoutLimitExceededError,
    StreamingServiceError,
    StreamingServiceManager,
)
from ....core.config import get_settings
from ..auth import get_current_user
from app.core.datetime_utils import utc_now

logger = logging.getLogger(__name__)



async def require_streaming_enabled():
    """Dependency that requires streaming services to be enabled."""
    settings = get_settings()

router = APIRouter()

from .common import *



@router.get("/availability/{catalog_item_id}", response_model=CatalogStreamingAvailability)
async def get_streaming_availability(
    catalog_item_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    manager: StreamingServiceManager = Depends(get_streaming_manager),
    _: None = Depends(require_streaming_enabled),
):
    """Get streaming availability for a catalog item."""

    try:
        availability = await manager.get_streaming_availability(catalog_item_id)
        return availability
    except StreamingServiceError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e),
        )


@router.get("/availability/bulk", response_model=dict)
async def get_bulk_availability_info(
    current_user: User = Depends(get_current_user),
):
    """Get information about bulk availability checking."""
    return {
        "description": "Get streaming availability for multiple catalog items",
        "max_items_per_request": 50,
        "requires_catalog_ids": True,
        "response_includes": ["availability_status", "access_url", "expiration", "restrictions"],
    }


@router.post("/availability/bulk", response_model=BulkStreamingAvailability)
async def get_bulk_streaming_availability(
    catalog_item_ids: List[int],
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    manager: StreamingServiceManager = Depends(get_streaming_manager),
    _: None = Depends(require_streaming_enabled),
):
    """Get streaming availability for multiple catalog items."""
    availability = await manager.get_bulk_streaming_availability(catalog_item_ids)
    return availability


@router.post("/link/{streaming_item_id}/catalog/{catalog_item_id}", status_code=status.HTTP_201_CREATED)
async def link_streaming_to_catalog(
    streaming_item_id: int,
    catalog_item_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    manager: StreamingServiceManager = Depends(get_streaming_manager),
):
    """Link a streaming item to a catalog item. Staff and above."""
    require_staff(current_user)


    try:
        await manager.link_to_catalog(streaming_item_id, catalog_item_id)
        await db.commit()
        return {"ok": True, "message": "Streaming item linked to catalog item"}
    except StreamingServiceError as e:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e),
        )


