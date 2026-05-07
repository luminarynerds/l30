<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Elementary Partner Management Workflow

## Overview

This documentation covers the complete workflow for managing elementary school outreach partners in the L30 library system. The implementation includes:

1. Creating a new outreach partner (Schitt Creek Elementary)
2. Adding multiple contacts with different roles
3. Updating partner status from PROSPECT to ACTIVE
4. Assigning a staff liaison via partnership tier upgrade
5. Verifying all data is stored correctly

## Implementation Files

### 1. Seed Script
**File**: `scripts/seed_elementary_partner.py`

A standalone Python script that creates an elementary school partner with complete workflow demonstration.

**Usage:**
```bash
export DATABASE_URL='postgresql+asyncpg://user:password@localhost/lsc_db'
python scripts/seed_elementary_partner.py
```

**Output:**
- Creates partner: Schitt Creek Elementary
- Primary contact: Principal Jane Doe (jane@sce.edu)
- Secondary contact: Librarian John Smith (john@sce.edu)
- Updates status: PROSPECT → ACTIVE
- Assigns liaison: Tier upgraded to PLATINUM
- Verifies all data persisted correctly

### 2. Management Script
**File**: `add_elementary_partner.py`

Alternative script with enhanced logging and error handling.

**Usage:**
```bash
export DATABASE_URL='postgresql+asyncpg://user:password@localhost/lsc_db'
python add_elementary_partner.py
```

### 3. Test Suite
**File**: `app/tests/test_elementary_partner_workflow.py`

Comprehensive test suite for the partner management workflow.

**Test Classes:**
- `TestElementaryPartnerWorkflow` - Main workflow tests
- `TestPartnerDataIntegrity` - Data integrity tests

**Running Tests:**
```bash
pytest app/tests/test_elementary_partner_workflow.py -v
```

## Data Model Overview

### OutreachPartner
Main model for storing partner organization information.

**Key Fields:**
- `id`: Unique identifier
- `name`: Organization name
- `partner_type`: Type of partner (SCHOOL, DAYCARE, etc.)
- `status`: Partner status (PROSPECT, ACTIVE, INACTIVE, SUSPENDED, TERMINATED)
- `partnership_tier`: Service level (BRONZE, SILVER, GOLD, PLATINUM)
- `school_level`: School education level (ELEMENTARY, MIDDLE, HIGH, etc.)
- `primary_contact_*`: Primary contact information
- `secondary_contact_*`: Secondary contact information
- `address_*`: Full address fields
- `allows_bulk_checkout`: Enable bulk/classroom checkouts
- `allows_institutional_card`: Enable organizational library cards
- `requires_deposit`: Require deposit for checkouts
- `checkout_limit`: Maximum items per checkout
- `loan_period_days`: Extended loan period
- `tags`: Flexible tagging (JSONB)
- `custom_fields`: Organization-specific data (JSONB)
- `created_by_id`: Audit trail

### OutreachPartnerContact
Additional contacts for a partner organization.

**Key Fields:**
- `id`: Unique identifier
- `partner_id`: Foreign key to OutreachPartner
- `name`: Contact person name
- `title`: Job title (e.g., "Principal", "Librarian")
- `email`: Email address
- `phone`: Phone number
- `role`: Role description
- `is_primary`: Whether this is the primary contact
- `receives_notifications`: Email notification preference
- `preferred_contact_method`: Contact preference (email, phone, text)
- `notes`: Additional notes

## Workflow Steps

### Step 1: Create Partner
```python
partner = OutreachPartner(
    name="Schitt Creek Elementary",
    partner_type=PartnerType.SCHOOL.value,
    status=PartnerStatus.PROSPECT.value,
    partnership_tier=PartnershipTier.BRONZE.value,
    school_level=SchoolLevel.ELEMENTARY.value,
    # ... additional fields
)
db.add(partner)
await db.flush()
```

### Step 2: Add Secondary Contact
```python
contact = OutreachPartnerContact(
    partner_id=partner_id,
    name="Librarian John Smith",
    title="School Librarian",
    email="john@sce.edu",
    role="Librarian",
    is_primary=False,
    # ... additional fields
)
db.add(contact)
await db.flush()
```

### Step 3: Update Status to ACTIVE
```python
partner.status = PartnerStatus.ACTIVE.value
await db.flush()
```

### Step 4: Assign Staff Liaison
```python
# Staff liaison is assigned by upgrading partnership tier to PLATINUM
# PLATINUM tier includes: all services + dedicated staff liaison
partner.partnership_tier = PartnershipTier.PLATINUM.value
await db.flush()
```

### Step 5: Commit and Verify
```python
await db.commit()

# Verify from database
query = select(OutreachPartner).where(OutreachPartner.id == partner_id)
result = await db.execute(query)
verified_partner = result.scalar_one()
```

## Partnership Tiers

The system supports four partnership tiers:

1. **BRONZE** (Basic)
   - Standard visits
   - Bulk checkouts
   - Basic institutional support

2. **SILVER** (Enhanced)
   - Dedicated programs
   - Monthly collections
   - Enhanced checkout limits

3. **GOLD** (Premium)
   - Custom programs
   - Librarian consultation
   - Reading ambassadors
   - Advanced analytics

4. **PLATINUM** (VIP)
   - All services
   - **Dedicated staff liaison** ← Staff liaison assignment
   - Priority support
   - Custom reporting

## Partner Status Values

- **PROSPECT**: Initial status for new partnerships
- **ACTIVE**: Currently active partnership
- **INACTIVE**: Temporarily inactive
- **SUSPENDED**: Suspended due to policy violation or other issues
- **TERMINATED**: Partnership ended

## API Endpoints

