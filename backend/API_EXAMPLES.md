# Library Science Features - API Examples

Quick reference for using the new library science features.

## 1. MARC Export

### Export Single Item (Binary MARC)
```bash
curl -X GET "http://localhost:8000/api/v1/catalog/123/marc?format=binary" \
  -H "Authorization: Bearer YOUR_STAFF_TOKEN" \
  -o item-123.mrc
```

### Export Single Item (MARCXML)
```bash
curl -X GET "http://localhost:8000/api/v1/catalog/123/marc?format=marcxml" \
  -H "Authorization: Bearer YOUR_STAFF_TOKEN" \
  -o item-123.xml
```

### Export Single Item (Dublin Core)
```bash
curl -X GET "http://localhost:8000/api/v1/catalog/123/marc?format=dc" \
  -H "Authorization: Bearer YOUR_STAFF_TOKEN" \
  -o item-123-dc.xml
```

### Batch Export (All Books)
```bash
curl -X GET "http://localhost:8000/api/v1/catalog/export/marc?format=binary&item_type=book&limit=500" \
  -H "Authorization: Bearer YOUR_STAFF_TOKEN" \
  -o books-export.mrc
```

### Batch Export (Available Items Only)
```bash
curl -X GET "http://localhost:8000/api/v1/catalog/export/marc?format=marcxml&status=available&limit=1000" \
  -H "Authorization: Bearer YOUR_STAFF_TOKEN" \
  -o available-items.xml
```

## 2. Patron Notifications

### Get User's Notification Preferences
```bash
curl -X GET "http://localhost:8000/api/v1/notifications/preferences" \
  -H "Authorization: Bearer YOUR_PATRON_TOKEN"
```

### Update Notification Preferences
```bash
curl -X PUT "http://localhost:8000/api/v1/notifications/preferences" \
  -H "Authorization: Bearer YOUR_PATRON_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "email_due_date_reminder": true,
    "due_date_reminder_days": 3,
    "email_overdue_notice": true,
    "overdue_notice_intervals": [1, 7, 14],
    "email_hold_ready": true
  }'
```

### Disable All Notifications
```bash
curl -X PUT "http://localhost:8000/api/v1/notifications/preferences" \
  -H "Authorization: Bearer YOUR_PATRON_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "email_checkout_receipt": false,
    "email_due_date_reminder": false,
    "email_overdue_notice": false,
    "email_hold_ready": false,
    "email_hold_expiring": false,
    "email_fine_notice": false
  }'
```

## 3. Z39.50 Copy Cataloging

### Search by ISBN (Library of Congress)
```bash
curl -X POST "http://localhost:8000/api/v1/cataloging/z3950/search?isbn=9780134685991&source=loc" \
  -H "Authorization: Bearer YOUR_STAFF_TOKEN"
```

### Search by Title
```bash
curl -X POST "http://localhost:8000/api/v1/cataloging/z3950/search?title=Python+Crash+Course&source=loc&max_results=10" \
  -H "Authorization: Bearer YOUR_STAFF_TOKEN"
```

### Search by Author
```bash
curl -X POST "http://localhost:8000/api/v1/cataloging/z3950/search?author=Matthes&source=loc" \
  -H "Authorization: Bearer YOUR_STAFF_TOKEN"
```

### Combined Search (ISBN + Title)
```bash
curl -X POST "http://localhost:8000/api/v1/cataloging/z3950/search?isbn=9780134685991&title=Python&source=loc" \
  -H "Authorization: Bearer YOUR_STAFF_TOKEN"
```

### Get Available Z39.50 Sources
```bash
curl -X GET "http://localhost:8000/api/v1/cataloging/z3950/sources" \
  -H "Authorization: Bearer YOUR_STAFF_TOKEN"
```

### Get Full Record by Control Number
```bash
curl -X GET "http://localhost:8000/api/v1/cataloging/z3950/record/123456789?source=loc" \
  -H "Authorization: Bearer YOUR_STAFF_TOKEN"
```

## 4. Advanced Search

### Search: Python Programming Books
```bash
curl -X POST "http://localhost:8000/api/v1/catalog/advanced-search" \
  -H "Content-Type: application/json" \
  -d '{
    "queries": [
      {"field": "title", "value": "python", "operator": "AND"},
      {"field": "subject", "value": "programming", "operator": "AND"}
    ],
    "filters": {
      "item_type": "book",
      "status": "available"
    }
  }'
```

### Search: Fiction by Author (NOT Horror)
```bash
curl -X POST "http://localhost:8000/api/v1/catalog/advanced-search" \
  -H "Content-Type: application/json" \
  -d '{
    "queries": [
      {"field": "author", "value": "King", "operator": "AND"},
      {"field": "subject", "value": "horror", "operator": "NOT"}
    ],
    "filters": {
      "item_type": "book"
    }
  }'
```

### Search: Recent Books (2020-2024)
```bash
curl -X POST "http://localhost:8000/api/v1/catalog/advanced-search" \
  -H "Content-Type: application/json" \
  -d '{
    "queries": [
      {"field": "subject", "value": "history", "operator": "AND"}
    ],
    "filters": {
      "item_type": "book",
      "publication_year_min": 2020,
      "publication_year_max": 2024
    }
  }'
```

### Search: Mystery OR Thriller
```bash
curl -X POST "http://localhost:8000/api/v1/catalog/advanced-search" \
  -H "Content-Type: application/json" \
  -d '{
    "queries": [
      {"field": "subject", "value": "mystery", "operator": "OR"},
      {"field": "subject", "value": "thriller", "operator": "OR"}
    ],
    "filters": {
      "status": "available"
    }
  }'
```

