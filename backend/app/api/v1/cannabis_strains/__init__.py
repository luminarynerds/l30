"""Cannabis Strain Information and Education Resource API module.

Module structure:
- common.py          - Shared helpers, dependencies, pagination schemas
- disclaimers.py     - Legal disclaimers and age verification
- strains.py         - Strain catalog (public) + staff management
- education.py       - Terpenes, educational content, research, medical conditions
- reviews.py         - Reviews, content reporting, staff moderation
- community.py       - Discussions, Q&A, events, journal, strain lists, tolerance
- staff_analytics.py - Analytics, partner resources, staff training
- convenience.py     - GET endpoint aliases for frontend
"""

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from .common import require_seed_library_enabled

from .disclaimers import router as disclaimers_router
from .strains import router as strains_router
from .education import router as education_router
from .reviews import router as reviews_router
from .community import router as community_router
from .staff_analytics import router as staff_analytics_router
from .convenience import router as convenience_router

router = APIRouter(
    prefix="/cannabis",
    tags=["cannabis-seed-library"],
    dependencies=[Depends(require_seed_library_enabled)],
)

router.include_router(disclaimers_router)
router.include_router(strains_router)
router.include_router(education_router)
router.include_router(reviews_router)
router.include_router(community_router)
router.include_router(staff_analytics_router)
router.include_router(convenience_router)

__all__ = ["router"]
