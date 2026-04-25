# Author Identity Verification — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Replace the current subjective "admin clicks verify" workflow with a tiered, evidence-based identity verification system that gates royalty payouts on proven identity and tax compliance, while still letting unverified authors submit and get reviewed.

**Architecture:** New `AuthorIdentityEvidence` model + `AuthorVerificationLevel` enum on `IndieAuthor`. New service `IdentityVerificationService` handles evidence lifecycle, encryption, and level computation. New API router at `/indie/verification`. Staff review queue for identity is separate from ebook review. Frontend adds author verification page and staff identity review queue.

**Tech Stack:** FastAPI, SQLAlchemy (async), AES-256 (Fernet), React, TypeScript

---

## Context for the Implementer

### Current State
- `IndieAuthor` model (`/opt/l30/backend/app/models/indie_author.py:101`) has:
  - `verification_status` (PENDING/VERIFIED/REJECTED/SUSPENDED) — binary, no levels
  - `verified_at`, `verified_by_id`, `verification_notes`, `verification_score`
  - `trust_level` (0/1/2) — currently computed from `approved_books` count in `indie_review.py:169-173`
  - Tax fields: `tax_id_type`, `tax_id_hash`, `tax_id_verified_at`, `w9_signed_at`, `w9_valid_until`
  - Stripe fields: `stripe_account_id`, `stripe_connected_at`, `stripe_verified`, `stripe_charges_enabled`
- Staff verification endpoint at `POST /indie/staff/authors/{id}/verify` (`indie_review.py:232`) — just sets status + notes
- Ebook review queue at `GET /indie/staff/review-queue` — separate from author verification
- File upload pattern in `virus_scanner.py` — dataclass results, enum statuses, singleton service
- Schemas follow three-tier pattern: `Base`, `Create`/`Update`, `Response` (`indie_author.py` schemas)

### Target State
Four verification levels (0-3) with progressive unlocks. Evidence-based Level 1. Payment-ready Level 2 computed from existing tax + Stripe fields. Trust-based Level 3 computed from submission history. Encrypted document storage with configurable retention.

---

## Verification Level Matrix

| Level | Name | Requirements | Unlocks |
|-------|------|-------------|---------|
| 0 | Unverified | Email only (registration default) | Submit ebooks for review |
| 1 | Identity Verified | Level 0 + staff-approved identity evidence (one of: gov ID, social profile match, publication link) | Ebooks can be approved and published for lending |
| 2 | Payment-ready | Level 1 + W-9/W-8BEN completed + Stripe account connected and verified | Royalty payouts enabled |
| 3 | Trusted Author | Level 2 + 3+ approved submissions + 0 DMCA strikes | Skip AI review, higher copy limits (up to 25), featured placement eligibility |

**Level computation is deterministic.** The service recalculates `verification_level` from current state whenever relevant data changes. No manual level assignment.

---

## Data Model

### New Enum: `VerificationLevel`

```python
# In indie_author.py enums section
class VerificationLevel(int, Enum):
    UNVERIFIED = 0
    IDENTITY_VERIFIED = 1
    PAYMENT_READY = 2
    TRUSTED = 3
```

### New Enum: `EvidenceType`

```python
class EvidenceType(str, Enum):
    GOVERNMENT_ID = "government_id"
    SOCIAL_PROFILE = "social_profile"
    PUBLICATION_LINK = "publication_link"
```

### New Enum: `EvidenceStatus`

```python
class EvidenceStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    EXPIRED = "expired"        # Past retention period
    ADDITIONAL_NEEDED = "additional_needed"
```

### New Model: `AuthorIdentityEvidence`

File: `/opt/l30/backend/app/models/indie_author.py` (add after `IndieAuthor`)

