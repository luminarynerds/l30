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
    "/projects/{project_id}/dna-profiles",
    response_model=DNAProfileResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_dna_profile(
    project_id: int,
    profile_data: DNAProfileCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a DNA profile for a person."""
    await _check_access(db, project_id, current_user.id, ProjectRole.EDITOR)

    return await GenealogyResearchService.create_dna_profile(
        db,
        project_id=project_id,
        created_by=current_user.id,
        **profile_data.model_dump(),
    )


@router.get(
    "/projects/{project_id}/dna-profiles",
    response_model=List[DNAProfileResponse],
)
async def list_dna_profiles(
    project_id: int,
    person_id: Optional[int] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List DNA profiles in a project."""
    await _check_access(db, project_id, current_user.id)

    query = select(DNAProfile).where(DNAProfile.project_id == project_id)
    if person_id:
        query = query.where(DNAProfile.person_id == person_id)

    result = await db.execute(query.order_by(desc(DNAProfile.created_at)))
    return result.scalars().all()


@router.post(
    "/projects/{project_id}/dna-matches",
    response_model=DNAMatchResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_dna_match(
    project_id: int,
    match_data: DNAMatchCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Record a DNA match between two profiles."""
    await _check_access(db, project_id, current_user.id, ProjectRole.EDITOR)

    return await GenealogyResearchService.create_dna_match(
        db, **match_data.model_dump()
    )


@router.get(
    "/projects/{project_id}/dna-profiles/{profile_id}/matches",
    response_model=List[DNAMatchResponse],
)
async def get_dna_matches(
    project_id: int,
    profile_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get DNA matches for a profile."""
    await _check_access(db, project_id, current_user.id)
    return await GenealogyResearchService.get_dna_matches(db, profile_id)


