# Acquisitions System

## Overview

The LSC Acquisitions System manages the complete workflow of purchasing library materials, from vendor management and selection lists to purchase order creation, approval, and receiving. The system includes budget tracking, fund management, and integration with cataloging for received items.

## Key Features

- Fund and budget management
- Vendor management
- Selection lists (wishlists)
- Purchase order workflow with approval
- Multi-item purchase orders
- Receiving and cataloging integration
- Fiscal year rollover
- External catalog search (Open Library, Google Books)
- PDF purchase order generation
- Encumbrance tracking

## User Roles Involved

- **Staff**: Create selection lists, search external catalogs, receive items
- **Acquisitions Staff**: Create purchase orders, manage vendors, submit for approval
- **Director/Admin**: Approve purchase orders, manage funds, fiscal year rollover
- **Cataloging Staff**: Catalog received items

## Database Models

### Fund
**Table**: `funds`

Key fields:
- `id`: Primary key
- `code`: Unique fund code (e.g., "ADULT-FIC")
- `name`: Fund name (e.g., "Adult Fiction")
- `description`: Fund description
- `fiscal_year`: Fiscal year (e.g., 2025)
- `allocated_amount`: Total budget allocation
- `encumbered_amount`: Amount tied up in pending orders
- `spent_amount`: Amount actually spent
- `status`: active, inactive, closed

Computed property:
- `available_amount`: allocated - encumbered - spent

Purpose: Budget tracking for different collection categories.

Fund statuses:
- `active`: Currently in use
- `inactive`: Not accepting new orders
- `closed`: Fiscal year ended

### Vendor
**Table**: `vendors`

Key fields:
- `id`: Primary key
- `name`: Vendor name
- `contact_name`: Primary contact
- `email`: Contact email
- `phone`: Contact phone
- `address`: Mailing address
- `account_number`: Library's account number with vendor
- `notes`: Internal notes
- `is_active`: Active flag

Purpose: Supplier directory for ordering materials.

### SelectionListItem
**Table**: `selection_list_items`

Key fields:
- `id`: Primary key
- `title`: Item title
- `author`: Item author
- `isbn`: ISBN (if known)
- `cover_url`: Cover image URL
- `estimated_price`: Estimated cost
- `source`: manual, open_library, google_books
- `source_id`: External ID (Open Library key, Google Books ID)
- `priority`: low, medium, high
- `requested_by_id`: Foreign key to user who requested
- `notes`: Selection notes

Purpose: Wishlist of items to potentially purchase.

Selection priorities:
- `low`: Nice to have
- `medium`: Should purchase soon
- `high`: Critical/urgent need

Selection sources:
- `manual`: Manually entered
- `open_library`: Imported from Open Library
- `google_books`: Imported from Google Books

### PurchaseOrder
**Table**: `purchase_orders`

Key fields:
- `id`: Primary key
- `po_number`: Unique PO number (e.g., "PO-2025-001")
- `vendor_id`: Foreign key to vendors
- `fund_id`: Foreign key to funds
- `order_date`: Order creation date
- `expected_delivery`: Expected delivery date
- `actual_delivery`: Actual delivery date (nullable)
- `status`: draft, pending_approval, approved, rejected, submitted, partially_received, received, cancelled
- `total_amount`: Total order amount
- `notes`: Order notes
- `approved_by_id`: Foreign key to approver (nullable)
- `approved_at`: Approval timestamp
- `rejection_notes`: Rejection reason (nullable)
- `created_by_id`: Foreign key to creator

Relationships:
- `vendor`: Associated vendor
- `fund`: Associated fund
- `items`: One-to-many PO items

Computed properties:
- `vendor_name`: From vendor relationship
- `fund_name`: From fund relationship
- `total_items`: Sum of item quantities

Purchase order statuses:
- `draft`: Being created
- `pending_approval`: Submitted for approval
- `approved`: Approved by director
- `rejected`: Rejected by director
- `submitted`: Sent to vendor
- `partially_received`: Some items received
- `received`: All items received
- `cancelled`: Order cancelled

### PurchaseOrderItem
**Table**: `purchase_order_items`

Key fields:
- `id`: Primary key
- `purchase_order_id`: Foreign key to purchase orders (CASCADE delete)
- `title`: Item title
- `author`: Item author
- `isbn`: ISBN
- `quantity`: Quantity ordered
- `unit_price`: Price per unit
- `received_quantity`: Quantity received
- `notes`: Item notes
- `catalog_item_id`: Foreign key to catalog (nullable, set on receipt)

