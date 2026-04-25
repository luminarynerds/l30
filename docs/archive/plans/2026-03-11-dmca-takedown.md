# DMCA Takedown Workflow — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a complete DMCA takedown and counter-notice workflow to the Indie Vault ebook system, compliant with 17 U.S.C. § 512(c) safe harbor requirements.

**Tech Stack:** FastAPI, SQLAlchemy (async), PostgreSQL, React, TypeScript

---

## Overview

### Legal Requirements Summary

To qualify for DMCA § 512(c) safe harbor, the platform must:

1. **Designate a DMCA agent** with the U.S. Copyright Office and publish contact info on-site
2. **Accept takedown notices** containing all six elements of § 512(c)(3)
3. **Act expeditiously** to remove or disable access to infringing material upon receiving a valid notice
4. **Provide counter-notice process** per § 512(g) so authors can dispute claims
5. **Implement a repeat infringer policy** and terminate accounts of repeat offenders
6. **Not have actual knowledge** of infringement (must not turn a blind eye)

### Current State

- Indie ebooks are submitted by authors and reviewed by staff before publishing
- Content flagging system (`content_flag.py`, `content_flagging_service.py`) handles spam/hate moderation — not copyright claims
- Digital access cards (`digital_access.py`) and ebook access cards (`ebook_access_card.py`) handle purchases
- Indie API routes live under `/opt/l30/backend/app/api/v1/indie/`
- Email service exists at `/opt/l30/backend/app/services/email_service.py`
- No DMCA-specific models, services, or endpoints exist today

### Target State

- Public-facing takedown request form (no login required)
- Staff review queue for DMCA claims
- Automated content suspension on staff approval
- Counter-notice filing and 10-14 business day waiting period
- Designated DMCA agent info published site-wide
- Repeat infringer tracking with configurable strike threshold
- Full audit trail on every status transition

---

## Architecture

### Files to Create

| File | Purpose |
|------|---------|
| `backend/app/models/dmca.py` | `DMCATakedown`, `DMCACounterNotice`, `DMCAStrike` models |
| `backend/app/schemas/dmca.py` | Pydantic schemas (Base/Create/Response, three-tier) |
| `backend/app/services/dmca_service.py` | Business logic, status transitions, deadline tracking |
| `backend/app/api/v1/dmca.py` | Public + admin API endpoints |
| `backend/app/templates/email/dmca_received.html` | Email to DMCA agent on new notice |
| `backend/app/templates/email/dmca_content_removed.html` | Email to author on content removal |
| `backend/app/templates/email/dmca_counter_received.html` | Email to claimant on counter-notice |
| `backend/app/templates/email/dmca_content_restored.html` | Email to author on restoration |
| `frontend/src/pages/DMCATakedownPage.tsx` | Public takedown request form |
| `frontend/src/pages/staff/DMCAReviewPage.tsx` | Staff review queue and detail view |
| `frontend/src/api/dmca-api.ts` | Typed API client |

### Files to Modify

| File | Change |
|------|--------|
| `backend/app/models/__init__.py` | Register new DMCA models |
| `backend/app/api/v1/__init__.py` or router registry | Mount `/dmca` router |
| `frontend/src/App.tsx` (or router config) | Add routes for `/dmca/takedown` and `/staff/dmca` |
| `frontend/src/components/Footer.tsx` (or equivalent) | Add "DMCA Agent" link |

---

## Data Model

### Table: `dmca_takedowns`

