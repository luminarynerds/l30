from fastapi import APIRouter

from .pydantic_schemas import router as pydantic_schemas_router
from .message_templates import router as message_templates_router
from .note_endpoints import router as note_endpoints_router
from .note_template_endpoints import router as note_template_endpoints_router
from .patron_preference_endpoints import router as patron_preference_endpoints_router
from .message_endpoints import router as message_endpoints_router

router = APIRouter(prefix="/staff/patrons", tags=["patron-communication"])

router.include_router(pydantic_schemas_router)
router.include_router(message_templates_router)
router.include_router(note_endpoints_router)
router.include_router(note_template_endpoints_router)
router.include_router(patron_preference_endpoints_router)
router.include_router(message_endpoints_router)

__all__ = ["router"]