```python
class AuthorIdentityEvidence(Base):
    """
    Stores identity evidence uploaded by authors for verification.
    Files are encrypted at rest (AES-256). Auto-deleted after retention period.
    """
    __tablename__ = "author_identity_evidence"

    id = Column(Integer, primary_key=True, index=True)
    author_id = Column(Integer, ForeignKey("indie_authors.id", ondelete="CASCADE"), nullable=False, index=True)

    # Evidence details
    evidence_type = Column(
        SQLEnum(EvidenceType, name="evidencetype", create_type=False,
                values_callable=lambda x: [e.value for e in x]),
        nullable=False
    )
    description = Column(String(500), nullable=True)  # Author's note about what this is

    # For link-based evidence (social_profile, publication_link)
    evidence_url = Column(String(1000), nullable=True)

    # For file-based evidence (government_id)
    encrypted_file_path = Column(String(500), nullable=True)  # Path to AES-256 encrypted file
    file_mime_type = Column(String(100), nullable=True)
    file_size_bytes = Column(Integer, nullable=True)
    encryption_key_id = Column(String(64), nullable=True)  # Reference to key in secrets manager

    # Review
    status = Column(
        SQLEnum(EvidenceStatus, name="evidencestatus", create_type=False,
                values_callable=lambda x: [e.value for e in x]),
        default=EvidenceStatus.PENDING,
        nullable=False,
        index=True
    )
    reviewed_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    reviewed_at = Column(DateTime(timezone=True), nullable=True)
    review_notes = Column(Text, nullable=True)
    rejection_reason = Column(String(1000), nullable=True)

    # Retention
    uploaded_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    retention_expires_at = Column(DateTime(timezone=True), nullable=True)  # When to auto-delete file
    file_deleted_at = Column(DateTime(timezone=True), nullable=True)  # When file was actually deleted

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    author = relationship("IndieAuthor", backref="identity_evidence")
    reviewed_by = relationship("User", foreign_keys=[reviewed_by_id])
```

### Modify: `IndieAuthor`

Add one column:

```python
# After trust_level line (~145)
verification_level = Column(Integer, default=0, nullable=False, index=True)  # VerificationLevel enum value
dmca_strikes = Column(Integer, default=0, nullable=False)
```

### New Model: `IdentityVerificationAuditLog`

```python
class IdentityVerificationAuditLog(Base):
    """Audit trail for all identity verification actions."""
    __tablename__ = "identity_verification_audit_log"

    id = Column(Integer, primary_key=True, index=True)
    author_id = Column(Integer, ForeignKey("indie_authors.id", ondelete="CASCADE"), nullable=False, index=True)
    action = Column(String(50), nullable=False, index=True)  # 'evidence_uploaded', 'evidence_reviewed', 'level_changed', 'file_deleted'
    old_value = Column(String(255), nullable=True)
    new_value = Column(String(255), nullable=True)
    evidence_id = Column(Integer, nullable=True)  # FK not enforced (evidence may be deleted)
    performed_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    ip_address = Column(String(45), nullable=True)
    details = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    author = relationship("IndieAuthor")
    performed_by = relationship("User", foreign_keys=[performed_by_id])
```

---

## Architecture — Files to Create/Modify

### New Files

| File | Purpose |
|------|---------|
| `backend/app/services/identity_verification_service.py` | Core service: level computation, evidence lifecycle, encryption, retention cleanup |
| `backend/app/services/evidence_encryption_service.py` | AES-256-GCM file encryption/decryption using Fernet |
| `backend/app/api/v1/indie_verification.py` | API endpoints for author evidence upload and staff review |
| `backend/app/schemas/indie_verification.py` | Pydantic schemas for verification endpoints |
| `frontend/src/pages/indie/AuthorVerificationPage.tsx` | Author-facing: upload evidence, see level status |
| `frontend/src/pages/indie/StaffIdentityReviewPage.tsx` | Staff-facing: review evidence queue |
| `frontend/src/api/indie-verification-api.ts` | Typed API client for verification endpoints |

### Modified Files

| File | Change |
|------|--------|
| `backend/app/models/indie_author.py` | Add `VerificationLevel`, `EvidenceType`, `EvidenceStatus` enums; `AuthorIdentityEvidence`, `IdentityVerificationAuditLog` models; `verification_level` + `dmca_strikes` columns on `IndieAuthor` |
| `backend/app/models/__init__.py` | Register new models |
| `backend/app/api/v1/indie_review.py` | Update trust_level logic at lines 169-173 to call `IdentityVerificationService.recompute_level()` instead of inline computation |
| `backend/app/api/v1/__init__.py` or router registration | Include new `indie_verification` router |
| `backend/app/services/indie_royalty_service.py` | Gate payout on `verification_level >= 2` |
| `backend/app/services/indie_ebook_service.py` | Check `verification_level >= 3` to skip AI review |
| `frontend/src/routes.tsx` | Add routes for verification pages |

