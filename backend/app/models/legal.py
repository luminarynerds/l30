"""
Legal Resource Center Models

Provides models for:
- Legal forms and form packets
- Legal topics taxonomy (hierarchical)
- Legal guides and resources
- Legal service providers and clinics
- Court locations and information
- Form completion sessions
- Fee waiver assistance
- Deadline calculations
- Legal glossary terms
- Emergency resources
- Know your rights guides
"""
from enum import Enum

from sqlalchemy import (
    Boolean, Column, Date, DateTime, Float, Index, Integer, String, Text,
    UniqueConstraint
)
from sqlalchemy import Enum as SQLEnum
from sqlalchemy import ForeignKey
from sqlalchemy.dialects.postgresql import ARRAY, JSONB
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


# ============================================================================
# Enums
# ============================================================================

class FormDifficulty(str, Enum):
    """Difficulty level for completing a legal form."""
    easy = "easy"
    moderate = "moderate"
    complex = "complex"
    requires_attorney = "requires_attorney"


class FormStatus(str, Enum):
    """Status of a legal form in the database."""
    active = "active"
    superseded = "superseded"
    archived = "archived"
    draft = "draft"


class GuideReadingLevel(str, Enum):
    """Reading level for legal guides."""
    elementary = "elementary"  # 5th grade
    middle_school = "middle_school"  # 8th grade
    high_school = "high_school"  # 12th grade
    college = "college"


class ProviderType(str, Enum):
    """Type of legal service provider."""
    legal_aid = "legal_aid"
    pro_bono = "pro_bono"
    law_school_clinic = "law_school_clinic"
    bar_association = "bar_association"
    court_self_help = "court_self_help"
    nonprofit = "nonprofit"
    sliding_scale = "sliding_scale"
    hotline = "hotline"
    online_service = "online_service"


class ClinicStatus(str, Enum):
    """Status of a legal clinic session."""
    scheduled = "scheduled"
    registration_open = "registration_open"
    registration_closed = "registration_closed"
    in_progress = "in_progress"
    completed = "completed"
    cancelled = "cancelled"


class RegistrationStatus(str, Enum):
    """Status of clinic registration."""
    pending = "pending"
    confirmed = "confirmed"
    waitlisted = "waitlisted"
    cancelled = "cancelled"
    no_show = "no_show"
    attended = "attended"


class CourtType(str, Enum):
    """Type of court."""
    superior = "superior"
    district = "district"
    municipal = "municipal"
    small_claims = "small_claims"
    family = "family"
    juvenile = "juvenile"
    probate = "probate"
    traffic = "traffic"
    federal_district = "federal_district"
    federal_bankruptcy = "federal_bankruptcy"
    appeals = "appeals"


class FormCompletionStatus(str, Enum):
    """Status of form completion session."""
    in_progress = "in_progress"
    completed = "completed"
    abandoned = "abandoned"


class WizardSessionStatus(str, Enum):
    """Status of form finder wizard session."""
    in_progress = "in_progress"
    completed = "completed"
    abandoned = "abandoned"
    referred_to_help = "referred_to_help"


class ResourceType(str, Enum):
    """Type of legal resource."""
    guide = "guide"
    form = "form"
    packet = "packet"
    video = "video"
    external_link = "external_link"
    book = "book"
    glossary = "glossary"


class EmergencyResourceType(str, Enum):
    """Type of emergency resource."""
    hotline = "hotline"
    shelter = "shelter"
    crisis_center = "crisis_center"
    emergency_filing = "emergency_filing"
    police = "police"


class FeedbackType(str, Enum):
    """Type of feedback on legal content."""
    helpful = "helpful"
    not_helpful = "not_helpful"
    outdated = "outdated"
    broken_link = "broken_link"
    suggestion = "suggestion"
    content_request = "content_request"


class DeadlineType(str, Enum):
    """Type of legal deadline."""
    response = "response"
    appeal = "appeal"
    filing = "filing"
    statute_of_limitations = "statute_of_limitations"
    motion = "motion"
    discovery = "discovery"


# ============================================================================
# Legal Topics Taxonomy
# ============================================================================

class LegalTopic(Base):
    """Hierarchical taxonomy of legal topics."""
    __tablename__ = "legal_topics"

    id = Column(Integer, primary_key=True, index=True)

    # Topic identification
    name = Column(String(200), nullable=False)
    slug = Column(String(100), nullable=False, unique=True, index=True)
    description = Column(Text)

    # Hierarchy (SET NULL: preserve topic hierarchy even if parent topic deleted)
    parent_id = Column(
        Integer, ForeignKey("legal_topics.id", ondelete="SET NULL"),
        nullable=True
    )
    display_order = Column(Integer, default=0)

    # Display
    icon = Column(String(100))  # Icon name or emoji
    color = Column(String(7))  # Hex color code

    # Status
    is_active = Column(Boolean, default=True, nullable=False)
    is_featured = Column(Boolean, default=False)

    # SEO and search
    keywords = Column(ARRAY(String), default=[])
    meta_description = Column(String(300))

    # Related resources stored as JSON
    # Format: [{"type": "book", "id": 123, "title": "..."}]
    related_resources = Column(JSONB, default=[])

    # Statistics
    view_count = Column(Integer, default=0)

    # Audit
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    created_by_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )

    # Relationships
    # Self-referential relationship with lazy loading to prevent circular reference GC issues
    parent = relationship(
        "LegalTopic",
        remote_side="LegalTopic.id",
        back_populates="children",
        lazy="select"
    )
    children = relationship(
        "LegalTopic",
        back_populates="parent",
        lazy="select"
    )
    created_by = relationship("User", foreign_keys=[created_by_id])
    forms = relationship("LegalForm", back_populates="topic")
    guides = relationship("LegalGuide", back_populates="topic")

    __table_args__ = (
        Index("ix_legal_topics_parent_order", "parent_id", "display_order"),
    )


# ============================================================================
# Legal Forms
# ============================================================================

