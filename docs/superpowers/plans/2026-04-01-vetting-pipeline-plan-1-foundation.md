# Vetting Pipeline Plan 1: Foundation Layer

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Lay the data model, enum, schema, and constraint foundation that the automated review pipeline (Plan 2), staff dashboard (Plan 3), and MARCA/MARC generation (Plan 4) will build on.

**Architecture:** Add new fields and enums to the existing IndieAuthor and IndieEbook SQLAlchemy models, rename status enums for inclusive language, add Pydantic schemas, enforce submission constraints (max active, max returns, resubmission cooldown), implement trust level decay, and update existing endpoints to use the new enums. A database migration creates the columns; the `fix_enum_case.py` script handles in-place enum value migration for existing rows.

**Tech Stack:** Python 3.12, SQLAlchemy 2.0 (async), Pydantic v2, FastAPI, PostgreSQL 16, pytest

**Spec reference:** `/opt/l30/docs/superpowers/specs/2026-04-01-indie-vetting-pipeline-design.md` — Sections 2.4, 3.2, 3.3, 7, 8.5, 10

---

### Task 1: Add new enums and rename existing status values

**Files:**
- Modify: `backend/app/models/indie_author.py:45-89` (EbookSubmissionStatus, ReviewDecision enums)
- Modify: `backend/scripts/fix_enum_case.py` (add enum value migration mappings)

**Context:** The spec renames three enum values in `EbookSubmissionStatus`:
- `AI_REVIEW` / `"ai_review"` → `AUTOMATED_REVIEW` / `"automated_review"`
- `REVISION_REQUESTED` / `"revision_requested"` → `RETURNED` / `"returned"`
- `REJECTED` / `"rejected"` → `DECLINED` / `"declined"`

And in `ReviewDecision`:
- `REJECT` / `"reject"` → `DECLINE` / `"decline"`
- `NEEDS_REVISION` / `"needs_revision"` → `RETURN` / `"return"`

The database stores these as varchar strings. Existing rows need migration. The `fix_enum_case.py` script already runs on every container start — we add value mappings there.

Also add a new `CoverArtOrigin` enum for the cover proof requirement.

- [ ] **Step 1: Write failing test for new enum values**

Create file `backend/tests/unit/test_vetting_enums.py`:

```python
"""Tests for vetting pipeline enum changes."""
import pytest
from app.models.indie_author import (
    EbookSubmissionStatus,
    ReviewDecision,
    CoverArtOrigin,
)


def test_ebook_submission_status_has_automated_review():
    assert EbookSubmissionStatus.AUTOMATED_REVIEW.value == "automated_review"


def test_ebook_submission_status_has_returned():
    assert EbookSubmissionStatus.RETURNED.value == "returned"


def test_ebook_submission_status_has_declined():
    assert EbookSubmissionStatus.DECLINED.value == "declined"


def test_ebook_submission_status_no_old_values():
    values = [e.value for e in EbookSubmissionStatus]
    assert "ai_review" not in values
    assert "revision_requested" not in values
    assert "rejected" not in values


def test_review_decision_has_decline():
    assert ReviewDecision.DECLINE.value == "decline"


def test_review_decision_has_return():
    assert ReviewDecision.RETURN.value == "return"


def test_review_decision_no_old_values():
    values = [e.value for e in ReviewDecision]
    assert "reject" not in values
    assert "needs_revision" not in values


def test_cover_art_origin_values():
    assert CoverArtOrigin.ORIGINAL.value == "original"
    assert CoverArtOrigin.COMMISSIONED.value == "commissioned"
    assert CoverArtOrigin.LICENSED.value == "licensed"
```

- [ ] **Step 2: Run test to verify it fails**

Run: `docker compose exec -T backend python -m pytest tests/unit/test_vetting_enums.py -v`
Expected: FAIL — `CoverArtOrigin` does not exist, old enum values still present

- [ ] **Step 3: Update enums in indie_author.py**

In `backend/app/models/indie_author.py`, replace the `EbookSubmissionStatus` enum (lines 45-54):

```python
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
```

Replace the `ReviewDecision` enum (lines 84-89):

```python
class ReviewDecision(str, Enum):
    """Review decision types"""
    APPROVE = "approve"
    DECLINE = "decline"
    RETURN = "return"
    ESCALATE = "escalate"
```

Add new `CoverArtOrigin` enum after `FieldOrigin` (after line 111):

```python
class CoverArtOrigin(str, Enum):
    """Origin of cover art for rights verification"""
    ORIGINAL = "original"
    COMMISSIONED = "commissioned"
    LICENSED = "licensed"
```

- [ ] **Step 4: Add enum value migration to fix_enum_case.py**

In `backend/scripts/fix_enum_case.py`, add the old→new value mappings to the normalization logic. Find the section that lists `(table, column)` pairs and add migration mappings:

```python
# Enum value renames (old_value -> new_value)
ENUM_RENAMES = {
    ("indie_ebooks", "submission_status"): {
        "ai_review": "automated_review",
        "revision_requested": "returned",
        "rejected": "declined",
    },
}
```

Then add a loop after the existing normalization that runs:

```python
for (table, column), renames in ENUM_RENAMES.items():
    for old_val, new_val in renames.items():
        result = await conn.execute(
            text(f"UPDATE {table} SET {column} = :new WHERE {column} = :old"),
            {"old": old_val, "new": new_val}
        )
        if result.rowcount > 0:
            print(f"    Renamed {table}.{column}: '{old_val}' → '{new_val}' ({result.rowcount} rows)")
```

