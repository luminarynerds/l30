"""
Pydantic schemas for Cannabis Strain Information and Education Resource.

This module provides validation schemas for all cannabis-related endpoints.
All strain information requires age verification (21+) unless specifically
marked as youth-appropriate educational content.
"""

from datetime import date, datetime
from typing import List, Optional

from pydantic import BaseModel, Field, field_validator

from ..core.config import get_settings

from ..models.cannabis_strain import (
    ConsumptionMethod,
    DiscussionCategory,
    EducationResourceType,
    EducationTopic,
    EventType,
    FlavorProfile,
    GrowDifficulty,
    MedicalUse,
    ReviewStatus,
    StrainEffect,
    StrainType,
)


# ============================================================================
# AGE VERIFICATION SCHEMAS
# ============================================================================


class AgeVerificationRequest(BaseModel):
    """Schema for age verification acknowledgment."""

    confirm_age_21_plus: bool = Field(
        ...,
        description="User confirms they are 21 years of age or older"
    )
    accept_terms: bool = Field(
        ...,
        description="User accepts the terms of use for cannabis information"
    )
    accept_privacy_policy: bool = Field(
        ...,
        description="User accepts the privacy policy"
    )

    @field_validator("confirm_age_21_plus", "accept_terms", "accept_privacy_policy")
    @classmethod
    def must_be_true(cls, v, info):
        if not v:
            raise ValueError(f"{info.field_name} must be true to access cannabis information")
        return v


class AgeVerificationResponse(BaseModel):
    """Response after successful age verification."""

    verified: bool
    verified_at: datetime
    message: str = "Age verification successful. You may now access cannabis strain information."

    class Config:
        from_attributes = True


class AgeVerificationStatus(BaseModel):
    """Current age verification status for a user."""

    is_verified: bool
    verified_at: Optional[datetime] = None
    terms_version: Optional[str] = None


# ============================================================================
# STRAIN SCHEMAS
# ============================================================================


class TerpeneProfileCreate(BaseModel):
    """Schema for creating/updating a terpene profile."""

    terpene_name: str = Field(..., min_length=1, max_length=100)
    percentage: Optional[float] = Field(None, ge=0, le=100)
    is_dominant: bool = False
    effects: List[str] = Field(default_factory=list)
    aroma: Optional[str] = Field(None, max_length=200)
    also_found_in: List[str] = Field(default_factory=list)
    potential_benefits: Optional[str] = None


class TerpeneProfileResponse(BaseModel):
    """Schema for terpene profile response."""

    id: int
    strain_id: int
    terpene_name: str
    percentage: Optional[float]
    is_dominant: bool
    effects: List[str]
    aroma: Optional[str]
    also_found_in: List[str]
    potential_benefits: Optional[str]

    class Config:
        from_attributes = True


class CannabisStrainCreate(BaseModel):
    """Schema for creating a new cannabis strain."""

    name: str = Field(..., min_length=1, max_length=200)
    alternate_names: List[str] = Field(default_factory=list)
    strain_type: StrainType

    # Cannabinoid content
    thc_min: Optional[float] = Field(None, ge=0, le=100)
    thc_max: Optional[float] = Field(None, ge=0, le=100)
    cbd_min: Optional[float] = Field(None, ge=0, le=100)
    cbd_max: Optional[float] = Field(None, ge=0, le=100)
    cbg_percentage: Optional[float] = Field(None, ge=0, le=100)
    cbn_percentage: Optional[float] = Field(None, ge=0, le=100)

    # Descriptions
    description: Optional[str] = None
    short_description: Optional[str] = Field(None, max_length=500)

    # Genetics
    parent_strain_1_id: Optional[int] = None
    parent_strain_2_id: Optional[int] = None
    breeder: Optional[str] = Field(None, max_length=200)
    origin: Optional[str] = Field(None, max_length=200)
    genetics_description: Optional[str] = None

    # Cultivation
    grow_difficulty: Optional[GrowDifficulty] = None
    flowering_time_min: Optional[int] = Field(None, ge=0)
    flowering_time_max: Optional[int] = Field(None, ge=0)
    yield_indoor: Optional[str] = Field(None, max_length=100)
    yield_outdoor: Optional[str] = Field(None, max_length=100)
    plant_height: Optional[str] = Field(None, max_length=100)
    cultivation_notes: Optional[str] = None

    # Effects and characteristics
    effects: List[StrainEffect] = Field(default_factory=list)
    medical_uses: List[MedicalUse] = Field(default_factory=list)
    flavor_profiles: List[FlavorProfile] = Field(default_factory=list)
    negative_effects: List[str] = Field(default_factory=list)

    # External references
    leafly_url: Optional[str] = Field(None, max_length=500)
    wikileaf_url: Optional[str] = Field(None, max_length=500)
    external_id: Optional[str] = Field(None, max_length=100)

    # Images
    image_url: Optional[str] = Field(None, max_length=500)
    thumbnail_url: Optional[str] = Field(None, max_length=500)

    # Status
    is_published: bool = True

    # Terpenes (optional, can be added separately)
    terpene_profiles: List[TerpeneProfileCreate] = Field(default_factory=list)