class LegalForm(Base):
    """Legal form available for self-service access."""
    __tablename__ = "legal_forms"

    id = Column(Integer, primary_key=True, index=True)

    # Form identification
    title = Column(String(500), nullable=False)
    form_number = Column(String(100))  # Official form number

    # Classification
    topic_id = Column(
        Integer, ForeignKey("legal_topics.id", ondelete="SET NULL"),
        nullable=True
    )
    category = Column(String(100))  # High-level category
    subcategory = Column(String(100))  # More specific category

    # Jurisdiction
    jurisdiction = Column(String(100), nullable=False)  # State, Federal, County
    jurisdiction_code = Column(String(20))  # e.g., "CA", "US", "LA-COUNTY"
    court_type = Column(String(50))  # Which type of court uses this form
    court_name = Column(String(200))  # Specific court name if applicable

    # Plain language description
    description = Column(Text)  # What this form is for
    when_to_use = Column(Text)  # Explains when to use this form
    who_should_use = Column(Text)  # Who typically uses this form
    plain_language_title = Column(String(300))  # Non-legal title

    # Form URLs
    form_url = Column(String(500))  # URL to download form
    instructions_url = Column(String(500))  # URL to instructions
    example_url = Column(String(500))  # URL to example completed form

    # Form details
    page_count = Column(Integer)
    filing_fee = Column(Float)  # Filing fee in dollars
    fee_waiver_form_id = Column(
        Integer, ForeignKey("legal_forms.id", ondelete="SET NULL"),
        nullable=True
    )

    # Difficulty and requirements
    difficulty_level = Column(
        SQLEnum(FormDifficulty, name="formdifficulty", create_type=False),
        default=FormDifficulty.moderate
    )
    estimated_completion_time = Column(Integer)  # Minutes
    notarization_required = Column(Boolean, default=False)
    signature_requirements = Column(Text)  # Explains who needs to sign

    # Languages
    languages_available = Column(ARRAY(String), default=["English"])

    # Accessibility
    screen_reader_friendly = Column(Boolean, default=False)
    large_print_available = Column(Boolean, default=False)
    fillable_pdf = Column(Boolean, default=False)

    # Version control
    version = Column(String(50))
    effective_date = Column(Date)
    last_updated = Column(Date)
    change_notes = Column(Text)  # What changed in this version

    # Status
    status = Column(
        SQLEnum(FormStatus, name="formstatus", create_type=False),
        default=FormStatus.active,
        nullable=False
    )
    superseded_by_id = Column(
        Integer, ForeignKey("legal_forms.id", ondelete="SET NULL"),
        nullable=True
    )

    # Related forms - stored as JSON array of form IDs
    related_form_ids = Column(JSONB, default=[])

    # Common mistakes and tips
    common_mistakes = Column(JSONB, default=[])  # [{mistake, how_to_avoid}]
    tips = Column(JSONB, default=[])  # [{tip}]

    # Field-by-field help (JSON for interactive help)
    # Format: {"field_name": {"help_text": "...", "example": "..."}}
    field_help = Column(JSONB, default={})

    # Statistics
    download_count = Column(Integer, default=0)
    view_count = Column(Integer, default=0)

    # Audit (SET NULL: preserve audit trail)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    created_by_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )
    last_reviewed_at = Column(DateTime(timezone=True))
    last_reviewed_by_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )

    # Relationships
    topic = relationship("LegalTopic", back_populates="forms")
    fee_waiver_form = relationship(
        "LegalForm", foreign_keys=[fee_waiver_form_id], remote_side="LegalForm.id"
    )
    superseded_by = relationship(
        "LegalForm", foreign_keys=[superseded_by_id], remote_side="LegalForm.id"
    )
    created_by = relationship("User", foreign_keys=[created_by_id])
    last_reviewed_by = relationship("User", foreign_keys=[last_reviewed_by_id])
    packet_forms = relationship("LegalFormPacketItem", back_populates="form")

    __table_args__ = (
        Index("ix_legal_forms_jurisdiction_status", "jurisdiction", "status"),
        Index("ix_legal_forms_topic_status", "topic_id", "status"),
        Index("ix_legal_forms_form_number", "form_number"),
    )


class LegalFormPacket(Base):
    """Bundle of related forms for common legal needs."""
    __tablename__ = "legal_form_packets"

    id = Column(Integer, primary_key=True)

    # Packet identification
    name = Column(String(300), nullable=False)
    slug = Column(String(150), nullable=False, unique=True, index=True)

    # Classification
    topic_id = Column(
        Integer, ForeignKey("legal_topics.id", ondelete="SET NULL"),
        nullable=True
    )

    # Description
    description = Column(Text)
    use_case = Column(Text)  # When to use this packet
    who_should_use = Column(Text)

    # Checklist of all required items
    # Format: [{"item": "Copy of ID", "required": true, "notes": "..."}]
    checklist = Column(JSONB, default=[])

    # Filing information
    filing_sequence = Column(JSONB, default=[])  # Order to file forms
    total_filing_fee = Column(Float)
    estimated_total_time = Column(Integer)  # Minutes to complete all forms

    # Timeline expectations
    timeline_description = Column(Text)  # "This typically takes 2-6 months"

    # Cost breakdown
    # Format: [{"item": "Filing fee", "amount": 435}, ...]
    cost_breakdown = Column(JSONB, default=[])

    # Instructions and guides
    instructions = Column(Text)
    related_guide_ids = Column(JSONB, default=[])  # IDs of related guides

    # Jurisdiction
    jurisdiction = Column(String(100))
    court_addresses = Column(JSONB, default=[])  # Court locations for filing

    # Status
    is_active = Column(Boolean, default=True, nullable=False)

    # Statistics
    download_count = Column(Integer, default=0)
    view_count = Column(Integer, default=0)

    # Audit (SET NULL: preserve packet creation history)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    created_by_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )

    # Relationships
    topic = relationship("LegalTopic")
    created_by = relationship("User", foreign_keys=[created_by_id])
    forms = relationship(
        "LegalFormPacketItem", back_populates="packet",
        order_by="LegalFormPacketItem.order",
        cascade="all, delete-orphan"
    )


class LegalFormPacketItem(Base):
    """Association table for forms in a packet with ordering."""
    __tablename__ = "legal_form_packet_items"

    id = Column(Integer, primary_key=True, index=True)

    packet_id = Column(
        Integer, ForeignKey("legal_form_packets.id", ondelete="CASCADE"),
        nullable=False
    )
    form_id = Column(
        Integer, ForeignKey("legal_forms.id", ondelete="CASCADE"),
        nullable=False
    )

    # Order within packet
    order = Column(Integer, default=0)

    # Item-specific instructions
    instructions = Column(Text)  # Specific to this form in this packet
    is_required = Column(Boolean, default=True)
    conditional_notes = Column(Text)  # When this form is needed

    # Relationships
    packet = relationship("LegalFormPacket", back_populates="forms")
    form = relationship("LegalForm", back_populates="packet_forms")

    __table_args__ = (
        UniqueConstraint("packet_id", "form_id", name="uq_packet_form"),
        Index("ix_legal_form_packet_items_packet_order", "packet_id", "order"),
    )