---

## Service Design

### `IdentityVerificationService`

File: `/opt/l30/backend/app/services/identity_verification_service.py`

Class-based, async, singleton pattern (matching existing services).

```python
class IdentityVerificationService:
    """
    Manages author identity verification lifecycle.
    Singleton — use IdentityVerificationService.instance() or module-level functions.
    """

    @staticmethod
    async def compute_verification_level(author: IndieAuthor, db: AsyncSession) -> int:
        """
        Deterministically compute verification level from current state.
        Called after any state change that could affect level.

        Level 0: Default
        Level 1: At least one approved evidence item
        Level 2: Level 1 + tax compliance complete + Stripe connected & verified
        Level 3: Level 2 + approved_books >= 3 + dmca_strikes == 0
        """

    @staticmethod
    async def submit_evidence(
        author_id: int,
        evidence_type: EvidenceType,
        description: str | None,
        evidence_url: str | None,
        file: UploadFile | None,
        db: AsyncSession
    ) -> AuthorIdentityEvidence:
        """Upload identity evidence. Files encrypted via EvidenceEncryptionService."""

    @staticmethod
    async def review_evidence(
        evidence_id: int,
        decision: EvidenceStatus,
        reviewer_id: int,
        notes: str | None,
        rejection_reason: str | None,
        db: AsyncSession
    ) -> AuthorIdentityEvidence:
        """Staff reviews evidence. Triggers level recomputation."""

    @staticmethod
    async def get_review_queue(
        page: int, per_page: int, db: AsyncSession
    ) -> tuple[list[AuthorIdentityEvidence], int]:
        """Get pending evidence items for staff review."""

    @staticmethod
    async def get_author_evidence(
        author_id: int, db: AsyncSession
    ) -> list[AuthorIdentityEvidence]:
        """Get all evidence for an author (active, not file-deleted)."""

    @staticmethod
    async def cleanup_expired_files(db: AsyncSession) -> int:
        """
        Scheduled job: delete encrypted files past retention_expires_at.
        Sets file_deleted_at, clears encrypted_file_path. Keeps metadata row.
        Returns count of files deleted.
        """

    @staticmethod
    async def decrypt_evidence_for_viewing(
        evidence_id: int, reviewer_id: int, db: AsyncSession
    ) -> tuple[bytes, str]:
        """
        Decrypt file for staff viewing. Returns (decrypted_bytes, mime_type).
        Logs access in audit log. Streams to browser — never writes plaintext to disk.
        """
```

### `EvidenceEncryptionService`

File: `/opt/l30/backend/app/services/evidence_encryption_service.py`

```python
class EvidenceEncryptionService:
    """
    AES-256 encryption for identity documents.
    Uses Fernet (AES-128-CBC via cryptography lib) or AES-256-GCM directly.
    Keys derived from EVIDENCE_ENCRYPTION_KEY env var + per-file salt.
    """

    @staticmethod
    def encrypt_file(plaintext: bytes) -> tuple[bytes, str]:
        """Encrypt file contents. Returns (ciphertext, key_id)."""

    @staticmethod
    def decrypt_file(ciphertext: bytes, key_id: str) -> bytes:
        """Decrypt file contents."""

    @staticmethod
    def generate_key_id() -> str:
        """Generate unique key identifier for this encryption operation."""
```

---

## API Endpoints

Router: `APIRouter(prefix="/indie/verification", tags=["indie-verification"])`

### Author Endpoints (authenticated)

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/indie/verification/my-level` | Get current verification level + requirements for next level |
| `GET` | `/indie/verification/my-evidence` | List all evidence submitted by current author |
| `POST` | `/indie/verification/submit-evidence` | Upload identity evidence (multipart form) |
| `DELETE` | `/indie/verification/evidence/{id}` | Withdraw pending evidence (only if status=PENDING) |

### Staff Endpoints (require_staff)

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/indie/verification/staff/queue` | Paginated queue of pending evidence reviews |
| `GET` | `/indie/verification/staff/evidence/{id}` | Get evidence details for review |
| `GET` | `/indie/verification/staff/evidence/{id}/view-file` | Stream decrypted file to browser (no download, logged) |
| `POST` | `/indie/verification/staff/evidence/{id}/review` | Submit review decision |
| `GET` | `/indie/verification/staff/author/{id}/summary` | Full verification summary for an author |

