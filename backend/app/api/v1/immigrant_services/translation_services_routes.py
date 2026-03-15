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


@router.post("/translation-services", response_model=TranslationServiceResponse, status_code=status.HTTP_201_CREATED)
async def create_translation_service(
    service_data: TranslationServiceCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new translation service."""
    service = TranslationService(**service_data.model_dump())
    db.add(service)
    await db.commit()
    await db.refresh(service)
    return service


@router.get("/translation-services", response_model=TranslationServiceListResponse)
async def list_translation_services(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    source_language: Optional[str] = None,
    target_language: Optional[str] = None,
    is_active: bool = True,
    db: AsyncSession = Depends(get_db),
):
    """List translation services with optional filtering."""
    query = select(TranslationService).where(TranslationService.is_active == is_active)

    if source_language:
        query = query.where(TranslationService.source_language == source_language)
    if target_language:
        query = query.where(TranslationService.target_language == target_language)

    total = await db.scalar(select(func.count(TranslationService.id)).where(TranslationService.is_active == is_active))

    result = await db.execute(query.limit(limit).offset(offset))
    items = result.scalars().all()

    return TranslationServiceListResponse(
        items=items,
        total=total or 0,
        limit=limit,
        offset=offset,
    )


@router.get("/translation-services/{service_id}", response_model=TranslationServiceResponse)
async def get_translation_service(
    service_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get a specific translation service."""
    service = await db.get(TranslationService, service_id)
    if not service:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Service not found")
    return service


@router.patch("/translation-services/{service_id}", response_model=TranslationServiceResponse)
async def update_translation_service(
    service_id: int,
    service_data: TranslationServiceUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a translation service."""
    service = await db.get(TranslationService, service_id)
    if not service:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Service not found")

    for field, value in service_data.model_dump(exclude_unset=True).items():
        setattr(service, field, value)

    await db.commit()
    await db.refresh(service)
    return service


