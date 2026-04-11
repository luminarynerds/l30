"""
Privacy Ledger Models - Consent Records, Data Sharing Log, Data Corrections

These models support data subject rights under privacy law:
- ConsentRecord: Proves when, how, and for what purpose consent was given/withdrawn
- DataSharingLog: Tracks every instance of patron data shared with third parties
- DataCorrectionLog: Maintains an edit trail when patron data is corrected
"""

from enum import Enum

from sqlalchemy import Boolean, Column, DateTime, Index, Integer, String, Text
from sqlalchemy import Enum as SQLEnum
from sqlalchemy import ForeignKey
from sqlalchemy.dialects.postgresql import JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


# =============================================================================
# Enums
# =============================================================================


class ConsentType(str, Enum):
    """Types of consent a patron may grant or withdraw."""
    ACCOUNT_CREATION = "ACCOUNT_CREATION"
    READING_HISTORY_TRACKING = "READING_HISTORY_TRACKING"
    EMAIL_NOTIFICATIONS = "EMAIL_NOTIFICATIONS"
    SMS_NOTIFICATIONS = "SMS_NOTIFICATIONS"
    MARKETING_COMMUNICATIONS = "MARKETING_COMMUNICATIONS"
    DATA_ANALYTICS = "DATA_ANALYTICS"
    THIRD_PARTY_SHARING = "THIRD_PARTY_SHARING"
    PARENTAL_CONSENT = "PARENTAL_CONSENT"
    PHOTO_RELEASE = "PHOTO_RELEASE"
    EVENT_PHOTOGRAPHY = "EVENT_PHOTOGRAPHY"
    STAFF_ACCESS_TO_HISTORY = "STAFF_ACCESS_TO_HISTORY"


class ConsentMethod(str, Enum):
    """How consent was captured."""
    WEB_FORM = "WEB_FORM"
    IN_PERSON = "IN_PERSON"
    EMAIL_CONFIRMATION = "EMAIL_CONFIRMATION"
    PHONE = "PHONE"
    PAPER_FORM = "PAPER_FORM"
    API = "API"
    IMPLICIT_ACCOUNT_CREATION = "IMPLICIT_ACCOUNT_CREATION"


class ConsentStatus(str, Enum):
    """Current status of a consent record."""
    GRANTED = "GRANTED"
    WITHDRAWN = "WITHDRAWN"
    EXPIRED = "EXPIRED"


class DataSharingPurpose(str, Enum):
    """Purpose for sharing data with a third party."""
    LAW_ENFORCEMENT_REQUEST = "LAW_ENFORCEMENT_REQUEST"
    INTERLIBRARY_LOAN = "INTERLIBRARY_LOAN"
    PAYMENT_PROCESSING = "PAYMENT_PROCESSING"
    EMAIL_DELIVERY = "EMAIL_DELIVERY"
    SMS_DELIVERY = "SMS_DELIVERY"
    ANALYTICS = "ANALYTICS"
    CONSORTIUM_SHARING = "CONSORTIUM_SHARING"
    COLLECTION_AGENCY = "COLLECTION_AGENCY"
    INSURANCE_CLAIM = "INSURANCE_CLAIM"
    LEGAL_COMPLIANCE = "LEGAL_COMPLIANCE"


class CorrectionStatus(str, Enum):
    """Status of a data correction request."""
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    APPLIED = "APPLIED"
    REJECTED = "REJECTED"


# =============================================================================
# Models
# =============================================================================


