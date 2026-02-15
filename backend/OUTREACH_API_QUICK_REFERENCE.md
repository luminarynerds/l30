# Outreach Partners REST API - Quick Reference Card

## Base URL
```
http://localhost:8000/api/v1/outreach
```

## Authentication
```
Authorization: Bearer <JWT_TOKEN>
```

## Core Endpoints

### Partners (7 endpoints)
```
POST   /partners                    Create partner
GET    /partners                    List partners
GET    /partners/{id}               Get partner
PATCH  /partners/{id}               Update partner
DELETE /partners/{id}               Delete partner (soft)
POST   /partners/{id}/contacts      Add contact
GET    /partners/{id}/contacts      List contacts
```

### Deposits (4 endpoints)
```
POST   /deposits                    Collect deposit
GET    /deposits                    List deposits
POST   /deposits/{id}/refund        Refund deposit
POST   /deposits/{id}/apply         Apply to fines
```

### Visits (7 endpoints)
```
POST   /visits                      Schedule visit
GET    /visits                      List visits
GET    /visits/{id}                 Get visit
PATCH  /visits/{id}                 Update visit
POST   /visits/{id}/complete        Mark complete
POST   /visits/{id}/cancel          Cancel visit
GET    /visits/{id}/cancel          View cancellation form
```

### Institutional Cards (6 endpoints)
```
POST   /institutional-cards         Create card
GET    /institutional-cards         List cards
GET    /institutional-cards/{id}    Get card
PATCH  /institutional-cards/{id}    Update card
POST   /institutional-cards/{id}/checkout     Record checkout
GET    /institutional-cards/{id}/checkouts    List checkouts
```

### Bulk Checkouts (5 endpoints)
```
POST   /bulk-checkouts              Create checkout
GET    /bulk-checkouts              List checkouts
GET    /bulk-checkouts/{id}         Get checkout
POST   /bulk-checkouts/{id}/items   Add items
POST   /bulk-checkouts/{id}/return  Return item
POST   /bulk-checkouts/{id}/return-all  Return all items
```

### Reporting (5 endpoints)
```
GET    /dashboard                   Dashboard metrics
GET    /statistics/monthly          Monthly stats
GET    /reports/generate            Generate report
POST   /reports/generate            Generate report (with params)
```

## Query Parameters

### List Endpoints
```
limit=50        Items per page (default: 50, max: 200)
offset=0        Starting position (default: 0)
```

### Partner Filters
```
status=active           (active|inactive|prospect|suspended|terminated)
partner_type=school     (school|daycare|senior_center|community_center|nonprofit|...)
search=name             Full-text search
```

### Deposit Filters
```
partner_id=1            Filter by partner
status=held             (held|partially_applied|fully_applied|refunded|forfeited)
```

### Visit Filters
```
partner_id=1            Filter by partner
status=scheduled        (scheduled|confirmed|in_progress|completed|cancelled|no_show|rescheduled)
visit_type=storytime    (storytime|library_tour|book_delivery|card_signup|classroom_visit|...)
start_date=2024-02-01   ISO date format
end_date=2024-02-28     ISO date format
lead_staff_id=5         Assigned staff member
```

### Card Filters
```
partner_id=1            Filter by partner
status=active           (active|suspended|expired|cancelled)
```

### Checkout Filters
```
partner_id=1            Filter by partner
status=active           (active|returned|partially_returned|overdue|lost)
due_date_after=2024-02-01
due_date_before=2024-02-28
```

## Common Request Bodies

### Create Partner
```json
{
  "name": "School Name",
  "partner_type": "school",
  "status": "active",
  "primary_contact_name": "Contact Name",
  "primary_contact_email": "contact@school.edu"
}
```

### Create Visit
```json
{
  "partner_id": 1,
  "visit_type": "storytime",
  "title": "Visit Title",
  "scheduled_date": "2024-03-15",
  "scheduled_start_time": "10:00",
  "scheduled_end_time": "11:00"
}
```

### Create Deposit
```json
{
  "partner_id": 1,
  "deposit_type": "classroom_checkout",
  "amount": 100.0,
  "payment_method": "cash",
  "collected_date": "2024-02-14"
}
```

### Create Institutional Card
```json
{
  "partner_id": 1,
  "card_name": "Card Name",
  "checkout_limit": 100,
  "issued_date": "2024-02-14"
}
```

### Create Bulk Checkout
```json
{
  "partner_id": 1,
  "checkout_name": "Class Name",
  "requestor_name": "Teacher Name",
  "checkout_date": "2024-02-14",
  "due_date": "2024-04-14"
}
```

## HTTP Status Codes

