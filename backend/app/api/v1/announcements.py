"""Announcements API - Library-wide notifications for patrons"""

from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import and_, case, cast, func, or_, select, String
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.pagination import PaginationParams, calculate_total_pages
from ...schemas.common import PaginatedResponse, PaginationInfo
from ...models.announcements import Announcement, AnnouncementPriority
from ...models.user import User
from .auth import get_current_user, get_optional_user

router = APIRouter(prefix="/announcements", tags=["announcements"])


# ============================================================================
# Schemas
# ============================================================================


class AnnouncementResponse(BaseModel):
    """Public view of an announcement"""

    id: int
    title: str
    content: str
    priority: AnnouncementPriority
    active: bool
    starts_at: Optional[datetime] = None
    ends_at: Optional[datetime] = None
    show_on_homepage: bool
    show_banner: bool
    dismissible: bool
    target_audience: Optional[str] = None
    created_at: datetime
    created_by_name: Optional[str] = None

    class Config:
        from_attributes = True


class AnnouncementCreate(BaseModel):
    """Create a new announcement"""

    title: str = Field(..., min_length=1, max_length=200)
    content: str = Field(..., min_length=1)
    priority: AnnouncementPriority = AnnouncementPriority.NORMAL.value
    active: bool = True
    starts_at: Optional[datetime] = None
    ends_at: Optional[datetime] = None
    show_on_homepage: bool = True
    show_banner: bool = False
    dismissible: bool = True
    target_audience: Optional[str] = Field(default=None, max_length=50)


class AnnouncementUpdate(BaseModel):
    """Update an announcement"""

    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    content: Optional[str] = Field(default=None, min_length=1)
    priority: Optional[AnnouncementPriority] = None
    active: Optional[bool] = None
    starts_at: Optional[datetime] = None
    ends_at: Optional[datetime] = None
    show_on_homepage: Optional[bool] = None
    show_banner: Optional[bool] = None
    dismissible: Optional[bool] = None
    target_audience: Optional[str] = Field(default=None, max_length=50)


# ============================================================================
# Helper Functions
# ============================================================================


def require_admin(user: User) -> User:
    """Require admin or super admin role"""
    if user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required"
        )
    return user


def is_announcement_active(announcement: Announcement, now: datetime) -> bool:
    """Check if announcement should be displayed now"""
    if not announcement.active:
        return False

    # Check start date
    if announcement.starts_at and now < announcement.starts_at:
        return False

    # Check end date
    if announcement.ends_at and now > announcement.ends_at:
        return False

    return True


# ============================================================================
# Public Endpoints
# ============================================================================


@router.get("", response_model=PaginatedResponse[AnnouncementResponse])
async def list_announcements(
    active_only: bool = Query(
        default=True, description="Only return currently active announcements"
    ),
    priority: Optional[AnnouncementPriority] = Query(
        default=None, description="Filter by priority"
    ),
    target_audience: Optional[str] = Query(
        default=None, description="Filter by target audience"
    ),
    homepage_only: bool = Query(
        default=False, description="Only return homepage announcements"
    ),
    pagination: PaginationParams = Depends(),
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
) -> PaginatedResponse[AnnouncementResponse]:
    """
    List announcements.

    - **active_only**: Only show currently active announcements (default: true)
    - **priority**: Filter by priority (normal, important, urgent)
    - **target_audience**: Filter by target audience (all, staff, patrons, students)
    - **homepage_only**: Only show announcements marked for homepage
    """
    query = select(Announcement)
    count_query = select(func.count(Announcement.id))

    # Filter by active status and dates
    if active_only:
        now = datetime.now(timezone.utc)
        query = query.where(Announcement.active == True)
        count_query = count_query.where(Announcement.active == True)

        # Filter by start/end dates
        date_filters = [
            or_(Announcement.starts_at == None, Announcement.starts_at <= now),
            or_(Announcement.ends_at == None, Announcement.ends_at > now),
        ]
        query = query.where(*date_filters)
        count_query = count_query.where(*date_filters)

    # Filter by priority
    if priority:
        query = query.where(Announcement.priority == priority)
        count_query = count_query.where(Announcement.priority == priority)

    # Filter by target audience
    if target_audience:
        audience_filter = or_(
            Announcement.target_audience == None,
            Announcement.target_audience == target_audience,
            Announcement.target_audience == "all",
        )
        query = query.where(audience_filter)
        count_query = count_query.where(audience_filter)

    # Filter by homepage
    if homepage_only:
        query = query.where(Announcement.show_on_homepage == True)
        count_query = count_query.where(Announcement.show_on_homepage == True)

    # Count query
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Order by priority (urgent first), then created date
    priority_rank = case(
        (cast(Announcement.priority, String) == 'urgent', 0),
        (cast(Announcement.priority, String) == 'important', 1),
        (cast(Announcement.priority, String) == 'normal', 2),
        else_=3,
    )

    query = (
        query.order_by(priority_rank.asc(), Announcement.created_at.desc())
        .offset(pagination.offset)
        .limit(pagination.limit)
    )

    result = await db.execute(query)
    items = result.scalars().all()

    total_pages = calculate_total_pages(total, pagination.page_size)
    return PaginatedResponse(
        data=[AnnouncementResponse.model_validate(a) for a in items],
        pagination=PaginationInfo(
            page=pagination.page,
            per_page=pagination.page_size,
            total=total,
            total_pages=total_pages,
            has_next=pagination.page < total_pages,
            has_previous=pagination.page > 1,
        ),
    )


