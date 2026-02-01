# Data Migration Readiness Assessment

**Assessment Date:** 2026-02-01
**System:** Little Schitt Creek Library Management System (LSC)
**Purpose:** Evaluate readiness for data migration from legacy ILS systems

---

## Executive Summary

| Assessment Area | Status | Readiness |
|-----------------|--------|-----------|
| Legacy ILS Migration Plan | **Missing** | Not Ready |
| Data Mapping Documentation | **Partial** | Needs Work |
| Patron Data Import Validation | **Strong** | Ready |
| Circulation History Migration | **Good** | Ready |
| Item Barcode Compatibility | **Excellent** | Ready |
| Parallel Running / Cutover Strategy | **Missing** | Not Ready |

**Overall Readiness: 4/6 areas ready - 67%**

The LSC system has excellent internal data handling infrastructure but lacks explicit documentation and tooling for migrating FROM legacy ILS systems.

---

## 1. Legacy ILS Migration Plan

### Current Status: NOT READY

**Findings:**

The codebase contains extensive internal database migration infrastructure (Alembic) but lacks explicit migration plans for importing data from legacy ILS systems such as:
- Koha
- Evergreen
- Polaris
- Sierra
- Symphony
- Apollo/Biblionix
- CARL.X

**What Exists:**
- `ROADMAP_TO_FULL_ILS.md` - 26-week plan to transform LSC from internal operations to full public ILS
- `MIGRATION_RECOVERY_GUIDE.md` - Internal database schema migration documentation
- `API_MIGRATION_PLAN.md` - API standardization migration (60+ endpoints over 12 weeks)
- 51 Alembic migration files for schema evolution

**What is Missing:**
- [ ] Source system assessment documentation
- [ ] Legacy data extraction procedures
- [ ] Data transformation specifications (ETL)
- [ ] Migration timeline with milestones
- [ ] Rollback procedures for data migration
- [ ] Staff training plan for new system

### Recommendations

1. **Create Legacy ILS Assessment Template** - Document the source system (version, data format, export capabilities)
2. **Develop ETL Pipeline** - Build data extraction, transformation, and loading scripts
3. **Establish Migration Timeline** - Define phases with clear milestones and go/no-go criteria

---

## 2. Data Mapping Documentation

### Current Status: NEEDS WORK

**Findings:**

The LSC schema is well-documented internally, but there is no mapping documentation showing how legacy ILS data fields correspond to LSC fields.

**What Exists:**
- `docs/architecture/database.md` - Core database tables (39 total) with relationships
- Pydantic schemas with field validation (`app/schemas/`)
- SQLAlchemy models with column definitions (`app/models/`)

**Database Schema Summary:**

| Entity | Key Tables | Total Columns |
|--------|-----------|---------------|
| Users/Patrons | users | 200+ (comprehensive) |
| Catalog | catalog_items, item_copies | 50+ |
| Circulation | checkouts, holds, renewals | 30+ |
| Fines | fines, payments | 20+ |

**What is Missing:**
- [ ] Field-by-field mapping from MARC21 to LSC schema
- [ ] Mapping for common ILS export formats (CSV, TSV, MARC)
- [ ] Data type conversion rules
- [ ] Default value handling for missing fields
- [ ] Validation rules for migrated data

### Recommendations

1. **Create Data Mapping Spreadsheet** - Map each legacy field to LSC equivalent
2. **Document MARC Field Mappings** - LSC already supports MARC cataloging (`48666da0eb33_add_marc_cataloging.py`)
3. **Define Transformation Rules** - How dates, statuses, and codes translate

### Sample MARC to LSC Mapping (Suggested Format)

| MARC Field | MARC Subfield | LSC Table | LSC Column | Transformation |
|------------|---------------|-----------|------------|----------------|
| 020 | $a | catalog_items | isbn | Strip hyphens |
| 100 | $a | catalog_items | author | As-is |
| 245 | $a | catalog_items | title | Trim whitespace |
| 300 | $a | catalog_items | physical_description | As-is |

---

## 3. Patron Data Import Validation

### Current Status: READY

**Findings:**

The system has comprehensive patron data validation and import capabilities.

**Validation Framework:**

| Validation Type | Implementation | Location |
|-----------------|----------------|----------|
| Email | EmailStr Pydantic validator | `app/schemas/user.py` |
| Password | Strength requirements (uppercase, lowercase, digits, special) | `app/core/security.py` |
| Phone | Max 20-50 characters | `app/models/user.py` |
| Address | USPS address validation | `app/services/address_service.py` |
| Names | Min 1, Max 100-200 characters | `app/schemas/user.py` |
| SQL/XSS Injection | Regex pattern matching | `app/core/input_validation.py` |
| Path Traversal | CWE-22 detection | `app/core/input_validation.py` |

**Patron Data Model Capabilities:**