- [ ] **Step 5: Run test to verify it passes**

Run: `docker compose exec -T backend python -m pytest tests/unit/test_vetting_enums.py -v`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add backend/app/models/indie_author.py backend/scripts/fix_enum_case.py backend/tests/unit/test_vetting_enums.py
git commit -m "refactor: rename indie submission enums for inclusive language

- AI_REVIEW → AUTOMATED_REVIEW
- REVISION_REQUESTED → RETURNED
- REJECTED → DECLINED
- ReviewDecision.REJECT → DECLINE, NEEDS_REVISION → RETURN
- Add CoverArtOrigin enum"
```

---

### Task 2: Update all backend references to old enum values

**Files:**
- Modify: `backend/app/api/v1/indie/review.py:153-178` (submit_staff_review)
- Modify: `backend/app/api/v1/indie/content.py` (submit_ebook_for_review, update_my_ebook)
- Modify: `backend/app/api/v1/indie/application.py` (resubmit)
- Modify: `backend/app/api/v1/indie/author_updates.py`
- Modify: `backend/app/api/v1/indie_admin_content.py`
- Modify: `backend/app/services/indie_ebook_service.py`
- Modify: `backend/app/services/email_templates.py`
- Modify: `backend/app/schemas/indie_author.py`

**Context:** Every backend file that references `EbookSubmissionStatus.AI_REVIEW`, `.REVISION_REQUESTED`, `.REJECTED`, `ReviewDecision.REJECT`, or `ReviewDecision.NEEDS_REVISION` must be updated. Only touch indie-specific references — other models (shift_swap, law_enforcement, etc.) have their own unrelated `rejected` values.

- [ ] **Step 1: Find all indie-specific references**

Run:
```bash
docker compose exec -T backend grep -rn "AI_REVIEW\|REVISION_REQUESTED\|ReviewDecision.REJECT\b\|ReviewDecision.NEEDS_REVISION\|EbookSubmissionStatus.REJECTED" app/ --include="*.py" | grep -v "__pycache__"
```

This gives the exact list of lines to change.

- [ ] **Step 2: Update review.py**

In `backend/app/api/v1/indie/review.py`:

Line 153: `ReviewDecision.APPROVE` — unchanged.
Line 171: `ReviewDecision.REJECT` → `ReviewDecision.DECLINE`
Line 172: `EbookSubmissionStatus.REJECTED` → `EbookSubmissionStatus.DECLINED`
Line 177: `ReviewDecision.NEEDS_REVISION` → `ReviewDecision.RETURN`
Line 178: `EbookSubmissionStatus.REVISION_REQUESTED` → `EbookSubmissionStatus.RETURNED`

In `run_ai_review()` (around line 282): `EbookSubmissionStatus.AI_REVIEW` → `EbookSubmissionStatus.AUTOMATED_REVIEW`

- [ ] **Step 3: Update content.py**

In `backend/app/api/v1/indie/content.py`:

Find all `EbookSubmissionStatus.REVISION_REQUESTED` → replace with `EbookSubmissionStatus.RETURNED`
Find all `EbookSubmissionStatus.AI_REVIEW` → replace with `EbookSubmissionStatus.AUTOMATED_REVIEW`
Find all `EbookSubmissionStatus.REJECTED` → replace with `EbookSubmissionStatus.DECLINED`

- [ ] **Step 4: Update remaining backend files**

Apply the same renames in:
- `backend/app/api/v1/indie/application.py`
- `backend/app/api/v1/indie/author_updates.py`
- `backend/app/api/v1/indie_admin_content.py`
- `backend/app/services/indie_ebook_service.py`
- `backend/app/services/email_templates.py`
- `backend/app/schemas/indie_author.py` (the `StaffReviewRequest` schema references `ReviewDecision`)

Pattern: replace every `AI_REVIEW` with `AUTOMATED_REVIEW`, `REVISION_REQUESTED` with `RETURNED`, `REJECTED` with `DECLINED` (only in EbookSubmissionStatus context), `REJECT` with `DECLINE`, `NEEDS_REVISION` with `RETURN` (only in ReviewDecision context).

- [ ] **Step 5: Run full indie test suite**

Run: `docker compose exec -T backend python -m pytest tests/ -k "indie" -v --timeout=30`
Expected: All tests pass with new enum values.

- [ ] **Step 6: Commit**

```bash
git add backend/app/api/ backend/app/services/ backend/app/schemas/
git commit -m "refactor: update all backend references to renamed indie enums"
```

---

### Task 3: Update frontend references to old enum values

**Files:**
- Modify: `frontend/src/api/domains/content/indie-api.ts`
- Modify: `frontend/src/pages/StaffIndieReviewPage.tsx`
- Modify: `frontend/src/pages/AdminIndieContentPage.tsx`
- Modify: `frontend/src/pages/IndieAuthorDashboardPage.tsx`
- Modify: `frontend/src/pages/IndieBookFormPage/useIndieBookForm.ts`
- Modify: `frontend/src/pages/StaffAuthorApplicationsPage.tsx`
- Modify: `frontend/src/pages/StaffAuthorUpdatesQueuePage.tsx`
- Modify: `frontend/src/api/generated/schema.d.ts` (regenerate or manual update)

**Context:** Frontend TypeScript files reference the old string values in status comparisons, badges, and API calls. Same pattern: `"ai_review"` → `"automated_review"`, `"revision_requested"` → `"returned"`, `"rejected"` → `"declined"`, `"reject"` → `"decline"`, `"needs_revision"` → `"return"`.

- [ ] **Step 1: Find all frontend references**

Run:
```bash
grep -rn '"ai_review"\|"revision_requested"\|"rejected"\|"reject"\|"needs_revision"' frontend/src/ --include="*.ts" --include="*.tsx" | grep -i indie
```

- [ ] **Step 2: Update each file**

For each file found, replace the old string values with new ones. Be careful to only change indie-specific references — other pages may have their own `"rejected"` status for unrelated features.

Key files:
- `indie-api.ts`: status type definitions and filter params
- `StaffIndieReviewPage.tsx`: review decision buttons, status badges, color mappings
- `AdminIndieContentPage.tsx`: status filter dropdowns, badge colors
- `IndieAuthorDashboardPage.tsx`: submission status display
- `useIndieBookForm.ts`: status checks for form editability
- `StaffAuthorApplicationsPage.tsx`: application status display

Also update display labels:
- `"Revision Requested"` → `"Returned"`
- `"Rejected"` → `"Declined"` (in indie ebook context)
- `"AI Review"` → `"Automated Review"`

- [ ] **Step 3: Update generated schema**

In `frontend/src/api/generated/schema.d.ts`, find the `EbookSubmissionStatus` type and update:

```typescript
EbookSubmissionStatus: "draft" | "submitted" | "automated_review" | "staff_review" | "returned" | "approved" | "declined" | "unpublished";
```

Find `ReviewDecision` and update:

```typescript
ReviewDecision: "approve" | "decline" | "return" | "escalate";
```

- [ ] **Step 4: TypeScript check**

Run: `cd /opt/l30/frontend && node_modules/.bin/tsc --noEmit 2>&1 | grep -E "(indie|Indie|review)" | head -20`
Expected: No errors in indie-related files.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/
git commit -m "refactor: update frontend indie enum references to match backend renames"
```

