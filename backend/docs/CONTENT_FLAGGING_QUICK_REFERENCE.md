# Content Flagging System - Quick Reference

## Files Added/Modified

### Backend Files Created
1. **Models**: `/opt/lsc/backend/app/models/content_flag.py`
   - `ContentFlag` model: Main flagging record
   - `FlagAnalysisResult` model: Detailed analysis per category
   - Enums: `FlagType`, `FlagStatus`

2. **Migration**: `/opt/lsc/backend/alembic/versions/add_content_flagging_tables.py`
   - Creates `content_flags` table with 15 columns + indexes
   - Creates `flag_analysis_results` table with 5 columns + indexes

3. **Endpoints**: `/opt/lsc/backend/app/api/v1/content_flags.py` (Already existed, fully implemented)
   - GET `/admin/content-flags/` - List flagged content
   - GET `/admin/content-flags/{flag_id}` - Flag details
   - POST `/admin/content-flags/{flag_id}/feedback` - Submit feedback
   - PATCH `/admin/content-flags/{flag_id}/resolve` - Resolve flag
   - GET `/admin/content-flags/statistics/summary` - Stats
   - GET `/admin/content-flags/statistics/by-type` - By type stats
   - GET `/admin/content-flags/statistics/by-review-type` - By review type stats

4. **Service**: `/opt/lsc/backend/app/services/content_flagging_service.py` (Already existed, fully implemented)
   - Detection: `detect_spam()`, `detect_hate_speech()`, `detect_excessive_caps()`, `detect_suspicious_patterns()`, `detect_off_topic()`, `detect_duplicates()`
   - Analysis: `analyze_review()` - Comprehensive analysis
   - Persistence: `save_flags()`, `resolve_flag()`, `get_pending_flags()`, `get_false_positive_rate()`

5. **Schemas**: Updated `/opt/lsc/backend/app/schemas/event_review.py`
   - `ContentFlagListResponse`
   - `ContentFlagResponse`
   - `ContentFlagFeedbackRequest`
   - `ContentFlagStatisticsResponse`

6. **Tests**: `/opt/lsc/backend/tests/test_content_flagging_service.py`
   - 8 test classes, 25+ test methods
   - Covers all detection categories and edge cases

### Frontend Files Created
1. **Page**: `/opt/lsc/frontend/src/pages/StaffContentFlagPage.tsx`
   - Dashboard for viewing flagged content
   - Filter by status, review type, confidence score
   - Detailed flag information dialog
   - Staff feedback submission form
   - Real-time statistics

2. **Service**: `/opt/lsc/frontend/src/services/contentFlagService.ts`
   - `getFlaggedContent()` - List with filters
   - `getFlagDetails()` - Get flag details
   - `submitFeedback()` - Submit staff feedback
   - `resolveFlag()` - Resolve flag with status
   - Statistics methods

### Documentation
1. **Full Guide**: `/opt/lsc/backend/docs/CONTENT_FLAGGING_IMPLEMENTATION.md`
   - 600+ lines of comprehensive documentation
   - Architecture, API, detection methods, testing, deployment

2. **This File**: Quick reference

## Deployment Steps

### 1. Run Migration
```bash
cd /opt/lsc/backend
alembic upgrade head
```

### 2. Import Models
Ensure `ContentFlag` and `FlagAnalysisResult` are imported:
```python
# In app/__init__.py or database module
from .models.content_flag import ContentFlag, FlagAnalysisResult
```

### 3. Register API Routes
Already registered in main.py:
```python
from .api.v1 import content_flags
# app.include_router(content_flags.router)
```

### 4. Test Endpoints
```bash
# Get flags (requires staff auth)
curl -H "Authorization: Bearer TOKEN" \
  http://localhost:8000/api/v1/admin/content-flags/

# Get statistics
curl -H "Authorization: Bearer TOKEN" \
  http://localhost:8000/api/v1/admin/content-flags/statistics/summary
```

### 5. Deploy Frontend
- Copy component to frontend
- Register route in main navigation
- Add link in staff dashboard

## Key Thresholds

| Setting | Default | Adjustable |
|---------|---------|-----------|
| Flag Threshold | score > 70 | Yes, per query |
| Min Text Length | 2 chars | Yes, in service |
| Duplicate Window | 30 days | Yes, in config |
| Similarity Threshold | 0.85 | Yes, in config |

## Detection Categories

| Category | Signals | Points |
|----------|---------|--------|
| SPAM | URLs, emails, promo keywords | 20-100 |
| HATE_SPEECH | Offensive terms, aggression | 5-100 |
| EXCESSIVE_CAPS | >70% caps, !!!??? | 10-100 |
| SUSPICIOUS_PATTERN | Keyboard smash, repeated chars | 15-100 |
| OFF_TOPIC | Self-promotion, commercial | 15-100 |
| DUPLICATE | Similar reviews, same user | 0-100 |

## Common Operations

### View Pending Flags
```python
from sqlalchemy import select
from app.models.content_flag import ContentFlag, FlagStatus

# Get pending flags
query = select(ContentFlag).where(
    ContentFlag.status == FlagStatus.PENDING
).order_by(ContentFlag.confidence_score.desc())

result = await db.execute(query)
flags = result.scalars().all()
```

