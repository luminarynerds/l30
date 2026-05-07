<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Print Management System

## Overview

LSC's Print Management System provides a complete printing solution for libraries, enabling patrons to submit print jobs from any device, manage costs, track printing quotas, and collect payments through multiple methods. Staff can monitor printer status, manage supplies, and resolve issues with low paper/toner alerts.

**Key Features:**
- Submit print jobs from any device (laptop, phone, kiosk, copy machine)
- Pay for prints via card, cash, or account balance
- Print preview before releasing jobs
- Cost display with B&W vs. color pricing
- Print quota tracking per user
- Scan to email (free)
- Copy machine integration
- Print release station with card scanning
- Printer alerts for supply issues
- Refund workflow for failed prints

---

## Architecture

### Database Models

#### Core Models

**PrintJob** - Represents a single print job
- Submitted by user or anonymous
- Tracks status through the workflow (submitted → queued → printing → held → completed)
- Stores cost breakdown for transparent pricing
- Links to printer and release station
- Includes payment information and refund tracking

**Printer** - Physical printer or copy machine
- Location and type information
- Supply level tracking (toner, paper)
- Usage statistics (jobs, pages, revenue)
- Maintenance scheduling
- Alert configuration

**PrintReleaseStation** - Physical kiosk for releasing held prints
- Card reader configuration (magnetic stripe, RFID, barcode, NFC)
- Payment capability (card, cash, display)
- PIN code settings for security
- Heartbeat monitoring for uptime

**PrintPricing** - Configurable pricing rules
- Per-page rates for B&W and color
- Bulk discounts for large jobs
- Copy machine surcharges
- Minimum charge thresholds
- Time-based pricing (effective_from/effective_to)

**PrintQuota** - Per-user printing quotas
- Monthly page limit (default 100 pages)
- Monthly dollar limit (default $10.00)
- Current month tracking
- Override capability for staff
- Enforcement flags

**PrintRefund** - Refund requests for failed prints
- Tracks reason and refund method
- Photo evidence support
- Approval workflow
- Status tracking

**ScanToEmail** - Free scan-to-email jobs from copy machines
- Recipient email configuration
- File storage and delivery tracking
- Error handling

**PrinterAlert** - Staff notifications for printer issues
- Alert types: low_toner, low_paper, offline, maintenance_due
- Severity levels: info, warning, critical
- Resolution tracking

### Services

**PrintService** - Manages print jobs
- Job submission with cost calculation
- Payment processing
- Quota enforcement
- Refund requests
- Job status tracking
- Scan to email

**PrinterManagementService** - Manages printers and infrastructure
- Printer registration and configuration
- Supply level updates and alert generation
- Release station management
- Maintenance scheduling
- Alert resolution

---

## API Endpoints

### Print Job Submission

#### Submit Print Job
```
POST /api/v1/print/submit
```

**Request:**
```json
{
  "job_name": "resume.pdf",
  "pages": 5,
  "copies": 1,
  "color_mode": "blackwhite",  // or "color"
  "double_sided": true,
  "device_id": "laptop_mac_address",
  "device_name": "John's Laptop",
  "device_type": "laptop"  // or "phone", "kiosk", "copy_machine"
}
```

**Response:**
```json
{
  "id": 123,
  "job_uid": "uuid-string",
  "job_name": "resume.pdf",
  "status": "submitted",
  "pages": 5,
  "copies": 1,
  "color_mode": "blackwhite",
  "cost": 0.50,
  "cost_breakdown": {
    "blackwhite_pages": 0.50,
    "total": 0.50
  },
  "submitted_at": "2026-02-20T10:30:00Z",
  "payment_processed": false,
  "release_code": "3847"
}
```

**Cost Calculation Logic:**
1. Base cost = pages * copies * (B&W: $0.10/page, Color: $0.50/page)
2. Apply double-sided discount if enabled
3. Apply bulk discount if pages > threshold
4. Add copy machine surcharge if applicable (10%)
5. Ensure minimum charge ($0.25)

### Print Queue Management

#### Get Print Queue
```
GET /api/v1/print/queue
```

**Parameters:**
- `printer_id` (optional) - Filter by printer

**Response:**
```json
{
  "queue_size": 12,
  "jobs": [
    {
      "id": 123,
      "job_name": "document.pdf",
      "pages": 10,
      "copies": 2,
      "color_mode": "color",
      "submitted_at": "2026-02-20T10:30:00Z"
    }
  ]
}
```

