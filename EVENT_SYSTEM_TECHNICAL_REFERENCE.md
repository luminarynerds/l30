# LSC Event System - Technical Reference for Developers

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    FastAPI Backend                          │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌────────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │ Event Router   │  │ Registration │  │ Review       │   │
│  │ /api/v1/events │  │ Management   │  │ Moderation   │   │
│  └────────────────┘  └──────────────┘  └──────────────┘   │
│          │                  │                   │           │
│          └──────────────────┼───────────────────┘           │
│                             │                               │
│                    ┌────────▼─────────┐                     │
│                    │  SQLAlchemy ORM  │                     │
│                    │ Models & Schemas │                     │
│                    └────────┬─────────┘                     │
│                             │                               │
│          ┌──────────────────┼──────────────────┐            │
│          │                  │                  │            │
│    ┌─────▼──┐        ┌──────▼──────┐   ┌──────▼──┐        │
│    │ Events │        │ Registrations│   │ Reviews │        │
│    └────────┘        └─────────────┘   └─────────┘        │
│                                                              │
└──────────────────────────────────┬──────────────────────────┘
                                   │
                        ┌──────────▼──────────┐
                        │  PostgreSQL 14+     │
                        │  with ARRAY support │
                        └─────────────────────┘
```

---

## Database Schema

### Events Table

```sql
CREATE TABLE events (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  start_time TIMESTAMP WITH TIME ZONE NOT NULL,
  end_time TIMESTAMP WITH TIME ZONE,
  location VARCHAR(255),
  is_virtual BOOLEAN DEFAULT FALSE,
  virtual_link VARCHAR(500),
  audience VARCHAR(100),
  category VARCHAR(100),
  tags TEXT[] DEFAULT '{}',
  max_attendees INTEGER,
  registration_required BOOLEAN DEFAULT FALSE,
  image_url VARCHAR(500),
  is_published BOOLEAN DEFAULT TRUE,
  is_featured BOOLEAN DEFAULT FALSE INDEX,
  series_id VARCHAR(100) INDEX,
  series_name VARCHAR(255),
  share_count INTEGER DEFAULT 0 NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_events_is_featured ON events(is_featured);
CREATE INDEX idx_events_series_id ON events(series_id);
CREATE INDEX idx_events_start_time ON events(start_time);
CREATE GIN INDEX idx_events_tags ON events(tags);
```

### Event Registrations Table

```sql
CREATE TABLE event_registrations (
  id SERIAL PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  patron_name VARCHAR(255) NOT NULL,
  patron_email VARCHAR(255) NOT NULL,
  patron_phone VARCHAR(50),
  registered_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  status VARCHAR(20) DEFAULT 'confirmed',
  reminder_requested BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_event_registrations_event_id ON event_registrations(event_id);
CREATE INDEX idx_event_registrations_patron_email ON event_registrations(patron_email);
CREATE INDEX idx_event_registrations_status ON event_registrations(status);
```

### Event Reviews Table

```sql
CREATE TABLE event_reviews (
  id SERIAL PRIMARY KEY,
  event_id INTEGER NOT NULL,
  patron_email VARCHAR(255) NOT NULL,
  rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
  comment TEXT,
  moderation_status VARCHAR(50) DEFAULT 'PENDING',
  moderated_by VARCHAR(255),
  moderated_at TIMESTAMP WITH TIME ZONE,
  moderation_reason TEXT,
  is_removed INTEGER DEFAULT 0 CHECK(is_removed IN (0, 1)),
  removal_reason TEXT,
  removed_by VARCHAR(255),
  removed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_event_reviews_event_id ON event_reviews(event_id);
CREATE INDEX idx_event_reviews_patron_email ON event_reviews(patron_email);
CREATE INDEX idx_event_reviews_moderation_status ON event_reviews(moderation_status);
CREATE UNIQUE INDEX idx_event_reviews_unique ON event_reviews(event_id, patron_email);
```

---

## Core Models

### Event Model

**Location:** `backend/app/models/event.py`

```python
class Event(Base):
    __tablename__ = "events"

    id: int (PK)
    title: str(255) - Required
    description: str - Optional
    start_time: datetime(tz) - Required
    end_time: datetime(tz) - Optional
    location: str(255) - Optional
    is_virtual: bool - Default: False
    virtual_link: str(500) - Optional
    audience: str(100) - Optional
    category: str(100) - Optional
    tags: ARRAY(str) - Optional
    max_attendees: int - Optional
    registration_required: bool - Default: False
    image_url: str(500) - Optional
    is_published: bool - Default: True
    is_featured: bool - Default: False (Indexed)
    series_id: str(100) - Optional (Indexed)
    series_name: str(255) - Optional
    share_count: int - Default: 0
    created_at: datetime(tz)
    updated_at: datetime(tz)

    # Relationships
    registrations: List[EventRegistration] (backref)
```

### EventRegistration Model

**Location:** `backend/app/models/event_registration.py`

```python
class RegistrationStatus(Enum):
    CONFIRMED = "confirmed"
    CANCELLED = "cancelled"
    WAITLISTED = "waitlisted"

class EventRegistration(Base):
    __tablename__ = "event_registrations"

    id: int (PK)
    event_id: int (FK → events.id, CASCADE)
    patron_name: str(255) - Required
    patron_email: str(255) - Required (Indexed)
    patron_phone: str(50) - Optional
    registered_at: datetime(tz)
    status: RegistrationStatus - Default: CONFIRMED
    reminder_requested: bool - Default: False
    created_at: datetime(tz)
    updated_at: datetime(tz)

    # Relationships
    event: Event (backref)
```

### EventReview Model

**Location:** `backend/app/models/event_review.py`

```python
class ReviewModerationStatus(Enum):
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"

class EventReview(Base):
    __tablename__ = "event_reviews"

    id: int (PK)
    event_id: int - Required (Indexed)
    patron_email: str(255) - Required (Indexed)
    rating: int - Required (1-5, CHECK constraint)
    comment: str - Optional

    # Moderation Fields
    moderation_status: ReviewModerationStatus - Default: PENDING
    moderated_by: str(255) - Optional (Staff email)
    moderated_at: datetime(tz) - Optional
    moderation_reason: str - Optional

    # Removal Fields
    is_removed: int (0 or 1) - Default: 0 (CHECK constraint)
    removal_reason: str - Optional
    removed_by: str(255) - Optional (Staff email)
    removed_at: datetime(tz) - Optional

    created_at: datetime(tz)
    updated_at: datetime(tz)

    # Constraints
    UNIQUE(event_id, patron_email) - One review per patron per event
```

---

## Pydantic Schemas

### Event Schemas

**Location:** `backend/app/schemas/event.py`

```python
class EventBase(BaseModel):
    title: str - Field(min_length=1, max_length=500)
    description: Optional[str] - Field(max_length=10000)
    start_time: datetime - Validated timezone-aware
    end_time: Optional[datetime] - Must be > start_time if provided
    location: Optional[str] - Field(max_length=500)
    is_virtual: Optional[bool] - Default: False
    virtual_link: Optional[str] - Field(max_length=2048)
    audience: Optional[str] - Field(max_length=255)
    category: Optional[str] - Field(max_length=100)
    tags: Optional[List[str]]
    max_attendees: Optional[int] - Field(gt=0)
    registration_required: bool - Default: False
    image_url: Optional[str] - Field(max_length=2048)
    is_featured: Optional[bool] - Default: False
    series_id: Optional[str] - Field(max_length=100)
    series_name: Optional[str] - Field(max_length=255)

class EventCreate(EventBase):
    """For creating new events"""
    pass

class EventUpdate(BaseModel):
    """For updating events - all fields optional"""
    title: Optional[str] - Field(min_length=1, max_length=500)
    description: Optional[str] - Field(max_length=10000)
    start_time: Optional[datetime]
    end_time: Optional[datetime]
    # ... all other fields optional

class EventResponse(EventBase):
    id: int
    is_published: bool
    created_at: datetime

class EventWithStats(EventResponse):
    registration_count: int - Count of CONFIRMED registrations
    spots_remaining: Optional[int] - max_attendees - registration_count
    average_rating: Optional[float] - Mean of approved reviews
    review_count: int - Count of APPROVED reviews
```

### Registration Schemas

**Location:** `backend/app/schemas/event_registration.py`

```python
class RegistrationCreate(BaseModel):
    patron_name: str - Field(min_length=1)
    patron_email: EmailStr - Valid email format
    patron_phone: Optional[str] - Field(min_length=7) if provided

class RegistrationResponse(BaseModel):
    id: int
    event_id: int
    patron_name: str
    patron_email: str
    patron_phone: Optional[str]
    status: str - "confirmed", "waitlisted", or "cancelled"
    registered_at: datetime
```

### Review Schemas

**Location:** `backend/app/schemas/event_review.py`

```python
class EventReviewCreate(BaseModel):
    patron_email: EmailStr
    rating: int - Field(ge=1, le=5)
    comment: Optional[str] - Field(min_length=10 if provided)

class EventReviewResponse(BaseModel):
    id: int
    event_id: int
    rating: int
    comment: Optional[str]
    created_at: datetime

class EventReviewDetailResponse(EventReviewResponse):
    moderation_status: str
    moderated_by: Optional[str]
    moderated_at: Optional[datetime]
    is_removed: bool

class ReviewModerationAction(BaseModel):
    action: str - "approve", "reject", or "remove"
    reason: Optional[str]

class EventReviewSummary(BaseModel):
    average_rating: Optional[float]
    review_count: int
    rating_distribution: Dict[int, int] - {1: count, 2: count, ...}
```

---

## API Endpoints

### Event Endpoints

#### GET /api/v1/events/tags
**Returns:** List[str] - All unique tags across published events
**Rate Limit:** 60/minute
**Auth:** None

**Query Parameters:**
- None

**Response:**
```json
["crafts", "music", "outdoor", "stem", ...]
```

#### GET /api/v1/events
**Returns:** PaginatedResponse[EventWithStats]
**Rate Limit:** 60/minute
**Auth:** None

**Query Parameters:**
```
upcoming: bool = True
category: Optional[str]
audience: Optional[str]
tag: Optional[str]
featured_only: bool = False
series_id: Optional[str]
search: Optional[str]
page: int = 1 (ge=1)
per_page: int = 20 (ge=1, le=100)
```

**Response:**
```json
{
  "items": [
    {
      "id": 1,
      "title": "Book Club",
      "start_time": "2026-02-15T14:00:00Z",
      ...
      "registration_count": 12,
      "spots_remaining": 8,
      "average_rating": 4.5,
      "review_count": 8
    }
  ],
  "pagination": {
    "total": 100,
    "page": 1,
    "per_page": 20,
    "total_pages": 5
  }
}
```

#### GET /api/v1/events/{event_id}
**Returns:** EventWithStats
**Rate Limit:** 60/minute
**Auth:** None

#### GET /api/v1/events/{event_id}/related
**Returns:** RelatedEventsResponse
**Rate Limit:** 60/minute
**Auth:** None
**Purpose:** Get related events by category/audience

#### POST /api/v1/events
**Returns:** EventResponse
**Auth:** Staff/Admin
**Purpose:** Create new event

**Request Body:** EventCreate schema
**Status:** 201 Created

#### PUT /api/v1/events/{event_id}
**Returns:** EventResponse
**Auth:** Staff/Admin
**Purpose:** Update event (partial updates allowed)

**Request Body:** EventUpdate schema
**Status:** 200 OK

#### DELETE /api/v1/events/{event_id}
**Returns:** Empty
**Auth:** Staff/Admin
**Purpose:** Delete event (cascades to registrations and reviews)

**Status:** 204 No Content

---

### Registration Endpoints

#### POST /api/v1/events/{event_id}/register
**Returns:** RegistrationResponse
**Rate Limit:** 60/minute
**Auth:** None

**Request Body:**
```json
{
  "patron_name": "John Doe",
  "patron_email": "john@example.com",
  "patron_phone": "555-1234567"
}
```

**Logic:**
1. Check if event exists
2. Normalize email (lowercase)
3. Check for duplicate registration
4. Check capacity
5. Assign status: CONFIRMED or WAITLISTED
6. Return registration

**Response:**
```json
{
  "id": 123,
  "event_id": 1,
  "patron_name": "John Doe",
  "patron_email": "john@example.com",
  "status": "confirmed",
  "registered_at": "2026-02-04T12:00:00Z"
}
```

#### GET /api/v1/events/{event_id}/register/{registration_id}
**Returns:** RegistrationResponse
**Auth:** None
**Purpose:** Check registration status

#### DELETE /api/v1/events/{event_id}/register/{registration_id}
**Returns:** Empty
**Auth:** None
**Purpose:** Cancel registration

**Logic:**
1. Verify patron email matches (security)
2. Set status to CANCELLED
3. Auto-promote first WAITLISTED patron

#### GET /api/v1/events/{event_id}/registrations
**Returns:** RegistrationListResponse
**Auth:** Staff/Admin
**Purpose:** List all registrations for event

---

### Review Endpoints

#### POST /api/v1/events/{event_id}/reviews
**Returns:** EventReviewResponse
**Rate Limit:** 60/minute
**Auth:** None

**Validation:**
1. Event must exist and have ended
2. Patron must be confirmed registrant
3. No duplicate review per patron per event
4. Content flagging integration

**Request Body:** EventReviewCreate

#### GET /api/v1/events/{event_id}/reviews
**Returns:** List[EventReviewResponse]
**Rate Limit:** 60/minute
**Auth:** None
**Purpose:** Get approved reviews only

#### GET /api/v1/events/{event_id}/reviews/summary
**Returns:** EventReviewSummary
**Rate Limit:** 60/minute
**Auth:** None
**Purpose:** Get review statistics

#### GET /api/v1/moderation/queue
**Returns:** PaginatedResponse[ReviewModerationQueue]
**Auth:** Staff/Admin
**Purpose:** List pending reviews

**Query Parameters:**
```
status: Optional[str] - "pending", "approved", "rejected"
page: int = 1
per_page: int = 20
```

#### POST /api/v1/reviews/{review_id}/moderate
**Returns:** EventReviewDetailResponse
**Auth:** Staff/Admin

**Request Body:**
```json
{
  "action": "approve|reject|remove",
  "reason": "Optional reason"
}
```

#### PATCH /api/v1/reviews/{review_id}/edit
**Returns:** EventReviewDetailResponse
**Auth:** Staff/Admin
**Purpose:** Edit and approve review

**Request Body:**
```json
{
  "rating": 5,
  "comment": "Updated comment"
}
```

#### DELETE /api/v1/reviews/{review_id}
**Returns:** Empty
**Auth:** Staff/Admin

---

## Key Implementation Details

### Email Normalization

```python
def normalize_email(email: str) -> str:
    """Normalize email to lowercase for consistent comparison."""
    return email.lower().strip()
```

Used for:
- Duplicate registration prevention
- Duplicate review prevention
- Patron identification

### Registration Status Logic

```python
async def register_patron(event_id, patron_email):
    # Get event
    event = await db.get(Event, event_id)

    # Count confirmed registrations
    confirmed_count = await db.execute(
        select(func.count(EventRegistration.id))
        .where(EventRegistration.event_id == event_id)
        .where(EventRegistration.status == "confirmed")
    )

    # Determine status
    if event.max_attendees is None:
        status = "confirmed"  # No limit
    elif confirmed_count < event.max_attendees:
        status = "confirmed"  # Under capacity
    else:
        status = "waitlisted"  # Over capacity

    # Create registration
    return EventRegistration(
        event_id=event_id,
        patron_email=patron_email,
        status=status
    )
```

### Waitlist Promotion Logic

```python
async def promote_from_waitlist(event_id):
    # Get first waitlisted registration
    next_in_line = await db.execute(
        select(EventRegistration)
        .where(EventRegistration.event_id == event_id)
        .where(EventRegistration.status == "waitlisted")
        .order_by(EventRegistration.registered_at)
        .limit(1)
    )

    registration = next_in_line.scalar_one_or_none()
    if registration:
        registration.status = "confirmed"
        await db.commit()
        # Send email notification
```

### Review Approval Logic

```python
async def approve_review(review_id, staff_email):
    review = await db.get(EventReview, review_id)

    review.moderation_status = ReviewModerationStatus.APPROVED
    review.moderated_by = staff_email
    review.moderated_at = datetime.now(timezone.utc)

    await db.commit()

    # Review now visible to public
```

---

## Error Handling

### Standard Error Responses

```python
# Validation Error (400)
{
  "detail": [
    {
      "loc": ["body", "title"],
      "msg": "field required",
      "type": "value_error.missing"
    }
  ]
}

# Not Found (404)
{
  "detail": "Event not found"
}

# Forbidden (403)
{
  "detail": "Staff or admin role required"
}

# Conflict (409)
{
  "detail": "Patron already registered for this event"
}
```

---

## Testing Strategy

### Test Categories

1. **Unit Tests** - Validation, schemas
2. **Integration Tests** - Database operations
3. **API Tests** - Endpoint behavior
4. **Auth Tests** - Role-based access

### Running Tests

```bash
# Install dev dependencies
pip install -e ".[dev]"

# Run all tests
pytest backend/tests/

# Run with coverage
pytest --cov=app --cov-report=html

# Run specific test class
pytest backend/tests/integration/test_events_comprehensive.py::TestEventCRUD -v

# Run with markers
pytest -m integration
```

### Test Database

Tests use in-memory SQLite or test PostgreSQL instance:
- Configured in `conftest.py`
- Auto-creates tables
- Auto-cleans after each test
- Transaction rollback for isolation

---

## Performance Optimization

### Indexes Used

```sql
-- Featured event queries
CREATE INDEX idx_events_is_featured ON events(is_featured);

-- Series filtering
CREATE INDEX idx_events_series_id ON events(series_id);

-- Time-based queries
CREATE INDEX idx_events_start_time ON events(start_time);

-- Tag filtering (PostgreSQL ARRAY)
CREATE GIN INDEX idx_events_tags ON events(tags);

-- Registration lookups
CREATE INDEX idx_event_registrations_event_id ON event_registrations(event_id);
CREATE INDEX idx_event_registrations_patron_email ON event_registrations(patron_email);
CREATE INDEX idx_event_registrations_status ON event_registrations(status);

-- Review queries
CREATE INDEX idx_event_reviews_event_id ON event_reviews(event_id);
CREATE INDEX idx_event_reviews_patron_email ON event_reviews(patron_email);
CREATE INDEX idx_event_reviews_moderation_status ON event_reviews(moderation_status);
```

### Query Optimization

```python
# Bad: N+1 query
for event in events:
    registrations = await get_registrations(event.id)  # Query per event

# Good: Batch loading
registrations = await get_all_registrations(event_ids)  # Single query
```

### Async Operations

```python
# All database operations are async
async def list_events(db: AsyncSession, filters):
    result = await db.execute(
        select(Event).where(...)
    )
    return result.scalars().all()
```

---

## Extending the System

### Adding a New Endpoint

1. **Create schema** (if needed) in `backend/app/schemas/event.py`
2. **Create model** (if needed) in `backend/app/models/event.py`
3. **Create migration** (if database change)
4. **Add endpoint** to `backend/app/api/v1/events.py`
5. **Add tests** to `backend/tests/integration/test_events_comprehensive.py`

### Example: Add "is_cancelled" Field to Event

1. **Alembic Migration:**
```python
def upgrade():
    op.add_column('events',
        sa.Column('is_cancelled', sa.Boolean, default=False)
    )

def downgrade():
    op.drop_column('events', 'is_cancelled')
```

2. **Model Update:**
```python
class Event(Base):
    # ... existing fields
    is_cancelled = Column(Boolean, default=False)
```

3. **Schema Update:**
```python
class EventBase(BaseModel):
    # ... existing fields
    is_cancelled: Optional[bool] = False
```

4. **API Update:**
```python
# Filter out cancelled events
query = query.where(Event.is_cancelled == False)
```

---

## Dependency Injection

All endpoints use FastAPI's dependency injection:

```python
async def list_events(
    db: AsyncSession = Depends(get_db),  # Database session
    current_user: Optional[User] = Depends(get_current_user),  # Auth
    request: Request = Depends(),  # Rate limiting
):
    # Database, auth, and rate limiting provided
```

---

## Rate Limiting

Configured via `slowapi`:

```python
from slowapi import Limiter
from slowapi.util import get_remote_address

limiter = Limiter(key_func=get_remote_address)

@router.get("/events")
@limiter.limit("60/minute")
async def list_events(request: Request):
    # Automatically rate limited
```

---

## Logging

```python
import logging

logger = logging.getLogger(__name__)

logger.info(f"Event created: {event.id}")
logger.error(f"Registration failed: {error}")
logger.debug(f"Query: {query}")
```

---

## Next Steps for Development

1. **Add email notifications** - Confirm registration, waitlist promotion
2. **Add PDF generation** - Event tickets, attendance certificates
3. **Add image upload** - Replace URL-based images
4. **Add recurring event templates** - Auto-generate series
5. **Add analytics dashboard** - Attendance trends, popular events
6. **Add calendar integration** - iCal export, Google Calendar sync

---

## Resources

- FastAPI Docs: https://fastapi.tiangolo.com/
- SQLAlchemy Docs: https://docs.sqlalchemy.org/
- Pydantic Docs: https://docs.pydantic.dev/
- PostgreSQL ARRAY: https://www.postgresql.org/docs/current/arrays.html

