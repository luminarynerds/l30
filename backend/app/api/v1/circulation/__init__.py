"""Circulation API module.

Module structure:
- common.py            - Shared helpers, constants, dependencies
- checkouts.py         - Checkout, check-in, return, history, renewal
- fines.py             - Fine listing and summary
- holds.py             - Hold placement, listing, cancellation, aging
- shelf_operations.py  - Pull list, shelf capacity, slot assignment, QR pickup
- patron_on_way.py     - Patron on-way notification, status, cancellation
- jobs.py              - Background job endpoints
"""

from fastapi import APIRouter

from .checkouts import router as checkouts_router
from .fines import router as fines_router
from .holds import router as holds_router
from .shelf_operations import router as shelf_operations_router
from .patron_on_way import router as patron_on_way_router
from .jobs import router as jobs_router

router = APIRouter(prefix="/circulation", tags=["circulation"])

router.include_router(checkouts_router)
router.include_router(fines_router)
router.include_router(holds_router)
router.include_router(shelf_operations_router)
router.include_router(patron_on_way_router)
router.include_router(jobs_router)

__all__ = ["router"]
