"""
State Compliance API Endpoints.

Provides access to state-specific compliance requirements including:
- Patron confidentiality laws
- Data retention periods
- Law enforcement response requirements
- State library reporting
- ID verification requirements
"""

import logging
from datetime import date
from typing import Any, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.user import User, UserRole
from ....services.state_compliance_service import StateComplianceService
from ..auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter()



@router.get("/dashboard", response_model=dict)
async def get_compliance_dashboard(
    state_code: Optional[str] = Query(None, description="Filter by state"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_or_higher),
):
    """
    Get compliance dashboard data.

    Returns aggregated compliance data including deadlines, alerts,
    compliance scores, and status summaries.
    """
    service = StateComplianceService(db)
    return await service.get_compliance_dashboard_data(
        user_id=current_user.id,
        state_code=state_code.upper() if state_code else None,
    )


@router.put("/dashboard/config", response_model=dict)
async def update_dashboard_config(
    enabled_widgets: Optional[List[str]] = None,
    email_alerts_enabled: Optional[bool] = None,
    alert_frequency: Optional[str] = None,
    default_state_filter: Optional[str] = None,
    default_date_range_days: Optional[int] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_or_higher),
):
    """
    Update user's compliance dashboard configuration.

    Allows customizing which widgets to display and alert preferences.
    """
    service = StateComplianceService(db)
    kwargs = {}
    if enabled_widgets is not None:
        kwargs["enabled_widgets"] = enabled_widgets
    if email_alerts_enabled is not None:
        kwargs["email_alerts_enabled"] = email_alerts_enabled
    if alert_frequency is not None:
        kwargs["alert_frequency"] = alert_frequency
    if default_state_filter is not None:
        kwargs["default_state_filter"] = default_state_filter.upper()
    if default_date_range_days is not None:
        kwargs["default_date_range_days"] = default_date_range_days

    config = await service.create_or_update_dashboard_config(
        user_id=current_user.id, **kwargs
    )

    return {
        "message": "Dashboard configuration updated",
        "enabled_widgets": config.enabled_widgets,
        "email_alerts_enabled": config.email_alerts_enabled,
        "alert_frequency": config.alert_frequency,
    }


