"""
Service layer for legal resource center operations.
"""

import logging
import secrets
from datetime import date, datetime, timedelta, timezone
from typing import Optional

from sqlalchemy import and_, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..core.error_codes import ErrorCode
from ..core.exceptions import ResourceNotFoundError, ValidationError

from ..models.legal import (
    CourtLocation, CourtType, DeadlineCalculation, DeadlineRule,
    EmergencyResource, ExpungementEligibility, FeeWaiverEligibility,
    FormCompletionSession, FormCompletionStatus, FormFinderQuestion,
    FormFinderRule, FormFinderWizardSession, FormStatus, LegalClinic,
    LegalClinicRegistration, LegalCollection, LegalContentAuditLog,
    LegalContentFeedback, LegalForm, LegalFormLinkCheck, LegalFormPacket,
    LegalFormPacketItem, LegalGlossaryTerm, LegalGuide, LegalResourceStatistics,
    LegalSearchLog, LegalServiceProvider, LegalStaffGuideline, LegalTopic,
    KnowYourRightsGuide, ClinicStatus, RegistrationStatus, WizardSessionStatus
)

logger = logging.getLogger(__name__)


# ============================================================================
# Legal Topic Services
# ============================================================================

async def get_topic_by_id(
    db: AsyncSession,
    topic_id: int
) -> Optional[LegalTopic]:
    """Get a legal topic by ID."""
    result = await db.execute(
        select(LegalTopic)
        .options(selectinload(LegalTopic.children))
        .where(LegalTopic.id == topic_id)
    )
    return result.scalar_one_or_none()


async def get_topic_by_slug(
    db: AsyncSession,
    slug: str
) -> Optional[LegalTopic]:
    """Get a legal topic by slug."""
    result = await db.execute(
        select(LegalTopic)
        .options(selectinload(LegalTopic.children))
        .where(LegalTopic.slug == slug)
    )
    return result.scalar_one_or_none()


async def list_topics(
    db: AsyncSession,
    parent_id: Optional[int] = None,
    is_active: Optional[bool] = True,
    is_featured: Optional[bool] = None,
    skip: int = 0,
    limit: int = 100
) -> tuple[list[LegalTopic], int]:
    """List legal topics with optional filtering."""
    query = select(LegalTopic).options(selectinload(LegalTopic.children))
    count_query = select(func.count(LegalTopic.id))

    # Apply filters
    filters = []
    if parent_id is not None:
        filters.append(LegalTopic.parent_id == parent_id)
    elif parent_id is None:
        # Get root topics by default
        filters.append(LegalTopic.parent_id.is_(None))
    if is_active is not None:
        filters.append(LegalTopic.is_active == is_active)
    if is_featured is not None:
        filters.append(LegalTopic.is_featured == is_featured)

    if filters:
        query = query.where(and_(*filters))
        count_query = count_query.where(and_(*filters))

    # Get total count
    count_result = await db.execute(count_query)
    total = count_result.scalar()

    # Get paginated results
    query = query.order_by(LegalTopic.display_order, LegalTopic.name)
    query = query.offset(skip).limit(limit)
    result = await db.execute(query)
    topics = result.scalars().all()

    return topics, total


async def get_topic_tree(
    db: AsyncSession,
    is_active: bool = True
) -> list[LegalTopic]:
    """Get the full topic tree (root topics with all children loaded)."""
    # Get root topics
    result = await db.execute(
        select(LegalTopic)
        .options(selectinload(LegalTopic.children).selectinload(LegalTopic.children))
        .where(
            LegalTopic.parent_id.is_(None),
            LegalTopic.is_active == is_active
        )
        .order_by(LegalTopic.display_order, LegalTopic.name)
    )
    return result.scalars().all()


async def create_topic(
    db: AsyncSession,
    topic_data: dict,
    created_by_id: Optional[int] = None
) -> LegalTopic:
    """Create a new legal topic."""
    topic = LegalTopic(**topic_data, created_by_id=created_by_id)
    db.add(topic)
    await db.commit()
    await db.refresh(topic)
    return topic


async def update_topic(
    db: AsyncSession,
    topic_id: int,
    topic_data: dict
) -> LegalTopic:
    """Update an existing legal topic."""
    topic = await get_topic_by_id(db, topic_id)
    if not topic:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Legal topic not found"
        )

    for key, value in topic_data.items():
        if value is not None:
            setattr(topic, key, value)

    await db.commit()
    await db.refresh(topic)
    return topic


async def increment_topic_views(
    db: AsyncSession,
    topic_id: int
) -> None:
    """Increment view count for a topic."""
    topic = await get_topic_by_id(db, topic_id)
    if topic:
        topic.view_count += 1
        await db.commit()


# ============================================================================
# Legal Form Services
# ============================================================================

async def get_form_by_id(
    db: AsyncSession,
    form_id: int
) -> Optional[LegalForm]:
    """Get a legal form by ID."""
    result = await db.execute(
        select(LegalForm)
        .options(selectinload(LegalForm.topic))
        .where(LegalForm.id == form_id)
    )
    return result.scalar_one_or_none()


async def list_forms(
    db: AsyncSession,
    topic_id: Optional[int] = None,
    jurisdiction: Optional[str] = None,
    court_type: Optional[str] = None,
    difficulty_level: Optional[str] = None,
    language: Optional[str] = None,
    status: Optional[FormStatus] = FormStatus.active,
    query: Optional[str] = None,
    skip: int = 0,
    limit: int = 100
) -> tuple[list[LegalForm], int]:
    """List legal forms with filtering and search."""
    base_query = select(LegalForm).options(selectinload(LegalForm.topic))
    count_query = select(func.count(LegalForm.id))

    filters = []
    if topic_id is not None:
        filters.append(LegalForm.topic_id == topic_id)
    if jurisdiction is not None:
        filters.append(LegalForm.jurisdiction == jurisdiction)
    if court_type is not None:
        filters.append(LegalForm.court_type == court_type)
    if difficulty_level is not None:
        filters.append(LegalForm.difficulty_level == difficulty_level)
    if language is not None:
        filters.append(LegalForm.languages_available.any(language))
    if status is not None:
        filters.append(LegalForm.status == status)
    if query:
        search_filter = or_(
            LegalForm.title.ilike(f"%{query}%"),
            LegalForm.plain_language_title.ilike(f"%{query}%"),
            LegalForm.form_number.ilike(f"%{query}%"),
            LegalForm.description.ilike(f"%{query}%")
        )
        filters.append(search_filter)

    if filters:
        base_query = base_query.where(and_(*filters))
        count_query = count_query.where(and_(*filters))

    # Get total count
    count_result = await db.execute(count_query)
    total = count_result.scalar()

    # Get paginated results
    base_query = base_query.order_by(LegalForm.title)
    base_query = base_query.offset(skip).limit(limit)
    result = await db.execute(base_query)
    forms = result.scalars().all()

    return forms, total


