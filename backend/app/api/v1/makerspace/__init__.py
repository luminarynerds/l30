"""Makerspace API module."""
from fastapi import APIRouter
from .resources import router as resources_router
from .certifications import router as certifications_router
from .reservations import router as reservations_router
from .jobs import router as jobs_router
from .availability import router as availability_router
from .waitlist import router as waitlist_router
from .workshops import router as workshops_router

router = APIRouter(prefix="/makerspace", tags=["makerspace"])
router.include_router(resources_router)
router.include_router(certifications_router)
router.include_router(reservations_router)
router.include_router(jobs_router)
router.include_router(availability_router)
router.include_router(waitlist_router)
router.include_router(workshops_router)
__all__ = ["router"]
