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



@router.post("/search", response_model=UnifiedSearchResponse)
async def unified_search(
    search_query: UnifiedSearchQuery,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    manager: StreamingServiceManager = Depends(get_streaming_manager),
    _: None = Depends(require_streaming_enabled),
):
    """Search across all streaming services."""

    try:
        result = await manager.unified_search(
            query=search_query.query,
            content_types=search_query.content_types,
            services=search_query.services,
            include_unavailable=search_query.include_unavailable,
            page=search_query.page,
            per_page=search_query.page_size,
        )
        return result
    except StreamingServiceError as e:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(e),
        )
    finally:
        await manager.close_clients()


@router.get("/search", response_model=UnifiedSearchResponse)
async def search_streaming(
    q: str = Query(..., min_length=1, description="Search query"),
    content_type: StreamingContentType | None = Query(None, description="Filter by content type"),
    service: StreamingService | None = Query(None, description="Filter by service"),
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int | None = Query(None, ge=1, le=100, description="Results per page (legacy)"),
    page_size: int | None = Query(None, ge=1, le=100, description="Results per page"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    manager: StreamingServiceManager = Depends(get_streaming_manager),
    _: None = Depends(require_streaming_enabled),
):
    """Search streaming services with query parameters."""

    content_types = [content_type] if content_type else None
    services = [service] if service else None
    effective_per_page = per_page if per_page is not None else (page_size if page_size is not None else 20)

    try:
        result = await manager.unified_search(
            query=q,
            content_types=content_types,
            services=services,
            page=page,
            per_page=effective_per_page,
        )
        return result
    except StreamingServiceError as e:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(e),
        )
    finally:
        await manager.close_clients()


