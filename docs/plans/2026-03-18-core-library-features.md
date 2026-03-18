# Core Library Features Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add four missing core library features: Serials Management, MARC Batch Import/Export, PLS Statistics Export, and Binding/Repair Workflow.

**Architecture:** Each feature follows L30's existing patterns — SQLAlchemy models with TimestampMixin, FastAPI routers with feature guards, Pydantic schemas, async service classes. Feature-gated via `organization_features`. Frontend uses lazy-loaded staff pages with StaffLayout, Tailwind dark mode, and neurodivergent-friendly patterns.

**Tech Stack:** Python 3.12, FastAPI, SQLAlchemy 2.0 (async), PostgreSQL 16, pymarc, React 18, TypeScript, Tailwind CSS, React Query

---

## Task 1: Serials Models

**Files:**
- Create: `backend/app/models/serial.py`
- Modify: `backend/app/models/__init__.py` (add imports)

**Step 1: Create serial.py with all models**

```python
"""Serials management models for periodical subscriptions, issues, and claiming."""

from enum import Enum
from decimal import Decimal

from sqlalchemy import (
    Boolean, Column, Date, ForeignKey, Index, Integer, Numeric,
    String, Text, UniqueConstraint,
)
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship
from sqlalchemy.sql import text

from app.core.database import Base
from app.models.mixins import TimestampMixin


# ── Enums ──────────────────────────────────────────────────────────

class PublicationFrequency(str, Enum):
    daily = "daily"
    weekly = "weekly"
    biweekly = "biweekly"
    semimonthly = "semimonthly"
    monthly = "monthly"
    bimonthly = "bimonthly"
    quarterly = "quarterly"
    semiannual = "semiannual"
    annual = "annual"
    irregular = "irregular"


class SubscriptionRenewalStatus(str, Enum):
    active = "active"
    pending_renewal = "pending_renewal"
    renewed = "renewed"
    cancelled = "cancelled"
    expired = "expired"


class SerialIssueStatus(str, Enum):
    expected = "expected"
    received = "received"
    claimed = "claimed"
    missing = "missing"
    damaged = "damaged"
    bound = "bound"


class ClaimType(str, Enum):
    not_received = "not_received"
    damaged_in_shipping = "damaged_in_shipping"
    wrong_issue = "wrong_issue"
    duplicate = "duplicate"


class ClaimResolution(str, Enum):
    received_replacement = "received_replacement"
    credited = "credited"
    no_response = "no_response"
    cancelled = "cancelled"


# ── Models ─────────────────────────────────────────────────────────

class SerialTitle(Base, TimestampMixin):
    """A periodical publication (magazine, journal, newspaper)."""
    __tablename__ = "serial_titles"

    id = Column(Integer, primary_key=True, index=True)
    catalog_item_id = Column(
        Integer, ForeignKey("catalog_items.id", ondelete="SET NULL"),
        nullable=True, unique=True,
    )
    title = Column(String(500), nullable=False, index=True)
    issn_print = Column(String(9), nullable=True, unique=True)
    issn_electronic = Column(String(9), nullable=True)
    publisher = Column(String(255), nullable=True)
    country_of_publication = Column(String(3), nullable=True)
    language = Column(String(10), nullable=True)
    frequency = Column(
        SQLEnum(PublicationFrequency, name="publication_frequency_enum", native_enum=False),
        nullable=False, default=PublicationFrequency.monthly,
    )
    is_active = Column(Boolean, default=True, nullable=False)
    ceased_date = Column(Date, nullable=True)
    preceding_title_id = Column(
        Integer, ForeignKey("serial_titles.id", ondelete="SET NULL"), nullable=True,
    )
    succeeding_title_id = Column(
        Integer, ForeignKey("serial_titles.id", ondelete="SET NULL"), nullable=True,
    )
    notes = Column(Text, nullable=True)
    created_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    # Relationships
    catalog_item = relationship("CatalogItem", foreign_keys=[catalog_item_id])
    subscriptions = relationship("SerialSubscription", back_populates="serial_title", cascade="all, delete-orphan")
    prediction_patterns = relationship("SerialPredictionPattern", back_populates="serial_title", cascade="all, delete-orphan")
    issues = relationship("SerialIssue", back_populates="serial_title")
    preceding_title = relationship("SerialTitle", foreign_keys=[preceding_title_id], remote_side="SerialTitle.id")
    succeeding_title = relationship("SerialTitle", foreign_keys=[succeeding_title_id], remote_side="SerialTitle.id")
    created_by = relationship("User", foreign_keys=[created_by_id])

    __table_args__ = (
        Index("ix_serial_titles_issn_print", "issn_print"),
        Index("ix_serial_titles_catalog_item", "catalog_item_id"),
    )


class SerialPredictionPattern(Base, TimestampMixin):
    """Defines how to predict expected issues for a serial title."""
    __tablename__ = "serial_prediction_patterns"

    id = Column(Integer, primary_key=True, index=True)
    serial_title_id = Column(
        Integer, ForeignKey("serial_titles.id", ondelete="CASCADE"),
        nullable=False, index=True,
    )
    frequency = Column(
        SQLEnum(PublicationFrequency, name="publication_frequency_enum", native_enum=False),
        nullable=False,
    )
    # JSONB for flexible pattern storage:
    # Monthly: {"day_of_month": 1, "issues_per_year": 12}
    # Monthly w/ combined: {"day_of_month": 1, "issues_per_year": 11, "combined_months": [[7, 8]]}
    # Weekly: {"day_of_week": 1, "issues_per_year": 52}
    # Irregular: {"expected_months": [1, 3, 5, 7, 9, 11]}
    # Gaps: {"publication_gaps": [{"from": "2025-03", "to": "2025-06"}]}
    pattern_details = Column(JSONB, nullable=False, default={})
    volume_scheme = Column(String(20), default="annual", nullable=False)  # annual, continuous, none
    starting_volume = Column(Integer, nullable=True)
    starting_number = Column(Integer, nullable=True)
    numbers_per_volume = Column(Integer, nullable=True)
    designation_template = Column(String(200), nullable=True)  # "Vol. {volume}, No. {number}"
    effective_from = Column(Date, nullable=False)
    effective_to = Column(Date, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)

    serial_title = relationship("SerialTitle", back_populates="prediction_patterns")

    __table_args__ = (
        Index("ix_prediction_patterns_title_active", "serial_title_id", "is_active"),
    )


class SerialSubscription(Base, TimestampMixin):
    """An active subscription to a serial title from a vendor."""
    __tablename__ = "serial_subscriptions"

    id = Column(Integer, primary_key=True, index=True)
    serial_title_id = Column(
        Integer, ForeignKey("serial_titles.id", ondelete="RESTRICT"),
        nullable=False, index=True,
    )
    vendor_id = Column(
        Integer, ForeignKey("vendors.id", ondelete="SET NULL"),
        nullable=True, index=True,
    )
    fund_id = Column(
        Integer, ForeignKey("funds.id", ondelete="SET NULL"),
        nullable=True, index=True,
    )
    branch_id = Column(
        Integer, ForeignKey("branches.id", ondelete="SET NULL"),
        nullable=True, index=True,
    )
    subscription_number = Column(String(100), nullable=True)
    copies_ordered = Column(Integer, default=1, nullable=False)
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    cost = Column(Numeric(12, 2), nullable=True)
    renewal_status = Column(
        SQLEnum(SubscriptionRenewalStatus, name="subscription_renewal_status_enum", native_enum=False),
        nullable=False, default=SubscriptionRenewalStatus.active,
    )
    cancelled_date = Column(Date, nullable=True)
    cancellation_reason = Column(Text, nullable=True)
    notes = Column(Text, nullable=True)
    created_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    # Relationships
    serial_title = relationship("SerialTitle", back_populates="subscriptions")
    vendor = relationship("Vendor", foreign_keys=[vendor_id])
    fund = relationship("Fund", foreign_keys=[fund_id])
    branch = relationship("Branch", foreign_keys=[branch_id])
    issues = relationship("SerialIssue", back_populates="subscription")
    created_by = relationship("User", foreign_keys=[created_by_id])

    __table_args__ = (
        Index("ix_serial_subs_renewal", "renewal_status", "end_date"),
    )


class SerialIssue(Base, TimestampMixin):
    """A single issue of a serial publication."""
    __tablename__ = "serial_issues"

    id = Column(Integer, primary_key=True, index=True)
    serial_title_id = Column(
        Integer, ForeignKey("serial_titles.id", ondelete="RESTRICT"),
        nullable=False,
    )
    serial_subscription_id = Column(
        Integer, ForeignKey("serial_subscriptions.id", ondelete="RESTRICT"),
        nullable=False,
    )
    volume = Column(String(20), nullable=True)
    number = Column(String(20), nullable=True)
    designation = Column(String(200), nullable=True)  # "Vol. 45, No. 3"
    designation_override = Column(String(200), nullable=True)
    expected_date = Column(Date, nullable=False)
    received_date = Column(Date, nullable=True)
    received_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    status = Column(
        SQLEnum(SerialIssueStatus, name="serial_issue_status_enum", native_enum=False),
        nullable=False, default=SerialIssueStatus.expected,
    )
    is_combined = Column(Boolean, default=False, nullable=False)
    combined_designation = Column(String(100), nullable=True)  # "No. 7/8"
    is_supplement = Column(Boolean, default=False, nullable=False)
    supplement_title = Column(String(500), nullable=True)
    barcode = Column(String(50), nullable=True)
    catalog_item_id = Column(
        Integer, ForeignKey("catalog_items.id", ondelete="SET NULL"), nullable=True,
    )
    branch_id = Column(Integer, ForeignKey("branches.id", ondelete="SET NULL"), nullable=True)
    notes = Column(Text, nullable=True)

    # Relationships
    serial_title = relationship("SerialTitle", back_populates="issues")
    subscription = relationship("SerialSubscription", back_populates="issues")
    received_by = relationship("User", foreign_keys=[received_by_id])
    catalog_item = relationship("CatalogItem", foreign_keys=[catalog_item_id])
    branch = relationship("Branch", foreign_keys=[branch_id])
    claims = relationship("SerialClaimLog", back_populates="serial_issue", cascade="all, delete-orphan")

    __table_args__ = (
        Index("ix_serial_issues_title_expected", "serial_title_id", "expected_date"),
        Index("ix_serial_issues_title_status", "serial_title_id", "status"),
        Index("ix_serial_issues_subscription", "serial_subscription_id"),
        Index("ix_serial_issues_received_date", "received_date"),
        Index(
            "ix_serial_issues_expected_unreceived",
            "serial_title_id", "expected_date",
            postgresql_where=text("status IN ('expected', 'claimed')"),
        ),
        UniqueConstraint(
            "serial_title_id", "volume", "number", "serial_subscription_id",
            name="uq_serial_issue_identity",
        ),
    )


class SerialClaimLog(Base, TimestampMixin):
    """Log of claims made to vendors for missing/damaged serial issues."""
    __tablename__ = "serial_claim_logs"

    id = Column(Integer, primary_key=True, index=True)
    serial_issue_id = Column(
        Integer, ForeignKey("serial_issues.id", ondelete="CASCADE"),
        nullable=False, index=True,
    )
    claim_date = Column(Date, nullable=False)
    claim_type = Column(
        SQLEnum(ClaimType, name="serial_claim_type_enum", native_enum=False),
        nullable=False, default=ClaimType.not_received,
    )
    claim_number = Column(String(100), nullable=True)
    claimed_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    response = Column(Text, nullable=True)
    vendor_response_date = Column(Date, nullable=True)
    replacement_expected_date = Column(Date, nullable=True)
    resolution = Column(
        SQLEnum(ClaimResolution, name="serial_claim_resolution_enum", native_enum=False),
        nullable=True,
    )
    resolved_date = Column(Date, nullable=True)

    # Relationships
    serial_issue = relationship("SerialIssue", back_populates="claims")
    claimed_by = relationship("User", foreign_keys=[claimed_by_id])

    __table_args__ = (
        Index("ix_serial_claims_date", "claim_date"),
    )
```