```python
class TakedownStatus(str, Enum):
    RECEIVED = "RECEIVED"
    UNDER_REVIEW = "UNDER_REVIEW"
    CONTENT_REMOVED = "CONTENT_REMOVED"
    COUNTER_NOTICE_RECEIVED = "COUNTER_NOTICE_RECEIVED"
    RESTORED = "RESTORED"
    RESOLVED = "RESOLVED"
    REJECTED = "REJECTED"

class DMCATakedown(Base):
    __tablename__ = "dmca_takedowns"

    id = Column(Integer, primary_key=True, index=True)

    # Claimant info (§ 512(c)(3)(i)-(vi))
    claimant_name = Column(String(255), nullable=False)
    claimant_email = Column(String(255), nullable=False)
    claimant_phone = Column(String(50), nullable=True)
    claimant_address = Column(Text, nullable=False)

    # Copyrighted work identification
    copyrighted_work_description = Column(Text, nullable=False)
    copyrighted_work_url = Column(String(2048), nullable=True)

    # Infringing material identification
    infringing_ebook_id = Column(Integer, ForeignKey("indie_ebooks.id"), nullable=True)
    infringing_material_description = Column(Text, nullable=False)
    infringing_material_url = Column(String(2048), nullable=True)

    # Required legal statements (stored as booleans — form enforces True)
    good_faith_statement = Column(Boolean, nullable=False)       # § 512(c)(3)(v)
    accuracy_statement = Column(Boolean, nullable=False)         # § 512(c)(3)(vi)
    signature = Column(String(255), nullable=False)              # Electronic signature

    # Workflow
    status = Column(SQLEnum(TakedownStatus), default=TakedownStatus.RECEIVED, nullable=False)
    reviewer_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    reviewer_notes = Column(Text, nullable=True)
    rejection_reason = Column(Text, nullable=True)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    content_removed_at = Column(DateTime(timezone=True), nullable=True)
    resolved_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    counter_notice = relationship("DMCACounterNotice", back_populates="takedown", uselist=False)
    ebook = relationship("IndieEbook", back_populates="dmca_takedowns")
```

### Table: `dmca_counter_notices`

```python
class DMCACounterNotice(Base):
    __tablename__ = "dmca_counter_notices"

    id = Column(Integer, primary_key=True, index=True)
    takedown_id = Column(Integer, ForeignKey("dmca_takedowns.id"), nullable=False, unique=True)

    # Author/respondent info
    respondent_name = Column(String(255), nullable=False)
    respondent_email = Column(String(255), nullable=False)
    respondent_address = Column(Text, nullable=False)

    # Counter-notice content (§ 512(g)(3))
    statement_under_perjury = Column(Boolean, nullable=False)
    consent_to_jurisdiction = Column(Boolean, nullable=False)
    explanation = Column(Text, nullable=False)
    signature = Column(String(255), nullable=False)

    # Waiting period tracking
    filed_at = Column(DateTime(timezone=True), server_default=func.now())
    waiting_period_expires_at = Column(DateTime(timezone=True), nullable=False)  # 10-14 biz days
    lawsuit_filed = Column(Boolean, default=False)

    # Relationships
    takedown = relationship("DMCATakedown", back_populates="counter_notice")
```

### Table: `dmca_strikes`

```python
class DMCAStrike(Base):
    __tablename__ = "dmca_strikes"

    id = Column(Integer, primary_key=True, index=True)
    author_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    takedown_id = Column(Integer, ForeignKey("dmca_takedowns.id"), nullable=False)
    issued_at = Column(DateTime(timezone=True), server_default=func.now())
    reversed = Column(Boolean, default=False)  # If counter-notice succeeds
    reversed_at = Column(DateTime(timezone=True), nullable=True)
```

### Table: `dmca_audit_log`

```python
class DMCAAuditLog(Base):
    __tablename__ = "dmca_audit_log"

    id = Column(Integer, primary_key=True, index=True)
    takedown_id = Column(Integer, ForeignKey("dmca_takedowns.id"), nullable=False, index=True)
    action = Column(String(100), nullable=False)  # e.g. "status_changed", "counter_notice_filed"
    old_value = Column(Text, nullable=True)
    new_value = Column(Text, nullable=True)
    performed_by = Column(Integer, ForeignKey("users.id"), nullable=True)  # null = system/public
    performed_at = Column(DateTime(timezone=True), server_default=func.now())
    ip_address = Column(String(45), nullable=True)
```

---

## Service Design

### `DMCAService` — class-based, async, module-level singleton

