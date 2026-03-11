# EPUB Accessibility Validation for Indie Vault

**Date:** 2026-03-11
**Status:** Planned
**Author:** Engineering

## Overview

Add EPUB accessibility validation to the Indie Vault ebook submission pipeline. Currently, the AI review phase (`indie_ebook_service.py:review_ebook`) checks content quality, plagiarism, and appropriateness but performs zero accessibility checks. This plan integrates Ace by DAISY (the industry-standard EPUB accessibility checker) into the AI_REVIEW phase, adds a lighter PDF accessibility check, and surfaces results to authors, staff reviewers, and catalog users.

The submission pipeline remains: DRAFT -> SUBMITTED -> AI_REVIEW -> STAFF_REVIEW -> APPROVED/REJECTED. Accessibility checking runs in parallel with the existing AI content review during the AI_REVIEW phase.

## Architecture

### Files to Create

```
backend/app/services/accessibility_service.py    # Ace runner + PDF checker + report parser
backend/app/schemas/accessibility.py             # Request/response schemas
backend/app/api/v1/indie_accessibility.py        # API endpoints
frontend/src/components/accessibility/           # Badge, report display components
```

### Files to Modify

```
backend/app/models/indie_author.py               # New columns on IndieEbook, new AccessibilityReport table
backend/app/services/indie_ebook_service.py       # Call accessibility check in review_ebook()
backend/app/schemas/indie_author.py               # Add AccessibilityReviewResult to AIReviewResult
backend/app/api/v1/indie_review.py                # Expose accessibility report in staff review
frontend/src/api/indie-api.ts                     # Accessibility report fetch
```

## Data Model

### New columns on `IndieEbook` (indie_ebooks table)

```python
# Accessibility Score (parallel to ai_quality_score)
accessibility_score = Column(Float, nullable=True)          # 0-100
accessibility_reviewed_at = Column(DateTime(timezone=True), nullable=True)

# EPUB 3 Accessibility Metadata (extracted from OPF)
accessibility_metadata = Column(JSON, nullable=True)
# Structure:
# {
#     "access_modes": ["textual", "visual"],
#     "accessibility_features": ["alternativeText", "readingOrder", "structuralNavigation"],
#     "accessibility_hazards": ["none"],
#     "accessibility_summary": "This ebook includes alt text for all images...",
#     "metadata_complete": true
# }

# Staff override
accessibility_score_override = Column(Float, nullable=True)
accessibility_override_reason = Column(Text, nullable=True)
accessibility_override_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
```

### New table: `ebook_accessibility_reports`

```python
class EbookAccessibilityReport(Base):
    __tablename__ = "ebook_accessibility_reports"

    id = Column(Integer, primary_key=True, index=True)
    ebook_id = Column(Integer, ForeignKey("indie_ebooks.id", ondelete="CASCADE"),
                      nullable=False, unique=True, index=True)

    # Overall
    score = Column(Float, nullable=False)                    # 0-100 computed score
    checker_tool = Column(String(50), nullable=False)        # "ace_daisy" or "pdf_checker"
    checker_version = Column(String(20), nullable=True)

    # Violation counts by severity
    critical_count = Column(Integer, default=0)
    serious_count = Column(Integer, default=0)
    moderate_count = Column(Integer, default=0)
    minor_count = Column(Integer, default=0)

    # Detailed violations (full Ace JSON output, parsed)
    violations = Column(JSON, nullable=True)
    # Structure: [{"rule": "img-alt", "severity": "serious", "message": "...",
    #              "location": "chapter3.xhtml:42", "remediation": "..."}]

    # Specific checks
    images_total = Column(Integer, default=0)
    images_with_alt = Column(Integer, default=0)
    language_declared = Column(Boolean, default=False)
    has_page_navigation = Column(Boolean, default=False)
    has_reading_order = Column(Boolean, default=False)
    has_table_of_contents = Column(Boolean, default=False)
    metadata_complete = Column(Boolean, default=False)

    # For PDFs only
    pdf_tagged = Column(Boolean, nullable=True)
    pdf_has_text_layer = Column(Boolean, nullable=True)
    pdf_language_set = Column(Boolean, nullable=True)

    # Author guidance (generated from violations)
    author_feedback = Column(JSON, nullable=True)
    # Structure: [{"issue": "12 images missing alt text",
    #              "details": ["ch1/img1.png", "ch2/fig3.svg", ...],
    #              "remediation": "Add alt='description' to each <img> element",
    #              "guide_url": "https://daisy.org/..."}]

    # Raw Ace output (for debugging, can be large)
    raw_report = Column(JSON, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    ebook = relationship("IndieEbook", backref="accessibility_report")
```

