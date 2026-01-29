from enum import Enum

from sqlalchemy import Boolean, Column, Date, DateTime
from sqlalchemy import Enum as SQLEnum
from sqlalchemy import ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


# COPPA age threshold - users under this age require parental consent
COPPA_AGE_THRESHOLD = 13


class UserRole(str, Enum):
    SUPER_ADMIN = "SUPER_ADMIN"
    ADMIN = "ADMIN"
    STAFF = "STAFF"
    PATRON = "PATRON"
    CHILD = "CHILD"
    BOOKMOBILE = "BOOKMOBILE"
    HOMEBOND = "HOMEBOND"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)

    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=False)

    role = Column(SQLEnum(UserRole), default=UserRole.PATRON, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)

    # Library card for patrons
    library_card = Column(String(50), unique=True, index=True, nullable=True)

    # Patron contact info
    phone = Column(String(20), nullable=True)
    address = Column(Text, nullable=True)

    # Enhanced patron fields
    emergency_contact_name = Column(String(200), nullable=True)
    emergency_contact_phone = Column(String(20), nullable=True)
    preferred_contact_method = Column(String(20), nullable=True)  # email, phone, mail
    language_preference = Column(String(50), nullable=True)
    accessibility_needs = Column(Text, nullable=True)
    patron_type = Column(String(20), nullable=True)  # adult, teen, child
    custom_fields = Column(Text, nullable=True)  # JSON string for key-value pairs
    photo_url = Column(Text, nullable=True)  # Base64 or URL to photo

    # COPPA Compliance - Age verification and parental consent
    date_of_birth = Column(Date, nullable=True)
    parent_guardian_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    parental_consent_given = Column(Boolean, default=False, nullable=False)
    parental_consent_date = Column(DateTime(timezone=True), nullable=True)
    parental_consent_email = Column(String(255), nullable=True)
    parental_consent_token = Column(String(255), nullable=True, index=True)
    parental_consent_token_expires = Column(DateTime(timezone=True), nullable=True)

    # GDPR - Data deletion request tracking
    deletion_requested_at = Column(DateTime(timezone=True), nullable=True)
    deletion_scheduled_for = Column(DateTime(timezone=True), nullable=True)

    # Reading minutes (for children)
    reading_minutes_owed = Column(Integer, default=0, nullable=False)
    reading_minutes_logged = Column(Integer, default=0, nullable=False)

    # Account lockout (added in 009)
    failed_login_attempts = Column(Integer, default=0, nullable=False)
    locked_until = Column(DateTime(timezone=True), nullable=True)

    # Password reset (added in 009)
    reset_token = Column(String(255), nullable=True, index=True)
    reset_token_expires = Column(DateTime(timezone=True), nullable=True)

    # Email verification (added in 009)
    email_verified = Column(Boolean, default=False, nullable=False)
    verification_token = Column(String(255), nullable=True)
    verification_token_expires = Column(DateTime(timezone=True), nullable=True)

    # Privacy settings
    track_reading_history = Column(Boolean, default=False, nullable=False)

    # Login tracking
    last_login = Column(DateTime(timezone=True), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    refresh_tokens = relationship(
        "RefreshToken", back_populates="user", cascade="all, delete-orphan"
    )
    favorites = relationship(
        "Favorite", back_populates="user", cascade="all, delete-orphan"
    )
    reading_lists = relationship(
        "ReadingList", back_populates="user", cascade="all, delete-orphan"
    )
    password_history = relationship(
        "PasswordHistory", back_populates="user", cascade="all, delete-orphan"
    )
    # COPPA - Parent/guardian relationship
    parent_guardian = relationship(
        "User", remote_side="User.id", foreign_keys=[parent_guardian_id]
    )
    children = relationship(
        "User", foreign_keys="User.parent_guardian_id", back_populates="parent_guardian"
    )

    @property
    def full_name(self) -> str:
        return f"{self.first_name} {self.last_name}"

    @property
    def reading_minutes_balance(self) -> int:
        """How many minutes the user still owes (owed - logged)."""
        return max(0, self.reading_minutes_owed - self.reading_minutes_logged)

    @property
    def age(self) -> int | None:
        """Calculate user's current age from date_of_birth."""
        if self.date_of_birth is None:
            return None
        from datetime import date
        today = date.today()
        return today.year - self.date_of_birth.year - (
            (today.month, today.day) < (self.date_of_birth.month, self.date_of_birth.day)
        )

    @property
    def is_minor(self) -> bool:
        """Check if user is under COPPA age threshold."""
        age = self.age
        if age is None:
            return False  # If no DOB, assume not a minor
        return age < COPPA_AGE_THRESHOLD

    @property
    def requires_parental_consent(self) -> bool:
        """Check if user requires parental consent (minor without consent)."""
        return self.is_minor and not self.parental_consent_given

    @property
    def can_access_account(self) -> bool:
        """Check if user can access their account (active, not locked, consent if required)."""
        if not self.is_active:
            return False
        if self.is_locked():
            return False
        if self.requires_parental_consent:
            return False
        return True

    def is_locked(self) -> bool:
        """Check if account is currently locked."""
        from datetime import datetime, timezone

        if self.locked_until is None:
            return False
        return datetime.now(timezone.utc) < self.locked_until


class RefreshToken(Base):
    __tablename__ = "refresh_tokens"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    token = Column(String(255), unique=True, nullable=False, index=True)
    device_info = Column(String(255), nullable=True)
    ip_address = Column(String(45), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    expires_at = Column(DateTime(timezone=True), nullable=False)
    revoked_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    user = relationship("User", back_populates="refresh_tokens")

    def is_valid(self) -> bool:
        """Check if token is valid (not expired and not revoked)."""
        from datetime import datetime, timezone

        if self.revoked_at is not None:
            return False
        return datetime.now(timezone.utc) < self.expires_at


class PasswordHistory(Base):
    """Stores password history to prevent password reuse."""

    __tablename__ = "password_history"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    password_hash = Column(String(255), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    user = relationship("User", back_populates="password_history")


class DeletedEmail(Base):
    """
    Tracks emails of deleted accounts to prevent fraud via re-registration.

    GDPR Compliance Note:
    - Email is hashed for privacy (we don't store the actual email)
    - Records are automatically purged after the blocking period expires
    - This is a fraud prevention measure, not a personal data retention
    """
    __tablename__ = "deleted_emails"

    id = Column(Integer, primary_key=True, index=True)

    # Hashed email for privacy - we only need to check if an email matches
    email_hash = Column(String(255), unique=True, nullable=False, index=True)

    # When the account was deleted
    deleted_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # When the re-registration block expires (90 days after deletion)
    block_expires_at = Column(DateTime(timezone=True), nullable=False, index=True)

    # Deletion type for audit purposes
    deletion_type = Column(String(50), nullable=False)  # 'self_service', 'staff_initiated', 'scheduled'

    # Optional: Staff member who processed the deletion (null for self-service)
    processed_by_staff_id = Column(Integer, nullable=True)
