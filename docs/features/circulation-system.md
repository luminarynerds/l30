# Circulation System

## Overview

The Little Schitt Creek Library circulation system manages the complete lifecycle of item lending, from checkout to return, including holds, renewals, and overdue tracking. The system supports both patron self-service checkout and staff-assisted transactions.

## Key Features

- Self-checkout and staff-assisted checkout
- Hold queue management with automatic expiration
- Renewal system with configurable limits
- Fine calculation and payment tracking
- Overdue detection and processing
- Lost item management
- Item lifecycle tracking
- Reading minutes for fine-exempt users (e.g., children)

## User Roles Involved

- **Patron**: Self-checkout, view checkouts/holds, renew items, view fines
- **Staff**: Checkout items for patrons, checkin items, override renewals, manage lost items
- **Admin**: Configure fine policies, process background jobs, manage system-wide settings

---

## Database Models

### Checkout

**Table**: `checkouts`

Key fields:
- `id`: Primary key
- `user_id`: Foreign key to users (SET NULL on delete for audit trail)
- `item_id`: Legacy catalog item reference (nullable)
- `item_copy_id`: Individual copy tracking (nullable)
- `status`: Enum (active, returned, overdue, lost)
- `checked_out_at`: Timestamp
- `due_date`: Due date for return
- `returned_at`: Return timestamp (nullable)
- `renewal_count`: Number of renewals
- `last_overdue_days_processed`: Tracks processed overdue days for reading minutes

Indexes:
- Unique partial index on `item_id` where `status = 'active'` (prevents duplicate active checkouts)
- Composite index on `(user_id, status)` for patron queries
- Composite index on `(due_date, status)` for overdue detection

Statuses:
- `active`: Item currently checked out
- `returned`: Item has been returned
- `overdue`: Item is past due date
- `lost`: Item marked as lost

### Hold
**Table**: `holds`

Key fields:
- `id`: Primary key
- `user_id`: Foreign key to users (SET NULL on delete for audit trail)
- `item_id`: Foreign key to catalog items (SET NULL on delete)
- `status`: Enum (pending, ready, fulfilled, cancelled, expired)
- `position`: Position in hold queue (1-based)
- `created_at`: When hold was placed
- `notified_at`: When patron was notified (for ready holds)
- `expires_at`: When ready hold expires

Indexes:
- Unique partial index on `(user_id, item_id)` where `status IN ('pending', 'ready')`
- Composite index on `(user_id, status)` for patron hold queries
- Composite index on `(item_id, status, position)` for hold queue operations