class CannabisStrainUpdate(BaseModel):
    """Schema for updating a cannabis strain."""

    name: Optional[str] = Field(None, min_length=1, max_length=200)
    alternate_names: Optional[List[str]] = None
    strain_type: Optional[StrainType] = None

    thc_min: Optional[float] = Field(None, ge=0, le=100)
    thc_max: Optional[float] = Field(None, ge=0, le=100)
    cbd_min: Optional[float] = Field(None, ge=0, le=100)
    cbd_max: Optional[float] = Field(None, ge=0, le=100)
    cbg_percentage: Optional[float] = Field(None, ge=0, le=100)
    cbn_percentage: Optional[float] = Field(None, ge=0, le=100)

    description: Optional[str] = None
    short_description: Optional[str] = Field(None, max_length=500)

    parent_strain_1_id: Optional[int] = None
    parent_strain_2_id: Optional[int] = None
    breeder: Optional[str] = Field(None, max_length=200)
    origin: Optional[str] = Field(None, max_length=200)
    genetics_description: Optional[str] = None

    grow_difficulty: Optional[GrowDifficulty] = None
    flowering_time_min: Optional[int] = Field(None, ge=0)
    flowering_time_max: Optional[int] = Field(None, ge=0)
    yield_indoor: Optional[str] = Field(None, max_length=100)
    yield_outdoor: Optional[str] = Field(None, max_length=100)
    plant_height: Optional[str] = Field(None, max_length=100)
    cultivation_notes: Optional[str] = None

    effects: Optional[List[StrainEffect]] = None
    medical_uses: Optional[List[MedicalUse]] = None
    flavor_profiles: Optional[List[FlavorProfile]] = None
    negative_effects: Optional[List[str]] = None

    leafly_url: Optional[str] = Field(None, max_length=500)
    wikileaf_url: Optional[str] = Field(None, max_length=500)

    image_url: Optional[str] = Field(None, max_length=500)
    thumbnail_url: Optional[str] = Field(None, max_length=500)

    is_published: Optional[bool] = None
    is_verified: Optional[bool] = None


class CannabisStrainSummary(BaseModel):
    """Brief strain information for list views."""

    id: int
    name: str
    slug: str
    strain_type: StrainType
    thc_min: Optional[float]
    thc_max: Optional[float]
    cbd_min: Optional[float]
    cbd_max: Optional[float]
    short_description: Optional[str]
    effects: List[str]
    flavor_profiles: List[str]
    average_rating: Optional[float]
    review_count: int
    thumbnail_url: Optional[str]
    is_verified: bool

    class Config:
        from_attributes = True


class ParentStrainInfo(BaseModel):
    """Brief info about a parent strain for lineage display."""

    id: int
    name: str
    slug: str
    strain_type: StrainType

    class Config:
        from_attributes = True