### Create Partner
```
POST /api/v1/outreach/partners
Content-Type: application/json

{
  "name": "Schitt Creek Elementary",
  "partner_type": "school",
  "status": "prospect",
  "school_level": "elementary",
  "primary_contact_name": "Principal Jane Doe",
  "primary_contact_email": "jane@sce.edu",
  "address_line1": "123 Main Street",
  "city": "Schitt Creek",
  "state": "CA",
  "zip_code": "90210"
}
```

### Add Contact
```
POST /api/v1/outreach/partners/{partner_id}/contacts
Content-Type: application/json

{
  "name": "Librarian John Smith",
  "title": "School Librarian",
  "email": "john@sce.edu",
  "role": "Librarian",
  "is_primary": false
}
```

### Update Partner
```
PUT /api/v1/outreach/partners/{partner_id}
Content-Type: application/json

{
  "status": "active",
  "partnership_tier": "platinum"
}
```

### List Contacts
```
GET /api/v1/outreach/partners/{partner_id}/contacts
```

### Get Partner Details
```
GET /api/v1/outreach/partners/{partner_id}
```

## Example Complete Workflow

```python
import asyncio
from sqlalchemy import select
from app.core.database import get_async_session
from app.models.outreach import (
    OutreachPartner, OutreachPartnerContact,
    PartnerType, PartnerStatus, PartnershipTier, SchoolLevel
)

async def complete_workflow():
    async with get_async_session() as session:
        # 1. Create partner
        partner = OutreachPartner(
            name="Schitt Creek Elementary",
            partner_type=PartnerType.SCHOOL.value,
            status=PartnerStatus.PROSPECT.value,
            partnership_tier=PartnershipTier.BRONZE.value,
            school_level=SchoolLevel.ELEMENTARY.value,
            primary_contact_name="Principal Jane Doe",
            primary_contact_email="jane@sce.edu",
            created_by_id=1
        )
        session.add(partner)
        await session.flush()
        partner_id = partner.id

        # 2. Add secondary contact
        contact = OutreachPartnerContact(
            partner_id=partner_id,
            name="Librarian John Smith",
            email="john@sce.edu",
            role="Librarian",
            is_primary=False
        )
        session.add(contact)
        await session.flush()

        # 3. Update status
        partner.status = PartnerStatus.ACTIVE.value

        # 4. Assign staff liaison
        partner.partnership_tier = PartnershipTier.PLATINUM.value

        # 5. Commit and verify
        await session.commit()

        # Verify
        query = select(OutreachPartner).where(OutreachPartner.id == partner_id)
        result = await session.execute(query)
        verified = result.scalar_one()

        assert verified.status == PartnerStatus.ACTIVE.value
        assert verified.partnership_tier == PartnershipTier.PLATINUM.value

# Run workflow
asyncio.run(complete_workflow())
```

## Testing

### Run All Tests
```bash
pytest app/tests/test_elementary_partner_workflow.py -v
```

### Run Specific Test Class
```bash
pytest app/tests/test_elementary_partner_workflow.py::TestElementaryPartnerWorkflow -v
```

### Run Specific Test
```bash
pytest app/tests/test_elementary_partner_workflow.py::TestElementaryPartnerWorkflow::test_01_create_elementary_partner_with_prospect_status -v
```

### Test Coverage
```bash
pytest app/tests/test_elementary_partner_workflow.py --cov=app.models.outreach --cov=app.schemas.outreach
```

## Verification Checklist

After running the workflow, verify:

- [ ] Partner created with correct name: "Schitt Creek Elementary"
- [ ] Partner type set to: SCHOOL
- [ ] Initial status set to: PROSPECT
- [ ] School level set to: ELEMENTARY
- [ ] Primary contact: Principal Jane Doe (jane@sce.edu)
- [ ] Secondary contact added: Librarian John Smith (john@sce.edu)
- [ ] Status updated to: ACTIVE
- [ ] Partnership tier upgraded to: PLATINUM
- [ ] All contacts stored in database
- [ ] Contact information accurate and complete
- [ ] Cascade delete works (contacts deleted when partner deleted)

## Database Schema

### outreach_partners table
```sql
CREATE TABLE outreach_partners (
    id INTEGER PRIMARY KEY,
    name VARCHAR(300) NOT NULL,
    partner_type VARCHAR(50) NOT NULL,
    status VARCHAR(50) NOT NULL,
    partnership_tier VARCHAR(50) NOT NULL,
    school_level VARCHAR(50),
    school_district VARCHAR(200),
    primary_contact_name VARCHAR(200),
    primary_contact_email VARCHAR(255),
    address_line1 VARCHAR(255),
    city VARCHAR(100),
    state VARCHAR(50),
    zip_code VARCHAR(20),
    -- ... additional fields
    created_by_id INTEGER,
    FOREIGN KEY (created_by_id) REFERENCES users(id)
);
```

### outreach_partner_contacts table
```sql
CREATE TABLE outreach_partner_contacts (
    id INTEGER PRIMARY KEY,
    partner_id INTEGER NOT NULL,
    name VARCHAR(200) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(30),
    role VARCHAR(100),
    is_primary BOOLEAN,
    FOREIGN KEY (partner_id) REFERENCES outreach_partners(id) ON DELETE CASCADE
);
```

## Indexes

For performance optimization:

- `ix_outreach_partners_type_status` - (partner_type, status)
- `ix_outreach_partners_name` - (name)
- `ix_outreach_partner_contacts_partner` - (partner_id)

## References

- [OutreachPartner Model](../app/models/outreach.py)
- [OutreachPartner Schemas](../app/schemas/outreach.py)
- [Outreach API Endpoints](../app/api/v1/outreach.py)
- [Test Suite](../app/tests/test_elementary_partner_workflow.py)
