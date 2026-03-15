"""Convenience GET endpoint aliases for frontend compatibility."""

from typing import List
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.rate_limit import limiter
from ....models.user import User
from ....schemas.cannabis_strain import (
    CannabisEventResponse, CannabisStrainSummary, ConsumptionLogResponse,
    DiscussionReplyResponse, JournalEntryResponse, StrainListResponse,
)
from ....services.cannabis import CannabisService as CannabisStrainService
from ..auth import get_current_user, get_current_user_optional
from ..dependencies import get_age_verified_user, verify_age_for_user
from .common import require_seed_library_enabled

router = APIRouter()

@router.get("/events/{event_id}/register", response_model=CannabisEventResponse)
async def get_events__event_id__register(
    event_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """
    Get event details for registration purposes.

    Retrieves full event information to prepare for registration.
    Public endpoint - age verification only required if event requires it.
    """
    # Fetch the event
    events, _ = await CannabisStrainService.get_upcoming_events(
        db=db,
        event_type=None,
        page=1,
        per_page=1000,  # Fetch enough to find the event
    )

    # Find the specific event
    event = next((e for e in events if e.id == event_id), None)
    if not event:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")

    # Check age verification if event requires it
    if event.requires_age_verification:
        if current_user:
            is_age_verified = await verify_age_for_user(db, current_user)
            if not is_age_verified:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Age verification required to view this event"
                )
        else:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Age verification required to view this event"
            )

    return CannabisEventResponse.model_validate(event)



@router.get("/journal/{entry_id}", response_model=JournalEntryResponse)
async def get_journal__entry_id_(
    entry_id: int,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """
    Get a specific journal entry by ID.

    Returns a single personal journal entry. Only the author can view their entries.
    This is private data that is never shared or used for analytics.
    Requires age verification (21+).
    """
    # Use service method to fetch the journal entry
    entry = await CannabisStrainService.get_journal_entry(
        db=db,
        entry_id=entry_id,
        user_id=verified_user.id,
    )

    if not entry:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Journal entry not found"
        )

    return JournalEntryResponse.model_validate(entry)



@router.get("/lists/{list_id}/strains", response_model=List[CannabisStrainSummary])
async def get_lists__list_id__strains(
    list_id: int,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """
    Get all strains in a strain list.

    Returns paginated list of strains contained in the specified list.
    Accessible to list owner or if list is public.
    Requires age verification (21+).
    """
    

    # Get the list with strains
    strain_list = await CannabisStrainService.get_strain_list(
        db=db,
        list_id=list_id,
        user_id=verified_user.id,
    )
    if not strain_list:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="List not found")

    # Extract strains from list items
    strains = [item.strain for item in strain_list.items]

    # Apply pagination
    start_idx = (page - 1) * per_page
    end_idx = start_idx + per_page
    paginated_strains = strains[start_idx:end_idx]

    return [CannabisStrainSummary.model_validate(s) for s in paginated_strains]



@router.get("/lists/{list_id}/strains/{strain_id}", response_model=CannabisStrainSummary)
async def get_lists__list_id__strains__strain_id_(
    list_id: int,
    strain_id: int,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """
    Get a specific strain from a strain list.

    Returns information about a strain within a specific list, including any
    user notes associated with that item in the list.
    Accessible to list owner or if list is public.
    Requires age verification (21+).
    """
    # Use service method to get the strain list
    strain_list = await CannabisStrainService.get_strain_list(
        db=db,
        list_id=list_id,
        user_id=verified_user.id,
    )

    if not strain_list:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="List not found")

    # Check access: must be owner or list must be public
    if strain_list.user_id != verified_user.id and not strain_list.is_public:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied to this list")

    # Find the strain in the list
    list_item = next(
        (item for item in strain_list.items if item.strain_id == strain_id),
        None
    )

    if not list_item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Strain not found in this list"
        )

    return CannabisStrainSummary.model_validate(list_item.strain)