async def search_forms(
    db: AsyncSession,
    query: str,
    filters: Optional[dict] = None,
    skip: int = 0,
    limit: int = 20
) -> tuple[list[LegalForm], int]:
    """Full-text search for forms."""
    # Log search for analytics
    await log_search(db, query, "forms", filters or {})

    # Build search query
    base_query = select(LegalForm).options(selectinload(LegalForm.topic))

    search_filter = or_(
        LegalForm.title.ilike(f"%{query}%"),
        LegalForm.plain_language_title.ilike(f"%{query}%"),
        LegalForm.form_number.ilike(f"%{query}%"),
        LegalForm.description.ilike(f"%{query}%"),
        LegalForm.when_to_use.ilike(f"%{query}%")
    )

    conditions = [search_filter, LegalForm.status == FormStatus.active]

    if filters:
        if filters.get("jurisdiction"):
            conditions.append(LegalForm.jurisdiction == filters["jurisdiction"])
        if filters.get("court_type"):
            conditions.append(LegalForm.court_type == filters["court_type"])
        if filters.get("difficulty_level"):
            conditions.append(LegalForm.difficulty_level == filters["difficulty_level"])
        if filters.get("language"):
            conditions.append(LegalForm.languages_available.any(filters["language"]))

    base_query = base_query.where(and_(*conditions))
    count_query = select(func.count(LegalForm.id)).where(and_(*conditions))

    # Get total
    count_result = await db.execute(count_query)
    total = count_result.scalar()

    # Get results
    base_query = base_query.offset(skip).limit(limit)
    result = await db.execute(base_query)
    forms = result.scalars().all()

    return forms, total


async def create_form(
    db: AsyncSession,
    form_data: dict,
    created_by_id: Optional[int] = None
) -> LegalForm:
    """Create a new legal form."""
    form = LegalForm(**form_data, created_by_id=created_by_id)
    db.add(form)
    await db.commit()
    await db.refresh(form)

    # Log creation
    await log_content_change(db, "form", form.id, "create", None, created_by_id)

    return form


async def update_form(
    db: AsyncSession,
    form_id: int,
    form_data: dict,
    updated_by_id: Optional[int] = None
) -> LegalForm:
    """Update an existing legal form."""
    form = await get_form_by_id(db, form_id)
    if not form:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Legal form not found"
        )

    # Capture old values for audit
    old_values = {key: getattr(form, key) for key in form_data.keys() if hasattr(form, key)}

    for key, value in form_data.items():
        if value is not None:
            setattr(form, key, value)

    await db.commit()
    await db.refresh(form)

    # Log update
    await log_content_change(
        db, "form", form.id, "update",
        {"old": old_values, "new": form_data},
        updated_by_id
    )

    return form


async def increment_form_views(
    db: AsyncSession,
    form_id: int
) -> None:
    """Increment view count for a form."""
    form = await get_form_by_id(db, form_id)
    if form:
        form.view_count += 1
        await db.commit()


async def increment_form_downloads(
    db: AsyncSession,
    form_id: int
) -> None:
    """Increment download count for a form."""
    form = await get_form_by_id(db, form_id)
    if form:
        form.download_count += 1
        await db.commit()


# ============================================================================
# Legal Form Packet Services
# ============================================================================

async def get_packet_by_id(
    db: AsyncSession,
    packet_id: int
) -> Optional[LegalFormPacket]:
    """Get a form packet by ID with its forms."""
    result = await db.execute(
        select(LegalFormPacket)
        .options(
            selectinload(LegalFormPacket.forms).selectinload(LegalFormPacketItem.form),
            selectinload(LegalFormPacket.topic)
        )
        .where(LegalFormPacket.id == packet_id)
    )
    return result.scalar_one_or_none()


async def get_packet_by_slug(
    db: AsyncSession,
    slug: str
) -> Optional[LegalFormPacket]:
    """Get a form packet by slug."""
    result = await db.execute(
        select(LegalFormPacket)
        .options(
            selectinload(LegalFormPacket.forms).selectinload(LegalFormPacketItem.form),
            selectinload(LegalFormPacket.topic)
        )
        .where(LegalFormPacket.slug == slug)
    )
    return result.scalar_one_or_none()


async def list_packets(
    db: AsyncSession,
    topic_id: Optional[int] = None,
    jurisdiction: Optional[str] = None,
    is_active: bool = True,
    skip: int = 0,
    limit: int = 100
) -> tuple[list[LegalFormPacket], int]:
    """List form packets with filtering."""
    base_query = select(LegalFormPacket).options(
        selectinload(LegalFormPacket.forms),
        selectinload(LegalFormPacket.topic)
    )
    count_query = select(func.count(LegalFormPacket.id))

    filters = [LegalFormPacket.is_active == is_active]
    if topic_id is not None:
        filters.append(LegalFormPacket.topic_id == topic_id)
    if jurisdiction is not None:
        filters.append(LegalFormPacket.jurisdiction == jurisdiction)

    base_query = base_query.where(and_(*filters))
    count_query = count_query.where(and_(*filters))

    # Get total
    count_result = await db.execute(count_query)
    total = count_result.scalar()

    # Get results
    base_query = base_query.order_by(LegalFormPacket.name)
    base_query = base_query.offset(skip).limit(limit)
    result = await db.execute(base_query)
    packets = result.scalars().all()

    return packets, total


async def create_packet(
    db: AsyncSession,
    packet_data: dict,
    forms_data: list[dict],
    created_by_id: Optional[int] = None
) -> LegalFormPacket:
    """Create a new form packet with forms."""
    packet = LegalFormPacket(**packet_data, created_by_id=created_by_id)
    db.add(packet)
    await db.flush()

    # Add forms
    for form_item in forms_data:
        item = LegalFormPacketItem(packet_id=packet.id, **form_item)
        db.add(item)

    await db.commit()
    await db.refresh(packet)
    return packet


async def update_packet(
    db: AsyncSession,
    packet_id: int,
    packet_data: dict
) -> LegalFormPacket:
    """Update an existing form packet."""
    packet = await get_packet_by_id(db, packet_id)
    if not packet:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Form packet not found"
        )

    for key, value in packet_data.items():
        if value is not None:
            setattr(packet, key, value)

    await db.commit()
    await db.refresh(packet)
    return packet


async def add_form_to_packet(
    db: AsyncSession,
    packet_id: int,
    form_data: dict
) -> LegalFormPacketItem:
    """Add a form to a packet."""
    packet = await get_packet_by_id(db, packet_id)
    if not packet:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Form packet not found"
        )

    item = LegalFormPacketItem(packet_id=packet_id, **form_data)
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return item


async def remove_form_from_packet(
    db: AsyncSession,
    packet_id: int,
    form_id: int
) -> None:
    """Remove a form from a packet."""
    result = await db.execute(
        select(LegalFormPacketItem)
        .where(
            LegalFormPacketItem.packet_id == packet_id,
            LegalFormPacketItem.form_id == form_id
        )
    )
    item = result.scalar_one_or_none()
    if item:
        await db.delete(item)
        await db.commit()


# ============================================================================
# Legal Guide Services
# ============================================================================

async def get_guide_by_id(
    db: AsyncSession,
    guide_id: int
) -> Optional[LegalGuide]:
    """Get a legal guide by ID."""
    result = await db.execute(
        select(LegalGuide)
        .options(selectinload(LegalGuide.topic))
        .where(LegalGuide.id == guide_id)
    )
    return result.scalar_one_or_none()


async def get_guide_by_slug(
    db: AsyncSession,
    slug: str
) -> Optional[LegalGuide]:
    """Get a legal guide by slug."""
    result = await db.execute(
        select(LegalGuide)
        .options(selectinload(LegalGuide.topic))
        .where(LegalGuide.slug == slug)
    )
    return result.scalar_one_or_none()


