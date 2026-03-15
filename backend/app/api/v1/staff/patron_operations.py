"""Staff patron operations - router aggregator."""
from fastapi import APIRouter
from .patron_ops_statistics import router as statistics_router
from .patron_ops_management import router as management_router
from .patron_ops_security import router as security_router

router = APIRouter(prefix="/staff/patrons", tags=["staff-patron-operations"])
router.include_router(statistics_router)
router.include_router(management_router)
router.include_router(security_router)
__all__ = ["router"]
