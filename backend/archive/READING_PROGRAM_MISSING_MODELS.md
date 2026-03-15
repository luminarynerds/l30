# LSC Reading Program - Missing Models Implementation Guide

## Overview

This document outlines the models that need to be created to complete the reading program feature set. These models are for:
1. Prize/Reward Redemption System
2. Completion Certificates
3. Leaderboard Tracking

---

## 1. Prize/Reward System Models

### Problem Statement
Currently, LSC can track reading achievements but cannot manage prizes or rewards associated with reading program completion. There is no way to:
- Define prizes available for a program
- Track prize redemptions
- Manage prize inventory
- Verify user eligibility for prizes

### Proposed Models

#### 1.1 ReadingPrize Model

**File:** `app/models/reading.py` (add to end of file)

```python
from enum import Enum as PyEnum

class PrizeType(str, PyEnum):
    """Types of prizes available"""
    PHYSICAL = "physical"  # Books, bookmarks, etc
    DIGITAL = "digital"    # eBook, audiobook credits
    EXPERIENCE = "experience"  # Library event, author visit
    CERTIFICATE = "certificate"  # Digital/printed certificate
    BADGE = "badge"  # Digital badge/trophy


class ReadingPrize(Base, TimestampMixin):
    """
    Prizes/rewards available for reading program completion or milestones.

    Tracks prize definitions, availability, and eligibility criteria.
    """
    __tablename__ = "reading_prizes"

    id = Column(Integer, primary_key=True, index=True)

    # Prize identification
    program_id = Column(
        Integer,
        ForeignKey("reading_programs.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)

    # Prize type and value
    prize_type = Column(
        SQLEnum(PrizeType, name="prize_type_enum", native_enum=False),
        nullable=False
    )
    prize_value = Column(String(500), nullable=True)  # e.g., "$10", "1 month free pass", "Book title"
    image_url = Column(String(500), nullable=True)

    # Eligibility criteria
    threshold_type = Column(String(20), nullable=False)  # "books", "minutes", "pages", "streak"
    threshold_value = Column(Integer, nullable=False)  # e.g., 10 books to earn this prize

    # Availability
    quantity_available = Column(Integer, nullable=True)  # NULL = unlimited
    quantity_redeemed = Column(Integer, default=0, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)

    # Dates
    available_from = Column(Date, nullable=False)
    available_until = Column(Date, nullable=False)

    # Metadata
    sort_order = Column(Integer, default=0, nullable=False)
    notes = Column(Text, nullable=True)
    created_by_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )

    # Relationships
    program = relationship("ReadingProgram", backref="prizes")
    created_by = relationship("User", foreign_keys=[created_by_id])
    redemptions = relationship(
        "PrizeRedemption",
        back_populates="prize",
        cascade="all, delete-orphan"
    )

    @property
    def remaining_quantity(self) -> int:
        """Calculate remaining prizes available."""
        if self.quantity_available is None:
            return float('inf')
        return max(0, self.quantity_available - self.quantity_redeemed)

    @property
    def is_available_now(self) -> bool:
        """Check if prize is currently available."""
        today = date.today()
        return (self.is_active and
                self.remaining_quantity > 0 and
                self.available_from <= today <= self.available_until)
```

**Indexes:**
```python
__table_args__ = (
    Index("ix_reading_prizes_program", "program_id"),
    Index("ix_reading_prizes_active", "is_active", "available_from", "available_until"),
    Index("ix_reading_prizes_threshold", "threshold_type", "threshold_value"),
)
```

---

#### 1.2 PrizeRedemption Model

**File:** `app/models/reading.py` (add to end)

