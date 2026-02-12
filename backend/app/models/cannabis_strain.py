"""
Cannabis Strain Information and Education Resource Models.

This module provides models for a comprehensive cannabis information resource
operating in a legal jurisdiction. It emphasizes education, harm reduction,
and responsible use while maintaining strict age verification and privacy controls.

LEGAL DISCLAIMER: This library provides educational information only.
It does not sell, distribute, or facilitate the acquisition of cannabis products.
All patrons must verify they are of legal age (21+) before accessing strain information.
"""

from datetime import date
from enum import Enum

from sqlalchemy import (
    Boolean, CheckConstraint, Column, Date, DateTime, Float, ForeignKey,
    Integer, String, Text, UniqueConstraint
)
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


# ============================================================================
# ENUMS
# ============================================================================


class StrainType(str, Enum):
    """Cannabis strain types based on dominant characteristics."""
    INDICA = "indica"
    SATIVA = "sativa"
    HYBRID = "hybrid"
    HYBRID_INDICA = "hybrid_indica"  # Indica-dominant hybrid
    HYBRID_SATIVA = "hybrid_sativa"  # Sativa-dominant hybrid


class GrowDifficulty(str, Enum):
    """Difficulty level for cultivating the strain."""
    EASY = "easy"
    MODERATE = "moderate"
    DIFFICULT = "difficult"
    EXPERT = "expert"


class EducationResourceType(str, Enum):
    """Types of educational content."""
    ARTICLE = "article"
    VIDEO = "video"
    GUIDE = "guide"
    INFOGRAPHIC = "infographic"
    FAQ = "faq"
    RESEARCH_SUMMARY = "research_summary"


class EducationTopic(str, Enum):
    """Categories of educational content."""
    CANNABIS_101 = "cannabis_101"
    CONSUMPTION_METHODS = "consumption_methods"
    DOSING_GUIDELINES = "dosing_guidelines"
    HARM_REDUCTION = "harm_reduction"
    DRUG_INTERACTIONS = "drug_interactions"
    RESPONSIBLE_USE = "responsible_use"
    IMPAIRMENT_LAWS = "impairment_laws"
    STORAGE_SAFETY = "storage_safety"
    MEDICAL_CANNABIS = "medical_cannabis"
    LEGAL_INFORMATION = "legal_information"
    YOUTH_EDUCATION = "youth_education"
    RESEARCH_UPDATES = "research_updates"
    TERPENE_EDUCATION = "terpene_education"
    CULTIVATION = "cultivation"


class ConsumptionMethod(str, Enum):
    """Methods of cannabis consumption."""
    FLOWER = "flower"
    EDIBLES = "edibles"
    TINCTURES = "tinctures"
    TOPICALS = "topicals"
    VAPORIZER = "vaporizer"
    CONCENTRATES = "concentrates"
    CAPSULES = "capsules"
    BEVERAGES = "beverages"


class StrainEffect(str, Enum):
    """Common effects associated with cannabis strains."""
    RELAXING = "relaxing"
    ENERGIZING = "energizing"
    CREATIVE = "creative"
    EUPHORIC = "euphoric"
    FOCUSED = "focused"
    SLEEPY = "sleepy"
    HUNGRY = "hungry"
    UPLIFTED = "uplifted"
    CALM = "calm"
    TALKATIVE = "talkative"
    GIGGLY = "giggly"
    AROUSED = "aroused"


class MedicalUse(str, Enum):
    """Common medical uses for cannabis."""
    ANXIETY = "anxiety"
    PAIN = "pain"
    INSOMNIA = "insomnia"
    APPETITE = "appetite"
    DEPRESSION = "depression"
    NAUSEA = "nausea"
    INFLAMMATION = "inflammation"
    MUSCLE_SPASMS = "muscle_spasms"
    PTSD = "ptsd"
    SEIZURES = "seizures"
    MIGRAINES = "migraines"
    ARTHRITIS = "arthritis"


class FlavorProfile(str, Enum):
    """Common flavor profiles for cannabis strains."""
    EARTHY = "earthy"
    CITRUS = "citrus"
    BERRY = "berry"
    PINE = "pine"
    DIESEL = "diesel"
    SWEET = "sweet"
    SKUNKY = "skunky"
    FLORAL = "floral"
    SPICY = "spicy"
    HERBAL = "herbal"
    TROPICAL = "tropical"
    CHEESE = "cheese"
    GRAPE = "grape"
    MINT = "mint"
    LAVENDER = "lavender"


class ReviewStatus(str, Enum):
    """Status of user-submitted content."""
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    FLAGGED = "flagged"


class DiscussionCategory(str, Enum):
    """Categories for community discussions."""
    GENERAL = "general"
    MEDICAL_EXPERIENCES = "medical_experiences"
    STRAIN_REVIEWS = "strain_reviews"
    CULTIVATION = "cultivation"
    COOKING_EDIBLES = "cooking_edibles"
    POLICY_DISCUSSION = "policy_discussion"
    SUPPORT = "support"


class EventType(str, Enum):
    """Types of cannabis-related events."""
    EDUCATIONAL = "educational"
    BOOK_CLUB = "book_club"
    HEALTHCARE_WORKSHOP = "healthcare_workshop"
    DISPENSARY_INFO = "dispensary_info"
    POLICY_FORUM = "policy_forum"
    SUPPORT_GROUP = "support_group"


