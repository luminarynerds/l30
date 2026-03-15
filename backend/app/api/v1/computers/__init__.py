from fastapi import APIRouter

from .listing import router as listing_router
from .reservations import router as reservations_router
from .sessions import router as sessions_router
from .guest_passes import router as guest_passes_router
from .waitlist import router as waitlist_router
from .staff import router as staff_router

router = APIRouter(prefix="/computers", tags=["computers"])

router.include_router(listing_router)
router.include_router(reservations_router)
router.include_router(sessions_router)
router.include_router(guest_passes_router)
router.include_router(waitlist_router)
router.include_router(staff_router)

__all__ = ["router"]