Statuses:
- `pending`: Waiting in queue
- `ready`: Available for pickup (patron notified)
- `fulfilled`: Patron checked out the item
- `cancelled`: Hold cancelled by patron or system
- `expired`: Ready hold expired (patron didn't pick up)

---

## API Endpoints

### Patron Endpoints (Prefix: `/circulation`)

#### Checkout Item

```json
POST /circulation/checkout
Body: { "item_id": 123 }
```
- Checks fine balance (blocks if exceeded)
- Verifies item availability
- Checks checkout limit
- Creates checkout with due date based on user role settings
- Returns checkout details

#### Return Item

```json
POST /circulation/return/{checkout_id}
POST /circulation/checkin?checkout_id={id}
```
- Marks checkout as returned
- Processes next hold in queue (if any)
- Updates item status
- Sends hold notification to next patron

#### Renew Item

```json
POST /circulation/renew/{checkout_id}
```
- Checks renewal limit
- Verifies no holds on item
- Checks fine balance
- Extends due date
- Returns updated checkout

#### Get Active Checkouts

```json
GET /circulation/checkouts
GET /circulation/checkouts/active
Query: page, per_page
```
- Returns paginated list of active checkouts
- Automatically checks and creates overdue fines
- Includes item title and author

#### Get Checkout History

```json
GET /circulation/history
Query: limit, offset
```
- Returns all past checkouts (if history tracking enabled)
- Returns empty array if user disabled history
- Respects privacy settings

#### Place Hold

```json
POST /circulation/holds
Body: { "item_id": 123 }
```
- Checks hold limit based on user role
- Checks fine balance
- Prevents duplicate holds
- Assigns queue position
- If item available, marks as ready immediately

#### Get Holds

```json
GET /circulation/holds
GET /circulation/holds/active
Query: page, per_page
```
- Returns paginated active holds
- Checks and processes expired holds inline

#### Cancel Hold

```json
DELETE /circulation/holds/{hold_id}
```
- Cancels hold
- Reorders remaining holds
- Promotes next hold if cancelling ready hold
- Updates item status

#### Get Fines

```json
GET /circulation/fines
Query: include_paid, page, per_page
```
- Returns user's fines
- Checks active checkouts for new overdue fines
- Includes item details

#### Get Fine Summary

```json
GET /circulation/fines/summary
```
- Total outstanding balance
- Total paid
- Count of unpaid and paid fines

### Staff Endpoints (Prefix: `/staff`)

#### Staff Checkout

```json
POST /staff/checkout
Body: { "patron_id": 123, "barcode": "ABC123" }
```
- Staff checks out item for patron
- Uses item barcode for lookup
- Handles hold fulfillment
- Checks patron limits and fine balance

#### Staff Checkin

```json
POST /staff/checkin/{checkout_id}
POST /staff/checkin-barcode
Body: { "barcode": "ABC123" }
```
- Staff checks in item
- Creates overdue fine if applicable
- Processes hold queue
- Sends hold notification

#### List All Checkouts

```json
GET /staff/checkouts
Query: patron_id, status, overdue_only, limit, offset
```
- Staff view of all checkouts
- Filter by patron, status, or overdue
- Pagination support

#### Override Renewal

```json
POST /staff/override-renew/{checkout_id}
```
- Staff can renew even with holds
- Bypasses renewal limit check
- For special circumstances

#### Lost Item Management

```json
GET /staff/lost-items/preview
GET /staff/lost-items/count
POST /staff/lost-items/process
```
- Preview items overdue beyond threshold
- Process lost items (mark as lost, create fines)
- Send notifications to patrons
- Supports dry-run mode

### Background Job Endpoints (Admin Only)

#### Process Expired Holds

```json
POST /circulation/jobs/process-expired-holds
```
- Processes all expired ready holds
- Advances hold queues
- Updates item statuses
- Recommended frequency: every 15-60 minutes

#### Process Overdue Fines

```json
POST /circulation/jobs/process-overdue-fines
```
- Updates fines for all overdue checkouts
- Adds reading minutes for fine-exempt users
- Recommended frequency: once daily

---

## Business Rules

### Checkout Rules
1. **Checkout Limit**: Configurable per user role (default: patron=5, child=3, staff=10)
2. **Loan Period**: Configurable per user role (default: 21 days)
3. **Fine Block**: Patrons blocked from checkout if fines exceed threshold (default: $10.00)
4. **Item Availability**: Only available or on-hold-for-this-user items can be checked out
5. **Duplicate Prevention**: Database-level unique constraint prevents double checkout of same item

### Renewal Rules
1. **Renewal Limit**: Configurable per user role (default: 2 renewals)
2. **Hold Blocking**: Cannot renew if item has pending holds (unless staff override)
3. **Fine Blocking**: Cannot renew with outstanding fines over threshold
4. **New Due Date**: Extended by loan period from current date (not old due date)

### Hold System
1. **Queue Position**: Assigned sequentially with database-level locking
2. **Ready Expiration**: Ready holds expire after configurable period (default: 7 days)
3. **Automatic Promotion**: Next pending hold promoted when ready hold expires
4. **Immediate Ready**: If item available when hold placed, marked ready immediately
5. **Notification**: Patron notified via email when hold becomes ready
6. **Hold Limit**: Configurable per user role (default: 5 active holds)

### Fine System
1. **Overdue Fines**:
   - Grace period: Configurable hours before fine starts (default: 0)
   - Daily rate: Configurable (default: $0.25/day)
   - Partial days: Rounded up (any part of day counts as full day)
   - Progressive fines: Can increase over time based on policy
2. **Lost Item Fines**:
   - Threshold: Items overdue beyond days (default: 60 days)
   - Amount: Replacement cost (default: $25.00)
   - Status: Checkout marked as lost, item marked as lost
3. **Fine-Exempt Users**: Children use reading minutes instead of fines
   - Minutes per day: Configurable (default: 15 minutes/day)
   - Max minutes owed: Capped (default: 180 minutes)
   - Prevents duplicate additions with `last_overdue_days_processed` tracking

### Reading Minutes System
For fine-exempt users (children):
- Accrue reading minutes instead of monetary fines
- Minutes added incrementally (only new overdue days)
- Prevents duplicate additions across multiple batch jobs
- Can "read off" debt at library events
- Checked at checkout (blocks if over limit)

---

## Workflows

### Self-Checkout Workflow
1. Patron selects item in catalog
2. Clicks "Check Out"
3. System validates:
   - User not blocked by fines
   - Item available
   - User under checkout limit
4. System creates checkout:
   - Sets status to `active`
   - Calculates due date based on user role
   - Updates item status to `checked_out`
5. Patron receives confirmation with due date

### Staff-Assisted Checkout Workflow
1. Staff scans patron card (enters patron ID)
2. Staff scans item barcode
3. System validates:
   - Patron account active
   - Patron under checkout limit
   - Item available or on-hold-for-this-patron
4. If item on hold:
   - Verifies hold is ready for this patron
   - Marks hold as fulfilled
5. System creates checkout
6. Staff hands item to patron

### Return Workflow
1. Patron/staff initiates return (by checkout ID or barcode)
2. System:
   - Marks checkout as `returned`
   - Sets `returned_at` timestamp
   - Creates overdue fine if applicable
3. System processes hold queue:
   - Finds next pending hold
   - Marks as `ready`, sets expiration
   - Sends email notification to patron
   - Updates item status to `on_hold`
4. If no holds:
   - Updates item status to `available`

### Hold Placement Workflow
1. Patron places hold on checked-out item
2. System validates:
   - User not at hold limit
   - No duplicate active hold
   - User doesn't already have item checked out
3. System locks item row to prevent race conditions
4. System assigns queue position:
   - Locks all existing holds on item
   - Assigns next position (max + 1)
5. If item becomes available immediately:
   - Mark hold as `ready`
   - Set expiration date
   - Send notification
6. Otherwise:
   - Mark hold as `pending`
   - Wait in queue

### Hold Expiration Workflow
1. Background job or inline check detects expired ready hold
2. System marks hold as `expired`
3. System promotes next pending hold:
   - Marks as `ready`
   - Sets expiration date
   - Sends notification
4. System updates positions for remaining holds
5. If no pending holds:
   - Updates item status to `available`

### Overdue Fine Processing Workflow
1. Daily background job runs
2. Finds all active/overdue checkouts past due date
3. For each checkout:
   - Calculate days overdue (with grace period)
   - Round up partial days
   - If fine-exempt user:
     - Add reading minutes (only new days)
     - Update `last_overdue_days_processed`
   - Otherwise:
     - Create or update overdue fine
     - Set checkout status to `overdue`
4. Commit all changes atomically

### Lost Item Processing Workflow
1. Staff previews lost item candidates (60+ days overdue)
2. Reviews list before processing
3. Initiates processing (can dry-run first)
4. For each candidate:
   - Mark checkout as `lost`
   - Mark item as `lost`
   - Create lost item fine (replacement cost)
   - Send notification to patron
5. Returns detailed report with results

## Configuration Options

Configuration is managed through:
- User role settings (in `role_settings` table)
- Fine policies (in `fine_policies` table)
- System settings (in application config)

### Role-Based Settings
- `checkout_duration_days`: Loan period
- `max_checkouts`: Checkout limit
- `max_renewals`: Renewal limit
- `max_holds`: Hold limit
- `hold_duration_days`: Ready hold expiration
- `use_reading_minutes`: Use reading minutes instead of fines
- `minutes_per_day_overdue`: Reading minutes per overdue day
- `max_reading_minutes_owed`: Cap on reading minutes
- `fine_exempt`: Exempt from monetary fines

### Fine Policies
- `policy_type`: daily_rate, progressive, tiered, maximum_cap
- `applies_to_item_types`: book, ebook, dvd, etc.
- `applies_to_user_roles`: PATRON, CHILD, etc.
- `fine_per_day`: Daily fine rate
- `progressive_increase_percent`: Percentage increase per day
- `maximum_cap`: Maximum fine amount
- `grace_period_hours`: Hours before fine starts
- `applies_on_weekends`: Charge fines on weekends
- `applies_on_holidays`: Charge fines on holidays

### System Settings
- `lost_item_threshold_days`: Days overdue before lost (default: 60)
- `lost_item_default_replacement_cost`: Default replacement cost (default: $25.00)
- `fine_block_threshold`: Fine balance that blocks checkout (default: $10.00)

## Common Use Cases

### Use Case 1: Patron Self-Checkout
**Actor**: Patron
**Precondition**: Patron logged in, item available
**Steps**:
1. Browse catalog, find book
2. Click "Check Out"
3. System creates checkout, due in 21 days
4. Patron sees confirmation
5. Item status changes to "Checked Out"

### Use Case 2: Place Hold on Checked-Out Item
**Actor**: Patron
**Precondition**: Item checked out by another patron
**Steps**:
1. Click "Place Hold"
2. System validates limits
3. System assigns position #3 in queue
4. Patron sees "You're #3 in line"
5. When ready, patron gets email notification

### Use Case 3: Renew Before Due Date
**Actor**: Patron
**Precondition**: Item due in 2 days, 0 renewals used
**Steps**:
1. Click "Renew" in My Account
2. System extends due date by 21 days
3. Renewal count increases to 1
4. Patron sees new due date

### Use Case 4: Return Overdue Item
**Actor**: Patron or Staff
**Precondition**: Item 5 days overdue
**Steps**:
1. Return item
2. System creates overdue fine: $1.25 (5 days * $0.25)
3. System processes holds:
   - Patron #1 promoted to ready
   - Email sent to patron #1
   - Item status: on hold
4. Checkout marked as returned

### Use Case 5: Staff Override Renewal with Holds
**Actor**: Staff
**Precondition**: Item has pending holds, patron requests renewal
**Steps**:
1. Patron requests renewal at desk
2. Staff uses override renewal
3. Due date extended despite holds
4. Used for special circumstances (patron traveling, etc.)

### Use Case 6: Process Lost Items
**Actor**: Admin/Staff
**Precondition**: Items overdue 60+ days
**Steps**:
1. Preview lost item candidates (15 items)
2. Review list with director
3. Process lost items
4. System:
   - Marks 15 checkouts as lost
   - Creates $375 in fines ($25 each)
   - Sends 15 notification emails
   - Updates item statuses

---

## OverDrive Integration

**Deprecated (February 2026):** OverDrive integration has been sunset. The library has transitioned to Palace Project as its primary open-source digital content platform. This section is preserved for historical reference.

### Overview

The Little Schitt Creek Library integrates with OverDrive, a major digital library platform, to provide seamless patron notifications for digital holds and checkouts. This integration uses OverDrive's webhook system to automatically notify patrons of important events without requiring manual staff intervention or separate email systems.

The integration delivers event-driven notifications, automatically informing patrons when digital items become available or when their checkouts are about to expire. This reduces support inquiries and ensures patrons never miss important deadlines for their digital library items.

### Supported Events

OverDrive webhooks trigger patron notifications for the following events:

- **hold.ready**: Notifies patron when a reserved digital item becomes available for checkout. Patron has a configurable window (typically 7 days) to claim the item before the hold expires.

- **checkout.expiring**: Sends a reminder email to patron before a digital checkout expires. Default reminder sent 3 days before expiration.

- **checkout.expired**: Notifies patron that a digital checkout has expired and the item is no longer accessible in their account.

- **hold.expired**: Notifies patron that a reserved item was not claimed within the hold window and the hold has been cancelled.

### Automatic Workflows

When OverDrive webhooks are enabled, the system automatically triggers the following workflows:

**Hold Ready Notification**
- When a reserved digital item becomes available, OverDrive sends a webhook notification
- System sends email notification to patron (respects notification preferences)
- Email includes direct link to access the item
- Patron has 7 days to claim the hold (configurable)

**Checkout Expiring Reminder**
- 3 days before digital checkout expiration, OverDrive notifies the system
- Reminder email sent to patron (respects notification preferences)
- Email includes time remaining and instructions to renew if applicable

**Checkout Expiration Notice**
- When digital checkout expires, OverDrive notifies the system
- Confirmation email sent to patron
- Item automatically removed from patron's active checkouts

**Hold Expiration Notice**
- When reserved hold window closes, OverDrive notifies the system
- Notice email sent to patron
- Hold marked as expired in patron's account

All notifications respect patron preferences. Patrons can configure notification settings for each event type through their library account preferences.

### Configuration

OverDrive webhook integration requires the following configuration:

**Enable/Disable Integration**
- `OVERDRIVE_ENABLED`: Boolean setting to enable or disable OverDrive integration (default: false)
- When disabled, OverDrive events are logged but do not trigger notifications

**Webhook Security**
- `OVERDRIVE_WEBHOOK_SECRET`: Secret key provided by OverDrive used to verify webhook signatures
- All incoming webhooks are cryptographically signed and verified before processing
- Prevents unauthorized notifications from being processed

**Email Configuration**
- Email templates for each event type are customizable by administrators
- Staff can modify notification text, branding, and call-to-action buttons
- Email preview available in admin settings before deployment

### Notification Preferences

Patrons can control OverDrive notifications through their library account:

**Accessing Preferences**
- Preferences available via API: `GET /circulation/notification-preferences`
- Staff can view and modify patron preferences via admin interface
- Preferences stored in patron account settings

**Available Preferences**
- `hold_ready_notifications`: Enable/disable notifications when hold is ready
- `checkout_expiring_notifications`: Enable/disable expiration reminders
- `checkout_expired_notifications`: Enable/disable expiration confirmations
- `hold_expired_notifications`: Enable/disable hold expiration notices
- `notification_method`: Email (default) or other configured methods

**User-Facing Controls**
- Patrons access preferences through "Account Settings" > "Notifications"
- Checkboxes for each notification type with clear descriptions
- Settings saved immediately
- Confirmation message displayed when preferences updated

**Staff Management**
- Staff can view patron notification preferences in patron account details
- Staff can enable/disable specific notification types if patron requests
- Audit trail logs all preference changes
- Useful for patrons who temporarily want to disable notifications (e.g., vacation mode)

---

## Edge Cases and Limitations

### Edge Case 1: Concurrent Checkout Attempts
**Scenario**: Two patrons try to checkout the last available copy simultaneously
**Handling**: Database-level unique constraint on `(item_id, status='active')` prevents race condition. Second checkout fails with error.

### Edge Case 2: Hold Expiration During Patron Session
**Scenario**: Patron viewing "ready" hold, but it expires while browsing
**Handling**: Inline expiration check on GET requests. If expired, processed immediately and removed from patron's active holds list.

### Edge Case 3: Return During Hold Expiration
**Scenario**: Item returned exactly when ready hold expires
**Handling**:
- `process_expired_holds` uses `skip_locked` to prevent concurrent processing
- One transaction wins, other skips the hold
- Queue advancement happens atomically

### Edge Case 4: Checkout Limit with Concurrent Requests
**Scenario**: Patron at 4/5 limit, tries to checkout 2 items simultaneously
**Handling**: `SELECT FOR UPDATE` locks user's checkouts during limit check. Second request sees updated count and fails.

### Edge Case 5: Fine-Exempt User Overdue Days Tracking
**Scenario**: Daily job runs multiple times in a day
**Handling**: `last_overdue_days_processed` prevents duplicate reading minute additions. Only new overdue days are added.

### Edge Case 6: Patron Disables Reading History Mid-Checkout
**Scenario**: Patron has active checkouts, disables history tracking
**Handling**: Active checkouts remain visible. History endpoint returns empty array. Past checkout data preserved but not returned.

### Edge Case 7: Item Lost Then Found
**Scenario**: Item marked lost, later found on shelf
**Handling**: Staff manually updates item status to "available" and checkout status. Fine remains (patron responsible for replacement cost).

### Limitation 1: No Partial Renewals
Renewals always extend by full loan period, cannot renew for custom period.

### Limitation 2: Hold Queue Position Changes Not Notified
Patron not notified when position changes (e.g., from #5 to #4). Only notified when ready.

### Limitation 3: Fine Calculation on Calendar Days
Fines calculated on calendar days, not business days. No built-in holiday calendar.

### Limitation 4: Single Queue Per Item
No priority queue or VIP holds. First come, first served.

### Limitation 5: No Automatic Renewals
System doesn't auto-renew items before due date. Patron must manually renew.

### Limitation 6: No Grace Period After Ready Hold Notification
Hold expiration countdown starts immediately when marked ready, not when patron sees notification.

## Performance Considerations

1. **Composite Indexes**: Optimized for common query patterns (user checkouts, overdue detection, hold queues)
2. **Pagination**: All list endpoints support pagination to prevent unbounded result sets
3. **SELECT FOR UPDATE**: Prevents race conditions on checkout limits, hold positions, and queue advancement
4. **Batch Processing**: Overdue fine job uses `selectinload` to avoid N+1 queries
5. **Cache Invalidation**: Catalog cache invalidated after status changes
6. **Skip Locked**: Background jobs use `skip_locked` to allow concurrent processing without deadlocks

## Related Features

- **Fine System**: See `/opt/lsc/docs/features/fine-system.md` (if created)
- **Catalog**: Item availability depends on circulation status
- **User Accounts**: Role settings determine circulation limits
- **Notifications**: Email notifications for ready holds
- **Privacy**: Reading history respects user privacy settings

## API Service Layer

Key service functions (in `/opt/lsc/backend/app/services/`):

- `circulation_service.py`: Main circulation business logic
- `checkout_service.py`: Checkout creation and validation
- `hold_service.py`: Hold queue management
- `fine_service.py`: Fine calculation and policy application
- `lost_item_service.py`: Lost item detection and processing

## Testing Recommendations

1. **Concurrency Tests**: Verify `SELECT FOR UPDATE` prevents race conditions
2. **Hold Queue Tests**: Ensure positions always sequential, no gaps
3. **Fine Calculation Tests**: Verify grace period, rounding, progressive rates
4. **Reading Minutes Tests**: Verify no duplicate additions across batch runs
5. **Expiration Tests**: Verify holds expire at correct time, queue advances
6. **Notification Tests**: Verify emails sent for ready holds
7. **Privacy Tests**: Verify history hidden when disabled
8. **Edge Case Tests**: Concurrent checkouts, expired holds, limit enforcement

---

**Last Updated:** January 30, 2026

**Documentation Version:** 1.0

**Next Review:** July 30, 2026