# ============================================================================
# CORE STRAIN MODELS
# ============================================================================


class CannabisStrain(Base):
    """
    Core cannabis strain information.

    Contains comprehensive data about a cannabis strain including
    genetics, effects, medical uses, and cultivation information.
    Access requires age verification (21+).
    """

    __tablename__ = "cannabis_strains"

    id = Column(Integer, primary_key=True, index=True)

    # Basic identification
    name = Column(String(200), nullable=False, index=True)
    alternate_names = Column(JSONB, default=[])  # List of other names
    slug = Column(String(200), nullable=False, index=True)

    # Classification
    strain_type = Column(
        SQLEnum(StrainType, name="straintype", create_type=False),
        nullable=False,
        index=True
    )

    # Cannabinoid content (percentages)
    thc_min = Column(Float, nullable=True)  # Minimum THC percentage
    thc_max = Column(Float, nullable=True)  # Maximum THC percentage
    cbd_min = Column(Float, nullable=True)  # Minimum CBD percentage
    cbd_max = Column(Float, nullable=True)  # Maximum CBD percentage
    cbg_percentage = Column(Float, nullable=True)  # CBG content
    cbn_percentage = Column(Float, nullable=True)  # CBN content

    # Descriptions
    description = Column(Text, nullable=True)
    short_description = Column(String(500), nullable=True)
    medical_disclaimer = Column(Text, default="This information is for educational purposes only. Consult a healthcare provider for medical advice.")

    # Genetics/lineage
    parent_strain_1_id = Column(Integer, ForeignKey("cannabis_strains.id", ondelete="SET NULL"), nullable=True, index=True)
    parent_strain_2_id = Column(Integer, ForeignKey("cannabis_strains.id", ondelete="SET NULL"), nullable=True, index=True)
    breeder = Column(String(200), nullable=True)
    origin = Column(String(200), nullable=True)
    genetics_description = Column(Text, nullable=True)

    # Cultivation information (where legal)
    grow_difficulty = Column(
        SQLEnum(GrowDifficulty, name="growdifficulty", create_type=False),
        nullable=True
    )
    flowering_time_min = Column(Integer, nullable=True)  # Days
    flowering_time_max = Column(Integer, nullable=True)  # Days
    yield_indoor = Column(String(100), nullable=True)  # e.g., "400-500g/m²"
    yield_outdoor = Column(String(100), nullable=True)
    plant_height = Column(String(100), nullable=True)
    cultivation_notes = Column(Text, nullable=True)

    # Effects (stored as JSONB arrays of enum values)
    effects = Column(JSONB, default=[])  # List of StrainEffect values
    medical_uses = Column(JSONB, default=[])  # List of MedicalUse values
    flavor_profiles = Column(JSONB, default=[])  # List of FlavorProfile values
    negative_effects = Column(JSONB, default=[])  # e.g., ["dry_mouth", "dry_eyes", "paranoia"]

    # External references
    leafly_url = Column(String(500), nullable=True)
    wikileaf_url = Column(String(500), nullable=True)
    external_id = Column(String(100), nullable=True, index=True)  # ID from external API

    # Community data (aggregated from reviews)
    average_rating = Column(Float, nullable=True)
    review_count = Column(Integer, default=0)

    # Images
    image_url = Column(String(500), nullable=True)
    thumbnail_url = Column(String(500), nullable=True)

    # Metadata
    is_verified = Column(Boolean, default=False)  # Staff-verified information
    is_published = Column(Boolean, default=True)
    created_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    verified_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    verified_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    parent_strain_1 = relationship(
        "CannabisStrain",
        foreign_keys=[parent_strain_1_id],
        remote_side="CannabisStrain.id",
        backref="children_as_parent_1"
    )
    parent_strain_2 = relationship(
        "CannabisStrain",
        foreign_keys=[parent_strain_2_id],
        remote_side="CannabisStrain.id",
        backref="children_as_parent_2"
    )
    terpene_profiles = relationship(
        "TerpeneProfile",
        back_populates="strain",
        cascade="all, delete-orphan"
    )
    reviews = relationship(
        "StrainReview",
        back_populates="strain",
        cascade="all, delete-orphan"
    )
    journal_entries = relationship(
        "StrainJournalEntry",
        back_populates="strain",
        cascade="all, delete-orphan"
    )
    dispensary_links = relationship(
        "DispensaryStrainLink",
        back_populates="strain",
        cascade="all, delete-orphan"
    )
    catalog_links = relationship(
        "CannabisLibraryCatalogLink",
        back_populates="strain",
        cascade="all, delete-orphan"
    )

    __table_args__ = (
        UniqueConstraint("slug", name="uq_cannabis_strains_slug"),
        CheckConstraint("thc_min IS NULL OR thc_min >= 0", name="check_thc_min_positive"),
        CheckConstraint("thc_max IS NULL OR thc_max <= 100", name="check_thc_max_valid"),
        CheckConstraint("cbd_min IS NULL OR cbd_min >= 0", name="check_cbd_min_positive"),
        CheckConstraint("cbd_max IS NULL OR cbd_max <= 100", name="check_cbd_max_valid"),
        CheckConstraint("average_rating IS NULL OR (average_rating >= 1 AND average_rating <= 5)", name="check_rating_range"),
    )


