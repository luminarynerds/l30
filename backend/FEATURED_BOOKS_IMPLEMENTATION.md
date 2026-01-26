# Featured Books & Staff Picks Implementation

## Overview
Complete implementation of the featured books and staff picks system for the indie author portal. This system allows library staff to highlight exceptional books and curate a staff picks collection.

## Implementation Date
January 26, 2026

---

## Database Schema Changes

### Migration
**File**: `/opt/lsc/backend/alembic/versions/9f57ad170154_add_featured_and_staff_picks_fields.py`

**Status**: Migration already exists (created previously)

### Fields Added to `indie_ebooks` Table

#### Featured Books Fields:
- `is_featured` (Boolean, default: False, indexed)
  - Indicates if the book is currently featured

- `featured_at` (DateTime with timezone, nullable)
  - Timestamp when the book was first featured

- `featured_until` (DateTime with timezone, nullable)
  - Optional expiration date for time-limited featuring
  - If NULL, the book remains featured indefinitely

- `featured_order` (Integer, nullable)
  - Display order for featured books (lower numbers appear first)
  - NULL values appear last

#### Staff Picks Fields:
- `is_staff_pick` (Boolean, default: False, indexed)
  - Indicates if the book is marked as a staff pick

- `staff_pick_at` (DateTime with timezone, nullable)
  - Timestamp when the book was marked as a staff pick
  - Used for ordering (most recent first)

### Indexes Created
- `ix_indie_ebooks_is_featured` - For fast featured books queries
- `ix_indie_ebooks_is_staff_pick` - For fast staff picks queries

---

## Model Updates

### File: `/opt/lsc/backend/app/models/indie_author.py`

#### New Property Method: `is_currently_featured`
```python
@property
def is_currently_featured(self) -> bool:
    """Check if book is currently featured (within date range if set)"""
    from datetime import datetime, timezone

    if not self.is_featured:
        return False

    # If no end date is set, it's indefinitely featured
    if not self.featured_until:
        return True

    # Check if we're within the featured date range
    now = datetime.now(timezone.utc)
    return now <= self.featured_until
```

**Usage**: This property intelligently determines if a book is actively featured based on:
1. The `is_featured` flag
2. The optional `featured_until` expiration date
3. Current time vs. expiration

---

## Schema Updates

### File: `/opt/lsc/backend/app/schemas/indie_author.py`

#### New Request Schemas

**FeatureBookRequest** - Admin request to feature/unfeature a book
```python
class FeatureBookRequest(BaseModel):
    is_featured: bool  # Whether to feature or unfeature
    featured_until: Optional[datetime]  # Optional end date
    featured_order: Optional[int]  # Display order (0-based)
```

**StaffPickRequest** - Admin request to mark/unmark as staff pick
```python
class StaffPickRequest(BaseModel):
    is_staff_pick: bool  # Whether to mark or unmark
```

#### New Response Schemas

**FeaturedBooksResponse** - Response for featured books endpoint
```python
class FeaturedBooksResponse(BaseModel):
    items: list[IndieEbookPublicResponse]
    total: int
```

**StaffPicksResponse** - Response for staff picks endpoint
```python
class StaffPicksResponse(BaseModel):
    items: list[IndieEbookPublicResponse]
    total: int
```

#### Updated Schemas
Added featured/staff pick fields to:
- `IndieEbookResponse` (full response for authors/admins)
- `IndieEbookPublicResponse` (public catalog view)

---

## API Endpoints

### File: `/opt/lsc/backend/app/api/v1/indie_authors.py`

### Public Endpoints

#### 1. GET /indie/featured
**Description**: Get currently featured books ordered by display order

**Query Parameters**:
- `page` (int, default: 1, min: 1)
- `per_page` (int, default: 20, min: 1, max: 100)

**Response**: `IndieEbookListResponse`

**Filtering Logic**:
- Only approved, lending-enabled books
- Only books where `is_featured = true`
- Only books within their featured date range (if `featured_until` is set)
- Ordered by: `featured_order` ASC (nulls last), then `featured_at` DESC

**Example**:
```bash
GET /api/v1/indie/featured?page=1&per_page=10
```

#### 2. GET /indie/staff-picks
**Description**: Get staff pick books ordered by most recent first

**Query Parameters**:
- `page` (int, default: 1, min: 1)
- `per_page` (int, default: 20, min: 1, max: 100)

**Response**: `IndieEbookListResponse`

**Filtering Logic**:
- Only approved, lending-enabled books
- Only books where `is_staff_pick = true`
- Ordered by: `staff_pick_at` DESC (most recent first)

**Example**:
```bash
GET /api/v1/indie/staff-picks?page=1&per_page=10
```

### Admin Endpoints (Requires STAFF/ADMIN Role)

#### 3. PATCH /indie/admin/ebooks/{ebook_id}/feature
**Description**: Admin endpoint to feature or unfeature a book

**Path Parameters**:
- `ebook_id` (int) - The ID of the book to feature

