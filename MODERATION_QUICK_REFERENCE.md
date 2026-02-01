# Event Review Moderation - Quick Reference Guide

## For Staff Members

### Accessing the Moderation Queue
1. Log in with STAFF or ADMIN account
2. Navigate to Event Management → Review Moderation
3. View dashboard with pending reviews

### Moderating a Review
1. Find review in PENDING tab
2. Click "Approve" to publish review
3. Click "Reject" to hide review (keep record)
4. Click "Remove" to flag as inappropriate
5. Optional: Enter reason in dialog
6. Click "Confirm"

### Understanding Review Status

| Status | Meaning | Visible to Patrons |
|--------|---------|-------------------|
| PENDING | Awaiting staff review | NO |
| APPROVED | Staff approved | YES |
| REJECTED | Staff rejected | NO |
| REMOVED | Inappropriate content | NO |

### Key Information Displayed
- **Event Title** - Which event the review is about
- **Reviewer Email** - Who submitted the review
- **Rating** - 1-5 star rating
- **Comment** - Full review text
- **Created** - When submitted
- **Status** - Current moderation status

## For Administrators

### Monitoring Moderation
Access `/api/v1/events/reviews/stats` to get:
- Total reviews count
- Pending queue size
- Approval rate
- Rejection rate
- Removal count

### Database Queries

**View pending reviews:**
```sql
SELECT id, event_id, patron_email, rating, created_at
FROM event_reviews
WHERE moderation_status = 'PENDING'
ORDER BY created_at DESC;
```

**View moderation history:**
```sql
SELECT id, event_id, moderated_by, moderation_status,
       moderated_at, moderation_reason
FROM event_reviews
WHERE moderated_by IS NOT NULL
ORDER BY moderated_at DESC;
```

**View removed content:**
```sql
SELECT id, event_id, removal_reason, removed_by, removed_at
FROM event_reviews
WHERE is_removed = 1
ORDER BY removed_at DESC;
```

## API Reference for Developers

### Authentication
All moderation endpoints require:
```
Authorization: Bearer {jwt_token}
```

User must have STAFF or ADMIN role.

### Endpoints

#### 1. Get Moderation Queue
```
GET /api/v1/events/moderation/queue
?page=1&per_page=20&status_filter=PENDING
```

Response:
```json
[
  {
    "id": 123,
    "event_id": 456,
    "event_title": "Book Club Meeting",
    "patron_email": "reader@example.com",
    "rating": 5,
    "comment": "Great discussion!",
    "created_at": "2026-02-01T10:30:00Z",
    "moderation_status": "PENDING"
  }
]
```

#### 2. Moderate a Review
```
POST /api/v1/events/reviews/123/moderate
Content-Type: application/json

{
  "action": "approve",
  "reason": "Quality feedback"
}
```

Actions: `approve` | `reject` | `remove`

Response includes updated review with all moderation fields.

#### 3. Get Statistics
```
GET /api/v1/events/reviews/stats
```

Response:
```json
{
  "by_status": {
    "PENDING": 5,
    "APPROVED": 42,
    "REJECTED": 3
  },
  "removed_count": 1,
  "total": 51,
  "pending": 5,
  "approved": 42,
  "rejected": 3
}
```

## Common Scenarios

### Scenario 1: Bulk Approve Event Reviews
After an event, review and approve outstanding feedback:

1. Go to moderation queue
2. Filter by event (if implemented)
3. Review each pending comment
4. Click "Approve" for quality feedback
5. Check statistics to track progress

### Scenario 2: Handle Inappropriate Content
If offensive content is reported:

1. Review the flagged comment
2. Click "Remove" button
3. Enter reason: "Profanity" or "Offensive language"
4. System logs action automatically
5. Content hidden from patrons
6. Record preserved for audit

### Scenario 3: Reject Spam/Off-Topic
If review is spam or off-topic:

1. Click "Reject" button
2. Enter reason: "Off-topic" or "Spam"
3. Review hidden from patrons
4. Patron still owns the review
5. Can re-read own rejected reviews in account settings

## Troubleshooting

### "Review not found" error
- Review ID doesn't exist
- Review already deleted
- Check review ID is correct

### "Access denied" error
- User role is not STAFF/ADMIN
- JWT token expired
- Verify authentication status

### Review still visible after rejection
- Cache not cleared
- Check is_removed flag, not just status
- Wait for cache to expire (typically 5 minutes)

## Best Practices

1. **Review Promptly** - Don't let reviews sit pending >7 days
2. **Be Consistent** - Apply same standards to all reviews
3. **Document Rejections** - Always include reason for removal
4. **Maintain Professionalism** - All actions are logged
5. **Bulk Process** - Group similar reviews for efficiency

## Performance Tips

- Use status filter to focus on pending reviews
- Sort by oldest first to handle queue fairly
- Batch approve similar reviews together
- Monitor pending queue size in dashboard

## Support & Documentation

For detailed technical documentation, see:
- `/opt/lsc/EVENT_REVIEW_MODERATION_IMPLEMENTATION.md`

For API documentation:
- Swagger UI: `http://localhost:8000/docs`

For database schema:
- Migration: `/opt/lsc/backend/alembic/versions/add_event_review_moderation.py`
