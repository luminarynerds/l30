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



@router.post("/jobs/expire-checkouts")
async def job_expire_checkouts(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    manager: StreamingServiceManager = Depends(get_streaming_manager),
):
    """Background job to expire old streaming checkouts. Admin only."""
    require_admin(current_user)

    expired_count = await manager.expire_checkouts()
    await db.commit()

    return {
        "ok": True,
        "message": f"Expired {expired_count} checkout(s)",
        "expired_count": expired_count,
        "triggered_by": current_user.email,
    }


@router.post("/jobs/aggregate-stats")
async def job_aggregate_stats(
    stat_date: datetime = Query(..., description="Date to aggregate stats for"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    manager: StreamingServiceManager = Depends(get_streaming_manager),
):
    """Background job to aggregate daily usage stats. Admin only."""
    require_admin(current_user)

    await manager.aggregate_daily_stats(stat_date)
    await db.commit()

    return {
        "ok": True,
        "message": f"Aggregated stats for {stat_date.date()}",
        "stat_date": stat_date.isoformat(),
        "triggered_by": current_user.email,
    }


@router.post("/jobs/reset-monthly-limits")
async def job_reset_monthly_limits(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    manager: StreamingServiceManager = Depends(get_streaming_manager),
):
    """Background job to reset monthly patron limits. Admin only.

    This should be run on the 1st of each month.
    """
    require_admin(current_user)

    from sqlalchemy import select, update
    from ...models.streaming import PatronStreamingLimit

    now = utc_now()

    # Reset limits where reset date has passed
    result = await db.execute(
        update(PatronStreamingLimit)
        .where(PatronStreamingLimit.limit_reset_date <= now)
        .values(
            current_month_checkouts=0,
            limit_reset_date=datetime(
                now.year + (1 if now.month == 12 else 0),
                1 if now.month == 12 else now.month + 1,
                1,
            ),
            updated_at=now,
        )
        .returning(PatronStreamingLimit.id)
    )
    reset_ids = result.scalars().all()
    await db.commit()

    return {
        "ok": True,
        "message": f"Reset {len(reset_ids)} patron limit(s)",
        "reset_count": len(reset_ids),
        "triggered_by": current_user.email,
    }






