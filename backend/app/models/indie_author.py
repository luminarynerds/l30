"""
Indie Author Portal Models

Models for indie ebook authors to upload and manage their content for library lending.
"""
from sqlalchemy import (
    CheckConstraint, Column, Integer, String, Text, Boolean, DateTime,
    ForeignKey, Enum as SQLEnum, JSON, Float, BigInteger
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from enum import Enum
from ..core.database import Base


# ============================================================================
# Enums
# ============================================================================

class AuthorVerificationStatus(str, Enum):
    """Status of author verification process"""
    PENDING = "pending"
    VERIFIED = "verified"
    REJECTED = "rejected"
    SUSPENDED = "suspended"


class AuthorApplicationStatus(str, Enum):
    """Status of the author application process"""
    SUBMITTED = "submitted"
    CALL_SCHEDULED = "call_scheduled"
    CALL_COMPLETED = "call_completed"
    APPROVED = "approved"
    DEFERRED = "deferred"
    REJECTED = "rejected"
    RESUBMITTED = "resubmitted"


class ApplicationRejectionType(str, Enum):
    """Rejection reasons — only for hard rejections, not deferrals"""
    CONTENT_VIOLATION = "content_violation"
    SUSPECTED_FRAUD = "suspected_fraud"


class EbookSubmissionStatus(str, Enum):
    """Status of ebook submission in review pipeline"""
    DRAFT = "draft"
    SUBMITTED = "submitted"
    AUTOMATED_REVIEW = "automated_review"
    STAFF_REVIEW = "staff_review"
    RETURNED = "returned"
    APPROVED = "approved"
    DECLINED = "declined"
    UNPUBLISHED = "unpublished"


class EbookFormat(str, Enum):
    """Supported ebook file formats"""
    PDF = "pdf"
    EPUB = "epub"
    MOBI = "mobi"
    AZW3 = "azw3"
    OTHER = "other"


class ContentRating(str, Enum):
    """Content rating for age-appropriateness - uses standard MPAA-style ratings"""
    G = "g"              # General Audiences - All ages
    PG = "pg"            # Parental Guidance - Some material may not be suitable for children
    PG13 = "pg13"        # Parents Strongly Cautioned - Some material may be inappropriate for children under 13
    R = "r"              # Restricted - Under 17 requires parent/guardian
    NC17 = "nc17"        # No one 17 and under admitted
    E = "e"              # Everyone (alternate)
    E10 = "e10"          # Everyone 10+ (alternate)
    T = "t"              # Teen (alternate)
    M = "m"              # Mature (alternate)
    AO = "ao"            # Adults Only (alternate)
    EXPLICIT = "explicit"  # Explicit content
    CLEAN = "clean"      # Clean/edited version
    UNRATED = "unrated"  # No rating assigned
    NOT_RATED = "not_rated"  # Explicitly not rated


class ReviewDecision(str, Enum):
    """Review decision types"""
    APPROVE = "approve"
    DECLINE = "decline"
    RETURN = "return"
    ESCALATE = "escalate"


class ReviewType(str, Enum):
    """Type of review performed"""
    AI_AUTO = "ai_auto"
    STAFF_MANUAL = "staff_manual"
    COMMUNITY_FLAG = "community_flag"


class BorrowStatus(str, Enum):
    """Status of an ebook borrow"""
    ACTIVE = "active"
    RETURNED = "returned"
    EXPIRED = "expired"


class FieldOrigin(str, Enum):
    """Origin of a MARC field (local vs. imported)"""
    LOCAL = "local"              # Created locally by staff
    IMPORTED = "imported"        # From Z39.50 or copy cataloging
    AUTO_GENERATED = "auto_generated"  # Generated automatically (leader, 008, control number)


class CoverArtOrigin(str, Enum):
    """Origin of cover art for rights verification"""
    ORIGINAL = "original"
    COMMISSIONED = "commissioned"
    LICENSED = "licensed"


# ============================================================================
# Models
# ============================================================================

class IndieAuthor(Base):
    """
    Indie author profile linked to a user account.
    Authors must be verified before their books can be published.
    """
    __tablename__ = "indie_authors"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True)

    # Author Profile
    pen_name = Column(String(255), nullable=False, index=True)
    bio = Column(Text, nullable=True)
    profile_image_url = Column(String(500), nullable=True)

    # External Links (for verification)
    website_url = Column(String(500), nullable=True)
    goodreads_url = Column(String(500), nullable=True)
    amazon_author_url = Column(String(500), nullable=True)

    # Verification
    verification_status = Column(
        SQLEnum(AuthorVerificationStatus, name="authorverificationstatus", create_type=False, values_callable=lambda x: [e.value for e in x]),
        default=AuthorVerificationStatus.PENDING,
        nullable=False,
        index=True
    )
    verification_score = Column(Float, default=0.0)  # AI-computed 0-100
    verification_notes = Column(Text, nullable=True)  # Internal notes
    verified_at = Column(DateTime(timezone=True), nullable=True)
    verified_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    # Author Agreement
    agreement_accepted = Column(Boolean, default=False, nullable=False)
    agreement_accepted_at = Column(DateTime(timezone=True), nullable=True)
    agreement_version = Column(String(20), nullable=True)  # e.g., "1.0"

    # Application Gate
    application_status = Column(
        SQLEnum(AuthorApplicationStatus, name="authorapplicationstatus", create_type=False,
                values_callable=lambda x: [e.value for e in x]),
        default=AuthorApplicationStatus.SUBMITTED,
        nullable=True,
        index=True
    )
    author_statement = Column(Text, nullable=True)  # 300+ chars, staff eyes only

    # Application Manuscript (watermarked review copy, separate from post-approval submissions)
    application_manuscript_path = Column(String(500), nullable=True)
    application_manuscript_hash = Column(String(64), nullable=True)
    application_manuscript_format = Column(String(10), nullable=True)  # pdf, epub
    application_manuscript_title = Column(String(500), nullable=True)
    application_manuscript_page_count = Column(Integer, nullable=True)
    application_manuscript_word_count = Column(Integer, nullable=True)

    # Review Call
    review_call_status = Column(String(20), nullable=True)  # not_scheduled, scheduled, completed, no_show
    review_call_scheduled_at = Column(DateTime(timezone=True), nullable=True)
    review_call_meeting_url = Column(String(500), nullable=True)
    review_call_notes = Column(Text, nullable=True)  # Staff notes after call, internal only
    review_call_completed_at = Column(DateTime(timezone=True), nullable=True)

    # Publish-Readiness Checklist (staff fills out)
    readiness_checklist = Column(JSON, nullable=True)
    # Format: {"has_cover_art": true, "has_back_blurb": false, "formatting_ok": true, ...}

    # Deferral / Rejection
    deferral_notes = Column(Text, nullable=True)  # Staff message to author explaining what needs work
    rejection_type = Column(String(30), nullable=True)  # content_violation, suspected_fraud
    application_decided_at = Column(DateTime(timezone=True), nullable=True)
    application_decided_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    # Stats (denormalized for performance)
    total_submissions = Column(Integer, default=0, nullable=False)
    approved_books = Column(Integer, default=0, nullable=False)
    rejected_books = Column(Integer, default=0, nullable=False)
    total_borrows = Column(Integer, default=0, nullable=False)

    # Trust Level (increases with successful publications)
    trust_level = Column(Integer, default=0, nullable=False)  # 0=new, 1=established, 2=trusted

    # Vetting Pipeline Fields
    resubmission_count = Column(Integer, default=0, nullable=False)
    resubmission_cooldown_until = Column(DateTime(timezone=True), nullable=True)
    marca_data = Column(JSON, nullable=True)  # Structured MARCA record
    marca_generated_at = Column(DateTime(timezone=True), nullable=True)
    last_decline_at = Column(DateTime(timezone=True), nullable=True)

    # Identity Verification Level (0=unverified, 1=identity, 2=payment-ready, 3=trusted)
    verification_level = Column(Integer, default=0, nullable=False)

    # Tax Compliance
    tax_id_type = Column(String(20), nullable=True)  # 'ssn', 'ein', 'itin', 'foreign'
    tax_id_hash = Column(String(64), nullable=True)  # SHA256 hash of tax ID
    tax_id_verified_at = Column(DateTime(timezone=True), nullable=True)
    w9_signed_at = Column(DateTime(timezone=True), nullable=True)
    w9_valid_until = Column(DateTime(timezone=True), nullable=True)
    is_backup_withholding_applicable = Column(Boolean, default=False, nullable=False)

    # Stripe Connect (Zero-knowledge banking: only IDs stored, not banking data)
    stripe_account_id = Column(String(255), nullable=True, unique=True, index=True)  # Stripe's account ID
    stripe_connected_at = Column(DateTime(timezone=True), nullable=True)  # When they connected
    stripe_verified = Column(Boolean, default=False, nullable=False)  # Stripe completed verification
    stripe_charges_enabled = Column(Boolean, default=False, nullable=False)  # Can receive transfers
    stripe_oauth_state = Column(String(255), nullable=True)  # Temporary state for OAuth (cleared after use)

    # Pinned ebook (engagement platform)
    pinned_ebook_id = Column(Integer, ForeignKey("indie_ebooks.id", ondelete="SET NULL"), nullable=True)

    # Timestamps, server_default=func.now())

    # Relationships
    user = relationship("User", foreign_keys=[user_id], back_populates="indie_author")
    verified_by = relationship("User", foreign_keys=[verified_by_id])
    application_decided_by = relationship("User", foreign_keys=[application_decided_by_id])
    ebooks = relationship("IndieEbook", back_populates="author", foreign_keys="[IndieEbook.author_id]", cascade="all, delete-orphan")

    # Analytics relationships (from indie_analytics module)
    dashboard = relationship("AuthorDashboard", back_populates="author", uselist=False, cascade="all, delete-orphan")
    metrics = relationship("AuthorMetrics", back_populates="author", cascade="all, delete-orphan")
    book_analytics = relationship("BookAnalytics", back_populates="author", cascade="all, delete-orphan")
    content_performance = relationship("ContentPerformance", back_populates="author", cascade="all, delete-orphan")
    audience_demographics = relationship("AudienceDemographics", back_populates="author", cascade="all, delete-orphan")
    genre_analysis = relationship("GenreAnalysis", back_populates="author", cascade="all, delete-orphan")
    analytics_reports = relationship("AnalyticsReport", back_populates="author", cascade="all, delete-orphan")
    recommendations = relationship("RecommendationEngine", back_populates="author", cascade="all, delete-orphan")
    export_jobs = relationship("ExportJob", back_populates="author", cascade="all, delete-orphan")

    # Engagement platform
    pinned_ebook = relationship("IndieEbook", foreign_keys=[pinned_ebook_id])
    updates = relationship("AuthorUpdate", back_populates="author", lazy="dynamic")
    followers = relationship("PatronAuthorFollow", back_populates="author", lazy="dynamic")
    indie_followers = relationship("IndieAuthorFollow", back_populates="author", lazy="select")