class CannabisStrainResponse(BaseModel):
    """Full strain information response."""

    id: int
    name: str
    slug: str
    alternate_names: List[str]
    strain_type: StrainType

    thc_min: Optional[float]
    thc_max: Optional[float]
    cbd_min: Optional[float]
    cbd_max: Optional[float]
    cbg_percentage: Optional[float]
    cbn_percentage: Optional[float]

    description: Optional[str]
    short_description: Optional[str]
    medical_disclaimer: str

    # Genetics
    parent_strain_1: Optional[ParentStrainInfo] = None
    parent_strain_2: Optional[ParentStrainInfo] = None
    breeder: Optional[str]
    origin: Optional[str]
    genetics_description: Optional[str]

    # Cultivation
    grow_difficulty: Optional[GrowDifficulty]
    flowering_time_min: Optional[int]
    flowering_time_max: Optional[int]
    yield_indoor: Optional[str]
    yield_outdoor: Optional[str]
    plant_height: Optional[str]
    cultivation_notes: Optional[str]

    # Effects
    effects: List[str]
    medical_uses: List[str]
    flavor_profiles: List[str]
    negative_effects: List[str]

    # Terpenes
    terpene_profiles: List[TerpeneProfileResponse] = Field(default_factory=list)

    # External references
    leafly_url: Optional[str]
    wikileaf_url: Optional[str]

    # Community
    average_rating: Optional[float]
    review_count: int

    # Images
    image_url: Optional[str]
    thumbnail_url: Optional[str]

    # Metadata
    is_verified: bool
    is_published: bool
    created_at: datetime
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True


class StrainLineage(BaseModel):
    """Strain lineage/genetics visualization data."""

    strain: CannabisStrainSummary
    parents: List["StrainLineage"] = Field(default_factory=list)
    children: List[CannabisStrainSummary] = Field(default_factory=list)


class SimilarStrainResponse(BaseModel):
    """Similar strain recommendation with similarity score."""

    strain: CannabisStrainSummary
    similarity_score: float = Field(..., ge=0, le=1)
    matching_effects: List[str]
    matching_terpenes: List[str]
    matching_flavors: List[str]


# ============================================================================
# SEARCH AND FILTER SCHEMAS
# ============================================================================


class StrainSearchRequest(BaseModel):
    """Schema for strain search/filter parameters."""

    query: Optional[str] = Field(None, max_length=200)
    strain_types: List[StrainType] = Field(default_factory=list)

    # THC/CBD filters
    thc_min: Optional[float] = Field(None, ge=0, le=100)
    thc_max: Optional[float] = Field(None, ge=0, le=100)
    cbd_min: Optional[float] = Field(None, ge=0, le=100)
    cbd_max: Optional[float] = Field(None, ge=0, le=100)

    # Effect filters
    effects: List[StrainEffect] = Field(default_factory=list)
    medical_uses: List[MedicalUse] = Field(default_factory=list)
    flavors: List[FlavorProfile] = Field(default_factory=list)

    # Terpene filters
    terpenes: List[str] = Field(default_factory=list)

    # Cultivation filters
    grow_difficulty: Optional[GrowDifficulty] = None

    # Sorting
    sort_by: str = Field(
        "name",
        pattern="^(name|rating|thc|cbd|review_count|created_at)$"
    )
    sort_order: str = Field("asc", pattern="^(asc|desc)$")

    # Pagination
    page: int = Field(1, ge=1)
    per_page: int = Field(20, ge=1, le=100)


class StrainSearchResponse(BaseModel):
    """Response for strain search."""

    strains: List[CannabisStrainSummary]
    total: int
    page: int
    per_page: int
    total_pages: int
    filters_applied: dict


# ============================================================================
# REVIEW SCHEMAS
# ============================================================================


class StrainReviewCreate(BaseModel):
    """Schema for creating a strain review."""

    strain_id: int
    rating: int = Field(..., ge=1, le=5)
    effects_experienced: List[StrainEffect] = Field(default_factory=list)
    medical_benefits: List[MedicalUse] = Field(default_factory=list)
    consumption_method: Optional[ConsumptionMethod] = None
    review_text: Optional[str] = Field(None, max_length=5000)
    title: Optional[str] = Field(None, max_length=200)
    pros: List[str] = Field(default_factory=list, max_length=10)
    cons: List[str] = Field(default_factory=list, max_length=10)
    is_anonymous: bool = False


class StrainReviewUpdate(BaseModel):
    """Schema for updating a strain review."""

    rating: Optional[int] = Field(None, ge=1, le=5)
    effects_experienced: Optional[List[StrainEffect]] = None
    medical_benefits: Optional[List[MedicalUse]] = None
    consumption_method: Optional[ConsumptionMethod] = None
    review_text: Optional[str] = Field(None, max_length=5000)
    title: Optional[str] = Field(None, max_length=200)
    pros: Optional[List[str]] = None
    cons: Optional[List[str]] = None
    is_anonymous: Optional[bool] = None


