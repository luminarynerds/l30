"""Auto-generated package init."""
from fastapi import APIRouter

from .management import router as management_router
from .sessions import router as sessions_router
from .checkin import router as checkin_router
from .results import router as results_router
from .exceptions import router as exceptions_router
from .statistics import router as statistics_router
from .sip2_devices import router as sip2_devices_router
from .fast_processing import router as fast_processing_router

router = APIRouter(prefix="/book-drop", tags=["book-drop"])

router.include_router(management_router)
router.include_router(sessions_router)
router.include_router(checkin_router)
router.include_router(results_router)
router.include_router(exceptions_router)
router.include_router(statistics_router)
router.include_router(sip2_devices_router)
router.include_router(fast_processing_router)

__all__ = ["router"]