```python
class RedemptionStatus(str, PyEnum):
    """Status of a prize redemption"""
    PENDING = "pending"       # Claimed but not yet delivered
    APPROVED = "approved"     # Verified and approved
    DELIVERED = "delivered"   # Prize distributed
    CANCELLED = "cancelled"   # Redemption cancelled
    EXPIRED = "expired"       # Redemption expired before completion


class PrizeRedemption(Base, TimestampMixin):
    """
    Track prize redemptions by users participating in reading programs.

    Manages the complete lifecycle: claim → verify → approve → deliver
    """
    __tablename__ = "prize_redemptions"

    id = Column(Integer, primary_key=True, index=True)

    # References
    prize_id = Column(
        Integer,
        ForeignKey("reading_prizes.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    registration_id = Column(
        Integer,
        ForeignKey("reading_registrations.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )

    # Verification
    verification_code = Column(String(50), unique=True, nullable=False, index=True)

    # Status tracking
    status = Column(
        SQLEnum(RedemptionStatus, name="redemption_status_enum", native_enum=False),
        default=RedemptionStatus.PENDING,
        nullable=False,
        index=True
    )
    claimed_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    approved_at = Column(DateTime(timezone=True), nullable=True)
    delivered_at = Column(DateTime(timezone=True), nullable=True)
    cancelled_at = Column(DateTime(timezone=True), nullable=True)

    # Approval workflow
    approved_by_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )
    approval_notes = Column(Text, nullable=True)

    # Delivery tracking
    delivery_method = Column(String(50), nullable=True)  # "in_person", "email", "mail", "code"
    delivery_address = Column(Text, nullable=True)
    tracking_info = Column(String(500), nullable=True)

    # Expiration
    expires_at = Column(DateTime(timezone=True), nullable=True)

    # Cancellation
    cancellation_reason = Column(String(255), nullable=True)
    cancelled_by_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )

    # Relationships
    prize = relationship("ReadingPrize", back_populates="redemptions")
    user = relationship("User", foreign_keys=[user_id], backref="prize_redemptions")
    registration = relationship("ReadingRegistration", foreign_keys=[registration_id])
    approved_by = relationship("User", foreign_keys=[approved_by_id])
    cancelled_by = relationship("User", foreign_keys=[cancelled_by_id])

    __table_args__ = (
        Index("ix_prize_redemptions_user_prize", "user_id", "prize_id"),
        Index("ix_prize_redemptions_status", "status"),
        Index("ix_prize_redemptions_dates", "claimed_at", "delivered_at"),
    )
```

---

## 2. Completion Certificate Models

### Problem Statement
Currently, certificates only exist for teachers (`ReadingAmbassadorCertification`). There is no system to:
- Issue completion certificates to readers
- Track certificate generations
- Manage certificate templates
- Verify certificate authenticity

### Proposed Models

#### 2.1 CertificateTemplate Model

**File:** `app/models/reading.py` (add to end)

```python
class CertificateTemplate(Base, TimestampMixin):
    """
    Template for generating reading program completion certificates.

    Supports customizable designs per program or organization-wide defaults.
    """
    __tablename__ = "certificate_templates"

    id = Column(Integer, primary_key=True, index=True)

    # Template identification
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)

    # Usage scope
    program_id = Column(
        Integer,
        ForeignKey("reading_programs.id", ondelete="CASCADE"),
        nullable=True  # NULL = organization-wide default
    )

    # Template design
    title_text = Column(String(500), nullable=False)  # e.g., "Certificate of Reading Achievement"
    congratulations_text = Column(Text, nullable=False)
    recognition_text = Column(Text, nullable=False)  # e.g., "has successfully completed..."

    # Visual design
    background_color = Column(String(7), default="#FFFFFF")  # Hex color
    accent_color = Column(String(7), default="#0066CC")
    border_style = Column(String(50), nullable=True)  # "simple", "ornate", "modern"
    include_logo = Column(Boolean, default=True)
    include_seal = Column(Boolean, default=True)

    # Template file
    template_file_url = Column(String(500), nullable=True)  # Path to PDF/image template

    # Metadata
    is_active = Column(Boolean, default=True, nullable=False)
    is_default = Column(Boolean, default=False, nullable=False)
    created_by_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )

    # Relationships
    program = relationship("ReadingProgram", backref="certificate_templates")
    created_by = relationship("User", foreign_keys=[created_by_id])
    certificates = relationship(
        "CompletionCertificate",
        back_populates="template",
        cascade="all, delete-orphan"
    )
```

---

#### 2.2 CompletionCertificate Model

