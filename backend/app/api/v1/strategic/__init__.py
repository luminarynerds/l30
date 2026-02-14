"""Strategic Planning API module.

This package organizes strategic planning endpoints into 9 domain-specific
modules for better maintainability and team scalability.

Module structure:
- plans.py (7 endpoints) - Strategic plan CRUD and activation
- goals.py (7 endpoints) - Goal management and progress tracking
- milestones.py (5 endpoints) - Milestone tracking and celebration
- comments.py (5 endpoints) - Goal comment threads and discussions
- notifications.py (4 endpoints) - User notifications for strategic events
- attachments.py (4 endpoints) - File attachments for goals and milestones
- templates.py (5 endpoints) - Goal template management and seeding
- analytics.py (2 endpoints) - Analytics and board reports
- public.py (4 endpoints) - Public-facing strategic content and dashboard
- common.py (2 functions) - Shared auth helpers (require_staff, require_admin)

Total: 43 endpoints organized by business domain
"""

from fastapi import APIRouter

# Import all domain routers
from .plans import router as plans_router
from .goals import router as goals_router
from .milestones import router as milestones_router
from .comments import router as comments_router
from .notifications import router as notifications_router
from .attachments import router as attachments_router
from .templates import router as templates_router
from .analytics import router as analytics_router
from .public import router as public_router

# Aggregate all routers into a single strategic planning router
router = APIRouter(prefix="/strategic", tags=["strategic-planning"])

# Mount all domain routers
router.include_router(plans_router)
router.include_router(goals_router)
router.include_router(milestones_router)
router.include_router(comments_router)
router.include_router(notifications_router)
router.include_router(attachments_router)
router.include_router(templates_router)
router.include_router(analytics_router)
router.include_router(public_router)

__all__ = ["router"]
