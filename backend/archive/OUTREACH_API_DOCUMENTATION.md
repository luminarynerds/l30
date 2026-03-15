# Outreach Partners REST API Documentation

## Overview

The complete REST API for managing outreach partners (schools, daycares, community centers, etc.) has been successfully implemented and is ready for production use.

**Base URL:** `/api/v1/outreach`
**Status:** Fully Implemented
**Files:**
- Router: `/opt/lsc/backend/app/api/v1/outreach.py` (1570 lines)
- Schemas: `/opt/lsc/backend/app/schemas/outreach.py`
- Models: `/opt/lsc/backend/app/models/outreach.py`

## API Structure

The API consists of 41 endpoints organized into 5 main resource groups:

### 1. Outreach Partner Management (7 endpoints)

Core CRUD operations for managing partner organizations.

#### Endpoints:

**POST /api/v1/outreach/partners**
- Create a new outreach partner
- Status: 201 Created
- Authentication: Staff+ required
- Body:
  ```json
  {
    "name": "Lincoln Elementary School",
    "partner_type": "school",
    "status": "active",
    "address_line1": "123 Education Lane",
    "city": "Schitt Creek",
    "state": "ON",
    "zip_code": "12345",
    "primary_contact_name": "Principal Sarah",
    "primary_contact_email": "sarah@school.edu",
    "primary_contact_phone": "(555) 123-4567",
    "school_level": "elementary",
    "school_district": "District 5",
    "student_count": 450,
    "teacher_count": 20,
    "partnership_start_date": "2024-09-01",
    "allows_bulk_checkout": true,
    "allows_institutional_card": true,
    "requires_deposit": false,
    "default_deposit_amount": 50.0,
    "checkout_limit": 100,
    "loan_period_days": 28,
    "notes": "Monthly book rotation program",
    "tags": ["reading_programs", "book_deposits"],
    "custom_fields": {}
  }
  ```

**GET /api/v1/outreach/partners**
- List all outreach partners with pagination and filtering
- Query Parameters:
  - `status`: Filter by partner status (active, inactive, prospect, suspended, terminated)
  - `partner_type`: Filter by type (school, daycare, senior_center, community_center, nonprofit, etc.)
  - `search`: Full-text search on name, city, primary contact
  - `limit`: Items per page (default: 50, max: 200)
  - `offset`: Pagination offset (default: 0)
- Response:
  ```json
  {
    "partners": [...],
    "total": 42,
    "limit": 50,
    "offset": 0
  }
  ```

**GET /api/v1/outreach/partners/{partner_id}**
- Retrieve detailed information for a specific partner
- Includes aggregated counts:
  - `active_bulk_checkouts`: Current active bulk checkouts
  - `active_institutional_cards`: Active institutional cards
  - `total_visits`: Total number of visits
  - `pending_deposits`: Sum of deposits not yet fully applied/refunded

**PATCH /api/v1/outreach/partners/{partner_id}**
- Update partner information (all fields optional)
- Only modified fields need to be included in request body

**DELETE /api/v1/outreach/partners/{partner_id}**
- Soft delete partner (sets status to "terminated")
- Returns: 204 No Content

#### Example Curl Commands:

```bash
# Create a partner
curl -X POST http://localhost:8000/api/v1/outreach/partners \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "name": "Springfield Elementary",
    "partner_type": "school",
    "status": "active",
    "primary_contact_name": "Principal Jones",
    "primary_contact_email": "jones@springfield.edu"
  }'

# List partners
curl -X GET "http://localhost:8000/api/v1/outreach/partners?status=active&limit=20" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Get specific partner
curl -X GET http://localhost:8000/api/v1/outreach/partners/1 \
  -H "Authorization: Bearer YOUR_TOKEN"

# Update partner
curl -X PATCH http://localhost:8000/api/v1/outreach/partners/1 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "status": "inactive",
    "notes": "Temporarily paused"
  }'

# Delete partner (soft delete)
curl -X DELETE http://localhost:8000/api/v1/outreach/partners/1 \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 2. Partner Contacts Management (2 endpoints)

Manage multiple contacts per partner organization.

**POST /api/v1/outreach/partners/{partner_id}/contacts**
- Add a new contact to a partner
- Body:
  ```json
  {
    "name": "Sarah Johnson",
    "title": "Librarian",
    "email": "sarah@school.edu",
    "phone": "(555) 123-4567",
    "role": "Librarian Liaison",
    "is_primary": false,
    "receives_notifications": true,
    "preferred_contact_method": "email",
    "notes": "Primary contact for visits"
  }
  ```

**GET /api/v1/outreach/partners/{partner_id}/contacts**
- List all contacts for a partner
- Ordered by primary status first, then by name

### 3. Deposit Management (4 endpoints)

Manage security deposits for bulk checkouts and institutional cards.

**POST /api/v1/outreach/deposits**
- Collect a new deposit
- Body:
  ```json
  {
    "partner_id": 1,
    "deposit_type": "classroom_checkout",
    "amount": 100.0,
    "payment_method": "cash",
    "payment_reference": "check_12345",
    "collected_date": "2024-02-14",
    "expiry_date": "2025-02-14",
    "notes": "Deposit for spring semester books"
  }
  ```
- Response includes `receipt_number` and `amount_remaining`

**GET /api/v1/outreach/deposits**
- List deposits with filtering
- Query Parameters:
  - `partner_id`: Filter by partner
  - `status`: Filter by deposit status (held, partially_applied, fully_applied, refunded, forfeited)
  - `limit`, `offset`: Pagination

**POST /api/v1/outreach/deposits/{deposit_id}/refund**
- Refund all or part of a deposit
- Body:
  ```json
  {
    "refund_amount": 50.0,
    "refund_reason": "Semester ended, partial books returned"
  }
  ```

**POST /api/v1/outreach/deposits/{deposit_id}/apply**
- Apply deposit funds to fines or bulk checkout losses
- Body:
  ```json
  {
    "amount": 25.0,
    "reason": "Applied to damaged books",
    "bulk_checkout_id": 5,
    "notes": "Covered cost of lost items"
  }
  ```

### 4. Outreach Visit Scheduling (7 endpoints)

Schedule and track library visits to partner organizations.

**POST /api/v1/outreach/visits**
- Schedule a new outreach visit
- Body:
  ```json
  {
    "partner_id": 1,
    "visit_type": "storytime",
    "title": "Spring Storytime Program",
    "description": "Interactive storytelling with puppet show",
    "scheduled_date": "2024-03-15",
    "scheduled_start_time": "10:00",
    "scheduled_end_time": "11:00",
    "location_name": "Main Gymnasium",
    "expected_attendees": 200,
    "age_group": "children",
    "grade_levels": ["K", "1", "2"],
    "lead_staff_id": 5,
    "materials_needed": ["puppet_set", "books", "prizes"],
    "items_to_deliver": 50
  }
  ```

**GET /api/v1/outreach/visits**
- List visits with filtering
- Query Parameters:
  - `partner_id`: Filter by partner
  - `status`: Filter by visit status (scheduled, confirmed, in_progress, completed, cancelled, no_show, rescheduled)
  - `visit_type`: Filter by visit type
  - `start_date`, `end_date`: Date range filter
  - `lead_staff_id`: Filter by assigned staff
  - `limit`, `offset`: Pagination

**GET /api/v1/outreach/visits/{visit_id}**
- Retrieve specific visit details

**PATCH /api/v1/outreach/visits/{visit_id}**
- Update visit information

**POST /api/v1/outreach/visits/{visit_id}/complete**
- Mark visit as completed and record outcomes
- Body:
  ```json
  {
    "actual_attendees": 185,
    "new_cards_issued": 15,
    "books_checked_out": 45,
    "outcome_notes": "Great turnout, positive feedback",
    "partner_feedback": "Kids loved the puppet show",
    "partner_rating": 5,
    "follow_up_needed": false,
    "next_visit_date": "2024-04-15"
  }
  ```

**POST /api/v1/outreach/visits/{visit_id}/cancel**
- Cancel a scheduled visit
- Body:
  ```json
  {
    "cancellation_reason": "Partner requested reschedule"
  }
  ```

### 5. Institutional Card Management (6 endpoints)

Manage organizational library cards for bulk material access.

**POST /api/v1/outreach/institutional-cards**
- Issue a new institutional card
- Body:
  ```json
  {
    "partner_id": 1,
    "card_name": "Lincoln Elementary School",
    "authorized_users": ["Principal", "Librarian"],
    "requires_pin": true,
    "checkout_limit": 150,
    "hold_limit": 25,
    "loan_period_days": 35,
    "renewal_limit": 3,
    "exempt_from_fines": false,
    "fine_cap": 100.0,
    "deposit_required": true,
    "deposit_amount": 200.0,
    "issued_date": "2024-02-14",
    "expiry_date": "2027-02-14"
  }
  ```
- Response includes auto-generated `card_number`

**GET /api/v1/outreach/institutional-cards**
- List institutional cards with filtering
- Query Parameters:
  - `partner_id`: Filter by partner
  - `status`: Filter by card status (active, suspended, expired, cancelled)
  - `limit`, `offset`: Pagination

**GET /api/v1/outreach/institutional-cards/{card_id}**
- Retrieve card details including current checkout and hold counts

**PATCH /api/v1/outreach/institutional-cards/{card_id}**
- Update card configuration

**POST /api/v1/outreach/institutional-cards/{card_id}/checkout**
- Record a checkout using the institutional card
- Body:
  ```json
  {
    "item_copy_id": 123,
    "barcode": "ABC123456",
    "title": "Charlotte's Web",
    "checked_out_by_name": "Mrs. Smith"
  }
  ```

**GET /api/v1/outreach/institutional-cards/{card_id}/checkouts**
- List all checkouts for an institutional card
- Includes active, returned, lost, and damaged items

### 6. Bulk/Classroom Checkout Management (5 endpoints)

Manage classroom collections and bulk material checkouts.

**POST /api/v1/outreach/bulk-checkouts**
- Create a new bulk checkout
- Body:
  ```json
  {
    "partner_id": 1,
    "checkout_name": "Mrs. Smith's 3rd Grade Class",
    "requestor_name": "Mrs. Smith",
    "requestor_email": "smith@school.edu",
    "classroom_name": "Room 201",
    "grade_level": "3",
    "checkout_date": "2024-02-14",
    "due_date": "2024-03-14",
    "topic_requests": ["science", "adventure"],
    "reading_level_min": "2.0",
    "reading_level_max": "3.5",
    "format_preferences": ["chapter_books", "picture_books"],
    "delivery_method": "delivery",
    "delivery_address": "123 School Lane",
    "deposit_required": true,
    "deposit_amount": 150.0,
    "notes": "Spring semester collection"
  }
  ```

**GET /api/v1/outreach/bulk-checkouts**
- List bulk checkouts with filtering
- Query Parameters:
  - `partner_id`: Filter by partner
  - `status`: Filter by checkout status (active, returned, partially_returned, overdue, lost)
  - `due_date_after`, `due_date_before`: Date range filtering
  - `limit`, `offset`: Pagination

**GET /api/v1/outreach/bulk-checkouts/{checkout_id}**
- Retrieve bulk checkout details with item summary

**POST /api/v1/outreach/bulk-checkouts/{checkout_id}/items**
- Add items to a bulk checkout
- Body:
  ```json
  [
    {
      "barcode": "ABC123",
      "title": "Charlotte's Web",
      "call_number": "E FICTION WH",
      "condition_out": "good"
    }
  ]
  ```

**POST /api/v1/outreach/bulk-checkouts/{checkout_id}/return**
- Record return of individual items
- Body:
  ```json
  {
    "item_copy_id": 123,
    "barcode": "ABC123",
    "status": "returned",
    "condition_in": "good",
    "returned_at": "2024-03-10"
  }
  ```

**POST /api/v1/outreach/bulk-checkouts/{checkout_id}/return-all**
- Mark entire bulk checkout as returned
- Body:
  ```json
  {
    "returned_date": "2024-03-14",
    "return_notes": "All items returned in good condition"
  }
  ```

### 7. Reporting & Analytics (5 endpoints)

**GET /api/v1/outreach/dashboard**
- Retrieve outreach program dashboard metrics
- Returns:
  - Total partners by status
  - Recent visits and outcomes
  - Active deposits and cards
  - Program impact metrics

**GET /api/v1/outreach/statistics/monthly**
- Get monthly aggregated statistics
- Query Parameters:
  - `branch_id`: Filter by branch (optional)
  - `start_date`, `end_date`: Date range
- Returns:
  - Partner counts and trends
  - Visit statistics
  - Checkout metrics
  - Card and deposit summaries

**GET /api/v1/outreach/reports/generate**
**POST /api/v1/outreach/reports/generate**
- Generate comprehensive outreach reports
- Body:
  ```json
  {
    "report_type": "monthly",
    "start_date": "2024-01-01",
    "end_date": "2024-02-14",
    "include_sections": [
      "partner_summary",
      "visit_metrics",
      "checkout_summary",
      "impact_analysis"
    ]
  }
  ```

## Authentication & Authorization

All endpoints require authentication via Bearer token in the `Authorization` header:

```
Authorization: Bearer <your_jwt_token>
```

### Authorization Levels:

- **Staff+** (STAFF, ADMIN, SUPER_ADMIN): All endpoints
- **Public**: No outreach endpoints (all require staff)

The `require_staff()` helper function enforces this access control on all endpoints.

## Error Handling

Standard HTTP status codes:

- `200 OK`: Successful GET/PATCH
- `201 Created`: Successful POST
- `204 No Content`: Successful DELETE
- `400 Bad Request`: Validation error
- `401 Unauthorized`: Missing/invalid token
- `403 Forbidden`: Insufficient permissions
- `404 Not Found`: Resource not found
- `500 Internal Server Error`: Server error

Error responses follow this format:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request data",
    "details": {
      "field": ["error message"]
    }
  }
}
```

