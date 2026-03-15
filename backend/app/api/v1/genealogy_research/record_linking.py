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
    "/projects/{project_id}/record-links/analyze",
    response_model=List[RecordLinkResponse],
)
async def analyze_record_links(
    project_id: int,
    threshold: float = Query(0.6, ge=0.0, le=1.0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Run the record linking engine to find potential matches
    between persons and documents based on similarity analysis.
    """
    await _check_access(db, project_id, current_user.id, ProjectRole.EDITOR)

    new_links = await GenealogyResearchService.find_potential_record_links(
        db, project_id, threshold
    )
    return new_links


@router.get(
    "/projects/{project_id}/record-links",
    response_model=List[RecordLinkResponse],
)
async def list_record_links(
    project_id: int,
    status_filter: Optional[str] = Query(None, alias="status"),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List record links for a project."""
    await _check_access(db, project_id, current_user.id)

    query = select(RecordLink).where(RecordLink.project_id == project_id)
    if status_filter:
        query = query.where(RecordLink.status == status_filter)

    query = query.order_by(desc(RecordLink.similarity_score)).offset(skip).limit(limit)
    result = await db.execute(query)
    return result.scalars().all()


@router.put(
    "/projects/{project_id}/record-links/{link_id}",
    response_model=RecordLinkResponse,
)
async def review_record_link(
    project_id: int,
    link_id: int,
    review: RecordLinkReview,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Review a suggested record link (confirm or reject)."""
    await _check_access(db, project_id, current_user.id, ProjectRole.EDITOR)

    link = await GenealogyResearchService.review_record_link(
        db, link_id, review.status, current_user.id, review.reviewer_notes
    )
    if not link:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Record link not found",
        )
    return link