## Service Design

### `AccessibilityService` (backend/app/services/accessibility_service.py)

```python
class AccessibilityService:
    """Singleton service for ebook accessibility validation."""

    def __init__(self):
        self.ace_path = os.getenv("ACE_BINARY_PATH", "/usr/local/bin/ace")
        self.ace_timeout = int(os.getenv("ACE_TIMEOUT_SECONDS", "120"))
        self.score_weights = {
            "critical": 25,   # Each critical violation deducts 25 points
            "serious": 10,
            "moderate": 3,
            "minor": 1
        }

    async def check_epub(self, file_path: str) -> AccessibilityResult:
        """Run Ace by DAISY on an EPUB file."""
        # 1. Run ace subprocess
        # 2. Parse JSON output
        # 3. Extract metadata from OPF
        # 4. Compute score
        # 5. Generate author feedback

    async def check_pdf(self, file_path: str) -> AccessibilityResult:
        """Run lightweight PDF accessibility checks."""
        # Uses pikepdf: tagged structure, text layer, language

    async def check(self, file_path: str, format: EbookFormat) -> AccessibilityResult:
        """Route to correct checker based on format."""
        if format == EbookFormat.EPUB:
            return await self.check_epub(file_path)
        elif format == EbookFormat.PDF:
            return await self.check_pdf(file_path)
        else:
            # MOBI/AZW3: no checker available, return "not applicable"
            return AccessibilityResult(score=None, not_applicable=True,
                                       reason="No accessibility checker for this format")
```

### Ace Runner Detail

```python
async def _run_ace(self, epub_path: str) -> dict:
    """Execute Ace CLI and return parsed JSON report."""
    with tempfile.TemporaryDirectory() as tmpdir:
        proc = await asyncio.create_subprocess_exec(
            self.ace_path, epub_path,
            "--outdir", tmpdir,
            "--lang", "en",
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE
        )
        stdout, stderr = await asyncio.wait_for(
            proc.communicate(), timeout=self.ace_timeout
        )

        report_path = Path(tmpdir) / "report.json"
        if report_path.exists():
            async with aiofiles.open(report_path) as f:
                return json.loads(await f.read())

        raise AccessibilityCheckError(f"Ace failed: {stderr.decode()}")
```

### Score Computation

```python
def _compute_score(self, violations: list[dict]) -> float:
    """Compute 0-100 accessibility score from violations."""
    deductions = sum(
        self.score_weights.get(v["severity"], 0)
        for v in violations
    )
    return max(0.0, 100.0 - deductions)
```

### Author Feedback Generation

```python
def _generate_feedback(self, report: dict) -> list[dict]:
    """Convert raw Ace violations into actionable author guidance."""
    feedback = []

    # Group violations by rule
    by_rule = defaultdict(list)
    for v in report.get("assertions", []):
        by_rule[v["@test"]].append(v)

    remediation_guides = {
        "img-alt": {
            "message": "{count} images missing alt text",
            "remediation": "Add descriptive alt text to each <img> element",
            "guide_url": "https://daisy.github.io/ace/getting-started/ace-app/#fixing-issues"
        },
        "html-has-lang": {
            "message": "No language declaration found",
            "remediation": "Add xml:lang='en' to your <html> elements",
            "guide_url": "https://www.w3.org/TR/WCAG21/#language-of-page"
        },
        "pagebreak-label": {
            "message": "No page navigation markers",
            "remediation": "Consider adding EPUB page-list navigation for print-disabled readers",
            "guide_url": "https://kb.daisy.org/publishing/docs/navigation/pagelist.html"
        },
        # ... additional rules
    }

    for rule, instances in by_rule.items():
        guide = remediation_guides.get(rule, {})
        feedback.append({
            "issue": guide.get("message", rule).format(count=len(instances)),
            "details": [v.get("location", "unknown") for v in instances[:20]],
            "remediation": guide.get("remediation", "See DAISY Knowledge Base"),
            "guide_url": guide.get("guide_url", "https://kb.daisy.org/publishing/docs/")
        })

    return feedback
```

### PDF Checker Detail