# ============================================================================
# Legal Guides
# ============================================================================

class LegalGuide(Base):
    """Step-by-step legal guide for common situations."""
    __tablename__ = "legal_guides"

    id = Column(Integer, primary_key=True, index=True)

    # Guide identification
    title = Column(String(300), nullable=False)
    slug = Column(String(150), nullable=False, unique=True, index=True)

    # Classification
    topic_id = Column(
        Integer, ForeignKey("legal_topics.id", ondelete="SET NULL"),
        nullable=True
    )

    # Content
    summary = Column(Text)  # Brief overview
    content = Column(Text)  # Main content (markdown supported)

    # Reading level
    reading_level = Column(
        SQLEnum(GuideReadingLevel, name="guidereadinglevel", create_type=False),
        default=GuideReadingLevel.middle_school
    )

    # Step-by-step instructions
    # Format: [{"step": 1, "title": "...", "content": "...", "tips": [...]}]
    steps = Column(JSONB, default=[])

    # Related content
    related_form_ids = Column(JSONB, default=[])
    related_guide_ids = Column(JSONB, default=[])
    related_resource_urls = Column(JSONB, default=[])  # External links

    # Flowchart/visual representation
    flowchart_data = Column(JSONB)  # Data for rendering flowchart
    flowchart_image_url = Column(String(500))  # Static image fallback

    # Timeline and costs
    timeline_description = Column(Text)
    # Format: [{"item": "Filing fee", "amount": 435, "notes": "..."}]
    cost_breakdown = Column(JSONB, default=[])

    # Common scenarios
    # Format: [{"scenario": "What if...", "answer": "..."}]
    common_scenarios = Column(JSONB, default=[])

    # When you need a lawyer section
    when_need_lawyer = Column(Text)
    complexity_warning_signs = Column(JSONB, default=[])  # Signs case is complex

    # Media
    video_url = Column(String(500))
    video_transcript = Column(Text)

    # Printable checklist
    printable_checklist = Column(JSONB, default=[])  # Items for checklist

    # Languages
    languages_available = Column(ARRAY(String), default=["English"])

    # Status
    is_published = Column(Boolean, default=False, nullable=False)
    is_featured = Column(Boolean, default=False)

    # Statistics
    view_count = Column(Integer, default=0)
    helpful_count = Column(Integer, default=0)
    not_helpful_count = Column(Integer, default=0)

    # Audit (SET NULL: preserve audit trail)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    published_at = Column(DateTime(timezone=True))
    created_by_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )
    last_reviewed_at = Column(DateTime(timezone=True))
    last_reviewed_by_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )

    # Relationships
    topic = relationship("LegalTopic", back_populates="guides")
    created_by = relationship("User", foreign_keys=[created_by_id])
    last_reviewed_by = relationship("User", foreign_keys=[last_reviewed_by_id])


# ============================================================================
# Legal Service Providers
# ============================================================================

class LegalServiceProvider(Base):
    """Legal aid organizations and service providers."""
    __tablename__ = "legal_service_providers"

    id = Column(Integer, primary_key=True, index=True)

    # Provider identification
    name = Column(String(300), nullable=False)
    slug = Column(String(150), nullable=False, unique=True, index=True)

    # Type
    provider_type = Column(
        SQLEnum(ProviderType, name="providertype", create_type=False),
        nullable=False
    )

    # Description
    description = Column(Text)

    # Services offered
    # Format: [{"service": "Family Law", "description": "..."}]
    services = Column(JSONB, default=[])

    # Topics covered (IDs of legal topics)
    topic_ids = Column(JSONB, default=[])

    # Eligibility
    eligibility_criteria = Column(Text)
    income_limits = Column(Text)  # e.g., "200% of federal poverty level"
    income_limit_percentage = Column(Integer)  # Percentage of FPL
    geographic_restrictions = Column(Text)
    other_requirements = Column(Text)

    # Contact information
    phone = Column(String(30))
    phone_toll_free = Column(String(30))
    email = Column(String(255))
    website = Column(String(500))

    # Address
    address_line1 = Column(String(200))
    address_line2 = Column(String(200))
    city = Column(String(100))
    state = Column(String(50))
    zip_code = Column(String(20))

    # Hours
    # Format: {"monday": {"open": "09:00", "close": "17:00"}, ...}
    hours = Column(JSONB, default={})
    hours_notes = Column(Text)  # Additional notes about hours

    # Accessibility
    languages_spoken = Column(ARRAY(String), default=["English"])
    accepts_walkins = Column(Boolean, default=False)
    appointment_required = Column(Boolean, default=True)
    wheelchair_accessible = Column(Boolean, default=True)
    virtual_services = Column(Boolean, default=False)

    # Special programs
    specializations = Column(ARRAY(String), default=[])
    special_populations = Column(ARRAY(String), default=[])  # e.g., veterans, DV survivors

    # Status
    is_active = Column(Boolean, default=True, nullable=False)
    is_verified = Column(Boolean, default=False)
    verified_at = Column(DateTime(timezone=True))

    # Statistics
    view_count = Column(Integer, default=0)
    referral_count = Column(Integer, default=0)

    # Audit (SET NULL: preserve provider creation history)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    created_by_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )

    # Relationships
    created_by = relationship("User", foreign_keys=[created_by_id])
    clinics = relationship("LegalClinic", back_populates="provider")


# ============================================================================
# Legal Clinics
# ============================================================================

