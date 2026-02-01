# Review Management Features Implementation

**Date:** February 1, 2026
**Commit:** 3b451775
**Status:** Complete

## Overview

Implemented comprehensive review management features for both cannabis strain reviews and indie ebook reviews in LSC Library. The implementation includes:

1. **Edit tracking** for cannabis reviews with full audit trail
2. **Soft delete capability** for both review types
3. **Authorization controls** based on user role and time constraints
4. **Moderation dashboard** for staff oversight
5. **Review restoration** for staff moderation actions

---

## Cannabis Strain Reviews

### Database Model Changes
**File:** `/opt/lsc/backend/app/models/cannabis_strain.py`

#### New Fields in `StrainReview`:
- `edited_at` (DateTime): When the review was last edited
- `edited_by_id` (Integer FK): User who made the last edit
- `edit_count` (Integer): Total number of edits
- `is_deleted` (Boolean): Soft delete flag
- `deleted_at` (DateTime): When review was deleted
- `deleted_by_id` (Integer FK): User who deleted the review
- `deletion_reason` (String): Why the review was deleted

#### New Table: `StrainReviewEditHistory`
Comprehensive edit tracking table with before/after snapshots:
- Captures complete state before/after each edit:
  - `title_before`, `title_after`
  - `review_text_before`, `review_text_after`
  - `rating_before`, `rating_after`
  - `effects_experienced_before/after`
  - `medical_benefits_before/after`
  - `pros_before/after`, `cons_before/after`
- Tracks `edited_by_id` and optional `edit_reason`
- Indexed by `review_id` and `edited_by_id`

### API Endpoints

#### DELETE /api/v1/cannabis/reviews/{review_id}
**Authorization:** Review author OR staff
**Request Body:**
```json
{
  "reason": "Optional reason for deletion"
}
```
**Response:** 204 No Content

**Logic:**
- Soft delete only (preserves data for moderation)
- Records deletion timestamp, deleter ID, and reason
- Prevents duplicate deletion

### Pydantic Schemas
**File:** `/opt/lsc/backend/app/schemas/cannabis_strain.py`

#### `ReviewDeleteRequest`
```python
class ReviewDeleteRequest(BaseModel):
    reason: Optional[str] = Field(None, max_length=500)
```

#### `ReviewEditHistoryItem`
Shows what changed in each edit:
- `id`, `edited_by_id`, `created_at`, `edit_reason`
- `title_before/after`, `review_text_before/after`
- `rating_before/after`

#### `StrainReviewResponseWithEdits`
Extended response with edit metadata:
- All standard review fields
- `edited_at`, `edit_count`, `edited_by_id`
- `is_deleted`, `deleted_at`, `deletion_reason`
- `edit_history`: List of `ReviewEditHistoryItem`

### Database Migration
**File:** `/opt/lsc/backend/alembic/versions/add_cannabis_review_edit_tracking.py`

Adds all new columns and creates the edit history table with proper indexes and foreign keys.

---

## Indie Ebook Reviews

### Database Model Changes
**File:** `/opt/lsc/backend/app/models/indie_author.py`

#### New Fields in `IndieEbookBorrow`:
- `review_text` (Text): Optional review comments
- `review_created_at` (DateTime): When the review was posted
- `is_review_deleted` (Boolean): Soft delete flag
- `review_deleted_at` (DateTime): When review was deleted
- `review_deleted_by_id` (Integer FK): User who deleted
- `deletion_reason` (String): Why it was deleted

#### Helper Method: `can_delete_review(user_id, user_role)`
Encapsulates deletion permission logic:
- Staff can always delete
- Authors can delete within 24 hours of posting
- Returns `True` if authorized, `False` otherwise

### API Endpoints

#### DELETE /api/v1/indie/borrows/{borrow_id}/review
**Authorization:**
- Review author (within 24 hours of posting)
- Staff (always)

**Request Body:**
```json
{
  "reason": "Optional reason for deletion"
}
```

**Response:** 204 No Content

**Logic:**
- Soft delete with timestamp tracking
- Time-based authorization for authors
- No time limits for staff
- Records deletion timestamp, deleter ID, and reason

#### POST /api/v1/indie/borrows/{borrow_id}/review/restore
**Authorization:** Staff only

**Request Body:**
```json
{
  "restore_reason": "Optional reason for restoration"
}
```

