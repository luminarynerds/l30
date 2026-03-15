"""
Public Records Request API Endpoints.

Handles FOIA and state public records requests.
Access restricted to STAFF, ADMIN, and SUPER_ADMIN roles.
"""

from datetime import date, datetime
from decimal import Decimal
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.public_records_request import (
    ExemptionType,
    JurisdictionType,
    PublicRecordsRequestStatus,
    PublicRecordsRequestType,
)
from ....models.user import User, UserRole
from ....services.public_records_service import PublicRecordsService
from ..auth import get_current_user


router = APIRouter()



def check_staff_access(user: User) -> None:
    """Ensure user has staff access."""
    if user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Staff access required"
        )