class ReviewAuthor(BaseModel):
    """Author info for reviews (may be anonymized)."""

    id: Optional[int] = None
    display_name: str
    is_anonymous: bool


class StrainReviewResponse(BaseModel):
    """Schema for strain review response."""

    id: int
    strain_id: int
    author: ReviewAuthor
    rating: int
    effects_experienced: List[str]
    medical_benefits: List[str]
    consumption_method: Optional[ConsumptionMethod]
    review_text: Optional[str]
    title: Optional[str]
    pros: List[str]
    cons: List[str]
    status: ReviewStatus
    helpful_count: int
    created_at: datetime
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True


class ReviewModerationAction(BaseModel):
    """Schema for moderating a review."""

    action: ReviewStatus = Field(..., description="approve, reject, or flag")
    rejection_reason: Optional[str] = Field(None, max_length=500)
    moderation_notes: Optional[str] = Field(None, max_length=1000)


class ReviewDeleteRequest(BaseModel):
    """Schema for deleting a review."""

    reason: Optional[str] = Field(None, max_length=500, description="Optional reason for deletion")


class ReviewEditHistoryItem(BaseModel):
    """Schema for a single edit in review edit history."""

    id: int
    edited_by_id: int
    edit_reason: Optional[str]
    created_at: datetime
    # Show what changed
    title_before: Optional[str]
    title_after: Optional[str]
    review_text_before: Optional[str]
    review_text_after: Optional[str]
    rating_before: Optional[int]
    rating_after: Optional[int]

    class Config:
        from_attributes = True


class StrainReviewResponseWithEdits(StrainReviewResponse):
    """Extended review response with edit tracking information."""

    edited_at: Optional[datetime] = None
    edit_count: int = 0
    edited_by_id: Optional[int] = None
    is_deleted: bool = False
    deleted_at: Optional[datetime] = None
    deletion_reason: Optional[str] = None
    edit_history: List[ReviewEditHistoryItem] = Field(default_factory=list)


# ============================================================================
# JOURNAL AND PERSONAL TRACKING SCHEMAS
# ============================================================================


class JournalEntryCreate(BaseModel):
    """Schema for creating a journal entry."""

    strain_id: int
    consumption_date: date
    consumption_method: Optional[ConsumptionMethod] = None
    dosage: Optional[str] = Field(None, max_length=100)
    effects_experienced: List[StrainEffect] = Field(default_factory=list)
    intensity_rating: Optional[int] = Field(None, ge=1, le=10)
    duration_minutes: Optional[int] = Field(None, ge=0)
    notes: Optional[str] = Field(None, max_length=5000)
    would_use_again: Optional[bool] = None
    personal_rating: Optional[int] = Field(None, ge=1, le=5)
    symptoms_before: List[str] = Field(default_factory=list)
    symptoms_after: List[str] = Field(default_factory=list)
    symptom_relief_rating: Optional[int] = Field(None, ge=1, le=5)


class JournalEntryUpdate(BaseModel):
    """Schema for updating a journal entry."""

    consumption_date: Optional[date] = None
    consumption_method: Optional[ConsumptionMethod] = None
    dosage: Optional[str] = Field(None, max_length=100)
    effects_experienced: Optional[List[StrainEffect]] = None
    intensity_rating: Optional[int] = Field(None, ge=1, le=10)
    duration_minutes: Optional[int] = Field(None, ge=0)
    notes: Optional[str] = Field(None, max_length=5000)
    would_use_again: Optional[bool] = None
    personal_rating: Optional[int] = Field(None, ge=1, le=5)
    symptoms_before: Optional[List[str]] = None
    symptoms_after: Optional[List[str]] = None
    symptom_relief_rating: Optional[int] = Field(None, ge=1, le=5)


class JournalEntryResponse(BaseModel):
    """Schema for journal entry response."""

    id: int
    user_id: int
    strain_id: int
    strain_name: Optional[str] = None
    consumption_date: date
    consumption_method: Optional[ConsumptionMethod]
    dosage: Optional[str]
    effects_experienced: List[str]
    intensity_rating: Optional[int]
    duration_minutes: Optional[int]
    notes: Optional[str]
    would_use_again: Optional[bool]
    personal_rating: Optional[int]
    symptoms_before: List[str]
    symptoms_after: List[str]
    symptom_relief_rating: Optional[int]
    created_at: datetime
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True


