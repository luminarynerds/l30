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


@router.post("/cultural-programs", response_model=CulturalProgramResponse, status_code=status.HTTP_201_CREATED)
async def create_cultural_program(
    program_data: CulturalProgramCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new cultural program."""
    program = CulturalProgram(**program_data.model_dump())
    db.add(program)
    await db.commit()
    await db.refresh(program)
    return program


@router.get("/cultural-programs", response_model=CulturalProgramListResponse)
async def list_cultural_programs(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    program_type: Optional[str] = None,
    status: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
):
    """List cultural programs with optional filtering."""
    query = select(CulturalProgram)

    if program_type:
        query = query.where(CulturalProgram.program_type == program_type)
    if status:
        query = query.where(CulturalProgram.status == status)

    total = await db.scalar(select(func.count(CulturalProgram.id)))

    result = await db.execute(query.order_by(desc(CulturalProgram.event_date)).limit(limit).offset(offset))
    items = result.scalars().all()

    return CulturalProgramListResponse(
        items=items,
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get("/cultural-programs/{program_id}", response_model=CulturalProgramResponse)
async def get_cultural_program(
    program_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get a specific cultural program."""
    program = await db.get(CulturalProgram, program_id)
    if not program:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Program not found")
    return program


@router.patch("/cultural-programs/{program_id}", response_model=CulturalProgramResponse)
async def update_cultural_program(
    program_id: int,
    program_data: CulturalProgramUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a cultural program."""
    program = await db.get(CulturalProgram, program_id)
    if not program:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Program not found")

    for field, value in program_data.model_dump(exclude_unset=True).items():
        setattr(program, field, value)

    await db.commit()
    await db.refresh(program)
    return program