class LegalClinic(Base):
    """Scheduled free legal clinic session."""
    __tablename__ = "legal_clinics"

    id = Column(Integer, primary_key=True, index=True)

    # Clinic identification
    title = Column(String(300), nullable=False)

    # Topic/focus
    topic_id = Column(
        Integer, ForeignKey("legal_topics.id", ondelete="SET NULL"),
        nullable=True
    )
    description = Column(Text)

    # Provider
    provider_id = Column(
        Integer, ForeignKey("legal_service_providers.id", ondelete="SET NULL"),
        nullable=True, index=True
    )

    # Scheduling
    date = Column(Date, nullable=False, index=True)
    start_time = Column(String(10), nullable=False)  # "14:00"
    end_time = Column(String(10), nullable=False)  # "17:00"
    timezone = Column(String(50), default="America/Los_Angeles")

    # Location
    is_virtual = Column(Boolean, default=False)
    virtual_link = Column(String(500))
    virtual_platform = Column(String(100))  # Zoom, Teams, etc.
    location_name = Column(String(200))  # e.g., "Main Library - Meeting Room A"
    location_address = Column(Text)
    location_room = Column(String(100))

    # Capacity
    capacity = Column(Integer, default=20)
    current_registrations = Column(Integer, default=0)
    waitlist_capacity = Column(Integer, default=10)
    current_waitlist = Column(Integer, default=0)

    # Registration
    registration_required = Column(Boolean, default=True)
    registration_opens = Column(DateTime(timezone=True))
    registration_closes = Column(DateTime(timezone=True))

    # Status
    status = Column(
        SQLEnum(ClinicStatus, name="clinicstatus", create_type=False),
        default=ClinicStatus.scheduled,
        nullable=False,
        index=True
    )

    # Eligibility
    eligibility_notes = Column(Text)

    # What to bring
    # Format: [{"item": "Photo ID", "required": true}]
    what_to_bring = Column(JSONB, default=[])

    # Languages
    languages_available = Column(ARRAY(String), default=["English"])
    interpreter_available = Column(Boolean, default=False)

    # Follow-up
    follow_up_resources = Column(JSONB, default=[])  # Links to provide after

    # Accessibility
    wheelchair_accessible = Column(Boolean, default=True)
    asl_interpreter = Column(Boolean, default=False)

    # Staff/volunteers
    attorney_names = Column(ARRAY(String), default=[])
    volunteer_count = Column(Integer, default=0)

    # Notes
    internal_notes = Column(Text)
    public_notes = Column(Text)

    # Audit (SET NULL: preserve clinic creation history)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    created_by_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )

    # Relationships
    topic = relationship("LegalTopic")
    provider = relationship("LegalServiceProvider", back_populates="clinics")
    created_by = relationship("User", foreign_keys=[created_by_id])
    registrations = relationship(
        "LegalClinicRegistration", back_populates="clinic",
        cascade="all, delete-orphan"
    )


class LegalClinicRegistration(Base):
    """Registration for a legal clinic."""
    __tablename__ = "legal_clinic_registrations"

    id = Column(Integer, primary_key=True, index=True)

    clinic_id = Column(
        Integer, ForeignKey("legal_clinics.id", ondelete="CASCADE"),
        nullable=False
    )

    # Patron info (can be anonymous)
    patron_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True, index=True
    )

    # Contact info (for non-patron or preferred contact)
    name = Column(String(200), nullable=False)
    email = Column(String(255))
    phone = Column(String(30))
    preferred_contact = Column(String(20), default="email")  # email, phone, text

    # Registration details
    status = Column(
        SQLEnum(RegistrationStatus, name="registrationstatus", create_type=False),
        default=RegistrationStatus.pending,
        nullable=False
    )
    waitlist_position = Column(Integer)  # NULL if not on waitlist

    # Accessibility needs
    accessibility_needs = Column(Text)
    language_preference = Column(String(50), default="English")
    interpreter_needed = Column(Boolean, default=False)

    # Brief description of legal issue
    issue_description = Column(Text)

    # Confirmation
    confirmation_sent = Column(Boolean, default=False)
    confirmation_sent_at = Column(DateTime(timezone=True))
    reminder_sent = Column(Boolean, default=False)
    reminder_sent_at = Column(DateTime(timezone=True))

    # Attendance tracking
    checked_in_at = Column(DateTime(timezone=True))

    # Follow-up
    follow_up_needed = Column(Boolean, default=False)
    follow_up_notes = Column(Text)

    # Feedback
    feedback_rating = Column(Integer)  # 1-5
    feedback_comments = Column(Text)
    feedback_submitted_at = Column(DateTime(timezone=True))

    # Audit
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    clinic = relationship("LegalClinic", back_populates="registrations")
    patron = relationship("User")

    __table_args__ = (
        Index("ix_legal_clinic_reg_clinic_status", "clinic_id", "status"),
    )


# ============================================================================
# Court Information
# ============================================================================

class CourtLocation(Base):
    """Court location with filing information."""
    __tablename__ = "court_locations"

    id = Column(Integer, primary_key=True, index=True)

    # Court identification
    name = Column(String(300), nullable=False)
    code = Column(String(50), index=True)  # Court code if applicable

    # Type
    court_type = Column(
        SQLEnum(CourtType, name="courttype", create_type=False),
        nullable=False
    )

    # Jurisdiction
    jurisdiction = Column(String(100), nullable=False)  # County, District, etc.
    jurisdiction_code = Column(String(20))

    # Address
    address_line1 = Column(String(200), nullable=False)
    address_line2 = Column(String(200))
    city = Column(String(100), nullable=False)
    state = Column(String(50), nullable=False)
    zip_code = Column(String(20), nullable=False)

    # Contact
    phone = Column(String(30))
    phone_clerk = Column(String(30))  # Clerk's office
    phone_self_help = Column(String(30))  # Self-help center
    fax = Column(String(30))
    email = Column(String(255))
    website = Column(String(500))

    # Hours
    # Format: {"monday": {"open": "08:00", "close": "16:30"}, ...}
    general_hours = Column(JSONB, default={})
    filing_hours = Column(JSONB, default={})  # Filing window hours
    self_help_hours = Column(JSONB, default={})  # Self-help center hours
    holiday_closures = Column(JSONB, default=[])  # List of closure dates

    # Self-help center
    has_self_help_center = Column(Boolean, default=False)
    self_help_services = Column(JSONB, default=[])  # Services offered
    self_help_appointment_required = Column(Boolean, default=False)
    self_help_appointment_url = Column(String(500))

    # Filing information
    e_filing_available = Column(Boolean, default=False)
    e_filing_url = Column(String(500))
    e_filing_instructions = Column(Text)

    # What to bring
    # Format: [{"item": "Photo ID", "required": true, "notes": "..."}]
    what_to_bring = Column(JSONB, default=[])

    # Dress code and prohibited items
    dress_code = Column(Text)
    prohibited_items = Column(JSONB, default=[])

    # Parking
    parking_info = Column(Text)
    parking_cost = Column(String(100))

    # Accessibility
    wheelchair_accessible = Column(Boolean, default=True)
    accessibility_notes = Column(Text)

    # Remote hearing information
    remote_hearings_available = Column(Boolean, default=False)
    remote_hearing_platform = Column(String(100))
    remote_hearing_instructions = Column(Text)

    # Map
    latitude = Column(Float)
    longitude = Column(Float)
    directions_notes = Column(Text)

    # Status
    is_active = Column(Boolean, default=True, nullable=False)

    # Audit (SET NULL: preserve court location creation history)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    created_by_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )

    # Relationships
    created_by = relationship("User", foreign_keys=[created_by_id])


