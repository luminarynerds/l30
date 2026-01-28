# API Schemas

## Overview

This document describes all request and response data models used in the Lakeside Community Library API. All schemas use JSON format and follow Pydantic validation rules.

## Table of Contents

1. [User Schemas](#user-schemas)
2. [Catalog Schemas](#catalog-schemas)
3. [Circulation Schemas](#circulation-schemas)
4. [Fine Schemas](#fine-schemas)
5. [Enumerations](#enumerations)
6. [Common Patterns](#common-patterns)

---

## User Schemas

### UserCreate

User registration request.

```json
{
  "email": "patron@example.com",
  "password": "SecurePass123!",
  "first_name": "John",
  "last_name": "Doe",
  "phone": "+1-613-555-1234",
  "address": "123 Main St, Ottawa, ON K1A 0A1"
}
```

**Fields:**
- `email` (string, required): Valid email address
- `password` (string, required): Min 8 chars, must contain uppercase, lowercase, digit, special char
- `first_name` (string, required): 1-100 characters
- `last_name` (string, required): 1-100 characters
- `phone` (string, optional): Phone number, max 50 chars
- `address` (string, optional): Mailing address, max 500 chars

**Validation:**
- Email must be valid format
- Password complexity enforced
- Names cannot be empty

---

### UserUpdate

User profile update request.

```json
{
  "first_name": "John",
  "last_name": "Smith",
  "phone": "+1-613-555-9999",
  "address": "456 Oak Ave, Ottawa, ON",
  "track_reading_history": false
}
```

**Fields (all optional):**
- `first_name` (string): 1-100 characters
- `last_name` (string): 1-100 characters
- `phone` (string): Max 50 characters
- `address` (string): Max 500 characters
- `track_reading_history` (boolean): Enable/disable history tracking

**Notes:**
- All fields optional (partial updates)
- Email cannot be updated via this schema

---

### UserResponse

User profile response.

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
  "address": "123 Main St, Ottawa, ON K1A 0A1",
  "email_verified": true,
  "track_reading_history": true,
  "created_at": "2024-01-15T10:30:00Z",
  "date_of_birth": null,
  "parental_consent_given": false,
  "deletion_scheduled_for": null
}
```

**Fields:**
- `id` (integer): Unique user identifier
- `email` (string): User email address
- `first_name` (string): First name
- `last_name` (string): Last name
- `role` (string): User role enum (see [Enumerations](#enumerations))
- `is_active` (boolean): Account active status
- `library_card` (string, nullable): Library card number
- `phone` (string, nullable): Phone number
- `address` (string, nullable): Mailing address
- `email_verified` (boolean): Email verification status
- `track_reading_history` (boolean): Reading history tracking enabled
- `created_at` (datetime): Account creation timestamp
- `date_of_birth` (date, nullable): Date of birth (COPPA compliance)
- `parental_consent_given` (boolean): Parental consent status (minors)
- `deletion_scheduled_for` (datetime, nullable): GDPR deletion date

---

### Token

OAuth2 token response (both tokens in body).

```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refresh_token": "dGVzdF9yZWZyZXNoX3Rva2Vu...",
  "token_type": "bearer"
}
```

**Fields:**
- `access_token` (string): JWT access token (15 min expiry)
- `refresh_token` (string): Refresh token (30 day expiry)
- `token_type` (string): Always "bearer"

---

### TokenWithCookie

OAuth2 token response (refresh token in httpOnly cookie).

```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer"
}
```

**Fields:**
- `access_token` (string): JWT access token (15 min expiry)
- `token_type` (string): Always "bearer"

**Note:** Refresh token is set as httpOnly cookie named `refresh_token` and not included in response body.

---

### RefreshTokenRequest

Refresh token request (backward compatibility).

```json
{
  "refresh_token": "dGVzdF9yZWZyZXNoX3Rva2Vu..."
}
```

**Fields:**
- `refresh_token` (string, required): Refresh token value

**Note:** Prefer using httpOnly cookie instead of request body.

---

### RefreshTokenResponse

New access token response.

```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer"
}
```

**Fields:**
- `access_token` (string): New JWT access token
- `token_type` (string): Always "bearer"

---

### ChangePasswordRequest

Password change request.

```json
{
  "current_password": "OldPass123!",
  "new_password": "NewPass456!"
}
```

**Fields:**
- `current_password` (string, required): Current password
- `new_password` (string, required): New password meeting requirements

**Validation:**
- New password must meet complexity requirements
- Cannot reuse last 5 passwords

---

### ForgotPasswordRequest

Password reset request.

```json
{
  "email": "patron@example.com"
}
```

**Fields:**
- `email` (string, required): Valid email address

---

### ResetPasswordRequest

Password reset with token.

```json
{
  "token": "abc123def456...",
  "new_password": "NewSecurePass789!"
}
```

**Fields:**
- `token` (string, required): Reset token from email
- `new_password` (string, required): New password meeting requirements

**Validation:**
- Token must be valid and not expired
- Password must meet complexity requirements

---

### VerifyEmailRequest

Email verification request.

```json
{
  "token": "verification_token_from_email"
}
```

**Fields:**
- `token` (string, required): Verification token

---

### SessionInfo

Session information.

```json
{
  "id": 123,
  "device_info": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)...",
  "ip_address": "192.168.1.100",
  "created_at": "2024-01-15T10:30:00Z",
  "is_current": true
}
```

**Fields:**
- `id` (integer): Session ID
- `device_info` (string, nullable): User agent string
- `ip_address` (string, nullable): IP address
- `created_at` (datetime): Session creation time
- `is_current` (boolean): Whether this is the current session

---

### MessageResponse

Generic success message.

```json
{
  "message": "Operation completed successfully"
}
```

**Fields:**
- `message` (string): Human-readable success message

---

## Catalog Schemas

### CatalogItemCreate

Create new catalog item.

```json
{
  "title": "Python Programming for Beginners",
  "author": "John Smith",
  "item_type": "book",
  "isbn": "978-0-123456-78-9",
  "publisher": "Tech Books Publishing",
  "publication_year": 2023,
  "description": "A comprehensive guide to learning Python...",
  "subjects": "Programming, Python, Computer Science",
  "cover_url": "https://covers.example.com/python-book.jpg",
  "page_count": 450,
  "location": "Adult Non-Fiction - Computer Science"
}
```

**Fields:**
- `title` (string, required): 1-500 characters
- `author` (string, optional): Max 255 characters
- `item_type` (string, optional): Item type enum (default: "book")
- `isbn` (string, optional): Max 20 characters
- `publisher` (string, optional): Max 255 characters
- `publication_year` (integer, optional): Publication year
- `description` (string, optional): Max 10,000 characters
- `subjects` (string, optional): Comma-separated, max 1,000 characters
- `cover_url` (string, optional): Max 2,048 characters
- `page_count` (integer, optional): Number of pages
- `location` (string, optional): Physical location, max 500 characters

---

### CatalogItemUpdate

Update catalog item (partial).

```json
{
  "title": "Updated Title",
  "author": "Updated Author",
  "status": "available",
  "location": "New Location",
  "description": "Updated description..."
}
```

**Fields (all optional):**
- `title` (string): 1-500 characters
- `author` (string): Max 255 characters
- `item_type` (string): Item type enum
- `status` (string): Item status enum
- `isbn` (string): Max 20 characters
- `publisher` (string): Max 255 characters
- `publication_year` (integer)
- `description` (string): Max 10,000 characters
- `subjects` (string): Max 1,000 characters
- `cover_url` (string): Max 2,048 characters
- `page_count` (integer)
- `location` (string): Max 500 characters

---

### CatalogItemResponse

Catalog item response.

```json
{
  "id": 1,
  "title": "Python Programming for Beginners",
  "author": "John Smith",
  "item_type": "book",
  "status": "available",
  "isbn": "978-0-123456-78-9",
  "publisher": "Tech Books Publishing",
  "publication_year": 2023,
  "description": "A comprehensive guide...",
  "subjects": "Programming, Python, Computer Science",
  "cover_url": "https://covers.example.com/python-book.jpg",
  "page_count": 450,
  "location": "Adult Non-Fiction - Computer Science",
  "barcode": "30001000001234",
  "call_number": "005.133 SMI",
  "dewey_decimal": "005.133",
  "lc_classification": "QA76.73.P98",
  "cataloging_status": "complete",
  "cataloged_at": "2023-12-01T10:00:00Z",
  "cataloged_by_id": 5,
  "created_at": "2023-11-30T14:20:00Z",
  "updated_at": "2023-12-01T10:00:00Z"
}
```

**Fields:**
- `id` (integer): Unique catalog item ID
- `title` (string): Item title
- `author` (string, nullable): Author name
- `item_type` (string): Item type enum
- `status` (string): Item status enum
- `isbn` (string, nullable): ISBN
- `publisher` (string, nullable): Publisher name
- `publication_year` (integer, nullable): Publication year
- `description` (string, nullable): Full description
- `subjects` (string, nullable): Subject tags
- `cover_url` (string, nullable): Cover image URL
- `page_count` (integer, nullable): Number of pages
- `location` (string, nullable): Physical location
- `barcode` (string, nullable): Item barcode
- `call_number` (string, nullable): Call number
- `dewey_decimal` (string, nullable): Dewey Decimal classification
- `lc_classification` (string, nullable): Library of Congress classification
- `cataloging_status` (string, nullable): Cataloging status enum
- `cataloged_at` (datetime, nullable): Cataloging completion date
- `cataloged_by_id` (integer, nullable): Staff member who cataloged
- `created_at` (datetime): Creation timestamp
- `updated_at` (datetime, nullable): Last update timestamp

---

## Circulation Schemas

### CheckoutCreate

Checkout request.

```json
{
  "item_id": 42
}
```

**Fields:**
- `item_id` (integer, required): Catalog item ID to checkout

---

### CheckoutResponse

Checkout response.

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

**Fields:**
- `id` (integer): Unique checkout ID
- `user_id` (integer): Patron user ID
- `item_id` (integer): Catalog item ID
- `status` (string): Checkout status enum
- `checked_out_at` (datetime): Checkout timestamp
- `due_date` (datetime): Due date timestamp
- `returned_at` (datetime, nullable): Return timestamp
- `renewal_count` (integer): Number of times renewed (default: 0)
- `item_title` (string, nullable): Item title (for convenience)
- `item_author` (string, nullable): Item author (for convenience)

---

### HoldCreate

Hold request.

```json
{
  "item_id": 42
}
```

**Fields:**
- `item_id` (integer, required): Catalog item ID to place hold on

---

### HoldResponse

Hold response.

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

**Fields:**
- `id` (integer): Unique hold ID
- `user_id` (integer): Patron user ID
- `item_id` (integer): Catalog item ID
- `status` (string): Hold status enum
- `position` (integer): Queue position (1 = next)
- `created_at` (datetime): Hold creation timestamp
- `notified_at` (datetime, nullable): Notification timestamp (when ready)
- `expires_at` (datetime, nullable): Expiration timestamp (for ready holds)
- `item_title` (string, nullable): Item title (for convenience)
- `item_author` (string, nullable): Item author (for convenience)

---

### CirculationStats

Circulation statistics.

```json
{
  "active_checkouts": 150,
  "pending_holds": 45,
  "overdue_items": 23
}
```

**Fields:**
- `active_checkouts` (integer): Number of active checkouts
- `pending_holds` (integer): Number of pending holds
- `overdue_items` (integer): Number of overdue items

---

## Fine Schemas

### FineCreate

Create fine (staff only).

```json
{
  "user_id": 42,
  "checkout_id": 123,
  "fine_type": "overdue",
  "amount": 5.00,
  "description": "Overdue fine: 10 days at $0.50/day",
  "notes": "Auto-generated by system"
}
```

**Fields:**
- `user_id` (integer, required): Patron user ID
- `checkout_id` (integer, optional): Related checkout ID
- `fine_type` (string, required): Fine type enum (default: "overdue")
- `amount` (decimal, required): Fine amount (must be > 0)
- `description` (string, optional): Fine description, max 1,000 characters
- `notes` (string, optional): Internal notes, max 2,000 characters

---

### FineUpdate

Update fine (staff only).

```json
{
  "description": "Updated description",
  "notes": "Updated internal notes"
}
```

**Fields (all optional):**
- `description` (string): Max 1,000 characters
- `notes` (string): Max 2,000 characters

---

### FinePayment

Record fine payment (staff only).

```json
{
  "amount": 5.00,
  "notes": "Paid via cash"
}
```

**Fields:**
- `amount` (decimal, required): Payment amount (must be > 0)
- `notes` (string, optional): Payment notes, max 1,000 characters

---

### FineWaive

Waive fine (staff only).

```json
{
  "reason": "First offense, patron in good standing"
}
```

**Fields:**
- `reason` (string, required): Reason for waiving, 1-2,000 characters

---

### FineResponse

Fine response.

```json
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
  "patron_name": "John Doe",
  "patron_email": "patron@example.com",
  "patron_library_card": "LSC-A1B2C3D4"
}
```

**Fields:**
- `id` (integer): Unique fine ID
- `user_id` (integer): Patron user ID
- `checkout_id` (integer, nullable): Related checkout ID
- `fine_type` (string): Fine type enum
- `status` (string): Fine status enum
- `amount` (decimal): Total fine amount
- `amount_paid` (decimal): Amount paid so far
- `balance` (decimal): Remaining balance (amount - amount_paid)
- `description` (string, nullable): Fine description
- `notes` (string, nullable): Internal notes
- `created_at` (datetime): Fine creation timestamp
- `updated_at` (datetime, nullable): Last update timestamp
- `paid_at` (datetime, nullable): Payment completion timestamp
- `waived_at` (datetime, nullable): Waiver timestamp
- `waived_by_id` (integer, nullable): Staff member who waived
- `patron_name` (string, nullable): Patron name (staff view only)
- `patron_email` (string, nullable): Patron email (staff view only)
- `patron_library_card` (string, nullable): Library card (staff view only)

---

### FineSummary

Fine summary statistics.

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

---

## Enumerations

### UserRole

User role types.

```
PATRON          - Regular library patron
STAFF           - Library staff member
ADMIN           - Library administrator
SUPER_ADMIN     - System super administrator
```

**Permissions:**
- `PATRON`: Can browse catalog, checkout, place holds, view own account
- `STAFF`: All patron permissions + patron management, staff operations
- `ADMIN`: All staff permissions + system configuration, reports
- `SUPER_ADMIN`: All admin permissions + background jobs, system maintenance

---

### ItemType

Catalog item types.

```
book            - Physical book
ebook           - Electronic book
dvd             - DVD/Blu-ray
audiobook       - Audiobook (CD or digital)
magazine        - Magazine or periodical
```

---

### ItemStatus

Catalog item status.

```
available       - Available for checkout
checked_out     - Currently checked out
on_hold         - On hold for patron
lost            - Lost/missing
damaged         - Damaged, under repair
in_repair       - Being repaired
withdrawn       - Withdrawn from collection
```

**Status Transitions:**
- `available` → `checked_out` (patron checks out)
- `checked_out` → `available` (returned, no holds)
- `checked_out` → `on_hold` (returned, holds pending)
- `available` → `on_hold` (hold placed on available item)
- `on_hold` → `checked_out` (patron with ready hold checks out)
- `checked_out` → `lost` (overdue threshold exceeded)
- Any → `damaged` (staff marks damaged)
- Any → `withdrawn` (staff removes from circulation)

---

### CheckoutStatus

Checkout status.

```
active          - Currently checked out, not overdue
overdue         - Past due date
returned        - Returned to library
lost            - Marked as lost
```

**Status Transitions:**
- Starts as `active`
- `active` → `overdue` (after due date passes)
- `active` or `overdue` → `returned` (item returned)
- `active` or `overdue` → `lost` (staff marks as lost)

---

### HoldStatus

Hold status.

```
pending         - In queue, waiting for item
ready           - Item available for pickup
fulfilled       - Patron checked out the item
expired         - Hold expired (not picked up in time)
cancelled       - Patron cancelled the hold
```

**Status Transitions:**
- Starts as `pending` (unless item available)
- If item available: starts as `ready`
- `pending` → `ready` (item becomes available)
- `ready` → `fulfilled` (patron checks out)
- `ready` → `expired` (7 days without pickup)
- `pending` or `ready` → `cancelled` (patron cancels)

---

### FineType

Fine types.

```
overdue         - Daily overdue fine ($0.50/day default)
lost            - Lost item replacement cost
damage          - Damage repair/replacement fee
other           - Miscellaneous fees
```

---

### FineStatus

Fine payment status.

```
unpaid          - No payment made
partial         - Partially paid
paid            - Fully paid
waived          - Waived by staff
```

**Status Transitions:**
- Starts as `unpaid`
- `unpaid` → `partial` (partial payment made)
- `unpaid` or `partial` → `paid` (fully paid)
- Any → `waived` (staff waives fine)

---

### CatalogingStatus

Cataloging workflow status.

```
pending         - Awaiting cataloging
in_progress     - Being cataloged
complete        - Cataloging complete
needs_review    - Needs review
```

---

## Common Patterns

### Pagination

List endpoints return paginated results:

```json
{
  "items": [...],
  "total": 150,
  "page": 1,
  "per_page": 20,
  "pages": 8
}
```

**Parameters:**
- `page` (integer): Current page number (1-indexed)
- `per_page` (integer): Items per page (max varies by endpoint)

**Response Fields:**
- `items` (array): Array of items for current page
- `total` (integer): Total number of items across all pages
- `page` (integer): Current page number
- `per_page` (integer): Items per page
- `pages` (integer): Total number of pages

---

### Timestamps

All timestamps use ISO 8601 format with timezone:

```
2024-01-28T15:30:00Z        (UTC)
2024-01-28T10:30:00-05:00   (EST)
```

**Common Timestamp Fields:**
- `created_at`: Resource creation time
- `updated_at`: Last modification time
- `checked_out_at`: Checkout time
- `due_date`: Checkout due date
- `returned_at`: Return time
- `notified_at`: Notification sent time
- `expires_at`: Expiration time

---

### Decimal Values

Monetary amounts use decimal type with 2 decimal places:

```json
{
  "amount": 15.50,
  "balance": 5.00
}
```

**Precision:**
- Always 2 decimal places
- No rounding errors (uses Decimal internally)
- Represented as number in JSON

---

### Nullable Fields

Many fields can be `null`:

```json
{
  "phone": null,
  "returned_at": null,
  "item_author": null
}
```

**Conventions:**
- Optional user data: Often null
- Not-yet-set values: null
- Relationships: null if not related
- Explicitly check for null in client code

---

### Validation Errors

422 Unprocessable Entity with validation details:

```json
{
  "detail": [
    {
      "loc": ["body", "email"],
      "msg": "field required",
      "type": "value_error.missing"
    },
    {
      "loc": ["body", "password"],
      "msg": "Password must be at least 8 characters",
      "type": "value_error"
    }
  ]
}
```

**Error Fields:**
- `loc` (array): Location of error (path to field)
- `msg` (string): Human-readable error message
- `type` (string): Error type code

---

## Best Practices

### Request Bodies

1. **Required Fields**: Always provide required fields
2. **Optional Fields**: Omit optional fields if not needed (don't send `null`)
3. **Partial Updates**: Only send fields you want to update
4. **Validation**: Client-side validation helps catch errors early

### Response Handling

1. **Check HTTP Status**: Always check status code first
2. **Parse JSON**: All responses are JSON (except file downloads)
3. **Handle Nulls**: Many fields can be null, check before using
4. **Pagination**: Use pagination parameters for large lists
5. **Timestamps**: Parse timestamps with timezone support

### Error Handling

1. **4xx Errors**: Client error, check request
2. **5xx Errors**: Server error, retry with exponential backoff
3. **401/403**: Authentication/authorization failed
4. **422**: Validation error, check `detail` for specifics
5. **429**: Rate limit exceeded, wait and retry

### Type Safety

Use TypeScript/Pydantic models in your client:

```typescript
interface CheckoutResponse {
  id: number;
  user_id: number;
  item_id: number;
  status: CheckoutStatus;
  checked_out_at: string;
  due_date: string;
  returned_at: string | null;
  renewal_count: number;
  item_title: string | null;
  item_author: string | null;
}

enum CheckoutStatus {
  Active = "active",
  Overdue = "overdue",
  Returned = "returned",
  Lost = "lost"
}
```

This ensures type safety and auto-completion in your IDE.