Computed properties:
- `line_total`: quantity * unit_price
- `is_fully_received`: received_quantity >= quantity

Purpose: Individual line items on purchase orders.

## API Endpoints

### Fund Management (Prefix: `/acquisition`)

#### List Funds
```
GET /acquisition/funds
Query: fiscal_year, status, page, per_page
```
- Staff access required
- Returns paginated fund list
- Includes computed available_amount

#### Create Fund
```
POST /acquisition/funds
Body: FundCreate
```
- Director/admin only
- Validates unique code
- Creates new fund

#### Get Fund Details
```
GET /acquisition/funds/{fund_id}
```
- Staff access required
- Returns fund with amounts

#### Update Fund
```
PATCH /acquisition/funds/{fund_id}
Body: FundUpdate
```
- Director/admin only
- Cannot modify closed funds (except to reopen)

#### Rollover Funds
```
POST /acquisition/funds/rollover
Body: { "source_fiscal_year": 2024, "target_fiscal_year": 2025, "percentage": 100 }
```
- Director/admin only
- Creates new funds for target year
- Copies structure and allocated amounts (scaled by percentage)
- Prevents rollover to existing fiscal year
- Closes source funds

### Vendor Management (Prefix: `/acquisition`)

#### List Vendors
```
GET /acquisition/vendors
Query: active_only, page, per_page
```
- Staff access required
- Returns paginated vendor list

#### Create Vendor
```
POST /acquisition/vendors
Body: VendorCreate
```
- Staff access required
- Creates new vendor

#### Get Vendor Details
```
GET /acquisition/vendors/{vendor_id}
```
- Staff access required
- Returns vendor information

#### Update Vendor
```
PATCH /acquisition/vendors/{vendor_id}
Body: VendorUpdate
```
- Staff access required
- Updates vendor info

#### Deactivate Vendor
```
DELETE /acquisition/vendors/{vendor_id}
```
- Soft delete (sets is_active=false)
- Preserves for historical POs

### Selection List (Prefix: `/acquisition`)

#### List Selection Items
```
GET /acquisition/selection
Query: priority, page, per_page
```
- Staff access required
- Filter by priority
- Returns wishlist

#### Add Selection Item
```
POST /acquisition/selection
Body: SelectionListItemCreate
```
- Staff access required
- Adds to wishlist
- Can import from external sources

#### Update Selection Item
```
PATCH /acquisition/selection/{item_id}
Body: SelectionListItemUpdate
```
- Staff access required
- Update priority, notes

#### Delete Selection Item
```
DELETE /acquisition/selection/{item_id}
```
- Staff access required
- Removes from wishlist

#### Import from External Source
```
POST /acquisition/selection/import
Body: { "source": "open_library", "identifier": "OL123456W" }
```
- Fetches metadata from Open Library or Google Books
- Creates selection list item
- Pre-fills title, author, ISBN, cover

### Purchase Order Management (Prefix: `/acquisition`)

#### List Purchase Orders
```
GET /acquisition/purchase-orders
Query: status, fiscal_year, vendor_id, fund_id, page, per_page
```
- Staff access required
- Filter by multiple criteria
- Returns paginated PO list

#### Create Purchase Order
```
POST /acquisition/purchase-orders
Body: PurchaseOrderCreate (includes items array)
```
- Staff access required
- Creates PO with multiple items
- Calculates total amount
- Sets status to draft
- Generates unique PO number

#### Get Purchase Order
```
GET /acquisition/purchase-orders/{po_id}
```
- Staff access required
- Returns PO with items
- Includes vendor and fund details

#### Update Purchase Order
```
PATCH /acquisition/purchase-orders/{po_id}
Body: PurchaseOrderUpdate
```
- Staff access required
- Can update if status is draft
- Recalculates totals

#### Submit for Approval
```
POST /acquisition/purchase-orders/{po_id}/submit
```
- Staff access required
- Changes status to pending_approval
- Notifies approvers

#### Approve Purchase Order
```
POST /acquisition/purchase-orders/{po_id}/approve
Body: { "notes": "Approved for Q1 budget" }
```
- Director/admin only
- Changes status to approved
- Records approver and timestamp
- Creates encumbrance on fund

#### Reject Purchase Order
```
POST /acquisition/purchase-orders/{po_id}/reject
Body: { "reason": "Insufficient funds in Adult Fiction" }
```
- Director/admin only
- Changes status to rejected
- Records rejection reason