**File:** `app/models/reading.py` (add to end)

```python
class CompletionCertificate(Base, TimestampMixin):
    """
    Issued completion certificates for reading program participants.

    Tracks when certificates are generated, issued, and verified.
    """
    __tablename__ = "completion_certificates"

    id = Column(Integer, primary_key=True, index=True)

    # Certificate identification
    certificate_code = Column(String(50), unique=True, nullable=False, index=True)  # e.g., "CERT-2024-ABC123"

    # References
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    program_id = Column(
        Integer,
        ForeignKey("reading_programs.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    registration_id = Column(
        Integer,
        ForeignKey("reading_registrations.id", ondelete="SET NULL"),
        nullable=True
    )
    template_id = Column(
        Integer,
        ForeignKey("certificate_templates.id", ondelete="SET NULL"),
        nullable=True
    )

    # Achievement data
    completion_date = Column(Date, nullable=False)
    reading_goal_achieved = Column(Integer, nullable=False)  # Total books/minutes achieved
    reading_goal_target = Column(Integer, nullable=False)    # Program target

    # Certificate generation
    issued_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    certificate_pdf_url = Column(String(500), nullable=True)  # Generated PDF location
    digital_badge_url = Column(String(500), nullable=True)    # Digital badge image

    # Verification
    is_verified = Column(Boolean, default=False, nullable=False)
    verified_by_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )
    verified_at = Column(DateTime(timezone=True), nullable=True)

    # Distribution
    emailed_to = Column(String(255), nullable=True)
    email_sent_at = Column(DateTime(timezone=True), nullable=True)

    # Expiration (if applicable)
    expires_at = Column(DateTime(timezone=True), nullable=True)

    # Notes
    notes = Column(Text, nullable=True)

    # Relationships
    user = relationship("User", foreign_keys=[user_id], backref="completion_certificates")
    program = relationship("ReadingProgram", backref="completion_certificates")
    registration = relationship("ReadingRegistration", foreign_keys=[registration_id])
    template = relationship("CertificateTemplate", back_populates="certificates")
    verified_by = relationship("User", foreign_keys=[verified_by_id])

    __table_args__ = (
        Index("ix_completion_certs_user_program", "user_id", "program_id"),
        Index("ix_completion_certs_verified", "is_verified"),
        Index("ix_completion_certs_issued", "issued_at"),
    )
```

---

## 3. Leaderboard Models

### Problem Statement
Currently, there is no dedicated leaderboard system. While `ReadingStats` tracks individual progress, there is no way to:
- Create multiple leaderboard configurations
- Calculate rankings across different scopes (program, regional, global, age group)
- Track leaderboard changes over time
- Support different competition periods (weekly, monthly, all-time)

### Proposed Models

#### 3.1 Leaderboard Model

**File:** `app/models/reading.py` (add to end)