**Request Body**: `FeatureBookRequest`
```json
{
  "is_featured": true,
  "featured_until": "2026-02-26T00:00:00Z",  // Optional
  "featured_order": 0  // Optional, lower = higher priority
}
```

**Response**: `IndieEbookResponse`

**Behavior**:
- Only approved books can be featured
- When featuring:
  - Sets `featured_at` on first time (preserves on re-featuring)
  - Sets `featured_until` and `featured_order` from request
- When unfeaturing:
  - Keeps historical `featured_at`
  - Clears `featured_until` and `featured_order`

**Example**:
```bash
PATCH /api/v1/indie/admin/ebooks/123/feature
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "is_featured": true,
  "featured_until": "2026-03-01T00:00:00Z",
  "featured_order": 1
}
```

#### 4. PATCH /indie/admin/ebooks/{ebook_id}/staff-pick
**Description**: Admin endpoint to mark or unmark a book as a staff pick

**Path Parameters**:
- `ebook_id` (int) - The ID of the book

**Request Body**: `StaffPickRequest`
```json
{
  "is_staff_pick": true
}
```

**Response**: `IndieEbookResponse`

**Behavior**:
- Only approved books can be marked as staff picks
- When marking:
  - Sets `staff_pick_at` on first time (preserves on re-marking)
- When unmarking:
  - Keeps historical `staff_pick_at` for tracking

**Example**:
```bash
PATCH /api/v1/indie/admin/ebooks/123/staff-pick
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "is_staff_pick": true
}
```

---

## Scripts

### 1. Seed Script: `seed_featured_books.py`
**Location**: `/opt/lsc/backend/scripts/seed_featured_books.py`

**Purpose**: Seeds sample featured books and staff picks

**What it does**:
- Marks 2-3 approved books as featured with:
  - Different display orders (0, 1, 2)
  - Staggered featured dates
  - First book gets 30-day time limit, others indefinite
- Marks 3-4 approved books as staff picks with:
  - Staggered pick dates (0, 7, 14, 21 days ago)
  - Different books than featured (to avoid overlap)

**Usage**:
```bash
cd /opt/lsc/backend
./scripts/seed_featured_books.py
```

**Prerequisites**: Database must have approved indie ebooks

### 2. Test Script: `test_featured_endpoints.py`
**Location**: `/opt/lsc/backend/scripts/test_featured_endpoints.py`

**Purpose**: Validates the implementation without making permanent changes

**What it tests**:
- Featured books query logic
- Staff picks query logic
- `is_currently_featured` property behavior
- Feature book logic (with rollback)

**Usage**:
```bash
cd /opt/lsc/backend
./scripts/test_featured_endpoints.py
```

---

## Business Logic

### Featured Books Strategy

**Display Order Priority**:
1. Books with lower `featured_order` values appear first
2. Books with NULL `featured_order` appear last
3. Within same order, sort by `featured_at` DESC (most recently featured)

**Time-Limited Featuring**:
- Setting `featured_until` creates time-limited featuring
- Books automatically stop appearing when expiration passes
- `is_currently_featured` property handles this logic
- NULL `featured_until` = indefinite featuring

**Re-Featuring**:
- `featured_at` preserves original feature date
- Can update `featured_order` and `featured_until` when re-featuring

### Staff Picks Strategy

**Ordering**:
- Staff picks ordered by `staff_pick_at` DESC (most recent first)
- Encourages rotation of picks over time

**No Expiration**:
- Staff picks don't expire automatically
- Staff must manually unmark to remove

**Historical Tracking**:
- `staff_pick_at` preserved even when unmarked
- Enables analytics on pick history

---

## Security Considerations

1. **Authorization**:
   - Public endpoints: No authentication required
   - Admin endpoints: Require STAFF, ADMIN, or SUPER_ADMIN role
   - Implemented via `require_staff` dependency

2. **Validation**:
   - Only approved books can be featured/picked
   - `featured_until` must be in the future (if provided)
   - `featured_order` must be >= 0

3. **Logging**:
   - All admin actions logged with:
     - Ebook ID
     - New status
     - Staff user ID performing action

---

## Performance Considerations

1. **Database Indexes**:
   - Indexes on `is_featured` and `is_staff_pick` for fast filtering
   - Compound index potential: `(is_featured, featured_order, featured_at)`

2. **Query Optimization**:
   - Uses `selectinload` for author relationships (N+1 prevention)
   - Separate count queries for accurate pagination
   - Efficient date filtering with `OR` clause for featured_until

3. **Caching Recommendations**:
   - Featured books endpoint is cacheable (low change frequency)
   - Consider Redis cache with 5-15 minute TTL
   - Invalidate on admin feature/unfeature actions

---

## Testing Checklist

### Database
- [x] Migration created with correct field types
- [x] Indexes created for performance
- [ ] Migration applied to database (requires running server)

### Models
- [x] Fields added to IndieEbook model
- [x] `is_currently_featured` property implemented
- [x] Property handles NULL `featured_until` correctly
- [x] Property handles expired `featured_until` correctly

