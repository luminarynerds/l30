# Download Tracking & Sharing Detection for Indie Vault

**Date:** 2026-03-11
**Status:** Draft
**Depends on:** [Social DRM / Watermarking Plan](2026-03-11-drm-watermarking.md)

---

## Overview

Every ebook download creates a detailed event record. These events power three systems: anomaly detection (flags suspicious patterns for staff review), forensic lookup (links watermarked files back to specific downloads), and analytics aggregation (author/system-wide stats). IP addresses are hashed, logs auto-purge after a configurable retention window, and authors only see aggregate numbers.

**Design principles:**
- Flags, not blocks — anomalies surface for human review, never auto-suspend access
- Privacy by default — no plaintext IPs, time-limited retention, patron data hidden from authors
- Append-only event log — download events are immutable once written

---

## Architecture

### New Files

```
backend/app/
  models/download_event.py              # DownloadEvent, DownloadAnomaly models
  services/download_tracking_service.py # Event logger + anomaly detector
  services/download_analytics_service.py # Aggregation queries
  api/v1/indie_downloads.py            # Admin analytics + anomaly review endpoints
  schemas/download_tracking.py         # Request/response schemas (3-tier)
```

### Modified Files

```
backend/app/api/v1/indie_lending.py    # Hook event logging into download_ebook()
backend/app/api/v1/__init__.py         # Register indie_downloads router
backend/app/services/unified_scheduler.py  # Add DOWNLOAD_LOG_CLEANUP schedule type
backend/app/core/scheduler.py          # Register purge job
backend/app/core/config.py             # Add download tracking settings
```

---

## Data Model

### New Table: `download_events`

```python
# backend/app/models/download_event.py

from ..core.database import Base

class DownloadEvent(Base):
    __tablename__ = "download_events"

    id = Column(BigInteger, primary_key=True, index=True)
    borrow_id = Column(Integer, ForeignKey("indie_ebook_borrows.id", ondelete="CASCADE"), nullable=False, index=True)
    ebook_id = Column(Integer, ForeignKey("indie_ebooks.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)

    # Request metadata
    ip_hash = Column(String(64), nullable=False, index=True)       # SHA-256(ip + salt)
    ip_hash_salt_id = Column(String(16), nullable=False)           # Which salt was used (for rotation)
    user_agent = Column(String(512), nullable=True)
    user_agent_category = Column(String(32), nullable=True)        # "browser", "cli", "bot", "unknown"

    # Download details
    file_size_bytes = Column(BigInteger, nullable=False)
    is_range_request = Column(Boolean, default=False, nullable=False)
    range_start = Column(BigInteger, nullable=True)
    range_end = Column(BigInteger, nullable=True)
    response_status = Column(Integer, nullable=False)              # 200, 206, 403, etc.
    download_duration_ms = Column(Integer, nullable=True)          # Approximate, start-to-finish

    # Watermark link (populated if watermarking is active)
    watermark_id = Column(String(64), nullable=True, index=True)   # FK-like ref to watermark_records.watermark_id

    # Timestamps
    started_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False, index=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    __table_args__ = (
        Index("ix_download_events_borrow_started", "borrow_id", "started_at"),
        Index("ix_download_events_ebook_started", "ebook_id", "started_at"),
        Index("ix_download_events_user_started", "user_id", "started_at"),
        Index("ix_download_events_ip_hash_started", "ip_hash", "started_at"),
    )
```

### New Table: `download_anomalies`

```python
class AnomalyType(str, Enum):
    MULTI_IP = "multi_ip"              # Same borrow, multiple IPs within window
    UNUSUAL_AGENT = "unusual_agent"    # CLI tool after browser pattern
    HIGH_VOLUME = "high_volume"        # Patron exceeds threshold across borrows

class AnomalyStatus(str, Enum):
    OPEN = "open"
    REVIEWED = "reviewed"
    DISMISSED = "dismissed"
    ESCALATED = "escalated"

class DownloadAnomaly(Base):
    __tablename__ = "download_anomalies"

    id = Column(Integer, primary_key=True, index=True)
    anomaly_type = Column(SQLEnum(AnomalyType, name="anomalytype"), nullable=False, index=True)
    status = Column(SQLEnum(AnomalyStatus, name="anomalystatus"), default=AnomalyStatus.OPEN, nullable=False, index=True)

    # Context
    borrow_id = Column(Integer, ForeignKey("indie_ebook_borrows.id", ondelete="SET NULL"), nullable=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    details = Column(JSON, nullable=False)  # Structured evidence (e.g., list of IP hashes, agent strings)

    # Staff review
    reviewed_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    reviewed_at = Column(DateTime(timezone=True), nullable=True)
    review_notes = Column(Text, nullable=True)

    # Timestamps
    detected_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
```

