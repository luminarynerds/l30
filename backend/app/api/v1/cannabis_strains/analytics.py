"""
Staff analytics and search trends endpoints.
"""

from typing import List

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.user import User
from ....schemas.cannabis_strain import PopularStrainStats
from ....services.cannabis import CannabisService as CannabisStrainService
from ..dependencies import get_age_verified_user
from .common import require_staff

router = APIRouter()


# ============================================================================
# ANALYTICS (STAFF)
# ============================================================================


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