```python
class DMCAService:
    """Handles DMCA takedown workflow, counter-notices, and strike tracking."""

    async def submit_takedown(self, db: AsyncSession, data: DMCATakedownCreate, ip: str) -> DMCATakedown:
        """Public: create takedown record, notify DMCA agent."""

    async def get_takedown(self, db: AsyncSession, takedown_id: int) -> DMCATakedown:
        """Admin: fetch single takedown with counter-notice."""

    async def list_takedowns(self, db: AsyncSession, status: Optional[TakedownStatus], skip: int, limit: int) -> list[DMCATakedown]:
        """Admin: list/filter takedowns."""

    async def review_takedown(self, db: AsyncSession, takedown_id: int, reviewer_id: int) -> DMCATakedown:
        """Admin: move RECEIVED → UNDER_REVIEW."""

    async def remove_content(self, db: AsyncSession, takedown_id: int, reviewer_id: int, notes: str) -> DMCATakedown:
        """Admin: move UNDER_REVIEW → CONTENT_REMOVED.
        Suspends ebook (sets indie_ebook.status to SUSPENDED), disables lending/vault access.
        Issues strike to author. Sends notification to author."""

    async def reject_takedown(self, db: AsyncSession, takedown_id: int, reviewer_id: int, reason: str) -> DMCATakedown:
        """Admin: move UNDER_REVIEW → REJECTED (with reason)."""

    async def request_more_info(self, db: AsyncSession, takedown_id: int, reviewer_id: int, questions: str) -> None:
        """Admin: email claimant requesting additional information."""

    async def file_counter_notice(self, db: AsyncSession, takedown_id: int, data: DMCACounterNoticeCreate, ip: str) -> DMCACounterNotice:
        """Author: file counter-notice, calculate waiting period expiry (14 biz days).
        Moves takedown → COUNTER_NOTICE_RECEIVED. Notifies claimant."""

    async def check_waiting_periods(self, db: AsyncSession) -> list[int]:
        """Scheduled job: find counter-notices past expiry with no lawsuit.
        Restores content, reverses strike, moves → RESTORED."""

    async def mark_lawsuit_filed(self, db: AsyncSession, takedown_id: int, reviewer_id: int) -> DMCATakedown:
        """Admin: claimant filed suit within window. Content stays down. → RESOLVED."""

    async def get_author_strikes(self, db: AsyncSession, author_id: int) -> list[DMCAStrike]:
        """Get active (non-reversed) strikes for an author."""

    async def check_repeat_infringer(self, db: AsyncSession, author_id: int) -> bool:
        """Returns True if author has >= threshold active strikes. Triggers account termination."""

    async def _log_audit(self, db: AsyncSession, takedown_id: int, action: str, old: str, new: str, user_id: Optional[int], ip: Optional[str]) -> None:
        """Write to dmca_audit_log on every state change."""

    async def _calculate_business_days(self, start_date: date, days: int = 14) -> datetime:
        """Calculate expiry date skipping weekends and federal holidays."""

dmca_service = DMCAService()
```

---

## API Endpoints

### Public (no auth required)

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/v1/dmca/takedown` | Submit a DMCA takedown notice |
| `GET` | `/api/v1/dmca/takedown/{id}/status` | Check status of a submitted takedown (by ID + claimant email) |
| `GET` | `/api/v1/dmca/agent` | Get designated DMCA agent contact info |

### Author (requires auth, `Depends(get_current_user)`)

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/v1/dmca/takedown/{id}/counter-notice` | File a counter-notice |
| `GET` | `/api/v1/dmca/my-strikes` | View own DMCA strike history |

### Admin (requires `Depends(require_admin)`)

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/v1/dmca/takedowns` | List all takedowns (filterable by status) |
| `GET` | `/api/v1/dmca/takedowns/{id}` | Get takedown detail with counter-notice and audit log |
| `POST` | `/api/v1/dmca/takedowns/{id}/review` | Begin review (RECEIVED → UNDER_REVIEW) |
| `POST` | `/api/v1/dmca/takedowns/{id}/remove` | Remove content (→ CONTENT_REMOVED) |
| `POST` | `/api/v1/dmca/takedowns/{id}/reject` | Reject takedown (→ REJECTED) |
| `POST` | `/api/v1/dmca/takedowns/{id}/request-info` | Email claimant for more info |
| `POST` | `/api/v1/dmca/takedowns/{id}/lawsuit-filed` | Mark that claimant filed suit |
| `GET` | `/api/v1/dmca/strikes` | List all strikes (filterable by author) |
| `PUT` | `/api/v1/dmca/agent` | Update DMCA agent configuration |

### Router Setup

```python
router = APIRouter(prefix="/dmca", tags=["dmca"])
```

---

## Pydantic Schemas

```python
# --- Takedown ---
class DMCATakedownBase(BaseModel):
    claimant_name: str = Field(..., max_length=255)
    claimant_email: EmailStr
    claimant_phone: Optional[str] = None
    claimant_address: str
    copyrighted_work_description: str
    copyrighted_work_url: Optional[HttpUrl] = None
    infringing_ebook_id: Optional[int] = None
    infringing_material_description: str
    infringing_material_url: Optional[HttpUrl] = None
    good_faith_statement: Literal[True]       # Must be True
    accuracy_statement: Literal[True]          # Must be True
    signature: str = Field(..., min_length=2, max_length=255)

class DMCATakedownCreate(DMCATakedownBase):
    pass

