"""Staff patron management - router aggregator.

Sub-modules:
- patron_stats.py          - Patron statistics
- patron_mgmt.py           - Patron CRUD, block, status
- staff_users.py           - Staff listing
- bulk_ops.py              - Bulk block, waive, notify
- patron_export.py         - Patron data export
- patron_activity.py       - Activity timeline
- patron_photos.py         - Photo upload/delete
- quick_circulation.py     - Quick checkout, renew-all, return-all, place-hold
- patron_checkouts_holds.py - Patron checkouts and holds listing
- patron_family.py         - Family / linked accounts
"""

from fastapi import APIRouter

from .patron_stats import router as patron_stats_router
from .patron_mgmt import router as patron_mgmt_router
from .staff_users import router as staff_users_router
from .bulk_ops import router as bulk_ops_router
from .patron_export import router as patron_export_router
from .patron_activity import router as patron_activity_router
from .patron_photos import router as patron_photos_router
from .quick_circulation import router as quick_circulation_router
from .patron_checkouts_holds import router as patron_checkouts_holds_router
from .patron_family import router as patron_family_router

router = APIRouter(prefix="/staff", tags=["staff-patrons"])

router.include_router(patron_stats_router)
router.include_router(patron_mgmt_router)
router.include_router(staff_users_router)
router.include_router(bulk_ops_router)
router.include_router(patron_export_router)
router.include_router(patron_activity_router)
router.include_router(patron_photos_router)
router.include_router(quick_circulation_router)
router.include_router(patron_checkouts_holds_router)
router.include_router(patron_family_router)

__all__ = ["router"]