### Admin Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/indie/verification/admin/cleanup-expired` | Trigger manual cleanup of expired evidence files |
| `GET` | `/indie/verification/admin/audit-log` | Query audit log with filters |

---

## Schemas

File: `/opt/l30/backend/app/schemas/indie_verification.py`

```python
# --- Author-facing ---
class VerificationLevelResponse(BaseModel):
    current_level: int
    level_name: str  # "Unverified", "Identity Verified", "Payment-ready", "Trusted Author"
    next_level: int | None
    next_level_requirements: list[str]  # Human-readable list of what's missing
    evidence_status: str  # "none", "pending_review", "approved", "rejected"
    tax_compliance_complete: bool
    stripe_connected: bool
    approved_submissions: int
    dmca_strikes: int

class EvidenceSubmitRequest(BaseModel):
    evidence_type: EvidenceType
    description: str | None = Field(None, max_length=500)
    evidence_url: str | None = Field(None, max_length=1000)
    # File attached via UploadFile in endpoint signature

class EvidenceResponse(BaseModel):
    id: int
    evidence_type: EvidenceType
    description: str | None
    evidence_url: str | None
    has_file: bool  # True if file was uploaded (don't expose path)
    status: EvidenceStatus
    review_notes: str | None
    rejection_reason: str | None
    uploaded_at: datetime
    reviewed_at: datetime | None

# --- Staff-facing ---
class StaffEvidenceQueueItem(BaseModel):
    id: int
    author_id: int
    author_pen_name: str
    author_verification_level: int
    evidence_type: EvidenceType
    description: str | None
    evidence_url: str | None
    has_file: bool
    uploaded_at: datetime

class StaffEvidenceQueueResponse(BaseModel):
    items: list[StaffEvidenceQueueItem]
    total: int
    page: int
    per_page: int

class StaffEvidenceReviewRequest(BaseModel):
    decision: EvidenceStatus  # APPROVED, REJECTED, ADDITIONAL_NEEDED
    notes: str | None = Field(None, max_length=2000)
    rejection_reason: str | None = Field(None, max_length=1000)

class AuthorVerificationSummary(BaseModel):
    author_id: int
    pen_name: str
    verification_level: int
    verification_status: AuthorVerificationStatus
    evidence: list[EvidenceResponse]
    tax_compliance_complete: bool
    stripe_connected: bool
    approved_books: int
    rejected_books: int
    dmca_strikes: int
    trust_level: int
    created_at: datetime
```

---

## Frontend Changes

### AuthorVerificationPage (`/indie/author/verification`)

