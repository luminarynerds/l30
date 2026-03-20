"""Community Features API - Staff bios, Ernie sightings, Cookie of the Week"""

from datetime import date, datetime, timedelta
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.community import CookieOfTheWeek, ErnieSighting, StaffBio
from ...models.user import User
from ...services.organization_features_service import OrganizationFeaturesService
from .auth import get_current_user, get_optional_user


async def require_community_features_enabled(db: AsyncSession = Depends(get_db)) -> None:
    """Require community features to be enabled."""
    enabled = await OrganizationFeaturesService.is_feature_enabled(db, "community_features_enabled")
    if not enabled:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Community features are not enabled",
        )


async def require_ernie_sightings_enabled(db: AsyncSession = Depends(get_db)) -> None:
    """Require Ernie sightings feature to be enabled."""
    enabled = await OrganizationFeaturesService.is_feature_enabled(db, "ernie_sightings_enabled")
    if not enabled:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Ernie sightings feature is not enabled",
        )


async def require_cookie_of_week_enabled(db: AsyncSession = Depends(get_db)) -> None:
    """Require cookie of the week feature to be enabled."""
    enabled = await OrganizationFeaturesService.is_feature_enabled(db, "cookie_of_week_enabled")
    if not enabled:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Cookie of the week feature is not enabled",
        )


router = APIRouter(prefix="/community", tags=["community"])


# ============================================================================
# Schemas - Staff Bios
# ============================================================================


class StaffBioResponse(BaseModel):
    """Public view of staff bio"""

    id: int
    staff_name: str
    role: str
    bio: str
    photo_url: Optional[str] = None
    fun_fact: Optional[str] = None
    favorite_book: Optional[str] = None
    years_of_service: Optional[int] = None
    sort_order: int

    class Config:
        from_attributes = True


class StaffBioCreate(BaseModel):
    """Create a staff bio"""

    staff_name: str = Field(..., min_length=1, max_length=100)
    role: str = Field(..., min_length=1, max_length=100)
    bio: str = Field(..., min_length=1)
    photo_url: Optional[str] = Field(default=None, max_length=500)
    fun_fact: Optional[str] = Field(default=None, max_length=500)
    favorite_book: Optional[str] = Field(default=None, max_length=200)
    years_of_service: Optional[int] = Field(default=None, ge=0)
    is_visible: bool = True
    sort_order: int = Field(default=0, ge=0)


class StaffBioUpdate(BaseModel):
    """Update a staff bio (admin)"""

    staff_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    role: Optional[str] = Field(default=None, min_length=1, max_length=100)
    bio: Optional[str] = Field(default=None, min_length=1)
    photo_url: Optional[str] = Field(default=None, max_length=500)
    fun_fact: Optional[str] = Field(default=None, max_length=500)
    favorite_book: Optional[str] = Field(default=None, max_length=200)
    years_of_service: Optional[int] = Field(default=None, ge=0)
    is_visible: Optional[bool] = None
    sort_order: Optional[int] = Field(default=None, ge=0)


class StaffBioSelfUpdate(BaseModel):
    """Self-service update — staff can edit their own personality fields."""

    bio: Optional[str] = Field(default=None, min_length=1)
    photo_url: Optional[str] = Field(default=None, max_length=500)
    fun_fact: Optional[str] = Field(default=None, max_length=500)
    favorite_book: Optional[str] = Field(default=None, max_length=200)


# ============================================================================
# Schemas - Ernie Sightings
# ============================================================================


class ErnieSightingResponse(BaseModel):
    """Ernie the Cat sighting"""

    id: int
    location: str
    activity: str
    spotted_at: datetime
    reported_by: str
    photo_url: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class ErnieSightingCreate(BaseModel):
    """Report an Ernie sighting"""

    location: str = Field(..., min_length=1, max_length=100)
    activity: str = Field(..., min_length=1, max_length=200)
    photo_url: Optional[str] = Field(default=None, max_length=500)


# ============================================================================
# Schemas - Cookie of the Week
# ============================================================================


class CookieOfTheWeekResponse(BaseModel):
    """Cookie of the Week"""

    id: int
    flavor: str
    description: Optional[str] = None
    week_of: date
    next_friday: date
    set_by: str
    recipe_url: Optional[str] = None
    is_classic_recipe: bool
    created_at: datetime

    class Config:
        from_attributes = True


class CookieOfTheWeekCreate(BaseModel):
    """Set the cookie of the week"""

    flavor: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None
    recipe_url: Optional[str] = Field(default=None, max_length=500)
    is_classic_recipe: bool = False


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


def require_staff(user: User) -> User:
    """Require staff, admin, or super admin role"""
    if user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN", "DIRECTOR"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Staff access required"
        )
    return user


def get_next_friday(from_date: date = None) -> date:
    """Calculate next Friday from given date (or today)"""
    if from_date is None:
        from_date = date.today()

    # Find next Friday
    days_until_friday = (4 - from_date.weekday()) % 7
    if days_until_friday == 0:
        # Today is Friday - use next Friday
        days_until_friday = 7

    return from_date + timedelta(days=days_until_friday)