#### Mark as Submitted to Vendor
```
POST /acquisition/purchase-orders/{po_id}/submit-to-vendor
```
- Staff access required
- Requires approved status
- Changes status to submitted
- Records submission date

#### Receive Items
```
POST /acquisition/purchase-orders/{po_id}/receive
Body: { "item_id": 123, "quantity_received": 5, "catalog_item_id": 456 }
```
- Staff access required
- Updates received_quantity
- Links to catalog item
- Updates PO status:
  - partially_received if some items received
  - received if all items received
- Updates fund amounts:
  - Reduces encumbered_amount
  - Increases spent_amount

#### Generate PDF
```
GET /acquisition/purchase-orders/{po_id}/pdf
```
- Staff access required
- Generates printable PO
- Includes vendor info, items, totals
- Suitable for faxing/emailing to vendor

### External Catalog Search (Prefix: `/acquisition/external`)

#### Search Open Library
```
GET /acquisition/external/open-library/search
Query: q (search query)
```
- Staff access required
- Searches Open Library
- Returns title, author, ISBN, cover

#### Get Open Library Details
```
GET /acquisition/external/open-library/work/{work_id}
```
- Staff access required
- Fetches detailed metadata
- Used for import to selection list

#### Search Google Books
```
GET /acquisition/external/google-books/search
Query: q (search query)
```
- Staff access required
- Searches Google Books
- Returns title, author, ISBN, cover

#### Get Google Books Details
```
GET /acquisition/external/google-books/volume/{volume_id}
```
- Staff access required
- Fetches detailed metadata

## Business Rules

### Fund Rules
1. **Unique Code**: Fund codes must be unique per fiscal year
2. **Budget Constraints**: Cannot encumber more than available
3. **Closed Funds**: Cannot create new POs on closed funds
4. **Rollover**: New fiscal year funds must not exist before rollover

### Vendor Rules
1. **Active Status**: Inactive vendors can't be used for new POs
2. **Historical Data**: Vendors never hard-deleted to preserve PO history

### Selection List Rules
1. **Staff Only**: Only staff can manage selection lists
2. **No Duplicates**: No automatic duplicate detection (staff responsibility)
3. **Priority Sorting**: High priority items shown first

### Purchase Order Rules
1. **Approval Required**: Orders over threshold require director approval (threshold configurable)
2. **Draft Editing**: Can only edit draft POs
3. **Fund Availability**: Cannot approve if fund lacks available amount
4. **Sequential PO Numbers**: PO numbers auto-generated sequentially
5. **Encumbrance**: Approved POs encumber funds until received
6. **Partial Receipt**: Can receive items incrementally
7. **Complete Receipt**: All items received releases full encumbrance

### Receiving Rules
1. **Must Be Approved**: Can only receive items on approved/submitted POs
2. **Quantity Validation**: Cannot receive more than ordered
3. **Cataloging Link**: Receiving can link to catalog item (optional)
4. **Fund Update**: Receipt moves amount from encumbered to spent

## Workflows

### Fund Setup Workflow (Annual)
1. Director creates funds for new fiscal year
2. Sets allocated amounts based on budget
3. Example funds:
   - ADULT-FIC: $15,000
   - ADULT-NF: $12,000
   - CHILD: $10,000
   - YA: $8,000
   - AV: $5,000
4. Activates funds
5. Previous year funds closed

### Fiscal Year Rollover Workflow
1. Director initiates rollover
2. Specifies source year (2024) and target year (2025)
3. Sets percentage (e.g., 100% for same budget, 95% for cut)
4. System:
   - Creates new funds for 2025
   - Copies structure
   - Scales allocated amounts by percentage
   - Closes 2024 funds
5. Staff begin using 2025 funds

### Selection List Workflow
1. Patron requests book via form
2. Staff adds to selection list:
   - Priority: high (patron request)
   - Notes: "Patron request - Jane Doe"
3. Collection development librarian reviews list
4. Decides to purchase 10 items
5. Creates purchase order from selection items
6. Selection items removed from list after ordering

### External Catalog Import Workflow
1. Staff hears about new book on NPR
2. Searches Open Library for title
3. Finds book in search results
4. Clicks "Add to Selection List"
5. System imports:
   - Title: "The New Book"
   - Author: "Jane Author"
   - ISBN: 978-1234567890
   - Cover: URL
   - Estimated price: $25.00 (from OL)
6. Staff sets priority and notes
7. Item appears in selection list