---

## Service Design

### 1. DownloadTrackingService

```python
# backend/app/services/download_tracking_service.py

class DownloadTrackingService:
    """Singleton service for logging download events and detecting anomalies."""

    # --- Configuration (from app settings) ---
    IP_HASH_SALT: str              # Loaded from config, rotated periodically
    MULTI_IP_WINDOW_SECONDS: int   # Default 3600 (1 hour)
    MULTI_IP_THRESHOLD: int        # Default 2 distinct hashes
    HIGH_VOLUME_THRESHOLD: int     # Default 50 total downloads across all borrows
    CLI_AGENTS: set[str]           # {"wget", "curl", "aria2c", "python-requests"}

    async def log_download(
        self,
        db: AsyncSession,
        borrow_id: int,
        ebook_id: int,
        user_id: int,
        request: Request,         # FastAPI request for IP/headers
        file_size_bytes: int,
        is_range: bool,
        range_start: int | None,
        range_end: int | None,
        response_status: int,
        watermark_id: str | None = None,
    ) -> DownloadEvent:
        """
        Create a DownloadEvent record. Called at the start of file streaming.
        IP is hashed immediately; plaintext IP never touches the database.
        """
        ...

    async def finalize_download(
        self,
        db: AsyncSession,
        event_id: int,
        duration_ms: int,
    ) -> None:
        """Update completed_at and duration after streaming finishes."""
        ...

    async def check_anomalies(
        self,
        db: AsyncSession,
        event: DownloadEvent,
    ) -> list[DownloadAnomaly]:
        """
        Run lightweight anomaly checks against the just-logged event.
        Called after log_download(). Returns any new anomalies created.

        Checks:
        1. MULTI_IP: Query download_events for this borrow_id within the
           configured window. If distinct ip_hash count >= threshold, flag.
        2. UNUSUAL_AGENT: If this event's user_agent_category is "cli" but
           all previous events for this user were "browser", flag.
        3. HIGH_VOLUME: Count total download_events for this user_id.
           If count >= threshold, flag (once — deduplicate by user_id + type).
        """
        ...

    def _hash_ip(self, ip: str) -> str:
        """SHA-256(salt + ip). Salt loaded from config."""
        import hashlib
        return hashlib.sha256(
            (self.IP_HASH_SALT + ip).encode()
        ).hexdigest()

    def _classify_user_agent(self, ua: str | None) -> str:
        """Classify user agent into: browser, cli, bot, unknown."""
        ...
```

### 2. DownloadAnalyticsService

```python
# backend/app/services/download_analytics_service.py

class DownloadAnalyticsService:
    """Aggregation queries for download analytics. Read-only service."""

    async def per_ebook_stats(
        self, db: AsyncSession, ebook_id: int
    ) -> EbookDownloadStats:
        """Total downloads, unique patrons, peak hour distribution."""
        ...

    async def per_author_stats(
        self, db: AsyncSession, author_id: int
    ) -> AuthorDownloadStats:
        """Total downloads across all titles, top titles, trend."""
        ...

    async def system_stats(
        self, db: AsyncSession, period: str = "month"
    ) -> SystemDownloadStats:
        """Downloads per day/week/month, total bandwidth, active patrons."""
        ...

    async def anomaly_summary(
        self, db: AsyncSession
    ) -> AnomalySummary:
        """Open anomaly count by type, recent escalations."""
        ...
```

### 3. Download Log Cleanup Job

```python
# Registered in unified_scheduler.py as ScheduleType.DOWNLOAD_LOG_CLEANUP

async def purge_expired_download_events(db: AsyncSession) -> int:
    """
    Delete download_events older than DOWNLOAD_LOG_RETENTION_DAYS.
    Runs daily at 03:00 UTC. Returns count of deleted rows.
    Anomalies with status != OPEN are also purged after 1 year.
    """
    ...
```

---

## API Endpoints

```python
# backend/app/api/v1/indie_downloads.py

router = APIRouter(prefix="/indie/downloads", tags=["indie-downloads"])
```

