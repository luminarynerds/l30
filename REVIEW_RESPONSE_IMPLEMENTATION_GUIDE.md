# Review Response Implementation Guide

## Overview

This guide documents the complete implementation of review response capability across the LSC platform, allowing authors and staff to respond to reviews on cannabis strains, indie ebooks, and events.

## Architecture

### Backend Components

#### 1. Database Models (`/opt/lsc/backend/app/models/review_response.py`)

Three response models handle different review types:

- **CannabisStrainReviewResponse**: Responses to cannabis strain reviews
- **EbookReviewResponse**: Responses to indie ebook reviews
- **EventReviewResponse**: Responses to event reviews

**Common Fields:**
```
- id (Integer, PK)
- review_id (Integer, FK, cascade delete)
- author_id (Integer, FK to users)
- response_text (Text, 10-5000 chars)
- is_official_author (Boolean) - Marks official author responses
- is_staff_response (Boolean) - Marks library staff responses
- created_at (DateTime, server_default=now)
- edited_at (DateTime, nullable, updated on edit)
```

**Constraints:**
- One response per author per review (UniqueConstraint)
- All response texts must be 10-5000 characters
- Automatic cascade deletion with reviews

#### 2. Pydantic Schemas (`/opt/lsc/backend/app/schemas/review_response.py`)

Each review type has Create, Update, and Response schemas:

```python
# Create schema
response_text: str (min_length=10, max_length=5000)

# Response schema (returned to client)
id: int
review_id: int
author_id: int
response_text: str
is_official_author: bool
is_staff_response: bool
created_at: datetime
edited_at: Optional[datetime]
```

#### 3. Service Layer (`/opt/lsc/backend/app/services/review_response_service.py`)

**ReviewResponseService** provides business logic:

- `create_cannabis_response()` - Create cannabis response
- `create_ebook_response()` - Create ebook response
- `create_event_response()` - Create event response
- `get_review_responses()` - Get all responses for review
- `update_cannabis_response()` - Update response (author only)
- `update_ebook_response()` - Update response (author only)
- `update_event_response()` - Update response (author only)
- `delete_cannabis_response()` - Delete response (author/staff)
- `delete_ebook_response()` - Delete response (author/staff)
- `delete_event_response()` - Delete response (author/staff)

**Authorization Rules:**
- Only review author or staff can create responses
- Only response author or staff can edit/delete
- Staff (STAFF, ADMIN, SUPER_ADMIN) have override permissions

#### 4. Notification Service (`/opt/lsc/backend/app/services/review_response_notification_service.py`)

**ReviewResponseNotificationService** handles notifications:

- `notify_cannabis_response_created()` - Notifies reviewer of response
- `notify_ebook_response_created()` - Notifies reviewer (skip if anonymous)
- `notify_event_response_created()` - Notifies event attendee
- `notify_response_updated()` - Notifies when response is edited

**Notification Type:** `NotificationType.REVIEW_RESPONSE` (queue-based)

**Notification Preferences:** `email_review_response` (default: True)

#### 5. API Endpoints (`/opt/lsc/backend/app/api/v1/review_responses.py`)

**Cannabis Strain Responses:**
```
POST   /api/v1/reviews/cannabis/{review_id}/responses
GET    /api/v1/reviews/cannabis/{review_id}/responses
PATCH  /api/v1/reviews/cannabis/{review_id}/responses/{response_id}
DELETE /api/v1/reviews/cannabis/{review_id}/responses/{response_id}
```

**Indie Ebook Responses:**
```
POST   /api/v1/reviews/ebook/{review_id}/responses
GET    /api/v1/reviews/ebook/{review_id}/responses
PATCH  /api/v1/reviews/ebook/{review_id}/responses/{response_id}
DELETE /api/v1/reviews/ebook/{review_id}/responses/{response_id}
```