class DMCATakedownResponse(DMCATakedownBase):
    id: int
    status: TakedownStatus
    created_at: datetime
    content_removed_at: Optional[datetime] = None
    class Config:
        from_attributes = True

# --- Counter-Notice ---
class DMCACounterNoticeBase(BaseModel):
    respondent_name: str
    respondent_email: EmailStr
    respondent_address: str
    statement_under_perjury: Literal[True]
    consent_to_jurisdiction: Literal[True]
    explanation: str
    signature: str = Field(..., min_length=2, max_length=255)

class DMCACounterNoticeCreate(DMCACounterNoticeBase):
    pass

class DMCACounterNoticeResponse(DMCACounterNoticeBase):
    id: int
    takedown_id: int
    filed_at: datetime
    waiting_period_expires_at: datetime
    class Config:
        from_attributes = True

# --- Admin detail view ---
class DMCATakedownDetailResponse(DMCATakedownResponse):
    reviewer_notes: Optional[str] = None
    rejection_reason: Optional[str] = None
    counter_notice: Optional[DMCACounterNoticeResponse] = None
    audit_log: list[DMCAAuditLogResponse] = []
```

---

## Frontend Changes

### 1. Public Takedown Form (`/dmca/takedown`)

`DMCATakedownPage.tsx` — accessible without login.

- **Sections:**
  1. Claimant Information (name, email, phone, mailing address)
  2. Copyrighted Work (description, optional URL)
  3. Infringing Material (ebook search/select or free-text description, URL)
  4. Legal Declarations (three checkboxes, all required):
     - "I have a good faith belief that use of the material is not authorized..."
     - "The information in this notice is accurate, and under penalty of perjury..."
     - "I am authorized to act on behalf of the owner..."
  5. Electronic Signature (typed full legal name)
- **Validation:** All required fields validated client-side before submit
- **Rate limiting:** Consider CAPTCHA or honeypot to prevent abuse
- **Success state:** Shows confirmation with takedown ID for status tracking

### 2. Staff DMCA Review Queue (`/staff/dmca`)

`DMCAReviewPage.tsx` — admin-only.

- **Queue view:** Table of takedowns sortable/filterable by status, date, ebook title
- **Detail view:** Full takedown notice, linked ebook info, counter-notice (if any), audit log timeline
- **Actions:** Review, Remove Content, Reject (with reason modal), Request More Info
- **Strike dashboard:** Author strike counts, repeat infringer alerts
- **Waiting period tracker:** Counter-notices with countdown to expiry

### 3. Author Counter-Notice

- Add "File Counter-Notice" button on author's ebook detail page when ebook is suspended due to DMCA
- Modal or dedicated page with counter-notice form fields

### 4. Footer / Policy Page

- Add link to `/dmca/agent` page showing designated DMCA agent contact info
- Static policy page explaining the DMCA process

---

## Email Notifications

Follow existing pattern in `email_service.py` / `email_templates.py` — log + configurable email.

| Trigger | Recipient | Template | Content |
|---------|-----------|----------|---------|
| New takedown submitted | DMCA Agent | `dmca_received.html` | Claimant info, ebook details, link to admin review |
| Content removed | Author | `dmca_content_removed.html` | Which ebook, why, counter-notice instructions, 10-14 day timeline |
| Counter-notice filed | Claimant | `dmca_counter_received.html` | Notice that counter was filed, 10-14 day window to file suit |
| Counter-notice filed | DMCA Agent | `dmca_counter_received.html` | Internal notification with counter-notice details |
| Content restored | Author | `dmca_content_restored.html` | Ebook re-enabled, strike reversed |
| Strike threshold reached | DMCA Agent | `dmca_repeat_infringer.html` | Author account flagged for termination |

---

## Configuration

### DMCA Agent Settings

Stored in `organization_features.configuration` JSONB (existing pattern) under `dmca_agent` key:

```json
{
  "dmca_agent": {
    "name": "Jane Smith",
    "title": "Library Director",
    "email": "dmca@librarians.cloud",
    "phone": "+1-555-0100",
    "address": "123 Main St, Anytown, ST 12345",
    "published": true
  },
  "dmca_policy": {
    "strike_threshold": 3,
    "counter_notice_window_days": 14,
    "auto_terminate_on_threshold": false
  }
}
```

### Environment Variables

None required — all config lives in the database. Email delivery uses existing `EMAIL_*` env vars.

---

## Legal Compliance Checklist

- [ ] **§ 512(c)(2):** Designated agent registered with Copyright Office and contact info published on site
- [ ] **§ 512(c)(3):** Takedown form collects all six required elements:
  - (i) Physical or electronic signature
  - (ii) Identification of copyrighted work
  - (iii) Identification of infringing material with enough info to locate it
  - (iv) Claimant contact information
  - (v) Good faith belief statement
  - (vi) Accuracy/perjury statement
- [ ] **§ 512(c)(1)(A)(iii):** Expeditious removal upon receiving valid notice
- [ ] **§ 512(g)(2):** Counter-notice process implemented
- [ ] **§ 512(g)(2)(B):** 10-14 business day waiting period before restoration
- [ ] **§ 512(g)(2)(C):** Claimant notified of counter-notice and window to file suit
- [ ] **§ 512(i):** Repeat infringer policy adopted and reasonably implemented
- [ ] **Audit trail:** Every status change logged with timestamp, actor, and IP
- [ ] **Data retention:** Takedown records retained for minimum 3 years (statute of limitations)
- [ ] **Accessibility:** Public form meets WCAG 2.1 AA (labels, error messages, keyboard nav)

---

## Testing Approach

### Unit Tests (`backend/app/tests/test_dmca_service.py`)

- Submit takedown with valid data → status RECEIVED, audit log entry created
- Submit takedown with missing required field → 422 validation error
- `good_faith_statement=False` → rejected by Pydantic `Literal[True]`
- Status transitions: RECEIVED → UNDER_REVIEW → CONTENT_REMOVED (valid)
- Invalid transitions: RECEIVED → RESTORED (rejected)
- Content removal suspends ebook and issues strike
- Counter-notice sets waiting period, moves to COUNTER_NOTICE_RECEIVED
- Waiting period expiry restores content and reverses strike
- Lawsuit filed within window keeps content down
- Strike threshold triggers repeat infringer flag
- Strike reversal on successful counter-notice

### Integration Tests

- Full workflow: submit → review → remove → counter-notice → restore
- Full workflow: submit → review → reject
- Public endpoint accessible without auth
- Admin endpoints require admin role
- Author can only file counter-notice on their own ebooks
- Email notifications sent at each trigger point (mock SMTP)

### Frontend Tests

- Form validation: all required fields, checkboxes must be checked
- Successful submission shows confirmation
- Staff queue renders, filters work, action buttons trigger correct API calls

---

## Migration Notes

### Database Migration

Create a single Alembic migration (or direct SQL if following the existing pattern of bypassing Alembic):

```sql
CREATE TYPE takedown_status AS ENUM (
    'RECEIVED', 'UNDER_REVIEW', 'CONTENT_REMOVED',
    'COUNTER_NOTICE_RECEIVED', 'RESTORED', 'RESOLVED', 'REJECTED'
);