### Complex Search: Python AND (Programming OR Development)
```bash
curl -X POST "http://localhost:8000/api/v1/catalog/advanced-search" \
  -H "Content-Type: application/json" \
  -d '{
    "queries": [
      {"field": "title", "value": "python", "operator": "AND"},
      {"field": "subject", "value": "programming", "operator": "OR"},
      {"field": "subject", "value": "development", "operator": "OR"}
    ],
    "filters": {
      "item_type": "book"
    }
  }'
```

## 5. LCSH Subject Headings

### Autocomplete Subject Headings
```bash
curl -X GET "http://localhost:8000/api/v1/cataloging/subjects/autocomplete?q=science&limit=10" \
  -H "Authorization: Bearer YOUR_STAFF_TOKEN"
```

### Validate Subject Heading (Valid)
```bash
curl -X GET "http://localhost:8000/api/v1/cataloging/subjects/validate?subject=Science+fiction" \
  -H "Authorization: Bearer YOUR_STAFF_TOKEN"
```

Response:
```json
{
  "ok": true,
  "subject": "Science fiction",
  "is_valid": true
}
```

### Validate Subject Heading (Invalid with Suggestions)
```bash
curl -X GET "http://localhost:8000/api/v1/cataloging/subjects/validate?subject=Sci-fi" \
  -H "Authorization: Bearer YOUR_STAFF_TOKEN"
```

Response:
```json
{
  "ok": true,
  "subject": "Sci-fi",
  "is_valid": false,
  "suggestions": [
    "Science fiction",
    "Science",
    "Fiction"
  ]
}
```

### Browse Subject Headings by Prefix
```bash
curl -X GET "http://localhost:8000/api/v1/cataloging/subjects/browse?prefix=Bio&limit=50" \
  -H "Authorization: Bearer YOUR_STAFF_TOKEN"
```

### Browse All Subject Headings
```bash
curl -X GET "http://localhost:8000/api/v1/cataloging/subjects/browse?limit=100" \
  -H "Authorization: Bearer YOUR_STAFF_TOKEN"
```

## Testing Workflows

### Complete Cataloging Workflow

1. **Search for item in LC:**
   ```bash
   curl -X POST "http://localhost:8000/api/v1/cataloging/z3950/search?isbn=9780134685991&source=loc" \
     -H "Authorization: Bearer YOUR_STAFF_TOKEN" | jq '.'
   ```

2. **Validate retrieved subject headings:**
   ```bash
   curl -X GET "http://localhost:8000/api/v1/cataloging/subjects/validate?subject=Programming" \
     -H "Authorization: Bearer YOUR_STAFF_TOKEN" | jq '.'
   ```

3. **Create catalog item (use data from Z39.50):**
   ```bash
   curl -X POST "http://localhost:8000/api/v1/catalog" \
     -H "Authorization: Bearer YOUR_STAFF_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{
       "title": "Python Crash Course",
       "author": "Matthes, Eric",
       "isbn": "9780134685991",
       "publisher": "No Starch Press",
       "publication_year": 2019,
       "item_type": "book",
       "subjects": "Programming; Python (Computer program language)",
       "lc_classification": "QA76.73.P98",
       "dewey_decimal": "005.133"
     }'
   ```

4. **Export as MARC for verification:**
   ```bash
   curl -X GET "http://localhost:8000/api/v1/catalog/NEW_ITEM_ID/marc?format=marcxml" \
     -H "Authorization: Bearer YOUR_STAFF_TOKEN" | xmllint --format -
   ```

### Patron Notification Workflow

1. **Patron updates preferences:**
   ```bash
   curl -X PUT "http://localhost:8000/api/v1/notifications/preferences" \
     -H "Authorization: Bearer PATRON_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{"email_due_date_reminder": true, "due_date_reminder_days": 2}'
   ```

2. **Patron checks out item (triggers notification queue):**
   ```bash
   curl -X POST "http://localhost:8000/api/v1/circulation/checkout" \
     -H "Authorization: Bearer PATRON_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{"item_id": 123}'
   ```

3. **System sends queued notifications (nightly job):**
   ```python
   # In scheduler
   from app.services.notification_service import notification_service
   await notification_service.send_queued_notifications(db)
   ```

## Environment Variables

Required for full functionality:

```bash
# Email notifications (SendGrid)
SENDGRID_API_KEY=your_sendgrid_api_key
FROM_EMAIL=noreply@library.gov
APP_NAME=Little Schitt Creek Library
FRONTEND_URL=https://library.littleschittcreek.gov

# Z39.50 (OCLC - optional, requires subscription)
OCLC_Z3950_USER=your_username
OCLC_Z3950_PASSWORD=your_password
```

## Notes

- All staff endpoints require authentication with STAFF, ADMIN, or SUPER_ADMIN role
- Patron endpoints require authenticated patron user
- Rate limits apply (see individual endpoint documentation)
- MARC exports are cached for performance
- Z39.50 searches may be slow (external service)
- Notification queue processes in batches (nightly)

## Support

For issues or questions:
1. Check logs: `/opt/lsc/backend/logs/`
2. Review implementation doc: `LIBRARY_FEATURES_IMPLEMENTATION.md`
3. Test with Postman collection (import examples above)
4. Verify database migrations: `alembic current`
