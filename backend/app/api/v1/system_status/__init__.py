from fastapi import APIRouter

from .overview import router as overview_router
from .issues import router as issues_router
from .notifications import router as notifications_router
from .health import router as health_router
from .paper_backups import router as paper_backups_router
from .offline_mode import router as offline_mode_router
from .auto_save import router as auto_save_router
from .degradation import router as degradation_router

router = APIRouter(prefix="/system-status", tags=["system-status"])

router.include_router(overview_router)
router.include_router(issues_router)
router.include_router(notifications_router)
router.include_router(health_router)
router.include_router(paper_backups_router)
router.include_router(offline_mode_router)
router.include_router(auto_save_router)
router.include_router(degradation_router)

__all__ = ["router"]
