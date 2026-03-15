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

@router.post("/scan")
async def run_compliance_scan(
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """
    Run automated compliance scan across all requirements.

    Checks for overdue verifications, expired certifications, lapsed
    insurance, overdue inspections, and retention policy violations.
    """
    scan_result = await UnifiedComplianceService.run_compliance_scan(
        db=db,
        organization_id=(current_user.home_library_system_id or 1),
    )

    await UnifiedComplianceService.create_audit_entry(
        db=db,
        organization_id=(current_user.home_library_system_id or 1),
        actor_id=current_user.id,
        actor_role=current_user.role.value,
        actor_email=current_user.email,
        action="compliance_scan_executed",
        action_category="compliance_scanning",
        resource_type="compliance_scan",
        resource_id=scan_result["scan_id"],
        resource_description=f"Found {scan_result['violations_found']} violations",
    )

    await db.commit()
    return {"status": "success", "data": scan_result}


