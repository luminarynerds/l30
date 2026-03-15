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



@router.post("/checkouts", response_model=StreamingCheckoutResponse, status_code=status.HTTP_201_CREATED)
async def checkout_streaming_content(
    checkout_in: StreamingCheckoutCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    manager: StreamingServiceManager = Depends(get_streaming_manager),
    _: None = Depends(require_streaming_enabled),
):
    """Check out streaming content."""

    try:
        checkout = await manager.checkout_content(
            user=current_user,
            streaming_item_id=checkout_in.streaming_item_id,
        )
        await db.commit()
        return checkout

    except BudgetExceededError as e:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail=str(e),
        )
    except CheckoutLimitExceededError as e:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=str(e),
        )
    except StreamingServiceError as e:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )
    finally:
        await manager.close_clients()


@router.get("/return/{checkout_id}")
@router.post("/return/{checkout_id}")
async def return_streaming_content(
    checkout_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    manager: StreamingServiceManager = Depends(get_streaming_manager),
    _: None = Depends(require_streaming_enabled),
):
    """Return streaming content early."""

    try:
        success = await manager.return_content(
            user=current_user,
            checkout_id=checkout_id,
        )
        await db.commit()
        return {"ok": success, "message": "Content returned successfully" if success else "Return may be pending"}
    except StreamingServiceError as e:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )
    finally:
        await manager.close_clients()


@router.get("/checkouts", response_model=List[StreamingCheckoutResponse])
async def get_my_checkouts(
    status_filter: StreamingCheckoutStatus | None = Query(None, alias="status"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    manager: StreamingServiceManager = Depends(get_streaming_manager),
    _: None = Depends(require_streaming_enabled),
):
    """Get current user's streaming checkouts."""
    checkouts = await manager.get_patron_checkouts(
        user_id=current_user.id,
        status=status_filter,
    )
    return checkouts


@router.get("/checkouts/patron/{patron_id}", response_model=List[StreamingCheckoutResponse])
@router.get("/checkouts/user/{patron_id}", response_model=List[StreamingCheckoutResponse])
async def get_user_checkouts(
    patron_id: int,
    status_filter: StreamingCheckoutStatus | None = Query(None, alias="status"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    manager: StreamingServiceManager = Depends(get_streaming_manager),
    _: None = Depends(require_streaming_enabled),
):
    """Get a patron's streaming checkouts. Staff and above."""
    if current_user.id != patron_id:
        require_staff(current_user)

    checkouts = await manager.get_patron_checkouts(
        user_id=patron_id,
        status=status_filter,
    )
    return checkouts


