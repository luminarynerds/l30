import logging
from datetime import date, datetime, time, timedelta, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import and_, desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from ....core.database import get_db
from ....core.pagination_config import PaginationDefaults
from ....models.unified_compliance_audit import *
from ....models.user import User, UserRole
from ....services.unified_compliance_service import UnifiedComplianceService
from ..dependencies import require_admin, require_staff

logger = logging.getLogger(__name__)
router = APIRouter()

from .common import *

# ============================================================================

@router.get("/dashboard")
async def get_compliance_officer_dashboard(
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get unified compliance officer dashboard.

    Returns aggregated data from all compliance subsystems:
    - Overall compliance score
    - Requirement status by regulation
    - Open violations and incidents
    - Staff access flags
    - Law enforcement request status
    - Upcoming deadlines
    """
    dashboard = await UnifiedComplianceService.get_officer_dashboard(
        db=db,
        organization_id=(current_user.home_library_system_id or 1),
    )
    return {"status": "success", "data": dashboard}


