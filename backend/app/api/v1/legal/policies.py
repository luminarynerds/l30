"""
API endpoints for legal educational resources and service providers.

This module handles guides, service providers, clinics, and related resources
for legal education and consultation.
"""

from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.exceptions import ResourceNotFoundError
from ....core.error_codes import ErrorCode
from ....models.user import User
from ....schemas.legal import (
    LegalGuideCreate, LegalGuideUpdate, LegalGuideResponse,
    LegalGuideSummaryResponse, LegalGuideListResponse,
    LegalServiceProviderCreate, LegalServiceProviderUpdate,
    LegalServiceProviderResponse, LegalServiceProviderSummaryResponse,
    LegalServiceProviderListResponse, LegalServiceProviderSearchRequest,
    LegalClinicCreate, LegalClinicUpdate, LegalClinicResponse,
    LegalClinicSummaryResponse, LegalClinicListResponse,
    LegalClinicRegistrationCreate, LegalClinicRegistrationResponse,
    LegalClinicRegistrationListResponse, LegalClinicFeedbackCreate,
    KnowYourRightsGuideResponse, KnowYourRightsListResponse,
    EmergencyResourceResponse, EmergencyResourceListResponse,
)
from ....services import legal_service
from .dependencies import get_current_user, get_current_user_optional

router = APIRouter()


# ============================================================================
# Legal Guides
# ============================================================================

@router.get("/guides", response_model=LegalGuideListResponse)
async def list_guides(
    topic_id: Optional[int] = Query(None),
    is_featured: Optional[bool] = Query(None),
    reading_level: Optional[str] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db)
):
    """
    List step-by-step legal guides.

    Guides are written at an 8th grade reading level by default
    and include flowcharts, timelines, and printable checklists.
    """
    guides, total = await legal_service.list_guides(
        db, topic_id=topic_id, is_featured=is_featured,
        reading_level=reading_level, skip=offset, limit=limit
    )
    return {
        "guides": [_guide_to_summary(g) for g in guides],
        "total": total,
        "limit": limit,
        "offset": offset
    }


@router.get("/guides/{guide_id}", response_model=LegalGuideResponse)
async def get_guide(
    guide_id: int,
    db: AsyncSession = Depends(get_db)
):
    """
    Get a complete step-by-step legal guide.

    Includes all steps, timelines, cost breakdowns, common scenarios,
    and guidance on when an attorney is needed.
    """
    guide = await legal_service.get_guide_by_id(db, guide_id)
    if not guide:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Legal guide not found"
        )
    return _guide_to_response(guide)


@router.get("/guides/slug/{slug}", response_model=LegalGuideResponse)
async def get_guide_by_slug(
    slug: str,
    db: AsyncSession = Depends(get_db)
):
    """Get a legal guide by its URL slug."""
    guide = await legal_service.get_guide_by_slug(db, slug)
    if not guide:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Legal guide not found"
        )
    return _guide_to_response(guide)


@router.post("/guides/{guide_id}/helpful")
async def record_guide_feedback(
    guide_id: int,
    was_helpful: bool = Query(..., description="Was this guide helpful?"),
    db: AsyncSession = Depends(get_db)
):
    """Record whether a guide was helpful (anonymous feedback)."""
    await legal_service.record_guide_helpful(db, guide_id, was_helpful)
    return {"status": "recorded"}


