from fastapi import APIRouter

from .displays import router as displays_router
from .content import router as content_router
from .templates import router as templates_router
from .scheduling import router as scheduling_router
from .emergency import router as emergency_router
from .analytics import router as analytics_router
from .wayfinding import router as wayfinding_router
from .system import router as system_router
from .event_promotions import router as event_promotions_router
from .branch_content import router as branch_content_router

router = APIRouter(prefix="/signage", tags=["signage"])

router.include_router(displays_router)
router.include_router(content_router)
router.include_router(templates_router)
router.include_router(scheduling_router)
router.include_router(emergency_router)
router.include_router(analytics_router)
router.include_router(wayfinding_router)
router.include_router(system_router)
router.include_router(event_promotions_router)
router.include_router(branch_content_router)

__all__ = ["router"]