**Step 2: Add imports to models/__init__.py**

Add after the `from .acquisition import SelectionListItem, SelectionPriority` line (~line 81):

```python
from .serial import (
    SerialTitle, SerialPredictionPattern, SerialSubscription,
    SerialIssue, SerialClaimLog,
    PublicationFrequency, SubscriptionRenewalStatus, SerialIssueStatus,
    ClaimType, ClaimResolution,
)
```

**Step 3: Verify models load**

Run: `cd /opt/l30 && docker-compose exec backend python -c "from app.models import SerialTitle, SerialIssue; print('OK')"`
Expected: `OK`

**Step 4: Commit**

```bash
git add backend/app/models/serial.py backend/app/models/__init__.py
git commit -m "feat: add serials management models (titles, subscriptions, issues, claims)"
```

---

## Task 2: MARC Batch Job Model + Repair Record Model

**Files:**
- Create: `backend/app/models/marc_batch.py`
- Create: `backend/app/models/repair.py`
- Modify: `backend/app/models/__init__.py`

**Step 1: Create marc_batch.py**

```python
"""MARC batch import/export job tracking."""

from enum import Enum

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship

from app.core.database import Base
from app.models.mixins import TimestampMixin


class MarcBatchJobType(str, Enum):
    import_job = "import"
    export_job = "export"


class MarcBatchJobStatus(str, Enum):
    pending = "pending"
    processing = "processing"
    completed = "completed"
    failed = "failed"
    cancelled = "cancelled"


class MarcBatchJob(Base, TimestampMixin):
    """Tracks MARC batch import/export jobs."""
    __tablename__ = "marc_batch_jobs"

    id = Column(Integer, primary_key=True, index=True)
    job_type = Column(
        SQLEnum(MarcBatchJobType, name="marc_batch_job_type_enum", native_enum=False),
        nullable=False,
    )
    status = Column(
        SQLEnum(MarcBatchJobStatus, name="marc_batch_job_status_enum", native_enum=False),
        nullable=False, default=MarcBatchJobStatus.pending,
    )
    file_name = Column(String(500), nullable=True)
    file_format = Column(String(20), nullable=True)  # "marc21", "marcxml"
    total_records = Column(Integer, default=0)
    processed = Column(Integer, default=0)
    created_count = Column(Integer, default=0)
    updated_count = Column(Integer, default=0)
    skipped = Column(Integer, default=0)
    errors = Column(JSONB, default=[])  # [{record_index, error_message}]
    filter_criteria = Column(JSONB, nullable=True)  # For exports: {item_type, date_from, date_to}
    completed_at = Column(DateTime(timezone=True), nullable=True)
    created_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    created_by = relationship("User", foreign_keys=[created_by_id])
```

**Step 2: Create repair.py**

```python
"""Binding and repair workflow models."""

from enum import Enum
from decimal import Decimal

from sqlalchemy import Column, Date, ForeignKey, Index, Integer, Numeric, String, Text
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.orm import relationship

from app.core.database import Base
from app.models.mixins import TimestampMixin


class RepairType(str, Enum):
    in_house_repair = "in_house_repair"
    bindery = "bindery"
    rebinding = "rebinding"
    replacement_cover = "replacement_cover"
    page_repair = "page_repair"
    spine_repair = "spine_repair"


class RepairStatus(str, Enum):
    assessed = "assessed"
    approved = "approved"
    in_repair = "in_repair"
    at_bindery = "at_bindery"
    returned = "returned"
    completed = "completed"
    withdrawn = "withdrawn"


VALID_REPAIR_TRANSITIONS = {
    "assessed": ["approved", "withdrawn"],
    "approved": ["in_repair", "at_bindery", "withdrawn"],
    "in_repair": ["returned", "completed", "withdrawn"],
    "at_bindery": ["returned"],
    "returned": ["completed", "in_repair"],
    "completed": [],
    "withdrawn": [],
}


class RepairRecord(Base, TimestampMixin):
    """Tracks items sent for binding or repair."""
    __tablename__ = "repair_records"

    id = Column(Integer, primary_key=True, index=True)
    catalog_item_id = Column(
        Integer, ForeignKey("catalog_items.id", ondelete="RESTRICT"),
        nullable=False, index=True,
    )
    reported_by_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True,
    )
    repair_type = Column(
        SQLEnum(RepairType, name="repair_type_enum", native_enum=False),
        nullable=False,
    )
    status = Column(
        SQLEnum(RepairStatus, name="repair_status_enum", native_enum=False),
        nullable=False, default=RepairStatus.assessed,
    )
    damage_description = Column(Text, nullable=True)
    repair_notes = Column(Text, nullable=True)
    estimated_cost = Column(Numeric(10, 2), nullable=True)
    actual_cost = Column(Numeric(10, 2), nullable=True)
    fund_id = Column(
        Integer, ForeignKey("funds.id", ondelete="SET NULL"), nullable=True,
    )
    vendor_id = Column(
        Integer, ForeignKey("vendors.id", ondelete="SET NULL"), nullable=True,
    )
    sent_date = Column(Date, nullable=True)
    expected_return_date = Column(Date, nullable=True)
    returned_date = Column(Date, nullable=True)
    completed_by_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True,
    )
    completed_date = Column(Date, nullable=True)

    # Relationships
    catalog_item = relationship("CatalogItem", foreign_keys=[catalog_item_id])
    reported_by = relationship("User", foreign_keys=[reported_by_id])
    completed_by = relationship("User", foreign_keys=[completed_by_id])
    fund = relationship("Fund", foreign_keys=[fund_id])
    vendor = relationship("Vendor", foreign_keys=[vendor_id])

    __table_args__ = (
        Index("ix_repair_records_status", "status"),
        Index("ix_repair_records_item_status", "catalog_item_id", "status"),
    )
```

**Step 3: Add imports to models/__init__.py**

```python
from .marc_batch import MarcBatchJob, MarcBatchJobType, MarcBatchJobStatus
from .repair import (
    RepairRecord, RepairType, RepairStatus, VALID_REPAIR_TRANSITIONS,
)
```

**Step 4: Verify**

Run: `cd /opt/l30 && docker-compose exec backend python -c "from app.models import MarcBatchJob, RepairRecord; print('OK')"`

**Step 5: Commit**

```bash
git add backend/app/models/marc_batch.py backend/app/models/repair.py backend/app/models/__init__.py
git commit -m "feat: add MARC batch job and repair record models"
```

---

## Task 3: Serials Schemas

**Files:**
- Create: `backend/app/schemas/serial.py`

**Step 1: Create schemas**

```python
"""Pydantic schemas for serials management."""

from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, Field


# ── Serial Title ───────────────────────────────────────────────────

class SerialTitleCreate(BaseModel):
    title: str = Field(..., max_length=500)
    catalog_item_id: int | None = None
    issn_print: str | None = Field(None, max_length=9)
    issn_electronic: str | None = Field(None, max_length=9)
    publisher: str | None = Field(None, max_length=255)
    country_of_publication: str | None = Field(None, max_length=3)
    language: str | None = Field(None, max_length=10)
    frequency: str = "monthly"
    notes: str | None = None


class SerialTitleUpdate(BaseModel):
    title: str | None = Field(None, max_length=500)
    issn_print: str | None = Field(None, max_length=9)
    issn_electronic: str | None = Field(None, max_length=9)
    publisher: str | None = Field(None, max_length=255)
    country_of_publication: str | None = Field(None, max_length=3)
    language: str | None = Field(None, max_length=10)
    frequency: str | None = None
    is_active: bool | None = None
    ceased_date: date | None = None
    preceding_title_id: int | None = None
    succeeding_title_id: int | None = None
    notes: str | None = None


class SerialTitleResponse(BaseModel):
    id: int
    title: str
    catalog_item_id: int | None
    issn_print: str | None
    issn_electronic: str | None
    publisher: str | None
    country_of_publication: str | None
    language: str | None
    frequency: str
    is_active: bool
    ceased_date: date | None
    preceding_title_id: int | None
    succeeding_title_id: int | None
    notes: str | None
    created_at: datetime
    updated_at: datetime
    active_subscription_count: int | None = None

    class Config:
        from_attributes = True


class SerialTitleListResponse(BaseModel):
    items: list[SerialTitleResponse]
    total: int
    page: int
    per_page: int


# ── Prediction Pattern ─────────────────────────────────────────────

class PredictionPatternCreate(BaseModel):
    frequency: str
    pattern_details: dict = {}
    volume_scheme: str = "annual"
    starting_volume: int | None = None
    starting_number: int | None = None
    numbers_per_volume: int | None = None
    designation_template: str | None = None
    effective_from: date
    effective_to: date | None = None


class PredictionPatternResponse(BaseModel):
    id: int
    serial_title_id: int
    frequency: str
    pattern_details: dict
    volume_scheme: str
    starting_volume: int | None
    starting_number: int | None
    numbers_per_volume: int | None
    designation_template: str | None
    effective_from: date
    effective_to: date | None
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


# ── Subscription ───────────────────────────────────────────────────

class SerialSubscriptionCreate(BaseModel):
    serial_title_id: int
    vendor_id: int | None = None
    fund_id: int | None = None
    branch_id: int | None = None
    subscription_number: str | None = Field(None, max_length=100)
    copies_ordered: int = 1
    start_date: date
    end_date: date
    cost: Decimal | None = None
    notes: str | None = None


class SerialSubscriptionUpdate(BaseModel):
    vendor_id: int | None = None
    fund_id: int | None = None
    branch_id: int | None = None
    subscription_number: str | None = None
    copies_ordered: int | None = None
    end_date: date | None = None
    cost: Decimal | None = None
    renewal_status: str | None = None
    cancelled_date: date | None = None
    cancellation_reason: str | None = None
    notes: str | None = None


class SerialSubscriptionResponse(BaseModel):
    id: int
    serial_title_id: int
    serial_title_name: str | None = None
    vendor_id: int | None
    vendor_name: str | None = None
    fund_id: int | None
    branch_id: int | None
    branch_name: str | None = None
    subscription_number: str | None
    copies_ordered: int
    start_date: date
    end_date: date
    cost: Decimal | None
    renewal_status: str
    cancelled_date: date | None
    cancellation_reason: str | None
    notes: str | None
    created_at: datetime

    class Config:
        from_attributes = True


class SerialSubscriptionListResponse(BaseModel):
    items: list[SerialSubscriptionResponse]
    total: int
    page: int
    per_page: int


# ── Issue ──────────────────────────────────────────────────────────

class SerialIssueCheckinRequest(BaseModel):
    """Check in one or more issues."""
    issue_ids: list[int] = Field(..., min_length=1)
    received_date: date | None = None  # defaults to today
    notes: str | None = None


class SerialIssueResponse(BaseModel):
    id: int
    serial_title_id: int
    serial_title_name: str | None = None
    serial_subscription_id: int
    volume: str | None
    number: str | None
    designation: str | None
    designation_override: str | None
    expected_date: date
    received_date: date | None
    received_by_name: str | None = None
    status: str
    is_combined: bool
    combined_designation: str | None
    is_supplement: bool
    supplement_title: str | None
    barcode: str | None
    branch_name: str | None = None
    notes: str | None
    created_at: datetime

    class Config:
        from_attributes = True


class SerialIssueListResponse(BaseModel):
    items: list[SerialIssueResponse]
    total: int
    page: int
    per_page: int


# ── Claim ──────────────────────────────────────────────────────────

class SerialClaimCreate(BaseModel):
    claim_type: str = "not_received"
    claim_number: str | None = None
    notes: str | None = None


class SerialClaimUpdateResponse(BaseModel):
    response: str | None = None
    vendor_response_date: date | None = None
    replacement_expected_date: date | None = None
    resolution: str | None = None
    resolved_date: date | None = None


class SerialClaimResponse(BaseModel):
    id: int
    serial_issue_id: int
    claim_date: date
    claim_type: str
    claim_number: str | None
    claimed_by_name: str | None = None
    response: str | None
    vendor_response_date: date | None
    replacement_expected_date: date | None
    resolution: str | None
    resolved_date: date | None
    created_at: datetime

    class Config:
        from_attributes = True


# ── Dashboard ──────────────────────────────────────────────────────

class SerialsDashboardResponse(BaseModel):
    expected_today: int
    overdue_count: int
    claimed_count: int
    received_this_week: int
    expiring_subscriptions: int  # within 30 days
    total_active_titles: int
    total_active_subscriptions: int
```

