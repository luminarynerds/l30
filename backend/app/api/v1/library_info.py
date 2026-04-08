"""
Public library identity endpoint.

Returns the primary library system's public-facing information (name, contact,
address, social links, branding) so the frontend can display it dynamically
instead of hardcoding it. This is the key integration point for deploying
the system for a different library.

No authentication required — this is public info.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, ConfigDict
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ...core.branding import get_branding
from ...core.cache import get_cached_with_lock
from ...core.cache_strategies import CacheStrategy, CacheKeyBuilder, CacheTTL
from ...core.database import get_db
from ...core.logging import get_logger
from ...models.multi_branch import LibrarySystem, Branch, BranchHours

logger = get_logger(__name__)
router = APIRouter(tags=["library-info"])


# ---------------------------------------------------------------------------
# Response schemas
# ---------------------------------------------------------------------------

class LibraryContactInfo(BaseModel):
    """Public contact information."""
    model_config = ConfigDict(from_attributes=True)

    email: str | None = None
    phone: str | None = None
    fax: str | None = None
    contact_email: str | None = None
    privacy_email: str | None = None
    giving_email: str | None = None
    events_email: str | None = None
    makerspace_email: str | None = None


class LibrarySocialLinks(BaseModel):
    """Social media presence."""
    bluesky: str | None = None
    mastodon: str | None = None
    facebook: str | None = None
    instagram: str | None = None


class LibraryAddress(BaseModel):
    """Physical address."""
    model_config = ConfigDict(from_attributes=True)

    address_line1: str | None = None
    address_line2: str | None = None
    city: str | None = None
    state: str | None = None
    zip_code: str | None = None
    country: str | None = None


class BranchHoursEntry(BaseModel):
    """Hours for a single day."""
    day_of_week: int  # 0=Sunday .. 6=Saturday
    open_time: str | None = None
    close_time: str | None = None
    is_closed: bool = False


class BranchSummary(BaseModel):
    """Minimal branch info for public display."""
    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str
    name: str
    short_name: str | None = None
    branch_type: str
    phone: str | None = None
    email: str | None = None
    address_line1: str | None = None
    city: str | None = None
    state: str | None = None
    zip_code: str | None = None


class LibraryInfoResponse(BaseModel):
    """
    Everything a frontend needs to display library identity.

    This single response replaces all hardcoded library-specific constants
    in the frontend (contact info, address, social links, branding).
    """
    # Identity
    code: str
    name: str
    short_name: str | None = None
    legal_name: str | None = None
    website: str | None = None
    copyright_holder: str | None = None
    timezone: str | None = None

    # Contact
    contact: LibraryContactInfo

    # Social
    social: LibrarySocialLinks

    # Address
    address: LibraryAddress

    # Branches (public summary only)
    branches: list[BranchSummary] = []


# ---------------------------------------------------------------------------
# Endpoint
# ---------------------------------------------------------------------------

@router.get("/library-info", response_model=LibraryInfoResponse)
async def get_library_info(
    db: AsyncSession = Depends(get_db),
):
    """
    Get the primary library system's public identity.

    Returns the library's name, contact details, social links, address,
    and branch list. This endpoint is public (no auth required) and cached
    aggressively since library identity rarely changes.

    Another library deploying this system just needs to update the
    LibrarySystem record in the database — the frontend reads from here
    instead of hardcoded constants.
    """
    branding = get_branding()

    async def _fetch():
        # Find the primary library system by the configured code
        result = await db.execute(
            select(LibrarySystem)
            .where(LibrarySystem.code == branding.CARD_PREFIX)
            .where(LibrarySystem.is_active.is_(True))
            .options(selectinload(LibrarySystem.branches))
        )
        system = result.scalar_one_or_none()

        if not system:
            # Fallback: get the first active system
            result = await db.execute(
                select(LibrarySystem)
                .where(LibrarySystem.is_active.is_(True))
                .options(selectinload(LibrarySystem.branches))
                .limit(1)
            )
            system = result.scalar_one_or_none()

        if not system:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No library system configured"
            )

        active_branches = [
            BranchSummary.model_validate(b)
            for b in system.branches
            if b.status == "active"
        ]

        return LibraryInfoResponse(
            code=system.code,
            name=system.name,
            short_name=getattr(system, "short_name", None),
            legal_name=system.legal_name,
            website=system.website,
            copyright_holder=getattr(system, "copyright_holder", None),
            timezone=system.timezone,
            contact=LibraryContactInfo(
                email=system.email,
                phone=system.phone,
                fax=system.fax,
                contact_email=getattr(system, "contact_email", None),
                privacy_email=getattr(system, "privacy_email", None),
                giving_email=getattr(system, "giving_email", None),
                events_email=getattr(system, "events_email", None),
                makerspace_email=getattr(system, "makerspace_email", None),
            ),
            social=LibrarySocialLinks(
                bluesky=getattr(system, "social_bluesky", None),
                mastodon=getattr(system, "social_mastodon", None),
                facebook=getattr(system, "social_facebook", None),
                instagram=getattr(system, "social_instagram", None),
            ),
            address=LibraryAddress(
                address_line1=system.address_line1,
                address_line2=system.address_line2,
                city=system.city,
                state=system.state,
                zip_code=system.zip_code,
                country=system.country,
            ),
            branches=active_branches,
        ).model_dump()

    cache_key = CacheKeyBuilder.build("library_info", branding.CARD_PREFIX)
    return await get_cached_with_lock(
        cache_key,
        _fetch,
        ttl=CacheTTL.LONG,
    )