### Print Release & Payment

#### Get Release Station Info
```
GET /api/v1/print/release-station/{station_id}
```

**Response:**
```json
{
  "id": 1,
  "name": "Main Circulation Desk",
  "location": "Circulation Desk",
  "card_reader_type": "magnetic_stripe",
  "has_display": true,
  "has_cash_payment": true,
  "has_card_payment": true,
  "use_pin_code": true
}
```

#### Release Station Heartbeat
```
POST /api/v1/print/release-station/{station_id}/heartbeat
```

**Response:**
```json
{
  "success": true,
  "is_online": true
}
```

#### Process Payment
```
POST /api/v1/print/pay
```

**Request:**
```json
{
  "job_id": 123,
  "payment_method": "card",  // "card", "cash", "account_balance"
  "payment_reference": "txn_123456",
  "account_balance_used": 0.0
}
```

**Response:**
```json
{
  "success": true,
  "message": "Payment processed",
  "job_id": 123,
  "amount_charged": 0.50,
  "payment_method": "card"
}
```

#### Release Print Job
```
POST /api/v1/print/release
```

**Request:**
```json
{
  "job_id": 123,
  "release_station_id": 1,
  "card_number_last_4": "1234"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Print job released",
  "job_id": 123,
  "released_at": "2026-02-20T10:35:00Z"
}
```

### Quota Management

#### Get User's Print Quota
```
GET /api/v1/print/quota
```

**Response:**
```json
{
  "user_id": 456,
  "monthly_pages_limit": 100,
  "monthly_dollar_limit": 10.00,
  "pages_used_this_month": 25,
  "cost_incurred_this_month": 2.50,
  "pages_remaining": 75,
  "budget_remaining": 7.50
}
```

#### Reset Monthly Quotas (Admin Only)
```
POST /api/v1/print/quota/reset
```

**Response:**
```json
{
  "success": true,
  "message": "Reset quotas for 1523 users",
  "reset_count": 1523
}
```

### Refunds

#### Request Print Refund
```
POST /api/v1/print/refund
```

**Request:**
```json
{
  "job_id": 123,
  "reason": "Print quality issue",
  "refund_method": "account_credit",  // "card", "cash", "account_credit"
  "description": "Colors came out wrong, poor quality"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Refund request created",
  "refund_id": 789,
  "refund_amount": 0.50
}
```

### Printer Management (Staff Only)

#### List All Printers
```
GET /api/v1/print/printers
```

**Response:**
```json
[
  {
    "id": 1,
    "name": "Main Floor Laser",
    "location": "Main Floor East Wing",
    "printer_type": "laser",
    "status": "online",
    "is_enabled": true,
    "black_toner_level": 45.0,
    "paper_level": 78.0
  }
]
```

#### Register New Printer
```
POST /api/v1/print/printers
```

**Form Data:**
- `name` - Printer name (required)
- `printer_type` - Type: "inkjet", "laser", "copier", "multifunction" (required)
- `location` - Physical location (required)
- `model` - Brand/model (optional)
- `ipp_endpoint` - IPP endpoint URL (optional)

**Response:**
```json
{
  "id": 1,
  "name": "New Printer",
  "location": "2nd Floor",
  "printer_type": "laser",
  "status": "online",
  "is_enabled": true
}
```

#### Get Printer Statistics
```
GET /api/v1/print/printers/{printer_id}/stats
```

**Response:**
```json
{
  "printer_id": 1,
  "printer_name": "Main Floor Laser",
  "total_jobs_all_time": 2458,
  "total_pages_all_time": 45230,
  "total_revenue": 4523.00,
  "jobs_last_30_days": 145,
  "pages_last_30_days": 3250,
  "average_pages_per_job": 22.4
}
```

### Printer Alerts (Staff Only)

#### Get Printer Alerts
```
GET /api/v1/print/alerts
```

**Response:**
```json
[
  {
    "id": 1,
    "printer_id": 1,
    "printer_name": "Main Floor Laser",
    "printer_location": "Main Floor East Wing",
    "alert_type": "low_toner",
    "severity": "warning",
    "message": "Black toner level at 18% (threshold: 20%)",
    "created_at": "2026-02-20T10:30:00Z"
  }
]
```

#### Resolve Printer Alert
```
POST /api/v1/print/alerts/{alert_id}/resolve
```

**Response:**
```json
{
  "success": true,
  "message": "Alert resolved",
  "alert_id": 1
}
```

---

## Workflows

