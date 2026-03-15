"""Auto-generated package init."""
from fastapi import APIRouter

from .resources import router as resources_router
from .certifications import router as certifications_router
from .reservations import router as reservations_router
from .jobs import router as jobs_router
from .consumables import router as consumables_router
from .safety import router as safety_router
from .maintenance import router as maintenance_router
from .payments import router as payments_router
from .reports import router as reports_router

router = APIRouter(prefix="/staff/makerspace", tags=["staff-makerspace"])

router.include_router(resources_router)
router.include_router(certifications_router)
router.include_router(reservations_router)
router.include_router(jobs_router)
router.include_router(consumables_router)
router.include_router(safety_router)
router.include_router(maintenance_router)
router.include_router(payments_router)
router.include_router(reports_router)

__all__ = ["router"]