async def list_guides(
    db: AsyncSession,
    topic_id: Optional[int] = None,
    is_published: bool = True,
    is_featured: Optional[bool] = None,
    reading_level: Optional[str] = None,
    skip: int = 0,
    limit: int = 100
) -> tuple[list[LegalGuide], int]:
    """List legal guides with filtering."""
    base_query = select(LegalGuide).options(selectinload(LegalGuide.topic))
    count_query = select(func.count(LegalGuide.id))

    filters = [LegalGuide.is_published == is_published]
    if topic_id is not None:
        filters.append(LegalGuide.topic_id == topic_id)
    if is_featured is not None:
        filters.append(LegalGuide.is_featured == is_featured)
    if reading_level is not None:
        filters.append(LegalGuide.reading_level == reading_level)

    base_query = base_query.where(and_(*filters))
    count_query = count_query.where(and_(*filters))

    # Get total
    count_result = await db.execute(count_query)
    total = count_result.scalar()

    # Get results
    base_query = base_query.order_by(LegalGuide.title)
    base_query = base_query.offset(skip).limit(limit)
    result = await db.execute(base_query)
    guides = result.scalars().all()

    return guides, total


async def create_guide(
    db: AsyncSession,
    guide_data: dict,
    created_by_id: Optional[int] = None
) -> LegalGuide:
    """Create a new legal guide."""
    guide = LegalGuide(**guide_data, created_by_id=created_by_id)
    db.add(guide)
    await db.commit()
    await db.refresh(guide)

    # Log creation
    await log_content_change(db, "guide", guide.id, "create", None, created_by_id)

    return guide


async def update_guide(
    db: AsyncSession,
    guide_id: int,
    guide_data: dict,
    updated_by_id: Optional[int] = None
) -> LegalGuide:
    """Update an existing legal guide."""
    guide = await get_guide_by_id(db, guide_id)
    if not guide:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Legal guide not found"
        )

    for key, value in guide_data.items():
        if value is not None:
            setattr(guide, key, value)

    await db.commit()
    await db.refresh(guide)

    # Log update
    await log_content_change(db, "guide", guide.id, "update", guide_data, updated_by_id)

    return guide


async def publish_guide(
    db: AsyncSession,
    guide_id: int,
    published_by_id: Optional[int] = None
) -> LegalGuide:
    """Publish a legal guide."""
    guide = await get_guide_by_id(db, guide_id)
    if not guide:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Legal guide not found"
        )

    guide.is_published = True
    guide.published_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(guide)

    # Log publish
    await log_content_change(db, "guide", guide.id, "publish", None, published_by_id)

    return guide


async def record_guide_helpful(
    db: AsyncSession,
    guide_id: int,
    was_helpful: bool
) -> None:
    """Record whether a guide was helpful."""
    guide = await get_guide_by_id(db, guide_id)
    if guide:
        if was_helpful:
            guide.helpful_count += 1
        else:
            guide.not_helpful_count += 1
        await db.commit()


# ============================================================================
# Legal Service Provider Services
# ============================================================================

async def get_provider_by_id(
    db: AsyncSession,
    provider_id: int
) -> Optional[LegalServiceProvider]:
    """Get a service provider by ID."""
    result = await db.execute(
        select(LegalServiceProvider)
        .options(selectinload(LegalServiceProvider.clinics))
        .where(LegalServiceProvider.id == provider_id)
    )
    return result.scalar_one_or_none()


async def list_providers(
    db: AsyncSession,
    provider_type: Optional[str] = None,
    topic_id: Optional[int] = None,
    city: Optional[str] = None,
    state: Optional[str] = None,
    language: Optional[str] = None,
    accepts_walkins: Optional[bool] = None,
    virtual_services: Optional[bool] = None,
    is_active: bool = True,
    skip: int = 0,
    limit: int = 100
) -> tuple[list[LegalServiceProvider], int]:
    """List legal service providers with filtering."""
    base_query = select(LegalServiceProvider)
    count_query = select(func.count(LegalServiceProvider.id))

    filters = [LegalServiceProvider.is_active == is_active]
    if provider_type is not None:
        filters.append(LegalServiceProvider.provider_type == provider_type)
    if topic_id is not None:
        filters.append(LegalServiceProvider.topic_ids.contains([topic_id]))
    if city is not None:
        filters.append(LegalServiceProvider.city.ilike(f"%{city}%"))
    if state is not None:
        filters.append(LegalServiceProvider.state == state)
    if language is not None:
        filters.append(LegalServiceProvider.languages_spoken.any(language))
    if accepts_walkins is not None:
        filters.append(LegalServiceProvider.accepts_walkins == accepts_walkins)
    if virtual_services is not None:
        filters.append(LegalServiceProvider.virtual_services == virtual_services)

    base_query = base_query.where(and_(*filters))
    count_query = count_query.where(and_(*filters))

    # Get total
    count_result = await db.execute(count_query)
    total = count_result.scalar()

    # Get results
    base_query = base_query.order_by(LegalServiceProvider.name)
    base_query = base_query.offset(skip).limit(limit)
    result = await db.execute(base_query)
    providers = result.scalars().all()

    return providers, total


async def create_provider(
    db: AsyncSession,
    provider_data: dict,
    created_by_id: Optional[int] = None
) -> LegalServiceProvider:
    """Create a new service provider."""
    provider = LegalServiceProvider(**provider_data, created_by_id=created_by_id)
    db.add(provider)
    await db.commit()
    await db.refresh(provider)
    return provider


async def update_provider(
    db: AsyncSession,
    provider_id: int,
    provider_data: dict
) -> LegalServiceProvider:
    """Update an existing service provider."""
    provider = await get_provider_by_id(db, provider_id)
    if not provider:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Service provider not found"
        )

    for key, value in provider_data.items():
        if value is not None:
            setattr(provider, key, value)

    await db.commit()
    await db.refresh(provider)
    return provider


# ============================================================================
# Legal Clinic Services
# ============================================================================

async def get_clinic_by_id(
    db: AsyncSession,
    clinic_id: int
) -> Optional[LegalClinic]:
    """Get a clinic by ID."""
    result = await db.execute(
        select(LegalClinic)
        .options(
            selectinload(LegalClinic.topic),
            selectinload(LegalClinic.provider),
            selectinload(LegalClinic.registrations)
        )
        .where(LegalClinic.id == clinic_id)
    )
    return result.scalar_one_or_none()


async def list_clinics(
    db: AsyncSession,
    topic_id: Optional[int] = None,
    provider_id: Optional[int] = None,
    from_date: Optional[date] = None,
    to_date: Optional[date] = None,
    is_virtual: Optional[bool] = None,
    status: Optional[ClinicStatus] = None,
    skip: int = 0,
    limit: int = 100
) -> tuple[list[LegalClinic], int]:
    """List legal clinics with filtering."""
    base_query = select(LegalClinic).options(
        selectinload(LegalClinic.topic),
        selectinload(LegalClinic.provider)
    )
    count_query = select(func.count(LegalClinic.id))

    filters = []
    if topic_id is not None:
        filters.append(LegalClinic.topic_id == topic_id)
    if provider_id is not None:
        filters.append(LegalClinic.provider_id == provider_id)
    if from_date is not None:
        filters.append(LegalClinic.date >= from_date)
    if to_date is not None:
        filters.append(LegalClinic.date <= to_date)
    if is_virtual is not None:
        filters.append(LegalClinic.is_virtual == is_virtual)
    if status is not None:
        filters.append(LegalClinic.status == status)

    if filters:
        base_query = base_query.where(and_(*filters))
        count_query = count_query.where(and_(*filters))

    # Get total
    count_result = await db.execute(count_query)
    total = count_result.scalar()

    # Get results
    base_query = base_query.order_by(LegalClinic.date, LegalClinic.start_time)
    base_query = base_query.offset(skip).limit(limit)
    result = await db.execute(base_query)
    clinics = result.scalars().all()

    return clinics, total


