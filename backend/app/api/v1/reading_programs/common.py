"""Reading programs shared helpers, dependencies, and inline schemas."""

from datetime import date, datetime, timedelta
from typing import List, Optional

from fastapi import Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import Date, and_, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....core.rate_limit import limiter
from ....models.reading import (
    ReadingAchievement, ReadingLogEntry, ReadingPrize,
    ReadingProgram, ReadingProgramType, ReadingRegistration,
)
from ....models.user import User, UserRole
from ....schemas.reading import (
    LogEntryWithAchievementsResponse, ProgramProgressResponse,
    ReadingAchievementResponse, ReadingLogEntryCreate, ReadingLogEntryResponse,
    ReadingProgramCreate, ReadingProgramResponse,
    ReadingRegistrationCreate, ReadingRegistrationResponse,
)
from ....services.organization_features_service import OrganizationFeaturesService
from ..auth import get_current_user


async def require_reading_programs_enabled(db: AsyncSession = Depends(get_db)) -> None:
    """Require reading programs feature to be enabled."""
    enabled = await OrganizationFeaturesService.is_feature_enabled(db, "reading_programs_enabled")
    if not enabled:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Reading programs feature is not enabled",
        )


router = APIRouter(
    prefix="/reading-programs",
    tags=["reading-programs"],
    dependencies=[Depends(require_reading_programs_enabled)],
)


class PaginatedProgramsResponse(BaseModel):
    """Paginated list of reading programs"""

    items: List[ReadingProgramResponse]
    total: int
    limit: int
    offset: int


class SummerLaunchRequest(BaseModel):
    """Payload for cloning and preparing a new summer reading launch."""

    name: str = Field(..., min_length=3, max_length=200)
    description: Optional[str] = None
    start_date: date
    end_date: date
    theme: str = Field(..., min_length=2, max_length=120)


class SummerLaunchTask(BaseModel):
    """Individual launch automation task."""

    key: str
    title: str
    due_date: date
    notes: str
    status: str = "scheduled"


class SummerLaunchResponse(BaseModel):
    """Response for summer reading launch automation."""

    source_program_id: int
    new_program_id: int
    cloned_prizes: int
    theme: str
    tasks: List[SummerLaunchTask]


def require_staff(user: User):
    """Require staff access."""
    if user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Staff access required")