```python
async def check_pdf(self, file_path: str) -> AccessibilityResult:
    """Lightweight PDF accessibility check using pikepdf."""
    import pikepdf

    pdf = pikepdf.open(file_path)

    # Check for tagged structure (MarkInfo dictionary)
    mark_info = pdf.Root.get("/MarkInfo")
    is_tagged = bool(mark_info and mark_info.get("/Marked", False))

    # Check for text layer (try extracting text from first 3 pages)
    has_text = False
    for i, page in enumerate(pdf.pages[:3]):
        if "/Contents" in page:
            has_text = True
            break

    # Check document language
    lang = pdf.Root.get("/Lang")
    has_language = lang is not None

    # Score: tagged=40pts, text_layer=40pts, language=20pts
    score = 0.0
    if is_tagged:
        score += 40
    if has_text:
        score += 40
    if has_language:
        score += 20

    return AccessibilityResult(
        score=score,
        checker_tool="pdf_checker",
        pdf_tagged=is_tagged,
        pdf_has_text_layer=has_text,
        pdf_language_set=bool(has_language),
        author_feedback=self._generate_pdf_feedback(is_tagged, has_text, has_language)
    )
```

## Integration with Submission Pipeline

Modify `IndieEbookService.review_ebook()` in `indie_ebook_service.py` to run accessibility checking in parallel with the existing AI content review:

```python
async def review_ebook(self, text_sample, title, description, claimed_author, db):
    # Run content review and accessibility check in parallel
    content_task = self._run_content_review(text_sample, title, description, claimed_author, db)
    accessibility_task = self._run_accessibility_check(ebook.file_path, ebook.file_format)

    content_result, accessibility_result = await asyncio.gather(
        content_task,
        accessibility_task,
        return_exceptions=True
    )

    # Accessibility failure should not block the content review
    if isinstance(accessibility_result, Exception):
        logger.error(f"Accessibility check failed: {accessibility_result}")
        accessibility_result = None

    # Store accessibility results
    if accessibility_result and not accessibility_result.not_applicable:
        ebook.accessibility_score = accessibility_result.score
        ebook.accessibility_reviewed_at = datetime.now(timezone.utc)
        ebook.accessibility_metadata = accessibility_result.metadata
        # Save detailed report to ebook_accessibility_reports table
        await self._save_accessibility_report(db, ebook.id, accessibility_result)

    return content_result  # Existing return type unchanged
```

The accessibility check is non-blocking by default. If Ace fails or times out, the submission continues through the pipeline normally with `accessibility_score = None`.

## API Endpoints

### `backend/app/api/v1/indie_accessibility.py`

```
GET  /api/v1/indie/ebooks/{id}/accessibility
     -> Full accessibility report for an ebook (author or staff)

GET  /api/v1/indie/ebooks/{id}/accessibility/summary
     -> Score + badge-worthy features only (public, for catalog display)

POST /api/v1/indie/ebooks/{id}/accessibility/recheck
     -> Re-run accessibility check (staff only, after author resubmits)

PATCH /api/v1/indie/ebooks/{id}/accessibility/override
      -> Staff override of accessibility score
      Body: {"score": 85, "reason": "Poetry book, no images to alt-text"}
```

### Response Schemas

```python
class AccessibilityReportResponse(BaseModel):
    score: Optional[float]
    score_override: Optional[float]
    override_reason: Optional[str]
    checker_tool: str
    violations_summary: dict   # {"critical": 0, "serious": 2, "moderate": 5, "minor": 1}
    images_total: int
    images_with_alt: int
    language_declared: bool
    has_page_navigation: bool
    has_reading_order: bool
    metadata_complete: bool
    accessibility_metadata: Optional[dict]
    author_feedback: list[dict]
    created_at: datetime

class AccessibilitySummaryResponse(BaseModel):
    score: Optional[float]
    effective_score: float            # Override if set, otherwise raw score
    features: list[str]              # ["Screen reader compatible", "Alt text for images", ...]
    metadata_complete: bool
    format_supported: bool           # False for MOBI/AZW3
```

## Frontend Changes

### Author Feedback (submission detail page)

After AI_REVIEW completes, show the accessibility report alongside the quality report on the author's submission detail page:

- Accessibility score gauge (0-100) next to quality score gauge
- List of issues with expandable details (which images, which files)
- Each issue links to the relevant DAISY remediation guide
- "Resubmit" flow allows author to fix and re-upload

### Staff Review Queue

In `indie_review.py` and the staff review frontend:

- Side-by-side: AI Quality Report | Accessibility Report
- Override control: staff can set a manual accessibility score with required reason
- Toggle: "Make accessibility blocking for this submission" (per-submission override)
- Visual indicator: red/yellow/green based on score thresholds

### Catalog Display

On the ebook detail page and in search results:

- Accessibility features badges derived from the report:
  - "Screen Reader Friendly" (score >= 80 + reading order)
  - "Alt Text for Images" (images_with_alt == images_total && images_total > 0)
  - "Page Navigation" (has_page_navigation)
  - "Accessibility Metadata" (metadata_complete)
- Filter in catalog search: "Show only accessible ebooks" (score >= configurable threshold)

