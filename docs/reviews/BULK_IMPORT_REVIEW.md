# Bulk Import Functionality Review

**Review Date:** 2026-02-01
**Reviewer:** Security & Quality Review
**Status:** Issues Identified

---

## Executive Summary

This review examines the bulk import functionality across the LSC Library system, including MARC record imports, patron batch operations, and data import workflows. While the codebase contains several well-implemented features, there are significant gaps that should be addressed to ensure data integrity and operational safety.

---

## 1. MARC Record Imports Validation

### Current Implementation

| Component | File | Purpose |
|-----------|------|---------|
| MARC Generation | `backend/app/services/marc_service.py` | Generates MARC21 records for indie ebooks |
| Catalog MARC | `backend/app/services/catalog_marc_service.py` | Generates MARC21 for catalog items |
| Z39.50 Service | `backend/app/services/z3950_service.py` | Copy cataloging from LOC/OCLC |
| MARC to BIBFRAME | `backend/app/services/marc_to_bibframe_service.py` | Converts MARC to BIBFRAME entities |

### Findings

**Issue: No Pre-Import Validation**

The Z39.50 service extracts MARC fields (`_extract_marc_fields` at line 283-376) but does not validate:
- MARC record structural compliance
- Required field presence (Leader, 001, 008)
- Field length constraints
- Character encoding validity
- Indicator value compliance

```python
# z3950_service.py:258-270 - Fields are extracted without validation
marc_record = MARCRecord(data=record_data)
record_dict = self._extract_marc_fields(marc_record)
```

**Recommendation:** Add MARC validation layer before processing:

```python
def validate_marc_record(marc_record: Record) -> tuple[bool, list[str]]:
    """Validate MARC record structure and required fields."""
    errors = []

    # Check leader
    if not marc_record.leader or len(marc_record.leader) != 24:
        errors.append("Invalid or missing MARC leader")

    # Check required control fields
    if not marc_record['001']:
        errors.append("Missing control number (001)")
    if not marc_record['008']:
        errors.append("Missing fixed-length data elements (008)")

    # Validate 008 length
    if marc_record['008'] and len(marc_record['008'].data) != 40:
        errors.append(f"Invalid 008 field length: {len(marc_record['008'].data)}")

    return len(errors) == 0, errors
```

---

## 2. Duplicate Detection on Imports

### Current Implementation

| Component | File | Purpose |
|-----------|------|---------|
| Deduplication Engine | `backend/app/services/federated_search/deduplication.py` | Federated search deduplication |
| Patron Duplicates | `backend/app/api/v1/staff_patrons_account.py:372-500` | Finds duplicate patrons |
| Title Duplicates | `backend/app/api/v1/indie_ebooks.py` | `check_duplicate_title()` per author |

### Findings

**Strengths:**
- Robust `DeduplicationEngine` class with multiple matching strategies:
  - ISBN exact matching (confidence: 1.0)
  - Fingerprinting with MD5 hash (confidence: 0.95)
  - Fuzzy title/author matching with Levenshtein distance (thresholds: 0.85/0.80)
- Patron duplicate detection uses email, name, phone, and inverted name patterns

**Issue: Deduplication Not Integrated into Import Workflows**

The deduplication engine is designed for search results but is not applied to:
- MARC record imports via Z39.50
- BIBFRAME imports from Library of Congress
- Bulk catalog item creation

```python
# linked_data.py:1087-1159 - LOC import creates records without duplicate check
@router.post("/import/loc", response_model=LocImportResponse)
async def import_from_loc(...):
    result = await loc_bibframe_service.import_work(...)
    db.add(work)  # No duplicate check before insertion
```

**Recommendation:** Integrate deduplication into import workflows:

```python
async def import_with_dedup(work_data: dict, db: AsyncSession) -> tuple[BibframeWork, bool]:
    """Import work with automatic duplicate detection."""
    # Check for existing by ISBN
    if work_data.get('isbn'):
        existing = await db.execute(
            select(BibframeInstance)
            .where(BibframeInstance.isbn_13 == work_data['isbn'])
        )
        if existing.scalar_one_or_none():
            return existing, True  # is_duplicate=True

    # Fuzzy title/author match
    dedup_engine = DeduplicationEngine()
    # ... apply matching logic

    return new_work, False
```

---

## 3. Patron Batch Import Error Handling

### Current Implementation

| Component | File | Purpose |
|-----------|------|---------|
| Bulk Operations | `frontend/src/components/staff/BulkPatronOperations.tsx` | Bulk block/unblock, notifications |
| Staff API | `frontend/src/services/staff-api.ts` | API calls for bulk operations |

### Findings

**Issue: No Patron Batch Import Functionality**

The codebase has bulk **operations** on existing patrons but **no bulk import** capability:

```typescript
// BulkPatronOperations.tsx supports:
// - Bulk block/unblock patrons
// - Bulk waive fines
// - Bulk send notifications
// - Bulk export to CSV

// MISSING: Bulk patron import from CSV/Excel
```

