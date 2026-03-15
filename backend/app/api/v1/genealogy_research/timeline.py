"""Genealogy research module."""
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, desc, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.genealogy_research import (
    DNAMatch, DNAProfile, ExternalRecordReference, FamilyRelationship,
    GenealogyDocument, GenealogyPerson, GenealogyResearchProject,
    PersonDocumentLink, ProjectCollaborator, ProjectRole,
    RecordLink, RecordLinkStatus, ResearchGuidanceSuggestion,
    ResearchNote, TimelineEvent,
)
from ....models.user import User
from ....schemas.genealogy_research import (
    CollaboratorInvite, CollaboratorResponse, CollaboratorUpdate,
    DNAMatchCreate, DNAMatchResponse, DNAProfileCreate, DNAProfileResponse,
    DocumentCreate, DocumentResponse, DocumentSummary, DocumentUpdate,
    ExternalReferenceCreate, ExternalReferenceResponse,
    FamilyTreeResponse, FamilyTreeNode,
    GenealogySearchQuery, GenealogySearchResponse, GenealogySearchResult,
    GuidanceComplete, GuidanceDismiss,
    PersonCreate, PersonDocumentLinkCreate, PersonDocumentLinkResponse,
    PersonResponse, PersonSummary, PersonUpdate,
    RecordLinkResponse, RecordLinkReview,
    RelationshipCreate, RelationshipResponse, RelationshipUpdate,
    ResearchGuidanceResponse, ResearchNoteCreate, ResearchNoteResponse, ResearchNoteUpdate,
    ResearchProjectCreate, ResearchProjectDashboard,
    ResearchProjectResponse, ResearchProjectSummary, ResearchProjectUpdate,
    TimelineEventCreate, TimelineEventResponse, TimelineEventUpdate,
    PersonTimelineResponse, FamilyTimelineResponse,
)
from ....services.genealogy_research_service import GenealogyResearchService
from ..auth import get_current_user, get_current_user_optional
from ..dependencies import require_staff

from .common import check_project_access

router = APIRouter()

# ============================================================================


@router.post(
    "/projects/{project_id}/timeline-events",
    response_model=TimelineEventResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_timeline_event(
    project_id: int,
    event_data: TimelineEventCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a timeline event for a person."""
    await _check_access(db, project_id, current_user.id, ProjectRole.EDITOR)

    return await GenealogyResearchService.create_timeline_event(
        db,
        project_id=project_id,
        created_by=current_user.id,
        **event_data.model_dump(),
    )


@router.get(
    "/projects/{project_id}/persons/{person_id}/timeline",
    response_model=PersonTimelineResponse,
)
async def get_person_timeline(
    project_id: int,
    person_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a person's timeline events."""
    await _check_access(db, project_id, current_user.id)

    person = await GenealogyResearchService.get_person(db, person_id)
    if not person or person.project_id != project_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Person not found"
        )

    events = await GenealogyResearchService.get_person_timeline(db, person_id)
    return PersonTimelineResponse(
        person_id=person_id,
        person_name=f"{person.given_names} {person.surname or ''}".strip(),
        events=[TimelineEventResponse.model_validate(e) for e in events],
    )


@router.get(
    "/projects/{project_id}/family-timeline",
    response_model=FamilyTimelineResponse,
)
async def get_family_timeline(
    project_id: int,
    person_ids: str = Query(..., description="Comma-separated person IDs"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a merged timeline for multiple family members."""
    await _check_access(db, project_id, current_user.id)

    ids = [int(pid.strip()) for pid in person_ids.split(",") if pid.strip()]
    events = await GenealogyResearchService.get_family_timeline(
        db, project_id, ids
    )

    return FamilyTimelineResponse(
        project_id=project_id,
        person_ids=ids,
        events=[TimelineEventResponse.model_validate(e) for e in events],
    )


@router.put(
    "/projects/{project_id}/timeline-events/{event_id}",
    response_model=TimelineEventResponse,
)
async def update_timeline_event(
    project_id: int,
    event_id: int,
    update_data: TimelineEventUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a timeline event."""
    await _check_access(db, project_id, current_user.id, ProjectRole.EDITOR)

    result = await db.execute(
        select(TimelineEvent).where(
            and_(
                TimelineEvent.id == event_id,
                TimelineEvent.project_id == project_id,
            )
        )
    )
    event = result.scalar_one_or_none()
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Timeline event not found",
        )

    for field, value in update_data.model_dump(exclude_unset=True).items():
        setattr(event, field, value)

    await db.commit()
    await db.refresh(event)
    return event


@router.delete(
    "/projects/{project_id}/timeline-events/{event_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_timeline_event(
    project_id: int,
    event_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a timeline event."""
    await _check_access(db, project_id, current_user.id, ProjectRole.EDITOR)

    result = await db.execute(
        select(TimelineEvent).where(
            and_(
                TimelineEvent.id == event_id,
                TimelineEvent.project_id == project_id,
            )
        )
    )
    event = result.scalar_one_or_none()
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Timeline event not found",
        )

    await db.delete(event)
    await db.commit()