class TerpeneProfile(Base):
    """
    Terpene composition for a cannabis strain.

    Terpenes are aromatic compounds that contribute to strain effects and flavors.
    This model stores the terpene breakdown for educational purposes.
    """

    __tablename__ = "terpene_profiles"

    id = Column(Integer, primary_key=True, index=True)
    strain_id = Column(
        Integer,
        ForeignKey("cannabis_strains.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    # Terpene information
    terpene_name = Column(String(100), nullable=False, index=True)
    percentage = Column(Float, nullable=True)  # Percentage of total terpene content
    is_dominant = Column(Boolean, default=False)  # Is this a dominant terpene?

    # Educational information about this terpene
    effects = Column(JSONB, default=[])  # Effects associated with this terpene
    aroma = Column(String(200), nullable=True)  # Aroma description
    also_found_in = Column(JSONB, default=[])  # Other plants containing this terpene
    potential_benefits = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    strain = relationship("CannabisStrain", back_populates="terpene_profiles")

    __table_args__ = (
        UniqueConstraint("strain_id", "terpene_name", name="uq_strain_terpene"),
        CheckConstraint("percentage IS NULL OR (percentage >= 0 AND percentage <= 100)", name="check_percentage_valid"),
    )


class TerpeneEducation(Base):
    """
    Educational content about individual terpenes.

    Provides detailed information about each terpene for patron education.
    """

    __tablename__ = "terpene_education"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False, index=True)
    description = Column(Text, nullable=False)

    # Characteristics
    aroma_description = Column(String(500), nullable=True)
    flavor_notes = Column(JSONB, default=[])
    common_effects = Column(JSONB, default=[])
    potential_benefits = Column(JSONB, default=[])

    # Natural sources (other than cannabis)
    natural_sources = Column(JSONB, default=[])  # e.g., ["mangoes", "hops", "thyme"]

    # Research references
    research_summary = Column(Text, nullable=True)
    pubmed_links = Column(JSONB, default=[])

    # Boiling point (important for vaporization)
    boiling_point_celsius = Column(Float, nullable=True)
    boiling_point_fahrenheit = Column(Float, nullable=True)

    # Images
    molecular_structure_url = Column(String(500), nullable=True)
    image_url = Column(String(500), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    __table_args__ = (
        UniqueConstraint("name", name="uq_terpene_education_name"),
    )


# ============================================================================
# EDUCATIONAL CONTENT MODELS
# ============================================================================


class CannabisEducationResource(Base):
    """
    Educational content about cannabis.

    Includes guides, articles, videos, and research summaries.
    Some content (like legal information) is available to all ages,
    while strain-specific content requires age verification.
    """

    __tablename__ = "cannabis_education_resources"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(300), nullable=False)
    slug = Column(String(300), nullable=False, index=True)

    # Content type and categorization
    resource_type = Column(
        SQLEnum(EducationResourceType, name="educationresourcetype", create_type=False),
        nullable=False,
        index=True
    )
    topic = Column(
        SQLEnum(EducationTopic, name="educationtopic", create_type=False),
        nullable=False,
        index=True
    )
    tags = Column(JSONB, default=[])

    # Content
    content = Column(Text, nullable=False)
    summary = Column(String(500), nullable=True)
    video_url = Column(String(500), nullable=True)
    external_links = Column(JSONB, default=[])

    # Age restriction
    age_verification_required = Column(Boolean, default=True)
    is_youth_appropriate = Column(Boolean, default=False)  # For youth education content

    # Disclaimers
    includes_medical_disclaimer = Column(Boolean, default=True)
    includes_legal_disclaimer = Column(Boolean, default=True)
    custom_disclaimer = Column(Text, nullable=True)

    # Accessibility
    reading_level = Column(String(50), nullable=True)  # e.g., "5th grade", "college"
    audio_version_url = Column(String(500), nullable=True)
    has_print_version = Column(Boolean, default=False)

    # Status
    is_published = Column(Boolean, default=False)
    is_featured = Column(Boolean, default=False)

    # Metadata
    author_name = Column(String(200), nullable=True)
    source_attribution = Column(Text, nullable=True)
    last_reviewed_date = Column(Date, nullable=True)
    created_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Analytics (anonymized)
    view_count = Column(Integer, default=0)

    __table_args__ = (
        UniqueConstraint("slug", name="uq_cannabis_education_resources_slug"),
    )


class MedicalConditionResource(Base):
    """
    Condition-based cannabis information resources.

    Links medical conditions to relevant strains and educational content
    with appropriate disclaimers about consulting healthcare providers.
    """

    __tablename__ = "medical_condition_resources"

    id = Column(Integer, primary_key=True, index=True)
    condition_name = Column(String(200), unique=True, nullable=False, index=True)
    description = Column(Text, nullable=False)

    # Related content
    common_symptoms = Column(JSONB, default=[])
    potentially_helpful_effects = Column(JSONB, default=[])  # Effects that may help
    suggested_strain_types = Column(JSONB, default=[])  # StrainType values
    suggested_terpenes = Column(JSONB, default=[])

    # Consumption guidance
    suggested_consumption_methods = Column(JSONB, default=[])  # ConsumptionMethod values
    dosing_considerations = Column(Text, nullable=True)

    # Research and disclaimers
    research_summary = Column(Text, nullable=True)
    pubmed_links = Column(JSONB, default=[])
    clinical_trial_links = Column(JSONB, default=[])
    disclaimer = Column(
        Text,
        default="This information is for educational purposes only and is not medical advice. "
                "Cannabis affects everyone differently. Always consult with a qualified healthcare "
                "provider before using cannabis for any medical condition."
    )

    # Drug interactions warning
    drug_interaction_warning = Column(Text, nullable=True)
    contraindications = Column(JSONB, default=[])

    # Links
    state_medical_program_url = Column(String(500), nullable=True)
    healthcare_provider_finder_url = Column(String(500), nullable=True)

    is_published = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


class DrugInteractionWarning(Base):
    """
    Cannabis and drug interaction warnings.

    Critical safety information about potential interactions between
    cannabis and common medications.
    """

    __tablename__ = "drug_interaction_warnings"

    id = Column(Integer, primary_key=True, index=True)
    drug_name = Column(String(200), nullable=False, index=True)
    drug_class = Column(String(200), nullable=True)

    # Interaction details
    interaction_severity = Column(String(50), nullable=False)  # "mild", "moderate", "severe"
    interaction_description = Column(Text, nullable=False)
    mechanism = Column(Text, nullable=True)  # How the interaction occurs

    # Guidance
    recommendation = Column(Text, nullable=False)
    consult_pharmacist = Column(Boolean, default=True)
    consult_physician = Column(Boolean, default=True)

    # Research
    research_references = Column(JSONB, default=[])

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


# ============================================================================
# PATRON FEATURES (Age-Verified Only)
# ============================================================================


class PatronAgeVerification(Base):
    """
    Tracks patron age verification for cannabis content access.

    Patrons must acknowledge they are 21+ before accessing strain information.
    This is stored separately for privacy and can be revoked by the patron.
    """

    __tablename__ = "patron_age_verifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True
    )

    # Verification
    verified_at = Column(DateTime(timezone=True), server_default=func.now())
    ip_address = Column(String(45), nullable=True)  # For audit purposes
    user_agent = Column(String(500), nullable=True)

    # Terms acknowledgment
    terms_acknowledged = Column(Boolean, default=True)
    terms_version = Column(String(50), nullable=True)
    privacy_policy_acknowledged = Column(Boolean, default=True)

    # Revocation
    is_active = Column(Boolean, default=True)
    revoked_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    user = relationship("User", backref="cannabis_age_verification")


