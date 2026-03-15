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


@router.post("/conversation-circles", response_model=ConversationCircleResponse, status_code=status.HTTP_201_CREATED)
async def create_conversation_circle(
    circle_data: ConversationCircleCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new conversation circle."""
    circle = ConversationCircle(**circle_data.model_dump())
    db.add(circle)
    await db.commit()
    await db.refresh(circle)
    return circle


@router.get("/conversation-circles", response_model=ConversationCircleListResponse)
async def list_conversation_circles(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    circle_type: Optional[str] = None,
    is_active: bool = True,
    db: AsyncSession = Depends(get_db),
):
    """List conversation circles with optional filtering."""
    query = select(ConversationCircle).where(ConversationCircle.is_active == is_active)

    if circle_type:
        query = query.where(ConversationCircle.circle_type == circle_type)

    total = await db.scalar(select(func.count(ConversationCircle.id)).where(ConversationCircle.is_active == is_active))

    result = await db.execute(query.order_by(ConversationCircle.start_date).limit(limit).offset(offset))
    items = result.scalars().all()

    return ConversationCircleListResponse(
        items=items,
        total=total or 0,
        limit=limit,
        offset=offset,
    )


@router.get("/conversation-circles/{circle_id}", response_model=ConversationCircleResponse)
async def get_conversation_circle(
    circle_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get a specific conversation circle."""
    circle = await db.get(ConversationCircle, circle_id)
    if not circle:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Circle not found")
    return circle


@router.patch("/conversation-circles/{circle_id}", response_model=ConversationCircleResponse)
async def update_conversation_circle(
    circle_id: int,
    circle_data: ConversationCircleUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a conversation circle."""
    circle = await db.get(ConversationCircle, circle_id)
    if not circle:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Circle not found")

    for field, value in circle_data.model_dump(exclude_unset=True).items():
        setattr(circle, field, value)

    await db.commit()
    await db.refresh(circle)
    return circle