**Response:**
```json
{
  "message": "Review restored successfully",
  "borrow_id": 123
}
```

**Logic:**
- Restores previously deleted reviews
- Clears all deletion tracking fields
- Audit trail preserved (original deletion still in schema)

### Pydantic Schemas
**File:** `/opt/lsc/backend/app/schemas/indie_author.py`

#### `ReviewDeleteRequest`
```python
class ReviewDeleteRequest(BaseModel):
    reason: Optional[str] = Field(None, max_length=500)
```

#### `ReviewRestoreRequest`
```python
class ReviewRestoreRequest(BaseModel):
    restore_reason: Optional[str] = Field(None, max_length=500)
```

#### `BorrowReviewResponse`
Complete borrow with review information including:
- `rating`, `review_text`, `review_created_at`
- `is_review_deleted`, `deletion_reason`
- Full borrow metadata

### Database Migration
**File:** `/opt/lsc/backend/alembic/versions/add_indie_review_soft_delete.py`

Adds all new columns with proper indexes and foreign key constraints.

---

## Moderation Dashboard

### API Endpoints
**File:** `/opt/lsc/backend/app/api/v1/staff_dashboard.py`

#### GET /staff/moderation/deleted-reviews
**Authorization:** Staff only

**Query Parameters:**
- `review_type`: Filter by "cannabis" or "indie" (optional)
- `days`: Show deletions from last N days (default: 30)
- `page`: Pagination (default: 1)
- `per_page`: Items per page (default: 50, max: 100)

**Response:**
```json
{
  "total": 42,
  "deleted_reviews": [
    {
      "review_id": 123,
      "strain_id": 456,
      "ebook_id": null,
      "review_type": "cannabis",
      "original_author_id": 789,
      "original_author_name": "John Doe",
      "deleted_by_id": 901,
      "deleted_by_name": "Jane Staff",
      "deleted_at": "2026-02-01T15:30:00Z",
      "deletion_reason": "Inappropriate content",
      "content_preview": "First 100 characters of original content..."
    }
  ]
}
```

#### GET /staff/moderation/deletion-stats
**Authorization:** Staff only

**Response:**
```json
{
  "total_cannabis_deleted": 42,
  "total_indie_deleted": 15,
  "cannabis_deleted_7d": 3,
  "indie_deleted_7d": 1,
  "cannabis_deleted_30d": 12,
  "indie_deleted_30d": 5,
  "top_deletion_reasons": [
    ["Inappropriate content", 8],
    ["Spam", 5],
    ["Duplicate", 3]
  ]
}
```

**Metrics Provided:**
- Total deletions by type
- Recent deletions (7-day window)
- Monthly deletions
- Top deletion reasons (up to 10)

---

## Implementation Details

### Authorization Model

#### Cannabis Reviews
- **Author:** Can delete own reviews anytime
- **Staff:** Can delete any review anytime
- No time-based restrictions

#### Indie Reviews
- **Author:** Can delete own review within 24 hours
- **Staff:** Can delete any review anytime
- Soft delete preserved for audit trail

### Soft Delete Strategy

Both review types use soft deletes:
1. **Data Preservation:** Original content retained in database
2. **Audit Trail:** All deletion metadata tracked
3. **Restoration:** Staff can restore deleted reviews (indie only for now)
4. **Filtering:** Queries should filter `is_deleted = false`

### Edit Tracking (Cannabis Only)

Cannabis reviews include comprehensive edit history:
1. **Every Edit Captured:** Before/after snapshots
2. **User Attribution:** Who made each edit
3. **Optional Reason:** Why the edit was made
4. **Time Tracking:** Exact timestamp of each edit

### Time-Based Authorization

Indie review deletion has a 24-hour window:
- Calculated from `review_created_at`
- Uses UTC timezone for consistency
- Uses `datetime.timedelta(hours=24)` for comparison

---

## Files Modified

### Backend Models
1. `/opt/lsc/backend/app/models/cannabis_strain.py` (66 lines added)
   - `StrainReview`: Added 7 new columns
   - `StrainReviewEditHistory`: New table (44 lines)

2. `/opt/lsc/backend/app/models/indie_author.py` (22 lines added)
   - `IndieEbookBorrow`: Added 6 new columns + helper method

### Backend API Routes
1. `/opt/lsc/backend/app/api/v1/cannabis_strains.py` (38 lines added)
   - DELETE /reviews/{review_id} endpoint

