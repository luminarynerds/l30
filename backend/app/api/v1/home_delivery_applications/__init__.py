from fastapi import APIRouter

from .patron_applications import router as patron_applications_router
from .staff_management import router as staff_management_router
from .enrollment import router as enrollment_router
from .preferences import router as preferences_router
from .item_requests import router as item_requests_router
from .self_service import router as self_service_router
from .helpers import router as helpers_router

router = APIRouter(prefix="/home-delivery", tags=["home-delivery"])

router.include_router(patron_applications_router)
router.include_router(staff_management_router)
router.include_router(enrollment_router)
router.include_router(preferences_router)
router.include_router(item_requests_router)
router.include_router(self_service_router)
router.include_router(helpers_router)

__all__ = ["router"]