### Admin Analytics

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/indie/downloads/stats/system` | admin | System-wide download stats (period param) |
| GET | `/indie/downloads/stats/ebook/{ebook_id}` | admin | Per-ebook download stats |
| GET | `/indie/downloads/stats/author/{author_id}` | admin | Per-author aggregate stats |

### Anomaly Review

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/indie/downloads/anomalies` | admin | List anomalies (filterable by type, status) |
| GET | `/indie/downloads/anomalies/{id}` | admin | Single anomaly with full details |
| PATCH | `/indie/downloads/anomalies/{id}` | admin | Update status (reviewed/dismissed/escalated), add notes |

### Author Analytics (aggregate only)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/indie/downloads/my-stats` | author | Own titles' aggregate download counts (no patron data) |

---

## Integration with Existing Download Endpoint

Modify `indie_lending.py:download_ebook()` (currently at line ~289):

```python
@router.get("/download/{access_token}")
async def download_ebook(access_token: str, request: Request, ...):
    # ... existing validation (borrow lookup, status check, download limit) ...

    # NEW: Determine if range request
    range_header = request.headers.get("range")
    is_range = range_header is not None

    # NEW: Log download event BEFORE streaming
    tracking = DownloadTrackingService()
    event = await tracking.log_download(
        db=db,
        borrow_id=borrow.id,
        ebook_id=borrow.ebook_id,
        user_id=borrow.user_id,
        request=request,
        file_size_bytes=file_stat.st_size,
        is_range=is_range,
        range_start=range_start,
        range_end=range_end,
        response_status=206 if is_range else 200,
        watermark_id=watermark_id,  # From watermarking service, if active
    )

    # NEW: Run anomaly checks (non-blocking, fire-and-forget via background task)
    background_tasks.add_task(tracking.check_anomalies, db, event)

    # ... existing file streaming response ...

    # NEW: Finalize event with duration (via streaming callback or background task)
    # Approximate: record completion time when last chunk is sent
```

Key constraint: Event logging must not block the download response. The `log_download` call is a single INSERT and should complete in <5ms. Anomaly checks run in a background task.

---

## Integration with Watermarking Plan

The `watermark_id` field on `download_events` creates a direct link to `watermark_records` from the DRM plan.

**Forensic trace flow:**
1. Admin uploads a leaked file to the forensic trace endpoint (from watermarking plan)
2. Watermark service extracts the `watermark_id`
3. Query: `download_events WHERE watermark_id = ?` returns the exact download event
4. Event record reveals: borrow_id, ip_hash, user_agent, timestamp, duration
5. From borrow_id: patron identity (admin-only), ebook title, borrow dates

**Admin dashboard integration:**
- The anomaly review endpoints already surface flagged downloads
- A "traced downloads" view filters `download_events WHERE watermark_id IS NOT NULL` and joins to any forensic trace records from the watermark system
- No separate table needed; the `watermark_id` foreign key is the bridge

---

## Privacy Design

### IP Hashing

- SHA-256 with a server-side salt stored in config (not in the database)
- Salt is rotatable: `ip_hash_salt_id` on each event records which salt version was used
- After rotation, old hashes are no longer correlatable to new ones (by design)
- Plaintext IP is never written to disk, logs, or database

### Retention Policy

- `download_events`: purged after `DOWNLOAD_LOG_RETENTION_DAYS` (default 90)
- `download_anomalies` with status `REVIEWED` or `DISMISSED`: purged after 365 days
- `download_anomalies` with status `ESCALATED`: retained indefinitely (manual cleanup)
- Purge job runs daily at 03:00 UTC via unified scheduler

### Access Controls

- **Admin:** Full access to all download events, anomalies, per-patron data
- **Author:** Aggregate stats only via `/my-stats` — total downloads per title, peak times, no patron identifiers, no IP hashes, no user agents
- **Patron:** No access to download tracking data (their own download count is already on the borrow record)

### Data Minimization

- User agent strings are truncated to 512 chars
- No referrer, cookie, or other header data is stored
- Geographic data is not derived from IP hashes (hashing is one-way)

---

## Configuration

Add to `backend/app/core/config.py`:

```python
# Download Tracking
DOWNLOAD_LOG_RETENTION_DAYS: int = 90
DOWNLOAD_IP_HASH_SALT: str = "..."          # From environment variable
DOWNLOAD_IP_HASH_SALT_ID: str = "v1"        # Increment on rotation
DOWNLOAD_MULTI_IP_WINDOW_SECONDS: int = 3600
DOWNLOAD_MULTI_IP_THRESHOLD: int = 2
DOWNLOAD_HIGH_VOLUME_THRESHOLD: int = 50
DOWNLOAD_CLI_AGENTS: list[str] = ["wget", "curl", "aria2c", "python-requests", "httpie"]
```