async def list_upcoming_clinics(
    db: AsyncSession,
    days: int = 30,
    limit: int = 10
) -> list[LegalClinic]:
    """List upcoming clinics with open registration."""
    today = date.today()
    end_date = today + timedelta(days=days)

    result = await db.execute(
        select(LegalClinic)
        .options(selectinload(LegalClinic.topic))
        .where(
            LegalClinic.date >= today,
            LegalClinic.date <= end_date,
            LegalClinic.status.in_([
                ClinicStatus.scheduled,
                ClinicStatus.registration_open
            ])
        )
        .order_by(LegalClinic.date, LegalClinic.start_time)
        .limit(limit)
    )
    return result.scalars().all()


async def create_clinic(
    db: AsyncSession,
    clinic_data: dict,
    created_by_id: Optional[int] = None
) -> LegalClinic:
    """Create a new legal clinic."""
    clinic = LegalClinic(**clinic_data, created_by_id=created_by_id)
    db.add(clinic)
    await db.commit()
    await db.refresh(clinic)
    return clinic


async def update_clinic(
    db: AsyncSession,
    clinic_id: int,
    clinic_data: dict
) -> LegalClinic:
    """Update an existing clinic."""
    clinic = await get_clinic_by_id(db, clinic_id)
    if not clinic:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Legal clinic not found"
        )

    for key, value in clinic_data.items():
        if value is not None:
            setattr(clinic, key, value)

    await db.commit()
    await db.refresh(clinic)
    return clinic


async def register_for_clinic(
    db: AsyncSession,
    clinic_id: int,
    registration_data: dict,
    patron_id: Optional[int] = None
) -> LegalClinicRegistration:
    """Register for a legal clinic."""
    clinic = await get_clinic_by_id(db, clinic_id)
    if not clinic:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Legal clinic not found"
        )

    # Check if registration is open
    if clinic.status not in [ClinicStatus.scheduled, ClinicStatus.registration_open]:
        raise ValidationError(
            code=ErrorCode.INVALID_OPERATION,
            message="Registration is not open for this clinic"
        )

    # Check capacity
    if clinic.current_registrations >= clinic.capacity:
        # Add to waitlist if available
        if clinic.current_waitlist >= clinic.waitlist_capacity:
            raise ValidationError(
                code=ErrorCode.INVALID_OPERATION,
                message="Clinic is full and waitlist is at capacity"
            )

        registration = LegalClinicRegistration(
            clinic_id=clinic_id,
            patron_id=patron_id,
            status=RegistrationStatus.waitlisted,
            waitlist_position=clinic.current_waitlist + 1,
            **registration_data
        )
        clinic.current_waitlist += 1
    else:
        registration = LegalClinicRegistration(
            clinic_id=clinic_id,
            patron_id=patron_id,
            status=RegistrationStatus.confirmed,
            **registration_data
        )
        clinic.current_registrations += 1

    db.add(registration)
    await db.commit()
    await db.refresh(registration)
    return registration


async def cancel_clinic_registration(
    db: AsyncSession,
    registration_id: int
) -> LegalClinicRegistration:
    """Cancel a clinic registration."""
    result = await db.execute(
        select(LegalClinicRegistration)
        .options(selectinload(LegalClinicRegistration.clinic))
        .where(LegalClinicRegistration.id == registration_id)
    )
    registration = result.scalar_one_or_none()

    if not registration:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Registration not found"
        )

    clinic = registration.clinic
    was_confirmed = registration.status == RegistrationStatus.confirmed

    registration.status = RegistrationStatus.cancelled

    # Update clinic counts
    if was_confirmed:
        clinic.current_registrations -= 1
        # Promote from waitlist if applicable
        await _promote_from_waitlist(db, clinic)
    elif registration.status == RegistrationStatus.waitlisted:
        clinic.current_waitlist -= 1

    await db.commit()
    await db.refresh(registration)
    return registration


async def _promote_from_waitlist(
    db: AsyncSession,
    clinic: LegalClinic
) -> None:
    """Promote the next person from the waitlist."""
    if clinic.current_waitlist > 0:
        result = await db.execute(
            select(LegalClinicRegistration)
            .where(
                LegalClinicRegistration.clinic_id == clinic.id,
                LegalClinicRegistration.status == RegistrationStatus.waitlisted
            )
            .order_by(LegalClinicRegistration.waitlist_position)
            .limit(1)
        )
        next_registration = result.scalar_one_or_none()

        if next_registration:
            next_registration.status = RegistrationStatus.confirmed
            next_registration.waitlist_position = None
            clinic.current_registrations += 1
            clinic.current_waitlist -= 1


# ============================================================================
# Court Location Services
# ============================================================================

async def get_court_by_id(
    db: AsyncSession,
    court_id: int
) -> Optional[CourtLocation]:
    """Get a court location by ID."""
    result = await db.execute(
        select(CourtLocation).where(CourtLocation.id == court_id)
    )
    return result.scalar_one_or_none()


async def list_courts(
    db: AsyncSession,
    court_type: Optional[CourtType] = None,
    jurisdiction: Optional[str] = None,
    city: Optional[str] = None,
    state: Optional[str] = None,
    has_self_help: Optional[bool] = None,
    e_filing: Optional[bool] = None,
    is_active: bool = True,
    skip: int = 0,
    limit: int = 100
) -> tuple[list[CourtLocation], int]:
    """List court locations with filtering."""
    base_query = select(CourtLocation)
    count_query = select(func.count(CourtLocation.id))

    filters = [CourtLocation.is_active == is_active]
    if court_type is not None:
        filters.append(CourtLocation.court_type == court_type)
    if jurisdiction is not None:
        filters.append(CourtLocation.jurisdiction.ilike(f"%{jurisdiction}%"))
    if city is not None:
        filters.append(CourtLocation.city.ilike(f"%{city}%"))
    if state is not None:
        filters.append(CourtLocation.state == state)
    if has_self_help is not None:
        filters.append(CourtLocation.has_self_help_center == has_self_help)
    if e_filing is not None:
        filters.append(CourtLocation.e_filing_available == e_filing)

    base_query = base_query.where(and_(*filters))
    count_query = count_query.where(and_(*filters))

    # Get total
    count_result = await db.execute(count_query)
    total = count_result.scalar()

    # Get results
    base_query = base_query.order_by(CourtLocation.name)
    base_query = base_query.offset(skip).limit(limit)
    result = await db.execute(base_query)
    courts = result.scalars().all()

    return courts, total


async def create_court(
    db: AsyncSession,
    court_data: dict,
    created_by_id: Optional[int] = None
) -> CourtLocation:
    """Create a new court location."""
    court = CourtLocation(**court_data, created_by_id=created_by_id)
    db.add(court)
    await db.commit()
    await db.refresh(court)
    return court


async def update_court(
    db: AsyncSession,
    court_id: int,
    court_data: dict
) -> CourtLocation:
    """Update an existing court location."""
    court = await get_court_by_id(db, court_id)
    if not court:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Court location not found"
        )

    for key, value in court_data.items():
        if value is not None:
            setattr(court, key, value)

    await db.commit()
    await db.refresh(court)
    return court


# ============================================================================
# Form Finder Wizard Services
# ============================================================================