**Step 2: Commit**

```bash
git add backend/app/schemas/serial.py
git commit -m "feat: add serials Pydantic schemas"
```

---

## Task 4: MARC Batch + Repair + PLS Schemas

**Files:**
- Create: `backend/app/schemas/marc_batch.py`
- Create: `backend/app/schemas/repair.py`
- Create: `backend/app/schemas/pls_export.py`

**Step 1: Create marc_batch.py schemas**

```python
"""Pydantic schemas for MARC batch import/export."""

from datetime import datetime

from pydantic import BaseModel, Field


class MarcImportPreviewRecord(BaseModel):
    index: int
    title: str | None
    author: str | None
    isbn: str | None
    lccn: str | None
    publisher: str | None
    year: str | None
    match_found: bool = False
    matched_item_id: int | None = None
    matched_item_title: str | None = None
    action: str = "import"  # import, merge, skip


class MarcImportPreviewResponse(BaseModel):
    job_id: int
    file_name: str
    total_records: int
    records: list[MarcImportPreviewRecord]
    duplicate_count: int


class MarcImportDecision(BaseModel):
    index: int
    action: str  # import, merge, skip


class MarcImportExecuteRequest(BaseModel):
    decisions: list[MarcImportDecision]


class MarcExportRequest(BaseModel):
    format: str = "marc21"  # marc21, marcxml
    item_type: str | None = None
    date_from: datetime | None = None
    date_to: datetime | None = None
    collection: str | None = None
    incremental_since: datetime | None = None


class MarcBatchJobResponse(BaseModel):
    id: int
    job_type: str
    status: str
    file_name: str | None
    file_format: str | None
    total_records: int
    processed: int
    created_count: int
    updated_count: int
    skipped: int
    errors: list[dict]
    completed_at: datetime | None
    created_at: datetime

    class Config:
        from_attributes = True


class MarcBatchJobListResponse(BaseModel):
    items: list[MarcBatchJobResponse]
    total: int
    page: int
    per_page: int
```

**Step 2: Create repair.py schemas**

```python
"""Pydantic schemas for binding/repair workflow."""

from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, Field


class RepairRecordCreate(BaseModel):
    catalog_item_id: int
    repair_type: str
    damage_description: str | None = None
    estimated_cost: Decimal | None = None
    fund_id: int | None = None
    vendor_id: int | None = None
    notes: str | None = None


class RepairRecordUpdate(BaseModel):
    repair_type: str | None = None
    damage_description: str | None = None
    repair_notes: str | None = None
    estimated_cost: Decimal | None = None
    actual_cost: Decimal | None = None
    fund_id: int | None = None
    vendor_id: int | None = None
    expected_return_date: date | None = None


class RepairStatusUpdate(BaseModel):
    status: str
    notes: str | None = None
    sent_date: date | None = None
    returned_date: date | None = None
    actual_cost: Decimal | None = None


class RepairRecordResponse(BaseModel):
    id: int
    catalog_item_id: int
    item_title: str | None = None
    item_barcode: str | None = None
    reported_by_name: str | None = None
    repair_type: str
    status: str
    damage_description: str | None
    repair_notes: str | None
    estimated_cost: Decimal | None
    actual_cost: Decimal | None
    fund_id: int | None
    vendor_id: int | None
    vendor_name: str | None = None
    sent_date: date | None
    expected_return_date: date | None
    returned_date: date | None
    completed_by_name: str | None = None
    completed_date: date | None
    created_at: datetime

    class Config:
        from_attributes = True


class RepairRecordListResponse(BaseModel):
    items: list[RepairRecordResponse]
    total: int
    page: int
    per_page: int


class RepairDashboardResponse(BaseModel):
    assessed_count: int
    in_repair_count: int
    at_bindery_count: int
    completed_this_month: int
    avg_turnaround_days: float | None
    total_cost_this_month: Decimal
    total_cost_this_year: Decimal
```

**Step 3: Create pls_export.py schemas**

```python
"""Pydantic schemas for Public Libraries Survey (PLS) statistics export."""

from datetime import datetime

from pydantic import BaseModel


class PLSDataElement(BaseModel):
    code: str  # PLS field code (e.g., "TOTCIR", "BKVOL")
    label: str
    category: str  # collection, circulation, programs, staffing, finance, facilities
    value: int | float | str | None
    source: str  # auto, manual_override
    notes: str | None = None


class PLSPreviewResponse(BaseModel):
    fiscal_year: int
    library_name: str
    fscs_id: str | None  # Federal-State Cooperative System ID
    elements: list[PLSDataElement]
    auto_calculated: int
    manual_overrides: int
    missing: int


class PLSOverrideRequest(BaseModel):
    overrides: dict[str, int | float | str]  # code → value


class PLSExportHistoryItem(BaseModel):
    id: int
    fiscal_year: int
    generated_at: datetime
    generated_by_name: str | None
    element_count: int
    override_count: int


class PLSExportHistoryResponse(BaseModel):
    items: list[PLSExportHistoryItem]
    total: int
```

**Step 4: Commit**

```bash
git add backend/app/schemas/marc_batch.py backend/app/schemas/repair.py backend/app/schemas/pls_export.py
git commit -m "feat: add schemas for MARC batch, repairs, and PLS export"
```

---

## Task 5: Serials Service

**Files:**
- Create: `backend/app/services/serial_service.py`

**Step 1: Create service**