class ConsumptionLogCreate(BaseModel):
    """Schema for quick consumption logging."""

    strain_id: Optional[int] = None
    consumption_method: Optional[ConsumptionMethod] = None
    dosage: Optional[str] = Field(None, max_length=100)
    product_name: Optional[str] = Field(None, max_length=200)
    notes: Optional[str] = Field(None, max_length=1000)


class ConsumptionLogResponse(BaseModel):
    """Schema for consumption log response."""

    id: int
    strain_id: Optional[int]
    strain_name: Optional[str] = None
    consumed_at: datetime
    consumption_method: Optional[ConsumptionMethod]
    dosage: Optional[str]
    product_name: Optional[str]
    notes: Optional[str]

    class Config:
        from_attributes = True


class TolerancePreferencesUpdate(BaseModel):
    """Schema for updating tolerance and preferences."""

    tolerance_level: Optional[str] = Field(None, pattern="^(low|moderate|high)$")
    tolerance_notes: Optional[str] = Field(None, max_length=2000)
    preferred_strain_types: Optional[List[StrainType]] = None
    preferred_effects: Optional[List[StrainEffect]] = None
    preferred_consumption_methods: Optional[List[ConsumptionMethod]] = None
    preferred_flavors: Optional[List[FlavorProfile]] = None
    negative_effects_sensitive_to: Optional[List[str]] = None
    thc_sensitivity: Optional[str] = Field(None, pattern="^(low|moderate|high)$")
    cbd_preference: Optional[str] = Field(None, max_length=100)
    medical_goals: Optional[str] = Field(None, max_length=2000)
    recreational_preferences: Optional[str] = Field(None, max_length=2000)


class TolerancePreferencesResponse(BaseModel):
    """Schema for tolerance and preferences response."""

    tolerance_level: Optional[str]
    tolerance_notes: Optional[str]
    preferred_strain_types: List[str]
    preferred_effects: List[str]
    preferred_consumption_methods: List[str]
    preferred_flavors: List[str]
    negative_effects_sensitive_to: List[str]
    thc_sensitivity: Optional[str]
    cbd_preference: Optional[str]
    medical_goals: Optional[str]
    recreational_preferences: Optional[str]
    updated_at: datetime

    class Config:
        from_attributes = True


# ============================================================================
# STRAIN LIST SCHEMAS
# ============================================================================


class StrainListCreate(BaseModel):
    """Schema for creating a strain list."""

    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    list_type: str = Field("custom", pattern="^(favorites|want_to_try|custom)$")
    is_public: bool = False


class StrainListUpdate(BaseModel):
    """Schema for updating a strain list."""

    name: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    is_public: Optional[bool] = None


class StrainListItemAdd(BaseModel):
    """Schema for adding a strain to a list."""

    strain_id: int
    notes: Optional[str] = Field(None, max_length=500)


class StrainListItemResponse(BaseModel):
    """Schema for a strain list item."""

    id: int
    strain: CannabisStrainSummary
    notes: Optional[str]
    sort_order: int
    added_at: datetime

    class Config:
        from_attributes = True


class StrainListResponse(BaseModel):
    """Schema for strain list response."""

    id: int
    user_id: int
    name: str
    description: Optional[str]
    list_type: str
    is_public: bool
    item_count: int = 0
    items: List[StrainListItemResponse] = Field(default_factory=list)
    created_at: datetime
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True


# ============================================================================
# EDUCATIONAL CONTENT SCHEMAS
# ============================================================================


class EducationResourceCreate(BaseModel):
    """Schema for creating educational content."""

    title: str = Field(..., min_length=1, max_length=300)
    resource_type: EducationResourceType
    topic: EducationTopic
    tags: List[str] = Field(default_factory=list)
    content: str = Field(..., min_length=1)
    summary: Optional[str] = Field(None, max_length=500)
    video_url: Optional[str] = Field(None, max_length=500)
    external_links: List[dict] = Field(default_factory=list)
    age_verification_required: bool = True
    is_youth_appropriate: bool = False
    includes_medical_disclaimer: bool = True
    includes_legal_disclaimer: bool = True
    custom_disclaimer: Optional[str] = None
    reading_level: Optional[str] = Field(None, max_length=50)
    audio_version_url: Optional[str] = Field(None, max_length=500)
    has_print_version: bool = False
    author_name: Optional[str] = Field(None, max_length=200)
    source_attribution: Optional[str] = None
    is_published: bool = False
    is_featured: bool = False