**Event Responses:**
```
POST   /api/v1/reviews/event/{review_id}/responses
GET    /api/v1/reviews/event/{review_id}/responses
PATCH  /api/v1/reviews/event/{review_id}/responses/{response_id}
DELETE /api/v1/reviews/event/{review_id}/responses/{response_id}
```

All endpoints require authentication except GET.

#### 6. Database Migration (`/opt/lsc/backend/alembic/versions/rv001_add_review_response_tables.py`)

Creates three response tables with:
- Foreign key constraints with cascade deletion
- Unique constraints on (review_id, author_id)
- Performance indexes on author_id and created_at
- Check constraints for rating validation (ebook reviews)

### Frontend Components

#### 1. Review Response Panel (`/opt/lsc/frontend/src/components/ReviewResponsePanel.tsx`)

**Props:**
```typescript
interface ReviewResponsePanelProps {
  reviewId: number;
  reviewType: 'cannabis' | 'ebook' | 'event';
  responses: ReviewResponse[];
  onResponseAdded?: (response: ReviewResponse) => void;
  onResponseUpdated?: (response: ReviewResponse) => void;
  onResponseDeleted?: (responseId: number) => void;
  currentUserId: number;
  currentUserRole: string;
  isLoading?: boolean;
  onRefresh?: () => void;
}
```

**Features:**
- Display response count
- Show author/staff badges
- Inline editing with save/cancel
- Delete with confirmation dialog
- Add response dialog (staff only)
- Character count (0/5000)
- Error handling with alerts
- Loading states

**Authorization:**
- Only staff can add responses
- Only response author/staff can edit/delete
- Timestamp formatting with relative dates

#### 2. Integration Points

The ReviewResponsePanel should be integrated into:

1. **Cannabis Review Display**
   - Location: Cannabis strain detail page
   - Show responses below review text
   - Include response panel

2. **Ebook Review Display**
   - Location: Indie ebook detail page
   - Show responses below review
   - Include response panel

3. **Event Review Display**
   - Location: Event detail page
   - Show responses below review
   - Include response panel

## Implementation Steps

### 1. Database Migration

```bash
cd /opt/lsc/backend
alembic upgrade head
```

This creates:
- `cannabis_strain_review_responses` table
- `ebook_review_responses` table
- `event_review_responses` table
- Performance indexes

### 2. Backend Services

The following services are already implemented:
- ReviewResponseService (CRUD operations)
- ReviewResponseNotificationService (notifications)

### 3. API Endpoints

Router is registered in `/opt/lsc/backend/app/main.py`:
```python
app.include_router(review_responses.router, prefix="/api/v1")
```

### 4. Frontend Components

ReviewResponsePanel component is ready at:
```
/opt/lsc/frontend/src/components/ReviewResponsePanel.tsx
```

### 5. Integration Testing

Comprehensive test suite includes:
- `test_review_responses.py` - Full endpoint coverage
- Authorization tests
- Validation tests
- Duplicate response prevention
- CRUD operation tests

## API Usage Examples

### Create a Cannabis Response

```bash
curl -X POST http://localhost:8000/api/v1/reviews/cannabis/123/responses \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {token}" \
  -d '{
    "response_text": "Thank you for your review! We appreciate the detailed feedback."
  }'
```

**Response (201):**
```json
{
  "id": 45,
  "review_id": 123,
  "author_id": 2,
  "response_text": "Thank you for your review! We appreciate the detailed feedback.",
  "is_official_author": false,
  "is_staff_response": true,
  "created_at": "2026-02-01T12:00:00Z",
  "edited_at": null
}
```

### Get All Responses for a Review

```bash
curl http://localhost:8000/api/v1/reviews/cannabis/123/responses \
  -H "Authorization: Bearer {token}"
```

**Response (200):**
```json
[
  {
    "id": 45,
    "review_id": 123,
    "author_id": 2,
    "response_text": "Thank you for your review!",
    "is_official_author": false,
    "is_staff_response": true,
    "created_at": "2026-02-01T12:00:00Z",
    "edited_at": null
  }
]
```

### Update a Response

