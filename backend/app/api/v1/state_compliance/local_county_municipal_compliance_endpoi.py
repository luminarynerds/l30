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



@router.get("/local/{state_code}", response_model=List[dict])
async def list_local_configs_for_state(
    state_code: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_or_higher),
):
    """
    List all local compliance configurations for a state.

    Returns county, city, and district-level compliance overrides.
    """
    service = StateComplianceService(db)
    configs = await service.get_local_configs_for_state(state_code.upper())

    return [
        {
            "id": c.id,
            "jurisdiction_type": c.jurisdiction_type,
            "jurisdiction_name": c.jurisdiction_name,
            "jurisdiction_code": c.jurisdiction_code,
            "has_privacy_override": c.privacy_stricter_than_state,
            "has_retention_override": c.local_retention_override,
            "sanctuary_city": c.sanctuary_city_policies,
            "is_active": c.is_active,
        }
        for c in configs
    ]


@router.get("/effective/{state_code}", response_model=dict)
async def get_effective_compliance(
    state_code: str,
    jurisdiction: Optional[str] = Query(None, description="Local jurisdiction name"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_or_higher),
):
    """
    Get effective compliance requirements combining state and local.

    When a jurisdiction is specified, local requirements override
    state requirements where applicable (stricter takes precedence).
    """
    service = StateComplianceService(db)
    return await service.get_effective_compliance(state_code.upper(), jurisdiction)