class EducationResourceUpdate(BaseModel):
    """Schema for updating educational content."""

    title: Optional[str] = Field(None, min_length=1, max_length=300)
    resource_type: Optional[EducationResourceType] = None
    topic: Optional[EducationTopic] = None
    tags: Optional[List[str]] = None
    content: Optional[str] = None
    summary: Optional[str] = Field(None, max_length=500)
    video_url: Optional[str] = Field(None, max_length=500)
    external_links: Optional[List[dict]] = None
    age_verification_required: Optional[bool] = None
    is_youth_appropriate: Optional[bool] = None
    custom_disclaimer: Optional[str] = None
    reading_level: Optional[str] = Field(None, max_length=50)
    audio_version_url: Optional[str] = Field(None, max_length=500)
    has_print_version: Optional[bool] = None
    author_name: Optional[str] = Field(None, max_length=200)
    source_attribution: Optional[str] = None
    is_published: Optional[bool] = None
    is_featured: Optional[bool] = None
    last_reviewed_date: Optional[date] = None


class EducationResourceSummary(BaseModel):
    """Brief educational resource for list views."""

    id: int
    title: str
    slug: str
    resource_type: EducationResourceType
    topic: EducationTopic
    summary: Optional[str]
    age_verification_required: bool
    is_youth_appropriate: bool
    is_featured: bool
    view_count: int

    class Config:
        from_attributes = True


class EducationResourceResponse(BaseModel):
    """Full educational resource response."""

    id: int
    title: str
    slug: str
    resource_type: EducationResourceType
    topic: EducationTopic
    tags: List[str]
    content: str
    summary: Optional[str]
    video_url: Optional[str]
    external_links: List[dict]
    age_verification_required: bool
    is_youth_appropriate: bool
    includes_medical_disclaimer: bool
    includes_legal_disclaimer: bool
    custom_disclaimer: Optional[str]
    reading_level: Optional[str]
    audio_version_url: Optional[str]
    has_print_version: bool
    author_name: Optional[str]
    source_attribution: Optional[str]
    last_reviewed_date: Optional[date]
    is_published: bool
    is_featured: bool
    view_count: int
    created_at: datetime
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True


# ============================================================================
# TERPENE EDUCATION SCHEMAS
# ============================================================================


class TerpeneEducationResponse(BaseModel):
    """Full terpene education information."""

    id: int
    name: str
    description: str
    aroma_description: Optional[str]
    flavor_notes: List[str]
    common_effects: List[str]
    potential_benefits: List[str]
    natural_sources: List[str]
    research_summary: Optional[str]
    pubmed_links: List[str]
    boiling_point_celsius: Optional[float]
    boiling_point_fahrenheit: Optional[float]
    molecular_structure_url: Optional[str]
    image_url: Optional[str]
    strains_containing: List[CannabisStrainSummary] = Field(default_factory=list)

    class Config:
        from_attributes = True


# ============================================================================
# MEDICAL CONDITION SCHEMAS
# ============================================================================


class MedicalConditionResponse(BaseModel):
    """Medical condition resource response."""

    id: int
    condition_name: str
    description: str
    common_symptoms: List[str]
    potentially_helpful_effects: List[str]
    suggested_strain_types: List[str]
    suggested_terpenes: List[str]
    suggested_consumption_methods: List[str]
    dosing_considerations: Optional[str]
    research_summary: Optional[str]
    pubmed_links: List[str]
    clinical_trial_links: List[str]
    disclaimer: str
    drug_interaction_warning: Optional[str]
    contraindications: List[str]
    state_medical_program_url: Optional[str]
    healthcare_provider_finder_url: Optional[str]
    suggested_strains: List[CannabisStrainSummary] = Field(default_factory=list)

    class Config:
        from_attributes = True


# ============================================================================
# DISCUSSION SCHEMAS
# ============================================================================


class DiscussionThreadCreate(BaseModel):
    """Schema for creating a discussion thread."""

    title: str = Field(..., min_length=1, max_length=300)
    category: DiscussionCategory
    content: str = Field(..., min_length=1, max_length=10000)
    strain_id: Optional[int] = None


class DiscussionReplyCreate(BaseModel):
    """Schema for creating a discussion reply."""

    content: str = Field(..., min_length=1, max_length=5000)
    parent_reply_id: Optional[int] = None


