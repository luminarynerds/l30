# Equipment API Endpoints Documentation

This document describes the three core equipment API endpoints for creating, listing, and updating equipment.

## Endpoints Overview

### 1. POST /equipment - Create Equipment

**Purpose:** Create a new equipment item in the library's inventory.

**Endpoint:** `POST /api/v1/equipment`

**Authentication:** Required (staff/admin role)

**Request Body:**
```json
{
  "type": "LAPTOP",
  "name": "Dell Latitude 5520",
  "serial": "DL5520-001",
  "barcode": "EQP-DL5520-001",
  "description": "Optional description",
  "manufacturer": "Dell",
  "model": "Latitude 5520",
  "model_year": 2023,
  "requires_agreement": true,
  "max_checkout_days": 7,
  "fine_per_day": 5.00,
  "max_renewals": 1,
  "deposit_required": false,
  "location": "Main Branch",
  "replacement_cost": 1500.00
}
```

**Request Fields:**
- `type` (string, required): Equipment type - LAPTOP, HOTSPOT, PROJECTOR, TABLET, CAMERA, etc.
- `name` (string, required): Equipment name/title
- `serial` (string, optional): Serial number
- `barcode` (string, required): Unique barcode for scanning
- All other fields are optional

**Success Response:** `201 Created`
```json
{
  "id": 1,
  "name": "Dell Latitude 5520",
  "equipment_type": "laptop",
  "serial_number": "DL5520-001",
  "barcode": "EQP-DL5520-001",
  "status": "available",
  "condition": "good",
  "requires_agreement": true,
  "max_checkout_days": 7,
  "fine_per_day": "5.00",
  "max_renewals": 1,
  "deposit_required": false,
  "location": "Main Branch",
  "replacement_cost": "1500.00",
  "is_available": true,
  "needs_maintenance": false,
  "total_checkouts": 0,
  "created_at": "2024-02-25T17:30:00Z",
  "updated_at": null,
  "retired_at": null
}
```

**Error Responses:**
- `400 Bad Request`: Invalid input data
- `401 Unauthorized`: Not authenticated
- `403 Forbidden`: Insufficient permissions

---

### 2. GET /equipment - List Equipment with Type Filter

**Purpose:** Retrieve a list of equipment with optional filtering by type.

**Endpoint:** `GET /api/v1/equipment`

**Authentication:** Optional (public access)

**Query Parameters:**
```
GET /api/v1/equipment?equipment_type=laptop&page=1&per_page=20
```

- `equipment_type` (string, optional): Filter by equipment type (laptop, hotspot, projector, tablet, camera, etc.)
- `status` (string, optional): Filter by status (available, checked_out, in_maintenance, etc.)
- `condition` (string, optional): Filter by condition (excellent, good, fair, poor, needs_repair)
- `location` (string, optional): Filter by location
- `page` (integer, optional): Page number (default: 1)
- `per_page` (integer, optional): Items per page (default: 20)

**Success Response:** `200 OK`
```json
{
  "items": [
    {
      "id": 1,
      "name": "Dell Latitude 5520",
      "equipment_type": "laptop",
      "serial_number": "DL5520-001",
      "barcode": "EQP-DL5520-001",
      "status": "available",
      "condition": "good",
      "requires_agreement": true,
      "max_checkout_days": 7,
      "fine_per_day": "5.00",
      "location": "Main Branch",
      "is_available": true,
      "needs_maintenance": false,
      "total_checkouts": 5,
      "created_at": "2024-02-25T17:30:00Z"
    },
    {
      "id": 2,
      "name": "Dell Latitude 5521",
      "equipment_type": "laptop",
      "serial_number": "DL5521-001",
      "barcode": "EQP-DL5521-001",
      "status": "available",
      "condition": "good",
      "requires_agreement": true,
      "max_checkout_days": 7,
      "fine_per_day": "5.00",
      "location": "North Branch",
      "is_available": true,
      "needs_maintenance": false,
      "total_checkouts": 3,
      "created_at": "2024-02-26T09:15:00Z"
    }
  ],
  "total": 2,
  "page": 1,
  "per_page": 20,
  "pages": 1
}
```