async def start_wizard_session(
    db: AsyncSession,
    patron_id: Optional[int] = None
) -> FormFinderWizardSession:
    """Start a new form finder wizard session."""
    session_token = secrets.token_urlsafe(32)

    session = FormFinderWizardSession(
        session_token=session_token,
        patron_id=patron_id,
        status=WizardSessionStatus.in_progress,
        expires_at=datetime.now(timezone.utc) + timedelta(days=7)
    )
    db.add(session)
    await db.commit()
    await db.refresh(session)
    return session


async def get_wizard_session(
    db: AsyncSession,
    session_token: str
) -> Optional[FormFinderWizardSession]:
    """Get a wizard session by token."""
    result = await db.execute(
        select(FormFinderWizardSession)
        .where(FormFinderWizardSession.session_token == session_token)
    )
    return result.scalar_one_or_none()


async def get_wizard_question(
    db: AsyncSession,
    slug: str
) -> Optional[FormFinderQuestion]:
    """Get a wizard question by slug."""
    result = await db.execute(
        select(FormFinderQuestion)
        .where(
            FormFinderQuestion.slug == slug,
            FormFinderQuestion.is_active == True
        )
    )
    return result.scalar_one_or_none()


async def get_first_wizard_question(
    db: AsyncSession
) -> Optional[FormFinderQuestion]:
    """Get the first wizard question."""
    result = await db.execute(
        select(FormFinderQuestion)
        .where(FormFinderQuestion.is_active == True)
        .order_by(FormFinderQuestion.display_order)
        .limit(1)
    )
    return result.scalar_one_or_none()


async def submit_wizard_answer(
    db: AsyncSession,
    session_token: str,
    question_slug: str,
    answer: str | list[str]
) -> FormFinderWizardSession:
    """Submit an answer to a wizard question."""
    session = await get_wizard_session(db, session_token)
    if not session:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Wizard session not found"
        )

    # Update answers
    answers = session.answers or {}
    answers[question_slug] = answer
    session.answers = answers

    # Get current question to determine next
    question = await get_wizard_question(db, question_slug)
    if question and question.branching:
        # Determine next question based on branching logic
        answer_key = answer if isinstance(answer, str) else answer[0]
        next_slug = question.branching.get(answer_key) or question.branching.get("default")
        session.current_step = next_slug

    await db.commit()
    await db.refresh(session)
    return session


async def complete_wizard(
    db: AsyncSession,
    session_token: str
) -> FormFinderWizardSession:
    """Complete the wizard and generate recommendations."""
    session = await get_wizard_session(db, session_token)
    if not session:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Wizard session not found"
        )

    # Apply rules to determine recommendations
    recommendations = await _apply_wizard_rules(db, session.answers)

    session.recommended_form_ids = recommendations.get("form_ids", [])
    session.recommended_packet_ids = recommendations.get("packet_ids", [])
    session.recommended_guide_ids = recommendations.get("guide_ids", [])
    session.jurisdiction_state = recommendations.get("jurisdiction_state")
    session.jurisdiction_county = recommendations.get("jurisdiction_county")
    session.court_type_determined = recommendations.get("court_type")
    session.status = WizardSessionStatus.completed
    session.completed_at = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(session)
    return session


async def _apply_wizard_rules(
    db: AsyncSession,
    answers: dict
) -> dict:
    """Apply wizard rules to determine recommendations."""
    result = await db.execute(
        select(FormFinderRule)
        .where(FormFinderRule.is_active == True)
        .order_by(FormFinderRule.priority.desc())
    )
    rules = result.scalars().all()

    form_ids = []
    packet_ids = []
    guide_ids = []
    jurisdiction_state = None
    jurisdiction_county = None
    court_type = None

    for rule in rules:
        if _rule_matches(rule.conditions, answers):
            form_ids.extend(rule.form_ids or [])
            packet_ids.extend(rule.packet_ids or [])
            guide_ids.extend(rule.guide_ids or [])

    # Extract jurisdiction from answers
    if "state" in answers:
        jurisdiction_state = answers["state"]
    if "county" in answers:
        jurisdiction_county = answers["county"]
    if "court_type" in answers:
        court_type = answers["court_type"]

    return {
        "form_ids": list(set(form_ids)),
        "packet_ids": list(set(packet_ids)),
        "guide_ids": list(set(guide_ids)),
        "jurisdiction_state": jurisdiction_state,
        "jurisdiction_county": jurisdiction_county,
        "court_type": court_type
    }


def _rule_matches(conditions: list[dict], answers: dict) -> bool:
    """Check if all rule conditions match the answers."""
    for condition in conditions:
        question_slug = condition.get("question_slug")
        operator = condition.get("operator", "equals")
        value = condition.get("value")

        answer = answers.get(question_slug)
        if answer is None:
            return False

        if operator == "equals":
            if answer != value:
                return False
        elif operator == "contains":
            if isinstance(answer, list):
                if value not in answer:
                    return False
            elif value not in answer:
                return False
        elif operator == "in":
            if answer not in value:
                return False

    return True


async def refer_to_help(
    db: AsyncSession,
    session_token: str,
    reason: str
) -> FormFinderWizardSession:
    """Mark session as referred to human help."""
    session = await get_wizard_session(db, session_token)
    if not session:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Wizard session not found"
        )

    session.status = WizardSessionStatus.referred_to_help
    session.referred_to_help = True
    session.referral_reason = reason
    session.completed_at = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(session)
    return session


# ============================================================================
# Legal Glossary Services
# ============================================================================

async def get_glossary_term(
    db: AsyncSession,
    slug: str
) -> Optional[LegalGlossaryTerm]:
    """Get a glossary term by slug."""
    result = await db.execute(
        select(LegalGlossaryTerm)
        .where(
            LegalGlossaryTerm.slug == slug,
            LegalGlossaryTerm.is_active == True
        )
    )
    return result.scalar_one_or_none()


async def list_glossary_terms(
    db: AsyncSession,
    query: Optional[str] = None,
    letter: Optional[str] = None,
    skip: int = 0,
    limit: int = 100
) -> tuple[list[LegalGlossaryTerm], int]:
    """List glossary terms with optional filtering."""
    base_query = select(LegalGlossaryTerm)
    count_query = select(func.count(LegalGlossaryTerm.id))

    filters = [LegalGlossaryTerm.is_active == True]
    if query:
        filters.append(or_(
            LegalGlossaryTerm.term.ilike(f"%{query}%"),
            LegalGlossaryTerm.definition_standard.ilike(f"%{query}%")
        ))
    if letter:
        filters.append(LegalGlossaryTerm.term.ilike(f"{letter}%"))

    base_query = base_query.where(and_(*filters))
    count_query = count_query.where(and_(*filters))

    # Get total
    count_result = await db.execute(count_query)
    total = count_result.scalar()

    # Get results
    base_query = base_query.order_by(LegalGlossaryTerm.term)
    base_query = base_query.offset(skip).limit(limit)
    result = await db.execute(base_query)
    terms = result.scalars().all()

    return terms, total


async def create_glossary_term(
    db: AsyncSession,
    term_data: dict
) -> LegalGlossaryTerm:
    """Create a new glossary term."""
    term = LegalGlossaryTerm(**term_data)
    db.add(term)
    await db.commit()
    await db.refresh(term)
    return term


# ============================================================================
# Deadline Calculator Services
# ============================================================================