---

### Task 4: Add new model fields to IndieAuthor

**Files:**
- Modify: `backend/app/models/indie_author.py:117-196` (IndieAuthor class)
- Modify: `backend/app/schemas/indie_author.py` (author schemas)
- Create: `backend/tests/unit/test_vetting_author_fields.py`

**Context:** Spec Section 2.4 requires new fields on `IndieAuthor`: `resubmission_count`, `resubmission_cooldown_until`, `marca_data`, `marca_generated_at`. Also need validation that at least one external profile URL is set.

- [ ] **Step 1: Write failing test**

Create `backend/tests/unit/test_vetting_author_fields.py`:

```python
"""Tests for new IndieAuthor vetting fields."""
import pytest
from datetime import datetime, timezone
from app.models.indie_author import IndieAuthor


def test_indie_author_has_resubmission_count():
    author = IndieAuthor(
        user_id=1, pen_name="Test Author",
        resubmission_count=0,
    )
    assert author.resubmission_count == 0


def test_indie_author_has_resubmission_cooldown():
    author = IndieAuthor(
        user_id=1, pen_name="Test Author",
        resubmission_cooldown_until=datetime.now(timezone.utc),
    )
    assert author.resubmission_cooldown_until is not None


def test_indie_author_has_marca_data():
    marca = {
        "100": {"a": "Author, Test"},
        "024": {"a": "oaid:test-123"},
    }
    author = IndieAuthor(
        user_id=1, pen_name="Test Author",
        marca_data=marca,
    )
    assert author.marca_data["100"]["a"] == "Author, Test"


def test_indie_author_has_marca_generated_at():
    author = IndieAuthor(
        user_id=1, pen_name="Test Author",
        marca_generated_at=datetime.now(timezone.utc),
    )
    assert author.marca_generated_at is not None
```

- [ ] **Step 2: Run test to verify it fails**

Run: `docker compose exec -T backend python -m pytest tests/unit/test_vetting_author_fields.py -v`
Expected: FAIL — fields don't exist on model

- [ ] **Step 3: Add fields to IndieAuthor model**

In `backend/app/models/indie_author.py`, add after the `trust_level` field (around line 196):

```python
    # Vetting Pipeline Fields
    resubmission_count = Column(Integer, default=0, nullable=False)
    resubmission_cooldown_until = Column(DateTime(timezone=True), nullable=True)
    marca_data = Column(JSON, nullable=True)  # Structured MARCA record
    marca_generated_at = Column(DateTime(timezone=True), nullable=True)
```

- [ ] **Step 4: Add fields to Pydantic schemas**

In `backend/app/schemas/indie_author.py`, update `IndieAuthorResponse` (around line 361) to include:

```python
    resubmission_count: int = 0
    resubmission_cooldown_until: Optional[datetime] = None
    marca_data: Optional[dict] = None
    marca_generated_at: Optional[datetime] = None
```

- [ ] **Step 5: Run test to verify it passes**

Run: `docker compose exec -T backend python -m pytest tests/unit/test_vetting_author_fields.py -v`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add backend/app/models/indie_author.py backend/app/schemas/indie_author.py backend/tests/unit/test_vetting_author_fields.py
git commit -m "feat: add vetting pipeline fields to IndieAuthor model

- resubmission_count, resubmission_cooldown_until
- marca_data (JSON), marca_generated_at
- Pydantic schema updates"
```

---

### Task 5: Add new model fields to IndieEbook

**Files:**
- Modify: `backend/app/models/indie_author.py:245-373` (IndieEbook class)
- Modify: `backend/app/schemas/indie_author.py` (ebook schemas)
- Create: `backend/tests/unit/test_vetting_ebook_fields.py`

**Context:** Spec Section 3.3 requires: `cover_art_origin`, `cover_proof_path`, `revision_count`, `license_type`. Also need fields for the automated review results: `automated_review_results` (JSON), `traffic_light` (string), `content_text_hash` (for SimHash dedup).

- [ ] **Step 1: Write failing test**

Create `backend/tests/unit/test_vetting_ebook_fields.py`:

```python
"""Tests for new IndieEbook vetting fields."""
import pytest
from app.models.indie_author import IndieEbook, CoverArtOrigin