@router.post("/guides", response_model=LegalGuideResponse, status_code=status.HTTP_201_CREATED)
async def create_guide(
    guide_data: LegalGuideCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Create a new legal guide. Requires staff access."""
    guide = await legal_service.create_guide(
        db, guide_data.model_dump(), created_by_id=current_user.id
    )
    return _guide_to_response(guide)


@router.patch("/guides/{guide_id}", response_model=LegalGuideResponse)
async def update_guide(
    guide_id: int,
    guide_data: LegalGuideUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update a legal guide. Requires staff access."""
    guide = await legal_service.update_guide(
        db, guide_id, guide_data.model_dump(exclude_unset=True),
        updated_by_id=current_user.id
    )
    return _guide_to_response(guide)


@router.post("/guides/{guide_id}/publish", response_model=LegalGuideResponse)
async def publish_guide(
    guide_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Publish a legal guide. Requires staff access."""
    guide = await legal_service.publish_guide(
        db, guide_id, published_by_id=current_user.id
    )
    return _guide_to_response(guide)


# ============================================================================
# Service Providers (Legal Aid Directory)
# ============================================================================

@router.get("/providers", response_model=LegalServiceProviderListResponse)
async def list_providers(
    provider_type: Optional[str] = Query(None, description="Filter by provider type"),
    topic_id: Optional[int] = Query(None, description="Filter by legal topic"),
    city: Optional[str] = Query(None, description="Filter by city"),
    state: Optional[str] = Query(None, description="Filter by state"),
    language: Optional[str] = Query(None, description="Filter by language spoken"),
    accepts_walkins: Optional[bool] = Query(None),
    virtual_services: Optional[bool] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db)
):
    """
    List legal service providers (legal aid, pro bono, etc.).

    Includes eligibility information, services offered, and languages.
    """
    providers, total = await legal_service.list_providers(
        db, provider_type=provider_type, topic_id=topic_id,
        city=city, state=state, language=language,
        accepts_walkins=accepts_walkins, virtual_services=virtual_services,
        skip=offset, limit=limit
    )
    return {
        "providers": [_provider_to_summary(p) for p in providers],
        "total": total,
        "limit": limit,
        "offset": offset
    }


@router.get("/providers/search", response_model=LegalServiceProviderListResponse)
@router.post("/providers/search", response_model=LegalServiceProviderListResponse)
async def search_providers(
    search_request: LegalServiceProviderSearchRequest,
    offset: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db)
):
    """Search for legal service providers."""
    providers, total = await legal_service.list_providers(
        db, **search_request.model_dump(exclude_none=True),
        skip=offset, limit=limit
    )
    return {
        "providers": [_provider_to_summary(p) for p in providers],
        "total": total,
        "limit": limit,
        "offset": offset
    }


@router.get("/providers/{provider_id}", response_model=LegalServiceProviderResponse)
async def get_provider(
    provider_id: int,
    db: AsyncSession = Depends(get_db)
):
    """Get detailed provider information."""
    provider = await legal_service.get_provider_by_id(db, provider_id)
    if not provider:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Service provider not found"
        )
    return _provider_to_response(provider)


@router.post("/providers", response_model=LegalServiceProviderResponse, status_code=status.HTTP_201_CREATED)
async def create_provider(
    provider_data: LegalServiceProviderCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Create a new service provider. Requires staff access."""
    provider = await legal_service.create_provider(
        db, provider_data.model_dump(), created_by_id=current_user.id
    )
    return _provider_to_response(provider)


# ============================================================================
# Legal Clinics
# ============================================================================

@router.get("/clinics", response_model=LegalClinicListResponse)
async def list_clinics(
    topic_id: Optional[int] = Query(None),
    provider_id: Optional[int] = Query(None),
    from_date: Optional[date] = Query(None),
    to_date: Optional[date] = Query(None),
    is_virtual: Optional[bool] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db)
):
    """
    List scheduled legal clinics.

    Clinics offer free brief consultations with volunteer attorneys.
    """
    clinics, total = await legal_service.list_clinics(
        db, topic_id=topic_id, provider_id=provider_id,
        from_date=from_date, to_date=to_date,
        is_virtual=is_virtual, skip=offset, limit=limit
    )
    return {
        "clinics": [_clinic_to_summary(c) for c in clinics],
        "total": total,
        "limit": limit,
        "offset": offset
    }


@router.get("/clinics/upcoming", response_model=list[LegalClinicSummaryResponse])
async def get_upcoming_clinics(
    days: int = Query(30, ge=1, le=90),
    limit: int = Query(10, ge=1, le=50),
    db: AsyncSession = Depends(get_db)
):
    """Get upcoming clinics with open registration."""
    clinics = await legal_service.list_upcoming_clinics(db, days=days, limit=limit)
    return [_clinic_to_summary(c) for c in clinics]


@router.get("/clinics/{clinic_id}", response_model=LegalClinicResponse)
async def get_clinic(
    clinic_id: int,
    db: AsyncSession = Depends(get_db)
):
    """Get detailed clinic information."""
    clinic = await legal_service.get_clinic_by_id(db, clinic_id)
    if not clinic:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Legal clinic not found"
        )
    return _clinic_to_response(clinic)


