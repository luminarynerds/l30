# Social DRM / Watermarking for Indie Vault Ebooks

**Date:** 2026-03-11
**Status:** Draft
**Philosophy:** Libraries don't DRM physical books. This system uses invisible social watermarking for forensic traceability, not access restriction. No Adobe ACS. No locked-down readers. Patrons read files in any app they want.

---

## Overview

Every ebook download gets a unique, invisible watermark embedded at download time. The original clean file is stored once; each download streams a freshly watermarked copy. If a file leaks, an admin endpoint extracts the watermark to identify the source borrow.

**What this is NOT:**
- Not encryption or access control (that's what the existing access_token + download limits handle)
- Not visible text overlays that ruin the reading experience
- Not a system that requires special reader software

---

## Architecture

### New Files

```
backend/app/
  models/watermark_record.py          # WatermarkRecord model
  services/watermark_service.py       # WatermarkService (EPUB + PDF watermarking)
  api/v1/indie_watermark.py           # Forensic trace admin endpoint
  schemas/watermark.py                # Request/response schemas
```

### Modified Files

```
backend/app/api/v1/indie_lending.py   # Hook watermark into download_ebook()
backend/app/api/v1/__init__.py        # Register indie_watermark router
backend/requirements.txt              # Add ebooklib, PyPDF2/pikepdf
```

---

## Data Model

### New Table: `watermark_records`

```python
# backend/app/models/watermark_record.py

class WatermarkRecord(Base):
    __tablename__ = "watermark_records"

    id = Column(Integer, primary_key=True, index=True)
    borrow_id = Column(Integer, ForeignKey("indie_ebook_borrows.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    ebook_id = Column(Integer, ForeignKey("indie_ebooks.id", ondelete="CASCADE"), nullable=False, index=True)

    # Watermark identity
    watermark_id = Column(String(64), unique=True, nullable=False, index=True)  # hex hash, lookup key
    patron_hash = Column(String(64), nullable=False)  # SHA-256 of patron ID + secret salt
    library_id = Column(String(32), nullable=False)    # library system identifier

    # File forensics
    file_sha256 = Column(String(64), nullable=False)   # hash of watermarked output
    original_sha256 = Column(String(64), nullable=False) # hash of clean original
    file_format = Column(String(10), nullable=False)    # "epub" or "pdf"

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    borrow_timestamp = Column(DateTime(timezone=True), nullable=False)  # copied from borrow.borrowed_at

    # Relationships
    borrow = relationship("IndieEbookBorrow", lazy="select")
    user = relationship("User", lazy="select")
    ebook = relationship("IndieEbook", lazy="select")
```

No changes to existing tables. The `watermark_id` is the key embedded into files and used for lookup.

---

## Service Design

### `WatermarkService`

```python
# backend/app/services/watermark_service.py

class WatermarkService:
    """Applies invisible watermarks to EPUB and PDF files in memory."""

    def __init__(self, secret_salt: str, library_id: str):
        self.secret_salt = secret_salt
        self.library_id = library_id

    def _generate_watermark_id(self, user_id: int, borrow_id: int, timestamp: datetime) -> str:
        """Deterministic watermark ID from borrow context. SHA-256 truncated to 16 hex chars."""

    def _hash_patron(self, user_id: int) -> str:
        """One-way hash of patron ID with secret salt. Cannot reverse to patron without DB lookup."""

    async def watermark_epub(self, file_bytes: bytes, watermark_id: str, patron_hash: str) -> bytes:
        """
        Watermark an EPUB in memory. Two insertion points:
        1. OPF <metadata>: adds <meta name="wm:id" content="{watermark_id}"/>
           and <meta name="wm:ph" content="{patron_hash}"/>
        2. Content HTML: appends <span class="wm" style="display:none;font-size:0"
           data-w="{watermark_id}"></span> to the first <body>.

        Uses ebooklib to parse/rebuild the EPUB. Returns bytes of the new EPUB.
        """

    async def watermark_pdf(self, file_bytes: bytes, watermark_id: str, patron_hash: str,
                            library_name: str = "", visible: bool = False) -> bytes:
        """
        Watermark a PDF in memory. Two layers:
        1. XMP metadata: sets custom properties wm:id and wm:ph
        2. (Optional) Visible: light gray text on first page footer:
           "Licensed to {library_name} patron" — no patron name exposed.

        Uses pikepdf for metadata. Returns bytes of the new PDF.
        """

    async def extract_watermark_epub(self, file_bytes: bytes) -> dict | None:
        """Extract watermark_id and patron_hash from an EPUB's OPF metadata or hidden spans."""

    async def extract_watermark_pdf(self, file_bytes: bytes) -> dict | None:
        """Extract watermark_id and patron_hash from a PDF's XMP metadata."""

    async def apply_and_record(
        self,
        file_bytes: bytes,
        file_format: str,        # "epub" or "pdf"
        borrow: IndieEbookBorrow,
        user_id: int,
        db: AsyncSession
    ) -> bytes:
        """
        Full pipeline:
        1. Generate watermark_id from borrow context
        2. Hash patron ID
        3. Apply watermark (epub or pdf)
        4. Compute SHA-256 of watermarked output
        5. Insert WatermarkRecord
        6. Return watermarked bytes
        """

    async def trace_file(self, file_bytes: bytes, db: AsyncSession) -> WatermarkRecord | None:
        """
        Forensic trace: extract watermark from uploaded file, look up WatermarkRecord.
        Returns the record with borrow/user/ebook relationships, or None.
        """


# Module-level singleton
_watermark_service: WatermarkService | None = None

def get_watermark_service() -> WatermarkService:
    global _watermark_service
    if _watermark_service is None:
        _watermark_service = WatermarkService(
            secret_salt=settings.WATERMARK_SECRET_SALT,
            library_id=settings.LIBRARY_ID,
        )
    return _watermark_service
```

---

## API Endpoints

### Forensic Trace (Admin Only)

```python
# backend/app/api/v1/indie_watermark.py

router = APIRouter(prefix="/indie/watermark", tags=["indie-watermark"])

@router.post("/trace", response_model=WatermarkTraceResponse)
async def trace_watermark(
    file: UploadFile,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """
    Upload a suspect EPUB or PDF. Extracts embedded watermark and returns
    the associated patron (hashed), library, borrow ID, and timestamp.

    Returns 404 if no watermark found or watermark not in database.
    """
```

### Schemas

```python
# backend/app/schemas/watermark.py

class WatermarkTraceResponse(BaseModel):
    watermark_id: str
    patron_hash: str
    library_id: str
    borrow_id: int
    ebook_id: int
    ebook_title: str
    user_id: int | None          # null if user deleted
    user_email: str | None       # admin sees this for follow-up
    borrow_timestamp: datetime
    file_format: str
    file_sha256: str

    model_config = ConfigDict(from_attributes=True)
```

---

## Integration: Download Flow

The existing `download_ebook` endpoint in `indie_lending.py:289` currently returns a `FileResponse` via `create_range_response`. This changes to:

```python
# indie_lending.py — modified download_ebook()

@router.get("/download/{access_token}")
async def download_ebook(access_token: str, request: Request, db: AsyncSession = Depends(get_db)):
    # ... existing validation (lines 309-333) stays the same ...

    file_service = get_file_service()
    file_path = file_service.get_file_path(ebook.file_path)

    # NEW: Read file, apply watermark, stream response
    watermark_service = get_watermark_service()
    file_format = ebook.file_format.value  # "epub", "pdf", etc.

    if file_format in ("epub", "pdf"):
        raw_bytes = file_path.read_bytes()
        watermarked_bytes = await watermark_service.apply_and_record(
            file_bytes=raw_bytes,
            file_format=file_format,
            borrow=borrow,
            user_id=borrow.user_id,
            db=db,
        )
        # Increment download count
        borrow.download_count += 1
        await db.commit()

        return Response(
            content=watermarked_bytes,
            media_type=content_type,
            headers={
                "Content-Disposition": f'attachment; filename="{safe_filename}"',
                "Content-Length": str(len(watermarked_bytes)),
            },
        )
    else:
        # MOBI/AZW3: no watermarking support, fall through to existing range response
        if not range_header:
            borrow.download_count += 1
            await db.commit()
        return await create_range_response(...)
```

**Trade-off:** Watermarked downloads lose HTTP 206 range request support because the file is rebuilt in memory. This is acceptable — ebook files are typically 1-20MB, and full delivery is fine. Range requests still work for unsupported formats (MOBI/AZW3).

---

## Configuration

Add to `.env` / `settings.py`:

```
WATERMARK_SECRET_SALT=<random-64-char-hex>   # Used to hash patron IDs. NEVER rotate without migration.
WATERMARK_ENABLED=true                        # Kill switch — false = downloads serve clean files
WATERMARK_PDF_VISIBLE=false                   # Enable light visible watermark on PDF first page
LIBRARY_ID=l30                                # Embedded in watermarks, identifies this installation
LIBRARY_NAME=Librarians Cloud                 # Used in visible PDF watermark text
```

---

## Dependencies

Add to `requirements.txt`:

```
ebooklib>=0.18        # EPUB read/write (ZIP-based, handles OPF manipulation)
pikepdf>=8.0          # PDF metadata manipulation (based on QPDF, handles XMP)
```

Both are pure-Python-friendly (pikepdf has a C extension but ships wheels). Neither requires Java or external binaries.

---

## Testing Approach

### Unit Tests

```
tests/
  test_watermark_service.py
    test_epub_watermark_roundtrip     # watermark -> extract -> match
    test_pdf_watermark_roundtrip
    test_watermark_id_deterministic   # same inputs = same ID
    test_patron_hash_irreversible     # can't get user_id from hash without salt
    test_extract_no_watermark         # clean file returns None
    test_unsupported_format_passthrough  # MOBI returns unchanged
```

### Integration Tests

```
  test_watermark_download.py
    test_download_returns_watermarked_epub   # download, extract, verify watermark_id matches DB
    test_download_returns_watermarked_pdf
    test_watermark_record_created           # DB record exists after download
    test_trace_endpoint_finds_record        # upload watermarked file -> get borrow info
    test_trace_clean_file_404               # upload un-watermarked file -> 404
    test_watermark_disabled_serves_clean    # WATERMARK_ENABLED=false -> no watermark
```

### Test Fixtures

Use small sample EPUB (minimal valid EPUB with one chapter) and PDF (single-page) committed to `tests/fixtures/`. These are ~5KB each.

---

## Migration Notes

1. **Database:** Single new table `watermark_records`. Standard Alembic migration. No changes to existing tables.
2. **Backwards compatible:** The `WATERMARK_ENABLED=false` default means deployment doesn't change behavior until explicitly enabled.
3. **Existing borrows:** Only new downloads get watermarked. Old downloads are unaffected (no watermark record exists for them).
4. **Salt rotation:** If `WATERMARK_SECRET_SALT` is rotated, existing `patron_hash` values in `watermark_records` become orphaned for hash-based lookup, but `watermark_id` extraction still works because that's stored independently. Do not rotate without good reason.
5. **Performance:** Watermarking adds ~100-500ms per download (EPUB ZIP repack + SHA-256). Acceptable for ebook downloads which are infrequent per-user.
6. **Memory:** Entire file is held in memory during watermarking. For the expected file size range (1-20MB), this is fine. Files >50MB should log a warning.

---

## Sequence Diagram

```
Patron                    API                     WatermarkService         DB
  |                        |                           |                    |
  |-- GET /download/tok -->|                           |                    |
  |                        |-- validate borrow ------->|                    |
  |                        |-- read original file      |                    |
  |                        |-- apply_and_record() ---->|                    |
  |                        |                           |-- generate IDs     |
  |                        |                           |-- embed in file    |
  |                        |                           |-- SHA-256 output   |
  |                        |                           |-- INSERT record -->|
  |                        |<-- watermarked bytes -----|                    |
  |<-- Response (bytes) ---|                           |                    |
```

```
Admin                     API                     WatermarkService         DB
  |                        |                           |                    |
  |-- POST /trace (file) ->|                           |                    |
  |                        |-- extract_watermark() --->|                    |
  |                        |                           |-- parse OPF/XMP    |
  |                        |<-- {watermark_id} --------|                    |
  |                        |-- SELECT by watermark_id ---------------------->|
  |                        |<-- WatermarkRecord ----------------------------|
  |<-- TraceResponse ------|                           |                    |
```

---

## Security Considerations

- **Patron privacy:** The watermark embeds a `patron_hash`, not the patron's name or ID. The hash is salted and one-way. Only someone with DB access AND the salt can link a watermark to a patron. The visible PDF watermark (if enabled) says "Licensed to [Library Name] patron" — never the patron's name.
- **Salt storage:** `WATERMARK_SECRET_SALT` is in `.env`, not in code. Treat it like a database password.
- **Trace endpoint:** Admin-only (`require_admin`). Returns user email for follow-up, which is appropriate for investigating piracy but should be audit-logged.
- **Strippability:** Social DRM is inherently strippable by a determined actor (edit the EPUB XML, strip PDF metadata). This is by design — the goal is traceability, not prevention. The same is true of physical library books: nothing stops someone from photocopying them.
