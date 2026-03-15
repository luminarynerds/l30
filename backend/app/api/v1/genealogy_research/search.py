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
    "/projects/{project_id}/search",
    response_model=GenealogySearchResponse,
)
async def search_project(
    project_id: int,
    search_query: GenealogySearchQuery,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Search across all entities in a project."""
    await _check_access(db, project_id, current_user.id)

    results = await GenealogyResearchService.search_project(
        db,
        project_id,
        search_query.query,
        search_query.search_persons,
        search_query.search_documents,
        search_query.search_notes,
    )

    return GenealogySearchResponse(
        query=search_query.query,
        total_results=len(results),
        results=[GenealogySearchResult(**r) for r in results],
    )


