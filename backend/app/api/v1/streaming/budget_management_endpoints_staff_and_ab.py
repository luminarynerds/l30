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



@router.get("/budgets", response_model=List[StreamingBudgetResponse])
async def get_budgets(
    service_config_id: int | None = None,
    fiscal_year: int | None = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    manager: StreamingServiceManager = Depends(get_streaming_manager),
):
    """Get streaming budgets with optional filtering. Staff and above."""
    require_staff(current_user)

    budgets = await manager.get_budgets(
        service_config_id=service_config_id,
        fiscal_year=fiscal_year,
    )
    return budgets


@router.post("/budgets", response_model=StreamingBudgetResponse, status_code=status.HTTP_201_CREATED)
async def create_budget(
    budget_in: StreamingBudgetCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    manager: StreamingServiceManager = Depends(get_streaming_manager),
):
    """Create a new streaming budget. Admin only."""
    require_admin(current_user)


    try:
        budget = await manager.create_budget(
            service_config_id=budget_in.service_config_id,
            fiscal_year=budget_in.fiscal_year,
            fiscal_month=budget_in.fiscal_month,
            allocated_amount=budget_in.allocated_amount,
            max_checkouts=budget_in.max_checkouts,
        )
        await db.commit()

        utilization = 0.0
        if budget.allocated_amount > 0:
            utilization = float(budget.spent_amount / budget.allocated_amount * 100)

        return StreamingBudgetResponse(
            id=budget.id,
            service_config_id=budget.service_config_id,
            service_name=None,
            fiscal_year=budget.fiscal_year,
            fiscal_month=budget.fiscal_month,
            allocated_amount=budget.allocated_amount,
            spent_amount=budget.spent_amount,
            remaining_amount=budget.remaining_amount,
            max_checkouts=budget.max_checkouts,
            current_checkouts=budget.current_checkouts,
            remaining_checkouts=budget.remaining_checkouts,
            utilization_percentage=utilization,
            created_at=budget.created_at,
            updated_at=budget.updated_at,
        )
    except Exception as e:
        await db.rollback()
        logger.exception(f"Failed to create streaming budget: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to create streaming budget",
        )