```python
"""Service layer for serials management."""

import logging
from datetime import date, timedelta
from dateutil.relativedelta import relativedelta

from sqlalchemy import func, select, and_, or_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.serial import (
    SerialTitle, SerialPredictionPattern, SerialSubscription,
    SerialIssue, SerialClaimLog,
    SerialIssueStatus, SubscriptionRenewalStatus, PublicationFrequency,
)
from app.models.user import User
from app.models.acquisition import Vendor, Fund
from app.models.multi_branch import Branch

logger = logging.getLogger(__name__)


class SerialService:
    """Core service for serial titles, subscriptions, issues, and claims."""

    def __init__(self, db: AsyncSession):
        self.db = db

    # ── Titles ─────────────────────────────────────────────────────

    async def list_titles(
        self, *, page: int = 1, per_page: int = 20,
        search: str | None = None, is_active: bool | None = None,
        frequency: str | None = None,
    ) -> tuple[list[SerialTitle], int]:
        query = select(SerialTitle)
        count_query = select(func.count(SerialTitle.id))

        if search:
            like = f"%{search}%"
            filt = or_(
                SerialTitle.title.ilike(like),
                SerialTitle.issn_print.ilike(like),
                SerialTitle.publisher.ilike(like),
            )
            query = query.where(filt)
            count_query = count_query.where(filt)

        if is_active is not None:
            query = query.where(SerialTitle.is_active == is_active)
            count_query = count_query.where(SerialTitle.is_active == is_active)

        if frequency:
            query = query.where(SerialTitle.frequency == frequency)
            count_query = count_query.where(SerialTitle.frequency == frequency)

        total = (await self.db.execute(count_query)).scalar() or 0
        offset = (page - 1) * per_page
        result = await self.db.execute(
            query.order_by(SerialTitle.title).offset(offset).limit(per_page)
        )
        return list(result.scalars().all()), total

    async def get_title(self, title_id: int) -> SerialTitle | None:
        result = await self.db.execute(
            select(SerialTitle)
            .options(
                selectinload(SerialTitle.subscriptions),
                selectinload(SerialTitle.prediction_patterns),
            )
            .where(SerialTitle.id == title_id)
        )
        return result.scalar_one_or_none()

    async def create_title(self, **kwargs) -> SerialTitle:
        title = SerialTitle(**kwargs)
        self.db.add(title)
        await self.db.flush()
        await self.db.refresh(title)
        return title

    async def update_title(self, title_id: int, updates: dict) -> SerialTitle | None:
        title = await self.get_title(title_id)
        if not title:
            return None
        for key, value in updates.items():
            if value is not None:
                setattr(title, key, value)
        await self.db.flush()
        await self.db.refresh(title)
        return title

    # ── Subscriptions ──────────────────────────────────────────────

    async def list_subscriptions(
        self, *, page: int = 1, per_page: int = 20,
        title_id: int | None = None, renewal_status: str | None = None,
    ) -> tuple[list, int]:
        query = (
            select(
                SerialSubscription,
                SerialTitle.title.label("serial_title_name"),
                Vendor.name.label("vendor_name"),
                Branch.name.label("branch_name"),
            )
            .outerjoin(SerialTitle, SerialTitle.id == SerialSubscription.serial_title_id)
            .outerjoin(Vendor, Vendor.id == SerialSubscription.vendor_id)
            .outerjoin(Branch, Branch.id == SerialSubscription.branch_id)
        )
        count_query = select(func.count(SerialSubscription.id))

        if title_id:
            query = query.where(SerialSubscription.serial_title_id == title_id)
            count_query = count_query.where(SerialSubscription.serial_title_id == title_id)
        if renewal_status:
            query = query.where(SerialSubscription.renewal_status == renewal_status)
            count_query = count_query.where(SerialSubscription.renewal_status == renewal_status)

        total = (await self.db.execute(count_query)).scalar() or 0
        offset = (page - 1) * per_page
        result = await self.db.execute(
            query.order_by(SerialSubscription.end_date.desc()).offset(offset).limit(per_page)
        )
        return list(result.all()), total

    async def create_subscription(self, **kwargs) -> SerialSubscription:
        sub = SerialSubscription(**kwargs)
        self.db.add(sub)
        await self.db.flush()
        await self.db.refresh(sub)
        return sub

    async def update_subscription(self, sub_id: int, updates: dict) -> SerialSubscription | None:
        result = await self.db.execute(
            select(SerialSubscription).where(SerialSubscription.id == sub_id)
        )
        sub = result.scalar_one_or_none()
        if not sub:
            return None
        for key, value in updates.items():
            if value is not None:
                setattr(sub, key, value)
        await self.db.flush()
        await self.db.refresh(sub)
        return sub

    # ── Issues ─────────────────────────────────────────────────────

    async def list_issues(
        self, *, page: int = 1, per_page: int = 20,
        title_id: int | None = None, subscription_id: int | None = None,
        status: str | None = None, expected_from: date | None = None,
        expected_to: date | None = None,
    ) -> tuple[list, int]:
        query = (
            select(SerialIssue, SerialTitle.title.label("serial_title_name"))
            .outerjoin(SerialTitle, SerialTitle.id == SerialIssue.serial_title_id)
        )
        count_query = select(func.count(SerialIssue.id))

        conditions = []
        if title_id:
            conditions.append(SerialIssue.serial_title_id == title_id)
        if subscription_id:
            conditions.append(SerialIssue.serial_subscription_id == subscription_id)
        if status:
            conditions.append(SerialIssue.status == status)
        if expected_from:
            conditions.append(SerialIssue.expected_date >= expected_from)
        if expected_to:
            conditions.append(SerialIssue.expected_date <= expected_to)

        if conditions:
            combined = and_(*conditions)
            query = query.where(combined)
            count_query = count_query.where(combined)

        total = (await self.db.execute(count_query)).scalar() or 0
        offset = (page - 1) * per_page
        result = await self.db.execute(
            query.order_by(SerialIssue.expected_date.desc()).offset(offset).limit(per_page)
        )
        return list(result.all()), total

    async def checkin_issues(
        self, issue_ids: list[int], received_by_id: int,
        received_date: date | None = None, notes: str | None = None,
    ) -> list[SerialIssue]:
        recv_date = received_date or date.today()
        result = await self.db.execute(
            select(SerialIssue).where(SerialIssue.id.in_(issue_ids))
        )
        issues = list(result.scalars().all())
        checked_in = []
        for issue in issues:
            issue.status = SerialIssueStatus.received
            issue.received_date = recv_date
            issue.received_by_id = received_by_id
            if notes:
                issue.notes = (issue.notes or "") + f"\n{notes}" if issue.notes else notes
            checked_in.append(issue)
        await self.db.flush()
        return checked_in

    # ── Claims ─────────────────────────────────────────────────────

    async def create_claim(
        self, issue_id: int, claimed_by_id: int, claim_type: str = "not_received",
        claim_number: str | None = None, notes: str | None = None,
    ) -> SerialClaimLog:
        # Update issue status
        result = await self.db.execute(
            select(SerialIssue).where(SerialIssue.id == issue_id)
        )
        issue = result.scalar_one_or_none()
        if issue:
            issue.status = SerialIssueStatus.claimed

        claim = SerialClaimLog(
            serial_issue_id=issue_id,
            claim_date=date.today(),
            claim_type=claim_type,
            claim_number=claim_number,
            claimed_by_id=claimed_by_id,
            response=notes,
        )
        self.db.add(claim)
        await self.db.flush()
        await self.db.refresh(claim)
        return claim

    # ── Prediction ─────────────────────────────────────────────────

    async def predict_issues(
        self, title_id: int, subscription_id: int, months_ahead: int = 12,
    ) -> list[SerialIssue]:
        """Generate expected issues based on prediction pattern."""
        result = await self.db.execute(
            select(SerialPredictionPattern).where(
                SerialPredictionPattern.serial_title_id == title_id,
                SerialPredictionPattern.is_active == True,
            ).order_by(SerialPredictionPattern.effective_from.desc()).limit(1)
        )
        pattern = result.scalar_one_or_none()
        if not pattern:
            return []

        today = date.today()
        end_date = today + relativedelta(months=months_ahead)
        details = pattern.pattern_details or {}
        combined_months = details.get("combined_months", [])
        publication_gaps = details.get("publication_gaps", [])

        dates = self._generate_dates(pattern.frequency, today, end_date, details)

        # Filter out gaps
        filtered_dates = []
        for d in dates:
            in_gap = False
            for gap in publication_gaps:
                gap_from = date.fromisoformat(gap["from"] + "-01")
                gap_to_parts = gap["to"].split("-")
                gap_to = date(int(gap_to_parts[0]), int(gap_to_parts[1]), 28)
                if gap_from <= d <= gap_to:
                    in_gap = True
                    break
            if not in_gap:
                filtered_dates.append(d)

        # Generate issues
        vol = pattern.starting_volume or 1
        num = pattern.starting_number or 1
        npv = pattern.numbers_per_volume or 12
        template = pattern.designation_template or "Vol. {volume}, No. {number}"

        created = []
        for d in filtered_dates:
            # Check for combined months
            is_combined = False
            combined_desig = None
            skip = False
            for cm in combined_months:
                if d.month == cm[1]:
                    skip = True
                    break
                if d.month == cm[0]:
                    is_combined = True
                    combined_desig = f"No. {num}/{num + 1}"
                    break
            if skip:
                continue

            designation = template.format(volume=vol, number=num, year=d.year)

            # Check if issue already exists
            existing = await self.db.execute(
                select(SerialIssue.id).where(
                    SerialIssue.serial_title_id == title_id,
                    SerialIssue.serial_subscription_id == subscription_id,
                    SerialIssue.volume == str(vol),
                    SerialIssue.number == str(num),
                )
            )
            if existing.scalar_one_or_none():
                num += 2 if is_combined else 1
                if num > npv:
                    vol += 1
                    num = 1
                continue

            issue = SerialIssue(
                serial_title_id=title_id,
                serial_subscription_id=subscription_id,
                volume=str(vol),
                number=str(num),
                designation=designation,
                expected_date=d,
                status=SerialIssueStatus.expected,
                is_combined=is_combined,
                combined_designation=combined_desig,
            )
            self.db.add(issue)
            created.append(issue)

            num += 2 if is_combined else 1
            if num > npv:
                vol += 1
                num = 1

        await self.db.flush()
        return created

    def _generate_dates(
        self, frequency: str, start: date, end: date, details: dict,
    ) -> list[date]:
        """Generate expected arrival dates based on frequency."""
        dates = []
        current = start
        day_of_month = details.get("day_of_month", 1)
        day_of_week = details.get("day_of_week", 0)

        if frequency in ("monthly", "bimonthly"):
            step = 1 if frequency == "monthly" else 2
            current = current.replace(day=min(day_of_month, 28))
            if current < start:
                current += relativedelta(months=step)
            while current <= end:
                dates.append(current)
                current += relativedelta(months=step)

        elif frequency == "weekly":
            current = current + timedelta(days=(day_of_week - current.weekday()) % 7)
            while current <= end:
                dates.append(current)
                current += timedelta(weeks=1)

        elif frequency == "biweekly":
            current = current + timedelta(days=(day_of_week - current.weekday()) % 7)
            while current <= end:
                dates.append(current)
                current += timedelta(weeks=2)

        elif frequency == "quarterly":
            expected_months = details.get("expected_months", [1, 4, 7, 10])
            for yr in range(start.year, end.year + 1):
                for m in expected_months:
                    d = date(yr, m, min(day_of_month, 28))
                    if start <= d <= end:
                        dates.append(d)

        elif frequency == "semimonthly":
            days = details.get("days_of_month", [1, 15])
            current = start.replace(day=1)
            while current <= end:
                for d in days:
                    dt = current.replace(day=min(d, 28))
                    if start <= dt <= end:
                        dates.append(dt)
                current += relativedelta(months=1)

        elif frequency == "semiannual":
            expected_months = details.get("expected_months", [1, 7])
            for yr in range(start.year, end.year + 1):
                for m in expected_months:
                    d = date(yr, m, min(day_of_month, 28))
                    if start <= d <= end:
                        dates.append(d)

        elif frequency == "annual":
            month = details.get("expected_months", [1])[0] if details.get("expected_months") else 1
            for yr in range(start.year, end.year + 1):
                d = date(yr, month, min(day_of_month, 28))
                if start <= d <= end:
                    dates.append(d)

        elif frequency == "irregular":
            expected_months = details.get("expected_months", [])
            for yr in range(start.year, end.year + 1):
                for m in expected_months:
                    d = date(yr, m, min(day_of_month, 28))
                    if start <= d <= end:
                        dates.append(d)

        return sorted(dates)

    # ── Dashboard ──────────────────────────────────────────────────

    async def get_dashboard(self) -> dict:
        today = date.today()
        week_ago = today - timedelta(days=7)
        thirty_days = today + timedelta(days=30)

        stats = (await self.db.execute(select(
            func.count(SerialIssue.id).filter(
                and_(SerialIssue.status == SerialIssueStatus.expected, SerialIssue.expected_date == today)
            ).label("expected_today"),
            func.count(SerialIssue.id).filter(
                and_(SerialIssue.status == SerialIssueStatus.expected, SerialIssue.expected_date < today)
            ).label("overdue_count"),
            func.count(SerialIssue.id).filter(
                SerialIssue.status == SerialIssueStatus.claimed
            ).label("claimed_count"),
            func.count(SerialIssue.id).filter(
                and_(SerialIssue.status == SerialIssueStatus.received, SerialIssue.received_date >= week_ago)
            ).label("received_this_week"),
        ))).one()

        active_titles = (await self.db.execute(
            select(func.count(SerialTitle.id)).where(SerialTitle.is_active == True)
        )).scalar() or 0

        active_subs = (await self.db.execute(
            select(func.count(SerialSubscription.id)).where(
                SerialSubscription.renewal_status == SubscriptionRenewalStatus.active
            )
        )).scalar() or 0

        expiring_subs = (await self.db.execute(
            select(func.count(SerialSubscription.id)).where(
                and_(
                    SerialSubscription.renewal_status == SubscriptionRenewalStatus.active,
                    SerialSubscription.end_date <= thirty_days,
                    SerialSubscription.end_date >= today,
                )
            )
        )).scalar() or 0

        return {
            "expected_today": stats.expected_today,
            "overdue_count": stats.overdue_count,
            "claimed_count": stats.claimed_count,
            "received_this_week": stats.received_this_week,
            "expiring_subscriptions": expiring_subs,
            "total_active_titles": active_titles,
            "total_active_subscriptions": active_subs,
        }
```

**Step 2: Commit**

```bash
git add backend/app/services/serial_service.py
git commit -m "feat: add serials service with titles, subscriptions, issues, claims, prediction"
```

---

## Task 6: Repair Service

**Files:**
- Create: `backend/app/services/repair_service.py`

**Step 1: Create service**