# ============================================================================
# Form Completion Sessions
# ============================================================================

class FormCompletionSession(Base):
    """Tracks a patron's form completion session for anonymous statistics."""
    __tablename__ = "form_completion_sessions"

    id = Column(Integer, primary_key=True, index=True)

    # Session identification (UUID for anonymous tracking)
    session_token = Column(String(64), nullable=False, unique=True, index=True)

    # Optional patron link (NULL for anonymous)
    patron_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True, index=True
    )

    # Form being completed
    form_id = Column(
        Integer, ForeignKey("legal_forms.id", ondelete="SET NULL"),
        nullable=True
    )
    packet_id = Column(
        Integer, ForeignKey("legal_form_packets.id", ondelete="SET NULL"),
        nullable=True
    )

    # Mode
    anonymous_mode = Column(Boolean, default=True, nullable=False)

    # Timing
    started_at = Column(DateTime(timezone=True), server_default=func.now())
    last_activity_at = Column(DateTime(timezone=True), server_default=func.now())
    completed_at = Column(DateTime(timezone=True))

    # Status
    status = Column(
        SQLEnum(FormCompletionStatus, name="formcompletionstatus", create_type=False),
        default=FormCompletionStatus.in_progress,
        nullable=False
    )

    # Progress tracking (non-personal)
    current_step = Column(Integer, default=1)
    total_steps = Column(Integer)

    # Device info (for accessibility tracking)
    device_type = Column(String(50))  # desktop, mobile, tablet

    # Help requested
    help_requested = Column(Boolean, default=False)
    help_type = Column(String(100))  # in_person, chat, phone

    # Relationships
    patron = relationship("User")
    form = relationship("LegalForm")
    packet = relationship("LegalFormPacket")

    __table_args__ = (
        Index("ix_form_completion_form_status", "form_id", "status"),
    )


# ============================================================================
# Form Finder Wizard
# ============================================================================

class FormFinderWizardSession(Base):
    """Tracks progress through the form finder wizard."""
    __tablename__ = "form_finder_wizard_sessions"

    id = Column(Integer, primary_key=True, index=True)

    # Session identification
    session_token = Column(String(64), nullable=False, unique=True, index=True)

    # Optional patron link
    patron_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )

    # Status
    status = Column(
        SQLEnum(WizardSessionStatus, name="wizardsessionstatus", create_type=False),
        default=WizardSessionStatus.in_progress,
        nullable=False
    )

    # Progress
    current_step = Column(String(100))

    # Answers given (stored as JSON for flexibility)
    # Format: {"question_slug": "answer_value", ...}
    answers = Column(JSONB, default={})

    # Results (if completed)
    recommended_form_ids = Column(JSONB, default=[])
    recommended_packet_ids = Column(JSONB, default=[])
    recommended_guide_ids = Column(JSONB, default=[])

    # Jurisdiction determined
    jurisdiction_state = Column(String(50))
    jurisdiction_county = Column(String(100))
    court_type_determined = Column(String(50))

    # Timing
    started_at = Column(DateTime(timezone=True), server_default=func.now())
    completed_at = Column(DateTime(timezone=True))

    # "I'm not sure" tracking
    referred_to_help = Column(Boolean, default=False)
    referral_reason = Column(Text)

    # Audit - auto-delete after period for privacy
    expires_at = Column(DateTime(timezone=True))

    # Relationships
    patron = relationship("User")


class FormFinderQuestion(Base):
    """Questions for the form finder wizard."""
    __tablename__ = "form_finder_questions"

    id = Column(Integer, primary_key=True, index=True)

    # Question identification
    slug = Column(String(100), nullable=False, unique=True, index=True)

    # Question text (plain language)
    question_text = Column(Text, nullable=False)
    help_text = Column(Text)  # Additional explanation

    # Question type
    question_type = Column(String(50), nullable=False)  # single, multiple, text, county_select, etc.

    # Options for choice questions
    # Format: [{"value": "divorce", "label": "Divorce or separation", "next_question": "has_children"}]
    options = Column(JSONB, default=[])

    # Branching logic
    # Format: {"answer_value": "next_question_slug", "default": "fallback_question_slug"}
    branching = Column(JSONB, default={})

    # Validation
    required = Column(Boolean, default=True)
    validation_rules = Column(JSONB, default={})

    # Display
    display_order = Column(Integer, default=0)
    category = Column(String(100))  # Group questions by category

    # Status
    is_active = Column(Boolean, default=True, nullable=False)

    # Audit
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


class FormFinderRule(Base):
    """Rules for recommending forms based on wizard answers."""
    __tablename__ = "form_finder_rules"

    id = Column(Integer, primary_key=True, index=True)

    # Rule name for management
    name = Column(String(200), nullable=False)
    description = Column(Text)

    # Conditions (all must match)
    # Format: [{"question_slug": "...", "operator": "equals", "value": "..."}]
    conditions = Column(JSONB, nullable=False, default=[])

    # Results when conditions match
    form_ids = Column(JSONB, default=[])
    packet_ids = Column(JSONB, default=[])
    guide_ids = Column(JSONB, default=[])

    # Priority (higher = checked first)
    priority = Column(Integer, default=0)

    # Status
    is_active = Column(Boolean, default=True, nullable=False)

    # Audit
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


# ============================================================================
# Legal Glossary
# ============================================================================

