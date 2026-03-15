"""Staff analytics, partner resources, and training endpoints."""

from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.user import User, UserRole
from ....schemas.cannabis_strain import (
    PartnerResourceResponse, PopularStrainStats, StaffTrainingResponse,
)
from ....services.cannabis import CannabisService as CannabisStrainService
from ..auth import get_current_user
from ..dependencies import get_age_verified_user
from .common import require_seed_library_enabled, require_staff

router = APIRouter()

@router.get("/analytics/popular-strains", response_model=List[PopularStrainStats])
async def get_popular_strains(
    days: int = Query(30, ge=1, le=365),
    limit: int = Query(10, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Get most viewed strains (staff only, anonymized data)."""
    require_staff(verified_user)

    popular = await CannabisStrainService.get_popular_strains(
        db=db,
        days=days,
        limit=limit,
    )
    return [PopularStrainStats(**p) for p in popular]


# ============================================================================
# PARTNER RESOURCES
# ============================================================================


@router.get("/partners", response_model=List[PartnerResourceResponse])
@limiter.limit("60/minute")
async def list_partner_resources(
    request: Request,
    partner_type: Optional[str] = Query(None, description="Filter by partner type"),
    db: AsyncSession = Depends(get_db),
):
    """
    Get partner resources (healthcare providers, addiction support, etc.).

    This endpoint is public as it includes support resources.
    """
    partners = await CannabisStrainService.get_partner_resources(db, partner_type)
    return [PartnerResourceResponse.model_validate(p) for p in partners]



@router.get("/staff/training", response_model=List[StaffTrainingResponse])
async def get_staff_training_resources(
    category: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Get staff training resources (staff only)."""
    require_staff(verified_user)

    resources = await CannabisStrainService.get_staff_training_resources(db, category)
    return [StaffTrainingResponse.model_validate(r) for r in resources]