class IndieEbook(Base):
    """
    Indie ebook submission with full metadata and review tracking.
    """
    __tablename__ = "indie_ebooks"

    id = Column(Integer, primary_key=True, index=True)
    author_id = Column(Integer, ForeignKey("indie_authors.id", ondelete="CASCADE"), nullable=False, index=True)

    # Basic Metadata
    title = Column(String(500), nullable=False, index=True)
    description = Column(Text, nullable=False, index=True)
    cover_url = Column(Text, nullable=True)

    # File Information
    file_path = Column(String(500), nullable=True)  # Storage path
    file_format = Column(
        SQLEnum(EbookFormat, name="ebookformat", create_type=False, values_callable=lambda x: [e.value for e in x]),
        nullable=True
    )
    file_size_bytes = Column(BigInteger, nullable=True)
    file_hash = Column(String(64), nullable=True, index=True)  # SHA-256 for deduplication
    original_filename = Column(String(255), nullable=True)

    # Book Metadata
    isbn = Column(String(20), nullable=True, index=True)
    language = Column(String(10), default="en", nullable=False)
    genre = Column(String(100), nullable=True, index=True)
    subjects = Column(JSON, default=list)  # List of subject tags
    word_count = Column(Integer, nullable=True)
    page_count_estimate = Column(Integer, nullable=True)
    publication_year = Column(Integer, nullable=True)

    # Content Rating
    content_rating = Column(
        SQLEnum(ContentRating, name="contentrating", create_type=False, values_callable=lambda x: [e.value for e in x]),
        default=ContentRating.G,
        nullable=False,
        index=True
    )
    content_warnings = Column(JSON, default=list)  # List of content warnings

    # Submission Pipeline
    submission_status = Column(
        SQLEnum(EbookSubmissionStatus, name="ebooksubmissionstatus", create_type=False, values_callable=lambda x: [e.value for e in x]),
        default=EbookSubmissionStatus.DRAFT,
        nullable=False,
        index=True
    )
    submitted_at = Column(DateTime(timezone=True), nullable=True)

    # AI Review Results
    ai_quality_score = Column(Float, nullable=True)  # 0-100
    ai_review_notes = Column(JSON, nullable=True)  # Detailed AI analysis
    ai_reviewed_at = Column(DateTime(timezone=True), nullable=True)
    ai_flagged_issues = Column(JSON, default=list)  # List of issues found

    # Accessibility (parallel to AI review)
    accessibility_score = Column(Float, nullable=True)  # 0-100
    accessibility_reviewed_at = Column(DateTime(timezone=True), nullable=True)
    accessibility_metadata = Column(JSON, nullable=True)

    # Staff Review
    staff_reviewer_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    staff_review_notes = Column(Text, nullable=True)
    staff_reviewed_at = Column(DateTime(timezone=True), nullable=True)

    # Final Decision
    approved_at = Column(DateTime(timezone=True), nullable=True)
    rejected_at = Column(DateTime(timezone=True), nullable=True)
    rejection_reason = Column(Text, nullable=True)

    # Purchase Link (external URL where readers can buy the book)
    purchase_url = Column(String(500), nullable=True)

    # Buy It Now trigger override (null = use org config, True = always show, False = never show)
    buy_now_override = Column(Boolean, nullable=True, default=None, doc="Per-title Buy It Now override. null=auto, True=force on, False=force off")

    # Lending Configuration
    lending_enabled = Column(Boolean, default=True, nullable=False)
    total_copies = Column(Integer, default=5, nullable=False)  # Virtual copies available
    borrow_duration_days = Column(Integer, default=14, nullable=False)

    # Stats (denormalized)
    total_borrows = Column(Integer, default=0, nullable=False)
    current_borrows = Column(Integer, default=0, nullable=False)
    average_rating = Column(Float, nullable=True)
    rating_count = Column(Integer, default=0, nullable=False)

    # LiberLibrary cross-reference
    liberlibrary_ebook_id = Column(Integer, nullable=True, unique=True, index=True)

    # Preorder / Catalog Shelf
    is_preorder = Column(Boolean, default=False, nullable=False, index=True)
    preorder_release_date = Column(DateTime(timezone=True), nullable=True)
    catalog_item_id = Column(Integer, ForeignKey("catalog_items.id", ondelete="SET NULL"), nullable=True, index=True)

    # Vetting Pipeline Fields
    cover_art_origin = Column(
        SQLEnum(CoverArtOrigin, name="coverartorigin", create_type=False,
                values_callable=lambda x: [e.value for e in x]),
        nullable=True
    )
    cover_proof_path = Column(String(500), nullable=True)
    revision_count = Column(Integer, default=0, nullable=False)
    license_type = Column(String(50), default="CC-BY-NC-ND-4.0", nullable=False)

    # Automated Review Results (aggregated from all parallel tracks)
    automated_review_results = Column(JSON, nullable=True)
    traffic_light = Column(String(10), nullable=True)  # "green", "yellow", "red"
    content_text_hash = Column(String(128), nullable=True, index=True)  # SimHash for dedup

    # Staff curation
    is_featured = Column(Boolean, default=False, nullable=False, index=True)
    is_staff_pick = Column(Boolean, default=False, nullable=False, index=True)
    featured_order = Column(Integer, default=0, nullable=False)
    staff_pick_order = Column(Integer, default=0, nullable=False)
    curated_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    curated_at = Column(DateTime(timezone=True), nullable=True)

    # MARC Cataloging Fields (staff-enhanced)
    marc_leader = Column(String(24), nullable=True)  # MARC leader field
    marc_008 = Column(String(40), nullable=True)  # Fixed-length data elements
    lcsh_subjects = Column(JSON, default=list)  # Library of Congress Subject Headings (650)
    lc_call_number = Column(String(50), nullable=True)  # LC Call Number (050)
    dewey_number = Column(String(20), nullable=True)  # Dewey Decimal (082)
    marc_notes = Column(JSON, default=list)  # Additional MARC notes (5xx fields)
    cataloged_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    cataloged_at = Column(DateTime(timezone=True), nullable=True)
    marc_exported = Column(Boolean, default=False, nullable=False)
    marc_exported_at = Column(DateTime(timezone=True), nullable=True)

    # Field Origin Tracking (for local field protection during overlay)
    marc_field_metadata = Column(JSON, default=dict)  # Tracks origin/protection of each field
    # Format: {"650": {"origin": "local", "protected": true, "created_by": 5, "created_at": "2026-02-04T..."}}

    # Z39.50 Overlay History
    last_overlay_source = Column(String(100), nullable=True)  # "loc" or "oclc"
    last_overlay_at = Column(DateTime(timezone=True), nullable=True)
    overlay_history = Column(JSON, default=list)  # List of all overlay operations

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    author = relationship("IndieAuthor", back_populates="ebooks", foreign_keys=[author_id])
    staff_reviewer = relationship("User", foreign_keys=[staff_reviewer_id])
    cataloged_by = relationship("User", foreign_keys=[cataloged_by_id])
    catalog_item = relationship("CatalogItem", foreign_keys=[catalog_item_id])
    reviews = relationship("EbookSubmissionReview", back_populates="ebook", cascade="all, delete-orphan")
    borrows = relationship("IndieEbookBorrow", back_populates="ebook", cascade="all, delete-orphan")

    # Analytics relationships (from indie_analytics module)
    analytics = relationship("BookAnalytics", back_populates="ebook", cascade="all, delete-orphan")
    performance = relationship("ContentPerformance", back_populates="ebook", cascade="all, delete-orphan")
    demographics = relationship("AudienceDemographics", back_populates="ebook", cascade="all, delete-orphan")
    recommendations = relationship("RecommendationEngine", back_populates="ebook", cascade="all, delete-orphan")
    versions = relationship("IndieEbookVersion", back_populates="ebook", cascade="all, delete-orphan", order_by="IndieEbookVersion.version_number.desc()")

    __table_args__ = (
        CheckConstraint(
            "total_copies >= 0",
            name="ck_indie_ebook_total_copies_non_negative",
        ),
        CheckConstraint(
            "current_borrows >= 0",
            name="ck_indie_ebook_current_borrows_non_negative",
        ),
        CheckConstraint(
            "borrow_duration_days > 0",
            name="ck_indie_ebook_borrow_duration_positive",
        ),
        CheckConstraint(
            "publication_year IS NULL OR (publication_year >= 1000 AND publication_year <= 2100)",
            name="ck_indie_ebook_publication_year_range",
        ),
        CheckConstraint(
            "rating_count >= 0",
            name="ck_indie_ebook_rating_count_non_negative",
        ),
        CheckConstraint(
            "total_borrows >= 0",
            name="ck_indie_ebook_total_borrows_non_negative",
        ),
    )

    @property
    def available_copies(self) -> int:
        """Calculate available copies for borrowing"""
        return max(0, self.total_copies - self.current_borrows)

    @property
    def is_available(self) -> bool:
        """Check if book is available for borrowing"""
        return (
            self.submission_status == EbookSubmissionStatus.APPROVED and
            self.lending_enabled and
            self.available_copies > 0
        )