class LegalGlossaryTerm(Base):
    """Legal term with plain language definitions."""
    __tablename__ = "legal_glossary_terms"

    id = Column(Integer, primary_key=True, index=True)

    # Term
    term = Column(String(200), nullable=False, index=True)
    slug = Column(String(200), nullable=False, unique=True, index=True)

    # Definitions at different levels
    definition_simple = Column(Text)  # "Explain like I'm 5"
    definition_standard = Column(Text, nullable=False)  # Main definition
    definition_legal = Column(Text)  # Technical legal definition

    # Pronunciation
    pronunciation = Column(String(200))
    pronunciation_audio_url = Column(String(500))

    # Related terms
    related_term_slugs = Column(ARRAY(String), default=[])
    see_also = Column(ARRAY(String), default=[])  # Other terms to look up

    # Context
    usage_example = Column(Text)  # Example sentence using the term
    context_notes = Column(Text)  # When this term is typically used

    # Translations
    # Format: {"es": "Spanish term", "zh": "Chinese term"}
    translations = Column(JSONB, default={})
    # Format: {"es": "Spanish definition", ...}
    translated_definitions = Column(JSONB, default={})

    # Related topics
    topic_ids = Column(JSONB, default=[])

    # Status
    is_active = Column(Boolean, default=True, nullable=False)

    # Statistics
    view_count = Column(Integer, default=0)

    # Audit
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


# ============================================================================
# Deadline Calculator
# ============================================================================

class DeadlineRule(Base):
    """Rules for calculating legal deadlines."""
    __tablename__ = "deadline_rules"

    id = Column(Integer, primary_key=True, index=True)

    # Rule identification
    name = Column(String(200), nullable=False)
    slug = Column(String(100), nullable=False, unique=True, index=True)
    description = Column(Text)

    # Deadline type
    deadline_type = Column(
        SQLEnum(DeadlineType, name="deadlinetype", create_type=False),
        nullable=False
    )

    # Related topic
    topic_id = Column(
        Integer, ForeignKey("legal_topics.id", ondelete="SET NULL"),
        nullable=True
    )

    # Jurisdiction
    jurisdiction = Column(String(100))
    court_type = Column(String(50))

    # Calculation rules
    days = Column(Integer, nullable=False)  # Number of days
    use_business_days = Column(Boolean, default=False)  # Business vs calendar days
    exclude_holidays = Column(Boolean, default=True)

    # Starting point
    start_event = Column(String(200))  # e.g., "Date of service", "Filing date"

    # Extensions and exceptions
    extension_rules = Column(JSONB, default=[])  # Conditions for extensions
    exception_notes = Column(Text)

    # Citation
    legal_citation = Column(Text)  # Code section reference

    # Warning thresholds (days before deadline)
    warning_days = Column(JSONB, default=[7, 3, 1])

    # Status
    is_active = Column(Boolean, default=True, nullable=False)

    # Audit
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    topic = relationship("LegalTopic")


class DeadlineCalculation(Base):
    """Stored deadline calculation for patron reference."""
    __tablename__ = "deadline_calculations"

    id = Column(Integer, primary_key=True)

    # Session/patron (anonymous possible)
    session_token = Column(String(64), index=True)
    patron_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )

    # Rule used
    rule_id = Column(
        Integer, ForeignKey("deadline_rules.id", ondelete="SET NULL"),
        nullable=True
    )

    # Calculation inputs
    start_date = Column(Date, nullable=False)

    # Calculated deadline
    deadline_date = Column(Date, nullable=False)

    # Reminders
    reminder_email = Column(String(255))
    reminder_phone = Column(String(30))
    reminders_enabled = Column(Boolean, default=False)
    reminder_sent_dates = Column(JSONB, default=[])

    # Calendar integration
    calendar_event_id = Column(String(200))  # External calendar ID

    # Notes
    user_notes = Column(Text)

    # Expiry
    expires_at = Column(DateTime(timezone=True))

    # Audit
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    patron = relationship("User")
    rule = relationship("DeadlineRule")


# ============================================================================
# Know Your Rights
# ============================================================================

class KnowYourRightsGuide(Base):
    """Know Your Rights guides for specific situations."""
    __tablename__ = "know_your_rights_guides"

    id = Column(Integer, primary_key=True, index=True)

    # Guide identification
    title = Column(String(300), nullable=False)
    slug = Column(String(150), nullable=False, unique=True, index=True)

    # Situation/context
    situation = Column(String(200), nullable=False)  # e.g., "police_encounter", "ice_encounter"

    # Content
    summary = Column(Text)
    content = Column(Text, nullable=False)  # Main content (markdown)

    # Key points/rights
    # Format: [{"right": "You have the right to...", "explanation": "..."}]
    key_rights = Column(JSONB, default=[])

    # Do's and Don'ts
    # Format: [{"do": "Stay calm", "why": "..."}]
    dos = Column(JSONB, default=[])
    # Format: [{"dont": "Don't resist", "why": "..."}]
    donts = Column(JSONB, default=[])

    # Scripts - what to say
    # Format: [{"situation": "If asked...", "script": "You can say..."}]
    scripts = Column(JSONB, default=[])

    # When to stay silent
    when_silent = Column(Text)

    # How to document
    documentation_tips = Column(JSONB, default=[])

    # Emergency contacts specific to this situation
    emergency_contacts = Column(JSONB, default=[])

    # Printable wallet card
    wallet_card_content = Column(Text)  # Condensed version
    wallet_card_pdf_url = Column(String(500))

    # Video
    video_url = Column(String(500))
    video_transcript = Column(Text)

    # Languages
    languages_available = Column(ARRAY(String), default=["English"])

    # Sensitive content warning
    is_sensitive = Column(Boolean, default=False)
    sensitivity_warning = Column(Text)

    # Status
    is_published = Column(Boolean, default=False)

    # Statistics
    view_count = Column(Integer, default=0)
    download_count = Column(Integer, default=0)

    # Audit
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    last_reviewed_at = Column(DateTime(timezone=True))


# ============================================================================
# Emergency Resources
# ============================================================================

class EmergencyResource(Base):
    """Emergency legal resources and hotlines."""
    __tablename__ = "emergency_resources"

    id = Column(Integer, primary_key=True, index=True)

    # Resource identification
    name = Column(String(300), nullable=False)

    # Type
    resource_type = Column(
        SQLEnum(EmergencyResourceType, name="emergencyresourcetype", create_type=False),
        nullable=False
    )

    # Related situation/topic
    situation = Column(String(100))  # domestic_violence, immigration, etc.
    topic_id = Column(
        Integer, ForeignKey("legal_topics.id", ondelete="SET NULL"),
        nullable=True
    )

    # Contact
    phone = Column(String(30))
    phone_toll_free = Column(String(30))
    text_number = Column(String(30))
    website = Column(String(500))

    # Description
    description = Column(Text)
    when_to_call = Column(Text)

    # Hours
    is_24_7 = Column(Boolean, default=False)
    hours_description = Column(Text)

    # Languages
    languages_available = Column(ARRAY(String), default=["English"])

    # Display
    display_order = Column(Integer, default=0)
    is_featured = Column(Boolean, default=False)

    # Status
    is_active = Column(Boolean, default=True, nullable=False)

    # Audit
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    topic = relationship("LegalTopic")