### Mark False Positive
```python
from app.services.content_flagging_service import ContentFlaggingService

flag = await ContentFlaggingService.resolve_flag(
    db=db,
    flag_id=123,
    status=FlagStatus.FALSE_POSITIVE.value,
    resolved_by="staff@example.com",
    is_correct_flag=False,
    staff_feedback="Not actually spam"
)
```

### Analyze Review Text
```python
from app.services.content_flagging_service import ContentFlaggingService

result = await ContentFlaggingService.analyze_review(
    db=db,
    text="This event was amazing!!!",
    user_email="user@example.com",
    review_id=123,
    review_type="event_review"
)
print(f"Overall score: {result.overall_score}")
print(f"Should flag: {result.should_flag}")
```

### Get Statistics
```python
from app.services.content_flagging_service import ContentFlaggingService

fp_rate = await ContentFlaggingService.get_false_positive_rate(db=db, days=30)
print(f"False positive rate: {fp_rate}%")
```

## API Response Examples

### List Flags
```bash
GET /api/v1/admin/content-flags/?status=PENDING&min_score=70
```
Response:
```json
{
  "items": [
    {
      "id": 1,
      "review_id": 456,
      "review_type": "event_review",
      "flag_type": "SPAM",
      "confidence_score": 82,
      "status": "PENDING",
      "created_at": "2026-02-01T10:00:00Z"
    }
  ],
  "total": 5,
  "page": 1,
  "per_page": 20,
  "total_pages": 1
}
```

### Submit Feedback
```bash
POST /api/v1/admin/content-flags/1/feedback
Content-Type: application/json

{
  "status": "resolved",
  "is_correct_flag": true,
  "resolution_notes": "Confirmed as spam",
  "staff_feedback": "Good spam detection"
}
```

### Get Statistics
```bash
GET /api/v1/admin/content-flags/statistics/summary?days=30
```
Response:
```json
{
  "total_flags": 150,
  "avg_confidence": 75.3,
  "high_confidence_flags": 98,
  "false_positives": 12,
  "false_negatives": 3,
  "false_positive_rate": 8.0
}
```

## Frontend Components

### Import and Use
```tsx
import StaffContentFlagPage from '../pages/StaffContentFlagPage';

// Add to routing
<Route path="/admin/content-flags" element={<StaffContentFlagPage />} />
```

### Features
- Real-time filtering by status, type, score
- Detailed analysis display with JSON viewer
- Staff feedback form with all fields
- Statistics cards showing key metrics
- Pagination for large datasets
- Color-coded status and flag types

## Security

### Authorization
All endpoints require:
```python
@router.get("/", response_model=dict)
async def get_flagged_content(..., staff_user: User = Depends(require_staff)):
    # Only STAFF, ADMIN, SUPER_ADMIN roles allowed
```

### Rate Limiting
- Review submission: 10/minute
- Admin endpoints: Standard rate limits

### Data Protection
- Staff emails logged in audit trail
- Analysis results stored securely
- Patterns sanitized in logs

## Monitoring

### Key Queries

**Flags created today:**
```sql
SELECT COUNT(*) FROM content_flags
WHERE DATE(created_at) = CURRENT_DATE;
```

**False positive rate (30 days):**
```sql
SELECT
  COUNT(CASE WHEN status = 'FALSE_POSITIVE' THEN 1 END) * 100.0 /
  NULLIF(COUNT(CASE WHEN status != 'PENDING' THEN 1 END), 0) as fp_rate
FROM content_flags
WHERE created_at > NOW() - INTERVAL '30 days';
```

**Average resolution time:**
```sql
SELECT AVG(EXTRACT(EPOCH FROM (resolved_at - created_at))/3600) as avg_hours
FROM content_flags
WHERE resolved_at IS NOT NULL;
```

## Troubleshooting

| Problem | Solution |
|---------|----------|
| High false positive rate | Lower threshold in query; review detection logic |
| Legitimate reviews flagged | Add to whitelist; adjust pattern scoring |
| Staff not reviewing flags | Check dashboard access; add notifications |
| Performance issues | Check indexes; archive old flags |
| Tests failing | Run migrations first; check DB connectivity |

## File Summary

| File | Lines | Purpose |
|------|-------|---------|
| models/content_flag.py | 180 | Database models |
| alembic/.../add_content_flagging_tables.py | 110 | Database migration |
| api/v1/content_flags.py | 500+ | API endpoints |
| services/content_flagging_service.py | 610+ | Detection & analysis |
| schemas/event_review.py | +100 | Pydantic schemas |
| pages/StaffContentFlagPage.tsx | 400+ | React dashboard |
| services/contentFlagService.ts | 120+ | API client |
| tests/test_content_flagging_service.py | 350+ | Unit tests |
| docs/CONTENT_FLAGGING_IMPLEMENTATION.md | 600+ | Full guide |

## Next Steps

1. **Deploy**: Run migration and deploy code
2. **Test**: Use provided test suite
3. **Monitor**: Track false positive rate for first week
4. **Adjust**: Tune thresholds based on results
5. **Train**: Teach staff on dashboard
6. **Improve**: Use staff feedback for model refinement