async def get_deadline_rule(
    db: AsyncSession,
    rule_id: Optional[int] = None,
    slug: Optional[str] = None
) -> Optional[DeadlineRule]:
    """Get a deadline rule by ID or slug."""
    if rule_id:
        result = await db.execute(
            select(DeadlineRule).where(DeadlineRule.id == rule_id)
        )
    elif slug:
        result = await db.execute(
            select(DeadlineRule).where(DeadlineRule.slug == slug)
        )
    else:
        return None
    return result.scalar_one_or_none()


async def list_deadline_rules(
    db: AsyncSession,
    deadline_type: Optional[str] = None,
    jurisdiction: Optional[str] = None,
    topic_id: Optional[int] = None,
    is_active: bool = True
) -> list[DeadlineRule]:
    """List deadline rules."""
    query = select(DeadlineRule).where(DeadlineRule.is_active == is_active)

    if deadline_type:
        query = query.where(DeadlineRule.deadline_type == deadline_type)
    if jurisdiction:
        query = query.where(DeadlineRule.jurisdiction == jurisdiction)
    if topic_id:
        query = query.where(DeadlineRule.topic_id == topic_id)

    result = await db.execute(query.order_by(DeadlineRule.name))
    return result.scalars().all()


async def calculate_deadline(
    db: AsyncSession,
    rule_id: Optional[int] = None,
    rule_slug: Optional[str] = None,
    start_date: date = None,
    patron_id: Optional[int] = None,
    reminder_email: Optional[str] = None,
    reminder_phone: Optional[str] = None,
    enable_reminders: bool = False,
    user_notes: Optional[str] = None
) -> DeadlineCalculation:
    """Calculate a deadline and optionally save it."""
    rule = await get_deadline_rule(db, rule_id, rule_slug)
    if not rule:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Deadline rule not found"
        )

    # Calculate deadline
    deadline_date = _calculate_deadline_date(
        start_date,
        rule.days,
        rule.use_business_days,
        rule.exclude_holidays
    )

    # Create calculation record
    session_token = secrets.token_urlsafe(32)
    calculation = DeadlineCalculation(
        session_token=session_token,
        patron_id=patron_id,
        rule_id=rule.id,
        start_date=start_date,
        deadline_date=deadline_date,
        reminder_email=reminder_email,
        reminder_phone=reminder_phone,
        reminders_enabled=enable_reminders,
        user_notes=user_notes,
        expires_at=datetime.now(timezone.utc) + timedelta(days=365)
    )

    db.add(calculation)
    await db.commit()
    await db.refresh(calculation)
    return calculation


def _calculate_deadline_date(
    start_date: date,
    days: int,
    use_business_days: bool,
    exclude_holidays: bool
) -> date:
    """Calculate the deadline date based on rules."""
    if use_business_days:
        # Count business days (excluding weekends)
        current = start_date
        days_counted = 0
        while days_counted < days:
            current += timedelta(days=1)
            if current.weekday() < 5:  # Monday = 0, Friday = 4
                days_counted += 1
        return current
    else:
        return start_date + timedelta(days=days)


# ============================================================================
# Know Your Rights Services
# ============================================================================

async def get_know_your_rights_guide(
    db: AsyncSession,
    slug: str
) -> Optional[KnowYourRightsGuide]:
    """Get a Know Your Rights guide by slug."""
    result = await db.execute(
        select(KnowYourRightsGuide)
        .where(
            KnowYourRightsGuide.slug == slug,
            KnowYourRightsGuide.is_published == True
        )
    )
    return result.scalar_one_or_none()


async def list_know_your_rights_guides(
    db: AsyncSession,
    situation: Optional[str] = None,
    language: Optional[str] = None,
    is_published: bool = True,
    skip: int = 0,
    limit: int = 100
) -> tuple[list[KnowYourRightsGuide], int]:
    """List Know Your Rights guides."""
    base_query = select(KnowYourRightsGuide)
    count_query = select(func.count(KnowYourRightsGuide.id))

    filters = [KnowYourRightsGuide.is_published == is_published]
    if situation:
        filters.append(KnowYourRightsGuide.situation == situation)
    if language:
        filters.append(KnowYourRightsGuide.languages_available.any(language))

    base_query = base_query.where(and_(*filters))
    count_query = count_query.where(and_(*filters))

    # Get total
    count_result = await db.execute(count_query)
    total = count_result.scalar()

    # Get results
    base_query = base_query.order_by(KnowYourRightsGuide.title)
    base_query = base_query.offset(skip).limit(limit)
    result = await db.execute(base_query)
    guides = result.scalars().all()

    return guides, total


# ============================================================================
# Emergency Resources Services
# ============================================================================

async def list_emergency_resources(
    db: AsyncSession,
    situation: Optional[str] = None,
    resource_type: Optional[str] = None,
    is_featured: Optional[bool] = None
) -> list[EmergencyResource]:
    """List emergency resources."""
    query = select(EmergencyResource).where(EmergencyResource.is_active == True)

    if situation:
        query = query.where(EmergencyResource.situation == situation)
    if resource_type:
        query = query.where(EmergencyResource.resource_type == resource_type)
    if is_featured is not None:
        query = query.where(EmergencyResource.is_featured == is_featured)

    query = query.order_by(EmergencyResource.display_order, EmergencyResource.name)
    result = await db.execute(query)
    return result.scalars().all()


# ============================================================================
# Fee Waiver Services
# ============================================================================

async def check_fee_waiver_eligibility(
    db: AsyncSession,
    jurisdiction: str,
    household_size: int,
    annual_income: float,
    receives_public_benefits: list[str]
) -> dict:
    """Check fee waiver eligibility."""
    result = await db.execute(
        select(FeeWaiverEligibility)
        .where(
            FeeWaiverEligibility.jurisdiction == jurisdiction,
            FeeWaiverEligibility.is_active == True
        )
    )
    eligibility = result.scalar_one_or_none()

    if not eligibility:
        return {
            "is_eligible": False,
            "eligibility_reason": "Eligibility information not available for this jurisdiction",
            "automatic_eligibility": False,
            "partial_waiver_available": False,
            "payment_plan_available": False,
            "form_id": None,
            "required_documentation": [],
            "next_steps": ["Contact the court clerk for eligibility information"]
        }

    # Check automatic eligibility
    for auto_criteria in eligibility.automatic_eligibility:
        if auto_criteria.get("criteria") in receives_public_benefits:
            return {
                "is_eligible": True,
                "eligibility_reason": f"Automatically eligible due to {auto_criteria.get('criteria')}",
                "automatic_eligibility": True,
                "partial_waiver_available": False,
                "payment_plan_available": False,
                "form_id": eligibility.form_id,
                "required_documentation": [auto_criteria.get("documentation", "Proof of benefits")],
                "next_steps": ["Complete the fee waiver form", "Attach proof of benefits"]
            }

    # Check income thresholds
    for threshold in eligibility.income_thresholds:
        if threshold.get("household_size") == household_size:
            max_income = threshold.get("annual_income", 0)
            if annual_income <= max_income:
                return {
                    "is_eligible": True,
                    "eligibility_reason": f"Income is within fee waiver threshold for household size {household_size}",
                    "automatic_eligibility": False,
                    "partial_waiver_available": eligibility.partial_waiver_available,
                    "payment_plan_available": eligibility.payment_plan_available,
                    "form_id": eligibility.form_id,
                    "required_documentation": eligibility.required_documentation,
                    "next_steps": ["Complete the fee waiver form", "Gather income documentation"]
                }

    return {
        "is_eligible": False,
        "eligibility_reason": "Income exceeds fee waiver threshold",
        "automatic_eligibility": False,
        "partial_waiver_available": eligibility.partial_waiver_available,
        "payment_plan_available": eligibility.payment_plan_available,
        "form_id": None,
        "required_documentation": [],
        "next_steps": [
            "You may apply for a partial waiver" if eligibility.partial_waiver_available else None,
            "Payment plans may be available" if eligibility.payment_plan_available else None
        ]
    }