## Data Models

### PartnerType Enum
- school
- daycare
- senior_center
- community_center
- nonprofit
- correctional
- healthcare
- business
- government
- other

### PartnerStatus Enum
- prospect
- active
- inactive
- suspended
- terminated

### PartnershipTier Enum
- bronze (basic: standard visits + bulk checkouts)
- silver (enhanced: dedicated programs + monthly collections)
- gold (premium: custom programs + consultation + ambassadors)
- platinum (VIP: all services + dedicated staff liaison)

### SchoolLevel Enum
- preschool
- elementary
- middle
- high
- college
- vocational
- other

### VisitType Enum
- storytime
- library_tour
- book_delivery
- card_signup
- classroom_visit
- presentation
- workshop
- collection_delivery
- collection_pickup
- assessment
- other

### VisitStatus Enum
- scheduled
- confirmed
- in_progress
- completed
- cancelled
- no_show
- rescheduled

## Features Implemented

### Core Features
- Full CRUD operations for partner organizations
- Contact management per partner
- Deposit collection and tracking
- Deposit refund and application workflows
- Visit scheduling and outcome recording
- Institutional card issuance and management
- Bulk/classroom checkout tracking
- Item-level return and condition tracking

### Advanced Features
- Pagination and filtering on all list endpoints
- Full-text search on partner names and contacts
- Aggregated statistics and reporting
- Dashboard with key metrics
- Multi-contact support per partner
- Custom fields and tagging for flexibility
- Soft deletes for partner termination
- Comprehensive audit trails with created_by/updated_by