class EbookSubmissionReview(Base):
    """
    Track all reviews (AI and manual) for an ebook submission.
    Provides audit trail for the review process.
    """
    __tablename__ = "ebook_submission_reviews"

    id = Column(Integer, primary_key=True, index=True)
    ebook_id = Column(Integer, ForeignKey("indie_ebooks.id", ondelete="CASCADE"), nullable=False, index=True)

    # Review Details
    review_type = Column(
        SQLEnum(ReviewType, name="reviewtype", create_type=False, values_callable=lambda x: [e.value for e in x]),
        nullable=False
    )
    reviewer_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)  # Null for AI reviews

    # Decision
    decision = Column(
        SQLEnum(ReviewDecision, name="reviewdecision", create_type=False, values_callable=lambda x: [e.value for e in x]),
        nullable=False
    )

    # Details
    notes = Column(Text, nullable=True)
    ai_analysis = Column(JSON, nullable=True)  # Structured AI analysis data
    flagged_content = Column(JSON, nullable=True)  # Specific content flagged

    # Timestamps, server_default=func.now())

    # Relationships
    ebook = relationship("IndieEbook", back_populates="reviews")
    reviewer = relationship("User", foreign_keys=[reviewer_id])


class IndieEbookBorrow(Base):
    """
    Track individual borrows of indie ebooks.
    Implements the limited copies lending model.
    Includes reader ratings/reviews with soft delete capability.
    """
    __tablename__ = "indie_ebook_borrows"

    id = Column(Integer, primary_key=True, index=True)
    ebook_id = Column(Integer, ForeignKey("indie_ebooks.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    # Borrow Timeline
    borrowed_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    due_at = Column(DateTime(timezone=True), nullable=False)
    returned_at = Column(DateTime(timezone=True), nullable=True)

    # Status
    status = Column(
        SQLEnum(BorrowStatus, name="borrowstatus", create_type=False, values_callable=lambda x: [e.value for e in x]),
        default=BorrowStatus.ACTIVE,
        nullable=False,
        index=True
    )

    # LiberLibrary cross-reference
    liberlibrary_borrow_id = Column(Integer, nullable=True)

    # Access Control (DRM-lite)
    access_token = Column(String(64), unique=True, nullable=False, index=True)
    download_count = Column(Integer, default=0, nullable=False)
    max_downloads = Column(Integer, default=5, nullable=False)  # Limit re-downloads

    # Rating (optional, after return)
    rating = Column(Integer, nullable=True)  # 1-5 stars
    review_text = Column(Text, nullable=True)  # Optional review comments
    review_submitted_at = Column(DateTime(timezone=True), nullable=True)

    # Deletion tracking (soft delete for reviews)
    is_review_deleted = Column(Boolean, default=False, index=True)
    review_deleted_at = Column(DateTime(timezone=True), nullable=True)
    review_deleted_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    deletion_reason = Column(String(500), nullable=True)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    __table_args__ = (
        CheckConstraint(
            "returned_at IS NULL OR returned_at >= borrowed_at",
            name="ck_indie_ebook_borrow_return_after_borrow",
        ),
        CheckConstraint(
            "rating IS NULL OR (rating >= 1 AND rating <= 5)",
            name="ck_indie_ebook_borrow_rating_range",
        ),
        CheckConstraint(
            "download_count >= 0",
            name="ck_indie_ebook_borrow_download_count_non_negative",
        ),
        CheckConstraint(
            "max_downloads > 0",
            name="ck_indie_ebook_borrow_max_downloads_positive",
        ),
    )

    # Relationships
    ebook = relationship("IndieEbook", back_populates="borrows")
    user = relationship("User", foreign_keys=[user_id], backref="indie_ebook_borrows")
    review_deleted_by = relationship("User", foreign_keys=[review_deleted_by_id])

    def is_active(self) -> bool:
        """Check if borrow is currently active"""
        from datetime import datetime, timezone
        if self.status != BorrowStatus.ACTIVE:
            return False
        if self.returned_at:
            return False
        return datetime.now(timezone.utc) < self.due_at

    def can_delete_review(self, user_id: int, user_role: str) -> bool:
        """Check if a user can delete this review"""
        from datetime import datetime, timedelta, timezone
        # Staff can always delete
        if user_role in ["staff", "admin", "super_admin", "director"]:
            return True
        # Author can only delete within 24 hours of posting
        if self.user_id == user_id and self.review_submitted_at:
            time_elapsed = datetime.now(timezone.utc) - self.review_submitted_at
            return time_elapsed <= timedelta(hours=24)
        return False


class IndieEbookWaitlist(Base):
    """
    Waitlist for ebooks when all copies are borrowed.
    """
    __tablename__ = "indie_ebook_waitlist"

    id = Column(Integer, primary_key=True, index=True)
    ebook_id = Column(Integer, ForeignKey("indie_ebooks.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    # Queue Position
    position = Column(Integer, nullable=False)

    # Notification
    notified_at = Column(DateTime(timezone=True), nullable=True)
    notification_expires_at = Column(DateTime(timezone=True), nullable=True)  # Time to claim

    # Timestamps, server_default=func.now())

    # Relationships
    ebook = relationship("IndieEbook")
    user = relationship("User")


class IndieEbookVersion(Base):
    """
    Track version history for indie ebook edits.
    Stores snapshots of changed fields to enable audit trails and rollbacks.
    """
    __tablename__ = "indie_ebook_versions"

    id = Column(Integer, primary_key=True, index=True)
    ebook_id = Column(Integer, ForeignKey("indie_ebooks.id", ondelete="CASCADE"), nullable=False, index=True)

    # Version tracking
    version_number = Column(Integer, nullable=False)  # Sequential version number for this ebook

    # Snapshot of all versioned fields at the time of change
    snapshot = Column(JSON, nullable=False)  # Full state of versioned fields before the change

    # What changed in this edit
    changed_fields = Column(JSON, nullable=False)  # List of field names that were modified

    # Who made the change and when
    changed_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    changed_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Optional change description
    change_reason = Column(String(500), nullable=True)

    # Metadata
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    ebook = relationship("IndieEbook", back_populates="versions")
    changed_by = relationship("User", foreign_keys=[changed_by_id])

    # Fields that are tracked in version history
    VERSIONED_FIELDS = [
        'title', 'description', 'cover_url', 'genre', 'subjects',
        'language', 'isbn', 'publication_year', 'content_rating', 'content_warnings'
    ]


class PublicDomainHash(Base):
    """
    Store hashes of known public domain works to prevent
    people from uploading them as their own.
    """
    __tablename__ = "public_domain_hashes"

    id = Column(Integer, primary_key=True, index=True)
    file_hash = Column(String(64), unique=True, nullable=False, index=True)
    title = Column(String(500), nullable=False)
    author = Column(String(255), nullable=True)
    source = Column(String(100), nullable=True)  # e.g., "Project Gutenberg"


# ============================================================================
# Royalty & Payment Models
# ============================================================================

class RoyaltyTransactionStatus(str, Enum):
    """Status of a royalty transaction"""
    PENDING = "pending"           # Calculated but not yet confirmed
    EARNED = "earned"             # Confirmed, waiting for payout batch
    PAID = "paid"                 # Successfully paid to author
    CLAWED_BACK = "clawed_back"   # Reversed due to refund


class RoyaltyTransaction(Base):
    """
    Track individual royalty transactions from ebook checkouts.
    Each successful borrow (when returned) generates a royalty transaction.
    """
    __tablename__ = "royalty_transactions"

    id = Column(Integer, primary_key=True, index=True)
    author_id = Column(Integer, ForeignKey("indie_authors.id", ondelete="CASCADE"), nullable=False, index=True)
    ebook_id = Column(Integer, ForeignKey("indie_ebooks.id", ondelete="CASCADE"), nullable=False, index=True)
    borrow_id = Column(Integer, ForeignKey("indie_ebook_borrows.id", ondelete="CASCADE"), nullable=True, unique=True, index=True)

    # Royalty Details
    amount = Column(Float, nullable=False)  # Royalty amount in dollars
    royalty_rate = Column(Float, nullable=False)  # The rate used ($0.15, etc)
    status = Column(
        SQLEnum(RoyaltyTransactionStatus, name="royaltytransactionstatus", create_type=False, values_callable=lambda x: [e.value for e in x]),
        default=RoyaltyTransactionStatus.PENDING,
        nullable=False,
        index=True
    )

    # Timing
    transaction_date = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    paid_date = Column(DateTime(timezone=True), nullable=True)

    # Notes (for audit trail)
    notes = Column(Text, nullable=True)

    # Metadata
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    author = relationship("IndieAuthor")
    ebook = relationship("IndieEbook")
    borrow = relationship("IndieEbookBorrow")


class AuthorBalance(Base):
    """
    Denormalized balance tracking for each author.
    Updated whenever royalty transactions are created/modified.
    Improves query performance for author earnings dashboards.
    """
    __tablename__ = "author_balances"

    id = Column(Integer, primary_key=True, index=True)
    author_id = Column(Integer, ForeignKey("indie_authors.id", ondelete="CASCADE"), nullable=False, unique=True, index=True)

    # Running totals
    available_balance = Column(Float, default=0.0, nullable=False)  # Earnings not yet paid
    paid_balance = Column(Float, default=0.0, nullable=False)       # Lifetime earnings paid out
    pending_payout_amount = Column(Float, default=0.0, nullable=False)  # Amount in active payout request

    # Statistics
    total_transactions = Column(Integer, default=0, nullable=False)
    total_checkouts = Column(Integer, default=0, nullable=False)

    # Timestamps, server_default=func.now())
    last_payout_date = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    author = relationship("IndieAuthor")


class AuthorPayoutHistory(Base):
    """
    Track individual payout transactions to authors.
    Records of money actually transferred to their Stripe accounts.
    """
    __tablename__ = "author_payout_history"

    id = Column(Integer, primary_key=True, index=True)
    author_id = Column(Integer, ForeignKey("indie_authors.id", ondelete="CASCADE"), nullable=False, index=True)

    # Payout Details
    amount = Column(Float, nullable=False)  # Amount paid
    stripe_transfer_id = Column(String(255), unique=True, nullable=True)  # Stripe transfer ID

    # Status
    status = Column(String(50), nullable=False, index=True)  # success, failed, pending
    error_message = Column(Text, nullable=True)  # If failed, why

    # Timing
    requested_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    processed_at = Column(DateTime(timezone=True), nullable=True)  # When transfer completed

    # Metadata
    transaction_count = Column(Integer, default=1)  # How many checkouts rolled up
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    author = relationship("IndieAuthor")


class PayoutFrequency(str, Enum):
    """How often author wants payouts"""
    MANUAL = "manual"      # Only when admin processes
    WEEKLY = "weekly"      # Every Sunday
    BIWEEKLY = "biweekly"  # Every other Sunday
    MONTHLY = "monthly"    # Last day of month
    QUARTERLY = "quarterly"  # Last day of quarter


class AuthorPayoutSettings(Base):
    """
    Author preferences for how they receive royalty payouts.
    Controls frequency, minimum amounts, notification preferences, etc.
    """
    __tablename__ = "author_payout_settings"

    id = Column(Integer, primary_key=True, index=True)
    author_id = Column(Integer, ForeignKey("indie_authors.id", ondelete="CASCADE"), nullable=False, unique=True, index=True)

    # Payout Preferences
    payout_frequency = Column(
        SQLEnum(PayoutFrequency, name="payoutfrequency", create_type=False, values_callable=lambda x: [e.value for e in x]),
        default=PayoutFrequency.MANUAL,
        nullable=False
    )
    minimum_payout_amount = Column(Float, default=25.0, nullable=False)  # Don't payout if less than this

    # Notification Preferences
    notify_on_payout = Column(Boolean, default=True, nullable=False)  # Email when paid
    notify_on_checkout = Column(Boolean, default=False, nullable=False)  # Email every checkout
    notify_earnings_summary = Column(Boolean, default=True, nullable=False)  # Weekly/monthly summary

    # Contact
    notification_email = Column(String(255), nullable=True)  # Override user email if different

    # Timestamps, server_default=func.now())

    # Relationships
    author = relationship("IndieAuthor")


class RoyaltyAuditLog(Base):
    """Audit log for royalty-related changes including withholdings."""
    __tablename__ = "royalty_audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    author_id = Column(Integer, ForeignKey("indie_authors.id", ondelete="CASCADE"), nullable=False, index=True)
    change_type = Column(String(50), nullable=False, index=True)  # 'withheld', 'adjusted', etc.
    old_value = Column(Float, nullable=True)
    new_value = Column(Float, nullable=True)
    withholding_type = Column(String(50), nullable=True)  # 'backup', 'fatca', 'state', 'other'
    withholding_amount = Column(Float, nullable=True)
    reason = Column(Text, nullable=True)
    changed_by = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    author = relationship("IndieAuthor")


class RoyaltyDispute(Base):
    """Track disputed royalty transactions."""
    __tablename__ = "royalty_disputes"

    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(Integer, ForeignKey("royalty_transactions.id", ondelete="CASCADE"), nullable=False, index=True)
    author_id = Column(Integer, ForeignKey("indie_authors.id", ondelete="CASCADE"), nullable=False, index=True)
    dispute_reason = Column(Text, nullable=False)
    amount_disputed = Column(Float, nullable=False)
    holdback_amount = Column(Float, nullable=True)
    status = Column(String(50), default="open", nullable=False, index=True)  # 'open', 'resolved', 'rejected'
    resolution_notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    resolved_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    author = relationship("IndieAuthor")
    transaction = relationship("RoyaltyTransaction")
