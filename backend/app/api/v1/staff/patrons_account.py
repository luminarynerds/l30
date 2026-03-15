"""Staff patron account management - router aggregator."""
from fastapi import APIRouter
from .password_reset import router as password_reset_router
from .duplicate_detection import router as duplicate_detection_router
from .card_printing import router as card_printing_router
from .account_settings import router as account_settings_router
from .deceased_handling import router as deceased_handling_router

router = APIRouter(prefix="/staff/patrons", tags=["staff-patron-account"])
router.include_router(password_reset_router)
router.include_router(duplicate_detection_router)
router.include_router(card_printing_router)
router.include_router(account_settings_router)
router.include_router(deceased_handling_router)
__all__ = ["router"]