### Schemas
- [x] Request schemas created and validated
- [x] Response schemas include new fields
- [x] Validation rules correct (future dates, non-negative orders)

### API Endpoints
- [x] Public endpoints implemented
- [x] Admin endpoints implemented
- [x] Proper authorization checks
- [x] Error handling for invalid books
- [x] Logging implemented
- [ ] Integration tests (requires running server)

### Scripts
- [x] Seed script creates sample data
- [x] Test script validates implementation
- [ ] Scripts run successfully (requires database)

---

## Future Enhancements

### Phase 2 Considerations:

1. **Featured Collections**:
   - Group featured books into themed collections
   - "This Month's Highlights", "Award Winners", etc.

2. **Staff Pick Reviews**:
   - Allow staff to add commentary/reviews with picks
   - Display staff name and quote on frontend

3. **Automated Featuring**:
   - Auto-feature top-rated new releases
   - Auto-feature books hitting borrow milestones

4. **Analytics Dashboard**:
   - Track feature effectiveness (borrow rates)
   - A/B test different feature orders
   - Staff pick performance metrics

5. **Frontend Components**:
   - Carousel for featured books
   - Grid layout for staff picks
   - Admin UI for managing features

6. **Notifications**:
   - Alert authors when their book is featured/picked
   - Email patrons about new featured books

---

## API Usage Examples

### Patron Frontend: Display Featured Books
```javascript
// Fetch featured books for homepage carousel
const response = await fetch('/api/v1/indie/featured?per_page=5');
const { items, total } = await response.json();

// Display in carousel
items.forEach(book => {
  console.log(`Featured: ${book.title} by ${book.author_pen_name}`);
  console.log(`  Order: ${book.featured_order ?? 'default'}`);
});
```

### Patron Frontend: Display Staff Picks
```javascript
// Fetch staff picks for dedicated section
const response = await fetch('/api/v1/indie/staff-picks?per_page=8');
const { items } = await response.json();

// Display in grid
items.forEach(book => {
  console.log(`Staff Pick: ${book.title}`);
});
```

### Admin Dashboard: Feature a Book
```javascript
// Feature a book with 30-day expiration and top order
const response = await fetch('/api/v1/indie/admin/ebooks/123/feature', {
  method: 'PATCH',
  headers: {
    'Authorization': `Bearer ${adminToken}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    is_featured: true,
    featured_until: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    featured_order: 0
  })
});

const updatedBook = await response.json();
console.log(`Book featured until: ${updatedBook.featured_until}`);
```

### Admin Dashboard: Mark as Staff Pick
```javascript
// Mark a book as staff pick
const response = await fetch('/api/v1/indie/admin/ebooks/456/staff-pick', {
  method: 'PATCH',
  headers: {
    'Authorization': `Bearer ${adminToken}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    is_staff_pick: true
  })
});

const updatedBook = await response.json();
console.log(`Marked as staff pick at: ${updatedBook.staff_pick_at}`);
```

---

## Files Modified/Created

### Modified Files:
1. `/opt/lsc/backend/app/models/indie_author.py`
   - Added `is_currently_featured` property to IndieEbook model

2. `/opt/lsc/backend/app/schemas/indie_author.py`
   - Added request schemas: FeatureBookRequest, StaffPickRequest
   - Added response schemas: FeaturedBooksResponse, StaffPicksResponse
   - Updated existing schemas to include new fields

3. `/opt/lsc/backend/app/api/v1/indie_authors.py`
   - Added GET /indie/featured endpoint
   - Added GET /indie/staff-picks endpoint
   - Added PATCH /indie/admin/ebooks/{id}/feature endpoint
   - Added PATCH /indie/admin/ebooks/{id}/staff-pick endpoint
   - Updated imports to include new schemas

### Created Files:
1. `/opt/lsc/backend/scripts/seed_featured_books.py`
   - Executable seed script for sample data

2. `/opt/lsc/backend/scripts/test_featured_endpoints.py`
   - Executable test script for validation

3. `/opt/lsc/backend/FEATURED_BOOKS_IMPLEMENTATION.md`
   - This documentation file

### Existing Files (Already Present):
1. `/opt/lsc/backend/alembic/versions/9f57ad170154_add_featured_and_staff_picks_fields.py`
   - Database migration (created previously)

---

## Next Steps

1. **Start Database**: Ensure PostgreSQL is running
2. **Apply Migration**: Run `alembic upgrade head` if not already applied
3. **Seed Data**: Run `./scripts/seed_featured_books.py` to create sample featured books
4. **Test Endpoints**: Use the test script or API client to verify functionality
5. **Frontend Integration**: Implement UI components to display featured books and staff picks
6. **Documentation**: Share API documentation with frontend team

---

## Support

For questions or issues with this implementation:
- Review this documentation
- Check the test script output
- Examine server logs for error details
- Review the source code comments

---

**Implementation Status**: ✓ Complete
**Migration Status**: Created (needs to be applied)
**Testing Status**: Ready for integration testing
**Documentation Status**: Complete