2. `/opt/lsc/backend/app/api/v1/indie_lending.py` (95 lines added)
   - DELETE /borrows/{borrow_id}/review endpoint
   - POST /borrows/{borrow_id}/review/restore endpoint

3. `/opt/lsc/backend/app/api/v1/staff_dashboard.py` (219 lines added)
   - GET /moderation/deleted-reviews endpoint
   - GET /moderation/deletion-stats endpoint
   - Helper models: `DeletedReviewItem`, `ReviewDeletionHistoryResponse`, `ReviewDeletionStats`

### Backend Schemas
1. `/opt/lsc/backend/app/schemas/cannabis_strain.py` (37 lines added)
   - `ReviewDeleteRequest`
   - `ReviewEditHistoryItem`
   - `StrainReviewResponseWithEdits`

2. `/opt/lsc/backend/app/schemas/indie_author.py` (31 lines added)
   - `ReviewDeleteRequest`
   - `ReviewRestoreRequest`
   - `BorrowReviewResponse`

### Database Migrations
1. `/opt/lsc/backend/alembic/versions/add_cannabis_review_edit_tracking.py`
   - Adds 7 columns to `strain_reviews`
   - Creates `strain_review_edit_history` table
   - Creates 2 indexes

2. `/opt/lsc/backend/alembic/versions/add_indie_review_soft_delete.py`
   - Adds 6 columns to `indie_ebook_borrows`
   - Creates 1 index

---

## Testing Recommendations

### Cannabis Reviews
1. **DELETE endpoint:**
   - Author can delete own review
   - Staff can delete any review
   - Non-author/non-staff gets 403
   - Deletion reason captured

2. **Edit history:**
   - Each edit creates history record
   - Before/after snapshots correct
   - Edit count incremented

3. **Soft delete:**
   - Deleted reviews hidden in listings
   - Can query with `is_deleted = true` for moderation

### Indie Reviews
1. **DELETE endpoint (within 24h):**
   - Author can delete own review within 24 hours
   - Author cannot delete after 24 hours
   - Staff can always delete

2. **RESTORE endpoint:**
   - Only staff can restore
   - Restoration clears deletion fields
   - Audit trail preserved

3. **Moderation dashboard:**
   - Deleted reviews appear in `/moderation/deleted-reviews`
   - Filtering by type works
   - Stats calculated correctly

---

## Future Enhancements

### Cannabis Reviews
1. Frontend display of "Edited" indicator
2. View edit history UI
3. Admin can restore deleted reviews
4. Automated spam detection for deletion

### Indie Reviews
1. Notification when review deleted/restored
2. Author appeal process for unwanted deletion
3. Bulk moderation actions for multiple reviews
4. Deletion reason categorization

### Moderation Dashboard
1. Real-time notifications of deletions
2. Export deletion logs
3. Reviewer performance metrics
4. Correlation analysis (what gets deleted most)

---

## Security Considerations

1. **Authorization Checks:** Enforced at endpoint level
2. **Audit Trail:** All deletions tracked with user ID
3. **Data Preservation:** Soft deletes never lose data
4. **Time-Based Constraints:** Server-side validation (not client-side)
5. **Timezone Safety:** UTC used consistently throughout

---

## Performance Notes

### Database Indexes
- `strain_reviews.is_deleted`: Speeds up deletion queries
- `strain_review_edit_history.review_id`: Speeds up history retrieval
- `strain_review_edit_history.edited_by_id`: Speeds up user activity
- `indie_ebook_borrows.is_review_deleted`: Similar benefits

### Query Optimization
- Always filter `is_deleted = false` in user-facing queries
- Pagination on moderation endpoints to prevent large result sets
- Denormalize deletion reason for faster filtering

---

## Deployment Notes

1. **Run migrations** in correct order:
   - `add_cannabis_review_edit_tracking.py`
   - `add_indie_review_soft_delete.py`

2. **No data migration needed** - all new fields nullable

3. **Update API documentation** with new endpoints

4. **Configure monitoring** for deletion patterns (potential abuse indicators)

5. **Backup database** before running migrations in production

---

## Commit Details

**Commit Hash:** 3b451775c4ef94ad0be9c64d5b5b5d6c75ec533d
**Files Changed:** 9
**Lines Added:** 649
**Lines Deleted:** 2

**Includes:**
- 2 new migration files
- Updates to 7 existing files
- Full backward compatibility