```python
class LeaderboardType(str, PyEnum):
    """Types of leaderboards"""
    PROGRAM = "program"        # Specific reading program
    REGIONAL = "regional"      # By region/branch
    AGE_GROUP = "age_group"    # By age group
    GLOBAL = "global"          # All participants
    SCHOOL = "school"          # School partnership


class LeaderboardPeriod(str, PyEnum):
    """Leaderboard competition periods"""
    WEEKLY = "weekly"
    MONTHLY = "monthly"
    QUARTERLY = "quarterly"
    YEARLY = "yearly"
    ALL_TIME = "all_time"


class Leaderboard(Base, TimestampMixin):
    """
    Leaderboard configuration for reading programs and competition tracking.

    Supports multiple leaderboard types and scoring periods.
    """
    __tablename__ = "leaderboards"

    id = Column(Integer, primary_key=True, index=True)

    # Identification
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)

    # Configuration
    leaderboard_type = Column(
        SQLEnum(LeaderboardType, name="leaderboard_type_enum", native_enum=False),
        nullable=False,
        index=True
    )
    period = Column(
        SQLEnum(LeaderboardPeriod, name="leaderboard_period_enum", native_enum=False),
        nullable=False,
        index=True
    )

    # Scope
    program_id = Column(
        Integer,
        ForeignKey("reading_programs.id", ondelete="CASCADE"),
        nullable=True  # NULL for global leaderboards
    )
    region_id = Column(
        Integer,
        ForeignKey("regions.id", ondelete="CASCADE"),
        nullable=True
    )
    branch_id = Column(
        Integer,
        ForeignKey("branches.id", ondelete="CASCADE"),
        nullable=True
    )
    age_group = Column(String(50), nullable=True)  # e.g., "teen_13_18"
    school_partner_id = Column(
        Integer,
        ForeignKey("outreach_partners.id", ondelete="CASCADE"),
        nullable=True
    )

    # Scoring
    metric = Column(String(50), nullable=False)  # "books", "minutes", "points", "pages"

    # Time window
    period_start = Column(Date, nullable=False)
    period_end = Column(Date, nullable=False)

    # Status
    is_active = Column(Boolean, default=True, nullable=False)
    is_public = Column(Boolean, default=True, nullable=False)  # Visible to all?

    # Participation
    min_entries_to_rank = Column(Integer, default=1)  # Minimum logs needed to appear
    show_top_n = Column(Integer, default=100)  # Show top 100 entries

    # Metadata
    created_by_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )

    # Relationships
    program = relationship("ReadingProgram", backref="leaderboards")
    created_by = relationship("User", foreign_keys=[created_by_id])
    entries = relationship(
        "LeaderboardEntry",
        back_populates="leaderboard",
        cascade="all, delete-orphan"
    )

    __table_args__ = (
        Index("ix_leaderboards_program_period", "program_id", "period"),
        Index("ix_leaderboards_type_active", "leaderboard_type", "is_active"),
        Index("ix_leaderboards_dates", "period_start", "period_end"),
    )
```

---

#### 3.2 LeaderboardEntry Model

**File:** `app/models/reading.py` (add to end)

```python
class LeaderboardEntry(Base):
    """
    Individual leaderboard ranking entry.

    Snapshot of user rank and score for a specific leaderboard and period.
    """
    __tablename__ = "leaderboard_entries"

    id = Column(Integer, primary_key=True, index=True)

    # References
    leaderboard_id = Column(
        Integer,
        ForeignKey("leaderboards.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    # Ranking
    rank = Column(Integer, nullable=False)  # 1 = first place, 2 = second, etc.
    score = Column(Integer, nullable=False)  # Books, minutes, points, pages, etc.

    # Percentile
    percentile = Column(Integer, nullable=True)  # 0-100

    # Badges/status
    is_tied = Column(Boolean, default=False)  # Tied with another entry?
    is_new_entry = Column(Boolean, default=False)  # New to leaderboard this period?
    previous_rank = Column(Integer, nullable=True)  # Last period's rank
    rank_change = Column(Integer, nullable=True)  # +5 (improved), -3 (dropped), 0 (same)

    # Achievement badges
    is_top_10 = Column(Boolean, default=False)
    is_top_50 = Column(Boolean, default=False)
    is_top_100 = Column(Boolean, default=False)
    is_champion = Column(Boolean, default=False)  # #1 rank

    # Tracking
    entries_count = Column(Integer, default=0)  # Number of reading log entries
    last_entry_at = Column(DateTime(timezone=True), nullable=True)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    leaderboard = relationship("Leaderboard", back_populates="entries")
    user = relationship("User", backref="leaderboard_entries")

    __table_args__ = (
        Index("ix_leaderboard_entries_leaderboard_rank", "leaderboard_id", "rank"),
        Index("ix_leaderboard_entries_user", "user_id"),
        Index("ix_leaderboard_entries_score", "leaderboard_id", "score", "rank"),
        UniqueConstraint("leaderboard_id", "user_id", name="uq_leaderboard_user"),
    )
```

---

#### 3.3 LeaderboardHistory Model (Optional)

**File:** `app/models/reading.py` (add to end)

