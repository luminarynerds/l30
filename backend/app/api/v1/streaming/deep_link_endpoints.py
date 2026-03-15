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



@router.get("/deeplink/{streaming_item_id}", response_model=DeepLinkResponse)
async def get_deep_link(
    streaming_item_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    manager: StreamingServiceManager = Depends(get_streaming_manager),
    _: None = Depends(require_streaming_enabled),
):
    """Get deep links for streaming content."""

    try:
        deep_link = await manager.get_deep_link(streaming_item_id, current_user)
        return deep_link
    except StreamingServiceError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e),
        )


