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


@router.post("/esl-classes", response_model=ESLClassResponse, status_code=status.HTTP_201_CREATED)
async def create_esl_class(
    class_data: ESLClassCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new ESL class."""
    esl_class = ESLClass(**class_data.model_dump())
    db.add(esl_class)
    await db.commit()
    await db.refresh(esl_class)
    return esl_class


@router.get("/esl-classes", response_model=ESLClassListResponse)
async def list_esl_classes(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    level: Optional[str] = None,
    status: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
):
    """List ESL classes with optional filtering."""
    query = select(ESLClass)

    if level:
        query = query.where(ESLClass.level == level)
    if status:
        query = query.where(ESLClass.status == status)

    total = await db.scalar(select(func.count(ESLClass.id)))

    result = await db.execute(query.order_by(ESLClass.start_date).limit(limit).offset(offset))
    items = result.scalars().all()

    return ESLClassListResponse(
        items=items,
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get("/esl-classes/{class_id}", response_model=ESLClassResponse)
async def get_esl_class(
    class_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get a specific ESL class."""
    esl_class = await db.get(ESLClass, class_id)
    if not esl_class:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Class not found")
    return esl_class


@router.patch("/esl-classes/{class_id}", response_model=ESLClassResponse)
async def update_esl_class(
    class_id: int,
    class_data: ESLClassUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update an ESL class."""
    esl_class = await db.get(ESLClass, class_id)
    if not esl_class:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Class not found")

    for field, value in class_data.model_dump(exclude_unset=True).items():
        setattr(esl_class, field, value)

    await db.commit()
    await db.refresh(esl_class)
    return esl_class


@router.delete("/esl-classes/{class_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_esl_class(
    class_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete an ESL class."""
    esl_class = await db.get(ESLClass, class_id)
    if not esl_class:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Class not found")

    await db.delete(esl_class)
    await db.commit()