# ============================================================================
# Expungement Services
# ============================================================================

async def check_expungement_eligibility(
    db: AsyncSession,
    jurisdiction: str,
    offense_category: str,
    offense_type: Optional[str],
    conviction_date: date,
    sentence_completed_date: Optional[date]
) -> dict:
    """Check expungement eligibility."""
    query = select(ExpungementEligibility).where(
        ExpungementEligibility.jurisdiction == jurisdiction,
        ExpungementEligibility.offense_category == offense_category,
        ExpungementEligibility.is_active == True
    )

    if offense_type:
        query = query.where(
            or_(
                ExpungementEligibility.offense_type == offense_type,
                ExpungementEligibility.offense_type.is_(None)
            )
        )

    result = await db.execute(query)
    eligibility = result.scalar_one_or_none()

    if not eligibility:
        return {
            "is_eligible": False,
            "eligibility_notes": "Eligibility information not available for this offense type",
            "waiting_period_met": False,
            "waiting_period_end_date": None,
            "requirements": [],
            "exclusions": [],
            "form_ids": [],
            "estimated_timeline": None,
            "estimated_cost": None
        }

    # Calculate waiting period
    start_date = sentence_completed_date or conviction_date
    if eligibility.waiting_period_years:
        waiting_end = start_date + timedelta(days=int(eligibility.waiting_period_years * 365))
        waiting_period_met = date.today() >= waiting_end
    else:
        waiting_end = None
        waiting_period_met = True

    return {
        "is_eligible": eligibility.is_eligible and waiting_period_met,
        "eligibility_notes": eligibility.eligibility_notes or "",
        "waiting_period_met": waiting_period_met,
        "waiting_period_end_date": waiting_end,
        "requirements": eligibility.requirements,
        "exclusions": eligibility.exclusions,
        "form_ids": eligibility.form_ids,
        "estimated_timeline": eligibility.estimated_timeline,
        "estimated_cost": eligibility.estimated_cost
    }


# ============================================================================
# Content Feedback Services
# ============================================================================

async def submit_feedback(
    db: AsyncSession,
    feedback_data: dict,
    session_token: Optional[str] = None
) -> LegalContentFeedback:
    """Submit content feedback."""
    feedback = LegalContentFeedback(
        **feedback_data,
        session_token=session_token
    )
    db.add(feedback)
    await db.commit()
    await db.refresh(feedback)
    return feedback


async def list_feedback(
    db: AsyncSession,
    content_type: Optional[str] = None,
    content_id: Optional[int] = None,
    feedback_type: Optional[str] = None,
    resolved: Optional[bool] = None,
    skip: int = 0,
    limit: int = 100
) -> tuple[list[LegalContentFeedback], int]:
    """List content feedback for staff review."""
    base_query = select(LegalContentFeedback)
    count_query = select(func.count(LegalContentFeedback.id))

    filters = []
    if content_type:
        filters.append(LegalContentFeedback.content_type == content_type)
    if content_id:
        filters.append(LegalContentFeedback.content_id == content_id)
    if feedback_type:
        filters.append(LegalContentFeedback.feedback_type == feedback_type)
    if resolved is not None:
        filters.append(LegalContentFeedback.resolved == resolved)

    if filters:
        base_query = base_query.where(and_(*filters))
        count_query = count_query.where(and_(*filters))

    # Get total
    count_result = await db.execute(count_query)
    total = count_result.scalar()

    # Get results
    base_query = base_query.order_by(LegalContentFeedback.created_at.desc())
    base_query = base_query.offset(skip).limit(limit)
    result = await db.execute(base_query)
    feedback = result.scalars().all()

    return feedback, total


# ============================================================================
# Audit and Statistics Services
# ============================================================================

async def log_content_change(
    db: AsyncSession,
    content_type: str,
    content_id: int,
    action: str,
    changes: Optional[dict],
    user_id: Optional[int]
) -> None:
    """Log a content change for audit purposes."""
    log = LegalContentAuditLog(
        content_type=content_type,
        content_id=content_id,
        action=action,
        changes=changes,
        user_id=user_id
    )
    db.add(log)
    await db.commit()


async def log_search(
    db: AsyncSession,
    query: str,
    search_type: str,
    filters: dict
) -> None:
    """Log a search for analytics."""
    log = LegalSearchLog(
        query=query,
        query_normalized=query.lower().strip(),
        search_type=search_type,
        filters_used=filters
    )
    db.add(log)
    await db.commit()


async def get_resource_statistics(
    db: AsyncSession,
    period_start: date,
    period_end: date,
    resource_type: Optional[str] = None
) -> list[LegalResourceStatistics]:
    """Get resource usage statistics."""
    query = select(LegalResourceStatistics).where(
        LegalResourceStatistics.period_date >= period_start,
        LegalResourceStatistics.period_date <= period_end
    )

    if resource_type:
        query = query.where(LegalResourceStatistics.resource_type == resource_type)

    query = query.order_by(LegalResourceStatistics.period_date)
    result = await db.execute(query)
    return result.scalars().all()


async def get_top_searches(
    db: AsyncSession,
    days: int = 30,
    limit: int = 20
) -> list[dict]:
    """Get top search queries."""
    since = datetime.now(timezone.utc) - timedelta(days=days)

    result = await db.execute(
        select(
            LegalSearchLog.query_normalized,
            func.count(LegalSearchLog.id).label("count")
        )
        .where(LegalSearchLog.searched_at >= since)
        .group_by(LegalSearchLog.query_normalized)
        .order_by(func.count(LegalSearchLog.id).desc())
        .limit(limit)
    )

    return [{"query": row[0], "count": row[1]} for row in result.all()]


async def get_zero_result_searches(
    db: AsyncSession,
    days: int = 30,
    limit: int = 20
) -> list[dict]:
    """Get searches that returned no results (content gap analysis)."""
    since = datetime.now(timezone.utc) - timedelta(days=days)

    result = await db.execute(
        select(
            LegalSearchLog.query_normalized,
            func.count(LegalSearchLog.id).label("count")
        )
        .where(
            LegalSearchLog.searched_at >= since,
            LegalSearchLog.result_count == 0
        )
        .group_by(LegalSearchLog.query_normalized)
        .order_by(func.count(LegalSearchLog.id).desc())
        .limit(limit)
    )

    return [{"query": row[0], "count": row[1]} for row in result.all()]


# ============================================================================
# Form Completion Session Services
# ============================================================================

async def start_form_session(
    db: AsyncSession,
    form_id: Optional[int] = None,
    packet_id: Optional[int] = None,
    patron_id: Optional[int] = None,
    anonymous_mode: bool = True
) -> FormCompletionSession:
    """Start a form completion session."""
    session_token = secrets.token_urlsafe(32)

    session = FormCompletionSession(
        session_token=session_token,
        patron_id=patron_id if not anonymous_mode else None,
        form_id=form_id,
        packet_id=packet_id,
        anonymous_mode=anonymous_mode,
        status=FormCompletionStatus.in_progress
    )
    db.add(session)
    await db.commit()
    await db.refresh(session)
    return session


