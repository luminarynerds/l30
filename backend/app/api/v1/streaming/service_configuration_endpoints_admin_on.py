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



@router.get("/config", response_model=List[StreamingServiceConfigResponse])
async def get_service_configs(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    manager: StreamingServiceManager = Depends(get_streaming_manager),
    _: None = Depends(require_streaming_enabled),
):
    """Get all streaming service configurations. Staff and above."""
    require_staff(current_user)

    configs = await manager.get_service_configs()

    return [
        StreamingServiceConfigResponse(
            id=c.id,
            service=c.service,
            is_active=c.is_active,
            api_base_url=c.api_base_url,
            library_id=c.library_id,
            cost_per_checkout=c.cost_per_checkout,
            app_deep_link_template=c.app_deep_link_template,
            web_deep_link_template=c.web_deep_link_template,
            created_at=c.created_at,
            updated_at=c.updated_at,
        )
        for c in configs
    ]


@router.post("/config", response_model=StreamingServiceConfigResponse, status_code=status.HTTP_201_CREATED)
async def create_service_config(
    config_in: StreamingServiceConfigCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    manager: StreamingServiceManager = Depends(get_streaming_manager),
):
    """Create a new streaming service configuration. Admin only."""
    require_admin(current_user)

    try:
        config = await manager.create_service_config(
            service=config_in.service,
            api_base_url=config_in.api_base_url,
            api_key=config_in.api_key,
            api_secret=config_in.api_secret,
            library_id=config_in.library_id,
            cost_per_checkout=config_in.cost_per_checkout,
            app_deep_link_template=config_in.app_deep_link_template,
            web_deep_link_template=config_in.web_deep_link_template,
        )
        await db.commit()

        return StreamingServiceConfigResponse(
            id=config.id,
            service=config.service,
            is_active=config.is_active,
            api_base_url=config.api_base_url,
            library_id=config.library_id,
            cost_per_checkout=config.cost_per_checkout,
            app_deep_link_template=config.app_deep_link_template,
            web_deep_link_template=config.web_deep_link_template,
            created_at=config.created_at,
            updated_at=config.updated_at,
        )
    except Exception as e:
        await db.rollback()
        logger.exception(f"Failed to create streaming config: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to create streaming service configuration",
        )


@router.patch("/config/{config_id}", response_model=StreamingServiceConfigResponse)
async def update_service_config(
    config_id: int,
    config_update: StreamingServiceConfigUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    manager: StreamingServiceManager = Depends(get_streaming_manager),
):
    """Update a streaming service configuration. Admin only."""
    require_admin(current_user)


    try:
        config = await manager.update_service_config(
            config_id,
            **config_update.model_dump(exclude_unset=True),
        )

        if not config:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Streaming service configuration not found",
            )

        await db.commit()

        return StreamingServiceConfigResponse(
            id=config.id,
            service=config.service,
            is_active=config.is_active,
            api_base_url=config.api_base_url,
            library_id=config.library_id,
            cost_per_checkout=config.cost_per_checkout,
            app_deep_link_template=config.app_deep_link_template,
            web_deep_link_template=config.web_deep_link_template,
            created_at=config.created_at,
            updated_at=config.updated_at,
        )
    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        logger.exception(f"Failed to update streaming config: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update streaming service configuration",
        )