### Purchase Order Creation Workflow
1. Staff creates new PO
2. Selects vendor: Baker & Taylor
3. Selects fund: ADULT-FIC
4. Adds items:
   - Item 1: Book A, qty 1, price $25.00
   - Item 2: Book B, qty 2, price $18.00
   - Item 3: Book C, qty 1, price $30.00
5. System calculates total: $91.00
6. Staff adds notes: "Rush order for book club"
7. Saves as draft
8. Reviews and submits for approval
9. Status: pending_approval

### Approval Workflow
1. Director receives notification
2. Reviews PO details
3. Checks fund availability:
   - ADULT-FIC available: $8,500
   - PO total: $91.00
   - Sufficient funds
4. Approves PO
5. System:
   - Sets status: approved
   - Records approver and timestamp
   - Creates encumbrance: $91.00
   - Updates fund:
     - Encumbered: +$91.00
     - Available: -$91.00
6. Staff notified of approval

### Submission to Vendor Workflow
1. Staff marks PO as submitted
2. Generates PDF
3. Sends to vendor via:
   - Email
   - Fax
   - Vendor website
4. Status: submitted
5. Awaits delivery

### Receiving Workflow
1. Box arrives from vendor
2. Staff unpacks items
3. For each item:
   - Scans barcode or checks off list
   - If in catalog already:
     - Links PO item to catalog item
   - If new:
     - Creates basic catalog record
     - Links PO item to new catalog item
   - Records quantity received
4. System updates PO:
   - After receiving Book A (1 of 3 items):
     - Status: partially_received
   - After receiving Book B (2 of 3 items):
     - Status: partially_received
   - After receiving Book C (3 of 3 items):
     - Status: received
5. System updates fund:
   - Encumbered: -$91.00
   - Spent: +$91.00
   - Available: unchanged (already reduced at approval)

### Rejection Workflow
1. Director reviews PO
2. Finds issue: fund depleted
3. Rejects with reason: "Adult Fiction fund exhausted for Q1"
4. Status: rejected
5. Staff notified
6. Staff options:
   - Delete PO
   - Switch to different fund
   - Reduce quantity
   - Resubmit later when fund replenished

### Cancellation Workflow
1. PO approved but vendor discontinues book
2. Staff cancels PO
3. Status: cancelled
4. System:
   - Releases encumbrance
   - Returns funds to available
   - Fund: Encumbered -$91.00, Available +$91.00
5. PO preserved for audit

## Configuration Options

### System Settings
- Approval threshold (e.g., require approval for POs over $500)
- PO number format (e.g., "PO-{year}-{seq}")
- Automatic encumbrance on approval (default: true)
- Default fiscal year start date

### Fund Settings
- Fund code format
- Required vs. optional fields
- Budget warning threshold (e.g., warn at 90% spent)

### Vendor Settings
- Required vendor fields
- Payment terms tracking
- Discount rates

## Common Use Cases

### Use Case 1: Quarterly Collection Development
**Actor**: Collection Development Librarian
**Precondition**: New fiscal year, funds allocated
**Steps**:
1. Review selection list (50 items)
2. Sort by priority
3. Filter high priority patron requests (15 items)
4. Create PO to Baker & Taylor:
   - Add 15 items
   - Total: $375.00
   - Fund: ADULT-FIC ($15,000 allocated)
5. Submit for approval
6. Director approves
7. Send to vendor
8. Receive items over 2-3 weeks
9. Catalog and add to collection

### Use Case 2: Emergency Purchase
**Actor**: Director
**Precondition**: Local author event, need books quickly
**Steps**:
1. Create PO to local bookstore
2. Add single item: Local Author Book, qty 25
3. Total: $500.00
4. Fund: ADULT-FIC
5. Self-approve (director privilege)
6. Pick up books from store
7. Immediately receive all items
8. Status: received
9. Books ready for event

### Use Case 3: Budget Monitoring
**Actor**: Director
**Precondition**: Mid-year budget review
**Steps**:
1. View all funds
2. ADULT-FIC:
   - Allocated: $15,000
   - Encumbered: $2,500 (pending orders)
   - Spent: $8,000
   - Available: $4,500
3. On track for year
4. CHILD:
   - Allocated: $10,000
   - Encumbered: $0
   - Spent: $2,000
   - Available: $8,000
5. Underspent, encourage children's librarian to order

