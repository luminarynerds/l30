from fastapi import APIRouter

from .rfid_readers import router as rfid_readers_router
from .rfid_tags import router as rfid_tags_router
from .sessions import router as sessions_router
from .batch_checkout import router as batch_checkout_router
from .batch_checkin import router as batch_checkin_router
from .security_alerts import router as security_alerts_router
from .inventory_mode import router as inventory_mode_router
from .shelf_reading import router as shelf_reading_router
from .missing_items import router as missing_items_router
from .dashboard import router as dashboard_router
from .websocket_for_real_time_updates import router as websocket_for_real_time_updates_router

router = APIRouter(prefix="/rfid", tags=["rfid"])

router.include_router(rfid_readers_router)
router.include_router(rfid_tags_router)
router.include_router(sessions_router)
router.include_router(batch_checkout_router)
router.include_router(batch_checkin_router)
router.include_router(security_alerts_router)
router.include_router(inventory_mode_router)
router.include_router(shelf_reading_router)
router.include_router(missing_items_router)
router.include_router(dashboard_router)
router.include_router(websocket_for_real_time_updates_router)

__all__ = ["router"]