**Recommendation:** Implement patron batch import with proper error handling:

```python
# Suggested implementation pattern
@dataclass
class PatronImportResult:
    total_rows: int = 0
    successful_imports: int = 0
    failed_imports: int = 0
    duplicate_skipped: int = 0
    validation_errors: list[dict] = field(default_factory=list)
    row_errors: list[dict] = field(default_factory=list)

async def batch_import_patrons(
    file: UploadFile,
    skip_duplicates: bool = True,
    validate_only: bool = False  # dry-run mode
) -> PatronImportResult:
    """Import patrons from CSV with comprehensive error handling."""
    result = PatronImportResult()

    for row_num, row in enumerate(csv_reader, start=2):
        try:
            # Validate row
            errors = validate_patron_row(row)
            if errors:
                result.validation_errors.append({
                    "row": row_num,
                    "errors": errors
                })
                continue

            # Check duplicates
            if skip_duplicates and await is_duplicate_patron(row, db):
                result.duplicate_skipped += 1
                continue

            # Import (skip if dry-run)
            if not validate_only:
                await create_patron(row, db)

            result.successful_imports += 1

        except Exception as e:
            result.row_errors.append({
                "row": row_num,
                "error": str(e)
            })
            result.failed_imports += 1

    return result
```

---

## 4. Import Preview/Dry-Run Capability

### Current Implementation

| Component | File | Dry-Run Support |
|-----------|------|-----------------|
| Training Course Import | `backend/import_training_courses.py:175-179` | `--dry-run` CLI flag |
| Patron Merge | `backend/app/api/v1/staff_patrons_account.py:503-568` | `preview_patron_merge()` endpoint |
| MARC/BIBFRAME Import | `backend/app/api/v1/linked_data.py` | **None** |
| Batch Check-in | `backend/app/services/batch_checkin_service.py` | **None** |

### Findings

**Strengths:**
- Training course importer has dry-run: `if not self.dry_run: await self.session.commit()`
- Patron merge has preview showing counts of items to transfer

**Issue: Limited Dry-Run Coverage**

```python
# linked_data.py:1087 - No preview/dry-run for LOC imports
@router.post("/import/loc", response_model=LocImportResponse)
async def import_from_loc(...):
    # Immediately creates and commits records
    db.add(work)
    await db.commit()
```

**Recommendation:** Add preview endpoints for all import operations:

```python
# Add preview mode to imports
class LocImportRequest(BaseModel):
    uri: str
    create_instance: bool = True
    link_authorities: bool = True
    preview_only: bool = False  # NEW: dry-run mode

@router.post("/import/loc/preview", response_model=LocImportPreviewResponse)
async def preview_loc_import(data: LocImportRequest, db: AsyncSession):
    """Preview what would be imported without committing."""
    result = await loc_bibframe_service.import_work(
        uri=data.uri,
        create_instances=data.create_instance,
    )

    # Check for potential duplicates
    duplicate_matches = await check_potential_duplicates(result, db)

    return LocImportPreviewResponse(
        work_preview=result["work"],
        instances_preview=result.get("instances", []),
        potential_duplicates=duplicate_matches,
        validation_warnings=result.get("warnings", []),
    )
```

---

## 5. Import Logs Capture All Issues

### Current Implementation

| Component | File | Logging Approach |
|-----------|------|------------------|
| Training Import | `backend/import_training_courses.py:38-51` | `stats["errors"]` list |
| Batch Check-in | `backend/app/services/batch_checkin_service.py:48-54` | `BatchProcessingResult.errors` |
| Patron Merge | `backend/app/api/v1/staff_patrons_account.py:809-848` | `PatronMergeAudit` model |
| Custom Exceptions | `backend/app/core/exceptions.py` | Structured error codes |

### Findings

**Strengths:**
- `BatchProcessingResult` dataclass captures comprehensive metrics:
  ```python
  @dataclass
  class BatchProcessingResult:
      processed_count: int = 0
      successful_count: int = 0
      exceptions_count: int = 0
      errors: list[str] = field(default_factory=list)
      processing_time_ms: int = 0
  ```

- `PatronMergeAudit` provides complete audit trail with `data_transferred` and `data_archived` JSON fields

**Issue: Inconsistent Import Logging**

Import operations in `linked_data.py` don't capture detailed import logs:

```python
# linked_data.py:1117-1143 - No import audit logging
db.add(work)
await db.flush()
for instance in result.get("instances", []):
    db.add(instance)
# Missing: ImportAuditLog creation
```

**Recommendation:** Create unified import audit logging:

```python
class ImportAuditLog(Base):
    """Audit log for all import operations."""
    __tablename__ = "import_audit_logs"

    id = Column(Integer, primary_key=True)
    import_type = Column(String(50))  # "marc", "bibframe", "patron", "catalog"
    source = Column(String(100))  # "loc", "oclc", "csv_upload"
    imported_by_id = Column(Integer, ForeignKey("users.id"))

    records_processed = Column(Integer, default=0)
    records_created = Column(Integer, default=0)
    records_updated = Column(Integer, default=0)
    records_failed = Column(Integer, default=0)
    duplicates_skipped = Column(Integer, default=0)

    errors = Column(JSONB)  # List of error details
    warnings = Column(JSONB)  # List of warnings
    imported_ids = Column(JSONB)  # IDs of created records

    started_at = Column(DateTime(timezone=True))
    completed_at = Column(DateTime(timezone=True))
    processing_time_ms = Column(Integer)

    ip_address = Column(String(45))
```

---

## 6. Rollback Capability on Failed Imports

### Current Implementation

| Component | File | Rollback Support |
|-----------|------|-----------------|
| Fund Rollover | `backend/app/api/v1/acquisition.py:227-269` | Explicit `await db.rollback()` |
| Training Import | `backend/import_training_courses.py` | Implicit (no commit on error) |
| LOC Import | `backend/app/api/v1/linked_data.py:1117-1144` | Sequential flush, single commit |
| Batch Check-in | `backend/app/services/batch_checkin_service.py:136-137` | Commit after full batch |

### Findings

**Strengths:**
- Fund rollover has explicit rollback:
  ```python
  # acquisition.py:266-269
  except Exception as e:
      await db.rollback()
      raise HTTPException(...)
  ```

**Issue: No Partial Rollback / Savepoint Support**

Batch operations don't support partial rollback - if item 500 of 1000 fails, either all 1000 are rolled back or the 499 successful ones are committed with inconsistent state:

```python
# batch_checkin_service.py:100-137
for item in items:
    try:
        checkin_result = await self.book_drop_service.process_checkin(...)
        result.results.append(checkin_result)
    except Exception as e:
        result.errors.append(f"{item.barcode}: {str(e)}")
        # Individual item failure doesn't rollback previous items

await self.db.commit()  # All-or-nothing at the end
```

**Recommendation:** Implement savepoint-based partial rollback:

```python
async def batch_import_with_savepoints(
    items: list[dict],
    db: AsyncSession,
    batch_size: int = 100
) -> BatchImportResult:
    """Import items in batches with savepoint rollback."""
    result = BatchImportResult()

    for batch_start in range(0, len(items), batch_size):
        batch = items[batch_start:batch_start + batch_size]
        batch_num = batch_start // batch_size + 1

        # Create savepoint for this batch
        savepoint = await db.begin_nested()

        try:
            for item in batch:
                await process_item(item, db)
                result.successful += 1

            # Commit savepoint (releases to parent transaction)
            await savepoint.commit()
            result.batches_completed += 1

        except Exception as e:
            # Rollback only this batch
            await savepoint.rollback()
            result.failed += len(batch)
            result.batch_errors.append({
                "batch": batch_num,
                "error": str(e),
                "items": [i.get("id") for i in batch]
            })

            # Optionally continue or abort
            if result.failed > MAX_FAILURES:
                break

    # Final commit of all successful batches
    await db.commit()

    return result
```

---

## Summary of Issues

| # | Issue | Severity | Location |
|---|-------|----------|----------|
| 1 | No MARC record validation before import | Medium | `z3950_service.py`, `linked_data.py` |
| 2 | Deduplication not integrated into imports | Medium | `linked_data.py`, import workflows |
| 3 | No patron batch import functionality | High | Missing feature |
| 4 | Limited dry-run/preview coverage | Medium | `linked_data.py`, batch operations |
| 5 | Inconsistent import audit logging | Low | Various import endpoints |
| 6 | No savepoint-based partial rollback | Medium | `batch_checkin_service.py`, imports |

---

## Recommendations Priority Matrix

### High Priority
1. **Implement patron batch import** with CSV support, validation, and error handling
2. **Add MARC validation** before processing imported records

### Medium Priority
3. **Integrate deduplication** into MARC/BIBFRAME import workflows
4. **Add preview/dry-run** endpoints for all import operations
5. **Implement savepoint rollback** for batch operations

### Low Priority
6. **Create unified import audit log** model for comprehensive tracking
7. **Standardize error response format** across all import operations

---

## Files Reviewed

- `backend/app/services/marc_service.py`
- `backend/app/services/catalog_marc_service.py`
- `backend/app/services/z3950_service.py`
- `backend/app/services/marc_to_bibframe_service.py`
- `backend/app/services/federated_search/deduplication.py`
- `backend/app/services/batch_checkin_service.py`
- `backend/app/api/v1/linked_data.py`
- `backend/app/api/v1/staff_patrons_account.py`
- `backend/app/api/v1/acquisition.py`
- `backend/app/core/exceptions.py`
- `backend/import_training_courses.py`
- `frontend/src/components/staff/BulkPatronOperations.tsx`