- **Core Fields:** email, password_hash, first_name, last_name, role, is_active
- **Patron Lifecycle:** PatronStatus enum (ACTIVE, SUSPENDED, BLOCKED, DECEASED)
- **Contact Info:** phone, structured address (line1, line2, city, state, zip)
- **Library Card:** library_card (unique), card_expires_at
- **Enhanced Fields:** emergency contact, preferred contact method, language preference, accessibility needs
- **COPPA Compliance:** date_of_birth, parental_consent fields (for under-13)
- **Deceased Handling:** date_of_death, estate contact information

**Import Tools:**

| Tool | Purpose | Location |
|------|---------|----------|
| `seed_lsc_data.py` | Test data population | `backend/scripts/` |
| Bulk Operations UI | Staff bulk patron management | `frontend/src/components/staff/BulkPatronOperations.tsx` |
| Duplicate Detection | Find and merge duplicate patrons | `app/api/v1/staff_patrons_account.py` |

**Security Features:**

- SQL injection detection
- XSS/code injection prevention
- Path traversal protection
- Command injection detection
- Null byte detection
- Control character filtering

### Validation Test Coverage

```
backend/tests/unit/test_validation.py
backend/tests/integration/test_patron_merge_audit.py
backend/tests/integration/test_deceased_patron_handling.py
```

### Recommendations

1. **Create Patron Import Script** - Bulk import from CSV/Excel with validation
2. **Add Pre-Import Validation Report** - Generate report of validation issues before commit
3. **Implement Patron ID Crosswalk** - Map legacy patron IDs to new LSC IDs

---

## 4. Circulation History Migration

### Current Status: READY

**Findings:**

The system is designed with circulation history preservation as a first-class concern.

**History Preservation Strategy:**

| Feature | Implementation |
|---------|----------------|
| Record Retention | Checkout records kept indefinitely |
| User Deletion | SET NULL on user_id (record preserved, user anonymized) |
| Anonymization | After 7 years, patron data anonymized |
| Audit Trail | Complete transaction history maintained |

**Key Implementation Details:**

```python
# From app/models/circulation.py
class Checkout(Base):
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"))
    item_id = Column(Integer, ForeignKey("item_copies.id", ondelete="SET NULL"))
```

**Data Retention Service:** `app/services/data_retention_service.py`

- `anonymize_old_checkouts()` - Anonymizes records older than 7 years
- `process_scheduled_deletions()` - GDPR-compliant deletion with history preservation
- `_delete_user_data()` - Keeps checkout/fine records while anonymizing

**Circulation History API:**

| Endpoint | Purpose |
|----------|---------|
| `GET /api/v1/circulation/history` | Retrieve patron checkout history |
| Usage Statistics Service | Historical checkout aggregation |

**Performance Indexes:**

```sql
-- From migration a1b2c3d4e5f6
CREATE INDEX ix_checkouts_user_status_created ON checkouts(user_id, status, checked_out_at);
-- Improved query time: 180ms → 8ms
```

### Migration Considerations for Historical Data

1. **Date Format Standardization** - Ensure all dates convert to ISO 8601
2. **Status Mapping** - Map legacy status codes to LSC enum values
3. **User ID Crosswalk** - Link historical checkouts to migrated patron IDs
4. **Statistical Preservation** - Maintain checkout counts even if details unavailable

### Recommendations

1. **Create Circulation Import Script** - Bulk import historical checkouts
2. **Validate Foreign Key References** - Ensure patron/item IDs exist before import
3. **Handle Orphaned Records** - Strategy for checkouts where patron/item no longer exists

---

## 5. Item Barcode Compatibility

### Current Status: READY

**Findings:**

Excellent barcode support with multiple format compatibility.

**Supported Barcode Formats:**

| Format | Description | Example | Check Digit |
|--------|-------------|---------|-------------|
| Codabar | Traditional library format | `A123456789A` | Mod 16 (optional) |
| Code 39 | Alphanumeric | `*ABC123*` | Mod 43 (optional) |
| Code 128 | High-density, full ASCII | `HelloWorld123` | Mod 103 |
| Interleaved 2 of 5 | Numeric only | `12345678901234` | Mod 10 (Luhn) |
| EAN-13 | 13-digit standard | `9780123456789` | Mod 10 |
| UPC-A | 12-digit standard | `012345678901` | Mod 10 |

**Barcode Service:** `app/services/barcode_service.py`

Features:
- Automatic format detection
- Check digit verification (optional)
- Barcode normalization
- Detailed validation results

**Database Constraints:**

| Model | Field | Max Length | Unique | Nullable |
|-------|-------|------------|--------|----------|
| CatalogItem | barcode | 50 | Yes | Yes |
| ItemCopy | barcode | 50 | Yes | No |
| Equipment | barcode | 50 | Yes | No |

**Auto-Generation:**
```python
# From app/api/v1/inventory.py
if not barcode:
    barcode = f"LSC-{uuid.uuid4().hex[:8].upper()}"
```

**Import Validation:**
- Duplicate barcode detection (database unique constraint)
- Format validation before import
- Preview before bulk import commit

### Recommendations

