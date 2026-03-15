from fastapi import APIRouter

from .address import router as address_router
from .preferences import router as preferences_router
from .queue import router as queue_router
from .batches import router as batches_router
from .returned_mail import router as returned_mail_router
from .costs import router as costs_router
from .history import router as history_router
from .dashboard import router as dashboard_router

router = APIRouter(prefix="/staff/print-notices", tags=["staff-print-notices"])

router.include_router(address_router)
router.include_router(preferences_router)
router.include_router(queue_router)
router.include_router(batches_router)
router.include_router(returned_mail_router)
router.include_router(costs_router)
router.include_router(history_router)
router.include_router(dashboard_router)

__all__ = ["router"]