@router.post("/clinics/{clinic_id}/register", response_model=LegalClinicRegistrationResponse, status_code=status.HTTP_201_CREATED)
async def register_for_clinic(
    clinic_id: int,
    registration_data: LegalClinicRegistrationCreate,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    """
    Register for a legal clinic.

    Registration may be waitlisted if the clinic is full.
    """
    patron_id = current_user.id if current_user else None
    registration = await legal_service.register_for_clinic(
        db, clinic_id, registration_data.model_dump(), patron_id=patron_id
    )
    return _registration_to_response(registration)


@router.delete("/clinics/registrations/{registration_id}", status_code=status.HTTP_204_NO_CONTENT)
async def cancel_registration(
    registration_id: int,
    db: AsyncSession = Depends(get_db)
):
    """Cancel a clinic registration."""
    await legal_service.cancel_clinic_registration(db, registration_id)


@router.post("/clinics", response_model=LegalClinicResponse, status_code=status.HTTP_201_CREATED)
async def create_clinic(
    clinic_data: LegalClinicCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Create a new legal clinic. Requires staff access."""
    clinic = await legal_service.create_clinic(
        db, clinic_data.model_dump(), created_by_id=current_user.id
    )
    return _clinic_to_response(clinic)


# ============================================================================
# Know Your Rights
# ============================================================================

@router.get("/know-your-rights", response_model=KnowYourRightsListResponse)
async def list_know_your_rights_guides(
    situation: Optional[str] = Query(None, description="Filter by situation type"),
    language: Optional[str] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db)
):
    """
    List Know Your Rights guides.

    Guides cover situations like police encounters, ICE encounters,
    landlord disputes, and debt collection.
    """
    guides, total = await legal_service.list_know_your_rights_guides(
        db, situation=situation, language=language, skip=offset, limit=limit
    )
    return {
        "guides": [_kyr_to_summary(g) for g in guides],
        "total": total,
        "limit": limit,
        "offset": offset
    }


@router.get("/know-your-rights/{slug}", response_model=KnowYourRightsGuideResponse)
async def get_know_your_rights_guide(
    slug: str,
    db: AsyncSession = Depends(get_db)
):
    """
    Get a Know Your Rights guide.

    Includes key rights, do's and don'ts, scripts for what to say,
    and printable wallet cards.
    """
    guide = await legal_service.get_know_your_rights_guide(db, slug)
    if not guide:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Know Your Rights guide not found"
        )
    return _kyr_to_response(guide)


# ============================================================================
# Emergency Resources
# ============================================================================

@router.get("/emergency", response_model=EmergencyResourceListResponse)
async def list_emergency_resources(
    situation: Optional[str] = Query(None),
    is_featured: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db)
):
    """
    List emergency legal resources.

    Includes hotlines, crisis centers, and emergency filing information.
    """
    resources = await legal_service.list_emergency_resources(
        db, situation=situation, is_featured=is_featured
    )
    return {
        "resources": [_emergency_to_response(r) for r in resources],
        "total": len(resources)
    }


# ============================================================================
# Helper Functions
# ============================================================================

def _guide_to_summary(guide) -> dict:
    """Convert guide model to summary response dict."""
    return {
        "id": guide.id,
        "title": guide.title,
        "slug": guide.slug,
        "summary": guide.summary,
        "reading_level": guide.reading_level,
        "is_published": guide.is_published,
        "is_featured": guide.is_featured,
        "topic_id": guide.topic_id,
        "topic_name": guide.topic.name if guide.topic else None
    }


def _guide_to_response(guide) -> dict:
    """Convert guide model to full response dict."""
    return {
        "id": guide.id,
        "title": guide.title,
        "slug": guide.slug,
        "topic_id": guide.topic_id,
        "summary": guide.summary,
        "content": guide.content,
        "reading_level": guide.reading_level,
        "steps": guide.steps or [],
        "related_form_ids": guide.related_form_ids or [],
        "related_guide_ids": guide.related_guide_ids or [],
        "related_resource_urls": guide.related_resource_urls or [],
        "flowchart_data": guide.flowchart_data,
        "flowchart_image_url": guide.flowchart_image_url,
        "timeline_description": guide.timeline_description,
        "cost_breakdown": guide.cost_breakdown or [],
        "common_scenarios": guide.common_scenarios or [],
        "when_need_lawyer": guide.when_need_lawyer,
        "complexity_warning_signs": guide.complexity_warning_signs or [],
        "video_url": guide.video_url,
        "video_transcript": guide.video_transcript,
        "printable_checklist": guide.printable_checklist or [],
        "languages_available": guide.languages_available or ["English"],
        "is_published": guide.is_published,
        "is_featured": guide.is_featured,
        "view_count": guide.view_count,
        "helpful_count": guide.helpful_count,
        "not_helpful_count": guide.not_helpful_count,
        "created_at": guide.created_at,
        "updated_at": guide.updated_at,
        "published_at": guide.published_at,
        "created_by_id": guide.created_by_id,
        "last_reviewed_at": guide.last_reviewed_at,
        "last_reviewed_by_id": guide.last_reviewed_by_id,
        "topic_name": guide.topic.name if guide.topic else None
    }


def _provider_to_summary(provider) -> dict:
    """Convert provider model to summary response dict."""
    return {
        "id": provider.id,
        "name": provider.name,
        "slug": provider.slug,
        "provider_type": provider.provider_type,
        "city": provider.city,
        "state": provider.state,
        "phone": provider.phone,
        "languages_spoken": provider.languages_spoken or ["English"],
        "accepts_walkins": provider.accepts_walkins,
        "virtual_services": provider.virtual_services,
        "is_active": provider.is_active
    }


def _provider_to_response(provider) -> dict:
    """Convert provider model to full response dict."""
    return {
        "id": provider.id,
        "name": provider.name,
        "slug": provider.slug,
        "provider_type": provider.provider_type,
        "description": provider.description,
        "services": provider.services or [],
        "topic_ids": provider.topic_ids or [],
        "eligibility_criteria": provider.eligibility_criteria,
        "income_limits": provider.income_limits,
        "income_limit_percentage": provider.income_limit_percentage,
        "geographic_restrictions": provider.geographic_restrictions,
        "other_requirements": provider.other_requirements,
        "phone": provider.phone,
        "phone_toll_free": provider.phone_toll_free,
        "email": provider.email,
        "website": provider.website,
        "address_line1": provider.address_line1,
        "address_line2": provider.address_line2,
        "city": provider.city,
        "state": provider.state,
        "zip_code": provider.zip_code,
        "hours": provider.hours or {},
        "hours_notes": provider.hours_notes,
        "languages_spoken": provider.languages_spoken or ["English"],
        "accepts_walkins": provider.accepts_walkins,
        "appointment_required": provider.appointment_required,
        "wheelchair_accessible": provider.wheelchair_accessible,
        "virtual_services": provider.virtual_services,
        "specializations": provider.specializations or [],
        "special_populations": provider.special_populations or [],
        "is_active": provider.is_active,
        "is_verified": provider.is_verified,
        "verified_at": provider.verified_at,
        "view_count": provider.view_count,
        "referral_count": provider.referral_count,
        "created_at": provider.created_at,
        "updated_at": provider.updated_at,
        "created_by_id": provider.created_by_id
    }


def _clinic_to_summary(clinic) -> dict:
    """Convert clinic model to summary response dict."""
    spots_available = max(0, clinic.capacity - clinic.current_registrations)
    return {
        "id": clinic.id,
        "title": clinic.title,
        "date": clinic.date,
        "start_time": clinic.start_time,
        "end_time": clinic.end_time,
        "is_virtual": clinic.is_virtual,
        "location_name": clinic.location_name,
        "status": clinic.status,
        "current_registrations": clinic.current_registrations,
        "capacity": clinic.capacity,
        "spots_available": spots_available,
        "topic_name": clinic.topic.name if clinic.topic else None
    }


def _clinic_to_response(clinic) -> dict:
    """Convert clinic model to full response dict."""
    spots_available = max(0, clinic.capacity - clinic.current_registrations)
    return {
        "id": clinic.id,
        "title": clinic.title,
        "topic_id": clinic.topic_id,
        "description": clinic.description,
        "provider_id": clinic.provider_id,
        "date": clinic.date,
        "start_time": clinic.start_time,
        "end_time": clinic.end_time,
        "timezone": clinic.timezone,
        "is_virtual": clinic.is_virtual,
        "virtual_link": clinic.virtual_link,
        "virtual_platform": clinic.virtual_platform,
        "location_name": clinic.location_name,
        "location_address": clinic.location_address,
        "location_room": clinic.location_room,
        "capacity": clinic.capacity,
        "current_registrations": clinic.current_registrations,
        "waitlist_capacity": clinic.waitlist_capacity,
        "current_waitlist": clinic.current_waitlist,
        "registration_required": clinic.registration_required,
        "registration_opens": clinic.registration_opens,
        "registration_closes": clinic.registration_closes,
        "status": clinic.status,
        "eligibility_notes": clinic.eligibility_notes,
        "what_to_bring": clinic.what_to_bring or [],
        "languages_available": clinic.languages_available or ["English"],
        "interpreter_available": clinic.interpreter_available,
        "follow_up_resources": clinic.follow_up_resources or [],
        "wheelchair_accessible": clinic.wheelchair_accessible,
        "asl_interpreter": clinic.asl_interpreter,
        "attorney_names": clinic.attorney_names or [],
        "volunteer_count": clinic.volunteer_count,
        "public_notes": clinic.public_notes,
        "created_at": clinic.created_at,
        "updated_at": clinic.updated_at,
        "created_by_id": clinic.created_by_id,
        "topic_name": clinic.topic.name if clinic.topic else None,
        "provider_name": clinic.provider.name if clinic.provider else None,
        "spots_available": spots_available
    }


def _registration_to_response(registration) -> dict:
    """Convert registration model to response dict."""
    return {
        "id": registration.id,
        "clinic_id": registration.clinic_id,
        "patron_id": registration.patron_id,
        "name": registration.name,
        "email": registration.email,
        "phone": registration.phone,
        "preferred_contact": registration.preferred_contact,
        "status": registration.status,
        "waitlist_position": registration.waitlist_position,
        "accessibility_needs": registration.accessibility_needs,
        "language_preference": registration.language_preference,
        "interpreter_needed": registration.interpreter_needed,
        "issue_description": registration.issue_description,
        "confirmation_sent": registration.confirmation_sent,
        "reminder_sent": registration.reminder_sent,
        "checked_in_at": registration.checked_in_at,
        "created_at": registration.created_at,
        "clinic_title": registration.clinic.title if registration.clinic else None,
        "clinic_date": registration.clinic.date if registration.clinic else None
    }


def _kyr_to_summary(guide) -> dict:
    """Convert KYR guide to summary response dict."""
    return {
        "id": guide.id,
        "title": guide.title,
        "slug": guide.slug,
        "situation": guide.situation,
        "summary": guide.summary,
        "languages_available": guide.languages_available or ["English"],
        "is_published": guide.is_published
    }


def _kyr_to_response(guide) -> dict:
    """Convert KYR guide to full response dict."""
    return {
        "id": guide.id,
        "title": guide.title,
        "slug": guide.slug,
        "situation": guide.situation,
        "summary": guide.summary,
        "content": guide.content,
        "key_rights": guide.key_rights or [],
        "dos": guide.dos or [],
        "donts": guide.donts or [],
        "scripts": guide.scripts or [],
        "when_silent": guide.when_silent,
        "documentation_tips": guide.documentation_tips or [],
        "emergency_contacts": guide.emergency_contacts or [],
        "wallet_card_content": guide.wallet_card_content,
        "wallet_card_pdf_url": guide.wallet_card_pdf_url,
        "video_url": guide.video_url,
        "languages_available": guide.languages_available or ["English"],
        "is_published": guide.is_published,
        "view_count": guide.view_count
    }


def _emergency_to_response(resource) -> dict:
    """Convert emergency resource to response dict."""
    return {
        "id": resource.id,
        "name": resource.name,
        "resource_type": resource.resource_type,
        "situation": resource.situation,
        "phone": resource.phone,
        "phone_toll_free": resource.phone_toll_free,
        "text_number": resource.text_number,
        "website": resource.website,
        "description": resource.description,
        "when_to_call": resource.when_to_call,
        "is_24_7": resource.is_24_7,
        "hours_description": resource.hours_description,
        "languages_available": resource.languages_available or ["English"],
        "is_featured": resource.is_featured
    }
