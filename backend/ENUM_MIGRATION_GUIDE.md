# Enum Migration Guide

## Overview
This document explains the enum changes introduced in migration `001_expand_enums.py`.

## Changes by Enum

### ItemStatus (ADDITIVE - Safe)
**Changes**: Added 6 new status values
```
NEW VALUES:
- lost_by_patron      → Item reported lost by patron
- lost_in_transit     → Item lost during transit
- claims_returned     → Patron claims they returned the item
- damaged_repairable  → Damaged but can be fixed
- damaged_withdrawn   → Damaged, item removed from collection
- in_mending          → Item in repair/mending
```

**Impact**: None - purely additive, existing values unchanged

---

### AddressStatus (BREAKING - Manual Review Required)
**Changes**: Renamed values to be more descriptive

| Old Value  | New Value      | Data Migration | Notes                          |
|-----------|----------------|-----------------|------------------------------|
| `current` | `valid`        | Auto-migrated   | Semantically equivalent      |
| `previous`| `invalid`      | Auto-migrated   | Assumes old address is bad   |
| -         | `returned_mail`| N/A             | New option for mail returns  |
| -         | `invalid`      | N/A             | New option for bad addresses |
| `unverified` | `unverified` | No change       | Kept as-is                   |

**Removed**: `CURRENT`, `PREVIOUS`
**Added**: `RETURNED_MAIL`, `INVALID`

**Impact**:
- ⚠️ Data is auto-migrated but semantics may not be perfect
- Review any code checking for `AddressStatus.CURRENT` or `.PREVIOUS`
- Update application logic if needed

---

### NoticePreference (BREAKING - Data Mapping Required)
**Changes**: Streamlined preference options

| Old Value   | New Value | Auto-Mapped To | Notes                         |
|-------------|-----------|-----------------|-------------------------------|
| `email`     | `email`   | email           | Kept as-is                    |
| `sms`       | `sms`     | sms             | Kept as-is                    |
| `phone`     | -         | sms             | Migrated to SMS               |
| `in_person` | -         | print           | Migrated to Print             |
| `no_contact`| -         | none            | Migrated to None              |
| -           | `print`   | N/A             | New option                    |
| -           | `none`    | N/A             | New explicit "no contact"     |

**Removed**: `PHONE`, `IN_PERSON`, `NO_CONTACT`
**Added**: `PRINT`, `NONE`

**Impact**:
- ⚠️ Patrons with `PHONE` preference will have notices sent via SMS instead
- ⚠️ Patrons with `IN_PERSON` will receive printed notices
- ⚠️ Patrons with `NO_CONTACT` will be marked as `NONE`
- Review patron preferences after migration
- Consider notification to affected patrons

---

## Data Migration Details

### Execution Flow
1. **Phase 1**: ItemStatus enum expanded (additive, safe)
2. **Phase 2**: AddressStatus enum recreated with mapping
3. **Phase 3**: NoticePreference enum recreated with mapping

### Rollback Capability
- **ItemStatus**: One-way forward (PostgreSQL doesn't support enum value removal)
- **AddressStatus**: Reversible with data remapping
- **NoticePreference**: Reversible with data remapping

### Testing Recommendations
Before deploying to production:

1. **Test on staging**:
   ```bash
   cd backend
   alembic upgrade head
   ```

2. **Verify data integrity**:
   ```sql
   -- Check ItemStatus values
   SELECT DISTINCT status FROM catalog_items;

   -- Check AddressStatus values
   SELECT DISTINCT status FROM patron_addresses;

   -- Check NoticePreference values
   SELECT DISTINCT notice_preference FROM patrons;
   ```

3. **Audit application code**:
   - Search for references to old enum values
   - Update any hardcoded checks for `CURRENT`, `PREVIOUS`, `PHONE`, `IN_PERSON`, `NO_CONTACT`
   - Test API responses with new enum values

4. **Check dependent systems**:
   - Reports using these enums
   - API contracts/OpenAPI specs
   - Frontend dropdown options
   - External integrations

## Monitoring After Migration

### Key Metrics to Watch
1. **Item Status Distribution**:
   - Monitor new status values usage
   - Alert if old values still appearing (shouldn't happen)

2. **Address Status Distribution**:
   - Check if mapped addresses are correct
   - Look for unexpected `invalid` addresses
   - Consider quality of old address data

3. **Notice Preference Distribution**:
   - Monitor which migrated groups (phone→sms, in_person→print)
   - Consider proactive outreach to patrons
   - Plan UI update to explain new options

## Required Code Changes

### Update Python Enums
✅ Already updated in `backend/app/models/user.py` and `backend/app/models/catalog.py`

### Update Database Schema Scripts
Update `essential_tables_v2.sql` or equivalent initialization scripts to reflect new enum values for fresh installs:
```sql
CREATE TYPE itemstatus AS ENUM (
    'available', 'checked_out', 'on_hold', 'in_transit', 'lost', 'damaged',
    'lost_by_patron', 'lost_in_transit', 'claims_returned',
    'damaged_repairable', 'damaged_withdrawn', 'in_mending'
);

CREATE TYPE addressstatus AS ENUM ('valid', 'unverified', 'returned_mail', 'invalid');
CREATE TYPE noticepreference AS ENUM ('email', 'sms', 'print', 'none');
```

### Update API Documentation
- OpenAPI/Swagger specs referencing these enums
- Frontend dropdown/selection options
- Integration documentation

## Queries for Data Analysis

### See what will be affected:
```sql
-- Addresses that will change value
SELECT
    COUNT(*),
    status,
    CASE
        WHEN status = 'current' THEN 'will become: valid'
        WHEN status = 'previous' THEN 'will become: invalid'
        ELSE 'no change'
    END as migration_effect
FROM patron_addresses
GROUP BY status;

-- Patrons with preferences that will change
SELECT
    COUNT(*),
    notice_preference,
    CASE
        WHEN notice_preference = 'phone' THEN 'will become: sms'
        WHEN notice_preference = 'in_person' THEN 'will become: print'
        WHEN notice_preference = 'no_contact' THEN 'will become: none'
        ELSE 'no change'
    END as migration_effect
FROM patrons
GROUP BY notice_preference;
```

## Questions?

This migration is **critical infrastructure work** that enables:
- Better inventory tracking (6 new item statuses)
- Clearer address management (VALID/INVALID over CURRENT/PREVIOUS)
- Modern contact preferences (PRINT instead of IN_PERSON)

For any issues during migration, check the alembic logs and contact the development team.