async def complete_form_session(
    db: AsyncSession,
    session_token: str
) -> FormCompletionSession:
    """Mark a form session as complete."""
    result = await db.execute(
        select(FormCompletionSession)
        .where(FormCompletionSession.session_token == session_token)
    )
    session = result.scalar_one_or_none()

    if not session:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Form session not found"
        )

    session.status = FormCompletionStatus.completed
    session.completed_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(session)
    return session


# ============================================================================
# Staff Guidelines Services
# ============================================================================

async def list_staff_guidelines(
    db: AsyncSession,
    category: Optional[str] = None,
    is_active: bool = True
) -> list[LegalStaffGuideline]:
    """List staff guidelines."""
    query = select(LegalStaffGuideline).where(LegalStaffGuideline.is_active == is_active)

    if category:
        query = query.where(LegalStaffGuideline.category == category)

    query = query.order_by(LegalStaffGuideline.category, LegalStaffGuideline.title)
    result = await db.execute(query)
    return result.scalars().all()


async def get_staff_guideline(
    db: AsyncSession,
    slug: str
) -> Optional[LegalStaffGuideline]:
    """Get a staff guideline by slug."""
    result = await db.execute(
        select(LegalStaffGuideline)
        .where(
            LegalStaffGuideline.slug == slug,
            LegalStaffGuideline.is_active == True
        )
    )
    return result.scalar_one_or_none()


# ============================================================================
# Link Checking Services
# ============================================================================

async def check_form_links(
    db: AsyncSession,
    form_id: int
) -> list[LegalFormLinkCheck]:
    """Check all links for a form and record results."""
    import aiohttp

    form = await get_form_by_id(db, form_id)
    if not form:
        return []

    links_to_check = []
    if form.form_url:
        links_to_check.append(("form_url", form.form_url))
    if form.instructions_url:
        links_to_check.append(("instructions_url", form.instructions_url))
    if form.example_url:
        links_to_check.append(("example_url", form.example_url))

    results = []
    async with aiohttp.ClientSession() as session:
        for link_type, url in links_to_check:
            try:
                async with session.head(url, timeout=10) as response:
                    check = LegalFormLinkCheck(
                        form_id=form_id,
                        link_type=link_type,
                        url=url,
                        is_valid=response.status < 400,
                        http_status=response.status
                    )
            except Exception as e:
                check = LegalFormLinkCheck(
                    form_id=form_id,
                    link_type=link_type,
                    url=url,
                    is_valid=False,
                    error_message=str(e)
                )

            db.add(check)
            results.append(check)

    await db.commit()
    return results


async def get_broken_links(
    db: AsyncSession,
    skip: int = 0,
    limit: int = 100
) -> tuple[list[LegalFormLinkCheck], int]:
    """Get all forms with broken links."""
    # Get the most recent check for each form/link combination
    subquery = (
        select(
            LegalFormLinkCheck.form_id,
            LegalFormLinkCheck.link_type,
            func.max(LegalFormLinkCheck.checked_at).label("max_checked")
        )
        .group_by(LegalFormLinkCheck.form_id, LegalFormLinkCheck.link_type)
        .subquery()
    )

    query = (
        select(LegalFormLinkCheck)
        .join(
            subquery,
            and_(
                LegalFormLinkCheck.form_id == subquery.c.form_id,
                LegalFormLinkCheck.link_type == subquery.c.link_type,
                LegalFormLinkCheck.checked_at == subquery.c.max_checked
            )
        )
        .where(LegalFormLinkCheck.is_valid == False)
    )

    count_query = select(func.count()).select_from(query.subquery())
    count_result = await db.execute(count_query)
    total = count_result.scalar()

    query = query.offset(skip).limit(limit)
    result = await db.execute(query)
    checks = result.scalars().all()

    return checks, total


# ============================================================================
# Legal Collection Services (Phase 1 Expansion)
# ============================================================================

async def list_collections(
    db: AsyncSession,
    situation: Optional[str] = None,
    is_published: bool = True,
    is_featured: Optional[bool] = None,
    skip: int = 0,
    limit: int = 100
) -> tuple[list[LegalCollection], int]:
    """List legal collections with optional filtering."""
    query = select(LegalCollection)
    count_query = select(func.count(LegalCollection.id))

    # Apply filters
    filters = [LegalCollection.is_published == is_published]
    if situation:
        filters.append(LegalCollection.situation == situation)
    if is_featured is not None:
        filters.append(LegalCollection.is_featured == is_featured)

    query = query.where(and_(*filters))
    count_query = count_query.where(and_(*filters))

    # Get total count
    count_result = await db.execute(count_query)
    total = count_result.scalar()

    # Get paginated results
    query = query.order_by(
        LegalCollection.is_featured.desc(),
        LegalCollection.display_order,
        LegalCollection.created_at.desc()
    )
    query = query.offset(skip).limit(limit)
    result = await db.execute(query)
    collections = result.scalars().all()

    return collections, total


async def get_collection_by_id(
    db: AsyncSession,
    collection_id: int
) -> Optional[LegalCollection]:
    """Get a legal collection by ID."""
    result = await db.execute(
        select(LegalCollection).where(LegalCollection.id == collection_id)
    )
    return result.scalar_one_or_none()


async def get_collection_by_slug(
    db: AsyncSession,
    slug: str
) -> Optional[LegalCollection]:
    """Get a legal collection by slug."""
    result = await db.execute(
        select(LegalCollection).where(LegalCollection.slug == slug)
    )
    return result.scalar_one_or_none()


async def create_collection(
    db: AsyncSession,
    collection_data: dict,
    created_by_id: Optional[int] = None
) -> LegalCollection:
    """Create a new legal collection."""
    collection = LegalCollection(
        **collection_data,
        created_by_id=created_by_id
    )
    db.add(collection)
    await db.flush()
    return collection


async def update_collection(
    db: AsyncSession,
    collection_id: int,
    update_data: dict
) -> Optional[LegalCollection]:
    """Update a legal collection."""
    collection = await get_collection_by_id(db, collection_id)
    if not collection:
        return None

    for key, value in update_data.items():
        if value is not None:
            setattr(collection, key, value)

    collection.updated_at = datetime.now(timezone.utc)
    await db.flush()
    return collection


async def increment_collection_views(
    db: AsyncSession,
    collection_id: int
) -> None:
    """Increment view count for a collection."""
    collection = await get_collection_by_id(db, collection_id)
    if collection:
        collection.view_count = (collection.view_count or 0) + 1
        collection.updated_at = datetime.now(timezone.utc)
        await db.flush()


async def record_collection_click(
    db: AsyncSession,
    collection_id: int
) -> None:
    """Record a click-through for a collection."""
    collection = await get_collection_by_id(db, collection_id)
    if collection:
        collection.click_through_count = (collection.click_through_count or 0) + 1
        collection.updated_at = datetime.now(timezone.utc)
        await db.flush()


async def record_collection_helpful(
    db: AsyncSession,
    collection_id: int,
    was_helpful: bool
) -> None:
    """Record helpful/not helpful feedback for a collection."""
    collection = await get_collection_by_id(db, collection_id)
    if collection:
        if was_helpful:
            collection.helpful_count = (collection.helpful_count or 0) + 1
        else:
            collection.unhelpful_count = (collection.unhelpful_count or 0) + 1
        collection.updated_at = datetime.now(timezone.utc)
        await db.flush()