CREATE TABLE dmca_takedowns ( ... );
CREATE TABLE dmca_counter_notices ( ... );
CREATE TABLE dmca_strikes ( ... );
CREATE TABLE dmca_audit_log ( ... );

CREATE INDEX ix_dmca_takedowns_status ON dmca_takedowns(status);
CREATE INDEX ix_dmca_takedowns_ebook ON dmca_takedowns(infringing_ebook_id);
CREATE INDEX ix_dmca_strikes_author ON dmca_strikes(author_id);
CREATE INDEX ix_dmca_audit_log_takedown ON dmca_audit_log(takedown_id);
```

### Ebook Model Change

Add to `IndieEbook` model (or verify existing):
- Ensure a `SUSPENDED` status exists in the ebook status enum
- Add `dmca_takedowns` relationship back-reference

### Scheduled Job

Add `check_waiting_periods` to the existing scheduler (daily run) to auto-restore content when counter-notice waiting periods expire without lawsuit.

---

## Implementation Order

1. **Models + migration** — `dmca.py`, register in `__init__.py`, run migration
2. **Schemas** — `schemas/dmca.py`
3. **Service** — `dmca_service.py` with all workflow methods
4. **API routes** — `api/v1/dmca.py`, mount router
5. **Email templates** — 5 templates
6. **Frontend: public form** — `DMCATakedownPage.tsx` + `dmca-api.ts`
7. **Frontend: admin queue** — `DMCAReviewPage.tsx`
8. **Frontend: counter-notice** — author-facing form
9. **Scheduled job** — waiting period checker
10. **Footer link + policy page** — DMCA agent info
11. **Tests** — unit + integration
12. **Legal review** — have counsel verify compliance before production use