def test_indie_ebook_has_cover_art_origin():
    ebook = IndieEbook(
        author_id=1, title="Test", description="Test desc",
        cover_art_origin=CoverArtOrigin.ORIGINAL,
    )
    assert ebook.cover_art_origin == CoverArtOrigin.ORIGINAL


def test_indie_ebook_has_cover_proof_path():
    ebook = IndieEbook(
        author_id=1, title="Test", description="Test desc",
        cover_proof_path="/uploads/proofs/123.pdf",
    )
    assert ebook.cover_proof_path == "/uploads/proofs/123.pdf"


def test_indie_ebook_has_revision_count():
    ebook = IndieEbook(
        author_id=1, title="Test", description="Test desc",
        revision_count=0,
    )
    assert ebook.revision_count == 0


def test_indie_ebook_has_license_type():
    ebook = IndieEbook(
        author_id=1, title="Test", description="Test desc",
        license_type="CC-BY-NC-ND-4.0",
    )
    assert ebook.license_type == "CC-BY-NC-ND-4.0"


def test_indie_ebook_has_automated_review_results():
    results = {
        "plagiarism": {"score": 5, "status": "pass"},
        "cover_art": {"status": "pass"},
        "content": {"quality_score": 85, "status": "pass"},
        "accessibility": {"score": 90, "status": "pass"},
    }
    ebook = IndieEbook(
        author_id=1, title="Test", description="Test desc",
        automated_review_results=results,
    )
    assert ebook.automated_review_results["plagiarism"]["score"] == 5


def test_indie_ebook_has_traffic_light():
    ebook = IndieEbook(
        author_id=1, title="Test", description="Test desc",
        traffic_light="green",
    )
    assert ebook.traffic_light == "green"


def test_indie_ebook_has_content_text_hash():
    ebook = IndieEbook(
        author_id=1, title="Test", description="Test desc",
        content_text_hash="abc123simhash",
    )
    assert ebook.content_text_hash == "abc123simhash"
```

- [ ] **Step 2: Run test to verify it fails**

Run: `docker compose exec -T backend python -m pytest tests/unit/test_vetting_ebook_fields.py -v`
Expected: FAIL — fields don't exist

- [ ] **Step 3: Add fields to IndieEbook model**

In `backend/app/models/indie_author.py`, add to the `IndieEbook` class after the `catalog_item_id` field (around line 340):

```python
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
    # Format: {"plagiarism": {...}, "cover_art": {...}, "content": {...}, "accessibility": {...}}
    traffic_light = Column(String(10), nullable=True)  # "green", "yellow", "red"
    content_text_hash = Column(String(128), nullable=True, index=True)  # SimHash for dedup
```

- [ ] **Step 4: Add fields to Pydantic schemas**

In `backend/app/schemas/indie_author.py`, update `IndieEbookResponse` (around line 627):

```python
    cover_art_origin: Optional[str] = None
    cover_proof_path: Optional[str] = None
    revision_count: int = 0
    license_type: str = "CC-BY-NC-ND-4.0"
    automated_review_results: Optional[dict] = None
    traffic_light: Optional[str] = None
    content_text_hash: Optional[str] = None
```

- [ ] **Step 5: Run test to verify it passes**

Run: `docker compose exec -T backend python -m pytest tests/unit/test_vetting_ebook_fields.py -v`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add backend/app/models/indie_author.py backend/app/schemas/indie_author.py backend/tests/unit/test_vetting_ebook_fields.py
git commit -m "feat: add vetting pipeline fields to IndieEbook model

- cover_art_origin, cover_proof_path, revision_count, license_type
- automated_review_results (JSON), traffic_light, content_text_hash
- Pydantic schema updates"
```

---

### Task 6: Database migration for new columns

**Files:**
- Modify: `backend/migrations/sync_all_missing_tables.sql` (add ALTER TABLE statements)

**Context:** The L30 project uses a sync SQL script rather than Alembic for schema changes. New columns need ALTER TABLE statements with defaults so existing rows are not broken.

- [ ] **Step 1: Add migration SQL**

Append to `backend/migrations/sync_all_missing_tables.sql`:

```sql
-- Vetting Pipeline: IndieAuthor new columns (2026-04-01)
ALTER TABLE indie_authors ADD COLUMN IF NOT EXISTS resubmission_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE indie_authors ADD COLUMN IF NOT EXISTS resubmission_cooldown_until TIMESTAMPTZ;
ALTER TABLE indie_authors ADD COLUMN IF NOT EXISTS marca_data JSONB;
ALTER TABLE indie_authors ADD COLUMN IF NOT EXISTS marca_generated_at TIMESTAMPTZ;

-- Vetting Pipeline: IndieEbook new columns (2026-04-01)
ALTER TABLE indie_ebooks ADD COLUMN IF NOT EXISTS cover_art_origin VARCHAR(20);
ALTER TABLE indie_ebooks ADD COLUMN IF NOT EXISTS cover_proof_path VARCHAR(500);
ALTER TABLE indie_ebooks ADD COLUMN IF NOT EXISTS revision_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE indie_ebooks ADD COLUMN IF NOT EXISTS license_type VARCHAR(50) NOT NULL DEFAULT 'CC-BY-NC-ND-4.0';
ALTER TABLE indie_ebooks ADD COLUMN IF NOT EXISTS automated_review_results JSONB;
ALTER TABLE indie_ebooks ADD COLUMN IF NOT EXISTS traffic_light VARCHAR(10);
ALTER TABLE indie_ebooks ADD COLUMN IF NOT EXISTS content_text_hash VARCHAR(128);

-- Index for content dedup
CREATE INDEX IF NOT EXISTS ix_indie_ebooks_content_text_hash ON indie_ebooks (content_text_hash) WHERE content_text_hash IS NOT NULL;
```

