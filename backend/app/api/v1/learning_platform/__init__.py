from fastapi import APIRouter

from .progress import router as progress_router
from .engagement import router as engagement_router
from .assessments import router as assessments_router
from .recommendations import router as recommendations_router
from .analytics import router as analytics_router

router = APIRouter(prefix="/learning-platform", tags=["Learning Platform"])

router.include_router(progress_router)
router.include_router(engagement_router)
router.include_router(assessments_router)
router.include_router(recommendations_router)
router.include_router(analytics_router)

__all__ = ["router"]
