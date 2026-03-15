from fastapi import APIRouter

from .request_response_schemas import router as request_response_schemas_router
from .phone_verification_endpoints import router as phone_verification_endpoints_router
from .sms_preferences_endpoints import router as sms_preferences_endpoints_router
from .do_not_disturb_endpoints import router as do_not_disturb_endpoints_router
from .twilio_webhooks import router as twilio_webhooks_router
from .staff_endpoints import router as staff_endpoints_router
from .global_dnd_configuration_admin import router as global_dnd_configuration_admin_router

router = APIRouter(prefix="/sms", tags=["sms"])

router.include_router(request_response_schemas_router)
router.include_router(phone_verification_endpoints_router)
router.include_router(sms_preferences_endpoints_router)
router.include_router(do_not_disturb_endpoints_router)
router.include_router(twilio_webhooks_router)
router.include_router(staff_endpoints_router)
router.include_router(global_dnd_configuration_admin_router)

__all__ = ["router"]