class DiscussionAuthor(BaseModel):
    """Author info for discussions."""

    id: int
    display_name: str


class DiscussionReplyResponse(BaseModel):
    """Schema for discussion reply response."""

    id: int
    thread_id: int
    author: DiscussionAuthor
    content: str
    parent_reply_id: Optional[int]
    status: ReviewStatus
    created_at: datetime

    class Config:
        from_attributes = True


class DiscussionThreadSummary(BaseModel):
    """Brief thread info for list views."""

    id: int
    title: str
    category: DiscussionCategory
    author: DiscussionAuthor
    reply_count: int
    view_count: int
    is_pinned: bool
    is_locked: bool
    last_reply_at: Optional[datetime]
    created_at: datetime

    class Config:
        from_attributes = True


class DiscussionThreadResponse(BaseModel):
    """Full thread response with replies."""

    id: int
    title: str
    category: DiscussionCategory
    author: DiscussionAuthor
    content: str
    strain_id: Optional[int]
    strain_name: Optional[str] = None
    status: ReviewStatus
    is_pinned: bool
    is_locked: bool
    reply_count: int
    view_count: int
    replies: List[DiscussionReplyResponse] = Field(default_factory=list)
    created_at: datetime
    last_reply_at: Optional[datetime]

    class Config:
        from_attributes = True


# ============================================================================
# Q&A SCHEMAS
# ============================================================================


class StaffQAQuestionCreate(BaseModel):
    """Schema for submitting a Q&A question."""

    question: str = Field(..., min_length=1, max_length=2000)
    is_anonymous: bool = False


class StaffQAResponse(BaseModel):
    """Schema for Q&A response."""

    id: int
    question: str
    is_anonymous: bool
    answer: Optional[str]
    answered_at: Optional[datetime]
    is_published: bool
    is_resolved: bool
    created_at: datetime

    class Config:
        from_attributes = True


class StaffQAAnswer(BaseModel):
    """Schema for staff answering a question."""

    answer: str = Field(..., min_length=1, max_length=5000)
    is_published: bool = False


# ============================================================================
# EVENT SCHEMAS
# ============================================================================


class CannabisEventCreate(BaseModel):
    """Schema for creating a cannabis event."""

    title: str = Field(..., min_length=1, max_length=300)
    description: str = Field(..., min_length=1)
    event_type: EventType
    start_time: datetime
    end_time: datetime
    timezone: str = Field("America/New_York", max_length=50)
    location: Optional[str] = Field(None, max_length=300)
    is_virtual: bool = False
    virtual_meeting_url: Optional[str] = Field(None, max_length=500)
    max_attendees: Optional[int] = Field(None, ge=1)
    registration_required: bool = True
    age_verification_required: bool = True
    speaker_name: Optional[str] = Field(None, max_length=200)
    speaker_bio: Optional[str] = None
    related_book_isbn: Optional[str] = Field(None, max_length=20)
    materials_url: Optional[str] = Field(None, max_length=500)
    partner_organization: Optional[str] = Field(None, max_length=200)
    is_partner_sponsored: bool = False
    partner_disclaimer: Optional[str] = None
    is_published: bool = False


class CannabisEventResponse(BaseModel):
    """Schema for cannabis event response."""

    id: int
    title: str
    description: str
    event_type: EventType
    start_time: datetime
    end_time: datetime
    timezone: str
    location: Optional[str]
    is_virtual: bool
    virtual_meeting_url: Optional[str]
    max_attendees: Optional[int]
    registration_required: bool
    age_verification_required: bool
    speaker_name: Optional[str]
    speaker_bio: Optional[str]
    related_book_isbn: Optional[str]
    materials_url: Optional[str]
    partner_organization: Optional[str]
    is_partner_sponsored: bool
    partner_disclaimer: Optional[str]
    is_published: bool
    is_cancelled: bool
    registration_count: int = 0
    spots_remaining: Optional[int] = None
    is_registered: bool = False
    created_at: datetime

    class Config:
        from_attributes = True


# ============================================================================
# DISPENSARY AND PARTNER SCHEMAS
# ============================================================================