### Use Case 4: Fiscal Year Rollover
**Actor**: Director
**Precondition**: December 31, planning for new year
**Steps**:
1. Review current year (2024) spending
2. Close all 2024 funds
3. Initiate rollover:
   - Source: 2024
   - Target: 2025
   - Percentage: 95% (5% budget cut)
4. System creates 2025 funds:
   - ADULT-FIC: $14,250 (was $15,000)
   - ADULT-NF: $11,400 (was $12,000)
   - CHILD: $9,500 (was $10,000)
   - YA: $7,600 (was $8,000)
   - AV: $4,750 (was $5,000)
5. Staff begin ordering from 2025 funds in January

### Use Case 5: Vendor Comparison
**Actor**: Acquisitions Staff
**Precondition**: Multiple vendor quotes
**Steps**:
1. Create draft PO for Vendor A
2. Add items, note total: $1,250
3. Create draft PO for Vendor B
4. Same items, total: $1,100 (better pricing)
5. Delete Vendor A PO
6. Submit Vendor B PO for approval
7. Save $150

## Edge Cases and Limitations

### Edge Case 1: Partial Shipment from Vendor
**Scenario**: Ordered 10 items, vendor ships 7, backordered 3
**Handling**: Receive 7 items individually. PO status: partially_received. When backorder arrives, receive remaining 3. Status changes to received.

### Edge Case 2: Over-Encumbered Fund
**Scenario**: $500 available, try to approve $750 PO
**Handling**: Approval fails. Director must:
- Split PO
- Switch fund
- Wait for encumbrances to clear
- Increase fund allocation

### Edge Case 3: Item Discontinued After Approval
**Scenario**: Vendor can't fulfill item on approved PO
**Handling**: Staff marks item as cancelled in PO system. Manually adjust received qty to 0. Partial encumbrance released.

### Edge Case 4: Price Increase After Approval
**Scenario**: Approved at $25, vendor charges $30
**Handling**: Staff notes discrepancy. Can:
- Accept higher price (manual fund adjustment)
- Reject shipment
- Negotiate with vendor

### Edge Case 5: Fund Closed Mid-Year
**Scenario**: Budget frozen, fund closed
**Handling**: Existing approved POs remain encumbered. New POs cannot be created or approved on closed fund. Must use different fund or wait for reopening.

### Limitation 1: No Automatic Price Updates
Prices entered manually. No live connection to vendor catalogs for current pricing.

### Limitation 2: No Standing Orders
System doesn't support automatic recurring orders (e.g., monthly magazine subscriptions). Must create PO each time.

### Limitation 3: No Invoice Matching
Vendor invoices not imported/matched against POs. Manual verification required.

### Limitation 4: No Multi-Fund POs
Each PO must be tied to single fund. Can't split PO across funds.

### Limitation 5: No Bid Management
No built-in bid tracking for RFPs. Separate process required.

### Limitation 6: No Inventory Before Receipt
Items don't exist in catalog until received. Can't pre-catalog.

## Performance Considerations

1. **Pagination**: All list endpoints paginated
2. **Filtering**: Indexes on status, fiscal_year for fast queries
3. **Computed Properties**: Available amount calculated on-the-fly (not stored)
4. **Cascade Deletes**: PO deletion automatically removes items
5. **Foreign Keys**: Vendor/fund deletes fail if referenced by POs (data integrity)

## Integration with Other Systems

### Cataloging Integration
- Received items linked to catalog records
- Triggers cataloging workflow
- Item copies created for circulation

### Budget/Finance Integration
- Export fund data for financial reports
- Encumbrance and spend tracking
- Integration with accounting system (future)

### Vendor Management
- Vendor performance tracking
- Payment processing (future)

## Related Features

- **Catalog**: Items added to catalog upon receipt
- **Inventory**: Item copies created for received items
- **Finance**: Budget and fund tracking

## API Service Layer

Key service functions (in `/home/user/lsc/backend/app/services/`):

- `po_pdf.py`: PDF generation for purchase orders

## Testing Recommendations

1. **Fund Budget Tests**: Verify available_amount calculations
2. **Encumbrance Tests**: Ensure funds properly encumbered/released
3. **Approval Tests**: Verify approval workflow and permissions
4. **Receiving Tests**: Ensure quantities and fund updates correct
5. **Rollover Tests**: Verify fiscal year rollover accuracy
6. **Validation Tests**: Ensure cannot over-encumber funds
7. **Cascade Tests**: Verify PO item deletion on PO delete
8. **Status Transition Tests**: Ensure valid state transitions only
