# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Strategic Planning API module.

This package organizes strategic planning endpoints into domain-specific
modules for better maintainability and team scalability.

Module structure:
- plans.py       - Plan CRUD, activation, status changes, import/export
- goals.py       - Goal CRUD, progress tracking, reordering, staff view
- milestones.py  - Milestone management (create, update, delete, list)
- templates.py   - Goal template library and seeding
- collaboration.py - Comments and notifications (merged from comments + notifications)
- attachments.py - File attachment upload, listing, deletion
- analytics.py   - Dashboard, Our Story, analytics, board reports
- common.py      - Shared auth helpers (require_staff, require_admin)
"""

from fastapi import APIRouter

# Import all domain routers
from .plans import router as plans_router
from .goals import router as goals_router
from .milestones import router as milestones_router
from .templates import router as templates_router
from .collaboration import router as collaboration_router
from .attachments import router as attachments_router
from .analytics import router as analytics_router
from .initiatives import router as initiatives_router
from .kpis import router as kpis_router

# Aggregate all routers into a single strategic planning router
router = APIRouter(prefix="/strategic", tags=["strategic-planning"])

# Mount all domain routers (no sub-prefix; paths are defined in each module)
router.include_router(plans_router)
router.include_router(goals_router)
router.include_router(milestones_router)
router.include_router(templates_router)
router.include_router(collaboration_router)
router.include_router(attachments_router)
router.include_router(analytics_router)
router.include_router(initiatives_router)
router.include_router(kpis_router)

__all__ = ["router"]