1. **Create Barcode Validation Report** - Pre-migration report of invalid/duplicate barcodes
2. **Define Barcode Normalization Rules** - Strip spaces, convert case, etc.
3. **Handle Barcode Collisions** - Strategy for duplicate barcodes across systems

---

## 6. Parallel Running / Cutover Strategy

### Current Status: NOT READY

**Findings:**

No documentation exists for:
- Parallel running procedures
- Cutover strategy
- Go-live planning
- Rollback procedures

**What is Missing:**

- [ ] Parallel running architecture
- [ ] Data synchronization strategy during parallel period
- [ ] Staff training schedule
- [ ] Cutover checklist
- [ ] Go/No-Go decision criteria
- [ ] Rollback plan
- [ ] Communication plan (staff, patrons)

### Recommended Cutover Strategy

#### Phase 1: Preparation (Weeks 1-4)
- [ ] Complete data mapping documentation
- [ ] Develop and test ETL scripts
- [ ] Create test migration environment
- [ ] Train staff on new system

#### Phase 2: Parallel Running (Weeks 5-8)
- [ ] Run both systems simultaneously
- [ ] Staff enters data in both systems OR
- [ ] Automated sync from legacy to new system
- [ ] Daily reconciliation reports
- [ ] Staff feedback collection

#### Phase 3: Cutover (Week 9)
- [ ] Final data export from legacy system
- [ ] Import verification
- [ ] Go/No-Go decision meeting
- [ ] DNS/URL switchover
- [ ] Legacy system read-only mode

#### Phase 4: Post-Cutover (Weeks 10-12)
- [ ] Monitor for issues
- [ ] Address data discrepancies
- [ ] Legacy system decommission planning
- [ ] Post-migration documentation

### Rollback Criteria

Migration should be rolled back if:
1. Data loss exceeds acceptable threshold (> 0.1%)
2. Critical functionality unavailable
3. Performance degradation > 50%
4. Security vulnerabilities discovered

---

## Action Items Summary

### Critical (Before Migration)

| # | Action | Owner | Status |
|---|--------|-------|--------|
| 1 | Create legacy ILS data mapping document | TBD | Not Started |
| 2 | Develop ETL scripts for patron import | TBD | Not Started |
| 3 | Develop ETL scripts for circulation import | TBD | Not Started |
| 4 | Create cutover strategy document | TBD | Not Started |
| 5 | Define parallel running architecture | TBD | Not Started |

### Important (Before Go-Live)

| # | Action | Owner | Status |
|---|--------|-------|--------|
| 6 | Create staff training materials | TBD | Not Started |
| 7 | Develop data reconciliation reports | TBD | Not Started |
| 8 | Create rollback procedures | TBD | Not Started |
| 9 | Test migration with sample data | TBD | Not Started |
| 10 | Performance testing with full dataset | TBD | Not Started |

### Nice to Have

| # | Action | Owner | Status |
|---|--------|-------|--------|
| 11 | Automated migration validation tool | TBD | Not Started |
| 12 | Real-time sync during parallel period | TBD | Not Started |
| 13 | Migration progress dashboard | TBD | Not Started |

---

## Appendix A: Key File Locations

### Migration Infrastructure
- `backend/alembic/versions/` - 51 database migrations
- `backend/scripts/run_migration.py` - Migration runner
- `.lsc-agents/lsc-migration-validator.sh` - Migration validator

### Data Models
- `backend/app/models/user.py` - Patron model (200+ columns)
- `backend/app/models/catalog.py` - Catalog item model
- `backend/app/models/circulation.py` - Checkout/hold models
- `backend/app/models/inventory.py` - Item copy model

### Validation
- `backend/app/core/input_validation.py` - Security validation
- `backend/app/schemas/user.py` - Patron validation schemas
- `backend/app/services/barcode_service.py` - Barcode validation

### Services
- `backend/app/services/data_retention_service.py` - History preservation
- `backend/app/services/unified_circulation_service.py` - Circulation operations

### Documentation
- `docs/architecture/database.md` - Database documentation
- `ROADMAP_TO_FULL_ILS.md` - ILS transformation roadmap
- `backend/MIGRATION_RECOVERY_GUIDE.md` - Internal migration docs

---

## Appendix B: Recommended Migration Tools

For libraries migrating from common ILS systems, consider these approaches:

### From MARC-based Systems
LSC supports MARC cataloging (`48666da0eb33_add_marc_cataloging.py`). Export MARC records and use MarcEdit or similar tools for transformation.

### From Koha
- Export using Koha's built-in CSV export
- Map Koha borrowers table to LSC users
- Map biblio/items tables to catalog_items/item_copies

### From Evergreen
- Use reporter or SQL export
- Actor.usr → users
- Asset.copy → item_copies
- Action.circulation → checkouts

### From Polaris
- Use Polaris Data Exchange
- Patrons → users
- ItemRecords → item_copies
- ItemCircHistory → checkouts

---

*Document Version: 1.0*
*Last Updated: 2026-02-01*