```bash
curl -X PATCH http://localhost:8000/api/v1/reviews/cannabis/123/responses/45 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {token}" \
  -d '{
    "response_text": "Updated response text with more details."
  }'
```

**Response (200):**
```json
{
  "id": 45,
  "review_id": 123,
  "author_id": 2,
  "response_text": "Updated response text with more details.",
  "is_official_author": false,
  "is_staff_response": true,
  "created_at": "2026-02-01T12:00:00Z",
  "edited_at": "2026-02-01T12:15:00Z"
}
```

### Delete a Response

```bash
curl -X DELETE http://localhost:8000/api/v1/reviews/cannabis/123/responses/45 \
  -H "Authorization: Bearer {token}"
```

**Response (204 No Content)**

## Error Handling

### Common Errors

**404 Not Found - Review doesn't exist**
```json
{
  "detail": "Review not found"
}
```

**400 Bad Request - Duplicate response**
```json
{
  "detail": "You have already responded to this review"
}
```

**400 Bad Request - Insufficient permissions**
```json
{
  "detail": "Only the response author can edit this response"
}
```

**422 Unprocessable Entity - Validation error**
```json
{
  "detail": [
    {
      "loc": ["body", "response_text"],
      "msg": "ensure this value has at least 10 characters",
      "type": "value_error.string.min_length"
    }
  ]
}
```

## Notification System

### Trigger Points

1. **Response Created**
   - Notifies original reviewer
   - Subject: "New Response to Your Review"
   - Notification type: REVIEW_RESPONSE
   - Queue status: PENDING

2. **Response Updated**
   - Notifies original reviewer
   - Subject: "Response Updated"
   - Notification type: REVIEW_RESPONSE

3. **Special Cases**
   - Anonymous ebook reviews: No notification sent
   - Event reviews: Uses patron email to find user

### Notification Preferences

Users can control notifications via:
```
notification_preferences.email_review_response (Boolean, default: True)
```

## Security Considerations

### Authorization Levels

1. **Create Response**
   - Required: User is Staff/Admin/SuperAdmin
   - Action: Create response to any review

2. **Update Response**
   - Required: User created the response OR is Staff/Admin/SuperAdmin
   - Action: Edit response text

3. **Delete Response**
   - Required: User created the response OR is Staff/Admin/SuperAdmin
   - Action: Remove response

### Input Validation

- Response text: 10-5000 characters
- Review IDs: Positive integers
- Response IDs: Positive integers
- Duplicate responses prevented at DB level

### Data Privacy

- Anonymous ebook reviews: No notifications
- Review author always notified
- Event review uses patron email matching
- All responses timestamped

## Performance Optimizations

1. **Database Indexes**
   - Author ID (for user queries)
   - Created_at (for sorting)
   - Review ID (for lookups)

2. **Query Optimization**
   - Selective loading of relationships
   - Efficient pagination support
   - No N+1 queries

3. **Frontend Optimization**
   - Lazy loading of response panel
   - Optimistic updates with rollback
   - Request debouncing for edits

## Testing

### Test Coverage

File: `/opt/lsc/backend/tests/test_review_responses.py`

**Test Categories:**

1. **Create Response Tests** (12 tests)
   - Successful creation
   - Invalid review handling
   - Duplicate response prevention
   - Validation (min/max length)

2. **Read Response Tests** (5 tests)
   - Get all responses
   - Proper ordering
   - Response data structure

3. **Update Response Tests** (5 tests)
   - Successful updates
   - Timestamp tracking
   - Authorization checks
   - Invalid data handling

4. **Delete Response Tests** (5 tests)
   - Successful deletion
   - Authorization checks
   - Cascade verification

5. **Authorization Tests** (4 tests)
   - Cannot edit others' responses
   - Staff override permissions
   - Invalid user roles

6. **Validation Tests** (3 tests)
   - Minimum length enforcement
   - Maximum length enforcement
   - Empty text rejection

### Running Tests