- Shows current level with visual progress bar (0 -> 1 -> 2 -> 3)
- Clear requirements checklist for next level
- Evidence upload form:
  - Dropdown: Government ID / Social Profile / Publication Link
  - For Government ID: file upload (accept: image/*, application/pdf, max 10MB)
  - For Social Profile: URL input + screenshot upload (optional)
  - For Publication Link: URL input
- Evidence history table with status badges
- Link to tax compliance page (for Level 2)
- Link to Stripe connect (for Level 2)

### StaffIdentityReviewPage (`/indie/staff/identity-review`)

- Paginated queue (separate from ebook review queue)
- Each item shows: author pen name, evidence type, uploaded date, author's current level
- Review detail view:
  - Evidence details (URL clickable, file viewable in-browser via iframe/img)
  - Author profile sidebar (pen name, bio, links, submission history)
  - Decision buttons: Approve / Reject (with reason) / Request Additional
- After decision, queue auto-advances to next item

---

## Security Considerations

1. **Encrypted storage:** Government ID files encrypted with AES-256-GCM before writing to disk. Encryption key derived from `EVIDENCE_ENCRYPTION_KEY` env var (must be set in production). Per-file salt stored alongside.

2. **No download, view-only:** Staff endpoint streams decrypted bytes with `Content-Disposition: inline` and appropriate MIME type. No `attachment` disposition. Response includes `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`.

3. **Access logging:** Every file view logged in `IdentityVerificationAuditLog` with staff user ID, IP, and timestamp.

4. **Retention policy:** `retention_expires_at` set to `reviewed_at + 30 days` (configurable). Scheduled job deletes encrypted files past expiry. Metadata row preserved for audit trail.

5. **Input validation:** File uploads validated via `virus_scanner.py` pattern — magic bytes check, size limit (10MB), allowed MIME types (image/jpeg, image/png, application/pdf only).

6. **No PII in logs:** Evidence file paths, URLs, and descriptions are never logged. Only IDs and action types appear in application logs.

7. **Rate limiting:** Evidence upload limited to 5 submissions per author per 24 hours to prevent abuse.

---

## Configuration

Environment variables (with defaults):

```bash
# Evidence encryption
EVIDENCE_ENCRYPTION_KEY=           # Required in production. 32-byte base64-encoded key.

# Retention
EVIDENCE_RETENTION_DAYS=30         # Days after review decision to keep files
EVIDENCE_MAX_FILE_SIZE_MB=10       # Max upload size per file
EVIDENCE_MAX_SUBMISSIONS_PER_DAY=5 # Rate limit per author

# Trust thresholds (for Level 3)
TRUSTED_AUTHOR_MIN_APPROVED=3      # Minimum approved submissions
TRUSTED_AUTHOR_MAX_DMCA=0          # Maximum DMCA strikes allowed

# Copy limits by level
LEVEL_0_MAX_COPIES=5               # Default
LEVEL_3_MAX_COPIES=25              # Trusted authors
```

---

## Testing Approach

### Unit Tests

- `test_identity_verification_service.py`:
  - Level computation: all 4 levels with edge cases
  - Evidence submission: file vs URL, validation errors
  - Retention cleanup: files deleted, metadata preserved
  - Level recomputation after evidence approval/rejection

- `test_evidence_encryption_service.py`:
  - Encrypt/decrypt roundtrip
  - Wrong key fails
  - Key ID generation uniqueness

### Integration Tests

- `test_indie_verification_api.py`:
  - Author submits evidence -> appears in staff queue -> staff approves -> level changes
  - Author submits government ID file -> encrypted on disk -> staff views (decrypted stream) -> author reaches Level 1
  - Author at Level 1 completes tax + Stripe -> auto-promoted to Level 2
  - Author at Level 2 gets 3 approvals -> auto-promoted to Level 3
  - Rejection flow with reason -> author resubmits
  - Rate limiting (6th submission in 24h rejected)
  - Retention cleanup deletes files but preserves metadata

### E2E Tests

- Add to `frontend/e2e/indie-platform.spec.ts`:
  - Author uploads evidence, sees pending status
  - Staff reviews and approves, author level updates
  - Level 2 author can see payout options

---

## Migration Notes

### Database Migration

1. Add `VerificationLevel`, `EvidenceType`, `EvidenceStatus` enum types
2. Add `verification_level` (INTEGER, default 0) and `dmca_strikes` (INTEGER, default 0) columns to `indie_authors`
3. Create `author_identity_evidence` table
4. Create `identity_verification_audit_log` table
5. Backfill: set `verification_level = 1` for all authors where `verification_status = 'verified'`
6. Backfill: set `verification_level = 2` for verified authors with `w9_signed_at IS NOT NULL AND stripe_verified = true`
7. Backfill: set `verification_level = 3` for Level 2 authors with `approved_books >= 3 AND dmca_strikes = 0`

### Backward Compatibility

- Existing `verification_status` field is preserved. It maps to Level 1 identity review (PENDING/VERIFIED/REJECTED).
- Existing `trust_level` field is preserved but now derived from `verification_level` (trust_level = max(0, verification_level - 1)).
- Existing staff verification endpoint (`/indie/staff/authors/{id}/verify`) still works but is deprecated in favor of evidence-based flow.
- Authors already verified keep their status; no re-verification required.

---

## Implementation Order

1. **Models + migration** — enums, new tables, new columns, backfill
2. **EvidenceEncryptionService** — encrypt/decrypt with tests
3. **IdentityVerificationService** — level computation, evidence CRUD, retention cleanup
4. **API endpoints** — author + staff + admin
5. **Schemas** — request/response models
6. **Frontend: AuthorVerificationPage** — evidence upload, level display
7. **Frontend: StaffIdentityReviewPage** — review queue
8. **Integration** — wire level checks into royalty service and ebook review pipeline
9. **Scheduled job** — retention cleanup (add to existing scheduler in `indie_payout_jobs.py`)
10. **Tests** — unit, integration, e2e