```python
"""Service layer for binding/repair workflow."""

import logging
from datetime import date
from decimal import Decimal

from sqlalchemy import func, select, and_, extract
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.repair import RepairRecord, RepairStatus, VALID_REPAIR_TRANSITIONS
from app.models.catalog import CatalogItem, ItemStatus
from app.models.acquisition import Vendor
from app.models.user import User

logger = logging.getLogger(__name__)


class RepairService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def list_repairs(
        self, *, page: int = 1, per_page: int = 20,
        status: str | None = None, repair_type: str | None = None,
    ) -> tuple[list, int]:
        query = (
            select(
                RepairRecord,
                CatalogItem.title.label("item_title"),
                CatalogItem.barcode.label("item_barcode"),
                Vendor.name.label("vendor_name"),
            )
            .outerjoin(CatalogItem, CatalogItem.id == RepairRecord.catalog_item_id)
            .outerjoin(Vendor, Vendor.id == RepairRecord.vendor_id)
        )
        count_query = select(func.count(RepairRecord.id))

        if status:
            query = query.where(RepairRecord.status == status)
            count_query = count_query.where(RepairRecord.status == status)
        if repair_type:
            query = query.where(RepairRecord.repair_type == repair_type)
            count_query = count_query.where(RepairRecord.repair_type == repair_type)

        total = (await self.db.execute(count_query)).scalar() or 0
        offset = (page - 1) * per_page
        result = await self.db.execute(
            query.order_by(RepairRecord.created_at.desc()).offset(offset).limit(per_page)
        )
        return list(result.all()), total

    async def get_repair(self, repair_id: int) -> RepairRecord | None:
        result = await self.db.execute(
            select(RepairRecord).where(RepairRecord.id == repair_id)
        )
        return result.scalar_one_or_none()

    async def create_repair(self, reported_by_id: int, **kwargs) -> RepairRecord:
        record = RepairRecord(reported_by_id=reported_by_id, **kwargs)
        self.db.add(record)
        await self.db.flush()
        await self.db.refresh(record)
        return record

    async def update_repair(self, repair_id: int, updates: dict) -> RepairRecord | None:
        record = await self.get_repair(repair_id)
        if not record:
            return None
        for key, value in updates.items():
            if value is not None:
                setattr(record, key, value)
        await self.db.flush()
        await self.db.refresh(record)
        return record

    async def update_status(
        self, repair_id: int, new_status: str, staff_id: int,
        **kwargs,
    ) -> RepairRecord | None:
        record = await self.get_repair(repair_id)
        if not record:
            return None

        current = record.status.value if hasattr(record.status, "value") else record.status
        valid_next = VALID_REPAIR_TRANSITIONS.get(current, [])
        if new_status not in valid_next:
            raise ValueError(
                f"Cannot transition from '{current}' to '{new_status}'. "
                f"Valid transitions: {valid_next}"
            )

        record.status = new_status

        # Side effects
        if new_status in ("in_repair", "at_bindery"):
            record.sent_date = kwargs.get("sent_date") or date.today()
            # Update catalog item status
            if record.catalog_item_id:
                item_result = await self.db.execute(
                    select(CatalogItem).where(CatalogItem.id == record.catalog_item_id)
                )
                item = item_result.scalar_one_or_none()
                if item:
                    item.status = ItemStatus.in_processing

        elif new_status == "returned":
            record.returned_date = kwargs.get("returned_date") or date.today()

        elif new_status == "completed":
            record.completed_by_id = staff_id
            record.completed_date = date.today()
            record.actual_cost = kwargs.get("actual_cost", record.actual_cost)
            # Restore catalog item
            if record.catalog_item_id:
                item_result = await self.db.execute(
                    select(CatalogItem).where(CatalogItem.id == record.catalog_item_id)
                )
                item = item_result.scalar_one_or_none()
                if item:
                    item.status = ItemStatus.available

        elif new_status == "withdrawn":
            if record.catalog_item_id:
                item_result = await self.db.execute(
                    select(CatalogItem).where(CatalogItem.id == record.catalog_item_id)
                )
                item = item_result.scalar_one_or_none()
                if item:
                    item.status = ItemStatus.withdrawn

        if kwargs.get("notes"):
            record.repair_notes = (record.repair_notes or "") + f"\n{kwargs['notes']}" if record.repair_notes else kwargs["notes"]

        await self.db.flush()
        await self.db.refresh(record)
        return record

    async def get_dashboard(self) -> dict:
        today = date.today()
        month_start = today.replace(day=1)
        year_start = today.replace(month=1, day=1)

        stats = (await self.db.execute(select(
            func.count(RepairRecord.id).filter(RepairRecord.status == "assessed").label("assessed_count"),
            func.count(RepairRecord.id).filter(RepairRecord.status == "in_repair").label("in_repair_count"),
            func.count(RepairRecord.id).filter(RepairRecord.status == "at_bindery").label("at_bindery_count"),
            func.count(RepairRecord.id).filter(
                and_(RepairRecord.status == "completed", RepairRecord.completed_date >= month_start)
            ).label("completed_this_month"),
            func.coalesce(func.sum(RepairRecord.actual_cost).filter(
                and_(RepairRecord.status == "completed", RepairRecord.completed_date >= month_start)
            ), 0).label("total_cost_month"),
            func.coalesce(func.sum(RepairRecord.actual_cost).filter(
                and_(RepairRecord.status == "completed", RepairRecord.completed_date >= year_start)
            ), 0).label("total_cost_year"),
        ))).one()

        # Average turnaround for completed items this month
        avg_result = await self.db.execute(
            select(func.avg(
                func.extract("epoch", RepairRecord.updated_at) - func.extract("epoch", RepairRecord.created_at)
            )).where(
                RepairRecord.status == "completed",
                RepairRecord.completed_date >= month_start,
            )
        )
        avg_seconds = avg_result.scalar()
        avg_days = round(avg_seconds / 86400, 1) if avg_seconds else None

        return {
            "assessed_count": stats.assessed_count,
            "in_repair_count": stats.in_repair_count,
            "at_bindery_count": stats.at_bindery_count,
            "completed_this_month": stats.completed_this_month,
            "avg_turnaround_days": avg_days,
            "total_cost_this_month": Decimal(str(stats.total_cost_month)),
            "total_cost_this_year": Decimal(str(stats.total_cost_year)),
        }
```

**Step 2: Commit**

```bash
git add backend/app/services/repair_service.py
git commit -m "feat: add repair service with status transitions and catalog item sync"
```

---

## Task 7: MARC Batch Service

**Files:**
- Create: `backend/app/services/marc_batch_service.py`

**Step 1: Create service**

```python
"""Service layer for MARC batch import/export."""

import io
import logging
from datetime import datetime, timezone

from pymarc import MARCReader, Record, Field, Subfield, XMLWriter, MARCWriter
from sqlalchemy import func, select, and_
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.marc_batch import MarcBatchJob, MarcBatchJobType, MarcBatchJobStatus
from app.models.catalog import CatalogItem, ItemType, ItemStatus

logger = logging.getLogger(__name__)


class MarcBatchService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def parse_upload(
        self, file_content: bytes, file_name: str, file_format: str, user_id: int,
    ) -> tuple[MarcBatchJob, list[dict]]:
        """Parse an uploaded MARC file and return preview records."""
        job = MarcBatchJob(
            job_type=MarcBatchJobType.import_job,
            status=MarcBatchJobStatus.pending,
            file_name=file_name,
            file_format=file_format,
            created_by_id=user_id,
        )
        self.db.add(job)
        await self.db.flush()

        records = []
        if file_format == "marc21":
            reader = MARCReader(io.BytesIO(file_content), to_unicode=True, force_utf8=True)
        else:
            # For MARCXML, pymarc handles it differently
            from pymarc import parse_xml_to_array
            reader = parse_xml_to_array(io.BytesIO(file_content))

        for idx, record in enumerate(reader):
            if record is None:
                continue
            title = record.title() if hasattr(record, "title") else str(record.get("245", ""))
            author = record.author() if hasattr(record, "author") else str(record.get("100", ""))
            isbn = record.isbn() if hasattr(record, "isbn") else None
            lccn = str(record.get("010", "")).strip() if record.get("010") else None
            publisher = str(record.get("260", {}).get("b", "")) if record.get("260") else None
            year = str(record.get("260", {}).get("c", "")) if record.get("260") else None

            # Check for existing match by ISBN
            match_id = None
            match_title = None
            if isbn:
                existing = await self.db.execute(
                    select(CatalogItem.id, CatalogItem.title).where(CatalogItem.isbn == isbn).limit(1)
                )
                row = existing.first()
                if row:
                    match_id = row.id
                    match_title = row.title

            records.append({
                "index": idx,
                "title": title,
                "author": author,
                "isbn": isbn,
                "lccn": lccn,
                "publisher": publisher,
                "year": year,
                "match_found": match_id is not None,
                "matched_item_id": match_id,
                "matched_item_title": match_title,
                "action": "merge" if match_id else "import",
            })

        job.total_records = len(records)
        await self.db.flush()
        await self.db.refresh(job)
        return job, records

    async def execute_import(
        self, job_id: int, decisions: list[dict],
    ) -> MarcBatchJob:
        """Execute import with staff decisions per record."""
        result = await self.db.execute(
            select(MarcBatchJob).where(MarcBatchJob.id == job_id)
        )
        job = result.scalar_one_or_none()
        if not job:
            raise ValueError(f"Job {job_id} not found")

        job.status = MarcBatchJobStatus.processing
        created = 0
        updated = 0
        skipped = 0
        errors = []

        for decision in decisions:
            try:
                if decision["action"] == "skip":
                    skipped += 1
                elif decision["action"] == "import":
                    # Create new CatalogItem from MARC data
                    item = CatalogItem(
                        title=decision.get("title", "Unknown"),
                        author=decision.get("author"),
                        isbn=decision.get("isbn"),
                        publisher=decision.get("publisher"),
                        publication_year=self._extract_year(decision.get("year")),
                        item_type=ItemType.book,
                        status=ItemStatus.in_processing,
                    )
                    self.db.add(item)
                    created += 1
                elif decision["action"] == "merge":
                    if decision.get("matched_item_id"):
                        item_result = await self.db.execute(
                            select(CatalogItem).where(CatalogItem.id == decision["matched_item_id"])
                        )
                        item = item_result.scalar_one_or_none()
                        if item:
                            # Fill in missing fields only
                            if not item.publisher and decision.get("publisher"):
                                item.publisher = decision["publisher"]
                            if not item.publication_year and decision.get("year"):
                                item.publication_year = self._extract_year(decision["year"])
                            updated += 1
            except Exception as e:
                errors.append({"index": decision.get("index", -1), "error": str(e)})
                logger.warning(f"MARC import error at index {decision.get('index')}: {e}")

        job.processed = created + updated + skipped
        job.created_count = created
        job.updated_count = updated
        job.skipped = skipped
        job.errors = errors
        job.status = MarcBatchJobStatus.completed
        job.completed_at = datetime.now(timezone.utc)
        await self.db.flush()
        await self.db.refresh(job)
        return job

    async def generate_export(
        self, file_format: str, user_id: int,
        item_type: str | None = None, date_from: datetime | None = None,
        date_to: datetime | None = None, incremental_since: datetime | None = None,
    ) -> tuple[MarcBatchJob, bytes]:
        """Generate MARC export file."""
        job = MarcBatchJob(
            job_type=MarcBatchJobType.export_job,
            status=MarcBatchJobStatus.processing,
            file_format=file_format,
            created_by_id=user_id,
            filter_criteria={
                "item_type": item_type,
                "date_from": str(date_from) if date_from else None,
                "date_to": str(date_to) if date_to else None,
                "incremental_since": str(incremental_since) if incremental_since else None,
            },
        )
        self.db.add(job)
        await self.db.flush()

        query = select(CatalogItem).where(CatalogItem.status != ItemStatus.withdrawn)
        if item_type:
            query = query.where(CatalogItem.item_type == item_type)
        if date_from:
            query = query.where(CatalogItem.created_at >= date_from)
        if date_to:
            query = query.where(CatalogItem.created_at <= date_to)
        if incremental_since:
            query = query.where(CatalogItem.updated_at >= incremental_since)

        result = await self.db.execute(query.order_by(CatalogItem.id))
        items = list(result.scalars().all())

        output = io.BytesIO()
        for item in items:
            record = self._item_to_marc(item)
            if file_format == "marcxml":
                writer = XMLWriter(output)
                writer.write(record)
                writer.close()
            else:
                writer = MARCWriter(output)
                writer.write(record)
                writer.close()

        job.total_records = len(items)
        job.processed = len(items)
        job.status = MarcBatchJobStatus.completed
        job.completed_at = datetime.now(timezone.utc)
        job.file_name = f"export_{job.id}.{'xml' if file_format == 'marcxml' else 'mrc'}"
        await self.db.flush()
        await self.db.refresh(job)
        return job, output.getvalue()

    async def list_jobs(
        self, *, page: int = 1, per_page: int = 20,
        job_type: str | None = None,
    ) -> tuple[list[MarcBatchJob], int]:
        query = select(MarcBatchJob)
        count_query = select(func.count(MarcBatchJob.id))
        if job_type:
            query = query.where(MarcBatchJob.job_type == job_type)
            count_query = count_query.where(MarcBatchJob.job_type == job_type)
        total = (await self.db.execute(count_query)).scalar() or 0
        offset = (page - 1) * per_page
        result = await self.db.execute(
            query.order_by(MarcBatchJob.created_at.desc()).offset(offset).limit(per_page)
        )
        return list(result.scalars().all()), total

    def _item_to_marc(self, item: CatalogItem) -> Record:
        """Convert a CatalogItem to a pymarc Record."""
        record = Record()
        # 245 - Title
        if item.title:
            record.add_field(Field(
                tag="245", indicators=["0", "0"],
                subfields=[Subfield(code="a", value=item.title)],
            ))
        # 100 - Author
        if item.author:
            record.add_field(Field(
                tag="100", indicators=["1", " "],
                subfields=[Subfield(code="a", value=item.author)],
            ))
        # 020 - ISBN
        if item.isbn:
            record.add_field(Field(
                tag="020", indicators=[" ", " "],
                subfields=[Subfield(code="a", value=item.isbn)],
            ))
        # 260 - Publisher/Year
        subfields_260 = []
        if item.publisher:
            subfields_260.append(Subfield(code="b", value=item.publisher))
        if item.publication_year:
            subfields_260.append(Subfield(code="c", value=str(item.publication_year)))
        if subfields_260:
            record.add_field(Field(
                tag="260", indicators=[" ", " "],
                subfields=subfields_260,
            ))
        return record

    @staticmethod
    def _extract_year(year_str: str | None) -> int | None:
        if not year_str:
            return None
        import re
        match = re.search(r"(\d{4})", year_str)
        return int(match.group(1)) if match else None
```