**Example Requests:**

List all laptops:
```bash
curl -X GET "http://localhost:8000/api/v1/equipment?equipment_type=laptop"
```

List available equipment:
```bash
curl -X GET "http://localhost:8000/api/v1/equipment?status=available"
```

List equipment in good condition:
```bash
curl -X GET "http://localhost:8000/api/v1/equipment?condition=good"
```

List with pagination:
```bash
curl -X GET "http://localhost:8000/api/v1/equipment?page=2&per_page=10"
```

---

### 3. PATCH /equipment/{id} - Update Equipment Condition

**Purpose:** Update equipment details, particularly the condition status.

**Endpoint:** `PATCH /api/v1/equipment/{id}`

**Authentication:** Required (staff/admin role)

**Path Parameters:**
- `id` (integer, required): Equipment ID

**Request Body:**
```json
{
  "condition": "good",
  "status": "available",
  "location": "Main Branch",
  "notes": "Recently serviced and tested"
}
```

**Updateable Fields:**
- `condition` (string): excellent, good, fair, poor, needs_repair, non_functional
- `status` (string): available, checked_out, reserved, in_maintenance, damaged, lost, retired
- `name` (string): Equipment name
- `description` (string): Equipment description
- `location` (string): Current location
- `notes` (string): Equipment notes
- `requires_agreement` (boolean): Whether equipment requires an agreement
- `max_checkout_days` (integer): Maximum checkout period
- `fine_per_day` (number): Fine per day for overdue
- `max_renewals` (integer): Maximum renewal count
- `deposit_required` (boolean): Whether deposit is required
- `deposit_amount` (number): Deposit amount
- `replacement_cost` (number): Replacement cost
- `is_high_demand` (boolean): Whether equipment is high demand

**Success Response:** `200 OK`
```json
{
  "id": 1,
  "name": "Dell Latitude 5520",
  "equipment_type": "laptop",
  "serial_number": "DL5520-001",
  "barcode": "EQP-DL5520-001",
  "status": "available",
  "condition": "good",
  "requires_agreement": true,
  "max_checkout_days": 7,
  "fine_per_day": "5.00",
  "max_renewals": 1,
  "deposit_required": false,
  "location": "Main Branch",
  "replacement_cost": "1500.00",
  "notes": "Recently serviced and tested",
  "is_available": true,
  "needs_maintenance": false,
  "total_checkouts": 5,
  "created_at": "2024-02-25T17:30:00Z",
  "updated_at": "2024-02-25T18:45:00Z"
}
```

**Error Responses:**
- `400 Bad Request`: Invalid input data
- `401 Unauthorized`: Not authenticated
- `403 Forbidden`: Insufficient permissions
- `404 Not Found`: Equipment not found

**Example Requests:**

Update condition to GOOD:
```bash
curl -X PATCH "http://localhost:8000/api/v1/equipment/1" \
  -H "Content-Type: application/json" \
  -d '{"condition": "good"}'
```

Update multiple fields:
```bash
curl -X PATCH "http://localhost:8000/api/v1/equipment/1" \
  -H "Content-Type: application/json" \
  -d '{
    "condition": "excellent",
    "location": "North Branch",
    "notes": "Maintenance completed"
  }'
```

Update status to in maintenance:
```bash
curl -X PATCH "http://localhost:8000/api/v1/equipment/1" \
  -H "Content-Type: application/json" \
  -d '{"status": "in_maintenance"}'
```

---

## Equipment Types

The following equipment types are supported:

- `laptop` - LAPTOP
- `hotspot` - HOTSPOT (Mobile hotspot device)
- `projector` - PROJECTOR
- `tablet` - TABLET
- `e_reader` - E_READER (E-reader device)
- `camera` - CAMERA
- `audio_recorder` - AUDIO_RECORDER
- `calculator` - CALCULATOR
- `charger` - CHARGER
- `headphones` - HEADPHONES
- `keyboard` - KEYBOARD
- `mouse` - MOUSE
- `webcam` - WEBCAM
- `microphone` - MICROPHONE
- `tripod` - TRIPOD
- `light_kit` - LIGHT_KIT
- `gaming_console` - GAMING_CONSOLE
- `vr_headset` - VR_HEADSET
- `telescope` - TELESCOPE
- `other` - OTHER

## Equipment Condition States

- `excellent` - Equipment in perfect condition
- `good` - Equipment in good working condition
- `fair` - Equipment working but showing signs of wear
- `poor` - Equipment functioning but with notable issues
- `needs_repair` - Equipment requires maintenance/repair
- `non_functional` - Equipment is not working

## Equipment Status States

- `available` - Equipment available for checkout
- `checked_out` - Currently checked out by a patron
- `reserved` - Reserved by a patron
- `in_maintenance` - Currently undergoing maintenance
- `damaged` - Equipment is damaged
- `lost` - Equipment is lost
- `retired` - Equipment is retired from service

## Testing the Endpoints

### Test Scenario 1: Create and List Equipment

```bash
# 1. Create a laptop
curl -X POST "http://localhost:8000/api/v1/equipment" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "LAPTOP",
    "name": "Dell Latitude 5520",
    "serial": "DL5520-001",
    "barcode": "EQP-DL5520-001"
  }'

# 2. List all laptops
curl -X GET "http://localhost:8000/api/v1/equipment?equipment_type=laptop"

# 3. Update condition to GOOD
curl -X PATCH "http://localhost:8000/api/v1/equipment/1" \
  -H "Content-Type: application/json" \
  -d '{"condition": "good"}'
```

### Test Scenario 2: Filter and Update

```bash
# 1. List all available equipment
curl -X GET "http://localhost:8000/api/v1/equipment?status=available"

# 2. Update a specific equipment's condition
curl -X PATCH "http://localhost:8000/api/v1/equipment/1" \
  -H "Content-Type: application/json" \
  -d '{
    "condition": "excellent",
    "notes": "Maintenance completed"
  }'

# 3. Verify the update
curl -X GET "http://localhost:8000/api/v1/equipment/1"
```

---

## Implementation Details

### Database Models

Equipment data is stored in the `equipment` table with the following key fields:

- `id` (integer, primary key)
- `name` (string, required)
- `equipment_type` (enum)
- `serial_number` (string, unique, optional)
- `barcode` (string, unique, required)
- `status` (enum, default: available)
- `condition` (enum, default: good)
- `requires_agreement` (boolean, default: true)
- `max_checkout_days` (integer, default: 7)
- `fine_per_day` (decimal, default: 5.00)
- `max_renewals` (integer, default: 1)
- `deposit_required` (boolean, default: false)
- `location` (string)
- `replacement_cost` (decimal)
- `created_at` (timestamp)
- `updated_at` (timestamp)

### Business Logic

**Create Equipment:**
- Equipment is created with default status "available" and condition "good"
- If maintenance schedule is configured, next maintenance date is calculated
- A unique barcode is required and must be unique across the system

**List Equipment:**
- Supports filtering by type, status, condition, and location
- Results are paginated (default 20 items per page)
- Always includes computed properties: `is_available`, `needs_maintenance`

**Update Equipment:**
- Partial updates are supported (PATCH)
- Only provided fields are updated
- Condition changes are logged in the condition_logs table
- Status cannot be changed to certain states without proper workflow (handled elsewhere)

---

## Related Documentation

- Equipment Checkout API: See test_makerspace_equipment_checkout.py
- Equipment Maintenance: PATCH endpoint for status updates
- Equipment Reservations: POST /equipment/reservations
- Equipment Agreements: POST /equipment/agreements
