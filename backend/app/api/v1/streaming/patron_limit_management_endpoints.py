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



@router.get("/limits/defaults", response_model=List[DefaultPatronStreamingLimitResponse])
async def get_default_limits(
    service_config_id: int | None = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    manager: StreamingServiceManager = Depends(get_streaming_manager),
):
    """Get default streaming limits by role. Staff and above."""
    require_staff(current_user)

    from sqlalchemy import select
    from ...models.streaming import DefaultPatronStreamingLimit

    query = select(DefaultPatronStreamingLimit)
    if service_config_id:
        query = query.where(DefaultPatronStreamingLimit.service_config_id == service_config_id)

    result = await db.execute(query)
    defaults = result.scalars().all()

    return [
        DefaultPatronStreamingLimitResponse(
            id=d.id,
            service_config_id=d.service_config_id,
            user_role=d.user_role,
            monthly_limit=d.monthly_limit,
            created_at=d.created_at,
        )
        for d in defaults
    ]


@router.post("/limits/defaults", response_model=DefaultPatronStreamingLimitResponse, status_code=status.HTTP_201_CREATED)
async def set_default_limit(
    limit_in: DefaultPatronStreamingLimitCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    manager: StreamingServiceManager = Depends(get_streaming_manager),
):
    """Set default streaming limit for a user role. Admin only."""
    require_admin(current_user)


    try:
        default = await manager.set_default_patron_limit(
            service_config_id=limit_in.service_config_id,
            user_role=limit_in.user_role,
            monthly_limit=limit_in.monthly_limit,
        )
        await db.commit()

        return DefaultPatronStreamingLimitResponse(
            id=default.id,
            service_config_id=default.service_config_id,
            user_role=default.user_role,
            monthly_limit=default.monthly_limit,
            created_at=default.created_at,
        )
    except Exception as e:
        await db.rollback()
        logger.exception(f"Failed to set default limit: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to set default streaming limit",
        )


@router.get("/limits/patron/{patron_id}", response_model=List[PatronStreamingLimitResponse])
async def get_patron_limits(
    patron_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    manager: StreamingServiceManager = Depends(get_streaming_manager),
):
    """Get a patron's streaming limits. Staff can view any patron, patrons can view their own."""
    if current_user.id != patron_id:
        require_staff(current_user)

    from sqlalchemy import select
    from sqlalchemy.orm import selectinload
    from ...models.streaming import PatronStreamingLimit

    result = await db.execute(
        select(PatronStreamingLimit)
        .options(selectinload(PatronStreamingLimit.service_config))
        .where(PatronStreamingLimit.user_id == patron_id)
    )
    limits = result.scalars().all()

    return [
        PatronStreamingLimitResponse(
            id=l.id,
            user_id=l.user_id,
            service_config_id=l.service_config_id,
            service_name=l.service_config.service.value if l.service_config else None,
            monthly_limit=l.monthly_limit,
            current_month_checkouts=l.current_month_checkouts,
            remaining_checkouts=l.remaining_checkouts,
            limit_reset_date=l.limit_reset_date,
        )
        for l in limits
    ]


@router.patch("/limits/patron/{user_id}/{service_config_id}", response_model=PatronStreamingLimitResponse)
async def update_patron_limit(
    user_id: int,
    service_config_id: int,
    limit_update: PatronStreamingLimitUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    manager: StreamingServiceManager = Depends(get_streaming_manager),
):
    """Update a patron's streaming limit. Staff and above."""
    require_staff(current_user)

    from sqlalchemy import select
    from sqlalchemy.orm import selectinload
    from ...models.streaming import PatronStreamingLimit

    result = await db.execute(
        select(PatronStreamingLimit)
        .options(selectinload(PatronStreamingLimit.service_config))
        .where(
            PatronStreamingLimit.user_id == user_id,
            PatronStreamingLimit.service_config_id == service_config_id,
        )
    )
    limit = result.scalar_one_or_none()

    if not limit:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patron streaming limit not found",
        )

    if limit_update.monthly_limit is not None:
        limit.monthly_limit = limit_update.monthly_limit
        limit.updated_at = utc_now()

    await db.commit()

    return PatronStreamingLimitResponse(
        id=limit.id,
        user_id=limit.user_id,
        service_config_id=limit.service_config_id,
        service_name=limit.service_config.service.value if limit.service_config else None,
        monthly_limit=limit.monthly_limit,
        current_month_checkouts=limit.current_month_checkouts,
        remaining_checkouts=limit.remaining_checkouts,
        limit_reset_date=limit.limit_reset_date,
    )


