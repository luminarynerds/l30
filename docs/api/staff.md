# Staff API

## Overview

The Staff API provides endpoints for library staff to manage patrons, perform circulation operations, and handle administrative tasks. All endpoints require staff, admin, or super admin authentication.

**Base Paths:**
- Patron Management: `/api/v1/staff`
- Circulation Operations: `/api/v1/staff`

## Table of Contents

### Patron Management
1. [List Patrons](#list-patrons)
2. [Get Patron Details](#get-patron-details)
3. [Update Patron](#update-patron)
4. [Block/Unblock Patron](#blockunblock-patron)
5. [List Staff](#list-staff)

### Circulation Operations
6. [Staff Checkout](#staff-checkout)
7. [Staff Check-In by ID](#staff-check-in-by-id)
8. [Staff Check-In by Barcode](#staff-check-in-by-barcode)
9. [List All Checkouts](#list-all-checkouts)
10. [Override Renewal](#override-renewal)

### Lost Item Management
11. [Preview Lost Items](#preview-lost-items)
12. [Get Lost Items Count](#get-lost-items-count)
13. [Process Lost Items](#process-lost-items)

---

## Patron Management

### List Patrons

Search and list all patrons with filtering.

**Endpoint:** `GET /api/v1/staff/patrons`

**Authentication:** Required (Staff, Admin, or Super Admin)

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `search` | string | No | Search by name, email, or card number |
| `is_active` | boolean | No | Filter by active status |
| `limit` | integer | No | Max results (default: 50, min: 1, max: 200) |
| `offset` | integer | No | Offset for pagination (default: 0) |

**Response (200 OK):**
```json
{
  "patrons": [
    {
      "id": 42,
      "email": "patron@example.com",
      "first_name": "John",
      "last_name": "Doe",
      "role": "PATRON",
      "is_active": true,
      "library_card": "LSC-A1B2C3D4",
      "phone": "+1-613-555-1234",
      "address": "123 Main St, Ottawa, ON",
      "email_verified": true,
      "track_reading_history": true,
      "created_at": "2024-01-15T10:00:00Z",
      "date_of_birth": null,
      "parental_consent_given": false,
      "deletion_scheduled_for": null
    }
  ],
  "total_count": 150
}
```

**cURL Example:**
```bash
# Search patrons
curl -X GET "http://localhost:8000/api/v1/staff/patrons?search=john" \
  -H "Authorization: Bearer <staff_token>"

# Filter by active status
curl -X GET "http://localhost:8000/api/v1/staff/patrons?is_active=true&limit=100" \
  -H "Authorization: Bearer <staff_token>"
```

**Use Cases:**
- Staff front desk looking up patrons
- Generating patron reports
- Account management

---

### Get Patron Details

Get detailed patron information including checkouts, holds, and fines.

**Endpoint:** `GET /api/v1/staff/patrons/{patron_id}`

**Authentication:** Required (Staff, Admin, or Super Admin)

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `patron_id` | integer | Yes | Patron user ID |

**Response (200 OK):**
```json
{
  "id": 42,
  "email": "patron@example.com",
  "first_name": "John",
  "last_name": "Doe",
  "role": "PATRON",
  "is_active": true,
  "library_card": "LSC-A1B2C3D4",
  "phone": "+1-613-555-1234",
  "address": "123 Main St, Ottawa, ON",
  "email_verified": true,
  "track_reading_history": true,
  "created_at": "2024-01-15T10:00:00Z",
  "checkouts": [
    {
      "id": 123,
      "user_id": 42,
      "item_id": 55,
      "status": "active",
      "checked_out_at": "2024-01-20T10:00:00Z",
      "due_date": "2024-02-10T10:00:00Z",
      "returned_at": null,
      "renewal_count": 0,
      "item_title": "Python Programming",
      "item_author": "John Smith"
    }
  ],
  "holds": [
    {
      "id": 45,
      "user_id": 42,
      "item_id": 60,
      "status": "pending",
      "position": 2,
      "created_at": "2024-01-25T14:00:00Z",
      "notified_at": null,
      "expires_at": null,
      "item_title": "Popular Novel",
      "item_author": "Famous Author"
    }
  ],
  "fines": [
    {
      "id": 10,
      "user_id": 42,
      "checkout_id": 120,
      "fine_type": "overdue",
      "status": "unpaid",
      "amount": 5.00,
      "amount_paid": 0.00,
      "balance": 5.00,
      "description": "Overdue fine: 10 days at $0.50/day",
      "created_at": "2024-01-28T10:00:00Z",
      "paid_at": null
    }
  ],
  "total_fines_owed": 5.00
}
```

**Error (404 Not Found):**
```json
{
  "detail": "Patron not found"
}
```

**cURL Example:**
```bash
curl -X GET "http://localhost:8000/api/v1/staff/patrons/42" \
  -H "Authorization: Bearer <staff_token>"
```

**Use Cases:**
- Comprehensive patron account view
- Troubleshooting patron issues
- Account reconciliation

---

### Update Patron

Update patron profile information.

**Endpoint:** `PUT /api/v1/staff/patrons/{patron_id}`

**Rate Limit:** 30 requests/minute

**Authentication:** Required (Staff, Admin, or Super Admin)

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `patron_id` | integer | Yes | Patron user ID |

**Request Body (all optional):**
```json
{
  "first_name": "John",
  "last_name": "Smith",
  "phone": "+1-613-555-9999",
  "address": "456 Oak Ave, Ottawa, ON",
  "track_reading_history": false
}
```

**Response (200 OK):**
```json
{
  "id": 42,
  "email": "patron@example.com",
  "first_name": "John",
  "last_name": "Smith",
  "role": "PATRON",
  "is_active": true,
  "library_card": "LSC-A1B2C3D4",
  "phone": "+1-613-555-9999",
  "address": "456 Oak Ave, Ottawa, ON",
  "email_verified": true,
  "track_reading_history": false,
  "created_at": "2024-01-15T10:00:00Z"
}
```

**cURL Example:**
```bash
curl -X PUT "http://localhost:8000/api/v1/staff/patrons/42" \
  -H "Authorization: Bearer <staff_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "+1-613-555-9999",
    "address": "456 Oak Ave, Ottawa, ON"
  }'
```

---

### Block/Unblock Patron

Block or unblock a patron account.

**Endpoint:** `POST /api/v1/staff/patrons/{patron_id}/block`

**Rate Limit:** 10 requests/minute

**Authentication:** Required (Staff, Admin, or Super Admin)

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `patron_id` | integer | Yes | Patron user ID |

**Request Body:**
```json
{
  "blocked": true,
  "reason": "Excessive overdue fines"
}
```

**Fields:**
- `blocked` (boolean, required): `true` to block, `false` to unblock
- `reason` (string, optional): Reason for blocking

**Response (200 OK):**
```json
{
  "id": 42,
  "email": "patron@example.com",
  "first_name": "John",
  "last_name": "Doe",
  "role": "PATRON",
  "is_active": false,
  "library_card": "LSC-A1B2C3D4",
  "created_at": "2024-01-15T10:00:00Z"
}
```

**cURL Example:**
```bash
# Block patron
curl -X POST "http://localhost:8000/api/v1/staff/patrons/42/block" \
  -H "Authorization: Bearer <staff_token>" \
  -H "Content-Type: application/json" \
  -d '{"blocked": true, "reason": "Excessive fines"}'

# Unblock patron
curl -X POST "http://localhost:8000/api/v1/staff/patrons/42/block" \
  -H "Authorization: Bearer <staff_token>" \
  -H "Content-Type: application/json" \
  -d '{"blocked": false}'
```

**Notes:**
- Blocked patrons cannot login or use library services
- `is_active` becomes `false` when blocked
- Blocking is reversible

---

### List Staff

List all staff members (staff, admin, super admin roles).

**Endpoint:** `GET /api/v1/staff`

**Authentication:** Required (Staff, Admin, or Super Admin)

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `search` | string | No | Search by name or email |
| `limit` | integer | No | Max results (default: 50, min: 1, max: 200) |
| `offset` | integer | No | Offset for pagination (default: 0) |

**Response (200 OK):**
```json
{
  "staff": [
    {
      "id": 5,
      "email": "librarian@library.org",
      "first_name": "Jane",
      "last_name": "Librarian",
      "role": "STAFF",
      "is_active": true,
      "library_card": null,
      "phone": "+1-613-555-0001",
      "address": null,
      "email_verified": true,
      "created_at": "2023-01-01T10:00:00Z"
    }
  ],
  "total_count": 8
}
```

**cURL Example:**
```bash
curl -X GET "http://localhost:8000/api/v1/staff" \
  -H "Authorization: Bearer <staff_token>"
```

---

## Circulation Operations

### Staff Checkout

Check out an item FOR a patron (staff-initiated checkout).

**Endpoint:** `POST /api/v1/staff/checkout`

**Authentication:** Required (Staff, Admin, or Super Admin)

**Request Body:**
```json
{
  "patron_id": 42,
  "barcode": "30001000001234"
}
```

**Fields:**
- `patron_id` (integer, required): Patron's user ID
- `barcode` (string, required): Item barcode

**Response (200 OK):**
```json
{
  "id": 125,
  "user_id": 42,
  "item_id": 55,
  "status": "active",
  "checked_out_at": "2024-01-28T15:00:00Z",
  "due_date": "2024-02-18T15:00:00Z",
  "returned_at": null,
  "renewal_count": 0,
  "item_title": "Python Programming",
  "item_author": "John Smith"
}
```

**Error (404 Not Found):**
```json
{
  "detail": "Patron not found"
}
```

```json
{
  "detail": "Item not found with that barcode"
}
```

**Error (400 Bad Request):**
```json
{
  "detail": "Patron account is blocked"
}
```

```json
{
  "detail": "Patron checkout limit reached (10/10). Return some items first."
}
```

```json
{
  "detail": "Item is on hold for another patron"
}
```

**cURL Example:**
```bash
curl -X POST "http://localhost:8000/api/v1/staff/checkout" \
  -H "Authorization: Bearer <staff_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "patron_id": 42,
    "barcode": "30001000001234"
  }'
```

**Business Rules:**
- Checks patron's checkout limit based on role
- Validates patron is active
- Handles hold fulfillment if patron has ready hold
- Uses SELECT FOR UPDATE to prevent race conditions
- Due date calculated from patron's loan period

---

### Staff Check-In by ID

Check in an item by checkout ID.

**Endpoint:** `POST /api/v1/staff/checkin/{checkout_id}`

**Authentication:** Required (Staff, Admin, or Super Admin)

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `checkout_id` | integer | Yes | Checkout ID |

**Response (200 OK):**
```json
{
  "id": 125,
  "user_id": 42,
  "item_id": 55,
  "status": "returned",
  "checked_out_at": "2024-01-28T15:00:00Z",
  "due_date": "2024-02-18T15:00:00Z",
  "returned_at": "2024-02-15T10:30:00Z",
  "renewal_count": 0,
  "item_title": "Python Programming",
  "item_author": "John Smith"
}
```

**Error (404 Not Found):**
```json
{
  "detail": "Checkout not found"
}
```

**Error (400 Bad Request):**
```json
{
  "detail": "This checkout is not active"
}
```

**cURL Example:**
```bash
curl -X POST "http://localhost:8000/api/v1/staff/checkin/125" \
  -H "Authorization: Bearer <staff_token>"
```

**Business Rules:**
- Calculates and creates overdue fines if applicable
- Processes expired holds before advancing queue
- Advances hold queue if holds exist
- Sends email notification to next patron if hold becomes ready
- Item becomes `available` or `on_hold` based on queue

---

### Staff Check-In by Barcode

Check in an item by scanning its barcode.

**Endpoint:** `POST /api/v1/staff/checkin-barcode`

**Authentication:** Required (Staff, Admin, or Super Admin)

**Request Body:**
```json
{
  "barcode": "30001000001234"
}
```

**Fields:**
- `barcode` (string, required): Item barcode

**Response (200 OK):**
```json
{
  "message": "Item checked in successfully",
  "checkout": {
    "id": 125,
    "user_id": 42,
    "item_id": 55,
    "status": "returned",
    "checked_out_at": "2024-01-28T15:00:00Z",
    "due_date": "2024-02-18T15:00:00Z",
    "returned_at": "2024-02-15T10:35:00Z",
    "renewal_count": 0,
    "item_title": "Python Programming",
    "item_author": "John Smith"
  }
}
```

**Error (404 Not Found):**
```json
{
  "detail": "Item not found with that barcode"
}
```

```json
{
  "detail": "No active checkout found for this item"
}
```

**cURL Example:**
```bash
curl -X POST "http://localhost:8000/api/v1/staff/checkin-barcode" \
  -H "Authorization: Bearer <staff_token>" \
  -H "Content-Type: application/json" \
  -d '{"barcode": "30001000001234"}'
```

**Use Cases:**
- Staff workstation with barcode scanner
- Quick check-in without looking up checkout ID
- Self-service return kiosk

---

### List All Checkouts

Get all active checkouts with filtering (staff view).

**Endpoint:** `GET /api/v1/staff/checkouts`

**Authentication:** Required (Staff, Admin, or Super Admin)

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `patron_id` | integer | No | Filter by patron ID |
| `status` | string | No | Filter by status: `active`, `overdue`, `returned`, `lost` |
| `overdue_only` | boolean | No | Show only overdue checkouts |
| `limit` | integer | No | Max results (default: 50, min: 1, max: 200) |
| `offset` | integer | No | Offset for pagination (default: 0) |

**Response (200 OK):**
```json
{
  "checkouts": [
    {
      "id": 125,
      "user_id": 42,
      "item_id": 55,
      "status": "overdue",
      "checked_out_at": "2024-01-10T10:00:00Z",
      "due_date": "2024-01-31T10:00:00Z",
      "returned_at": null,
      "renewal_count": 2,
      "item_title": "Python Programming",
      "item_author": "John Smith"
    }
  ],
  "total_count": 150
}
```

**cURL Examples:**
```bash
# Get all active/overdue checkouts
curl -X GET "http://localhost:8000/api/v1/staff/checkouts" \
  -H "Authorization: Bearer <staff_token>"

# Get overdue only
curl -X GET "http://localhost:8000/api/v1/staff/checkouts?overdue_only=true" \
  -H "Authorization: Bearer <staff_token>"

# Get specific patron's checkouts
curl -X GET "http://localhost:8000/api/v1/staff/checkouts?patron_id=42" \
  -H "Authorization: Bearer <staff_token>"

# Filter by status
curl -X GET "http://localhost:8000/api/v1/staff/checkouts?status=overdue&limit=100" \
  -H "Authorization: Bearer <staff_token>"
```

**Use Cases:**
- Generate overdue reports
- Monitor circulation activity
- Track specific patron's checkouts
- Daily checkout statistics

---

### Override Renewal

Staff can renew any checkout, bypassing normal restrictions (holds, renewal limits).

**Endpoint:** `POST /api/v1/staff/override-renew/{checkout_id}`

**Authentication:** Required (Staff, Admin, or Super Admin)

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `checkout_id` | integer | Yes | Checkout ID to renew |

**Response (200 OK):**
```json
{
  "id": 125,
  "user_id": 42,
  "item_id": 55,
  "status": "active",
  "checked_out_at": "2024-01-10T10:00:00Z",
  "due_date": "2024-03-01T16:00:00Z",
  "returned_at": null,
  "renewal_count": 3,
  "item_title": "Python Programming",
  "item_author": "John Smith"
}
```

**Error (404 Not Found):**
```json
{
  "detail": "Checkout not found"
}
```

**Error (400 Bad Request):**
```json
{
  "detail": "Only active checkouts can be renewed"
}
```

**cURL Example:**
```bash
curl -X POST "http://localhost:8000/api/v1/staff/override-renew/125" \
  -H "Authorization: Bearer <staff_token>"
```

**Override Permissions:**
- Bypasses renewal limit (can renew beyond max)
- Bypasses hold restrictions (can renew even if holds exist)
- Useful for special circumstances or patron requests

**Notes:**
- Renewal count is incremented
- New due date calculated from current time (not old due date)
- If overdue, status changes back to `active`

---

## Lost Item Management

### Preview Lost Items

Preview items that would be marked as lost without making changes.

**Endpoint:** `GET /api/v1/staff/lost-items/preview`

**Authentication:** Required (Staff, Admin, or Super Admin)

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `threshold_days` | integer | No | Days overdue before marking lost (default: 90, min: 1, max: 365) |

**Response (200 OK):**
```json
{
  "candidate_count": 5,
  "threshold_days": 90,
  "default_replacement_cost": 25.00,
  "candidates": [
    {
      "checkout_id": 120,
      "item_id": 55,
      "item_title": "Python Programming",
      "item_author": "John Smith",
      "patron_id": 42,
      "patron_name": "John Doe",
      "patron_email": "patron@example.com",
      "days_overdue": 95,
      "due_date": "2023-10-25T10:00:00Z"
    }
  ]
}
```

**cURL Example:**
```bash
# Use default threshold (90 days)
curl -X GET "http://localhost:8000/api/v1/staff/lost-items/preview" \
  -H "Authorization: Bearer <staff_token>"

# Custom threshold
curl -X GET "http://localhost:8000/api/v1/staff/lost-items/preview?threshold_days=60" \
  -H "Authorization: Bearer <staff_token>"
```

---

### Get Lost Items Count

Quick check for how many items would be marked as lost.

**Endpoint:** `GET /api/v1/staff/lost-items/count`

**Authentication:** Required (Staff, Admin, or Super Admin)

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `threshold_days` | integer | No | Days overdue threshold |

**Response (200 OK):**
```json
{
  "count": 5,
  "threshold_days": 90
}
```

**cURL Example:**
```bash
curl -X GET "http://localhost:8000/api/v1/staff/lost-items/count" \
  -H "Authorization: Bearer <staff_token>"
```

---

### Process Lost Items

Process overdue items and mark them as lost with replacement fines.

**Endpoint:** `POST /api/v1/staff/lost-items/process`

**Authentication:** Required (Staff, Admin, or Super Admin)

**Request Body:**
```json
{
  "threshold_days": 90,
  "replacement_cost": 25.00,
  "send_notifications": true,
  "dry_run": false
}
```

**Fields:**
- `threshold_days` (integer, optional): Days overdue threshold (default: configured value)
- `replacement_cost` (decimal, optional): Override replacement cost (default: configured value)
- `send_notifications` (boolean, optional): Send email to patrons (default: true)
- `dry_run` (boolean, optional): Preview without making changes (default: false)

**Response (200 OK):**
```json
{
  "processed_count": 5,
  "total_fines_amount": 125.00,
  "notifications_sent": 4,
  "notifications_failed": 1,
  "items": [
    {
      "checkout_id": 120,
      "item_id": 55,
      "item_title": "Python Programming",
      "patron_id": 42,
      "patron_name": "John Doe",
      "patron_email": "patron@example.com",
      "days_overdue": 95,
      "fine_amount": 25.00,
      "fine_id": 150,
      "notification_sent": true
    }
  ],
  "errors": []
}
```

**cURL Examples:**
```bash
# Dry run (preview)
curl -X POST "http://localhost:8000/api/v1/staff/lost-items/process" \
  -H "Authorization: Bearer <staff_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "threshold_days": 90,
    "dry_run": true
  }'

# Process for real
curl -X POST "http://localhost:8000/api/v1/staff/lost-items/process" \
  -H "Authorization: Bearer <staff_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "threshold_days": 90,
    "replacement_cost": 25.00,
    "send_notifications": true,
    "dry_run": false
  }'

# Process without notifications
curl -X POST "http://localhost:8000/api/v1/staff/lost-items/process" \
  -H "Authorization: Bearer <staff_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "send_notifications": false
  }'
```

**What This Does:**
1. Finds all checkouts overdue by threshold days
2. Updates checkout status to `lost`
3. Updates catalog item status to `lost`
4. Creates `lost_item` fine for replacement cost
5. Optionally sends email notification to patrons
6. Returns detailed report of actions taken

**Use Cases:**
- Monthly lost item processing
- Quarterly inventory reconciliation
- Annual cleanup of overdue items

---

## Common Staff Workflows

### Front Desk Checkout Workflow

```bash
# 1. Look up patron
curl -X GET "http://localhost:8000/api/v1/staff/patrons?search=john+doe" \
  -H "Authorization: Bearer <staff_token>"

# 2. View patron details (check for blocks/fines)
curl -X GET "http://localhost:8000/api/v1/staff/patrons/42" \
  -H "Authorization: Bearer <staff_token>"

# 3. Scan item barcode and checkout
curl -X POST "http://localhost:8000/api/v1/staff/checkout" \
  -H "Authorization: Bearer <staff_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "patron_id": 42,
    "barcode": "30001000001234"
  }'
```

### Check-In and Hold Processing

```bash
# 1. Scan item barcode
curl -X POST "http://localhost:8000/api/v1/staff/checkin-barcode" \
  -H "Authorization: Bearer <staff_token>" \
  -H "Content-Type: application/json" \
  -d '{"barcode": "30001000001234"}'

# (System automatically advances hold queue and notifies next patron)

# 2. Item now shows as "on hold" for next patron
```

### Overdue Management

```bash
# 1. Get all overdue checkouts
curl -X GET "http://localhost:8000/api/v1/staff/checkouts?overdue_only=true&limit=200" \
  -H "Authorization: Bearer <staff_token>"

# 2. Preview lost item candidates
curl -X GET "http://localhost:8000/api/v1/staff/lost-items/preview?threshold_days=90" \
  -H "Authorization: Bearer <staff_token>"

# 3. Process lost items (dry run first)
curl -X POST "http://localhost:8000/api/v1/staff/lost-items/process" \
  -H "Authorization: Bearer <staff_token>" \
  -H "Content-Type: application/json" \
  -d '{"threshold_days": 90, "dry_run": true}'

# 4. Process for real
curl -X POST "http://localhost:8000/api/v1/staff/lost-items/process" \
  -H "Authorization: Bearer <staff_token>" \
  -H "Content-Type: application/json" \
  -d '{"threshold_days": 90, "send_notifications": true}'
```

### Patron Account Management

```bash
# 1. Search and find patron
curl -X GET "http://localhost:8000/api/v1/staff/patrons?search=patron@example.com" \
  -H "Authorization: Bearer <staff_token>"

# 2. View full account details
curl -X GET "http://localhost:8000/api/v1/staff/patrons/42" \
  -H "Authorization: Bearer <staff_token>"

# 3. Update contact information
curl -X PUT "http://localhost:8000/api/v1/staff/patrons/42" \
  -H "Authorization: Bearer <staff_token>" \
  -H "Content-Type: application/json" \
  -d '{"phone": "+1-613-555-9999", "address": "New Address"}'

# 4. Block account if needed
curl -X POST "http://localhost:8000/api/v1/staff/patrons/42/block" \
  -H "Authorization: Bearer <staff_token>" \
  -H "Content-Type: application/json" \
  -d '{"blocked": true, "reason": "Excessive fines"}'
```

---

## Security Notes

### Authentication
- All staff endpoints require Bearer token authentication
- Token must belong to user with Staff, Admin, or Super Admin role
- Insufficient permissions return 403 Forbidden

### Rate Limiting
- Most endpoints: Standard rate limits
- Update operations: 30 requests/minute
- Block operations: 10 requests/minute

### Audit Logging
- All staff operations should be logged for compliance
- Include staff user ID, patron ID, and action performed
- Timestamp and IP address for security auditing

### Data Protection
- Staff can view patron personal information
- Follow GDPR/privacy regulations
- Staff training required on data handling
