from fastapi import APIRouter

from .profiles import router as profiles_router
from .connection import router as connection_router
from .orders import router as orders_router
from .transactions import router as transactions_router
from .inbound import router as inbound_router
from .reconciliation import router as reconciliation_router
from .reports import router as reports_router

router = APIRouter(prefix="/edi", tags=["edi"])

router.include_router(profiles_router)
router.include_router(connection_router)
router.include_router(orders_router)
router.include_router(transactions_router)
router.include_router(inbound_router)
router.include_router(reconciliation_router)
router.include_router(reports_router)

__all__ = ["router"]
