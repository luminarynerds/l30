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



def require_staff_or_higher(current_user: User = Depends(get_current_user)) -> User:
    """Require STAFF, ADMIN, or SUPER_ADMIN role."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR, UserRole.LEGAL]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Staff access required"
        )
    return current_user


def require_director_or_higher(current_user: User = Depends(get_current_user)) -> User:
    """Require DIRECTOR, ADMIN, or SUPER_ADMIN role."""
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Director access required"
        )
    return current_user


