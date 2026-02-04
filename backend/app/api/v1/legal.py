"""
API endpoints for legal resource center.

This module provides comprehensive self-service access to legal resources
including forms, guides, clinics, and court information.

IMPORTANT DISCLAIMER:
All content provided through these endpoints is legal INFORMATION, not legal ADVICE.
Using these resources does not create an attorney-client relationship.
Complex legal situations require consultation with a licensed attorney.
"""

from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.exceptions import ResourceNotFoundError
from ...core.error_codes import ErrorCode
from ...models.user import User
from ...schemas.legal import (
    # Topic schemas
    LegalTopicCreate, LegalTopicUpdate, LegalTopicResponse,
    LegalTopicTreeResponse, LegalTopicListResponse,
    # Form schemas
    LegalFormCreate, LegalFormUpdate, LegalFormResponse,
    LegalFormSummaryResponse, LegalFormListResponse, LegalFormSearchRequest,
    # Packet schemas
    LegalFormPacketCreate, LegalFormPacketUpdate, LegalFormPacketResponse,
    LegalFormPacketSummaryResponse, LegalFormPacketListResponse,
    LegalFormPacketItemCreate,
    # Guide schemas
    LegalGuideCreate, LegalGuideUpdate, LegalGuideResponse,
    LegalGuideSummaryResponse, LegalGuideListResponse,
    # Provider schemas
    LegalServiceProviderCreate, LegalServiceProviderUpdate,
    LegalServiceProviderResponse, LegalServiceProviderSummaryResponse,
    LegalServiceProviderListResponse, LegalServiceProviderSearchRequest,
    # Clinic schemas
    LegalClinicCreate, LegalClinicUpdate, LegalClinicResponse,
    LegalClinicSummaryResponse, LegalClinicListResponse,
    LegalClinicRegistrationCreate, LegalClinicRegistrationResponse,
    LegalClinicRegistrationListResponse, LegalClinicFeedbackCreate,
    # Court schemas
    CourtLocationCreate, CourtLocationUpdate, CourtLocationResponse,
    CourtLocationSummaryResponse, CourtLocationListResponse,
    # Wizard schemas
    FormFinderWizardStart, FormFinderWizardResponse,
    FormFinderAnswerSubmit, FormFinderResultsResponse,
    FormFinderQuestionResponse,
    # Glossary schemas
    LegalGlossaryTermCreate, LegalGlossaryTermUpdate,
    LegalGlossaryTermResponse, LegalGlossaryListResponse,
    # Deadline schemas
    DeadlineRuleResponse, DeadlineCalculationRequest, DeadlineCalculationResponse,
    # Know Your Rights schemas
    KnowYourRightsGuideResponse, KnowYourRightsListResponse,
    # Emergency schemas
    EmergencyResourceResponse, EmergencyResourceListResponse,
    # Fee waiver schemas
    FeeWaiverEligibilityCheckRequest, FeeWaiverEligibilityResponse,
    # Expungement schemas
    ExpungementEligibilityCheckRequest, ExpungementEligibilityResponse,
    # Feedback schemas
    LegalContentFeedbackCreate, LegalContentFeedbackResponse,
    # Statistics schemas
    LegalResourceStatisticsReport,
    # Staff schemas
    LegalStaffGuidelineResponse,
    # Collection schemas (Phase 1 Expansion)
    LegalCollectionCreate, LegalCollectionUpdate, LegalCollectionResponse,
    LegalCollectionListResponse,
    # Disclaimer
    LegalDisclaimerResponse,
)
from ...services import legal_service
from ..v1.dependencies import get_current_user, get_current_user_optional
from .auth import get_current_user, get_current_user_optional

router = APIRouter(prefix="/legal", tags=["legal-resources"])


# ============================================================================
# Standard Disclaimer (required on every response)
# ============================================================================

LEGAL_DISCLAIMER = {
    "disclaimer_text": (
        "IMPORTANT: This is legal INFORMATION, not legal ADVICE. "
        "Using these resources does not create an attorney-client relationship. "
        "Laws change frequently - verify current requirements with the court. "
        "Complex legal situations require consultation with a licensed attorney. "
        "The library is not responsible for outcomes based on this information. "
        "For emergency situations, call 911 or contact the appropriate crisis line."
    ),
    "emergency_contacts": [
        {"name": "Emergency Services", "phone": "911", "description": "Life-threatening emergencies"},
        {"name": "National Domestic Violence Hotline", "phone": "1-800-799-7233", "is_24_7": True},
        {"name": "National Crisis Line", "phone": "988", "is_24_7": True},
    ],
    "quick_exit_enabled": True
}


@router.get("/disclaimer", response_model=LegalDisclaimerResponse)
async def get_disclaimer():
    """Get the standard legal disclaimer for all legal resource pages."""
    return LEGAL_DISCLAIMER


# ============================================================================
# Legal Topics
# ============================================================================

@router.get("/topics", response_model=LegalTopicListResponse)
async def list_topics(
    parent_id: Optional[int] = Query(None, description="Filter by parent topic ID"),
    is_active: bool = Query(True, description="Filter by active status"),
    is_featured: Optional[bool] = Query(None, description="Filter by featured status"),
    offset: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: AsyncSession = Depends(get_db)
):
    """
    List legal topics with optional filtering.

    By default returns root-level topics (no parent).
    Set parent_id to get children of a specific topic.
    """
    topics, total = await legal_service.list_topics(
        db, parent_id=parent_id, is_active=is_active,
        is_featured=is_featured, skip=offset, limit=limit
    )
    return {
        "topics": [_topic_to_response(t) for t in topics],
        "total": total,
        "limit": limit,
        "offset": offset
    }