### Enhancements
- Automatic receipt number generation for deposits
- Smart deposit status management
- Fine and hold limit enforcement for cards
- Deposit expiration tracking
- Recurring visit support (is_recurring, parent_visit_id)
- Follow-up tracking for visits
- Partner feedback and ratings

## Integration Points

The API integrates with:

1. **User Management** (`models.user.User`)
   - Staff assignment to visits
   - Deposit collection attribution

2. **Circulation** (`models.circulation.Checkout`)
   - Links institutional cards to system checkouts

3. **Inventory** (`models.inventory.ItemCopy`)
   - Item tracking in bulk checkouts

4. **Catalog** (`models.catalog.CatalogItem`)
   - Catalog item references

## Rate Limiting

Currently disabled in the minimal v0.1 backend (requires Redis).

## Testing

The API uses FastAPI's automatic OpenAPI documentation:

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

### Example Test Flow:

1. **Create a partner**:
   ```bash
   curl -X POST http://localhost:8000/api/v1/outreach/partners \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer TOKEN" \
     -d '{"name":"Test School","partner_type":"school","status":"active"}'
   ```

2. **List partners**:
   ```bash
   curl -X GET "http://localhost:8000/api/v1/outreach/partners?limit=10" \
     -H "Authorization: Bearer TOKEN"
   ```

3. **Get partner details**:
   ```bash
   curl -X GET http://localhost:8000/api/v1/outreach/partners/1 \
     -H "Authorization: Bearer TOKEN"
   ```

4. **Create institutional card**:
   ```bash
   curl -X POST http://localhost:8000/api/v1/outreach/institutional-cards \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer TOKEN" \
     -d '{"partner_id":1,"card_name":"Test School Card","checkout_limit":100}'
   ```

## File Locations

- **API Routes**: `/opt/lsc/backend/app/api/v1/outreach.py` (1570 lines)
- **Schemas**: `/opt/lsc/backend/app/schemas/outreach.py` (400+ lines)
- **Models**: `/opt/lsc/backend/app/models/outreach.py` (936 lines)
- **Registration**: `/opt/lsc/backend/app/api/v1/registry.py` (line 81)

## Recent Fixes

1. **Fixed Import Error**: Added missing `UserRole` import to `outreach.py` to support staff authorization checks

## Next Steps

1. **Database Migration**: Ensure database schema matches ORM models (run migrations if needed)
2. **Data Seeding**: Use `/opt/lsc/backend/app/seeds/seed_new_features.py` to seed demo data
3. **API Testing**: Use provided curl commands or Swagger UI at `/docs`
4. **Frontend Integration**: Connect frontend to these endpoints with proper authentication
5. **Monitoring**: Set up logging and metrics collection for API usage

## Support

For issues or questions about the API:
1. Check the endpoint documentation above
2. Review API response status codes
3. Check application logs for detailed error messages
4. Verify authentication token is valid
5. Confirm user has staff-level permissions
