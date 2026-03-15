"""Auto-generated package init."""
from fastapi import APIRouter

from .browsing import router as browsing_router
from .booking import router as booking_router
from .management import router as management_router
from .waitlist import router as waitlist_router

router = APIRouter(prefix="/rooms", tags=["rooms"])

router.include_router(browsing_router)
router.include_router(booking_router)
router.include_router(management_router)
router.include_router(waitlist_router)

__all__ = ["router"]
