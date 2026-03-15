import logging
from datetime import date, datetime, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.pagination_config import PaginationDefaults
from ....core.shortcuts import get_or_404
from ....core.rate_limit import limiter
from ....models.makerspace import (
    ResourceType, ResourceStatus, ReservationStatus, JobStatus,
    CertificationStatus, PaymentStatus, WaitlistStatus,
    MakerspaceResource, MakerspaceCertificationType, MakerspaceCertification,
    ConsumableItem, MakerspaceJob, SafetyIncident, MaintenanceStatus,
)
from ....models.user import User, UserRole
from ....schemas.makerspace import *
from ....services.makerspace_service import (
    MakerspaceResourceService, CertificationService,
    ReservationService, JobQueueService, MakerspacePaymentService,
)
from ..auth import get_current_user
from ..dependencies import require_staff

logger = logging.getLogger(__name__)

router = APIRouter()

# =============================================================================

@router.get("/consumables", response_model=StaffConsumableListResponse)
@limiter.limit("60/minute")
async def list_consumables(
    request: Request,
    category: str | None = Query(None),
    material_type: str | None = Query(None),
    low_stock_only: bool = Query(False),
    is_active: bool | None = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(PaginationDefaults.DEFAULT_PAGE_SIZE, ge=1, le=PaginationDefaults.MAX_PAGE_SIZE),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
) -> StaffConsumableListResponse:
    """List all consumables."""
    consumables, total = await ConsumableService.get_all(
        db,
        category=category,
        material_type=material_type,
        is_active=is_active,
        low_stock_only=low_stock_only,
        page=page,
        per_page=per_page
    )

    return StaffConsumableListResponse(
        items=[ConsumableResponse.model_validate(c) for c in consumables],
        total=total,
        page=page,
        per_page=per_page
    )


@router.get("/consumables/low-stock", response_model=list[ConsumableResponse])
@limiter.limit("60/minute")
async def get_low_stock(
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Get all consumables at or below reorder threshold."""
    consumables = await ConsumableService.get_low_stock_items(db)
    return [ConsumableResponse.model_validate(c) for c in consumables]


@router.post("/consumables", response_model=ConsumableResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("30/minute")
async def create_consumable(
    request: Request,
    consumable_data: ConsumableCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Create a new consumable item."""
    consumable = await ConsumableService.create(db, data=consumable_data.model_dump())
    logger.info(f"Consumable created: {consumable.name} by user {current_user.id}")
    return ConsumableResponse.model_validate(consumable)


@router.put("/consumables/{consumable_id}", response_model=ConsumableResponse)
@limiter.limit("30/minute")
async def update_consumable(
    request: Request,
    consumable_id: int,
    consumable_data: ConsumableUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Update a consumable item."""
    consumable = await ConsumableService.get_by_id(db, consumable_id)
    if not consumable:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Consumable not found")

    consumable = await ConsumableService.update(
        db, consumable, data=consumable_data.model_dump(exclude_unset=True)
    )
    logger.info(f"Consumable updated: {consumable.name} by user {current_user.id}")
    return ConsumableResponse.model_validate(consumable)


@router.post("/consumables/{consumable_id}/adjust-stock", response_model=ConsumableResponse)
@limiter.limit("30/minute")
async def adjust_consumable_stock(
    request: Request,
    consumable_id: int,
    adjustment: ConsumableStockAdjustment,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Adjust consumable stock level."""
    consumable = await ConsumableService.get_by_id(db, consumable_id)
    if not consumable:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Consumable not found")

    try:
        consumable = await ConsumableService.adjust_stock(
            db, consumable, adjustment.quantity, adjustment.reason
        )
        logger.info(
            f"Stock adjusted for {consumable.name}: {adjustment.quantity} "
            f"by user {current_user.id}"
        )
        return ConsumableResponse.model_validate(consumable)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