# ============================================================================
# Fee Waiver Calculator
# ============================================================================

class FeeWaiverEligibility(Base):
    """Fee waiver eligibility rules by jurisdiction."""
    __tablename__ = "fee_waiver_eligibility"

    id = Column(Integer, primary_key=True)

    # Jurisdiction
    jurisdiction = Column(String(100), nullable=False, index=True)
    court_type = Column(String(50))

    # Income thresholds
    # Format: [{"household_size": 1, "annual_income": 18075}, ...]
    income_thresholds = Column(JSONB, nullable=False, default=[])

    # Percentage of federal poverty level
    fpl_percentage = Column(Integer)  # e.g., 125, 200

    # Automatic eligibility criteria
    # Format: [{"criteria": "Receiving CalWORKs", "documentation": "..."}]
    automatic_eligibility = Column(JSONB, default=[])

    # Required documentation
    required_documentation = Column(JSONB, default=[])

    # Fee waiver form
    form_id = Column(
        Integer, ForeignKey("legal_forms.id", ondelete="SET NULL"),
        nullable=True
    )

    # Partial waiver info
    partial_waiver_available = Column(Boolean, default=False)
    partial_waiver_notes = Column(Text)

    # Payment plan info
    payment_plan_available = Column(Boolean, default=False)
    payment_plan_notes = Column(Text)

    # What to do if denied
    denial_appeal_process = Column(Text)

    # Status
    is_active = Column(Boolean, default=True, nullable=False)

    # Audit
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    form = relationship("LegalForm")


# ============================================================================
# Expungement/Record Clearing
# ============================================================================

class ExpungementEligibility(Base):
    """Expungement eligibility rules by offense type."""
    __tablename__ = "expungement_eligibility"

    id = Column(Integer, primary_key=True)

    # Jurisdiction
    jurisdiction = Column(String(100), nullable=False, index=True)

    # Offense classification
    offense_category = Column(String(100), nullable=False)  # felony, misdemeanor, infraction
    offense_type = Column(String(200))  # More specific type

    # Eligibility
    is_eligible = Column(Boolean, nullable=False)
    eligibility_notes = Column(Text)

    # Waiting period
    waiting_period_years = Column(Float)  # Years after completion
    waiting_period_from = Column(String(100))  # "conviction", "completion of sentence"

    # Requirements
    requirements = Column(JSONB, default=[])  # List of requirements

    # Exceptions/exclusions
    exclusions = Column(JSONB, default=[])  # Cases where not eligible

    # Related forms
    form_ids = Column(JSONB, default=[])

    # Process description
    process_description = Column(Text)
    estimated_timeline = Column(String(200))
    estimated_cost = Column(Float)

    # Status
    is_active = Column(Boolean, default=True, nullable=False)

    # Audit
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


# ============================================================================
# Content Feedback
# ============================================================================

class LegalContentFeedback(Base):
    """Feedback on legal content pages."""
    __tablename__ = "legal_content_feedback"

    id = Column(Integer, primary_key=True, index=True)

    # What content
    content_type = Column(String(50), nullable=False)  # form, guide, topic, etc.
    content_id = Column(Integer, nullable=False)
    page_url = Column(String(500))

    # Feedback type
    feedback_type = Column(
        SQLEnum(FeedbackType, name="feedbacktype", create_type=False),
        nullable=False
    )

    # Was it helpful?
    was_helpful = Column(Boolean)

    # Detailed feedback
    comments = Column(Text)
    what_looking_for = Column(Text)  # If not found

    # Suggested content/changes
    suggestion = Column(Text)

    # Contact for follow-up (optional)
    email = Column(String(255))

    # Session info (anonymous)
    session_token = Column(String(64))

    # Staff response (SET NULL: preserve feedback review history)
    staff_reviewed = Column(Boolean, default=False)
    staff_notes = Column(Text)
    staff_reviewed_by_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )
    staff_reviewed_at = Column(DateTime(timezone=True))

    # Action taken
    action_taken = Column(Text)
    resolved = Column(Boolean, default=False)

    # Audit
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    staff_reviewed_by = relationship("User")

    __table_args__ = (
        Index("ix_legal_feedback_content", "content_type", "content_id"),
        Index("ix_legal_feedback_type_resolved", "feedback_type", "resolved"),
    )


# ============================================================================
# Content Management
# ============================================================================

class LegalContentAuditLog(Base):
    """Audit log for legal content changes."""
    __tablename__ = "legal_content_audit_logs"

    id = Column(Integer, primary_key=True, index=True)

    # What content
    content_type = Column(String(50), nullable=False)
    content_id = Column(Integer, nullable=False)

    # What action
    action = Column(String(50), nullable=False)  # create, update, publish, archive

    # Changes
    changes = Column(JSONB)  # Before/after values
    change_summary = Column(Text)

    # Who (SET NULL: preserve audit log history)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )

    # When
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    user = relationship("User")

    __table_args__ = (
        Index("ix_legal_audit_content", "content_type", "content_id"),
    )


class LegalFormLinkCheck(Base):
    """Track form link validity checks."""
    __tablename__ = "legal_form_link_checks"

    id = Column(Integer, primary_key=True, index=True)

    form_id = Column(
        Integer, ForeignKey("legal_forms.id", ondelete="CASCADE"),
        nullable=False
    )

    # Which link
    link_type = Column(String(50), nullable=False)  # form_url, instructions_url, example_url
    url = Column(String(500), nullable=False)

    # Check result
    is_valid = Column(Boolean, nullable=False)
    http_status = Column(Integer)
    error_message = Column(Text)

    # Timing
    checked_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    form = relationship("LegalForm")


# ============================================================================
# Usage Statistics (Anonymized)
# ============================================================================

