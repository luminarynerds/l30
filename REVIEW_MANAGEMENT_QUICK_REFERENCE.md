# Review Management - Quick Reference

## API Endpoints Summary

### Cannabis Strain Reviews

#### Delete Review
```
DELETE /api/v1/cannabis/reviews/{review_id}
Authorization: Review author OR staff
Content-Type: application/json

{
  "reason": "Optional deletion reason"
}

Response: 204 No Content
```

---

### Indie Ebook Reviews

#### Delete Review
```
DELETE /api/v1/indie/borrows/{borrow_id}/review
Authorization: Author (within 24h) OR staff (anytime)
Content-Type: application/json

{
  "reason": "Optional deletion reason"
}

Response: 204 No Content
```

#### Restore Review (Staff Only)
```
POST /api/v1/indie/borrows/{borrow_id}/review/restore
Authorization: Staff only
Content-Type: application/json

{
  "restore_reason": "Optional restoration reason"
}

Response: 200 OK
{
  "message": "Review restored successfully",
  "borrow_id": 123
}
```

---

### Moderation Dashboard (Staff Only)

#### Get Deleted Reviews
```
GET /staff/moderation/deleted-reviews
  ?review_type=cannabis&days=30&page=1&per_page=50
Authorization: Staff only

Response: 200 OK
{
  "total": 42,
  "deleted_reviews": [...]
}
```

#### Get Deletion Statistics
```
GET /staff/moderation/deletion-stats
Authorization: Staff only

Response: 200 OK
{
  "total_cannabis_deleted": 42,
  "total_indie_deleted": 15,
  "cannabis_deleted_7d": 3,
  "indie_deleted_7d": 1,
  "cannabis_deleted_30d": 12,
  "indie_deleted_30d": 5,
  "top_deletion_reasons": [...]
}
```

---

## Database Models

### Cannabis Strain Reviews (strain_reviews table)

**New Columns:**
```sql
edited_at              -- When last edited
edited_by_id          -- FK to users.id
edit_count            -- Total number of edits
is_deleted            -- Soft delete flag
deleted_at            -- When deleted
deleted_by_id         -- FK to users.id
deletion_reason       -- Why deleted
```

**New Table: strain_review_edit_history**
```sql
id                    -- Primary key
review_id             -- FK to strain_reviews.id
title_before/after    -- Title changes
review_text_before/after -- Content changes
rating_before/after   -- Rating changes
[...other fields]     -- All review fields tracked
edited_by_id          -- FK to users.id
edit_reason           -- Why edited
created_at            -- Timestamp
```

### Indie Ebook Reviews (indie_ebook_borrows table)

**New Columns:**
```sql
review_text              -- Review comments
review_created_at        -- When review posted
is_review_deleted        -- Soft delete flag
review_deleted_at        -- When deleted
review_deleted_by_id     -- FK to users.id
deletion_reason          -- Why deleted
```

---

## Authorization Rules

### Cannabis Reviews
| Action | Author | Staff |
|--------|--------|-------|
| Delete own review | YES | YES |
| Delete others' review | NO | YES |
| View edit history | YES | YES |
| Restore deleted | NO | NO |

### Indie Ebook Reviews
| Action | Author (24h window) | Staff |
|--------|------------------|-------|
| Delete own review | YES | YES |
| Delete after 24h | NO | YES |
| Delete others' review | NO | YES |
| Restore deleted | NO | YES |

---

## Common Query Patterns

### Get non-deleted cannabis reviews
```python
from sqlalchemy import select
from models import StrainReview

query = select(StrainReview).where(StrainReview.is_deleted == False)
```

### Get deletion history for a review
```python
from sqlalchemy import select
from models import StrainReviewEditHistory

query = select(StrainReviewEditHistory)\
  .where(StrainReviewEditHistory.review_id == review_id)\
  .order_by(StrainReviewEditHistory.created_at.desc())
```

### Get deleted reviews by user
```python
from sqlalchemy import select
from models import StrainReview

query = select(StrainReview)\
  .where(
    StrainReview.is_deleted == True,
    StrainReview.user_id == user_id
  )
```

### Check if can delete indie review
```python
borrow = await db.get(IndieEbookBorrow, borrow_id)
can_delete = borrow.can_delete_review(current_user.id, current_user.role)
```

---

## Error Responses

### Delete Review - Authorization Error
```json
{
  "detail": "Not authorized to delete this review"
}
```
Status: 403 Forbidden