@router.get("/topics/tree", response_model=list[LegalTopicTreeResponse])
async def get_topic_tree(
    is_active: bool = Query(True),
    db: AsyncSession = Depends(get_db)
):
    """Get the complete hierarchical topic tree."""
    topics = await legal_service.get_topic_tree(db, is_active=is_active)
    return [_topic_to_tree_response(t) for t in topics]


@router.get("/topics/{topic_id}", response_model=LegalTopicResponse)
async def get_topic(
    topic_id: int,
    db: AsyncSession = Depends(get_db)
):
    """Get a specific legal topic by ID."""
    topic = await legal_service.get_topic_by_id(db, topic_id)
    if not topic:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Legal topic not found"
        )

    # Increment view count (async, non-blocking)
    await legal_service.increment_topic_views(db, topic_id)

    return _topic_to_response(topic)


@router.get("/topics/slug/{slug}", response_model=LegalTopicResponse)
async def get_topic_by_slug(
    slug: str,
    db: AsyncSession = Depends(get_db)
):
    """Get a specific legal topic by slug."""
    topic = await legal_service.get_topic_by_slug(db, slug)
    if not topic:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Legal topic not found"
        )

    await legal_service.increment_topic_views(db, topic.id)
    return _topic_to_response(topic)


@router.post("/topics", response_model=LegalTopicResponse, status_code=status.HTTP_201_CREATED)
async def create_topic(
    topic_data: LegalTopicCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Create a new legal topic. Requires staff access."""
    topic = await legal_service.create_topic(
        db, topic_data.model_dump(), created_by_id=current_user.id
    )
    return _topic_to_response(topic)


@router.patch("/topics/{topic_id}", response_model=LegalTopicResponse)
async def update_topic(
    topic_id: int,
    topic_data: LegalTopicUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update a legal topic. Requires staff access."""
    topic = await legal_service.update_topic(
        db, topic_id, topic_data.model_dump(exclude_unset=True)
    )
    return _topic_to_response(topic)


# ============================================================================
# Legal Forms
# ============================================================================

@router.get("/forms", response_model=LegalFormListResponse)
async def list_forms(
    topic_id: Optional[int] = Query(None, description="Filter by topic"),
    jurisdiction: Optional[str] = Query(None, description="Filter by jurisdiction"),
    court_type: Optional[str] = Query(None, description="Filter by court type"),
    difficulty_level: Optional[str] = Query(None, description="Filter by difficulty"),
    language: Optional[str] = Query(None, description="Filter by available language"),
    query: Optional[str] = Query(None, description="Search forms"),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db)
):
    """
    List legal forms with filtering and search.

    Forms are returned with plain language descriptions to help
    users understand which form they need.
    """
    forms, total = await legal_service.list_forms(
        db, topic_id=topic_id, jurisdiction=jurisdiction,
        court_type=court_type, difficulty_level=difficulty_level,
        language=language, query=query, skip=offset, limit=limit
    )
    return {
        "forms": [_form_to_summary(f) for f in forms],
        "total": total,
        "limit": limit,
        "offset": offset
    }


@router.post("/forms/search", response_model=LegalFormListResponse)
async def search_forms(
    search_request: LegalFormSearchRequest,
    offset: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db)
):
    """
    Search for legal forms by keyword.

    Searches form titles, numbers, descriptions, and "when to use" content.
    Search queries are logged anonymously for content improvement.
    """
    forms, total = await legal_service.search_forms(
        db, search_request.query,
        filters=search_request.model_dump(exclude={"query"}, exclude_none=True),
        skip=offset, limit=limit
    )
    return {
        "forms": [_form_to_summary(f) for f in forms],
        "total": total,
        "limit": limit,
        "offset": offset
    }


@router.get("/forms/{form_id}", response_model=LegalFormResponse)
async def get_form(
    form_id: int,
    db: AsyncSession = Depends(get_db)
):
    """
    Get detailed information about a legal form.

    Includes plain language descriptions, filing fees, instructions,
    and field-by-field help where available.
    """
    form = await legal_service.get_form_by_id(db, form_id)
    if not form:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Legal form not found"
        )

    await legal_service.increment_form_views(db, form_id)
    return _form_to_response(form)


@router.post("/forms/{form_id}/download")
async def track_form_download(
    form_id: int,
    db: AsyncSession = Depends(get_db)
):
    """Track a form download for analytics."""
    await legal_service.increment_form_downloads(db, form_id)
    return {"status": "recorded"}