### Component Files

```
frontend/src/components/accessibility/AccessibilityBadge.tsx
frontend/src/components/accessibility/AccessibilityReport.tsx
frontend/src/components/accessibility/AccessibilityScoreGauge.tsx
frontend/src/components/accessibility/AccessibilityFeedback.tsx  # Author-facing
```

## OPDS Integration

Add accessibility metadata to OPDS feed entries:

```xml
<entry>
  <!-- Existing fields -->
  <schema:accessMode>textual</schema:accessMode>
  <schema:accessMode>visual</schema:accessMode>
  <schema:accessibilityFeature>alternativeText</schema:accessibilityFeature>
  <schema:accessibilityFeature>readingOrder</schema:accessibilityFeature>
  <schema:accessibilityHazard>none</schema:accessibilityHazard>
  <schema:accessibilitySummary>This ebook includes alt text for all images.</schema:accessibilitySummary>
</entry>
```

Only include these fields when `accessibility_metadata` is populated on the `IndieEbook` model. The OPDS serializer reads directly from the model column.

## Configuration

Environment variables (add to `.env.example`):

```bash
# Accessibility Checking
ACE_BINARY_PATH=/usr/local/bin/ace          # Path to Ace CLI
ACE_TIMEOUT_SECONDS=120                      # Max time for Ace to run
ACCESSIBILITY_SCORE_THRESHOLD=60             # Minimum score for "accessible" badge
ACCESSIBILITY_BLOCKING=false                 # If true, low scores block approval
ACCESSIBILITY_BLOCKING_THRESHOLD=30          # Score below which submission is blocked
ACCESSIBILITY_ENABLED=true                   # Feature flag to disable entirely
```

## Dependencies

### System

- **Node.js >= 14** (required by Ace). Install in the backend Docker container:
  ```dockerfile
  RUN curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
      && apt-get install -y nodejs \
      && npm install -g @daisy/ace@^1.3
  ```

### Python

- **pikepdf** (PDF accessibility checks) - add to `requirements.txt`
- No new dependencies for EPUB metadata extraction (use stdlib `zipfile` + `xml.etree`)

## Testing Approach

### Unit Tests

- `test_accessibility_service.py`:
  - Score computation from violation lists (known inputs -> expected scores)
  - Author feedback generation (grouped violations -> readable messages)
  - PDF check with mock pikepdf (tagged/untagged, text/image-only)
  - MOBI/AZW3 returns not_applicable

### Integration Tests

- `test_accessibility_integration.py`:
  - Upload a known-accessible EPUB -> score >= 90
  - Upload an EPUB with missing alt text -> score reflects deductions, feedback lists images
  - Upload a PDF -> PDF-specific checks run, Ace does not run
  - Ace timeout -> graceful degradation, submission continues
  - Ace not installed -> AccessibilityCheckError caught, pipeline continues

### Test Fixtures

- `tests/fixtures/accessible.epub` - EPUB 3 with full accessibility metadata, alt text, lang
- `tests/fixtures/inaccessible.epub` - Missing alt text, no lang, no page nav
- `tests/fixtures/tagged.pdf` - Tagged PDF with text layer
- `tests/fixtures/scanned.pdf` - Image-only PDF (no text layer)

### Staff Override Tests

- Override score persists and is returned as `effective_score`
- Override requires staff role
- Override reason is required

## Migration Notes

### Database Migration

```
alembic revision --autogenerate -m "add_accessibility_report"
```

New objects:
- Table: `ebook_accessibility_reports`
- Columns on `indie_ebooks`: `accessibility_score`, `accessibility_reviewed_at`, `accessibility_metadata`, `accessibility_score_override`, `accessibility_override_reason`, `accessibility_override_by_id`

All new columns are nullable. Existing ebooks will have `accessibility_score = NULL` (meaning "not yet checked"). No backfill required immediately.

### Backfill (Optional, Phase 2)

Run accessibility checks on all existing APPROVED EPUBs:

```python
async def backfill_accessibility():
    ebooks = await db.execute(
        select(IndieEbook).where(
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
            IndieEbook.file_format == EbookFormat.EPUB,
            IndieEbook.accessibility_score.is_(None)
        )
    )
    for ebook in ebooks.scalars():
        result = await accessibility_service.check_epub(ebook.file_path)
        ebook.accessibility_score = result.score
        # ...
```

### Rollout

1. Deploy with `ACCESSIBILITY_ENABLED=true`, `ACCESSIBILITY_BLOCKING=false` (advisory only)
2. Monitor Ace execution times and failure rates
3. Once stable, optionally enable blocking for scores below threshold
4. Backfill existing approved EPUBs
