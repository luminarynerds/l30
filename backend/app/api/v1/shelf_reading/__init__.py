from fastapi import APIRouter

from .sessions import router as sessions_router
from .scanning import router as scanning_router
from .schedules import router as schedules_router
from .reports import router as reports_router
from .gamification import router as gamification_router
from .helpers import router as helpers_router

router = APIRouter(prefix="/shelf-reading", tags=["shelf-reading"])

router.include_router(sessions_router)
router.include_router(scanning_router)
router.include_router(schedules_router)
router.include_router(reports_router)
router.include_router(gamification_router)
router.include_router(helpers_router)

__all__ = ["router"]