class LegalResourceStatistics(Base):
    """Anonymized usage statistics for legal resources."""
    __tablename__ = "legal_resource_statistics"

    id = Column(Integer, primary_key=True, index=True)

    # Time period
    period_date = Column(Date, nullable=False)
    period_type = Column(String(20), nullable=False)  # daily, weekly, monthly

    # Resource
    resource_type = Column(String(50), nullable=False)
    resource_id = Column(Integer)

    # Metrics
    view_count = Column(Integer, default=0)
    download_count = Column(Integer, default=0)
    search_count = Column(Integer, default=0)
    helpful_count = Column(Integer, default=0)
    not_helpful_count = Column(Integer, default=0)

    # Unique sessions (anonymous count)
    unique_sessions = Column(Integer, default=0)

    # Created automatically
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        UniqueConstraint(
            "period_date", "period_type", "resource_type", "resource_id",
            name="uq_legal_stats_period_resource"
        ),
        Index("ix_legal_stats_period", "period_date", "period_type"),
    )


class LegalSearchLog(Base):
    """Anonymized search log for improving content."""
    __tablename__ = "legal_search_logs"

    id = Column(Integer, primary_key=True, index=True)

    # Search query (sanitized)
    query = Column(String(500), nullable=False)
    query_normalized = Column(String(500))  # Lowercase, trimmed

    # Results
    result_count = Column(Integer, default=0)
    result_clicked = Column(Boolean, default=False)

    # Search context
    search_type = Column(String(50))  # forms, guides, glossary, all
    filters_used = Column(JSONB, default={})

    # Timing
    searched_at = Column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        Index("ix_legal_search_query_date", "query_normalized", "searched_at"),
    )


# ============================================================================
# Staff Training Guidelines
# ============================================================================

class LegalStaffGuideline(Base):
    """Guidelines for staff on legal resource boundaries."""
    __tablename__ = "legal_staff_guidelines"

    id = Column(Integer, primary_key=True, index=True)

    # Guideline identification
    title = Column(String(300), nullable=False)
    slug = Column(String(150), nullable=False, unique=True, index=True)

    # Category
    category = Column(String(100), nullable=False)  # boundaries, scripts, referrals, etc.

    # Content
    content = Column(Text, nullable=False)

    # Examples of what staff CAN do
    can_do_examples = Column(JSONB, default=[])

    # Examples of what staff CANNOT do
    cannot_do_examples = Column(JSONB, default=[])

    # Scripts for common questions
    scripts = Column(JSONB, default=[])

    # Referral decision tree (JSON structure)
    referral_tree = Column(JSONB)

    # Related topics
    topic_ids = Column(JSONB, default=[])

    # Status
    is_active = Column(Boolean, default=True, nullable=False)

    # Audit
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


# ============================================================================
# Library Integration
# ============================================================================

class LegalCatalogLink(Base):
    """Links between legal topics/guides and library catalog items."""
    __tablename__ = "legal_catalog_links"

    id = Column(Integer, primary_key=True, index=True)

    # Legal resource
    topic_id = Column(
        Integer, ForeignKey("legal_topics.id", ondelete="CASCADE"),
        nullable=True
    )
    guide_id = Column(
        Integer, ForeignKey("legal_guides.id", ondelete="CASCADE"),
        nullable=True
    )

    # Catalog item
    catalog_item_id = Column(
        Integer, ForeignKey("catalog_items.id", ondelete="CASCADE"),
        nullable=False
    )

    # Relevance/display
    relevance_score = Column(Float, default=1.0)
    display_order = Column(Integer, default=0)

    # Status
    is_active = Column(Boolean, default=True)

    # Audit
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    topic = relationship("LegalTopic")
    guide = relationship("LegalGuide")
    catalog_item = relationship("CatalogItem")

    __table_args__ = (
        Index("ix_legal_catalog_topic", "topic_id"),
        Index("ix_legal_catalog_guide", "guide_id"),
    )


# ============================================================================
# Scenario-Based Collections (Phase 1 Expansion)
# ============================================================================

class LegalCollection(Base):
    """Scenario-based curated journey bundles for legal self-help.

    Collections combine related forms, guides, clinics, and providers
    into a guided path for specific legal situations (e.g., "Facing Eviction").
    """
    __tablename__ = "legal_collections"

    id = Column(Integer, primary_key=True, index=True)

    # Collection identification
    title = Column(String(300), nullable=False, index=True)
    slug = Column(String(150), nullable=False, unique=True, index=True)
    description = Column(Text, nullable=False)

    # Situation categorization
    situation = Column(String(100), nullable=False, index=True)  # "eviction", "immigration", etc.

    # Resource relationships (stored as JSONB arrays of IDs)
    guide_ids = Column(JSONB, default=list)
    form_ids = Column(JSONB, default=list)
    clinic_ids = Column(JSONB, default=list)
    provider_ids = Column(JSONB, default=list)
    glossary_term_ids = Column(JSONB, default=list)

    # Journey metadata
    estimated_time_minutes = Column(Integer)
    complexity_level = Column(String(50))  # "beginner", "intermediate", "advanced"
    success_outcomes = Column(JSONB, default=list)  # What user should accomplish
    reading_level = Column(String(50), default="college")  # Reading level of content

    # Cost information (Librarian recommendation - Priority 1)
    estimated_cost_min = Column(Integer, default=0)  # Min cost in dollars
    estimated_cost_max = Column(Integer)  # Max cost in dollars (null = no cost)
    cost_description = Column(String(255))  # e.g., "Court filing fee only"
    fee_waiver_available = Column(Boolean, default=True)  # Can costs be waived?

    # Content fields
    step_by_step_summary = Column(JSONB, default=list)  # Array of step summaries
    icon = Column(String(50))  # Icon identifier (e.g., "home", "briefcase")
    color_code = Column(String(20))  # CSS color class

    # Accessibility
    available_languages = Column(JSONB, default=list)

    # Statistics
    view_count = Column(Integer, default=0)
    click_through_count = Column(Integer, default=0)
    completion_count = Column(Integer, default=0)
    helpful_count = Column(Integer, default=0)
    unhelpful_count = Column(Integer, default=0)

    # Resource details (Librarian recommendation - Priority 1)
    resource_details = Column(JSONB, default=list)  # Detailed list of what's inside

    # Trust & maintenance (Librarian recommendation - Priority 1)
    last_reviewed_date = Column(DateTime(timezone=True))  # When content was last verified

    # Status & publishing
    is_published = Column(Boolean, default=False, nullable=False)
    is_featured = Column(Boolean, default=False, nullable=False)
    display_order = Column(Integer, default=0)

    # Audit
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)

    __table_args__ = (
        Index("ix_legal_collection_situation", "situation"),
        Index("ix_legal_collection_featured", "is_featured", "display_order"),
        Index("ix_legal_collection_published", "is_published"),
    )