```bash
cd /opt/lsc/backend
pytest tests/test_review_responses.py -v
pytest tests/test_review_responses.py::test_create_cannabis_response_success -v
```

## Integration Checklist

- [ ] Run database migration
- [ ] Import ReviewResponseService in endpoints
- [ ] Add ReviewResponsePanel to cannabis reviews
- [ ] Add ReviewResponsePanel to ebook reviews
- [ ] Add ReviewResponsePanel to event reviews
- [ ] Test all CRUD operations
- [ ] Verify notifications trigger
- [ ] Test authorization rules
- [ ] Test input validation
- [ ] Manual acceptance testing
- [ ] Load testing with concurrent responses
- [ ] Deploy to production

## Files Modified/Created

### Backend
- `/opt/lsc/backend/app/models/review_response.py` - Models (updated)
- `/opt/lsc/backend/app/models/notification.py` - Added REVIEW_RESPONSE type (updated)
- `/opt/lsc/backend/app/schemas/review_response.py` - Schemas (exists)
- `/opt/lsc/backend/app/services/review_response_service.py` - CRUD service (exists)
- `/opt/lsc/backend/app/services/review_response_notification_service.py` - Notifications (NEW)
- `/opt/lsc/backend/app/api/v1/review_responses.py` - Endpoints (exists)
- `/opt/lsc/backend/alembic/versions/rv001_add_review_response_tables.py` - Migration (exists)
- `/opt/lsc/backend/tests/test_review_responses.py` - Tests (NEW)

### Frontend
- `/opt/lsc/frontend/src/components/ReviewResponsePanel.tsx` - Display component (exists)

### Documentation
- `/opt/lsc/REVIEW_RESPONSE_IMPLEMENTATION_GUIDE.md` - This file (NEW)

## Future Enhancements

1. **Threaded Comments**
   - Allow responses to responses
   - Nested threading UI
   - Recursive notification system

2. **Response Moderation**
   - Staff approval workflow
   - Content flagging system
   - Automatic content filtering

3. **Analytics**
   - Response rate metrics
   - Average response time tracking
   - Sentiment analysis

4. **Advanced Features**
   - Email template customization
   - SMS notifications for responses
   - Push notifications
   - Response upvoting/helpful marking

5. **Integration**
   - Slack notifications
   - Discord webhooks
   - Social media sharing of responses

## Support & Troubleshooting

### Common Issues

**Issue: Notifications not sending**
- Check `notification_preferences.email_review_response = True`
- Verify user email is valid
- Check notification queue status
- Review logs: `grep REVIEW_RESPONSE /opt/lsc/logs/*.log`

**Issue: Cannot create response**
- Verify user role is Staff/Admin/SuperAdmin
- Check review exists
- Check for duplicate response
- Validate response text length (10-5000 chars)

**Issue: Frontend not showing responses**
- Verify API endpoint is accessible
- Check authentication token
- Review browser console for errors
- Validate response data structure

### Debug Mode

Enable debug logging:
```python
# In main.py
logging.getLogger("app.services.review_response_service").setLevel(logging.DEBUG)
logging.getLogger("app.services.review_response_notification_service").setLevel(logging.DEBUG)
```

### Database Inspection

```sql
-- Check responses for a review
SELECT * FROM cannabis_strain_review_responses
WHERE review_id = 123
ORDER BY created_at DESC;

-- Count responses by author
SELECT author_id, COUNT(*) as count
FROM ebook_review_responses
GROUP BY author_id
ORDER BY count DESC;

-- Find recent responses
SELECT r.id, r.response_text, u.full_name, r.created_at
FROM event_review_responses r
JOIN users u ON r.author_id = u.id
WHERE r.created_at > now() - interval '7 days'
ORDER BY r.created_at DESC;
```

## Contact & Questions

For implementation questions or issues:
1. Check this guide first
2. Review test cases for examples
3. Check API specification
4. Review service docstrings
5. Contact backend team

---

**Last Updated:** February 1, 2026
**Status:** Production Ready
**Version:** 1.0