**Step 2: Commit**

```bash
git add backend/app/services/marc_batch_service.py
git commit -m "feat: add MARC batch import/export service with preview and decisions"
```

---

## Task 8: PLS Export Service

**Files:**
- Create: `backend/app/services/pls_export_service.py`

**Step 1: Create service**

```python
"""Service layer for Public Libraries Survey (PLS) statistics export."""

import csv
import io
import logging
from datetime import date

from sqlalchemy import func, select, and_
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.catalog import CatalogItem, ItemType, ItemStatus
from app.models.circulation import Checkout, CheckoutStatus
from app.models.user import User, UserRole
from app.models.event import Event
from app.models.program import Program, ProgramRegistration
from app.models.interlibrary_loan import InterlibraryLoanRequest
from app.models.acquisition import Fund

logger = logging.getLogger(__name__)

# PLS field definitions — code, label, category
PLS_FIELDS = [
    # Collection
    ("BKVOL", "Print materials", "collection"),
    ("EBOOK", "Electronic books", "collection"),
    ("AUDIO_PH", "Physical audio materials", "collection"),
    ("AUDIO_DL", "Downloadable audio materials", "collection"),
    ("VIDEO_PH", "Physical video materials", "collection"),
    ("OTHER_PH", "Other physical materials", "collection"),
    ("EC_DBASE", "Licensed databases", "collection"),
    # Circulation
    ("TOTCIR", "Total circulation", "circulation"),
    ("KIDCIRCL", "Children's circulation", "circulation"),
    ("ELMATCIR", "Electronic materials circulation", "circulation"),
    ("PHYSCIR", "Physical materials circulation", "circulation"),
    ("TOTCOLL", "Total collection expenditures", "circulation"),
    # Usage
    ("VISITS", "Library visits", "usage"),
    ("REFERENC", "Reference transactions", "usage"),
    ("REGBOR", "Registered borrowers", "usage"),
    # Programs
    ("TOTPRO", "Total programs", "programs"),
    ("KIDPRO", "Children's programs", "programs"),
    ("YAPRO", "Young adult programs", "programs"),
    ("TOTATTEN", "Total program attendance", "programs"),
    # Staffing
    ("LIBRARIA", "ALA-MLS librarians (FTE)", "staffing"),
    ("OTHPAID", "Other paid staff (FTE)", "staffing"),
    ("TOTSTAFF", "Total paid staff (FTE)", "staffing"),
    # Finance
    ("LOCGVT", "Local government revenue", "finance"),
    ("STGVT", "State government revenue", "finance"),
    ("FEDGVT", "Federal government revenue", "finance"),
    ("OTHINCM", "Other revenue", "finance"),
    ("TOTINCM", "Total operating revenue", "finance"),
    ("SALARIES", "Staff expenditures", "finance"),
    ("BENEFIT", "Employee benefits", "finance"),
    ("TOTOPEXP", "Total operating expenditures", "finance"),
    ("PRMATEXP", "Print material expenditures", "finance"),
    ("ELMATEXP", "Electronic material expenditures", "finance"),
    ("OTHMATEX", "Other material expenditures", "finance"),
    ("TOTEXPCO", "Total collection expenditures", "finance"),
    ("CAPITAL", "Capital expenditures", "finance"),
    # Facilities
    ("CENTLIB", "Central libraries", "facilities"),
    ("BRANLIB", "Branch libraries", "facilities"),
    ("BKMOB", "Bookmobiles", "facilities"),
    ("HRS_OPEN", "Total annual public service hours", "facilities"),
]


class PLSExportService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def generate_preview(
        self, fiscal_year: int, overrides: dict | None = None,
    ) -> dict:
        """Generate PLS preview with auto-calculated and overridable values."""
        fy_start = date(fiscal_year - 1, 7, 1)
        fy_end = date(fiscal_year, 6, 30)
        overrides = overrides or {}

        elements = []
        auto_count = 0
        override_count = 0
        missing_count = 0

        for code, label, category in PLS_FIELDS:
            if code in overrides:
                elements.append({
                    "code": code, "label": label, "category": category,
                    "value": overrides[code], "source": "manual_override", "notes": None,
                })
                override_count += 1
                continue

            value = await self._calculate_field(code, fy_start, fy_end)
            source = "auto" if value is not None else "auto"
            if value is None:
                missing_count += 1
            else:
                auto_count += 1

            elements.append({
                "code": code, "label": label, "category": category,
                "value": value, "source": source, "notes": None,
            })

        return {
            "fiscal_year": fiscal_year,
            "library_name": "L30 Library",
            "fscs_id": None,
            "elements": elements,
            "auto_calculated": auto_count,
            "manual_overrides": override_count,
            "missing": missing_count,
        }

    async def generate_csv(self, fiscal_year: int, overrides: dict | None = None) -> str:
        """Generate PLS CSV export."""
        preview = await self.generate_preview(fiscal_year, overrides)
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Field Code", "Field Label", "Category", "Value", "Source"])
        for elem in preview["elements"]:
            writer.writerow([
                elem["code"], elem["label"], elem["category"],
                elem["value"] if elem["value"] is not None else "",
                elem["source"],
            ])
        return output.getvalue()

    async def _calculate_field(self, code: str, fy_start: date, fy_end: date):
        """Auto-calculate a PLS field from existing data."""
        fy_filter = and_(
            Checkout.checkout_date >= fy_start,
            Checkout.checkout_date <= fy_end,
        )

        if code == "BKVOL":
            return (await self.db.execute(
                select(func.count(CatalogItem.id)).where(
                    CatalogItem.item_type.in_([ItemType.book]),
                    CatalogItem.status != ItemStatus.withdrawn,
                )
            )).scalar()

        elif code == "EBOOK":
            return (await self.db.execute(
                select(func.count(CatalogItem.id)).where(
                    CatalogItem.item_type == ItemType.ebook,
                    CatalogItem.status != ItemStatus.withdrawn,
                )
            )).scalar()

        elif code == "AUDIO_PH":
            return (await self.db.execute(
                select(func.count(CatalogItem.id)).where(
                    CatalogItem.item_type.in_([ItemType.cd, ItemType.vinyl]),
                    CatalogItem.status != ItemStatus.withdrawn,
                )
            )).scalar()

        elif code == "VIDEO_PH":
            return (await self.db.execute(
                select(func.count(CatalogItem.id)).where(
                    CatalogItem.item_type.in_([ItemType.dvd, ItemType.bluray]),
                    CatalogItem.status != ItemStatus.withdrawn,
                )
            )).scalar()

        elif code == "OTHER_PH":
            return (await self.db.execute(
                select(func.count(CatalogItem.id)).where(
                    CatalogItem.item_type.in_([
                        ItemType.game, ItemType.equipment, ItemType.kit,
                        ItemType.magazine, ItemType.other,
                    ]),
                    CatalogItem.status != ItemStatus.withdrawn,
                )
            )).scalar()

        elif code == "TOTCIR":
            return (await self.db.execute(
                select(func.count(Checkout.id)).where(fy_filter)
            )).scalar()

        elif code == "REGBOR":
            return (await self.db.execute(
                select(func.count(User.id)).where(User.role == UserRole.PATRON)
            )).scalar()

        elif code == "TOTPRO":
            return (await self.db.execute(
                select(func.count(Event.id)).where(
                    Event.start_date >= fy_start,
                    Event.start_date <= fy_end,
                )
            )).scalar()

        # Fields that need manual input (staffing FTE, financials, etc.)
        return None
```

**Step 2: Commit**

```bash
git add backend/app/services/pls_export_service.py
git commit -m "feat: add PLS statistics export service with auto-calculation"
```

---

## Task 9: Serials API Router

**Files:**
- Create: `backend/app/api/v1/serials.py`
- Modify: `backend/app/main.py` (register router)
- Modify: `backend/app/api/v1/feature_guards.py` (add guard)

**Step 1: Create serials router**

