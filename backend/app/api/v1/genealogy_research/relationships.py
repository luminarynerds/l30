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
    "/projects/{project_id}/relationships",
    response_model=RelationshipResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_relationship(
    project_id: int,
    rel_data: RelationshipCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a family relationship between two persons."""
    await _check_access(db, project_id, current_user.id, ProjectRole.EDITOR)

    # Verify both persons belong to this project
    for pid in [rel_data.person1_id, rel_data.person2_id]:
        person = await GenealogyResearchService.get_person(db, pid)
        if not person or person.project_id != project_id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Person {pid} not found in this project",
            )

    return await GenealogyResearchService.create_relationship(
        db,
        project_id=project_id,
        created_by=current_user.id,
        **rel_data.model_dump(),
    )


@router.get(
    "/projects/{project_id}/persons/{person_id}/relationships",
    response_model=List[RelationshipResponse],
)
async def get_person_relationships(
    project_id: int,
    person_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get all relationships for a person."""
    await _check_access(db, project_id, current_user.id)
    return await GenealogyResearchService.get_person_relationships(db, person_id)


@router.delete(
    "/projects/{project_id}/relationships/{relationship_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_relationship(
    project_id: int,
    relationship_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a family relationship."""
    await _check_access(db, project_id, current_user.id, ProjectRole.EDITOR)

    result = await db.execute(
        select(FamilyRelationship).where(
            and_(
                FamilyRelationship.id == relationship_id,
                FamilyRelationship.project_id == project_id,
            )
        )
    )
    rel = result.scalar_one_or_none()
    if not rel:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Relationship not found",
        )

    await db.delete(rel)
    await db.commit()


