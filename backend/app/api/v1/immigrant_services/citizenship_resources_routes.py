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


@router.post("/citizenship-resources", response_model=CitizenshipResourceResponse, status_code=status.HTTP_201_CREATED)
async def create_citizenship_resource(
    resource_data: CitizenshipResourceCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new citizenship resource."""
    resource = CitizenshipResource(**resource_data.model_dump())
    db.add(resource)
    await db.commit()
    await db.refresh(resource)
    return resource


@router.get("/citizenship-resources", response_model=CitizenshipResourceListResponse)
async def list_citizenship_resources(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    category: Optional[str] = None,
    language: Optional[str] = None,
    is_active: bool = True,
    db: AsyncSession = Depends(get_db),
):
    """List citizenship resources with optional filtering."""
    query = select(CitizenshipResource)

    if not is_active:
        query = query.where(CitizenshipResource.is_active == is_active)
    else:
        query = query.where(CitizenshipResource.is_active == True)

    if category:
        query = query.where(CitizenshipResource.category == category)

    if language:
        query = query.where(CitizenshipResource.languages_available.contains([language]))

    total = await db.scalar(select(func.count(CitizenshipResource.id)).select_from(select(CitizenshipResource).where(
        CitizenshipResource.is_active == (not is_active if not is_active else True)
    ).subquery()))

    result = await db.execute(query.order_by(desc(CitizenshipResource.created_at)).limit(limit).offset(offset))
    items = result.scalars().all()

    return CitizenshipResourceListResponse(
        items=items,
        total=total or 0,
        limit=limit,
        offset=offset,
    )


@router.get("/citizenship-resources/{resource_id}", response_model=CitizenshipResourceResponse)
async def get_citizenship_resource(
    resource_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get a specific citizenship resource."""
    resource = await db.get(CitizenshipResource, resource_id)
    if not resource:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource not found")
    return resource


@router.patch("/citizenship-resources/{resource_id}", response_model=CitizenshipResourceResponse)
async def update_citizenship_resource(
    resource_id: int,
    resource_data: CitizenshipResourceUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a citizenship resource."""
    resource = await db.get(CitizenshipResource, resource_id)
    if not resource:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource not found")

    for field, value in resource_data.model_dump(exclude_unset=True).items():
        setattr(resource, field, value)

    await db.commit()
    await db.refresh(resource)
    return resource


@router.delete("/citizenship-resources/{resource_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_citizenship_resource(
    resource_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a citizenship resource."""
    resource = await db.get(CitizenshipResource, resource_id)
    if not resource:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource not found")

    await db.delete(resource)
    await db.commit()