```python
class LeaderboardHistory(Base):
    """
    Historical snapshots of leaderboard entries for trend analysis.

    Useful for tracking how rankings changed over time.
    """
    __tablename__ = "leaderboard_history"

    id = Column(Integer, primary_key=True, index=True)

    # Reference
    leaderboard_id = Column(
        Integer,
        ForeignKey("leaderboards.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    # Snapshot data
    rank = Column(Integer, nullable=False)
    score = Column(Integer, nullable=False)
    snapshot_date = Column(Date, nullable=False)
    snapshot_time = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    leaderboard = relationship("Leaderboard")
    user = relationship("User")

    __table_args__ = (
        Index("ix_leaderboard_history_user_date", "user_id", "snapshot_date"),
        Index("ix_leaderboard_history_leaderboard_date", "leaderboard_id", "snapshot_date"),
    )
```

---

## 4. Import/Export Updates

### Update app/models/__init__.py

Add these imports to the reading section (around line 192):

```python
from .reading import (
    # ... existing imports ...
    ReadingPrize,
    PrizeRedemption,
    PrizeType,
    RedemptionStatus,
    CertificateTemplate,
    CompletionCertificate,
    Leaderboard,
    LeaderboardEntry,
    LeaderboardHistory,
    LeaderboardType,
    LeaderboardPeriod,
)
```

---

## 5. Migration Strategy

### Phased Implementation

**Phase 1: (HIGH PRIORITY)**
- [ ] Implement Prize/Reward system models
- [ ] Create seed data with sample prizes
- [ ] Build API endpoints for prize management

**Phase 2: (MEDIUM PRIORITY)**
- [ ] Implement Completion Certificate models
- [ ] Create certificate template system
- [ ] Build PDF generation for certificates

**Phase 3: (MEDIUM PRIORITY)**
- [ ] Implement Leaderboard models
- [ ] Create leaderboard calculation logic
- [ ] Build real-time ranking updates

**Phase 4: (OPTIONAL)**
- [ ] Add LeaderboardHistory for trend analysis
- [ ] Create analytics dashboards
- [ ] Implement award notifications

---

## 6. Database Migration

Example Alembic migration file structure (to be generated):

```python
"""Add reading program prize, certificate, and leaderboard models"""

def upgrade():
    # Create reading_prizes table
    op.create_table('reading_prizes', ...)
    op.create_index('ix_reading_prizes_program', ...)

    # Create prize_redemptions table
    op.create_table('prize_redemptions', ...)
    op.create_index('ix_prize_redemptions_user_prize', ...)

    # Create certificate_templates table
    op.create_table('certificate_templates', ...)

    # Create completion_certificates table
    op.create_table('completion_certificates', ...)

    # Create leaderboards table
    op.create_table('leaderboards', ...)

    # Create leaderboard_entries table
    op.create_table('leaderboard_entries', ...)

    # Create leaderboard_history table
    op.create_table('leaderboard_history', ...)

def downgrade():
    # Drop tables in reverse order
    op.drop_table('leaderboard_history')
    op.drop_table('leaderboard_entries')
    op.drop_table('leaderboards')
    op.drop_table('completion_certificates')
    op.drop_table('certificate_templates')
    op.drop_table('prize_redemptions')
    op.drop_table('reading_prizes')
```

---

## 7. Summary

| Model | Priority | Status | Purpose |
|-------|----------|--------|---------|
| ReadingPrize | HIGH | To Implement | Prize catalog management |
| PrizeRedemption | HIGH | To Implement | Prize claim/delivery tracking |
| CertificateTemplate | MEDIUM | To Implement | Certificate design templates |
| CompletionCertificate | MEDIUM | To Implement | Issued completion certificates |
| Leaderboard | MEDIUM | To Implement | Leaderboard configuration |
| LeaderboardEntry | MEDIUM | To Implement | Current rankings |
| LeaderboardHistory | OPTIONAL | To Implement | Historical trend tracking |

---

## 8. Next Steps

1. **Review and Approve** these model designs
2. **Implement Models** in `app/models/reading.py`
3. **Update Exports** in `app/models/__init__.py`
4. **Create Migration** using Alembic
5. **Create Services** for business logic
6. **Build API Routes** for management
7. **Add Seed Data** for testing and demonstration

---

*End of Document*
