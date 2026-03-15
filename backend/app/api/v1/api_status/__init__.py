from fastapi import APIRouter

from .endpoints import router as endpoints_router
from .dashboard import router as dashboard_router
from .summary import router as summary_router

router = APIRouter(prefix="/api-status", tags=["api-status"])

router.include_router(endpoints_router)
router.include_router(dashboard_router)
router.include_router(summary_router)

__all__ = ["router"]
