"""Staff rooms - router aggregator."""
from fastapi import APIRouter
from .rooms_management import router as management_router
from .rooms_reservations import router as reservations_router
from .rooms_equipment import router as equipment_router
from .rooms_reports import router as reports_router

router = APIRouter(prefix="/staff/rooms", tags=["staff-rooms"])
router.include_router(management_router)
router.include_router(reservations_router)
router.include_router(equipment_router)
router.include_router(reports_router)
__all__ = ["router"]
