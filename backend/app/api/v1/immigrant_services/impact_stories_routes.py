"""
Immigrant Services API Routes

Provides endpoints for:
- Citizenship resources
- ESL classes and enrollments
- Conversation circles
- Cultural programs
- Translation services
- Community liaison contacts
- Multilingual resources
- Welcome packets
- Partner organizations
- Impact stories
"""

from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy import desc, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from sqlalchemy import select

from ....core.database import get_db
from ....models.immigrant_services import (
    CitizenshipResource, ESLClass, ESLEnrollment,
    ConversationCircle, CulturalProgram, CulturalProgramRegistration,
    TranslationService, TranslationRequest,
    CommunityLiaisonContact, MultilingualResource,
    WelcomePacket, WelcomePacketAssembly, WelcomePacketDistribution,
    PartnerOrganization, ImpactStory,
    ClassScheduleStatus, TranslationStatus, ImpactStoryStatus, PartnerStatus
)
from ....schemas.immigrant_services import (
    CitizenshipResourceCreate, CitizenshipResourceUpdate, CitizenshipResourceResponse,
    CitizenshipResourceListResponse,
    ESLClassCreate, ESLClassUpdate, ESLClassResponse, ESLClassListResponse,
    ESLEnrollmentCreate, ESLEnrollmentUpdate, ESLEnrollmentResponse,
    ConversationCircleCreate, ConversationCircleUpdate, ConversationCircleResponse,
    ConversationCircleListResponse,
    CulturalProgramCreate, CulturalProgramUpdate, CulturalProgramResponse,
    CulturalProgramListResponse,
    TranslationServiceCreate, TranslationServiceUpdate, TranslationServiceResponse,
    TranslationServiceListResponse,
    TranslationRequestCreate, TranslationRequestUpdate, TranslationRequestResponse,
    TranslationRequestListResponse,
    CommunityLiaisonContactCreate, CommunityLiaisonContactUpdate,
    CommunityLiaisonContactResponse, CommunityLiaisonContactListResponse,
    MultilingualResourceCreate, MultilingualResourceUpdate, MultilingualResourceResponse,
    MultilingualResourceListResponse,
    WelcomePacketCreate, WelcomePacketUpdate, WelcomePacketResponse,
    WelcomePacketListResponse,
    PartnerOrganizationCreate, PartnerOrganizationUpdate, PartnerOrganizationResponse,
    PartnerOrganizationListResponse,
    ImpactStoryCreate, ImpactStoryUpdate, ImpactStoryResponse,
    ImpactStoryListResponse,
)
from ..auth import get_current_user
from ....models.user import User


router = APIRouter()


@router.post("/impact-stories", response_model=ImpactStoryResponse, status_code=status.HTTP_201_CREATED)
async def create_impact_story(
    story_data: ImpactStoryCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new impact story."""
    from datetime import date
    story = ImpactStory(
        **story_data.model_dump(),
        submitted_date=date.today()
    )
    db.add(story)
    await db.commit()
    await db.refresh(story)
    return story


@router.get("/impact-stories", response_model=ImpactStoryListResponse)
async def list_impact_stories(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    status: Optional[str] = None,
    featured_only: bool = False,
    db: AsyncSession = Depends(get_db),
):
    """List impact stories with optional filtering."""
    query = select(ImpactStory)

    if status:
        query = query.where(ImpactStory.status == status)
    if featured_only:
        query = query.where(ImpactStory.featured_on_website == True)

    total = await db.scalar(select(func.count(ImpactStory.id)))

    result = await db.execute(query.order_by(desc(ImpactStory.submitted_date)).limit(limit).offset(offset))
    items = result.scalars().all()

    return ImpactStoryListResponse(
        items=items,
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get("/impact-stories/{story_id}", response_model=ImpactStoryResponse)
async def get_impact_story(
    story_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get a specific impact story."""
    story = await db.get(ImpactStory, story_id)
    if not story:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Story not found")
    # Increment view count
    story.reach_count += 1
    await db.commit()
    return story


@router.patch("/impact-stories/{story_id}", response_model=ImpactStoryResponse)
async def update_impact_story(
    story_id: int,
    story_data: ImpactStoryUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update an impact story."""
    story = await db.get(ImpactStory, story_id)
    if not story:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Story not found")

    for field, value in story_data.model_dump(exclude_unset=True).items():
        setattr(story, field, value)

    await db.commit()
    await db.refresh(story)
    return story