All values overridable via environment variables following the existing `Settings` pattern.

---

## Schemas (Three-Tier)

```python
# backend/app/schemas/download_tracking.py

# --- Base (shared fields) ---
class DownloadEventBase(BaseModel):
    borrow_id: int
    ebook_id: int
    response_status: int
    is_range_request: bool
    file_size_bytes: int

# --- Response (API output) ---
class DownloadEventResponse(DownloadEventBase):
    id: int
    ip_hash: str                    # Admin only
    user_agent_category: str | None
    download_duration_ms: int | None
    watermark_id: str | None
    started_at: datetime
    completed_at: datetime | None

    class Config:
        from_attributes = True

# --- Admin-only detailed response ---
class DownloadEventDetail(DownloadEventResponse):
    user_id: int | None
    user_agent: str | None
    range_start: int | None
    range_end: int | None

# --- Anomaly schemas ---
class DownloadAnomalyResponse(BaseModel):
    id: int
    anomaly_type: str
    status: str
    borrow_id: int | None
    user_id: int | None
    details: dict
    detected_at: datetime
    reviewed_by_id: int | None
    review_notes: str | None

class AnomalyUpdateRequest(BaseModel):
    status: AnomalyStatus
    review_notes: str | None = None

# --- Analytics schemas ---
class EbookDownloadStats(BaseModel):
    ebook_id: int
    total_downloads: int
    unique_patrons: int
    peak_hour_utc: int | None
    downloads_last_30_days: int

class AuthorDownloadStats(BaseModel):
    author_id: int
    total_downloads: int
    title_count: int
    top_titles: list[dict]          # [{ebook_id, title, downloads}]

class SystemDownloadStats(BaseModel):
    period: str
    total_downloads: int
    total_bandwidth_mb: float
    active_patrons: int
    downloads_by_day: list[dict]    # [{date, count}]

class AnomalySummary(BaseModel):
    open_count: int
    by_type: dict[str, int]
    recent_escalations: list[DownloadAnomalyResponse]
```

---

## Testing Approach

### Unit Tests

- `test_download_tracking_service.py`
  - `test_log_download_creates_event` — verify all fields populated
  - `test_ip_hashing_deterministic` — same IP + salt = same hash
  - `test_ip_hashing_different_salts` — different salt = different hash
  - `test_classify_user_agent_browser` / `_cli` / `_bot` / `_unknown`
  - `test_multi_ip_anomaly_detected` — 2 IPs within window triggers flag
  - `test_multi_ip_below_threshold` — 1 IP does not trigger
  - `test_unusual_agent_anomaly` — curl after Chrome triggers flag
  - `test_high_volume_anomaly` — 50+ downloads triggers flag (once)
  - `test_high_volume_deduplication` — second check does not create duplicate anomaly
  - `test_finalize_download_sets_duration`

### Integration Tests

- `test_download_endpoint_logs_event` — full request through `download_ebook()`, verify event in DB
- `test_range_request_logged_correctly` — Range header produces `is_range_request=True`
- `test_failed_download_logged` — 403 (limit reached) still creates event with status 403
- `test_anomaly_review_workflow` — create anomaly, PATCH to reviewed, verify state
- `test_author_stats_no_patron_data` — `/my-stats` response contains zero patron-identifiable fields
- `test_purge_job_deletes_old_events` — insert old events, run purge, verify gone
- `test_purge_preserves_recent_events` — recent events survive purge

### Load Considerations

- `download_events` is append-heavy, read-light. Composite indexes on `(borrow_id, started_at)` and `(ebook_id, started_at)` cover the main query patterns.
- Purge job uses `DELETE ... WHERE started_at < ?` with a batch limit (1000 rows per iteration) to avoid long-running transactions.

---

## Migration Notes

- **New tables only** — no changes to existing table schemas
- `download_events` uses `BigInteger` PK to accommodate high insert volume over time
- Add migration via Alembic: `alembic revision --autogenerate -m "add_download_tracking"`
- Backfill: Not needed. Tracking starts from deployment forward. Existing `download_count` on `IndieEbookBorrow` continues to work independently.
- The `watermark_id` column is nullable and has no hard FK constraint to `watermark_records` — the watermarking system may be deployed separately. Lookup is by value, not by relational FK.