### Basic Print Workflow

1. **User Submits Job**
   - POST `/api/v1/print/submit`
   - System calculates cost and checks quota
   - Job created with status "submitted"

2. **Job is Queued**
   - Job assigned to printer
   - Status changes to "queued"

3. **Job Prints**
   - Status changes to "printing"
   - When complete, status becomes "held" at release station

4. **Payment at Release Station**
   - Release station displays job details
   - User scans card or provides payment
   - POST `/api/v1/print/pay` processes payment

5. **Job Release**
   - POST `/api/v1/print/release` completes transaction
   - User retrieves printout

### Refund Workflow

1. **Job Fails**
   - Printer hardware error or quality issue
   - Status changes to "failed"

2. **User Requests Refund**
   - POST `/api/v1/print/refund` with reason
   - Refund created with status "pending"

3. **Staff Approves**
   - Staff reviews and approves refund
   - Refund method applied (account credit, card, cash)
   - Status changes to "completed"

### Scan to Email Workflow

1. **User Initiates Scan**
   - At copy machine, user inputs email address
   - Scan job created with status "pending"

2. **Scan Completes**
   - Copy machine sends file to system
   - Email queued for delivery

3. **Email Sent**
   - Status changes to "sent"
   - User receives scanned document at email

---

## Configuration

### Pricing Configuration

Administrators can configure pricing through database updates:

```sql
UPDATE print_pricing
SET blackwhite_price_per_page = 0.08,
    color_price_per_page = 0.40,
    bulk_threshold_pages = 50,
    discount_percentage_for_bulk = 15
WHERE is_active = true;
```

### Quota Configuration

Default quotas (100 pages, $10/month) can be overridden per user:

```python
quota.monthly_pages_limit = 200
quota.monthly_dollar_limit = 20.00
quota.quota_override_enabled = True
quota.quota_override_reason = "Special research project"
```

### Printer Configuration

Configure printer supply thresholds and capabilities:

```python
printer.low_toner_threshold = 20.0  # Alert when below 20%
printer.low_paper_threshold = 15.0  # Alert when below 15%
printer.supports_color = True
printer.supports_double_sided = True
```

---

## Pricing Examples

### Black & White Printing

- Single page: $0.10
- 5 pages, 1 copy: $0.50
- 10 pages, 2 copies: $2.00 (but minimum $0.25)

### Color Printing

- Single page: $0.50
- 5 pages, 1 copy: $2.50
- 10 pages, 2 copies: $10.00

### Copy Machine with Surcharge

- 20 B&W pages: $2.00 base × 1.10 (10% surcharge) = $2.20

### Bulk Discount (if > 100 pages and 10% discount enabled)

- 150 B&W pages: $15.00 base - $1.50 (10% discount) = $13.50

---

## Security Considerations

- **PCI Compliance**: Card numbers stored as last 4 digits only
- **PIN Codes**: Optional PIN-based authentication at release stations
- **Card Scanning**: Magnetic stripe, RFID, or barcode support
- **Quota Enforcement**: Prevents unauthorized excessive printing
- **Audit Logging**: All print transactions logged for compliance
- **Anonymous Printing**: Supported with release code requirement

---

## Error Handling

### Common Errors

**Quota Exceeded**
```json
{
  "status_code": 400,
  "detail": "Print quota exceeded. You have 25 pages remaining this month."
}
```

**Payment Failed**
```json
{
  "status_code": 400,
  "detail": "Payment declined. Please try another payment method."
}
```

**Job Not Found**
```json
{
  "status_code": 404,
  "detail": "Print job not found"
}
```

**Invalid Printer State**
```json
{
  "status_code": 400,
  "detail": "Cannot release job that is not in held status (current: printing)"
}
```

---

## Testing

Comprehensive test suite available in `test_print_management_comprehensive.py`:

```bash
pytest tests/test_print_management_comprehensive.py -v
```

Test coverage includes:
- Job submission from various devices
- Cost calculations
- Quota enforcement
- Payment processing
- Release station workflow
- Refund workflow
- Scan to email
- Printer management
- Alert generation and resolution

---

## Future Enhancements

- Mobile app for job submission and tracking
- Cloud printing integration (Google Cloud Print, Mopria)
- Advanced analytics and usage reporting
- Credit card batch processing
- Print job scheduling (print later)
- Mobile print preview
- Cloud file integration (Google Drive, OneDrive)
- Print job collaboration
- Energy monitoring and eco-friendly options
