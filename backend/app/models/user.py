from sqlalchemy import Column, Integer, String, Boolean, DateTime, Enum as SQLEnum, Text, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from enum import Enum
from ..core.database import Base


class UserRole(str, Enum):
    SUPER_ADMIN = "SUPER_ADMIN"
    ADMIN = "ADMIN"
    DIRECTOR = "DIRECTOR"
    LEGAL = "LEGAL"
    STAFF = "STAFF"
    PATRON = "PATRON"
    CHILD = "CHILD"
    BOOKMOBILE = "BOOKMOBILE"
    HOMEBOND = "HOMEBOND"


class PatronStatus(str, Enum):
    """Status of a patron account"""
    ACTIVE = "active"
    INACTIVE = "inactive"
    SUSPENDED = "suspended"
    DELINQUENT = "delinquent"


class AddressStatus(str, Enum):
    """Status of patron address"""
    VALID = "valid"
    UNVERIFIED = "unverified"
    RETURNED_MAIL = "returned_mail"
    INVALID = "invalid"


class NoticePreference(str, Enum):
    """Patron's preference for library notices"""
    EMAIL = "email"
    SMS = "sms"
    PRINT = "print"
    NONE = "none"


# COPPA threshold for children's library accounts
COPPA_AGE_THRESHOLD = 13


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

    # Privacy settings
    track_reading_history = Column(Boolean, default=False, nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    refresh_tokens = relationship("RefreshToken", back_populates="user", cascade="all, delete-orphan")
    favorites = relationship("Favorite", back_populates="user", cascade="all, delete-orphan")
    reading_lists = relationship("ReadingList", back_populates="user", cascade="all, delete-orphan")

    @property
    def full_name(self) -> str:
        return f"{self.first_name} {self.last_name}"
    
    @property
    def reading_minutes_balance(self) -> int:
        """How many minutes the user still owes (owed - logged)."""
        return max(0, self.reading_minutes_owed - self.reading_minutes_logged)
    
    def is_locked(self) -> bool:
        """Check if account is currently locked."""
        from datetime import datetime, timezone
        if self.locked_until is None:
            return False
        return datetime.now(timezone.utc) < self.locked_until


class DeletedEmail(Base):
    """Track deleted user emails for audit/recovery purposes."""
    __tablename__ = "deleted_emails"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False, index=True)
    email = Column(String(255), nullable=False, index=True)
    deleted_at = Column(DateTime(timezone=True), server_default=func.now())
    deleted_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)


class PasswordHistory(Base):
    """Track password history for security purposes."""
    __tablename__ = "password_history"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    user = relationship("User")


class RefreshToken(Base):
    __tablename__ = "refresh_tokens"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    token = Column(String(255), unique=True, nullable=False, index=True)
    device_info = Column(String(255), nullable=True)
    ip_address = Column(String(45), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    expires_at = Column(DateTime(timezone=True), nullable=False)
    revoked_at = Column(DateTime(timezone=True), nullable=True)
    last_active_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    user = relationship("User", back_populates="refresh_tokens")

    def is_valid(self) -> bool:
        """Check if token is valid (not expired and not revoked)."""
        from datetime import datetime, timezone
        if self.revoked_at is not None:
            return False
        return datetime.now(timezone.utc) < self.expires_at