- [ ] **Step 2: Run migration against the database**

Run:
```bash
docker compose exec -T database psql -U l30 -d l30_library -f /dev/stdin < backend/migrations/sync_all_missing_tables.sql 2>&1 | tail -20
```

Expected: `ALTER TABLE` / `CREATE INDEX` statements succeed (or `already exists` notices for idempotency).

- [ ] **Step 3: Verify columns exist**

Run:
```bash
docker compose exec -T database psql -U l30 -d l30_library -c "\d indie_authors" | grep -E "resubmission|marca"
docker compose exec -T database psql -U l30 -d l30_library -c "\d indie_ebooks" | grep -E "cover_art_origin|cover_proof|revision_count|license_type|automated_review|traffic_light|content_text_hash"
```

Expected: All new columns visible.

- [ ] **Step 4: Commit**

```bash
git add backend/migrations/sync_all_missing_tables.sql
git commit -m "feat: database migration for vetting pipeline columns"
```

---

### Task 7: Implement trust level decay

**Files:**
- Modify: `backend/app/api/v1/indie/review.py:121-213` (submit_staff_review function)
- Create: `backend/tests/unit/test_trust_level_decay.py`

**Context:** Spec Section 7.2 — trust level must be bidirectional. Declines reduce trust by 1. The existing code at review.py:158-162 only increases trust. We need to also decrease it on decline, and add a check that trust can only increase when the author has 0 declines in the last 90 days.

- [ ] **Step 1: Write failing test**

Create `backend/tests/unit/test_trust_level_decay.py`:

```python
"""Tests for trust level decay logic."""
import pytest
from datetime import datetime, timezone, timedelta


def compute_trust_level(
    current_level: int,
    approved_books: int,
    declined_books: int,
    last_decline_at: datetime | None,
    decision: str,
) -> int:
    """
    Compute new trust level after a review decision.
    Mirrors the logic that will be in review.py.
    """
    now = datetime.now(timezone.utc)
    ninety_days_ago = now - timedelta(days=90)

    if decision == "decline":
        return max(0, current_level - 1)

    if decision == "approve":
        # Can only increase if no declines in last 90 days
        if last_decline_at and last_decline_at > ninety_days_ago:
            return current_level

        new_approved = approved_books + 1
        if new_approved >= 10 and current_level < 2:
            return 2
        elif new_approved >= 3 and current_level < 1:
            return 1

    return current_level


def test_decline_reduces_trust_level():
    result = compute_trust_level(
        current_level=2, approved_books=10, declined_books=0,
        last_decline_at=None, decision="decline"
    )
    assert result == 1


def test_decline_floors_at_zero():
    result = compute_trust_level(
        current_level=0, approved_books=1, declined_books=1,
        last_decline_at=None, decision="decline"
    )
    assert result == 0


def test_approve_increases_trust_at_3_books():
    result = compute_trust_level(
        current_level=0, approved_books=2, declined_books=0,
        last_decline_at=None, decision="approve"
    )
    assert result == 1


def test_approve_increases_trust_at_10_books():
    result = compute_trust_level(
        current_level=1, approved_books=9, declined_books=0,
        last_decline_at=None, decision="approve"
    )
    assert result == 2


def test_approve_blocked_by_recent_decline():
    result = compute_trust_level(
        current_level=0, approved_books=5, declined_books=1,
        last_decline_at=datetime.now(timezone.utc) - timedelta(days=30),
        decision="approve"
    )
    assert result == 0  # Should NOT increase despite 5 approved


def test_approve_allowed_after_90_day_cooldown():
    result = compute_trust_level(
        current_level=0, approved_books=5, declined_books=1,
        last_decline_at=datetime.now(timezone.utc) - timedelta(days=91),
        decision="approve"
    )
    assert result == 2  # 6 approved, cooldown expired
```

- [ ] **Step 2: Run test to verify it passes (pure logic test)**

Run: `docker compose exec -T backend python -m pytest tests/unit/test_trust_level_decay.py -v`
Expected: PASS (this tests the pure function, not the integration)

- [ ] **Step 3: Add `last_decline_at` field to IndieAuthor model**

In `backend/app/models/indie_author.py`, add after `trust_level`:

```python
    last_decline_at = Column(DateTime(timezone=True), nullable=True)
```

Add migration SQL to `backend/migrations/sync_all_missing_tables.sql`:

```sql
ALTER TABLE indie_authors ADD COLUMN IF NOT EXISTS last_decline_at TIMESTAMPTZ;
```

- [ ] **Step 4: Update submit_staff_review in review.py**

Replace the trust level logic in `backend/app/api/v1/indie/review.py` (lines 153-178). The full updated decision block:

```python
    if review.decision == ReviewDecision.APPROVE:
        ebook.submission_status = EbookSubmissionStatus.APPROVED
        ebook.approved_at = datetime.now(timezone.utc)
        ebook.author.approved_books += 1

        # Trust level increase — only if no declines in last 90 days
        ninety_days_ago = datetime.now(timezone.utc) - timedelta(days=90)
        recent_decline = (
            ebook.author.last_decline_at
            and ebook.author.last_decline_at > ninety_days_ago
        )
        if not recent_decline:
            if ebook.author.approved_books >= 10 and ebook.author.trust_level < 2:
                ebook.author.trust_level = 2
            elif ebook.author.approved_books >= 3 and ebook.author.trust_level < 1:
                ebook.author.trust_level = 1

        # Create catalog item for the approved ebook
        from ....services.indie_catalog_service import create_catalog_item_for_ebook
        try:
            await create_catalog_item_for_ebook(db, ebook, ebook.author)
        except Exception as e:
            logger.error("Failed to create catalog item for ebook %d: %s", ebook.id, e)

    elif review.decision == ReviewDecision.DECLINE:
        ebook.submission_status = EbookSubmissionStatus.DECLINED
        ebook.rejected_at = datetime.now(timezone.utc)
        ebook.rejection_reason = review.rejection_reason
        ebook.author.rejected_books += 1
        ebook.author.last_decline_at = datetime.now(timezone.utc)
        # Trust level decay
        ebook.author.trust_level = max(0, ebook.author.trust_level - 1)

    elif review.decision == ReviewDecision.RETURN:
        ebook.submission_status = EbookSubmissionStatus.RETURNED
        ebook.rejection_reason = review.rejection_reason
        ebook.revision_count = (ebook.revision_count or 0) + 1
```

Add `from datetime import timedelta` to imports if not already present.

- [ ] **Step 5: Run migration**

Run:
```bash
docker compose exec -T database psql -U l30 -d l30_library -c "ALTER TABLE indie_authors ADD COLUMN IF NOT EXISTS last_decline_at TIMESTAMPTZ;"
```

- [ ] **Step 6: Run indie tests**

Run: `docker compose exec -T backend python -m pytest tests/unit/test_trust_level_decay.py tests/unit/test_vetting_enums.py -v`
Expected: All PASS

- [ ] **Step 7: Commit**

```bash
git add backend/app/models/indie_author.py backend/app/api/v1/indie/review.py backend/migrations/sync_all_missing_tables.sql backend/tests/unit/test_trust_level_decay.py
git commit -m "feat: implement trust level decay on decline

- Decline reduces trust_level by 1 (min 0)
- Trust can only increase if 0 declines in last 90 days
- Track last_decline_at on IndieAuthor
- Increment revision_count on return"
```

---

### Task 8: Implement submission constraints

**Files:**
- Modify: `backend/app/api/v1/indie/content.py:542-568` (submit_ebook_for_review)
- Modify: `backend/app/api/v1/indie/application.py` (resubmit endpoint)
- Create: `backend/tests/unit/test_submission_constraints.py`

**Context:** Spec Sections 3.2 and 8.5:
- Max 3 active submissions per author (pending + automated_review + staff_review)
- Max 3 returns per ebook (auto-decline after 3rd return)
- Author application: 7-day cooldown between resubmissions, max 3 total
- Resubmissions must have different content hash

- [ ] **Step 1: Write failing test**

Create `backend/tests/unit/test_submission_constraints.py`:

```python
"""Tests for submission constraint logic."""
import pytest


def check_max_active_submissions(active_count: int, max_allowed: int = 3) -> str | None:
    """Returns error message if over limit, None if ok."""
    if active_count >= max_allowed:
        return f"Maximum {max_allowed} active submissions allowed. You have {active_count}."
    return None


def check_max_returns(revision_count: int, max_returns: int = 3) -> str | None:
    """Returns error message if over limit, None if ok."""
    if revision_count >= max_returns:
        return "This submission has been returned 3 times and is now declined."
    return None


def check_resubmission_cooldown(
    cooldown_until, now, resubmission_count: int, max_resubmissions: int = 3
) -> str | None:
    """Returns error message if blocked, None if ok."""
    if resubmission_count >= max_resubmissions:
        return "Maximum resubmission attempts reached."
    if cooldown_until and now < cooldown_until:
        remaining = (cooldown_until - now).days
        return f"Please wait {remaining} more days before resubmitting."
    return None


def test_max_active_allows_under_limit():
    assert check_max_active_submissions(2) is None


def test_max_active_blocks_at_limit():
    assert check_max_active_submissions(3) is not None


def test_max_returns_allows_under_limit():
    assert check_max_returns(2) is None


def test_max_returns_blocks_at_limit():
    result = check_max_returns(3)
    assert result is not None
    assert "declined" in result


def test_resubmission_cooldown_blocks_during_cooldown():
    from datetime import datetime, timezone, timedelta
    now = datetime.now(timezone.utc)
    cooldown_until = now + timedelta(days=5)
    result = check_resubmission_cooldown(cooldown_until, now, 1)
    assert result is not None
    assert "wait" in result


def test_resubmission_cooldown_allows_after_expiry():
    from datetime import datetime, timezone, timedelta
    now = datetime.now(timezone.utc)
    cooldown_until = now - timedelta(days=1)
    result = check_resubmission_cooldown(cooldown_until, now, 1)
    assert result is None


def test_resubmission_blocks_after_max_attempts():
    from datetime import datetime, timezone
    now = datetime.now(timezone.utc)
    result = check_resubmission_cooldown(None, now, 3)
    assert result is not None
    assert "Maximum" in result
```

- [ ] **Step 2: Run test to verify it passes (pure logic)**

Run: `docker compose exec -T backend python -m pytest tests/unit/test_submission_constraints.py -v`
Expected: PASS

