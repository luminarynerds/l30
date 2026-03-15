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


@router.post("/welcome-packets", response_model=WelcomePacketResponse, status_code=status.HTTP_201_CREATED)
async def create_welcome_packet(
    packet_data: WelcomePacketCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new welcome packet."""
    from datetime import date
    packet = WelcomePacket(
        **packet_data.model_dump(),
        creation_date=date.today()
    )
    db.add(packet)
    await db.commit()
    await db.refresh(packet)
    return packet


@router.get("/welcome-packets", response_model=WelcomePacketListResponse)
async def list_welcome_packets(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    packet_type: Optional[str] = None,
    is_active: bool = True,
    db: AsyncSession = Depends(get_db),
):
    """List welcome packets with optional filtering."""
    query = select(WelcomePacket).where(WelcomePacket.is_active == is_active)

    if packet_type:
        query = query.where(WelcomePacket.packet_type == packet_type)

    total = await db.scalar(select(func.count(WelcomePacket.id)).where(WelcomePacket.is_active == is_active))

    result = await db.execute(query.order_by(WelcomePacket.title).limit(limit).offset(offset))
    items = result.scalars().all()

    return WelcomePacketListResponse(
        items=items,
        total=total or 0,
        limit=limit,
        offset=offset,
    )


@router.get("/welcome-packets/{packet_id}", response_model=WelcomePacketResponse)
async def get_welcome_packet(
    packet_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get a specific welcome packet."""
    packet = await db.get(WelcomePacket, packet_id)
    if not packet:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Packet not found")
    return packet


@router.patch("/welcome-packets/{packet_id}", response_model=WelcomePacketResponse)
async def update_welcome_packet(
    packet_id: int,
    packet_data: WelcomePacketUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a welcome packet."""
    packet = await db.get(WelcomePacket, packet_id)
    if not packet:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Packet not found")

    for field, value in packet_data.model_dump(exclude_unset=True).items():
        setattr(packet, field, value)

    await db.commit()
    await db.refresh(packet)
    return packet