class ConsentRecord(Base):
    """
    Immutable ledger of consent given or withdrawn by patrons.

    Each row records a single consent event. To determine current consent status,
    query the most recent record for a given (user_id, consent_type) pair.

    Privacy law requires that we can prove:
    - What the patron consented to
    - When consent was given
    - How consent was captured (method)
    - The specific policy version they agreed to
    - When/if consent was withdrawn
    """
    __tablename__ = "consent_records"

    __table_args__ = (
        Index("ix_consent_records_user_type", "user_id", "consent_type"),
        Index("ix_consent_records_user_status", "user_id", "status"),
    )

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    consent_type = Column(
        SQLEnum(ConsentType, name="consenttype", create_type=False, values_callable=lambda x: [e.value for e in x]),
        nullable=False,
    )

    status = Column(
        SQLEnum(ConsentStatus, name="consentstatus", create_type=False, values_callable=lambda x: [e.value for e in x]),
        nullable=False,
    )

    method = Column(
        SQLEnum(ConsentMethod, name="consentmethod", create_type=False, values_callable=lambda x: [e.value for e in x]),
        nullable=False,
    )

    # The version of the privacy policy or terms the patron agreed to
    policy_version = Column(String(50), nullable=True)

    # IP address from which consent was given (for web-based consent)
    ip_address = Column(String(45), nullable=True)

    # User agent string (for web-based consent)
    user_agent = Column(String(500), nullable=True)

    # Free-text details (e.g., specific wording shown, staff notes)
    details = Column(JSON, nullable=True)

    # Staff member who recorded consent (for in-person consent)
    recorded_by_staff_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )

    # When consent expires (if applicable)
    expires_at = Column(DateTime(timezone=True), nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
        index=True,
    )

    # Relationships
    user = relationship("User", foreign_keys=[user_id])
    recorded_by = relationship("User", foreign_keys=[recorded_by_staff_id])


class DataSharingLog(Base):
    """
    Log of every instance where patron data was shared with a third party.

    Answers the question: "Who have you shared my data with?"

    Each record documents:
    - Which patron's data was shared
    - With whom it was shared (recipient)
    - What data was shared (data_categories)
    - Why it was shared (purpose)
    - The legal basis for sharing
    - Whether patron was notified
    """
    __tablename__ = "data_sharing_logs"

    __table_args__ = (
        Index("ix_data_sharing_user_created", "user_id", "created_at"),
    )

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    # Who received the data
    recipient_name = Column(String(255), nullable=False)
    recipient_type = Column(String(100), nullable=True)  # e.g., "law_enforcement", "vendor", "consortium"

    purpose = Column(
        SQLEnum(DataSharingPurpose, name="datasharingpurpose", create_type=False, values_callable=lambda x: [e.value for e in x]),
        nullable=False,
    )

    # What data was shared (list of field/category names)
    data_categories = Column(JSON, nullable=False)  # e.g., ["name", "email", "checkout_history"]

    # Legal basis for sharing
    legal_basis = Column(String(255), nullable=True)  # e.g., "court_order", "patron_consent", "contractual_necessity"

    # Reference to the triggering event (e.g., law enforcement request ID, ILL ID)
    reference_id = Column(String(255), nullable=True)
    reference_type = Column(String(100), nullable=True)  # e.g., "law_enforcement_request", "interlibrary_loan"

    # Whether the patron was notified (and when)
    patron_notified = Column(Boolean, default=False, nullable=False)
    patron_notified_at = Column(DateTime(timezone=True), nullable=True)

    # Staff member who authorized/performed the sharing
    shared_by_staff_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )

    # Additional context
    notes = Column(Text, nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
        index=True,
    )

    # Relationships
    user = relationship("User", foreign_keys=[user_id])
    shared_by = relationship("User", foreign_keys=[shared_by_staff_id])


class DataCorrectionLog(Base):
    """
    Audit trail for data corrections made to patron records.

    Answers the question: "Correct this wrong data" with a full edit trail
    showing what was changed, when, by whom, and why.

    Each record captures the before/after state of a specific field correction.
    """
    __tablename__ = "data_correction_logs"

    __table_args__ = (
        Index("ix_data_correction_user_created", "user_id", "created_at"),
        Index("ix_data_correction_status", "status"),
    )

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    # Which field was corrected
    field_name = Column(String(100), nullable=False)

    # Before and after values
    old_value = Column(Text, nullable=True)
    new_value = Column(Text, nullable=True)

    # Why the correction was made
    reason = Column(Text, nullable=False)

    status = Column(
        SQLEnum(CorrectionStatus, name="correctionstatus", create_type=False, values_callable=lambda x: [e.value for e in x]),
        nullable=False,
        default=CorrectionStatus.PENDING,
    )

    # Who requested the correction (patron themselves or staff on their behalf)
    requested_by_user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )

    # Who approved/applied the correction (staff)
    processed_by_staff_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )

    # When it was processed
    processed_at = Column(DateTime(timezone=True), nullable=True)

    # Staff notes on why correction was approved/rejected
    staff_notes = Column(Text, nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
        index=True,
    )

    # Relationships
    user = relationship("User", foreign_keys=[user_id])
    requested_by = relationship("User", foreign_keys=[requested_by_user_id])
    processed_by = relationship("User", foreign_keys=[processed_by_staff_id])