@router.post("/forms", response_model=LegalFormResponse, status_code=status.HTTP_201_CREATED)
async def create_form(
    form_data: LegalFormCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Create a new legal form. Requires staff access."""
    form = await legal_service.create_form(
        db, form_data.model_dump(), created_by_id=current_user.id
    )
    return _form_to_response(form)


@router.patch("/forms/{form_id}", response_model=LegalFormResponse)
async def update_form(
    form_id: int,
    form_data: LegalFormUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update a legal form. Requires staff access."""
    form = await legal_service.update_form(
        db, form_id, form_data.model_dump(exclude_unset=True),
        updated_by_id=current_user.id
    )
    return _form_to_response(form)


# ============================================================================
# Form Packets
# ============================================================================

@router.get("/packets", response_model=LegalFormPacketListResponse)
async def list_packets(
    topic_id: Optional[int] = Query(None),
    jurisdiction: Optional[str] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db)
):
    """
    List form packets (bundles of related forms for common needs).

    Packets include checklists, filing sequences, and total cost estimates.
    Examples: "Uncontested Divorce Packet", "Small Claims Plaintiff Packet"
    """
    packets, total = await legal_service.list_packets(
        db, topic_id=topic_id, jurisdiction=jurisdiction,
        skip=offset, limit=limit
    )
    return {
        "packets": [_packet_to_summary(p) for p in packets],
        "total": total,
        "limit": limit,
        "offset": offset
    }


@router.get("/packets/{packet_id}", response_model=LegalFormPacketResponse)
async def get_packet(
    packet_id: int,
    db: AsyncSession = Depends(get_db)
):
    """
    Get detailed packet information including all forms.

    Includes the complete checklist, filing sequence, instructions,
    and court information for filing.
    """
    packet = await legal_service.get_packet_by_id(db, packet_id)
    if not packet:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Form packet not found"
        )
    return _packet_to_response(packet)


@router.get("/packets/slug/{slug}", response_model=LegalFormPacketResponse)
async def get_packet_by_slug(
    slug: str,
    db: AsyncSession = Depends(get_db)
):
    """Get a form packet by its URL slug."""
    packet = await legal_service.get_packet_by_slug(db, slug)
    if not packet:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Form packet not found"
        )
    return _packet_to_response(packet)


