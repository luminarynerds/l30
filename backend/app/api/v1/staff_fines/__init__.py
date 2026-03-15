"""Staff Fines Management API module.

Module structure:
- common.py           - Shared helpers, audit utilities
- fines_crud.py       - Fine listing, creation, waiving, full payment
- history.py          - Fine history
- partial_payments.py - Partial payment processing
- payment_plans.py    - Payment plan management
- receipts.py         - Receipt generation
- analytics.py        - Fine analytics and payment history
- check_clearance.py  - Check bounced/cleared endpoints
"""

from fastapi import APIRouter

from .fines_crud import router as fines_crud_router
from .history import router as history_router
from .partial_payments import router as partial_payments_router
from .payment_plans import router as payment_plans_router
from .receipts import router as receipts_router
from .analytics import router as analytics_router
from .check_clearance import router as check_clearance_router

router = APIRouter(prefix="/staff", tags=["staff-fines"])

router.include_router(fines_crud_router)
router.include_router(history_router)
router.include_router(partial_payments_router)
router.include_router(payment_plans_router)
router.include_router(receipts_router)
router.include_router(analytics_router)
router.include_router(check_clearance_router)

__all__ = ["router"]
