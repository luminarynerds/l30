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
    "/projects/{project_id}/notes",
    response_model=ResearchNoteResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_research_note(
    project_id: int,
    note_data: ResearchNoteCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a research note."""
    await _check_access(db, project_id, current_user.id, ProjectRole.EDITOR)

    return await GenealogyResearchService.create_research_note(
        db,
        project_id=project_id,
        author_id=current_user.id,
        **note_data.model_dump(),
    )


@router.get(
    "/projects/{project_id}/notes",
    response_model=List[ResearchNoteResponse],
)
async def list_research_notes(
    project_id: int,
    note_type: Optional[str] = Query(None),
    person_id: Optional[int] = Query(None),
    unresolved_only: bool = Query(False),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List research notes in a project."""
    await _check_access(db, project_id, current_user.id)
    return await GenealogyResearchService.list_research_notes(
        db, project_id, note_type, person_id, unresolved_only, skip, limit
    )


@router.put(
    "/projects/{project_id}/notes/{note_id}",
    response_model=ResearchNoteResponse,
)
async def update_research_note(
    project_id: int,
    note_id: int,
    update_data: ResearchNoteUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a research note."""
    await _check_access(db, project_id, current_user.id, ProjectRole.EDITOR)

    result = await db.execute(
        select(ResearchNote).where(
            and_(
                ResearchNote.id == note_id,
                ResearchNote.project_id == project_id,
            )
        )
    )
    note = result.scalar_one_or_none()
    if not note:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Research note not found",
        )

    for field, value in update_data.model_dump(exclude_unset=True).items():
        setattr(note, field, value)

    await db.commit()
    await db.refresh(note)
    return note


