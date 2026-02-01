# Review Response Feature - Quick Start Guide

## What Was Implemented

A complete review response system allowing authors, ebook creators, and library staff to respond to user reviews across three domains:

1. **Cannabis Strain Reviews** - Strain creators and staff can respond to strain reviews
2. **Indie Ebook Reviews** - Authors and staff can respond to reader reviews
3. **Event Reviews** - Event organizers and staff can respond to attendee feedback

## Quick Integration

### 1. Run Database Migration

```bash
cd /opt/lsc
alembic upgrade rv001_add_review_response_tables
```

### 2. Use the Frontend Component

Add `ReviewResponsePanel` to any review display component:

```tsx
import ReviewResponsePanel from './components/ReviewResponsePanel';

// In your review detail component:
<ReviewResponsePanel
  reviewId={review.id}
  reviewType="cannabis" // or "ebook" or "event"
  responses={responses}
  currentUserId={user.id}
  currentUserRole={user.role}
  onRefresh={fetchResponses}
/>
```

### 3. API Endpoints Available

**Cannabis Strains**:
```
POST   /api/v1/reviews/cannabis/{review_id}/responses
GET    /api/v1/reviews/cannabis/{review_id}/responses
PATCH  /api/v1/reviews/cannabis/{review_id}/responses/{response_id}
DELETE /api/v1/reviews/cannabis/{review_id}/responses/{response_id}
```

**Indie Ebooks**:
```
POST   /api/v1/reviews/ebook/{ebook_id}/reviews
GET    /api/v1/reviews/ebook/{ebook_id}/reviews
POST   /api/v1/reviews/ebook/{review_id}/responses
PATCH  /api/v1/reviews/ebook/{review_id}/responses/{response_id}
DELETE /api/v1/reviews/ebook/{review_id}/responses/{response_id}
```

**Events**:
```
POST   /api/v1/reviews/event/{review_id}/responses
GET    /api/v1/reviews/event/{review_id}/responses
PATCH  /api/v1/reviews/event/{review_id}/responses/{response_id}
DELETE /api/v1/reviews/event/{review_id}/responses/{response_id}
```

## File Structure

### Backend (Python/FastAPI)
```
backend/
├── app/
│   ├── models/
│   │   ├── review_response.py          (Models)
│   │   ├── cannabis_strain.py          (Modified - added relationships)
│   │   └── event_review.py             (Modified - added relationships)
│   ├── schemas/
│   │   └── review_response.py          (Pydantic schemas)
│   ├── services/
│   │   └── review_response_service.py  (Business logic)
│   └── api/v1/
│       ├── review_responses.py         (API endpoints)
│       └── __init__.py                 (Modified - added import)
├── alembic/versions/
│   └── rv001_add_review_response_tables.py  (Database migration)
└── main.py                             (Modified - registered router)
```

### Frontend (React/TypeScript)
```
frontend/src/
└── components/
    └── ReviewResponsePanel.tsx         (React component)
```

## Database Schema

### Tables Created
- `cannabis_strain_review_responses` - Cannabis strain review responses
- `ebook_review_responses` - Ebook review responses
- `event_review_responses` - Event review responses
- `ebook_reviews` - Ebook reviews (patron ratings/reviews)

### Key Fields
```
id                  INT PRIMARY KEY
review_id          INT (Foreign key to review)
author_id          INT (Foreign key to users)
response_text      TEXT (10-5000 chars)
is_official_author BOOL
is_staff_response  BOOL
created_at         DATETIME
edited_at          DATETIME (nullable)
```

## API Examples

### Create a Response
```bash
curl -X POST http://localhost:8000/api/v1/reviews/cannabis/123/responses \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "response_text": "Thank you for your detailed review! We appreciate the feedback."
  }'
```

### Get All Responses
```bash
curl http://localhost:8000/api/v1/reviews/cannabis/123/responses \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Update a Response
```bash
curl -X PATCH http://localhost:8000/api/v1/reviews/cannabis/123/responses/1 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "response_text": "Updated response text..."
  }'
```

### Delete a Response
```bash
curl -X DELETE http://localhost:8000/api/v1/reviews/cannabis/123/responses/1 \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Permissions

**Who can create responses?**
- STAFF role
- ADMIN role
- SUPER_ADMIN role

**Who can edit responses?**
- The response author (any user)
- STAFF/ADMIN/SUPER_ADMIN

**Who can delete responses?**
- The response author
- STAFF/ADMIN/SUPER_ADMIN

## Component Props Reference

```typescript
interface ReviewResponsePanelProps {
  reviewId: number;              // The review being responded to
  reviewType: 'cannabis' | 'ebook' | 'event';  // Type of review
  responses: ReviewResponse[];    // List of existing responses
  onResponseAdded?: Function;     // Callback when response is added
  onResponseUpdated?: Function;   // Callback when response is edited
  onResponseDeleted?: Function;   // Callback when response is deleted
  currentUserId: number;          // Current logged-in user ID
  currentUserRole: string;        // Current user's role
  isLoading?: boolean;            // Show loading indicator
  onRefresh?: Function;           // Called to refresh responses
}
```

## Testing

### Test the API
```bash
# Create a test response
curl -X POST http://localhost:8000/api/v1/reviews/cannabis/1/responses \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer test_token" \
  -d '{
    "response_text": "This is a test response with enough characters to meet the 10 char minimum requirement"
  }'

# Should return 201 Created with response object
```

### Test the Component
```tsx
import ReviewResponsePanel from './components/ReviewResponsePanel';

<ReviewResponsePanel
  reviewId={1}
  reviewType="cannabis"
  responses={[]}
  currentUserId={1}
  currentUserRole="STAFF"
/>
```

## Troubleshooting

### "You have already responded to this review"
- Only one response per author per review is allowed
- Delete your previous response if you need to create a new one

### "Response text is required"
- Response must be 10-5000 characters
- Check character count in form

### "Staff access required"
- Only staff and admin users can create responses
- Contact administrator if you need access

### 404 Not Found
- Verify review ID exists and is correct
- Check review type matches endpoint (`cannabis`, `ebook`, or `event`)

### Permission Denied (403)
- Verify you're authenticated
- Check your user role for edit/delete operations

## Git Commit

Implementation commit: `2d77d78a`

```
Implement comprehensive review response capability for cannabis, ebook, and event reviews
```

## Support

For detailed documentation, see: `/opt/lsc/REVIEW_RESPONSE_IMPLEMENTATION.md`

Key sections:
- Architecture overview
- API documentation
- Integration guide
- Security & permissions
- Performance considerations
- Testing guide
- Deployment checklist
- Future enhancements

## Summary

You now have a complete, production-ready review response system with:

- 3 database tables with optimal indexing
- Full CRUD API endpoints
- Business logic service layer
- Secure role-based authorization
- React component for UI
- Comprehensive error handling
- Request validation (10-5000 chars)
- Timestamp tracking
- Edit history

Just add the component to your review pages and run the database migration!