class StrainJournalEntry(Base):
    """
    Personal strain journal for patrons to track their experiences.

    This is private data that can be deleted at any time by the patron.
    It is never shared or used for analytics without explicit consent.
    """

    __tablename__ = "strain_journal_entries"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    strain_id = Column(
        Integer,
        ForeignKey("cannabis_strains.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    # Experience details
    consumption_date = Column(Date, nullable=False)
    consumption_method = Column(
        SQLEnum(ConsumptionMethod, name="consumptionmethod", create_type=False),
        nullable=True
    )
    dosage = Column(String(100), nullable=True)  # e.g., "2 puffs", "10mg edible"

    # Effects experienced
    effects_experienced = Column(JSONB, default=[])  # StrainEffect values
    intensity_rating = Column(Integer, nullable=True)  # 1-10
    duration_minutes = Column(Integer, nullable=True)

    # Personal notes
    notes = Column(Text, nullable=True)
    would_use_again = Column(Boolean, nullable=True)
    personal_rating = Column(Integer, nullable=True)  # 1-5

    # Medical tracking (optional)
    symptoms_before = Column(JSONB, default=[])
    symptoms_after = Column(JSONB, default=[])
    symptom_relief_rating = Column(Integer, nullable=True)  # 1-5

    # Metadata
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    user = relationship("User", backref="strain_journal_entries")
    strain = relationship("CannabisStrain", back_populates="journal_entries")

    __table_args__ = (
        CheckConstraint("personal_rating IS NULL OR (personal_rating >= 1 AND personal_rating <= 5)", name="check_journal_rating_range"),
        CheckConstraint("intensity_rating IS NULL OR (intensity_rating >= 1 AND intensity_rating <= 10)", name="check_intensity_range"),
    )


class PatronStrainList(Base):
    """
    Patron-created strain lists (favorites, want to try, etc.).

    Allows patrons to organize strains into personal lists.
    """

    __tablename__ = "patron_strain_lists"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    name = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    list_type = Column(String(50), default="custom")  # "favorites", "want_to_try", "custom"
    is_public = Column(Boolean, default=False)  # Can share with community

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    user = relationship("User", backref="strain_lists")
    items = relationship(
        "PatronStrainListItem",
        back_populates="strain_list",
        cascade="all, delete-orphan"
    )


class PatronStrainListItem(Base):
    """Items in a patron's strain list."""

    __tablename__ = "patron_strain_list_items"

    id = Column(Integer, primary_key=True, index=True)
    list_id = Column(
        Integer,
        ForeignKey("patron_strain_lists.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    strain_id = Column(
        Integer,
        ForeignKey("cannabis_strains.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    notes = Column(Text, nullable=True)
    sort_order = Column(Integer, default=0)
    added_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    strain_list = relationship("PatronStrainList", back_populates="items")
    strain = relationship("CannabisStrain")

    __table_args__ = (
        UniqueConstraint("list_id", "strain_id", name="uq_list_strain"),
    )


class PatronTolerancePreferences(Base):
    """
    Patron's personal tolerance and preference settings.

    Private data to help patrons track their own tolerance and preferences.
    """

    __tablename__ = "patron_tolerance_preferences"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True
    )

    # Tolerance
    tolerance_level = Column(String(50), nullable=True)  # "low", "moderate", "high"
    tolerance_notes = Column(Text, nullable=True)

    # Preferences
    preferred_strain_types = Column(JSONB, default=[])
    preferred_effects = Column(JSONB, default=[])
    preferred_consumption_methods = Column(JSONB, default=[])
    preferred_flavors = Column(JSONB, default=[])

    # Sensitivities
    negative_effects_sensitive_to = Column(JSONB, default=[])
    thc_sensitivity = Column(String(50), nullable=True)  # "low", "moderate", "high"
    cbd_preference = Column(String(100), nullable=True)

    # Notes
    medical_goals = Column(Text, nullable=True)
    recreational_preferences = Column(Text, nullable=True)

    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    user = relationship("User", backref="cannabis_preferences")


class ConsumptionLog(Base):
    """
    Private consumption log for patrons.

    Completely private tracking that can be deleted at any time.
    Never used for analytics or shared with anyone.
    """

    __tablename__ = "consumption_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    strain_id = Column(
        Integer,
        ForeignKey("cannabis_strains.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )

    # Consumption details
    consumed_at = Column(DateTime(timezone=True), server_default=func.now())
    consumption_method = Column(
        SQLEnum(ConsumptionMethod, name="consumptionmethod", create_type=False),
        nullable=True
    )
    dosage = Column(String(100), nullable=True)
    product_name = Column(String(200), nullable=True)  # If not a tracked strain

    # Quick notes
    notes = Column(Text, nullable=True)

    # Relationships
    user = relationship("User", backref="consumption_logs")
    strain = relationship("CannabisStrain")


# ============================================================================
# COMMUNITY FEATURES
# ============================================================================


class StrainReview(Base):
    """
    Community strain reviews from patrons.

    Reviews are moderated before publication. Patrons can optionally
    share their experiences to help others make informed decisions.
    """

    __tablename__ = "strain_reviews"

    id = Column(Integer, primary_key=True, index=True)
    strain_id = Column(
        Integer,
        ForeignKey("cannabis_strains.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    # Rating
    rating = Column(Integer, nullable=False)  # 1-5 stars

    # Experience
    effects_experienced = Column(JSONB, default=[])
    medical_benefits = Column(JSONB, default=[])
    consumption_method = Column(
        SQLEnum(ConsumptionMethod, name="consumptionmethod", create_type=False),
        nullable=True
    )

    # Review content
    review_text = Column(Text, nullable=True)
    title = Column(String(200), nullable=True)
    pros = Column(JSONB, default=[])
    cons = Column(JSONB, default=[])

    # Moderation
    status = Column(
        SQLEnum(ReviewStatus, name="reviewstatus", create_type=False),
        default=ReviewStatus.PENDING,
        nullable=False,
        index=True
    )
    moderated_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    moderated_at = Column(DateTime(timezone=True), nullable=True)
    moderation_notes = Column(Text, nullable=True)
    rejection_reason = Column(String(500), nullable=True)

    # Community engagement
    helpful_count = Column(Integer, default=0)
    report_count = Column(Integer, default=0)

    # Edit tracking
    edited_at = Column(DateTime(timezone=True), nullable=True)  # When review was last edited
    edited_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)  # User who made the edit
    edit_count = Column(Integer, default=0)  # Total number of edits

    # Deletion tracking (soft delete)
    is_deleted = Column(Boolean, default=False, index=True)
    deleted_at = Column(DateTime(timezone=True), nullable=True)
    deleted_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    deletion_reason = Column(String(500), nullable=True)

    # Metadata
    is_anonymous = Column(Boolean, default=False)  # Hide username
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    strain = relationship("CannabisStrain", back_populates="reviews")
    user = relationship("User", foreign_keys=[user_id], backref="strain_reviews")
    moderated_by = relationship("User", foreign_keys=[moderated_by_id])
    edited_by = relationship("User", foreign_keys=[edited_by_id])
    deleted_by = relationship("User", foreign_keys=[deleted_by_id])
    helpful_votes = relationship(
        "ReviewHelpfulVote",
        back_populates="review",
        cascade="all, delete-orphan"
    )
    edit_history = relationship(
        "StrainReviewEditHistory",
        back_populates="review",
        cascade="all, delete-orphan"
    )

    __table_args__ = (
        CheckConstraint("rating >= 1 AND rating <= 5", name="check_review_rating_range"),
        UniqueConstraint("strain_id", "user_id", name="uq_strain_user_review"),
    )


class StrainReviewEditHistory(Base):
    """
    Track edit history for cannabis strain reviews.

    Maintains a complete audit trail of changes to review content without
    overwriting the original content, allowing staff to see what changed and when.
    """

    __tablename__ = "strain_review_edit_history"

    id = Column(Integer, primary_key=True, index=True)
    review_id = Column(
        Integer,
        ForeignKey("strain_reviews.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    # Original content before edit
    title_before = Column(String(200), nullable=True)
    review_text_before = Column(Text, nullable=True)
    rating_before = Column(Integer, nullable=True)
    effects_experienced_before = Column(JSONB, default=[])
    medical_benefits_before = Column(JSONB, default=[])
    pros_before = Column(JSONB, default=[])
    cons_before = Column(JSONB, default=[])

    # New content after edit
    title_after = Column(String(200), nullable=True)
    review_text_after = Column(Text, nullable=True)
    rating_after = Column(Integer, nullable=True)
    effects_experienced_after = Column(JSONB, default=[])
    medical_benefits_after = Column(JSONB, default=[])
    pros_after = Column(JSONB, default=[])
    cons_after = Column(JSONB, default=[])

    # Edit details
    edited_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=False, index=True)
    edit_reason = Column(String(500), nullable=True)  # Why was it edited?

    # Metadata
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    review = relationship("StrainReview", back_populates="edit_history")
    edited_by = relationship("User", foreign_keys=[edited_by_id])


class ReviewHelpfulVote(Base):
    """Tracks 'helpful' votes on reviews."""

    __tablename__ = "review_helpful_votes"

    id = Column(Integer, primary_key=True, index=True)
    review_id = Column(
        Integer,
        ForeignKey("strain_reviews.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    review = relationship("StrainReview", back_populates="helpful_votes")
    user = relationship("User")

    __table_args__ = (
        UniqueConstraint("review_id", "user_id", name="uq_review_user_vote"),
    )


class DiscussionThread(Base):
    """
    Community discussion threads (heavily moderated).

    Forum-style discussions for sharing experiences and information.
    """

    __tablename__ = "cannabis_discussion_threads"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(300), nullable=False)
    category = Column(
        SQLEnum(DiscussionCategory, name="discussioncategory", create_type=False),
        nullable=False,
        index=True
    )

    # Content
    content = Column(Text, nullable=False)
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    # Related strain (optional)
    strain_id = Column(
        Integer,
        ForeignKey("cannabis_strains.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )

    # Status
    status = Column(
        SQLEnum(ReviewStatus, name="reviewstatus", create_type=False),
        default=ReviewStatus.PENDING,
        nullable=False,
        index=True
    )
    is_pinned = Column(Boolean, default=False)
    is_locked = Column(Boolean, default=False)

    # Moderation
    moderated_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    moderated_at = Column(DateTime(timezone=True), nullable=True)

    # Engagement
    reply_count = Column(Integer, default=0)
    view_count = Column(Integer, default=0)
    last_reply_at = Column(DateTime(timezone=True), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    user = relationship("User", foreign_keys=[user_id], backref="cannabis_discussions")
    moderated_by = relationship("User", foreign_keys=[moderated_by_id])
    strain = relationship("CannabisStrain")
    replies = relationship(
        "DiscussionReply",
        back_populates="thread",
        cascade="all, delete-orphan"
    )


class DiscussionReply(Base):
    """Replies to discussion threads."""

    __tablename__ = "cannabis_discussion_replies"

    id = Column(Integer, primary_key=True, index=True)
    thread_id = Column(
        Integer,
        ForeignKey("cannabis_discussion_threads.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    content = Column(Text, nullable=False)
    parent_reply_id = Column(
        Integer,
        ForeignKey("cannabis_discussion_replies.id", ondelete="CASCADE"),
        nullable=True,
        index=True
    )

    # Status
    status = Column(
        SQLEnum(ReviewStatus, name="reviewstatus", create_type=False),
        default=ReviewStatus.PENDING,
        nullable=False,
        index=True
    )

    # Moderation
    moderated_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    moderated_at = Column(DateTime(timezone=True), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    thread = relationship("DiscussionThread", back_populates="replies")
    user = relationship("User", foreign_keys=[user_id])
    moderated_by = relationship("User", foreign_keys=[moderated_by_id])
    parent_reply = relationship("DiscussionReply", remote_side="DiscussionReply.id")


class StaffQAQuestion(Base):
    """
    Q&A questions for library staff.

    Patrons can ask general informational questions.
    Staff provide educational responses, not recommendations.
    """

    __tablename__ = "cannabis_staff_qa"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    question = Column(Text, nullable=False)
    is_anonymous = Column(Boolean, default=False)

    # Response
    answer = Column(Text, nullable=True)
    answered_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    answered_at = Column(DateTime(timezone=True), nullable=True)

    # Status
    is_published = Column(Boolean, default=False)  # For FAQ
    is_resolved = Column(Boolean, default=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    user = relationship("User", foreign_keys=[user_id], backref="cannabis_questions")
    answered_by = relationship("User", foreign_keys=[answered_by_id])


class CannabisEvent(Base):
    """
    Cannabis-related educational events.

    Includes book clubs, educational workshops, healthcare provider sessions.
    These are informational only, not promotional for dispensaries.
    """

    __tablename__ = "cannabis_events"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(300), nullable=False)
    description = Column(Text, nullable=False)

    event_type = Column(
        SQLEnum(EventType, name="cannabiseventtype", create_type=False),
        nullable=False,
        index=True
    )

    # Schedule
    start_time = Column(DateTime(timezone=True), nullable=False)
    end_time = Column(DateTime(timezone=True), nullable=False)
    timezone = Column(String(50), default="America/New_York")

    # Location
    location = Column(String(300), nullable=True)
    is_virtual = Column(Boolean, default=False)
    virtual_meeting_url = Column(String(500), nullable=True)

    # Capacity
    max_attendees = Column(Integer, nullable=True)
    registration_required = Column(Boolean, default=True)
    age_verification_required = Column(Boolean, default=True)

    # Content
    speaker_name = Column(String(200), nullable=True)
    speaker_bio = Column(Text, nullable=True)
    related_book_isbn = Column(String(20), nullable=True)  # For book clubs
    materials_url = Column(String(500), nullable=True)

    # Partner information (for educational collaborations)
    partner_organization = Column(String(200), nullable=True)
    is_partner_sponsored = Column(Boolean, default=False)
    partner_disclaimer = Column(Text, nullable=True)

    # Status
    is_published = Column(Boolean, default=False)
    is_cancelled = Column(Boolean, default=False)
    cancellation_reason = Column(Text, nullable=True)

    # Metadata
    created_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    created_by = relationship("User", backref="cannabis_events_created")
    registrations = relationship(
        "CannabisEventRegistration",
        back_populates="event",
        cascade="all, delete-orphan"
    )


class CannabisEventRegistration(Base):
    """Registration for cannabis educational events."""

    __tablename__ = "cannabis_event_registrations"

    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(
        Integer,
        ForeignKey("cannabis_events.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    registered_at = Column(DateTime(timezone=True), server_default=func.now())
    attended = Column(Boolean, nullable=True)
    cancelled_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    event = relationship("CannabisEvent", back_populates="registrations")
    user = relationship("User", backref="cannabis_event_registrations")

    __table_args__ = (
        UniqueConstraint("event_id", "user_id", name="uq_event_user_registration"),
    )


# ============================================================================
# EXTERNAL LINKS AND RESOURCES
# ============================================================================


class DispensaryStrainLink(Base):
    """
    Links to dispensary strain availability.

    These are external reference links only - the library does not
    facilitate sales or earn commissions.
    """

    __tablename__ = "dispensary_strain_links"

    id = Column(Integer, primary_key=True, index=True)
    strain_id = Column(
        Integer,
        ForeignKey("cannabis_strains.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    dispensary_name = Column(String(200), nullable=False)
    dispensary_url = Column(String(500), nullable=False)
    menu_url = Column(String(500), nullable=True)  # Direct link to strain on menu

    # Location (for local dispensaries)
    city = Column(String(100), nullable=True)
    state = Column(String(50), nullable=True)
    is_local = Column(Boolean, default=True)

    # Status
    is_verified = Column(Boolean, default=False)
    last_verified_at = Column(DateTime(timezone=True), nullable=True)
    is_active = Column(Boolean, default=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Disclaimer
    disclaimer = Column(
        Text,
        default="The library provides this link for informational purposes only. "
                "We do not sell cannabis or receive compensation from dispensaries."
    )

    # Relationships
    strain = relationship("CannabisStrain", back_populates="dispensary_links")


class CannabisLibraryCatalogLink(Base):
    """
    Links cannabis strains to related library catalog items.

    Connects strains to relevant books about cultivation, history, cooking, etc.
    """

    __tablename__ = "cannabis_library_catalog_links"

    id = Column(Integer, primary_key=True, index=True)
    strain_id = Column(
        Integer,
        ForeignKey("cannabis_strains.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    # Catalog item reference
    catalog_item_id = Column(Integer, ForeignKey("catalog_items.id", ondelete="CASCADE"), nullable=True)
    isbn = Column(String(20), nullable=True)
    title = Column(String(500), nullable=False)
    author = Column(String(300), nullable=True)

    # Link context
    relevance_type = Column(String(100), nullable=False)  # "cultivation", "history", "cooking", "medical"
    notes = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    strain = relationship("CannabisStrain", back_populates="catalog_links")


class ResearchReference(Base):
    """
    Links to peer-reviewed research and studies.

    Provides citations to PubMed and other academic sources.
    """

    __tablename__ = "cannabis_research_references"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(500), nullable=False)
    authors = Column(Text, nullable=True)
    journal = Column(String(300), nullable=True)
    publication_year = Column(Integer, nullable=True)

    # Identifiers
    doi = Column(String(100), nullable=True, unique=True, index=True)
    pubmed_id = Column(String(20), nullable=True, unique=True, index=True)
    url = Column(String(500), nullable=True)

    # Content
    abstract = Column(Text, nullable=True)
    summary = Column(Text, nullable=True)  # Staff-written plain language summary

    # Categorization
    topics = Column(JSONB, default=[])  # Related topics
    related_conditions = Column(JSONB, default=[])  # Medical conditions studied
    related_terpenes = Column(JSONB, default=[])

    # Status
    is_featured = Column(Boolean, default=False)
    is_verified = Column(Boolean, default=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


class PartnerResource(Base):
    """
    Partner organization resources and links.

    Links to healthcare providers, addiction support, state programs, etc.
    """

    __tablename__ = "cannabis_partner_resources"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)

    # Organization type
    partner_type = Column(String(100), nullable=False)  # "healthcare", "addiction_support", "state_program", "dispensary_education"
    organization_url = Column(String(500), nullable=False)

    # Contact
    phone = Column(String(20), nullable=True)
    email = Column(String(255), nullable=True)
    address = Column(Text, nullable=True)

    # Services
    services_offered = Column(JSONB, default=[])

    # For healthcare providers
    accepts_medical_cannabis_patients = Column(Boolean, nullable=True)
    provides_cannabis_consultations = Column(Boolean, nullable=True)

    # Status
    is_verified = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


# ============================================================================
# STAFF TOOLS AND MODERATION
# ============================================================================


class ContentModerationQueue(Base):
    """
    Queue for content awaiting moderation.

    Tracks reviews, discussions, and other user-submitted content.
    """

    __tablename__ = "cannabis_moderation_queue"

    id = Column(Integer, primary_key=True, index=True)

    # Content reference
    content_type = Column(String(50), nullable=False)  # "review", "thread", "reply", "question"
    content_id = Column(Integer, nullable=False)

    # Status
    status = Column(
        SQLEnum(ReviewStatus, name="reviewstatus", create_type=False),
        default=ReviewStatus.PENDING,
        nullable=False,
        index=True
    )

    # Assignment
    assigned_to_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    assigned_at = Column(DateTime(timezone=True), nullable=True)

    # Resolution
    resolved_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    resolved_at = Column(DateTime(timezone=True), nullable=True)
    resolution_notes = Column(Text, nullable=True)

    # Flags
    flag_count = Column(Integer, default=0)
    flag_reasons = Column(JSONB, default=[])
    priority = Column(Integer, default=0)  # Higher = more urgent

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    assigned_to = relationship("User", foreign_keys=[assigned_to_id])
    resolved_by = relationship("User", foreign_keys=[resolved_by_id])

    __table_args__ = (
        UniqueConstraint("content_type", "content_id", name="uq_moderation_content"),
    )


class ContentReport(Base):
    """Reports filed against user-submitted content."""

    __tablename__ = "cannabis_content_reports"

    id = Column(Integer, primary_key=True, index=True)
    reporter_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    # Content reference
    content_type = Column(String(50), nullable=False)
    content_id = Column(Integer, nullable=False)

    # Report details
    reason = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)

    # Resolution
    is_resolved = Column(Boolean, default=False)
    resolved_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    resolved_at = Column(DateTime(timezone=True), nullable=True)
    resolution_action = Column(String(100), nullable=True)
    resolution_notes = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    reporter = relationship("User", foreign_keys=[reporter_id])
    resolved_by = relationship("User", foreign_keys=[resolved_by_id])


class StaffTrainingResource(Base):
    """
    Training resources for library staff on cannabis reference questions.

    Helps staff provide accurate, helpful, and legally appropriate responses.
    """

    __tablename__ = "cannabis_staff_training"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(300), nullable=False)
    description = Column(Text, nullable=False)

    # Content
    content = Column(Text, nullable=False)
    video_url = Column(String(500), nullable=True)

    # Categorization
    category = Column(String(100), nullable=False)  # "legal_guidelines", "common_questions", "harm_reduction", "medical_referrals"
    difficulty_level = Column(String(50), default="beginner")

    # Status
    is_required = Column(Boolean, default=False)
    is_published = Column(Boolean, default=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


# ============================================================================
# ANALYTICS (ANONYMIZED)
# ============================================================================


class AnonymizedUsageStats(Base):
    """
    Anonymized usage statistics for collection development.

    No individual tracking - only aggregate data.
    """

    __tablename__ = "cannabis_anonymized_stats"

    id = Column(Integer, primary_key=True, index=True)
    stat_date = Column(Date, nullable=False, index=True)
    stat_type = Column(String(100), nullable=False)  # "strain_view", "effect_search", "condition_search", etc.

    # Aggregated data
    strain_id = Column(Integer, ForeignKey("cannabis_strains.id", ondelete="SET NULL"), nullable=True)
    effect_searched = Column(String(100), nullable=True)
    condition_searched = Column(String(100), nullable=True)
    resource_id = Column(Integer, nullable=True)

    # Count
    count = Column(Integer, default=1)

    __table_args__ = (
        UniqueConstraint("stat_date", "stat_type", "strain_id", "effect_searched", "condition_searched", name="uq_daily_stat"),
    )


class PopularStrainReport(Base):
    """Weekly/monthly reports on popular strains and searches."""

    __tablename__ = "cannabis_popular_reports"

    id = Column(Integer, primary_key=True, index=True)
    report_period = Column(String(50), nullable=False)  # "weekly", "monthly"
    period_start = Column(Date, nullable=False)
    period_end = Column(Date, nullable=False)

    # Report data (stored as JSON for flexibility)
    top_viewed_strains = Column(JSONB, default=[])
    top_searched_effects = Column(JSONB, default=[])
    top_searched_conditions = Column(JSONB, default=[])
    top_educational_content = Column(JSONB, default=[])

    # Summary stats
    total_strain_views = Column(Integer, default=0)
    total_searches = Column(Integer, default=0)
    total_reviews_submitted = Column(Integer, default=0)
    new_age_verifications = Column(Integer, default=0)

    generated_at = Column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        UniqueConstraint("report_period", "period_start", name="uq_report_period"),
    )