| Code | Meaning |
|---|---|
| 200 | OK - GET/PATCH successful |
| 201 | Created - POST successful |
| 204 | No Content - DELETE successful |
| 400 | Bad Request - Validation error |
| 401 | Unauthorized - Invalid/missing token |
| 403 | Forbidden - Insufficient permissions |
| 404 | Not Found - Resource doesn't exist |
| 500 | Server Error |

## Enum Values

### PartnerType
`school`, `daycare`, `senior_center`, `community_center`, `nonprofit`, `correctional`, `healthcare`, `business`, `government`, `other`

### PartnerStatus
`prospect`, `active`, `inactive`, `suspended`, `terminated`

### SchoolLevel
`preschool`, `elementary`, `middle`, `high`, `college`, `vocational`, `other`

### VisitType
`storytime`, `library_tour`, `book_delivery`, `card_signup`, `classroom_visit`, `presentation`, `workshop`, `collection_delivery`, `collection_pickup`, `assessment`, `other`

### VisitStatus
`scheduled`, `confirmed`, `in_progress`, `completed`, `cancelled`, `no_show`, `rescheduled`

### DepositStatus
`held`, `partially_applied`, `fully_applied`, `refunded`, `forfeited`

### CardStatus
`active`, `suspended`, `expired`, `cancelled`

### CheckoutStatus
`active`, `returned`, `partially_returned`, `overdue`, `lost`

## Common Curl Examples

### Create Partner
```bash
curl -X POST http://localhost:8000/api/v1/outreach/partners \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"name":"Test School","partner_type":"school","status":"active"}'
```

### List Partners (with filtering)
```bash
curl -X GET "http://localhost:8000/api/v1/outreach/partners?status=active&limit=20" \
  -H "Authorization: Bearer $TOKEN"
```

### Get Single Partner
```bash
curl -X GET http://localhost:8000/api/v1/outreach/partners/1 \
  -H "Authorization: Bearer $TOKEN"
```

### Update Partner
```bash
curl -X PATCH http://localhost:8000/api/v1/outreach/partners/1 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"status":"inactive"}'
```

### Delete Partner
```bash
curl -X DELETE http://localhost:8000/api/v1/outreach/partners/1 \
  -H "Authorization: Bearer $TOKEN"
```

## Error Response Format

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request data",
    "details": {
      "amount": ["Must be greater than 0"],
      "partner_id": ["Partner not found"]
    }
  }
}
```

## Pagination Response Format

```json
{
  "partners": [...],
  "total": 42,
  "limit": 50,
  "offset": 0
}
```

## OpenAPI Documentation

- **Swagger UI:** http://localhost:8000/docs
- **ReDoc:** http://localhost:8000/redoc

## Important Notes

1. All endpoints require Bearer token authentication
2. All endpoints require staff-level permissions (STAFF, ADMIN, or SUPER_ADMIN)
3. Delete operations are soft deletes (status changed to "terminated")
4. List endpoints support pagination (default 50 items, max 200)
5. All date fields use ISO 8601 format (YYYY-MM-DD)
6. All timestamps include timezone information
7. Amount fields must be positive (> 0)
8. Partner names must be unique (enforced at business logic level)

## Useful Files

- **Full Documentation:** `/opt/lsc/backend/OUTREACH_API_DOCUMENTATION.md`
- **Curl Examples:** `/opt/lsc/backend/OUTREACH_API_CURL_EXAMPLES.sh`
- **Implementation Summary:** `/opt/lsc/backend/OUTREACH_API_IMPLEMENTATION_SUMMARY.md`
- **Router Code:** `/opt/lsc/backend/app/api/v1/outreach.py`
- **Models:** `/opt/lsc/backend/app/models/outreach.py`
- **Schemas:** `/opt/lsc/backend/app/schemas/outreach.py`

## Test Suite

```bash
# Make curl examples executable
chmod +x /opt/lsc/backend/OUTREACH_API_CURL_EXAMPLES.sh

# Run all test examples
export AUTH_TOKEN="your_jwt_token"
/opt/lsc/backend/OUTREACH_API_CURL_EXAMPLES.sh
```

## Common Issues & Solutions

| Issue | Solution |
|---|---|
| 401 Unauthorized | Add valid Bearer token to Authorization header |
| 403 Forbidden | Ensure user has staff-level permissions |
| 404 Not Found | Check resource ID exists and is correct |
| 400 Bad Request | Check error details for specific validation issues |
| No response | Verify server is running on localhost:8000 |

---

**For detailed information, see the full documentation at:**
`/opt/lsc/backend/OUTREACH_API_DOCUMENTATION.md`
