"""Equipment Lending API module.

Module structure:
- crud.py           - Equipment CRUD and availability
- checkouts.py      - Checkout, return, renewal
- agreements.py     - Equipment agreements (sign, revoke)
- reservations.py   - Equipment reservations
- maintenance.py    - Maintenance scheduling and tracking
- alerts.py         - Equipment alerts
- reports.py        - Reports and analytics
- patron_facing.py  - Patron self-service endpoints
"""

from fastapi import APIRouter

from .crud import router as crud_router
from .checkouts import router as checkouts_router
from .agreements import router as agreements_router
from .reservations import router as reservations_router
from .maintenance import router as maintenance_router
from .alerts import router as alerts_router
from .reports import router as reports_router
from .patron_facing import router as patron_facing_router

router = APIRouter(prefix="/equipment", tags=["equipment"])

router.include_router(crud_router)
router.include_router(checkouts_router)
router.include_router(agreements_router)
router.include_router(reservations_router)
router.include_router(maintenance_router)
router.include_router(alerts_router)
router.include_router(reports_router)
router.include_router(patron_facing_router)

__all__ = ["router"]