### Delete Indie Review - Time Window Expired
```json
{
  "detail": "Reviews can only be deleted within 24 hours of posting"
}
```
Status: 403 Forbidden

### Delete Non-Existent Review
```json
{
  "detail": "Review not found"
}
```
Status: 404 Not Found

### Restore Non-Deleted Review
```json
{
  "detail": "Review is not deleted"
}
```
Status: 400 Bad Request

---

## Feature Highlights

### Cannabis Reviews
- **Edit Tracking:** Full before/after snapshots of every edit
- **Soft Delete:** All deleted content preserved for moderation
- **Audit Trail:** Complete user attribution for all changes
- **No Time Limits:** Authors can delete anytime

### Indie Ebook Reviews
- **24-Hour Delete Window:** Authors get a grace period
- **Staff Override:** Staff can always delete/restore
- **Reason Tracking:** Categorize deletions for analysis
- **Reversible:** Staff can restore accidentally deleted reviews

### Moderation
- **Deletion Dashboard:** Track all deletions across system
- **Reason Analytics:** Top deletion reasons identified
- **Filtering:** By type (cannabis/indie) and date range
- **Pagination:** Handle large deletion volumes efficiently

---

## Database Migrations

### Migration 1: Cannabis Review Edit Tracking
File: `add_cannabis_review_edit_tracking.py`
- Adds 7 columns to `strain_reviews`
- Creates `strain_review_edit_history` table
- Creates 2 indexes
- Bidirectional (upgrade/downgrade)

### Migration 2: Indie Review Soft Delete
File: `add_indie_review_soft_delete.py`
- Adds 6 columns to `indie_ebook_borrows`
- Creates 1 index
- Bidirectional (upgrade/downgrade)

**How to run:**
```bash
alembic upgrade head
```

**How to rollback:**
```bash
alembic downgrade -1
```

---

## Files Modified

### Models (2 files)
- `/opt/lsc/backend/app/models/cannabis_strain.py` - StrainReview, StrainReviewEditHistory
- `/opt/lsc/backend/app/models/indie_author.py` - IndieEbookBorrow

### Schemas (2 files)
- `/opt/lsc/backend/app/schemas/cannabis_strain.py` - ReviewDeleteRequest, ReviewEditHistoryItem, StrainReviewResponseWithEdits
- `/opt/lsc/backend/app/schemas/indie_author.py` - ReviewDeleteRequest, ReviewRestoreRequest, BorrowReviewResponse

### API Routes (3 files)
- `/opt/lsc/backend/app/api/v1/cannabis_strains.py` - DELETE /reviews/{review_id}
- `/opt/lsc/backend/app/api/v1/indie_lending.py` - DELETE/restore endpoints
- `/opt/lsc/backend/app/api/v1/staff_dashboard.py` - Moderation endpoints

### Migrations (2 files)
- `/opt/lsc/backend/alembic/versions/add_cannabis_review_edit_tracking.py`
- `/opt/lsc/backend/alembic/versions/add_indie_review_soft_delete.py`

---

## Testing Checklist

- [ ] Can delete own cannabis review as author
- [ ] Staff can delete any cannabis review
- [ ] Non-author/non-staff gets 403 on delete
- [ ] Deletion reason captured correctly
- [ ] Edit history records created for edits
- [ ] Can delete indie review within 24 hours as author
- [ ] Cannot delete indie review after 24 hours as author
- [ ] Staff can always delete indie reviews
- [ ] Staff can restore deleted indie reviews
- [ ] Deleted reviews appear in moderation dashboard
- [ ] Deletion stats calculated correctly
- [ ] Filtering by review type works
- [ ] Pagination works on moderation endpoints

---

## Performance Notes

- Indexes on `is_deleted` flags for fast filtering
- Indexes on foreign keys for user lookups
- Always filter out deleted reviews in user queries
- Moderation endpoints paginated to prevent large result sets
- Edit history table indexed for quick retrieval

---

## Security Notes

- All authorization checks server-side
- Time-based constraints use server time (UTC)
- Soft deletes never lose data
- All deletions audited with user ID and timestamp
- Deletion reasons stored for pattern analysis

---

## Future Enhancements

- Frontend "Edited" indicator on cannabis reviews
- View full edit history UI
- Bulk moderation actions
- Automated detection of deletion patterns
- Author appeal process
- Deletion reason categorization and trending
