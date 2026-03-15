"""Auto-generated package init."""
from fastapi import APIRouter

from .staff_management import router as staff_management_router
from .item_selection import router as item_selection_router
from .routes import router as routes_router
from .patron_tracking import router as patron_tracking_router
from .patron_self_service import router as patron_self_service_router
from .feedback import router as feedback_router
from .helpers import router as helpers_router

router = APIRouter(prefix="/home-delivery", tags=["home-delivery-deliveries"])

router.include_router(staff_management_router)
router.include_router(item_selection_router)
router.include_router(routes_router)
router.include_router(patron_tracking_router)
router.include_router(patron_self_service_router)
router.include_router(feedback_router)
router.include_router(helpers_router)

__all__ = ["router"]