```python
"""Serials management API endpoints."""

import logging
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.user import User
from ...schemas.serial import (
    SerialTitleCreate, SerialTitleUpdate, SerialTitleResponse, SerialTitleListResponse,
    PredictionPatternCreate, PredictionPatternResponse,
    SerialSubscriptionCreate, SerialSubscriptionUpdate,
    SerialSubscriptionResponse, SerialSubscriptionListResponse,
    SerialIssueCheckinRequest, SerialIssueResponse, SerialIssueListResponse,
    SerialClaimCreate, SerialClaimResponse, SerialClaimUpdateResponse,
    SerialsDashboardResponse,
)
from ...services.serial_service import SerialService
from .auth import get_current_user
from .dependencies import require_staff

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/serials", tags=["serials"])


def _get_service(db: AsyncSession = Depends(get_db)) -> SerialService:
    return SerialService(db)


# ── Dashboard ──────────────────────────────────────────────────────

@router.get("/dashboard", response_model=SerialsDashboardResponse)
async def get_dashboard(
    current_user: User = Depends(get_current_user),
    service: SerialService = Depends(_get_service),
):
    require_staff(current_user)
    return await service.get_dashboard()


# ── Titles ─────────────────────────────────────────────────────────

@router.get("/titles", response_model=SerialTitleListResponse)
async def list_titles(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    search: str | None = Query(None),
    is_active: bool | None = Query(None),
    frequency: str | None = Query(None),
    current_user: User = Depends(get_current_user),
    service: SerialService = Depends(_get_service),
):
    require_staff(current_user)
    items, total = await service.list_titles(
        page=page, per_page=per_page, search=search,
        is_active=is_active, frequency=frequency,
    )
    return SerialTitleListResponse(
        items=[SerialTitleResponse.model_validate(t) for t in items],
        total=total, page=page, per_page=per_page,
    )


@router.post("/titles", response_model=SerialTitleResponse, status_code=status.HTTP_201_CREATED)
async def create_title(
    data: SerialTitleCreate,
    current_user: User = Depends(get_current_user),
    service: SerialService = Depends(_get_service),
    db: AsyncSession = Depends(get_db),
):
    require_staff(current_user)
    title = await service.create_title(
        **data.model_dump(exclude_unset=True),
        created_by_id=current_user.id,
    )
    await db.commit()
    return SerialTitleResponse.model_validate(title)


@router.get("/titles/{title_id}", response_model=SerialTitleResponse)
async def get_title(
    title_id: int,
    current_user: User = Depends(get_current_user),
    service: SerialService = Depends(_get_service),
):
    require_staff(current_user)
    title = await service.get_title(title_id)
    if not title:
        raise HTTPException(status_code=404, detail="Serial title not found")
    return SerialTitleResponse.model_validate(title)


@router.patch("/titles/{title_id}", response_model=SerialTitleResponse)
async def update_title(
    title_id: int,
    data: SerialTitleUpdate,
    current_user: User = Depends(get_current_user),
    service: SerialService = Depends(_get_service),
    db: AsyncSession = Depends(get_db),
):
    require_staff(current_user)
    title = await service.update_title(title_id, data.model_dump(exclude_unset=True))
    if not title:
        raise HTTPException(status_code=404, detail="Serial title not found")
    await db.commit()
    return SerialTitleResponse.model_validate(title)


# ── Prediction ─────────────────────────────────────────────────────

@router.post("/titles/{title_id}/predict", response_model=list[SerialIssueResponse])
async def predict_issues(
    title_id: int,
    subscription_id: int = Query(...),
    months_ahead: int = Query(12, ge=1, le=24),
    current_user: User = Depends(get_current_user),
    service: SerialService = Depends(_get_service),
    db: AsyncSession = Depends(get_db),
):
    require_staff(current_user)
    issues = await service.predict_issues(title_id, subscription_id, months_ahead)
    await db.commit()
    return [SerialIssueResponse.model_validate(i) for i in issues]


@router.post("/titles/{title_id}/patterns", response_model=PredictionPatternResponse, status_code=201)
async def create_prediction_pattern(
    title_id: int,
    data: PredictionPatternCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    require_staff(current_user)
    from app.models.serial import SerialPredictionPattern
    pattern = SerialPredictionPattern(
        serial_title_id=title_id,
        **data.model_dump(exclude_unset=True),
    )
    db.add(pattern)
    await db.commit()
    await db.refresh(pattern)
    return PredictionPatternResponse.model_validate(pattern)


# ── Subscriptions ──────────────────────────────────────────────────

@router.get("/subscriptions", response_model=SerialSubscriptionListResponse)
async def list_subscriptions(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    title_id: int | None = Query(None),
    renewal_status: str | None = Query(None),
    current_user: User = Depends(get_current_user),
    service: SerialService = Depends(_get_service),
):
    require_staff(current_user)
    rows, total = await service.list_subscriptions(
        page=page, per_page=per_page,
        title_id=title_id, renewal_status=renewal_status,
    )
    items = []
    for row in rows:
        sub = row[0]
        resp = SerialSubscriptionResponse.model_validate(sub)
        resp.serial_title_name = row.serial_title_name
        resp.vendor_name = row.vendor_name
        resp.branch_name = row.branch_name
        items.append(resp)
    return SerialSubscriptionListResponse(
        items=items, total=total, page=page, per_page=per_page,
    )


@router.post("/subscriptions", response_model=SerialSubscriptionResponse, status_code=201)
async def create_subscription(
    data: SerialSubscriptionCreate,
    current_user: User = Depends(get_current_user),
    service: SerialService = Depends(_get_service),
    db: AsyncSession = Depends(get_db),
):
    require_staff(current_user)
    sub = await service.create_subscription(
        **data.model_dump(exclude_unset=True),
        created_by_id=current_user.id,
    )
    await db.commit()
    return SerialSubscriptionResponse.model_validate(sub)


@router.patch("/subscriptions/{sub_id}", response_model=SerialSubscriptionResponse)
async def update_subscription(
    sub_id: int,
    data: SerialSubscriptionUpdate,
    current_user: User = Depends(get_current_user),
    service: SerialService = Depends(_get_service),
    db: AsyncSession = Depends(get_db),
):
    require_staff(current_user)
    sub = await service.update_subscription(sub_id, data.model_dump(exclude_unset=True))
    if not sub:
        raise HTTPException(status_code=404, detail="Subscription not found")
    await db.commit()
    return SerialSubscriptionResponse.model_validate(sub)


# ── Issues ─────────────────────────────────────────────────────────

@router.get("/issues", response_model=SerialIssueListResponse)
async def list_issues(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    title_id: int | None = Query(None),
    subscription_id: int | None = Query(None),
    status: str | None = Query(None),
    expected_from: date | None = Query(None),
    expected_to: date | None = Query(None),
    current_user: User = Depends(get_current_user),
    service: SerialService = Depends(_get_service),
):
    require_staff(current_user)
    rows, total = await service.list_issues(
        page=page, per_page=per_page, title_id=title_id,
        subscription_id=subscription_id, status=status,
        expected_from=expected_from, expected_to=expected_to,
    )
    items = []
    for row in rows:
        issue = row[0]
        resp = SerialIssueResponse.model_validate(issue)
        resp.serial_title_name = row.serial_title_name
        items.append(resp)
    return SerialIssueListResponse(
        items=items, total=total, page=page, per_page=per_page,
    )


@router.post("/issues/checkin")
async def checkin_issues(
    data: SerialIssueCheckinRequest,
    current_user: User = Depends(get_current_user),
    service: SerialService = Depends(_get_service),
    db: AsyncSession = Depends(get_db),
):
    require_staff(current_user)
    checked_in = await service.checkin_issues(
        data.issue_ids, current_user.id, data.received_date, data.notes,
    )
    await db.commit()
    return {"checked_in": len(checked_in), "issue_ids": [i.id for i in checked_in]}


# ── Claims ─────────────────────────────────────────────────────────

@router.post("/issues/{issue_id}/claim", response_model=SerialClaimResponse, status_code=201)
async def create_claim(
    issue_id: int,
    data: SerialClaimCreate,
    current_user: User = Depends(get_current_user),
    service: SerialService = Depends(_get_service),
    db: AsyncSession = Depends(get_db),
):
    require_staff(current_user)
    claim = await service.create_claim(
        issue_id, current_user.id,
        claim_type=data.claim_type, claim_number=data.claim_number, notes=data.notes,
    )
    await db.commit()
    return SerialClaimResponse.model_validate(claim)
```

**Step 2: Add feature guard to feature_guards.py**

Append after existing guards:

```python
require_serials_enabled = _make_feature_guard(
    "serials_enabled", "Serials management"
)
```

**Step 3: Register router in main.py**

Add import at top with other v1 imports:
```python
from .api.v1 import serials
```

Add router registration (after the ILL section ~line 436):
```python
# --- Serials ---
app.include_router(serials.router, prefix="/api/v1", dependencies=[Depends(require_serials_enabled)])
```

Add to feature_guards import in main.py:
```python
require_serials_enabled,
```

**Step 4: Commit**

```bash
git add backend/app/api/v1/serials.py backend/app/api/v1/feature_guards.py backend/app/main.py
git commit -m "feat: add serials API router with feature guard"
```

---

## Task 10: MARC Batch + Repair + PLS API Routers

**Files:**
- Create: `backend/app/api/v1/marc_batch.py`
- Create: `backend/app/api/v1/repairs.py`
- Create: `backend/app/api/v1/pls_export.py`
- Modify: `backend/app/main.py`
- Modify: `backend/app/api/v1/feature_guards.py`

**Step 1: Create marc_batch.py router**

```python
"""MARC batch import/export API endpoints."""

import logging

from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, status
from fastapi.responses import Response
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.user import User
from ...schemas.marc_batch import (
    MarcImportPreviewResponse, MarcImportExecuteRequest,
    MarcExportRequest, MarcBatchJobResponse, MarcBatchJobListResponse,
)
from ...services.marc_batch_service import MarcBatchService
from .auth import get_current_user
from .dependencies import require_staff

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/marc-batch", tags=["marc-batch"])


def _get_service(db: AsyncSession = Depends(get_db)) -> MarcBatchService:
    return MarcBatchService(db)


@router.post("/import/upload", response_model=MarcImportPreviewResponse, status_code=201)
async def upload_marc_file(
    file: UploadFile = File(...),
    file_format: str = Query("marc21", regex="^(marc21|marcxml)$"),
    current_user: User = Depends(get_current_user),
    service: MarcBatchService = Depends(_get_service),
    db: AsyncSession = Depends(get_db),
):
    require_staff(current_user)
    content = await file.read()
    if len(content) > 50 * 1024 * 1024:  # 50MB limit
        raise HTTPException(status_code=413, detail="File too large (max 50MB)")

    job, records = await service.parse_upload(content, file.filename, file_format, current_user.id)
    await db.commit()

    return MarcImportPreviewResponse(
        job_id=job.id,
        file_name=job.file_name,
        total_records=len(records),
        records=records,
        duplicate_count=sum(1 for r in records if r["match_found"]),
    )


@router.post("/import/{job_id}/execute", response_model=MarcBatchJobResponse)
async def execute_import(
    job_id: int,
    data: MarcImportExecuteRequest,
    current_user: User = Depends(get_current_user),
    service: MarcBatchService = Depends(_get_service),
    db: AsyncSession = Depends(get_db),
):
    require_staff(current_user)
    job = await service.execute_import(job_id, [d.model_dump() for d in data.decisions])
    await db.commit()
    return MarcBatchJobResponse.model_validate(job)


@router.post("/export", response_model=MarcBatchJobResponse)
async def create_export(
    data: MarcExportRequest,
    current_user: User = Depends(get_current_user),
    service: MarcBatchService = Depends(_get_service),
    db: AsyncSession = Depends(get_db),
):
    require_staff(current_user)
    job, file_bytes = await service.generate_export(
        file_format=data.format, user_id=current_user.id,
        item_type=data.item_type, date_from=data.date_from,
        date_to=data.date_to, incremental_since=data.incremental_since,
    )
    await db.commit()
    return MarcBatchJobResponse.model_validate(job)


@router.get("/export/{job_id}/download")
async def download_export(
    job_id: int,
    current_user: User = Depends(get_current_user),
    service: MarcBatchService = Depends(_get_service),
    db: AsyncSession = Depends(get_db),
):
    require_staff(current_user)
    from app.models.marc_batch import MarcBatchJob, MarcBatchJobType
    from sqlalchemy import select
    result = await db.execute(select(MarcBatchJob).where(MarcBatchJob.id == job_id))
    job = result.scalar_one_or_none()
    if not job or job.job_type != MarcBatchJobType.export_job:
        raise HTTPException(status_code=404, detail="Export job not found")

    # Re-generate the export (or retrieve from storage)
    _, file_bytes = await service.generate_export(
        file_format=job.file_format, user_id=current_user.id,
        **(job.filter_criteria or {}),
    )
    content_type = "application/xml" if job.file_format == "marcxml" else "application/marc"
    return Response(
        content=file_bytes,
        media_type=content_type,
        headers={"Content-Disposition": f"attachment; filename={job.file_name}"},
    )


@router.get("/jobs", response_model=MarcBatchJobListResponse)
async def list_jobs(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    job_type: str | None = Query(None),
    current_user: User = Depends(get_current_user),
    service: MarcBatchService = Depends(_get_service),
):
    require_staff(current_user)
    items, total = await service.list_jobs(page=page, per_page=per_page, job_type=job_type)
    return MarcBatchJobListResponse(
        items=[MarcBatchJobResponse.model_validate(j) for j in items],
        total=total, page=page, per_page=per_page,
    )
```