@router.get("/{announcement_id}", response_model=AnnouncementResponse)
async def get_announcement(
    announcement_id: int, db: AsyncSession = Depends(get_db)
) -> AnnouncementResponse:
    """Get a single announcement by ID"""
    result = await db.execute(
        select(Announcement).where(Announcement.id == announcement_id)
    )
    announcement = result.scalar_one_or_none()

    if not announcement:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Announcement not found"
        )

    return announcement


# ============================================================================
# Admin Endpoints
# ============================================================================


@router.post(
    "/admin/announcements",
    response_model=AnnouncementResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_announcement(
    announcement_data: AnnouncementCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> AnnouncementResponse:
    """
    Create a new announcement (admin only).

    Announcements can be scheduled with start/end dates and targeted to specific audiences.
    """
    require_admin(current_user)

    # Create announcement
    announcement = Announcement(
        **announcement_data.model_dump(),
        created_by_id=current_user.id,
        created_by_name=f"{current_user.first_name} {current_user.last_name}",
    )

    db.add(announcement)
    await db.commit()
    await db.refresh(announcement)

    return announcement


@router.put(
    "/admin/announcements/{announcement_id}", response_model=AnnouncementResponse
)
async def update_announcement(
    announcement_id: int,
    update_data: AnnouncementUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> AnnouncementResponse:
    """Update an announcement (admin only)"""
    require_admin(current_user)

    result = await db.execute(
        select(Announcement).where(Announcement.id == announcement_id)
    )
    announcement = result.scalar_one_or_none()

    if not announcement:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Announcement not found"
        )

    # Update fields
    update_dict = update_data.model_dump(exclude_unset=True)
    for field, value in update_dict.items():
        setattr(announcement, field, value)

    await db.commit()
    await db.refresh(announcement)

    return announcement


@router.delete(
    "/admin/announcements/{announcement_id}", status_code=status.HTTP_204_NO_CONTENT
)
async def delete_announcement(
    announcement_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    """Delete an announcement (admin only)"""
    require_admin(current_user)

    result = await db.execute(
        select(Announcement).where(Announcement.id == announcement_id)
    )
    announcement = result.scalar_one_or_none()

    if not announcement:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Announcement not found"
        )

    await db.delete(announcement)
    await db.commit()


@router.patch(
    "/admin/announcements/{announcement_id}/toggle", response_model=AnnouncementResponse
)
async def toggle_announcement(
    announcement_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> AnnouncementResponse:
    """Toggle announcement active status (admin only)"""
    require_admin(current_user)

    result = await db.execute(
        select(Announcement).where(Announcement.id == announcement_id)
    )
    announcement = result.scalar_one_or_none()

    if not announcement:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Announcement not found"
        )

    announcement.active = not announcement.active

    await db.commit()
    await db.refresh(announcement)

    return announcement


@router.get("/admin/announcements/stats/summary")
async def get_announcement_stats(
    db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)
) -> dict:
    """Get announcement statistics (admin only)"""
    require_admin(current_user)

    now = datetime.now(timezone.utc)

    # Single SQL query instead of loading all announcements into memory
    stats_row = (await db.execute(
        select(
            func.count(Announcement.id).label("total"),
            func.count(Announcement.id).filter(
                and_(
                    Announcement.active == True,
                    or_(Announcement.starts_at.is_(None), Announcement.starts_at <= now),
                    or_(Announcement.ends_at.is_(None), Announcement.ends_at > now),
                )
            ).label("active_now"),
            func.count(Announcement.id).filter(
                and_(Announcement.starts_at.isnot(None), Announcement.starts_at > now)
            ).label("scheduled_future"),
        )
    )).one()

    # Priority breakdown via SQL
    priority_rows = (await db.execute(
        select(Announcement.priority, func.count(Announcement.id))
        .group_by(Announcement.priority)
    )).all()
    by_priority = {p.value: 0 for p in AnnouncementPriority}
    for row in priority_rows:
        if row[0]:
            by_priority[row[0].value] = row[1]

    return {
        "total_announcements": stats_row.total,
        "active_now": stats_row.active_now,
        "scheduled_future": stats_row.scheduled_future,
        "by_priority": by_priority,
    }