class DispensaryLinkResponse(BaseModel):
    """Schema for dispensary strain link."""

    id: int
    dispensary_name: str
    dispensary_url: str
    menu_url: Optional[str]
    city: Optional[str]
    state: Optional[str]
    is_local: bool
    disclaimer: str
    last_verified_at: Optional[datetime]

    class Config:
        from_attributes = True


class PartnerResourceResponse(BaseModel):
    """Schema for partner resource response."""

    id: int
    name: str
    description: str
    partner_type: str
    organization_url: str
    phone: Optional[str]
    email: Optional[str]
    address: Optional[str]
    services_offered: List[str]
    accepts_medical_cannabis_patients: Optional[bool]
    provides_cannabis_consultations: Optional[bool]

    class Config:
        from_attributes = True


# ============================================================================
# RESEARCH SCHEMAS
# ============================================================================


class ResearchReferenceResponse(BaseModel):
    """Schema for research reference response."""

    id: int
    title: str
    authors: Optional[str]
    journal: Optional[str]
    publication_year: Optional[int]
    doi: Optional[str]
    pubmed_id: Optional[str]
    url: Optional[str]
    abstract: Optional[str]
    summary: Optional[str]
    topics: List[str]
    related_conditions: List[str]
    related_terpenes: List[str]
    is_featured: bool

    class Config:
        from_attributes = True


# ============================================================================
# ANALYTICS SCHEMAS (ANONYMIZED)
# ============================================================================


class PopularStrainStats(BaseModel):
    """Anonymized popular strain statistics."""

    strain_id: int
    strain_name: str
    view_count: int
    review_count: int
    average_rating: Optional[float]


class PopularSearchStats(BaseModel):
    """Anonymized popular search statistics."""

    term: str
    search_count: int
    search_type: str  # "effect", "condition", "flavor", "terpene"


class UsageReportResponse(BaseModel):
    """Anonymized usage report for collection development."""

    period_start: date
    period_end: date
    top_viewed_strains: List[PopularStrainStats]
    top_searched_effects: List[PopularSearchStats]
    top_searched_conditions: List[PopularSearchStats]
    total_strain_views: int
    total_searches: int
    total_reviews_submitted: int
    new_age_verifications: int
    popular_educational_content: List[EducationResourceSummary]


# ============================================================================
# MODERATION SCHEMAS
# ============================================================================


class ModerationQueueItem(BaseModel):
    """Schema for moderation queue item."""

    id: int
    content_type: str
    content_id: int
    status: ReviewStatus
    flag_count: int
    flag_reasons: List[str]
    priority: int
    assigned_to_id: Optional[int]
    created_at: datetime

    # Preview of content
    content_preview: Optional[str] = None
    author_name: Optional[str] = None

    class Config:
        from_attributes = True


class ContentReportCreate(BaseModel):
    """Schema for reporting content."""

    content_type: str = Field(..., pattern="^(review|thread|reply)$")
    content_id: int
    reason: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)


# ============================================================================
# STAFF TRAINING SCHEMAS
# ============================================================================


class StaffTrainingResponse(BaseModel):
    """Schema for staff training resource."""

    id: int
    title: str
    description: str
    content: str
    video_url: Optional[str]
    category: str
    difficulty_level: str
    is_required: bool

    class Config:
        from_attributes = True


# ============================================================================
# LEGAL AND DISCLAIMER SCHEMAS
# ============================================================================


class LegalDisclaimers(BaseModel):
    """All legal disclaimers for the cannabis section."""

    general_disclaimer: str = Field(
        default_factory=lambda: (
            f"The {get_settings().library_full_name} provides this cannabis information resource "
            "for educational purposes only. We do not sell, distribute, or facilitate the "
            "acquisition of cannabis products. All information is intended to help patrons "
            "make informed decisions in a legal market."
        )
    )
    medical_disclaimer: str = (
        "This information is not medical advice. Cannabis affects everyone differently. "
        "Always consult with a qualified healthcare provider before using cannabis for "
        "any medical condition."
    )
    age_disclaimer: str = (
        "You must be 21 years of age or older to access cannabis strain information. "
        "By accessing this content, you confirm that you are of legal age in your jurisdiction."
    )
    privacy_disclaimer: str = (
        "Your consumption logs and personal strain journals are completely private. "
        "This data is never shared, sold, or used for analytics. You may delete your "
        "data at any time."
    )
    state_law_summary: Optional[str] = None
    official_state_resources_url: Optional[str] = None
