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


@router.post("/community-liaison-contacts", response_model=CommunityLiaisonContactResponse, status_code=status.HTTP_201_CREATED)
async def create_community_liaison_contact(
    contact_data: CommunityLiaisonContactCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new community liaison contact."""
    contact = CommunityLiaisonContact(**contact_data.model_dump())
    db.add(contact)
    await db.commit()
    await db.refresh(contact)
    return contact


@router.get("/community-liaison-contacts", response_model=CommunityLiaisonContactListResponse)
async def list_community_liaison_contacts(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    role: Optional[str] = None,
    is_active: bool = True,
    db: AsyncSession = Depends(get_db),
):
    """List community liaison contacts with optional filtering."""
    query = select(CommunityLiaisonContact).where(CommunityLiaisonContact.is_active == is_active)

    if role:
        query = query.where(CommunityLiaisonContact.role == role)

    total = await db.scalar(select(func.count(CommunityLiaisonContact.id)).where(CommunityLiaisonContact.is_active == is_active))

    result = await db.execute(query.order_by(CommunityLiaisonContact.last_name).limit(limit).offset(offset))
    items = result.scalars().all()

    return CommunityLiaisonContactListResponse(
        items=items,
        total=total or 0,
        limit=limit,
        offset=offset,
    )


@router.get("/community-liaison-contacts/{contact_id}", response_model=CommunityLiaisonContactResponse)
async def get_community_liaison_contact(
    contact_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get a specific community liaison contact."""
    contact = await db.get(CommunityLiaisonContact, contact_id)
    if not contact:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Contact not found")
    return contact


@router.patch("/community-liaison-contacts/{contact_id}", response_model=CommunityLiaisonContactResponse)
async def update_community_liaison_contact(
    contact_id: int,
    contact_data: CommunityLiaisonContactUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a community liaison contact."""
    contact = await db.get(CommunityLiaisonContact, contact_id)
    if not contact:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Contact not found")

    for field, value in contact_data.model_dump(exclude_unset=True).items():
        setattr(contact, field, value)

    await db.commit()
    await db.refresh(contact)
    return contact