- [ ] **Step 3: Add constraint checks to submit_ebook_for_review**

In `backend/app/api/v1/indie/content.py`, find the `submit_ebook_for_review` function (around line 542). Add these checks at the top of the function, after fetching the ebook:

```python
    # Constraint: max 3 returns per ebook
    if (ebook.revision_count or 0) >= 3:
        ebook.submission_status = EbookSubmissionStatus.DECLINED
        ebook.rejected_at = datetime.now(timezone.utc)
        ebook.rejection_reason = "Submission declined after 3 return cycles."
        await db.commit()
        raise HTTPException(
            status_code=400,
            detail="This submission has been returned 3 times and is now declined."
        )

    # Constraint: max 3 active submissions per author
    active_count_result = await db.execute(
        select(func.count(IndieEbook.id))
        .where(
            IndieEbook.author_id == ebook.author_id,
            IndieEbook.submission_status.in_([
                EbookSubmissionStatus.SUBMITTED,
                EbookSubmissionStatus.AUTOMATED_REVIEW,
                EbookSubmissionStatus.STAFF_REVIEW,
            ])
        )
    )
    active_count = active_count_result.scalar() or 0
    if active_count >= 3:
        raise HTTPException(
            status_code=400,
            detail=f"Maximum 3 active submissions allowed. You have {active_count}."
        )
```

Add `from sqlalchemy import func` to imports if not already present.

- [ ] **Step 4: Add cooldown check to application resubmit**

In `backend/app/api/v1/indie/application.py`, find the resubmit endpoint. Add before the existing logic:

```python
    # Constraint: max 3 resubmissions
    if (author.resubmission_count or 0) >= 3:
        raise HTTPException(
            status_code=400,
            detail="Maximum resubmission attempts reached."
        )

    # Constraint: 7-day cooldown
    if author.resubmission_cooldown_until and datetime.now(timezone.utc) < author.resubmission_cooldown_until:
        remaining = (author.resubmission_cooldown_until - datetime.now(timezone.utc)).days
        raise HTTPException(
            status_code=400,
            detail=f"Please wait {remaining + 1} more days before resubmitting."
        )
```

And after the resubmission succeeds, set the cooldown:

```python
    author.resubmission_count = (author.resubmission_count or 0) + 1
    author.resubmission_cooldown_until = datetime.now(timezone.utc) + timedelta(days=7)
```

- [ ] **Step 5: Run tests**

Run: `docker compose exec -T backend python -m pytest tests/unit/test_submission_constraints.py -v`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add backend/app/api/v1/indie/content.py backend/app/api/v1/indie/application.py backend/tests/unit/test_submission_constraints.py
git commit -m "feat: enforce submission constraints

- Max 3 active submissions per author
- Max 3 returns per ebook (auto-decline)
- 7-day cooldown between application resubmissions
- Max 3 application resubmission attempts"
```

---

### Task 9: Post-approval metadata and file locks

**Files:**
- Modify: `backend/app/api/v1/indie/content.py` (update_my_ebook, upload_ebook_file)

**Context:** Spec Section 6.2 — after approval, file updates require full re-review. Critical metadata changes (title, description, cover) require re-review. Non-critical metadata (genre, subjects, content warnings) can be updated freely.

- [ ] **Step 1: Add lock check to update_my_ebook**

In `backend/app/api/v1/indie/content.py`, find the `update_my_ebook` function (around line 324). Add after fetching the ebook:

```python
    # Post-approval locks
    if ebook.submission_status == EbookSubmissionStatus.APPROVED:
        critical_fields = {"title", "description"}
        requested_changes = {k for k, v in update_data.dict(exclude_unset=True).items() if v is not None}
        locked_changes = requested_changes & critical_fields
        if locked_changes:
            raise HTTPException(
                status_code=400,
                detail=f"Cannot modify {', '.join(locked_changes)} after approval. "
                       f"Updating these fields requires re-review. "
                       f"Please create a new version instead."
            )
```

- [ ] **Step 2: Add lock check to upload_ebook_file**

In the `upload_ebook_file` function (around line 381), add after fetching the ebook:

```python
    # Post-approval file lock — requires re-review
    if ebook.submission_status == EbookSubmissionStatus.APPROVED:
        # Reset to SUBMITTED to trigger full re-review
        ebook.submission_status = EbookSubmissionStatus.SUBMITTED
        ebook.approved_at = None
        ebook.staff_reviewed_at = None
        ebook.automated_review_results = None
        ebook.traffic_light = None
        logger.info("Ebook %d file updated post-approval — reset to SUBMITTED for re-review", ebook.id)
```

- [ ] **Step 3: Add lock check to upload_ebook_cover**

In the `upload_ebook_cover` function (around line 503), add the same pattern:

```python
    # Post-approval cover lock — requires re-review
    if ebook.submission_status == EbookSubmissionStatus.APPROVED:
        ebook.submission_status = EbookSubmissionStatus.SUBMITTED
        ebook.approved_at = None
        ebook.staff_reviewed_at = None
        ebook.automated_review_results = None
        ebook.traffic_light = None
        logger.info("Ebook %d cover updated post-approval — reset to SUBMITTED for re-review", ebook.id)
```

- [ ] **Step 4: Commit**

```bash
git add backend/app/api/v1/indie/content.py
git commit -m "feat: post-approval locks on file and critical metadata

