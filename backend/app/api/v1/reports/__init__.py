from fastapi import APIRouter

from .circulation import router as circulation_router
from .analytics import router as analytics_router

router = APIRouter(prefix="/reports", tags=["reports"])

router.include_router(circulation_router)
router.include_router(analytics_router)

__all__ = ["router"]
