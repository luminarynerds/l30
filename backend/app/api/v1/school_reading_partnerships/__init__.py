"""School Reading Partnerships API module."""
from fastapi import APIRouter
from .shared_lists import router as shared_lists_router
from .badges import router as badges_router
from .teacher_dashboard import router as teacher_dashboard_router
from .programs import router as programs_router
from .reporting import router as reporting_router
from .bulk_checkouts import router as bulk_checkouts_router
from .tiers import router as tiers_router
from .family_engagement import router as family_engagement_router
from .professional_dev import router as professional_dev_router
from .consultations import router as consultations_router

router = APIRouter(prefix="/school-partnerships", tags=["school-partnerships"])
router.include_router(shared_lists_router)
router.include_router(badges_router)
router.include_router(teacher_dashboard_router)
router.include_router(programs_router)
router.include_router(reporting_router)
router.include_router(bulk_checkouts_router)
router.include_router(tiers_router)
router.include_router(family_engagement_router)
router.include_router(professional_dev_router)
router.include_router(consultations_router)
__all__ = ["router"]