- File upload after approval resets to SUBMITTED for re-review
- Cover upload after approval resets to SUBMITTED for re-review
- Title/description changes blocked after approval
- Genre/subjects/warnings remain editable"
```

---

### Task 10: Remove auto-approval path

**Files:**
- Modify: `backend/app/api/v1/indie/review.py` (run_ai_review function, around line 282-410)

**Context:** Spec Section 7.3 — trust level never bypasses human review. The current `run_ai_review` function at review.py:354-358 auto-approves when `trust_level >= 2 and quality_score >= 80`. This must be removed. Trust level only affects queue priority (staff sees trusted authors first), never auto-approval.

- [ ] **Step 1: Find and remove auto-approval logic**

In `backend/app/api/v1/indie/review.py`, find the auto-approval block in `run_ai_review()` (around line 354):

```python
    # REMOVE THIS BLOCK:
    if ebook.author.trust_level >= 2 and review_result.quality_score >= 80:
        ebook.submission_status = EbookSubmissionStatus.APPROVED
        ...
```

Replace with:

```python
    # Trust level affects queue priority only — never auto-approve
    # All submissions proceed to STAFF_REVIEW regardless of trust level
    ebook.submission_status = EbookSubmissionStatus.STAFF_REVIEW
```

- [ ] **Step 2: Verify no other auto-approval paths exist**

Run:
```bash
docker compose exec -T backend grep -rn "APPROVED" app/api/v1/indie/review.py | grep -v "staff_review\|submit_staff_review"
```

Expected: No results — the only path to APPROVED should be through `submit_staff_review`.

- [ ] **Step 3: Commit**

```bash
git add backend/app/api/v1/indie/review.py
git commit -m "security: remove auto-approval path for trusted authors

Trust level now only affects staff review queue priority.
All submissions require human review regardless of trust level.
Prevents trust farming + LLM manipulation attack vector."
```

---

### Task 11: External profile validation

**Files:**
- Modify: `backend/app/api/v1/indie/content.py` (register_as_author)
- Modify: `backend/app/api/v1/indie/authors.py` (register_as_author)
- Modify: `backend/app/schemas/indie_author.py` (IndieAuthorCreate)

**Context:** Spec Section 2.1 — must link at least one established external profile. Add validation to the registration/update endpoints.

- [ ] **Step 1: Add Pydantic validator**

In `backend/app/schemas/indie_author.py`, find `IndieAuthorCreate` (around line 339). Add a model validator:

```python
from pydantic import model_validator

class IndieAuthorCreate(IndieAuthorBase):
    # ... existing fields ...

    @model_validator(mode="after")
    def require_external_profile(self):
        has_profile = any([
            self.website_url,
            self.goodreads_url,
            self.amazon_author_url,
        ])
        if not has_profile:
            raise ValueError(
                "At least one external profile is required "
                "(website, Goodreads, or Amazon author page)."
            )
        return self
```

- [ ] **Step 2: Commit**

```bash
git add backend/app/schemas/indie_author.py
git commit -m "feat: require at least one external profile for author registration"
```

---

### Task 12: Rebuild and verify

**Files:** None (verification only)

- [ ] **Step 1: Rebuild backend**

Run: `docker compose build backend 2>&1 | tail -5`
Expected: Build succeeds.

- [ ] **Step 2: Restart services**

Run: `docker compose up -d 2>&1 | tail -10`
Expected: All containers start.

- [ ] **Step 3: Wait for healthy**

Run: `sleep 60 && docker compose ps --format "table {{.Name}}\t{{.Status}}"`
Expected: All containers healthy.

- [ ] **Step 4: Verify enum migration ran**

Run:
```bash
docker compose exec -T database psql -U l30 -d l30_library -c "SELECT DISTINCT submission_status FROM indie_ebooks;"
```

Expected: Only new values (`draft`, `submitted`, `automated_review`, `staff_review`, `returned`, `approved`, `declined`, `unpublished`). No old values.

- [ ] **Step 5: Verify new columns exist**

Run:
```bash
docker compose exec -T database psql -U l30 -d l30_library -c "SELECT cover_art_origin, revision_count, license_type, traffic_light FROM indie_ebooks LIMIT 1;"
```

Expected: Query succeeds, returns NULL/default values.

- [ ] **Step 6: Verify API responds**

Run:
```bash
curl -s http://localhost:8081/api/v1/indie/catalog?per_page=1 | python3 -c "import sys,json;d=json.load(sys.stdin);print('OK' if d else 'EMPTY')"
```

Expected: `OK`

- [ ] **Step 7: Commit any remaining changes and tag**

```bash
git add -A && git status
# Only commit if there are changes
git commit -m "chore: foundation layer complete — vetting pipeline plan 1"
```

---

## Plan Summary

| Task | What | Files Changed |
|------|------|--------------|
| 1 | New/renamed enums | models/indie_author.py, fix_enum_case.py |
| 2 | Backend enum references | 8 API/service/schema files |
| 3 | Frontend enum references | 8 page/API files |
| 4 | IndieAuthor new fields | model, schema |
| 5 | IndieEbook new fields | model, schema |
| 6 | Database migration | sync_all_missing_tables.sql |
| 7 | Trust level decay | review.py |
| 8 | Submission constraints | content.py, application.py |
| 9 | Post-approval locks | content.py |
| 10 | Remove auto-approval | review.py |
| 11 | External profile validation | schemas |
| 12 | Rebuild and verify | (verification only) |

**Next plans:**
- **Plan 2:** Automated review pipeline (Copyleaks, TinEye, Ollama hardening, dedup, traffic light)
- **Plan 3:** Staff review dashboard (frontend, review actions, audit tab, queue priority)
- **Plan 4:** MARCA generation + MARC bib + OCLC queue
