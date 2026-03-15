"""Auto-generated package init."""
from fastapi import APIRouter

from .item_copies import router as item_copies_router
from .conditions import router as conditions_router
from .audits import router as audits_router
from .acquisitions import router as acquisitions_router
from .reports import router as reports_router

router = APIRouter(prefix="/inventory", tags=["inventory"])

router.include_router(item_copies_router)
router.include_router(conditions_router)
router.include_router(audits_router)
router.include_router(acquisitions_router)
router.include_router(reports_router)

__all__ = ["router"]