def get_week_of(from_date: date = None) -> date:
    """Get Monday of the current week"""
    if from_date is None:
        from_date = date.today()

    # Find Monday of this week
    days_since_monday = from_date.weekday()
    return from_date - timedelta(days=days_since_monday)


# ============================================================================
# Staff Bios Endpoints
# ============================================================================


@router.get(
    "/staff",
    response_model=List[StaffBioResponse],
    dependencies=[Depends(require_community_features_enabled)],
)
async def list_staff_bios(
    visible_only: bool = Query(default=True, description="Only show visible staff"),
    db: AsyncSession = Depends(get_db),
) -> List[StaffBioResponse]:
    """
    List all staff bios.

    - **visible_only**: Only return visible staff (default: true)
    """
    query = select(StaffBio)

    if visible_only:
        query = query.where(StaffBio.is_visible == True)

    query = query.order_by(StaffBio.sort_order, StaffBio.staff_name)

    result = await db.execute(query)
    return result.scalars().all()


# ============================================================================
# Staff Self-Service Bio Endpoints (must be before /staff/{staff_id})
# ============================================================================


@router.get(
    "/staff/me",
    response_model=StaffBioResponse,
    dependencies=[Depends(require_community_features_enabled)],
)
async def get_my_bio(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> StaffBioResponse:
    """Get the current staff member's own bio."""
    result = await db.execute(
        select(StaffBio).where(StaffBio.user_id == current_user.id)
    )
    staff = result.scalar_one_or_none()

    if not staff:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No bio found for your account. Ask an admin to create one and link it to your user.",
        )

    return staff


@router.put(
    "/staff/me",
    response_model=StaffBioResponse,
    dependencies=[Depends(require_community_features_enabled)],
)
async def update_my_bio(
    update_data: StaffBioSelfUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> StaffBioResponse:
    """Update your own bio — personality fields only (bio, photo, fun fact, favorite book)."""
    result = await db.execute(
        select(StaffBio).where(StaffBio.user_id == current_user.id)
    )
    staff = result.scalar_one_or_none()

    if not staff:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No bio found for your account. Ask an admin to create one and link it to your user.",
        )

    for field, value in update_data.model_dump(exclude_unset=True).items():
        setattr(staff, field, value)

    await db.commit()
    await db.refresh(staff)

    return staff


# ============================================================================
# Public Staff Bio by ID
# ============================================================================


@router.get(
    "/staff/{staff_id}",
    response_model=StaffBioResponse,
    dependencies=[Depends(require_community_features_enabled)],
)
async def get_staff_bio(
    staff_id: int, db: AsyncSession = Depends(get_db)
) -> StaffBioResponse:
    """Get a single staff bio"""
    result = await db.execute(select(StaffBio).where(StaffBio.id == staff_id))
    staff = result.scalar_one_or_none()

    if not staff:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Staff bio not found"
        )

    return staff


@router.post(
    "/admin/staff",
    response_model=StaffBioResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_community_features_enabled)],
)
async def create_staff_bio(
    staff_data: StaffBioCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> StaffBioResponse:
    """Create a staff bio (admin only)"""
    require_admin(current_user)

    staff = StaffBio(**staff_data.model_dump())

    db.add(staff)
    await db.commit()
    await db.refresh(staff)

    return staff


@router.get(
    "/admin/staff/{staff_id}",
    response_model=StaffBioResponse,
    dependencies=[Depends(require_community_features_enabled)],
)
async def get_staff_bio(
    staff_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> StaffBioResponse:
    """Get a staff bio (admin only)"""
    require_admin(current_user)

    result = await db.execute(select(StaffBio).where(StaffBio.id == staff_id))
    staff = result.scalar_one_or_none()

    if not staff:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Staff bio not found"
        )

    return staff


@router.put(
    "/admin/staff/{staff_id}",
    response_model=StaffBioResponse,
    dependencies=[Depends(require_community_features_enabled)],
)
async def update_staff_bio(
    staff_id: int,
    update_data: StaffBioUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> StaffBioResponse:
    """Update a staff bio (admin only)"""
    require_admin(current_user)

    result = await db.execute(select(StaffBio).where(StaffBio.id == staff_id))
    staff = result.scalar_one_or_none()

    if not staff:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Staff bio not found"
        )

    # Update fields
    update_dict = update_data.model_dump(exclude_unset=True)
    for field, value in update_dict.items():
        setattr(staff, field, value)

    await db.commit()
    await db.refresh(staff)

    return staff


@router.delete(
    "/admin/staff/{staff_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_community_features_enabled)],
)
async def delete_staff_bio(
    staff_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    """Delete a staff bio (admin only)"""
    require_admin(current_user)

    result = await db.execute(select(StaffBio).where(StaffBio.id == staff_id))
    staff = result.scalar_one_or_none()

    if not staff:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Staff bio not found"
        )

    await db.delete(staff)
    await db.commit()


# ============================================================================
# Ernie Sightings Endpoints
# ============================================================================


@router.get(
    "/ernie",
    response_model=ErnieSightingResponse,
    dependencies=[Depends(require_ernie_sightings_enabled)],
)
async def get_latest_ernie_sighting(
    db: AsyncSession = Depends(get_db),
) -> ErnieSightingResponse:
    """
    Get the latest Ernie sighting.

    Ernie IV has been at the library since 2021, continuing a noble lineage dating to 1973.
    """
    result = await db.execute(
        select(ErnieSighting).order_by(ErnieSighting.spotted_at.desc()).limit(1)
    )
    sighting = result.scalar_one_or_none()

    if not sighting:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No Ernie sightings yet. Have you seen him?",
        )

    return sighting


