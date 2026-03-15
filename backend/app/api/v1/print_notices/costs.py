from datetime import datetime, timezone
from decimal import Decimal
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from fastapi.responses import FileResponse, Response
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....core.rate_limit import limiter
from ....utils.range_response import create_range_response
from ....models.print_notice import *
from ....models.user import AddressStatus, NoticePreference, User, UserRole
from ....schemas.print_notice import *
from ....services.address_service import validate_address
from ....services.print_notice_service import PrintNoticeService
from ..dependencies import require_staff

router = APIRouter()

# =============================================================================

@router.get("/cost-config", response_model=CostConfigResponse)
async def get_cost_config(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get the current cost configuration."""
    service = PrintNoticeService(db)
    config = await service.get_cost_config()

    return CostConfigResponse(
        id=config.id if config.id else 0,
        cost_per_page=config.cost_per_page,
        first_class_letter=config.first_class_letter,
        first_class_large_envelope=config.first_class_large_envelope,
        presort_standard=config.presort_standard,
        large_envelope_page_threshold=config.large_envelope_page_threshold,
        is_active=config.is_active if hasattr(config, 'is_active') else True,
        effective_from=config.effective_from if hasattr(config, 'effective_from') else datetime.now(timezone.utc),
        effective_to=config.effective_to if hasattr(config, 'effective_to') else None,
        notes=config.notes if hasattr(config, 'notes') else None,
        created_at=config.created_at if hasattr(config, 'created_at') else datetime.now(timezone.utc),
        updated_at=config.updated_at if hasattr(config, 'updated_at') else None,
    )


@router.post("/cost-config", response_model=CostConfigResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("5/minute")
async def update_cost_config(
    request: Request,
    config_data: CostConfigUpdate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Update cost configuration.

    Creates a new configuration record (old one remains for historical reference).
    """
    # Deactivate current config
    result = await db.execute(
        select(PrintNoticeCostConfig).where(PrintNoticeCostConfig.is_active == True)
    )
    current_config = result.scalar_one_or_none()

    if current_config:
        current_config.is_active = False
        current_config.effective_to = datetime.now(timezone.utc)

    # Create new config
    new_config = PrintNoticeCostConfig(
        cost_per_page=config_data.cost_per_page or (current_config.cost_per_page if current_config else Decimal("0.05")),
        first_class_letter=config_data.first_class_letter or (current_config.first_class_letter if current_config else Decimal("0.68")),
        first_class_large_envelope=config_data.first_class_large_envelope or (current_config.first_class_large_envelope if current_config else Decimal("1.50")),
        presort_standard=config_data.presort_standard or (current_config.presort_standard if current_config else Decimal("0.45")),
        large_envelope_page_threshold=config_data.large_envelope_page_threshold or (current_config.large_envelope_page_threshold if current_config else 6),
        notes=config_data.notes,
        is_active=True,
        created_by_id=staff_user.id,
    )

    db.add(new_config)
    await db.commit()
    await db.refresh(new_config)

    return CostConfigResponse.model_validate(new_config)


@router.get("/cost-summary", response_model=CostSummaryResponse)
async def get_cost_summary(
    start_date: Optional[datetime] = Query(None),
    end_date: Optional[datetime] = Query(None),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get cost summary for print notices."""
    service = PrintNoticeService(db)

    summary = await service.get_cost_summary(
        start_date=start_date,
        end_date=end_date,
    )

    return CostSummaryResponse(
        total_notices=summary["total_notices"],
        total_cost=summary["total_cost"],
        returned_count=summary["returned_count"],
        return_rate=summary["return_rate"],
        period_start=start_date,
        period_end=end_date,
    )