@router.post("/packets", response_model=LegalFormPacketResponse, status_code=status.HTTP_201_CREATED)
async def create_packet(
    packet_data: LegalFormPacketCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Create a new form packet. Requires staff access."""
    forms_data = [f.model_dump() for f in packet_data.forms]
    packet_dict = packet_data.model_dump(exclude={"forms"})
    packet = await legal_service.create_packet(
        db, packet_dict, forms_data, created_by_id=current_user.id
    )
    return _packet_to_response(packet)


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
# Court Locations
# ============================================================================

@router.get("/courts", response_model=CourtLocationListResponse)
async def list_courts(
    court_type: Optional[str] = Query(None),
    jurisdiction: Optional[str] = Query(None),
    city: Optional[str] = Query(None),
    state: Optional[str] = Query(None),
    has_self_help: Optional[bool] = Query(None),
    e_filing: Optional[bool] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db)
):
    """
    List court locations.

    Includes hours, self-help center information, and e-filing availability.
    """
    courts, total = await legal_service.list_courts(
        db, court_type=court_type, jurisdiction=jurisdiction,
        city=city, state=state, has_self_help=has_self_help,
        e_filing=e_filing, skip=offset, limit=limit
    )
    return {
        "courts": [_court_to_summary(c) for c in courts],
        "total": total,
        "limit": limit,
        "offset": offset
    }


@router.get("/courts/{court_id}", response_model=CourtLocationResponse)
async def get_court(
    court_id: int,
    db: AsyncSession = Depends(get_db)
):
    """
    Get detailed court location information.

    Includes filing hours, what to bring, dress code, parking,
    and remote hearing information.
    """
    court = await legal_service.get_court_by_id(db, court_id)
    if not court:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Court location not found"
        )
    return _court_to_response(court)


@router.post("/courts", response_model=CourtLocationResponse, status_code=status.HTTP_201_CREATED)
async def create_court(
    court_data: CourtLocationCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Create a new court location. Requires staff access."""
    court = await legal_service.create_court(
        db, court_data.model_dump(), created_by_id=current_user.id
    )
    return _court_to_response(court)


# ============================================================================
# Form Finder Wizard
# ============================================================================

@router.get("/wizard/start", response_model=FormFinderWizardResponse)
@router.post("/wizard/start", response_model=FormFinderWizardResponse)
async def start_wizard(
    start_data: Optional[FormFinderWizardStart] = None,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    """
    Start a form finder wizard session.

    The wizard asks plain language questions to help determine
    which forms and packets you need.
    """
    patron_id = None
    if start_data and start_data.patron_id:
        patron_id = start_data.patron_id
    elif current_user:
        patron_id = current_user.id

    session = await legal_service.start_wizard_session(db, patron_id=patron_id)
    first_question = await legal_service.get_first_wizard_question(db)

    return {
        "session_token": session.session_token,
        "current_step": first_question.slug if first_question else None,
        "status": session.status,
        "next_question": _question_to_response(first_question) if first_question else None,
        "progress_percentage": 0
    }


@router.get("/wizard/{session_token}/answer", response_model=FormFinderWizardResponse)
@router.post("/wizard/{session_token}/answer", response_model=FormFinderWizardResponse)
async def submit_wizard_answer(
    session_token: str,
    answer_data: FormFinderAnswerSubmit,
    db: AsyncSession = Depends(get_db)
):
    """Submit an answer to a wizard question."""
    session = await legal_service.submit_wizard_answer(
        db, session_token, answer_data.question_slug, answer_data.answer
    )

    next_question = None
    if session.current_step:
        next_question = await legal_service.get_wizard_question(db, session.current_step)

    return {
        "session_token": session.session_token,
        "current_step": session.current_step,
        "status": session.status,
        "next_question": _question_to_response(next_question) if next_question else None,
        "progress_percentage": _calculate_wizard_progress(session)
    }


@router.get("/wizard/{session_token}/complete", response_model=FormFinderResultsResponse)
@router.post("/wizard/{session_token}/complete", response_model=FormFinderResultsResponse)
async def complete_wizard(
    session_token: str,
    db: AsyncSession = Depends(get_db)
):
    """
    Complete the wizard and get recommendations.

    Returns recommended forms, packets, and guides based on your answers.
    """
    session = await legal_service.complete_wizard(db, session_token)

    # Get recommended items
    forms = []
    for form_id in session.recommended_form_ids:
        form = await legal_service.get_form_by_id(db, form_id)
        if form:
            forms.append(_form_to_summary(form))

    packets = []
    for packet_id in session.recommended_packet_ids:
        packet = await legal_service.get_packet_by_id(db, packet_id)
        if packet:
            packets.append(_packet_to_summary(packet))

    guides = []
    for guide_id in session.recommended_guide_ids:
        guide = await legal_service.get_guide_by_id(db, guide_id)
        if guide:
            guides.append(_guide_to_summary(guide))

    return {
        "session_token": session.session_token,
        "recommended_forms": forms,
        "recommended_packets": packets,
        "recommended_guides": guides,
        "jurisdiction_state": session.jurisdiction_state,
        "jurisdiction_county": session.jurisdiction_county,
        "court_type_determined": session.court_type_determined,
        "printable_checklist": _generate_checklist(forms, packets)
    }


@router.get("/wizard/{session_token}/help")
@router.post("/wizard/{session_token}/help")
async def request_wizard_help(
    session_token: str,
    reason: str = Query(..., description="What do you need help with?"),
    db: AsyncSession = Depends(get_db)
):
    """
    Request human help from the wizard.

    Use this when you're not sure how to answer or your situation is complex.
    """
    session = await legal_service.refer_to_help(db, session_token, reason)
    return {
        "status": "referred",
        "message": "A staff member will contact you about your legal question.",
        "next_steps": [
            "Visit the library's legal resource desk",
            "Call the legal help line",
            "Schedule an appointment with the self-help center"
        ]
    }


# ============================================================================
# Legal Glossary
# ============================================================================

@router.get("/glossary", response_model=LegalGlossaryListResponse)
async def list_glossary_terms(
    query: Optional[str] = Query(None, description="Search terms"),
    letter: Optional[str] = Query(None, description="Filter by first letter"),
    offset: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: AsyncSession = Depends(get_db)
):
    """
    List legal glossary terms.

    Includes plain language definitions and pronunciation guides.
    """
    terms, total = await legal_service.list_glossary_terms(
        db, query=query, letter=letter, skip=offset, limit=limit
    )
    return {
        "terms": [_glossary_to_summary(t) for t in terms],
        "total": total,
        "limit": limit,
        "offset": offset
    }


@router.get("/glossary/{slug}", response_model=LegalGlossaryTermResponse)
async def get_glossary_term(
    slug: str,
    db: AsyncSession = Depends(get_db)
):
    """
    Get a glossary term definition.

    Includes simple definition, standard definition, and legal definition.
    """
    term = await legal_service.get_glossary_term(db, slug)
    if not term:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Glossary term not found"
        )
    return _glossary_to_response(term)


@router.post("/glossary", response_model=LegalGlossaryTermResponse, status_code=status.HTTP_201_CREATED)
async def create_glossary_term(
    term_data: LegalGlossaryTermCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Create a new glossary term. Requires staff access."""
    term = await legal_service.create_glossary_term(db, term_data.model_dump())
    return _glossary_to_response(term)


# ============================================================================
# Deadline Calculator
# ============================================================================

@router.get("/deadlines/rules", response_model=list[DeadlineRuleResponse])
async def list_deadline_rules(
    deadline_type: Optional[str] = Query(None),
    jurisdiction: Optional[str] = Query(None),
    topic_id: Optional[int] = Query(None),
    db: AsyncSession = Depends(get_db)
):
    """List available deadline calculation rules."""
    rules = await legal_service.list_deadline_rules(
        db, deadline_type=deadline_type, jurisdiction=jurisdiction, topic_id=topic_id
    )
    return [_deadline_rule_to_response(r) for r in rules]


@router.post("/deadlines/calculate", response_model=DeadlineCalculationResponse)
async def calculate_deadline(
    calculation_request: DeadlineCalculationRequest,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    """
    Calculate a legal deadline.

    Accounts for business days, court holidays, and provides reminder options.
    """
    patron_id = current_user.id if current_user else None
    calculation = await legal_service.calculate_deadline(
        db,
        rule_id=calculation_request.rule_id,
        rule_slug=calculation_request.rule_slug,
        start_date=calculation_request.start_date,
        patron_id=patron_id,
        reminder_email=calculation_request.reminder_email,
        reminder_phone=calculation_request.reminder_phone,
        enable_reminders=calculation_request.enable_reminders,
        user_notes=calculation_request.user_notes
    )

    rule = await legal_service.get_deadline_rule(db, rule_id=calculation.rule_id)

    # Calculate warning dates
    warning_dates = []
    for days_before in (rule.warning_days or [7, 3, 1]):
        warning_date = calculation.deadline_date - timedelta(days=days_before)
        if warning_date > calculation.start_date:
            warning_dates.append(warning_date)

    days_until = (calculation.deadline_date - date.today()).days

    return {
        "id": calculation.id,
        "rule_name": rule.name if rule else "Unknown",
        "start_date": calculation.start_date,
        "deadline_date": calculation.deadline_date,
        "days_until_deadline": days_until,
        "warning_dates": warning_dates,
        "reminders_enabled": calculation.reminders_enabled,
        "user_notes": calculation.user_notes
    }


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
# Fee Waiver Calculator
# ============================================================================

@router.post("/fee-waiver/check", response_model=FeeWaiverEligibilityResponse)
async def check_fee_waiver_eligibility(
    check_request: FeeWaiverEligibilityCheckRequest,
    db: AsyncSession = Depends(get_db)
):
    """
    Check if you may qualify for a fee waiver.

    Based on income, household size, and public benefits.
    This is an estimate - the court makes the final determination.
    """
    result = await legal_service.check_fee_waiver_eligibility(
        db,
        jurisdiction=check_request.jurisdiction,
        household_size=check_request.household_size,
        annual_income=check_request.annual_income,
        receives_public_benefits=check_request.receives_public_benefits
    )
    return result


# ============================================================================
# Expungement Eligibility
# ============================================================================

@router.post("/expungement/check", response_model=ExpungementEligibilityResponse)
async def check_expungement_eligibility(
    check_request: ExpungementEligibilityCheckRequest,
    db: AsyncSession = Depends(get_db)
):
    """
    Check basic expungement eligibility.

    This is a preliminary check only. Eligibility depends on many factors.
    Consult with an attorney for complex cases.
    """
    result = await legal_service.check_expungement_eligibility(
        db,
        jurisdiction=check_request.jurisdiction,
        offense_category=check_request.offense_category,
        offense_type=check_request.offense_type,
        conviction_date=check_request.conviction_date,
        sentence_completed_date=check_request.sentence_completed_date
    )
    return result


# ============================================================================
# Content Feedback
# ============================================================================

@router.post("/feedback", response_model=LegalContentFeedbackResponse, status_code=status.HTTP_201_CREATED)
async def submit_feedback(
    feedback_data: LegalContentFeedbackCreate,
    db: AsyncSession = Depends(get_db)
):
    """
    Submit feedback on legal content.

    Help us improve by reporting outdated information, broken links,
    or suggesting new content.
    """
    feedback = await legal_service.submit_feedback(db, feedback_data.model_dump())
    return _feedback_to_response(feedback)


# ============================================================================
# Staff Guidelines (Staff Only)
# ============================================================================

@router.get("/staff/guidelines", response_model=list[LegalStaffGuidelineResponse])
async def list_staff_guidelines(
    category: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    List staff guidelines for legal resource assistance.

    Includes what staff CAN and CANNOT do, scripts, and referral guidance.
    """
    guidelines = await legal_service.list_staff_guidelines(db, category=category)
    return [_guideline_to_response(g) for g in guidelines]


@router.get("/staff/guidelines/{slug}", response_model=LegalStaffGuidelineResponse)
async def get_staff_guideline(
    slug: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get a specific staff guideline."""
    guideline = await legal_service.get_staff_guideline(db, slug)
    if not guideline:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Staff guideline not found"
        )
    return _guideline_to_response(guideline)


# ============================================================================
# Legal Collections (Phase 1 Expansion)
# ============================================================================

@router.get("/collections", response_model=LegalCollectionListResponse)
async def list_collections(
    situation: Optional[str] = Query(None, description="Filter by situation"),
    is_featured: Optional[bool] = Query(None, description="Filter by featured status"),
    offset: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: AsyncSession = Depends(get_db)
):
    """
    List scenario-based legal collections.

    Collections are curated bundles of forms, guides, clinics, and providers
    for specific legal situations (e.g., "I'm Facing Eviction").
    """
    collections, total = await legal_service.list_collections(
        db,
        situation=situation,
        is_published=True,
        is_featured=is_featured,
        skip=offset,
        limit=limit
    )
    return {
        "collections": [_collection_to_response(c) for c in collections],
        "total": total,
        "limit": limit,
        "offset": offset
    }


@router.get("/collections/{collection_id}", response_model=LegalCollectionResponse)
async def get_collection(
    collection_id: int,
    db: AsyncSession = Depends(get_db)
):
    """Get a specific legal collection by ID."""
    collection = await legal_service.get_collection_by_id(db, collection_id)
    if not collection:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Legal collection not found"
        )

    # Increment view count (async, non-blocking)
    await legal_service.increment_collection_views(db, collection_id)

    return _collection_to_response(collection)


@router.get("/collections/slug/{slug}", response_model=LegalCollectionResponse)
async def get_collection_by_slug(
    slug: str,
    db: AsyncSession = Depends(get_db)
):
    """Get a specific legal collection by slug."""
    collection = await legal_service.get_collection_by_slug(db, slug)
    if not collection:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Legal collection not found"
        )

    # Increment view count
    if collection:
        await legal_service.increment_collection_views(db, collection.id)

    return _collection_to_response(collection)


@router.post("/collections", response_model=LegalCollectionResponse, status_code=status.HTTP_201_CREATED)
async def create_collection(
    collection_data: LegalCollectionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Create a new legal collection. Requires staff access."""
    # Validate that referenced resources exist
    collection = await legal_service.create_collection(
        db,
        collection_data.model_dump(),
        created_by_id=current_user.id
    )
    return _collection_to_response(collection)


@router.patch("/collections/{collection_id}", response_model=LegalCollectionResponse)
async def update_collection(
    collection_id: int,
    collection_data: LegalCollectionUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update a legal collection. Requires staff access."""
    collection = await legal_service.update_collection(
        db,
        collection_id,
        collection_data.model_dump(exclude_unset=True)
    )
    if not collection:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Legal collection not found"
        )
    return _collection_to_response(collection)


@router.post("/collections/{collection_id}/helpful")
async def record_collection_helpful(
    collection_id: int,
    helpful_data: dict,
    db: AsyncSession = Depends(get_db)
):
    """Record helpful/not helpful feedback for a collection."""
    await legal_service.record_collection_helpful(
        db,
        collection_id,
        was_helpful=helpful_data.get("was_helpful", False)
    )
    await db.commit()
    return {"status": "recorded"}


# ============================================================================
# Helper Functions
# ============================================================================

def _topic_to_response(topic) -> dict:
    """Convert topic model to response dict."""
    return {
        "id": topic.id,
        "name": topic.name,
        "slug": topic.slug,
        "description": topic.description,
        "parent_id": topic.parent_id,
        "display_order": topic.display_order,
        "icon": topic.icon,
        "color": topic.color,
        "is_active": topic.is_active,
        "is_featured": topic.is_featured,
        "keywords": topic.keywords or [],
        "meta_description": topic.meta_description,
        "related_resources": topic.related_resources or [],
        "view_count": topic.view_count,
        "created_at": topic.created_at,
        "updated_at": topic.updated_at,
        "created_by_id": topic.created_by_id
    }


def _topic_to_tree_response(topic) -> dict:
    """Convert topic model to tree response dict."""
    response = _topic_to_response(topic)
    response["children"] = [_topic_to_tree_response(c) for c in topic.children]
    return response


def _form_to_summary(form) -> dict:
    """Convert form model to summary response dict."""
    return {
        "id": form.id,
        "title": form.title,
        "form_number": form.form_number,
        "plain_language_title": form.plain_language_title,
        "jurisdiction": form.jurisdiction,
        "difficulty_level": form.difficulty_level,
        "filing_fee": form.filing_fee,
        "languages_available": form.languages_available or ["English"],
        "status": form.status,
        "topic_id": form.topic_id,
        "topic_name": form.topic.name if form.topic else None
    }


def _form_to_response(form) -> dict:
    """Convert form model to full response dict."""
    return {
        "id": form.id,
        "title": form.title,
        "form_number": form.form_number,
        "topic_id": form.topic_id,
        "category": form.category,
        "subcategory": form.subcategory,
        "jurisdiction": form.jurisdiction,
        "jurisdiction_code": form.jurisdiction_code,
        "court_type": form.court_type,
        "court_name": form.court_name,
        "description": form.description,
        "when_to_use": form.when_to_use,
        "who_should_use": form.who_should_use,
        "plain_language_title": form.plain_language_title,
        "form_url": form.form_url,
        "instructions_url": form.instructions_url,
        "example_url": form.example_url,
        "page_count": form.page_count,
        "filing_fee": form.filing_fee,
        "fee_waiver_form_id": form.fee_waiver_form_id,
        "difficulty_level": form.difficulty_level,
        "estimated_completion_time": form.estimated_completion_time,
        "notarization_required": form.notarization_required,
        "signature_requirements": form.signature_requirements,
        "languages_available": form.languages_available or ["English"],
        "screen_reader_friendly": form.screen_reader_friendly,
        "large_print_available": form.large_print_available,
        "fillable_pdf": form.fillable_pdf,
        "version": form.version,
        "effective_date": form.effective_date,
        "last_updated": form.last_updated,
        "change_notes": form.change_notes,
        "status": form.status,
        "superseded_by_id": form.superseded_by_id,
        "related_form_ids": form.related_form_ids or [],
        "common_mistakes": form.common_mistakes or [],
        "tips": form.tips or [],
        "field_help": form.field_help or {},
        "download_count": form.download_count,
        "view_count": form.view_count,
        "created_at": form.created_at,
        "updated_at": form.updated_at,
        "created_by_id": form.created_by_id,
        "last_reviewed_at": form.last_reviewed_at,
        "last_reviewed_by_id": form.last_reviewed_by_id,
        "topic_name": form.topic.name if form.topic else None
    }


def _packet_to_summary(packet) -> dict:
    """Convert packet model to summary response dict."""
    return {
        "id": packet.id,
        "name": packet.name,
        "slug": packet.slug,
        "description": packet.description,
        "jurisdiction": packet.jurisdiction,
        "total_filing_fee": packet.total_filing_fee,
        "form_count": len(packet.forms) if packet.forms else 0,
        "is_active": packet.is_active,
        "topic_name": packet.topic.name if packet.topic else None
    }


def _packet_to_response(packet) -> dict:
    """Convert packet model to full response dict."""
    return {
        "id": packet.id,
        "name": packet.name,
        "slug": packet.slug,
        "topic_id": packet.topic_id,
        "description": packet.description,
        "use_case": packet.use_case,
        "who_should_use": packet.who_should_use,
        "checklist": packet.checklist or [],
        "filing_sequence": packet.filing_sequence or [],
        "total_filing_fee": packet.total_filing_fee,
        "estimated_total_time": packet.estimated_total_time,
        "timeline_description": packet.timeline_description,
        "cost_breakdown": packet.cost_breakdown or [],
        "instructions": packet.instructions,
        "related_guide_ids": packet.related_guide_ids or [],
        "jurisdiction": packet.jurisdiction,
        "court_addresses": packet.court_addresses or [],
        "is_active": packet.is_active,
        "download_count": packet.download_count,
        "view_count": packet.view_count,
        "created_at": packet.created_at,
        "updated_at": packet.updated_at,
        "created_by_id": packet.created_by_id,
        "forms": [_packet_item_to_response(f) for f in packet.forms],
        "topic_name": packet.topic.name if packet.topic else None
    }


def _packet_item_to_response(item) -> dict:
    """Convert packet item model to response dict."""
    return {
        "id": item.id,
        "packet_id": item.packet_id,
        "form_id": item.form_id,
        "order": item.order,
        "instructions": item.instructions,
        "is_required": item.is_required,
        "conditional_notes": item.conditional_notes,
        "form_title": item.form.title if item.form else None,
        "form_number": item.form.form_number if item.form else None
    }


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


def _court_to_summary(court) -> dict:
    """Convert court model to summary response dict."""
    return {
        "id": court.id,
        "name": court.name,
        "court_type": court.court_type,
        "city": court.city,
        "state": court.state,
        "phone": court.phone,
        "has_self_help_center": court.has_self_help_center,
        "e_filing_available": court.e_filing_available,
        "is_active": court.is_active
    }


def _court_to_response(court) -> dict:
    """Convert court model to full response dict."""
    return {
        "id": court.id,
        "name": court.name,
        "code": court.code,
        "court_type": court.court_type,
        "jurisdiction": court.jurisdiction,
        "jurisdiction_code": court.jurisdiction_code,
        "address_line1": court.address_line1,
        "address_line2": court.address_line2,
        "city": court.city,
        "state": court.state,
        "zip_code": court.zip_code,
        "phone": court.phone,
        "phone_clerk": court.phone_clerk,
        "phone_self_help": court.phone_self_help,
        "fax": court.fax,
        "email": court.email,
        "website": court.website,
        "general_hours": court.general_hours or {},
        "filing_hours": court.filing_hours or {},
        "self_help_hours": court.self_help_hours or {},
        "holiday_closures": court.holiday_closures or [],
        "has_self_help_center": court.has_self_help_center,
        "self_help_services": court.self_help_services or [],
        "self_help_appointment_required": court.self_help_appointment_required,
        "self_help_appointment_url": court.self_help_appointment_url,
        "e_filing_available": court.e_filing_available,
        "e_filing_url": court.e_filing_url,
        "e_filing_instructions": court.e_filing_instructions,
        "what_to_bring": court.what_to_bring or [],
        "dress_code": court.dress_code,
        "prohibited_items": court.prohibited_items or [],
        "parking_info": court.parking_info,
        "parking_cost": court.parking_cost,
        "wheelchair_accessible": court.wheelchair_accessible,
        "accessibility_notes": court.accessibility_notes,
        "remote_hearings_available": court.remote_hearings_available,
        "remote_hearing_platform": court.remote_hearing_platform,
        "remote_hearing_instructions": court.remote_hearing_instructions,
        "latitude": court.latitude,
        "longitude": court.longitude,
        "directions_notes": court.directions_notes,
        "is_active": court.is_active,
        "created_at": court.created_at,
        "updated_at": court.updated_at,
        "created_by_id": court.created_by_id
    }


def _question_to_response(question) -> dict:
    """Convert question model to response dict."""
    if not question:
        return None
    return {
        "id": question.id,
        "slug": question.slug,
        "question_text": question.question_text,
        "help_text": question.help_text,
        "question_type": question.question_type,
        "options": question.options or [],
        "required": question.required,
        "category": question.category
    }


def _calculate_wizard_progress(session) -> int:
    """Calculate wizard completion percentage."""
    answers = session.answers or {}
    if not answers:
        return 0
    # Rough estimate based on typical question count
    typical_questions = 5
    return min(100, int((len(answers) / typical_questions) * 100))


def _generate_checklist(forms, packets) -> list[dict]:
    """Generate a printable checklist from forms and packets."""
    checklist = []

    for form in forms:
        checklist.append({
            "item": f"Form: {form.get('title')}",
            "form_number": form.get("form_number"),
            "completed": False
        })

    for packet in packets:
        checklist.append({
            "item": f"Packet: {packet.get('name')}",
            "completed": False
        })

    return checklist


def _glossary_to_summary(term) -> dict:
    """Convert glossary term to summary response dict."""
    return {
        "id": term.id,
        "term": term.term,
        "slug": term.slug,
        "definition_standard": term.definition_standard,
        "is_active": term.is_active
    }


def _glossary_to_response(term) -> dict:
    """Convert glossary term to full response dict."""
    return {
        "id": term.id,
        "term": term.term,
        "slug": term.slug,
        "definition_simple": term.definition_simple,
        "definition_standard": term.definition_standard,
        "definition_legal": term.definition_legal,
        "pronunciation": term.pronunciation,
        "pronunciation_audio_url": term.pronunciation_audio_url,
        "related_term_slugs": term.related_term_slugs or [],
        "see_also": term.see_also or [],
        "usage_example": term.usage_example,
        "context_notes": term.context_notes,
        "translations": term.translations or {},
        "translated_definitions": term.translated_definitions or {},
        "topic_ids": term.topic_ids or [],
        "is_active": term.is_active,
        "view_count": term.view_count,
        "created_at": term.created_at,
        "updated_at": term.updated_at
    }


def _deadline_rule_to_response(rule) -> dict:
    """Convert deadline rule to response dict."""
    return {
        "id": rule.id,
        "name": rule.name,
        "slug": rule.slug,
        "description": rule.description,
        "deadline_type": rule.deadline_type,
        "days": rule.days,
        "use_business_days": rule.use_business_days,
        "exclude_holidays": rule.exclude_holidays,
        "start_event": rule.start_event,
        "legal_citation": rule.legal_citation,
        "jurisdiction": rule.jurisdiction,
        "court_type": rule.court_type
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


def _feedback_to_response(feedback) -> dict:
    """Convert feedback to response dict."""
    return {
        "id": feedback.id,
        "content_type": feedback.content_type,
        "content_id": feedback.content_id,
        "feedback_type": feedback.feedback_type,
        "was_helpful": feedback.was_helpful,
        "comments": feedback.comments,
        "staff_reviewed": feedback.staff_reviewed,
        "resolved": feedback.resolved,
        "created_at": feedback.created_at
    }


def _guideline_to_response(guideline) -> dict:
    """Convert staff guideline to response dict."""
    return {
        "id": guideline.id,
        "title": guideline.title,
        "slug": guideline.slug,
        "category": guideline.category,
        "content": guideline.content,
        "can_do_examples": guideline.can_do_examples or [],
        "cannot_do_examples": guideline.cannot_do_examples or [],
        "scripts": guideline.scripts or [],
        "referral_tree": guideline.referral_tree,
        "is_active": guideline.is_active
    }


def _collection_to_response(collection) -> dict:
    """Convert legal collection to response dict."""
    return {
        "id": collection.id,
        "title": collection.title,
        "slug": collection.slug,
        "description": collection.description,
        "situation": collection.situation,
        "guide_ids": collection.guide_ids or [],
        "form_ids": collection.form_ids or [],
        "clinic_ids": collection.clinic_ids or [],
        "provider_ids": collection.provider_ids or [],
        "glossary_term_ids": collection.glossary_term_ids or [],
        "estimated_time_minutes": collection.estimated_time_minutes,
        "complexity_level": collection.complexity_level,
        "success_outcomes": collection.success_outcomes or [],
        "reading_level": collection.reading_level,
        "step_by_step_summary": collection.step_by_step_summary or [],
        "icon": collection.icon,
        "color_code": collection.color_code,
        "available_languages": collection.available_languages or [],
        # Librarian recommendations - Priority 1
        "estimated_cost_min": collection.estimated_cost_min,
        "estimated_cost_max": collection.estimated_cost_max,
        "cost_description": collection.cost_description,
        "fee_waiver_available": collection.fee_waiver_available,
        "resource_details": collection.resource_details or [],
        "last_reviewed_date": collection.last_reviewed_date,
        "view_count": collection.view_count,
        "click_through_count": collection.click_through_count,
        "completion_count": collection.completion_count,
        "helpful_count": collection.helpful_count,
        "unhelpful_count": collection.unhelpful_count,
        "is_published": collection.is_published,
        "is_featured": collection.is_featured,
        "display_order": collection.display_order,
        "created_at": collection.created_at,
        "updated_at": collection.updated_at,
        "created_by_id": collection.created_by_id
    }


@router.get("/clinics/registrations/{registration_id}")
async def get_clinics_registrations__registration_id_(
    registration_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /clinics/registrations/{registration_id} information."""
    # TODO: Implement based on domain logic
    raise HTTPException(status_code=404, detail="Resource not found")



@router.get("/clinics/{clinic_id}/register")
async def get_clinics__clinic_id__register(
    clinic_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /clinics/{clinic_id}/register information."""
    # TODO: Implement based on domain logic
    raise HTTPException(status_code=404, detail="Resource not found")



@router.get("/deadlines/calculate")
async def get_deadlines_calculate(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /deadlines/calculate information."""
    # TODO: Implement based on domain logic
    return {"status": "ok"}



@router.get("/expungement/check")
async def check_expungement_check(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Check status for /expungement/check."""
    return {"status": "ok"}



@router.get("/fee-waiver/check")
async def check_fee_waiver_check(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Check status for /fee-waiver/check."""
    return {"status": "ok"}



@router.get("/feedback")
async def get_feedback(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /feedback information."""
    # TODO: Implement based on domain logic
    return {"status": "ok"}



@router.get("/forms/search")
async def get_forms_search(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /forms/search information."""
    # TODO: Implement based on domain logic
    return {"status": "ok"}



@router.get("/forms/{form_id}/download")
async def get_forms__form_id__download(
    form_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /forms/{form_id}/download information."""
    # TODO: Implement based on domain logic
    raise HTTPException(status_code=404, detail="Resource not found")



@router.get("/guides/{guide_id}/helpful")
async def get_guides__guide_id__helpful(
    guide_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /guides/{guide_id}/helpful information."""
    # TODO: Implement based on domain logic
    raise HTTPException(status_code=404, detail="Resource not found")



@router.get("/guides/{guide_id}/publish")
async def get_guides__guide_id__publish(
    guide_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /guides/{guide_id}/publish information."""
    # TODO: Implement based on domain logic
    raise HTTPException(status_code=404, detail="Resource not found")