**Step 2: Create repairs.py router**

```python
"""Binding/repair workflow API endpoints."""

import logging

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.user import User
from ...schemas.repair import (
    RepairRecordCreate, RepairRecordUpdate, RepairStatusUpdate,
    RepairRecordResponse, RepairRecordListResponse, RepairDashboardResponse,
)
from ...services.repair_service import RepairService
from .auth import get_current_user
from .dependencies import require_staff

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/repairs", tags=["repairs"])


def _get_service(db: AsyncSession = Depends(get_db)) -> RepairService:
    return RepairService(db)


@router.get("/dashboard", response_model=RepairDashboardResponse)
async def get_dashboard(
    current_user: User = Depends(get_current_user),
    service: RepairService = Depends(_get_service),
):
    require_staff(current_user)
    return await service.get_dashboard()


@router.get("", response_model=RepairRecordListResponse)
async def list_repairs(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    status_filter: str | None = Query(None, alias="status"),
    repair_type: str | None = Query(None),
    current_user: User = Depends(get_current_user),
    service: RepairService = Depends(_get_service),
):
    require_staff(current_user)
    rows, total = await service.list_repairs(
        page=page, per_page=per_page,
        status=status_filter, repair_type=repair_type,
    )
    items = []
    for row in rows:
        record = row[0]
        resp = RepairRecordResponse.model_validate(record)
        resp.item_title = row.item_title
        resp.item_barcode = row.item_barcode
        resp.vendor_name = row.vendor_name
        items.append(resp)
    return RepairRecordListResponse(
        items=items, total=total, page=page, per_page=per_page,
    )


@router.post("", response_model=RepairRecordResponse, status_code=201)
async def create_repair(
    data: RepairRecordCreate,
    current_user: User = Depends(get_current_user),
    service: RepairService = Depends(_get_service),
    db: AsyncSession = Depends(get_db),
):
    require_staff(current_user)
    record = await service.create_repair(
        reported_by_id=current_user.id,
        **data.model_dump(exclude_unset=True),
    )
    await db.commit()
    return RepairRecordResponse.model_validate(record)


@router.get("/{repair_id}", response_model=RepairRecordResponse)
async def get_repair(
    repair_id: int,
    current_user: User = Depends(get_current_user),
    service: RepairService = Depends(_get_service),
):
    require_staff(current_user)
    record = await service.get_repair(repair_id)
    if not record:
        raise HTTPException(status_code=404, detail="Repair record not found")
    return RepairRecordResponse.model_validate(record)


@router.patch("/{repair_id}", response_model=RepairRecordResponse)
async def update_repair(
    repair_id: int,
    data: RepairRecordUpdate,
    current_user: User = Depends(get_current_user),
    service: RepairService = Depends(_get_service),
    db: AsyncSession = Depends(get_db),
):
    require_staff(current_user)
    record = await service.update_repair(repair_id, data.model_dump(exclude_unset=True))
    if not record:
        raise HTTPException(status_code=404, detail="Repair record not found")
    await db.commit()
    return RepairRecordResponse.model_validate(record)


@router.patch("/{repair_id}/status", response_model=RepairRecordResponse)
async def update_repair_status(
    repair_id: int,
    data: RepairStatusUpdate,
    current_user: User = Depends(get_current_user),
    service: RepairService = Depends(_get_service),
    db: AsyncSession = Depends(get_db),
):
    require_staff(current_user)
    try:
        record = await service.update_status(
            repair_id, data.status, current_user.id,
            notes=data.notes, sent_date=data.sent_date,
            returned_date=data.returned_date, actual_cost=data.actual_cost,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    if not record:
        raise HTTPException(status_code=404, detail="Repair record not found")
    await db.commit()
    return RepairRecordResponse.model_validate(record)
```

**Step 3: Create pls_export.py router**

```python
"""Public Libraries Survey (PLS) statistics export API endpoints."""

import logging

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.user import User
from ...schemas.pls_export import (
    PLSPreviewResponse, PLSOverrideRequest,
)
from ...services.pls_export_service import PLSExportService
from .auth import get_current_user
from .dependencies import require_admin

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/pls-export", tags=["pls-export"])


def _get_service(db: AsyncSession = Depends(get_db)) -> PLSExportService:
    return PLSExportService(db)


@router.get("/preview", response_model=PLSPreviewResponse)
async def preview_pls(
    fiscal_year: int = Query(..., ge=2000, le=2100),
    current_user: User = Depends(get_current_user),
    service: PLSExportService = Depends(_get_service),
):
    require_admin(current_user)
    result = await service.generate_preview(fiscal_year)
    return result


@router.post("/generate")
async def generate_pls_csv(
    fiscal_year: int = Query(..., ge=2000, le=2100),
    overrides: PLSOverrideRequest | None = None,
    current_user: User = Depends(get_current_user),
    service: PLSExportService = Depends(_get_service),
):
    require_admin(current_user)
    override_dict = overrides.overrides if overrides else {}
    csv_content = await service.generate_csv(fiscal_year, override_dict)
    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=pls_export_{fiscal_year}.csv"},
    )
```

**Step 4: Register all 3 routers in main.py**

Add imports:
```python
from .api.v1 import marc_batch, repairs, pls_export
```

Add feature guards:
```python
require_serials_enabled,
```
(Already added in Task 9. The marc-batch and repairs routers go under acquisition guard, PLS under financial reports.)

Add router registrations:
```python
# --- MARC batch (under acquisition) ---
app.include_router(marc_batch.router, prefix="/api/v1", dependencies=[Depends(require_acquisition_enabled)])

# --- Repairs (core — no toggle, always available) ---
app.include_router(repairs.router, prefix="/api/v1")

# --- PLS export (under financial reports) ---
app.include_router(pls_export.router, prefix="/api/v1", dependencies=[Depends(require_financial_reports_enabled)])
```

**Step 5: Commit**

```bash
git add backend/app/api/v1/marc_batch.py backend/app/api/v1/repairs.py backend/app/api/v1/pls_export.py backend/app/main.py
git commit -m "feat: add MARC batch, repair, and PLS export API routers"
```

---

## Task 11: Database Migration

**Files:**
- Create: Alembic migration via CLI

**Step 1: Generate migration**

```bash
cd /opt/l30
docker-compose exec backend alembic revision --autogenerate -m "add serials marc_batch repair tables"
```

**Step 2: Run migration**

```bash
docker-compose exec backend alembic upgrade head
```

**Step 3: Verify tables exist**

```bash
docker-compose exec database psql -U l30 -d l30 -c "\dt serial_*; \dt marc_*; \dt repair_*;"
```

**Step 4: Commit migration**

```bash
git add backend/alembic/versions/*.py
git commit -m "feat: migration for serials, marc_batch, repair tables"
```

---

## Task 12: Frontend — Serials Staff Page

**Files:**
- Create: `frontend/src/api/domains/staff/serials-api.ts`
- Create: `frontend/src/pages/StaffSerialsPage.tsx`
- Modify: `frontend/src/routes/StaffRoutes.tsx`

These files follow the exact patterns from StaffInventoryPage.tsx and StaffAcquisitionPage.tsx — StaffLayout wrapper, tab-based navigation, apiFetch helper, dark mode Tailwind classes, neurodivergent-friendly patterns from the accessibility agent review (hot scanner mode, grouped check-in, status pills with icons, persistent status bar, keyboard shortcuts).

The frontend implementation is large (~800 lines per file) and should be implemented by a subagent with the full accessibility recommendations as context. The key screens are:

1. **Dashboard tab** — stat cards for expected today, overdue, claimed, expiring subs
2. **Check-in tab** — barcode scanner input (auto-focus, Enter to submit), grouped by title, one-click check-in buttons, batch "Receive All" action
3. **Titles tab** — searchable table with ISSN, frequency, publisher, active status
4. **Subscriptions tab** — table with vendor, dates, cost, renewal status
5. **Claims tab** — missing/claimed issues with claim action buttons

---

## Task 13: Frontend — MARC Batch, Repairs, PLS Pages

**Files:**
- Create: `frontend/src/api/domains/staff/marc-batch-api.ts`
- Create: `frontend/src/api/domains/staff/repairs-api.ts`
- Create: `frontend/src/api/domains/staff/pls-export-api.ts`
- Create: `frontend/src/pages/StaffMarcBatchPage.tsx`
- Create: `frontend/src/pages/StaffRepairsPage.tsx`
- Create: `frontend/src/pages/StaffPLSExportPage.tsx`
- Modify: `frontend/src/routes/StaffRoutes.tsx`

Same patterns as Task 12. Key screens:

**MARC Batch:**
1. Import tab — file upload, preview table with match indicators, action dropdowns (import/merge/skip), execute button
2. Export tab — filter form (item type, date range, incremental), generate button, download link
3. History tab — past jobs with stats

**Repairs:**
1. Dashboard — stat cards (assessed, in repair, at bindery, completed, costs)
2. Active repairs table — filterable by status/type, status transition buttons
3. Create repair modal — select item, describe damage, estimate cost

**PLS Export:**
1. Preview — all PLS fields with auto-calculated values, override inputs for manual fields
2. Generate CSV button
3. History of past exports

---

## Task 14: Verification

**Step 1: Rebuild backend**

```bash
cd /opt/l30 && docker-compose up -d --build backend
```

**Step 2: Check API docs load**

```bash
curl -s http://localhost:8081/docs | grep -c "serials"
```

**Step 3: Test serials endpoints**

```bash
# Get dashboard (will return zeros for empty tables)
curl -s http://localhost:8081/api/v1/serials/dashboard -H "Authorization: Bearer $TOKEN"
```

**Step 4: Test repairs endpoints**

```bash
curl -s http://localhost:8081/api/v1/repairs/dashboard -H "Authorization: Bearer $TOKEN"
```

**Step 5: Test PLS preview**

```bash
curl -s "http://localhost:8081/api/v1/pls-export/preview?fiscal_year=2026" -H "Authorization: Bearer $TOKEN"
```

---

## Execution Summary

| Task | What | Files | Commits |
|------|------|-------|---------|
| 1 | Serials models | 2 | 1 |
| 2 | MARC batch + Repair models | 3 | 1 |
| 3 | Serials schemas | 1 | 1 |
| 4 | MARC/Repair/PLS schemas | 3 | 1 |
| 5 | Serials service | 1 | 1 |
| 6 | Repair service | 1 | 1 |
| 7 | MARC batch service | 1 | 1 |
| 8 | PLS export service | 1 | 1 |
| 9 | Serials API router | 3 | 1 |
| 10 | MARC/Repair/PLS routers | 4 | 1 |
| 11 | DB migration | 1 | 1 |
| 12 | Frontend serials page | 3 | 1 |
| 13 | Frontend MARC/Repair/PLS pages | 7 | 1 |
| 14 | Verification | 0 | 0 |

**Total: ~30 new files, 14 tasks, 13 commits**
