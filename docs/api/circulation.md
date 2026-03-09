# Circulation API

## Overview

The Circulation API manages patron checkout, checkin, holds, renewals, and fines. These are patron-facing endpoints that allow library users to manage their borrowed items and holds.

**Base Path:** `/api/v1/circulation`

## Table Of Contents

1. [Checkout Item](#checkout-item)
2. [Check In Item](#check-in-item)
3. [Return Item](#return-item)
4. [Renew Item](#renew-item)
5. [Get Active Checkouts](#get-active-checkouts)
6. [Get Checkout History](#get-checkout-history)
7. [Place Hold](#place-hold)
8. [Get Holds](#get-holds)
9. [Cancel Hold](#cancel-hold)
10. [Get Fines](#get-fines)
11. [Get Fines Summary](#get-fines-summary)
12. [Background Jobs](#background-jobs)

---

## Checkout Item

Checkout an item from the library. Automatically handles hold fulfillment if patron has a ready hold.

**Endpoint:** `POST /api/v1/circulation/checkout`

**Authentication:** Required (Patron, Staff, or Admin)

### Request Body

```json
{
  "item_id": 42
}
```

**Fields:**
- `item_id` (integer, required): ID of the catalog item to checkout

### Response

**Success (200 OK):**
```json
{
  "id": 123,
  "user_id": 5,
  "item_id": 42,
  "status": "active",
  "checked_out_at": "2024-01-28T10:00:00Z",
  "due_date": "2024-02-18T10:00:00Z",
  "returned_at": null,
  "renewal_count": 0,
  "item_title": "Python Programming for Beginners",
  "item_author": "John Smith"
}
```

**Error (403 Forbidden - Outstanding Fines):**
```json
{
  "detail": "Outstanding fines ($25.50) exceed limit. Please pay fines before checking out."
}
```

**Error (400 Bad Request - Checkout Limit):**
```json
{
  "detail": "You have 10 items checked out, which is your maximum. Return an item first. View your checkouts at: My Account > Checkouts"
}
```

**Error (400 Bad Request - Item Not Available):**
```json
{
  "detail": "Item is not available for checkout"
}
```

**Error (400 Bad Request - Already Checked Out):**
```json
{
  "detail": "You already have this item checked out"
}
```

### cURL Example

```bash
curl -X POST "http://localhost:8000/api/v1/circulation/checkout" \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{"item_id": 42}'
```

### Business Rules

1. **Fine Block**: Patrons with outstanding fines over $10.00 cannot checkout
2. **Checkout Limit**: Default 10 items (varies by patron role)
3. **Loan Period**: Default 21 days (varies by patron role)
4. **Hold Priority**: If item is on hold and patron has ready hold, it's automatically fulfilled
5. **Status Update**: Item status changes from `available` to `checked_out`

### Notes

- Catalog cache is invalidated when item status changes
- Due date is automatically calculated based on patron's loan period
- Hold fulfillment is automatic if patron has ready hold for the item

---

## Check In Item

Return a checked out item using the checkin endpoint (alternative to POST /return/{id}).

**Endpoint:** `POST /api/v1/circulation/checkin`

**Authentication:** Required (Patron, Staff, or Admin)

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `checkout_id` | integer | Yes | ID of the checkout to return |

### Response

**Success (200 OK):**
```json
{
  "id": 123,
  "user_id": 5,
  "item_id": 42,
  "status": "returned",
  "checked_out_at": "2024-01-28T10:00:00Z",
  "due_date": "2024-02-18T10:00:00Z",
  "returned_at": "2024-02-15T14:30:00Z",
  "renewal_count": 0,
  "item_title": "Python Programming for Beginners",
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

### cURL Example

```bash
curl -X POST "http://localhost:8000/api/v1/circulation/checkin?checkout_id=123" \
  -H "Authorization: Bearer <access_token>"
```

### Business Rules

1. **Hold Processing**: If there's a pending hold, item status changes to `on_hold` and next patron is notified
2. **Overdue Fines**: Automatically calculated and created if item is overdue
3. **Status Update**: Checkout status changes to `returned`
4. **Item Availability**: If no holds pending, item becomes `available`

---

## Return Item

Return a checked out item (primary return endpoint).

**Endpoint:** `POST /api/v1/circulation/return/{checkout_id}`

**Authentication:** Required (Patron, Staff, or Admin)

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `checkout_id` | integer | Yes | ID of the checkout to return |

### Response

**Success (200 OK):**
```json
{
  "id": 123,
  "user_id": 5,
  "item_id": 42,
  "status": "returned",
  "checked_out_at": "2024-01-28T10:00:00Z",
  "due_date": "2024-02-18T10:00:00Z",
  "returned_at": "2024-02-15T14:30:00Z",
  "renewal_count": 1,
  "item_title": "Python Programming for Beginners",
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

### cURL Example

```bash
curl -X POST "http://localhost:8000/api/v1/circulation/return/123" \
  -H "Authorization: Bearer <access_token>"
```

### Notes

- Identical functionality to `/checkin` endpoint
- Uses database row locking (SELECT FOR UPDATE) to prevent race conditions
- Automatically processes hold queue
- Catalog cache is invalidated

---

## Renew Item

Renew a checkout to extend the due date.

**Endpoint:** `POST /api/v1/circulation/renew/{checkout_id}`

**Authentication:** Required (Patron, Staff, or Admin)

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `checkout_id` | integer | Yes | ID of the checkout to renew |

### Response

**Success (200 OK):**
```json
{
  "id": 123,
  "user_id": 5,
  "item_id": 42,
  "status": "active",
  "checked_out_at": "2024-01-28T10:00:00Z",
  "due_date": "2024-03-11T10:00:00Z",
  "returned_at": null,
  "renewal_count": 1,
  "item_title": "Python Programming for Beginners",
  "item_author": "John Smith"
}
```

**Error (404 Not Found):**
```json
{
  "detail": "Checkout not found"
}
```

**Error (400 Bad Request - Renewal Limit):**
```json
{
  "detail": "Maximum 3 renewals reached. Please return the item."
}
```

**Error (400 Bad Request - Item On Hold):**
```json
{
  "detail": "Item has holds. Cannot renew. Please return item for next patron."
}
```

**Error (403 Forbidden - Outstanding Fines):**
```json
{
  "detail": "Outstanding fines ($15.75) exceed limit. Please pay fines before renewing."
}
```

**Error (400 Bad Request - Not Active):**
```json
{
  "detail": "Only active checkouts can be renewed"
}
```

### cURL Example

```bash
curl -X POST "http://localhost:8000/api/v1/circulation/renew/123" \
  -H "Authorization: Bearer <access_token>"
```

### Business Rules

1. **Renewal Limit**: Default 3 renewals (varies by patron role)
2. **Hold Restriction**: Cannot renew if item has pending holds
3. **Fine Block**: Cannot renew with outstanding fines over $10.00
4. **Due Date Extension**: New due date = current date + loan period (not extended from old due date)
5. **Overdue Handling**: If overdue, renewal clears overdue status and calculates new due date from today

### Notes

- Renewal count is incremented
- If overdue, status changes from `overdue` back to `active`
- Uses database locking to prevent concurrent renewal issues

---

## Get Active Checkouts

Get current user's active checkouts (items currently borrowed).

**Endpoint:** `GET /api/v1/circulation/checkouts` or `GET /api/v1/circulation/checkouts/active`

**Authentication:** Required (Patron, Staff, or Admin)

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `page` | integer | No | Page number (default: 1, min: 1) |
| `per_page` | integer | No | Items per page (default: 50, min: 1, max: 100) |

### Response

**Success (200 OK):**
```json
[
  {
    "id": 123,
    "user_id": 5,
    "item_id": 42,
    "status": "active",
    "checked_out_at": "2024-01-28T10:00:00Z",
    "due_date": "2024-02-18T10:00:00Z",
    "returned_at": null,
    "renewal_count": 0,
    "item_title": "Python Programming for Beginners",
    "item_author": "John Smith"
  },
  {
    "id": 124,
    "user_id": 5,
    "item_id": 55,
    "status": "overdue",
    "checked_out_at": "2024-01-10T10:00:00Z",
    "due_date": "2024-01-31T10:00:00Z",
    "returned_at": null,
    "renewal_count": 2,
    "item_title": "Advanced JavaScript",
    "item_author": "Jane Developer"
  }
]
```

### cURL Example

```bash
# Get first page (50 items)
curl -X GET "http://localhost:8000/api/v1/circulation/checkouts" \
  -H "Authorization: Bearer <access_token>"

# Paginated
curl -X GET "http://localhost:8000/api/v1/circulation/checkouts?page=1&per_page=20" \
  -H "Authorization: Bearer <access_token>"

# Alternative endpoint
curl -X GET "http://localhost:8000/api/v1/circulation/checkouts/active" \
  -H "Authorization: Bearer <access_token>"
```

### Notes

- Returns only `active` and `overdue` checkouts
- Sorted by due date (soonest first)
- Automatically checks and creates overdue fines when fetching
- Both endpoints are identical
- Pagination added for performance with large checkout histories

---

## Get Checkout History

Get patron's complete checkout history (all past and present checkouts).

**Endpoint:** `GET /api/v1/circulation/history`

**Authentication:** Required (Patron, Staff, or Admin)

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `limit` | integer | No | Max items to return (default: 50) |
| `offset` | integer | No | Offset for pagination (default: 0) |

### Response

**Success (200 OK):**
```json
[
  {
    "id": 125,
    "user_id": 5,
    "item_id": 42,
    "status": "returned",
    "checked_out_at": "2024-01-15T10:00:00Z",
    "due_date": "2024-02-05T10:00:00Z",
    "returned_at": "2024-02-03T14:20:00Z",
    "renewal_count": 1,
    "item_title": "Python Programming",
    "item_author": "John Smith"
  },
  {
    "id": 124,
    "user_id": 5,
    "item_id": 38,
    "status": "returned",
    "checked_out_at": "2024-01-01T09:00:00Z",
    "due_date": "2024-01-22T09:00:00Z",
    "returned_at": "2024-01-20T11:15:00Z",
    "renewal_count": 0,
    "item_title": "JavaScript Basics",
    "item_author": "Jane Developer"
  }
]
```

**Empty Response (History Disabled):**
```json
[]
```

### cURL Example

```bash
# Get last 50 items
curl -X GET "http://localhost:8000/api/v1/circulation/history" \
  -H "Authorization: Bearer <access_token>"

# Paginated
curl -X GET "http://localhost:8000/api/v1/circulation/history?limit=100&offset=50" \
  -H "Authorization: Bearer <access_token>"
```

### Privacy Features

- Returns empty list if patron has disabled reading history tracking
- Patrons can disable via profile: `track_reading_history: false`
- History includes all checkout statuses (active, returned, lost, etc.)
- Sorted by checkout date (newest first)

---

## Place Hold

Place a hold on an item that's currently checked out or unavailable.

**Endpoint:** `POST /api/v1/circulation/holds`

**Authentication:** Required (Patron, Staff, or Admin)

### Request Body

```json
{
  "item_id": 42
}
```

**Fields:**
- `item_id` (integer, required): ID of the catalog item to place hold on

### Response

**Success (200 OK):**
```json
{
  "id": 45,
  "user_id": 5,
  "item_id": 42,
  "status": "pending",
  "position": 3,
  "created_at": "2024-01-28T15:00:00Z",
  "notified_at": null,
  "expires_at": null,
  "item_title": "Python Programming for Beginners",
  "item_author": "John Smith"
}
```

**Success - Immediately Ready (200 OK):**
```json
{
  "id": 46,
  "user_id": 5,
  "item_id": 43,
  "status": "ready",
  "position": 1,
  "created_at": "2024-01-28T15:00:00Z",
  "notified_at": "2024-01-28T15:00:00Z",
  "expires_at": "2024-02-04T15:00:00Z",
  "item_title": "Available Book",
  "item_author": "Author Name"
}
```

**Error (400 Bad Request - Hold Limit):**
```json
{
  "detail": "You have 5 items on hold, which is your maximum of 5. To place a new hold, cancel at least 1 existing hold first. Go to My Account > Holds to manage your holds."
}
```

**Error (403 Forbidden - Outstanding Fines):**
```json
{
  "detail": "Outstanding fines ($12.00) exceed limit. Please pay fines before placing holds."
}
```

**Error (400 Bad Request - Already Have Hold):**
```json
{
  "detail": "You already have a hold on this item"
}
```

**Error (400 Bad Request - Already Checked Out):**
```json
{
  "detail": "You already have this item checked out"
}
```

**Error (404 Not Found):**
```json
{
  "detail": "Item not found"
}
```

### cURL Example

```bash
curl -X POST "http://localhost:8000/api/v1/circulation/holds" \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{"item_id": 42}'
```

### Hold Status Lifecycle

1. **pending**: In queue, waiting for item to become available
2. **ready**: Item available for pickup, patron notified
3. **fulfilled**: Patron checked out the item
4. **expired**: Hold expired (patron didn't pick up within 7 days)
5. **cancelled**: Patron cancelled the hold

### Business Rules

1. **Hold Limit**: Default 5 holds (varies by patron role)
2. **Fine Block**: Cannot place holds with outstanding fines over $10.00
3. **Queue Position**: Automatically assigned based on existing holds
4. **Ready Status**: If item is available, hold is immediately `ready`
5. **Expiry**: Ready holds expire after 7 days if not picked up
6. **Notifications**: Email sent when hold becomes ready

### Notes

- Uses SELECT FOR UPDATE to prevent race conditions on queue position
- Expired holds are automatically processed
- Item status changes to `on_hold` when first hold is placed
- Catalog cache is invalidated

---

## Get Holds

Get current user's active holds.

**Endpoint:** `GET /api/v1/circulation/holds` or `GET /api/v1/circulation/holds/active`

**Authentication:** Required (Patron, Staff, or Admin)

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `page` | integer | No | Page number (default: 1, min: 1) |
| `per_page` | integer | No | Items per page (default: 50, min: 1, max: 100) |

### Response

**Success (200 OK):**
```json
[
  {
    "id": 45,
    "user_id": 5,
    "item_id": 42,
    "status": "ready",
    "position": 1,
    "created_at": "2024-01-20T10:00:00Z",
    "notified_at": "2024-01-28T10:00:00Z",
    "expires_at": "2024-02-04T10:00:00Z",
    "item_title": "Popular Book",
    "item_author": "Famous Author"
  },
  {
    "id": 46,
    "user_id": 5,
    "item_id": 55,
    "status": "pending",
    "position": 3,
    "created_at": "2024-01-25T14:00:00Z",
    "notified_at": null,
    "expires_at": null,
    "item_title": "Bestseller Novel",
    "item_author": "Popular Writer"
  }
]
```

### cURL Example

```bash
# Get all active holds
curl -X GET "http://localhost:8000/api/v1/circulation/holds" \
  -H "Authorization: Bearer <access_token>"

# Paginated
curl -X GET "http://localhost:8000/api/v1/circulation/holds?page=1&per_page=20" \
  -H "Authorization: Bearer <access_token>"

# Alternative endpoint
curl -X GET "http://localhost:8000/api/v1/circulation/holds/active" \
  -H "Authorization: Bearer <access_token>"
```

### Notes

- Returns only `pending` and `ready` holds
- Sorted by creation date (oldest first)
- Automatically checks and expires old holds when fetching
- Position indicates queue position (1 = next to get item)
- Both endpoints are identical

---

## Cancel Hold

Cancel a pending or ready hold.

**Endpoint:** `DELETE /api/v1/circulation/holds/{hold_id}`

**Authentication:** Required (Patron, Staff, or Admin)

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `hold_id` | integer | Yes | ID of the hold to cancel |

### Response

**Success (200 OK):**
```json
{
  "ok": true,
  "message": "Hold cancelled successfully"
}
```

**Error (404 Not Found):**
```json
{
  "detail": "Hold not found"
}
```

**Error (400 Bad Request):**
```json
{
  "detail": "Hold cannot be cancelled"
}
```

### cURL Example

```bash
curl -X DELETE "http://localhost:8000/api/v1/circulation/holds/45" \
  -H "Authorization: Bearer <access_token>"
```

### Business Rules

1. **Queue Update**: Other patrons move up in queue (positions decremented)
2. **Next Hold**: If cancelled hold was `ready`, next pending hold becomes `ready`
3. **Item Status**: If no more holds, item becomes `available`
4. **Cannot Cancel**: Fulfilled or expired holds cannot be cancelled

### Notes

- Uses database locking to prevent race conditions
- Automatically advances hold queue
- Catalog cache invalidated if item status changes
- Next patron is notified if their hold becomes ready

---

## Get Fines

Get current user's fines (paid and unpaid).

**Endpoint:** `GET /api/v1/circulation/fines`

**Authentication:** Required (Patron, Staff, or Admin)

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `include_paid` | boolean | No | Include paid fines (default: true) |
| `page` | integer | No | Page number (default: 1, min: 1) |
| `per_page` | integer | No | Items per page (default: 50, min: 1, max: 100) |

### Response

**Success (200 OK):**
```json
[
  {
    "id": 10,
    "user_id": 5,
    "checkout_id": 123,
    "fine_type": "overdue",
    "status": "unpaid",
    "amount": 5.00,
    "amount_paid": 0.00,
    "balance": 5.00,
    "description": "Overdue fine: 10 days at $0.50/day",
    "notes": null,
    "created_at": "2024-01-28T10:00:00Z",
    "updated_at": "2024-01-28T10:00:00Z",
    "paid_at": null,
    "waived_at": null,
    "waived_by_id": null,
    "item_title": "Python Programming",
    "item_author": "John Smith"
  },
  {
    "id": 9,
    "user_id": 5,
    "checkout_id": 120,
    "fine_type": "overdue",
    "status": "paid",
    "amount": 3.00,
    "amount_paid": 3.00,
    "balance": 0.00,
    "description": "Overdue fine: 6 days at $0.50/day",
    "notes": "Paid via cash",
    "created_at": "2024-01-15T10:00:00Z",
    "updated_at": "2024-01-20T14:30:00Z",
    "paid_at": "2024-01-20T14:30:00Z",
    "waived_at": null,
    "waived_by_id": null,
    "item_title": "JavaScript Basics",
    "item_author": "Jane Developer"
  }
]
```

### cURL Example

```bash
# Get all fines (paid and unpaid)
curl -X GET "http://localhost:8000/api/v1/circulation/fines" \
  -H "Authorization: Bearer <access_token>"

# Get only unpaid fines
curl -X GET "http://localhost:8000/api/v1/circulation/fines?include_paid=false" \
  -H "Authorization: Bearer <access_token>"

# Paginated
curl -X GET "http://localhost:8000/api/v1/circulation/fines?page=1&per_page=20" \
  -H "Authorization: Bearer <access_token>"
```

### Fine Types

- `overdue`: Daily overdue fines ($0.50/day default)
- `lost`: Lost item replacement cost
- `damage`: Damage repair/replacement fee
- `other`: Miscellaneous fees

### Fine Status

- `unpaid`: Balance owed
- `partial`: Partially paid
- `paid`: Fully paid
- `waived`: Waived by staff

### Notes

- Automatically checks active checkouts for new overdue fines
- Sorted by creation date (newest first)
- Balance = amount - amount_paid
- Includes item details for context

---

## Get Fines Summary

Get summary of user's fine balances.

**Endpoint:** `GET /api/v1/circulation/fines/summary`

**Authentication:** Required (Patron, Staff, or Admin)

### Response

**Success (200 OK):**
```json
{
  "total_outstanding": 15.50,
  "total_paid": 12.00,
  "outstanding_count": 3,
  "paid_count": 8
}
```

**Fields:**
- `total_outstanding` (decimal): Total unpaid balance
- `total_paid` (decimal): Total amount paid all-time
- `outstanding_count` (integer): Number of unpaid/partial fines
- `paid_count` (integer): Number of fully paid/waived fines

### cURL Example

```bash
curl -X GET "http://localhost:8000/api/v1/circulation/fines/summary" \
  -H "Authorization: Bearer <access_token>"
```

### Use Cases

- Display fine balance in user dashboard
- Check if patron can checkout/place holds (blocked at $10+)
- Financial reporting

---

## Background Jobs

These endpoints are for system administrators to run periodic maintenance tasks.

### Process Expired Holds

Process all expired holds system-wide.

**Endpoint:** `POST /api/v1/circulation/jobs/process-expired-holds`

**Authentication:** Required (Admin or Super Admin only)

### Response

**Success (200 OK):**
```json
{
  "ok": true,
  "message": "Processed 5 expired hold(s)",
  "expired_holds_processed": 5,
  "triggered_by": "admin@library.org"
}
```

### cURL Example

```bash
curl -X POST "http://localhost:8000/api/v1/circulation/jobs/process-expired-holds" \
  -H "Authorization: Bearer <admin_access_token>"
```

### Notes

- Should be run by cron/scheduler every 15-60 minutes
- Transitions expired holds to `expired` status
- Advances hold queue for affected items
- Invalidates catalog cache if items processed

### Process Overdue Fines

Update fines for all overdue checkouts.

**Endpoint:** `POST /api/v1/circulation/jobs/process-overdue-fines`

**Authentication:** Required (Admin or Super Admin only)

### Response

**Success (200 OK):**
```json
{
  "ok": true,
  "message": "Processed 25 overdue checkout(s)",
  "checkouts_processed": 25,
  "fines_created": 8,
  "fines_updated": 17,
  "reading_minutes_added": 1200,
  "triggered_by": "admin@library.org"
}
```

### cURL Example

```bash
curl -X POST "http://localhost:8000/api/v1/circulation/jobs/process-overdue-fines" \
  -H "Authorization: Bearer <admin_access_token>"
```

### Notes

- Should be run daily (e.g., at midnight)
- Creates new overdue fines for newly overdue items
- Updates existing fines as items become more overdue
- Adds reading minutes for gamification
- Uses eager loading to prevent N+1 queries

---

## Common Workflows

### Patron Checkout Flow

```bash
# 1. Search for item
curl -X GET "http://localhost:8000/api/v1/catalog?q=python+programming"

# 2. View item details
curl -X GET "http://localhost:8000/api/v1/catalog/42"

# 3. Checkout item
curl -X POST "http://localhost:8000/api/v1/circulation/checkout" \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"item_id": 42}'

# 4. View checkouts
curl -X GET "http://localhost:8000/api/v1/circulation/checkouts" \
  -H "Authorization: Bearer <token>"
```

### Patron Hold Flow

```bash
# 1. Try to checkout (item unavailable)
curl -X POST "http://localhost:8000/api/v1/circulation/checkout" \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"item_id": 42}'

# 2. Place hold instead
curl -X POST "http://localhost:8000/api/v1/circulation/holds" \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"item_id": 42}'

# 3. Check hold status
curl -X GET "http://localhost:8000/api/v1/circulation/holds" \
  -H "Authorization: Bearer <token>"

# 4. When notified hold is ready, checkout
curl -X POST "http://localhost:8000/api/v1/circulation/checkout" \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"item_id": 42}'
```

### Renewal Flow

```bash
# 1. View checkouts (check due dates)
curl -X GET "http://localhost:8000/api/v1/circulation/checkouts" \
  -H "Authorization: Bearer <token>"

# 2. Renew item before due date
curl -X POST "http://localhost:8000/api/v1/circulation/renew/123" \
  -H "Authorization: Bearer <token>"

# 3. Confirm new due date
curl -X GET "http://localhost:8000/api/v1/circulation/checkouts" \
  -H "Authorization: Bearer <token>"
```

### Return and Fine Check Flow

```bash
# 1. Return item
curl -X POST "http://localhost:8000/api/v1/circulation/return/123" \
  -H "Authorization: Bearer <token>"

# 2. Check for fines
curl -X GET "http://localhost:8000/api/v1/circulation/fines/summary" \
  -H "Authorization: Bearer <token>"

# 3. View fine details
curl -X GET "http://localhost:8000/api/v1/circulation/fines?include_paid=false" \
  -H "Authorization: Bearer <token>"
```

---

## OverDrive Webhooks

> **Note:** OverDrive integration was sunset in February 2026. This documentation is preserved for reference. The library now uses Palace Project as its primary digital content platform.

Receive real-time notifications from OverDrive about patron hold status, checkout expiration, and other circulation events.

**Endpoint:** `POST /api/v1/webhooks/overdrive/notify`

**Authentication:** HMAC-SHA256 signature verification (see Security section)

### Supported Event Types

| Event | Description |
|-------|-------------|
| `hold.ready` | Notifies patron that their hold is ready for pickup |
| `checkout.expiring` | Reminds patron that their checkout is about to expire (24 hours before due date) |
| `checkout.expired` | Notifies patron that their checkout has expired and is overdue |
| `hold.expired` | Notifies patron that their hold has expired (not picked up within 7 days) |

### Security

OverDrive signs all webhook requests with an HMAC-SHA256 signature to ensure request authenticity.

**Header:** `X-OverDrive-Signature`

**Verification Process:**
1. Extract the signature from the `X-OverDrive-Signature` header
2. Compute HMAC-SHA256 of the raw request body using your webhook secret as the key
3. Compare computed signature with provided signature (constant-time comparison)

**Configuration:**

Set your webhook secret via environment variable:

```bash
OVERDRIVE_WEBHOOK_SECRET=your_webhook_secret_here
```

**Verification Example (Python):**
```python
import hmac
import hashlib

def verify_overdrive_signature(request_body, signature, secret):
    computed_sig = hmac.new(
        secret.encode(),
        request_body,
        hashlib.sha256
    ).hexdigest()
    return hmac.compare_digest(computed_sig, signature)
```

### Request Body Structure

**Hold Ready Event Example:**
```json
{
  "event_type": "hold.ready",
  "event_id": "evt_1234567890",
  "timestamp": "2024-01-28T15:30:00Z",
  "patron": {
    "external_id": "pat_5",
    "email": "patron@example.com",
    "name": "John Doe"
  },
  "hold": {
    "hold_id": "hold_45",
    "item_id": "item_42",
    "item_title": "Python Programming for Beginners",
    "item_author": "John Smith",
    "pickup_location": "Downtown Library",
    "expiry_date": "2024-02-04T15:30:00Z"
  }
}
```

**Checkout Expiring Event Example:**
```json
{
  "event_type": "checkout.expiring",
  "event_id": "evt_1234567891",
  "timestamp": "2024-02-17T10:00:00Z",
  "patron": {
    "external_id": "pat_5",
    "email": "patron@example.com",
    "name": "John Doe"
  },
  "checkout": {
    "checkout_id": "chk_123",
    "item_id": "item_42",
    "item_title": "Python Programming for Beginners",
    "item_author": "John Smith",
    "due_date": "2024-02-18T10:00:00Z",
    "days_until_expiry": 1
  }
}
```

**Checkout Expired Event Example:**
```json
{
  "event_type": "checkout.expired",
  "event_id": "evt_1234567892",
  "timestamp": "2024-02-18T11:00:00Z",
  "patron": {
    "external_id": "pat_5",
    "email": "patron@example.com",
    "name": "John Doe"
  },
  "checkout": {
    "checkout_id": "chk_123",
    "item_id": "item_42",
    "item_title": "Python Programming for Beginners",
    "item_author": "John Smith",
    "due_date": "2024-02-18T10:00:00Z",
    "days_overdue": 1
  }
}
```

**Hold Expired Event Example:**
```json
{
  "event_type": "hold.expired",
  "event_id": "evt_1234567893",
  "timestamp": "2024-02-04T15:31:00Z",
  "patron": {
    "external_id": "pat_5",
    "email": "patron@example.com",
    "name": "John Doe"
  },
  "hold": {
    "hold_id": "hold_45",
    "item_id": "item_42",
    "item_title": "Python Programming for Beginners",
    "item_author": "John Smith",
    "expiry_date": "2024-02-04T15:30:00Z"
  }
}
```

### Response

**Success (200 OK):**
```json
{
  "ok": true,
  "message": "Processed hold.ready"
}
```

**Fields:**
- `ok` (boolean): Indicates successful webhook processing
- `message` (string): Summary of processed event

**Error (400 Bad Request - Invalid Signature):**
```json
{
  "detail": "Invalid webhook signature"
}
```

**Error (400 Bad Request - Malformed Payload):**
```json
{
  "detail": "Invalid event payload"
}
```

### cURL Example

```bash
curl -X POST "http://localhost:8000/api/v1/webhooks/overdrive/notify" \
  -H "X-OverDrive-Signature: abc123def456..." \
  -H "Content-Type: application/json" \
  -d '{
    "event_type": "hold.ready",
    "event_id": "evt_1234567890",
    "timestamp": "2024-01-28T15:30:00Z",
    "patron": {
      "external_id": "pat_5",
      "email": "patron@example.com",
      "name": "John Doe"
    },
    "hold": {
      "hold_id": "hold_45",
      "item_id": "item_42",
      "item_title": "Python Programming for Beginners",
      "item_author": "John Smith",
      "pickup_location": "Downtown Library",
      "expiry_date": "2024-02-04T15:30:00Z"
    }
  }'
```

### Error Handling

**Invalid Signatures:**
- Webhook is rejected with 400 Bad Request
- No action is taken on the patron's account
- OverDrive retry policy applies (typically 3-5 retries with exponential backoff)

**Malformed Events:**
- Invalid event types or missing required fields return 400 Bad Request
- Event is not processed
- Check webhook configuration and OverDrive integration

**Duplicate Events:**
- Events are idempotent based on `event_id`
- Retried webhooks with same `event_id` are processed only once
- Prevents double notifications or status updates

**Processing Failures:**
- If internal error occurs, return 500 Internal Server Error
- OverDrive will retry the webhook
- Check application logs for details

### Notes

- All timestamps are in ISO 8601 format (UTC)
- Webhook delivery is not guaranteed; implement eventual consistency patterns
- Webhooks are processed asynchronously to prevent blocking responses
- Event processing creates appropriate notifications to patrons (email, SMS, push)
- Hold ready events trigger automatic notification to patron

---

## Error Handling

### Fine Blocks

Patrons with outstanding fines over $10.00 cannot:
- Checkout items
- Place holds
- Renew items

Response:
```json
{
  "detail": "Outstanding fines ($15.50) exceed limit. Please pay fines before [action]."
}
```

### Limits Exceeded

Various limits apply:
- Checkout limit (default 10)
- Hold limit (default 5)
- Renewal limit (default 3)

Response examples:
```json
{
  "detail": "You have 10 items checked out, which is your maximum. Return an item first."
}
```

```json
{
  "detail": "Maximum 3 renewals reached. Please return the item."
}
```

### Concurrency Protection

All critical operations use database row locking (SELECT FOR UPDATE) to prevent race conditions:

- Checkout (prevents double-checkout)
- Hold placement (prevents queue position conflicts)
- Hold cancellation (prevents queue corruption)
- Renewal (prevents concurrent renewals)

This ensures data integrity under concurrent load.

---

**Last Updated:** January 30, 2026

**Documentation Version:** 1.0

**Next Review:** July 30, 2026