@router.get(
    "/ernie/history",
    response_model=List[ErnieSightingResponse],
    dependencies=[Depends(require_ernie_sightings_enabled)],
)
async def get_ernie_history(
    limit: int = Query(default=10, ge=1, le=50), db: AsyncSession = Depends(get_db)
) -> List[ErnieSightingResponse]:
    """Get recent Ernie sightings"""
    result = await db.execute(
        select(ErnieSighting).order_by(ErnieSighting.spotted_at.desc()).limit(limit)
    )
    return result.scalars().all()


@router.post(
    "/admin/ernie",
    response_model=ErnieSightingResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_ernie_sightings_enabled)],
)
async def report_ernie_sighting(
    sighting_data: ErnieSightingCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ErnieSightingResponse:
    """
    Report a new Ernie sighting (staff only).

    Help patrons find Ernie the library cat!
    """
    require_staff(current_user)

    sighting = ErnieSighting(
        **sighting_data.model_dump(),
        reported_by=f"{current_user.first_name} {current_user.last_name}",
        reported_by_id=current_user.id,
    )

    db.add(sighting)
    await db.commit()
    await db.refresh(sighting)

    return sighting


# ============================================================================
# Cookie of the Week Endpoints
# ============================================================================


@router.get(
    "/cookie",
    response_model=CookieOfTheWeekResponse,
    dependencies=[Depends(require_cookie_of_week_enabled)],
)
async def get_cookie_of_week(
    db: AsyncSession = Depends(get_db),
) -> CookieOfTheWeekResponse:
    """
    Get this week's cookie flavor.

    Donna Fay's famous Friday cookies at Elmdale Branch - every Friday at 10 AM!
    """
    # Get current week's cookie
    week_of = get_week_of()

    result = await db.execute(
        select(CookieOfTheWeek).where(CookieOfTheWeek.week_of == week_of).limit(1)
    )
    cookie = result.scalar_one_or_none()

    if not cookie:
        # Try to get most recent cookie
        result = await db.execute(
            select(CookieOfTheWeek).order_by(CookieOfTheWeek.week_of.desc()).limit(1)
        )
        cookie = result.scalar_one_or_none()

    if not cookie:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Cookie of the week not set yet",
        )

    return cookie


@router.get(
    "/cookie/history",
    response_model=List[CookieOfTheWeekResponse],
    dependencies=[Depends(require_cookie_of_week_enabled)],
)
async def get_cookie_history(
    limit: int = Query(default=10, ge=1, le=50), db: AsyncSession = Depends(get_db)
) -> List[CookieOfTheWeekResponse]:
    """Get past cookies of the week"""
    result = await db.execute(
        select(CookieOfTheWeek).order_by(CookieOfTheWeek.week_of.desc()).limit(limit)
    )
    return result.scalars().all()


@router.post(
    "/admin/cookie",
    response_model=CookieOfTheWeekResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_cookie_of_week_enabled)],
)
async def set_cookie_of_week(
    cookie_data: CookieOfTheWeekCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> CookieOfTheWeekResponse:
    """
    Set the cookie of the week (staff/admin only).

    Donna Fay usually sets this, but any staff can update it!
    """
    require_staff(current_user)

    # Calculate week_of and next_friday
    week_of = get_week_of()
    next_friday = get_next_friday()

    # Check if cookie already set for this week
    result = await db.execute(
        select(CookieOfTheWeek).where(CookieOfTheWeek.week_of == week_of)
    )
    existing = result.scalar_one_or_none()

    if existing:
        # Update existing
        for field, value in cookie_data.model_dump().items():
            setattr(existing, field, value)

        existing.set_by = f"{current_user.first_name} {current_user.last_name}"
        existing.set_by_id = current_user.id

        await db.commit()
        await db.refresh(existing)

        return existing
    else:
        # Create new
        cookie = CookieOfTheWeek(
            **cookie_data.model_dump(),
            week_of=week_of,
            next_friday=next_friday,
            set_by=f"{current_user.first_name} {current_user.last_name}",
            set_by_id=current_user.id,
        )

        db.add(cookie)
        await db.commit()
        await db.refresh(cookie)

        return cookie
