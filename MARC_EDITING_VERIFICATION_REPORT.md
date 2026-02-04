# LSC MARC Editing Capabilities Verification Report

**Date:** February 4, 2026
**System:** Little Schitt Creek Public Library Management System
**Scope:** MARC record editing, validation, cataloging workflows

---

## Executive Summary

The LSC system has **foundational MARC editing capabilities** with good copy cataloging workflow support and validation mechanisms. However, there are **significant gaps** in advanced field management and local field protection that limit efficient bulk cataloging operations.

**Overall Assessment:** ⚠️ **FUNCTIONAL BUT LIMITED**
- ✅ Core cataloging workflow operational
- ⚠️ Advanced features incomplete
- ❌ Local field protection not implemented
- ⚠️ Batch operations limited

---

## Detailed Capability Assessment

### 1. Edit Individual MARC Fields in Place
**Status:** ✅ **IMPLEMENTED** (Partial)

**Current Implementation:**
- **Endpoint:** `PATCH /indie/staff/ebooks/{ebook_id}/marc`
- **File:** `/home/user/lsc/backend/app/api/v1/indie_marc.py:87-147`
- **Editable Fields:**
  - LCSH Subject Headings (650 field)
  - LC Call Numbers (050 field)
  - Dewey Decimals (082 field)
  - Custom MARC Notes (5xx fields via MARCNoteField)

**Limitations:**
- ❌ **Limited to preset fields** - Cannot edit arbitrary MARC fields
- ❌ **No subfield-level editing** - Full field updates only
- ❌ **No in-place validation** - Validation only on save
- ❌ **Frontend UI** lacks real-time field editor (StaffCatalogingPage.tsx handles catalog items, not ebook MARC)

**Gaps:**
- No direct editing of Leader (LDR)
- No editing of fixed field 008
- No editing of author/title fields (100, 245)
- No editing of publication fields (264)

**Recommendation:** Create dedicated MARC field editor component with:
- Granular field/subfield editing
- MARC validation rules per field type
- Real-time preview
- Undo/redo capability

---

### 2. Add/Delete Fields and Subfields
**Status:** ⚠️ **PARTIALLY IMPLEMENTED**

**Current Implementation:**
- Can add MARC notes via `MARCNoteField` (pattern: `^[0-9]{3}$`)
- Field addition limited to 10 notes per record
- Schema validation: `/home/user/lsc/backend/app/schemas/indie_author.py:784-795`

**What Works:**
```python
# MARCNoteField allows adding custom 5xx fields
{
  "field": "500",  # Custom MARC field tag (500-599 range)
  "value": "Local note content"
}
```

**What's Missing:**
- ❌ No deletion of existing MARC fields
- ❌ No adding of non-note fields (6xx, 7xx, etc.)
- ❌ No subfield manipulation (adding $a, $b, $c within field)
- ❌ No field reordering
- ❌ No indicator editing

**Gaps:**
- Cannot add subject headings (650) via API during edit
- Cannot add entries (7xx fields) for contributors
- Cannot delete or modify auto-generated fields

**Recommendation:** Expand field management to support:
- Full CRUD on all 5xx-9xx fields
- Subfield-level add/delete
- Indicator management
- Validation against MARC bibliographic record format

---

### 3. MARC Validation on Save
**Status:** ✅ **IMPLEMENTED** (Good)

**Current Implementation:**
- **Pydantic validation:** `/home/user/lsc/backend/app/schemas/indie_author.py:784-795`
- **Field validations:**
  - MARC field tags: Must be 3-digit numeric (`^[0-9]{3}$`)
  - Field values: Max 2000 characters
  - LCSH subjects: Max 20 entries
  - LC call numbers: Max 50 characters
  - Dewey decimals: Max 20 characters
  - Marc notes: Max 10 notes

**Validation Coverage:**
- ✅ ISBN validation (ISBN-10 and ISBN-13 with check digit)
- ✅ ISSN validation (Mod-11 checksum)
- ✅ Field tag format checking
- ✅ Length constraints

**What's Missing:**
- ❌ MARC indicator validation
- ❌ MARC field-specific rules (e.g., 245 must have $a)
- ❌ Mandatory field checking (e.g., 020 for ISBN records)
- ❌ LCSH vocabulary validation
- ❌ Authority control (LC authorities not checked)
- ❌ Character encoding validation

**Gaps:**
- No validation of actual MARC record output until export
- No pre-save validation for field completeness
- No warning for non-standard field combinations

**Recommendation:** Implement comprehensive MARC validation:
- Per-field validation rules
- LCSH authority lookup
- Mandatory field enforcement
- Character set validation (UTF-8 for MARC-8 compatibility)

---

### 4. Record Overlay from Updated Source
**Status:** ✅ **IMPLEMENTED** (Good)

**Current Implementation:**
- **Z39.50 Service:** `/home/user/lsc/backend/app/services/z3950_service.py`
- **API Endpoints:** `/home/user/lsc/backend/app/api/v1/z3950_cataloging.py`

**Supported Search Methods:**
1. **By ISBN:** `search_by_isbn(isbn, source, max_results)`
2. **By Title:** `search_by_title(title, source, max_results)`
3. **By Author:** `search_by_author(author, source, max_results)`
4. **Combined:** `search_combined(isbn, title, author, source, max_results)`

**Record Extraction:**
Automatically extracts these fields from Z39.50 results:
- Title (245), Author (100)
- ISBN (020), Publisher (260/264)
- Publication year, Description (520)
- Subject headings (650)
- LC Call Number (050), Dewey Decimal (082)
- Page count (300)

**Z39.50 Sources:**
- ✅ Library of Congress (lx2.loc.gov)
- ✅ OCLC WorldCat (z3950.oclc.org) - requires auth

**Frontend Integration:**
- Form auto-population from Z39.50 results
- Match confidence scoring (0-100 points)
- Staff can edit after import

**Gaps:**
- ❌ No full MARC record preservation from source
- ❌ No configurable overlay merge strategy
- ❌ Cannot preserve local 9XX fields during import
- ❌ No MARC-to-MARC overlay (only form field import)

**Recommendation:** Implement MARC record-level overlay:
- Import full MARC record from source
- Preserve local fields during merge
- Configurable field protection rules

---

### 5. Protect Local Fields During Overlay (9XX, Local Notes)
**Status:** ❌ **NOT IMPLEMENTED**

**Current State:**
- No 9XX field protection logic exists
- Z39.50 overlay imports only form fields, not full MARC
- Local notes stored in `marc_notes` array (custom 5xx fields)
- No protection mechanism for local fields

**Missing Protection Strategy:**
- ❌ No 9XX field tracking/isolation
- ❌ No local vs. sourced field distinction
- ❌ No merge conflict resolution
- ❌ No audit trail for overlay operations
- ❌ No rollback capability

**Current Workaround:**
- Staff manually preserve local notes during overlay
- Z39.50 import only affects form fields (title, author, subjects)
- Generated 9XX fields (control number) not preserved
- Local marc_notes not merged with overlay

**Impact on Staff Workflow:**
⚠️ **High Risk** - Staff can inadvertently lose local customizations during overlay

**Recommendation - PRIORITY 1:** Implement field protection framework:

```python
class FieldProtectionLevel:
    LOCAL_ONLY = "9XX, local notes"
    PROTECTED = "do not overlay"
    MERGEABLE = "merge on overlay"
    REPLACEABLE = "replace on overlay"

# Track field origin
class MARCFieldMetadata:
    field_tag: str  # e.g., "650"
    source: str  # "imported" | "local" | "auto-generated"
    protected: bool
    created_by_id: int
    created_at: datetime
    last_modified_by_id: int
    last_modified_at: datetime
```

---

### 6. Batch Field Updates (Add Subject Heading to Multiple Records)
**Status:** ⚠️ **PARTIAL**

**Current Implementation:**

**Batch Export (Implemented):**
- **Endpoint:** `GET/POST /indie/staff/marc/export-batch`
- **Limit:** Max 100 ebooks per batch
- **Rate limit:** 10/hour
- **Formats:** MARC21, MARCXML, Dublin Core
- **File:** `/home/user/lsc/backend/app/api/v1/indie_marc.py:216-288`

**Batch Update (Limited):**
- **Endpoint:** `POST /catalog/bulk-update` (Catalog items only)
- **Supported updates:** status, location
- **Limit:** Max 100 items
- **Missing:** MARC field batch updates

**Batch LCSH Subject Addition:**
- ❌ **NOT SUPPORTED** - Cannot add subjects to multiple records at once
- Requires individual PATCH for each ebook
- Staff workflow: Manually edit each record

**Gaps:**
- No batch MARC field updates
- No batch subject/notes addition
- No batch field replacement
- Limited to non-MARC fields (status/location only)

**Workflow Impact:**
⚠️ **Inefficient** - Adding same subject to 50 records requires 50 API calls

**Recommendation - PRIORITY 2:** Implement batch field operations:

```python
class BatchMARCUpdateRequest:
    ebook_ids: list[int]
    operation: str  # "add" | "replace" | "delete"
    field_tag: str  # e.g., "650"
    subfield: str  # e.g., "a"
    value: str
    condition: Optional[dict]  # e.g., {"genre": "fiction"}

# Endpoint: POST /indie/staff/marc/batch-update
```

---

### 7. MARC Template for Quick Original Cataloging
**Status:** ✅ **IMPLEMENTED** (Good)

**Current Implementation:**
- **Service:** `/home/user/lsc/backend/app/services/marc_service.py`
- **Catalog Service:** `/home/user/lsc/backend/app/services/catalog_marc_service.py`

**Template Generation:**
- Automatically generates complete MARC21 records
- 25+ fields per record
- Dynamic templates based on content type

**Generated Fields:**
- **Leader (LDR):** Dynamic based on record type
- **008 (40-char fixed field):** Date, language, form, etc.
- **001 (Control Number):** `LSC-INDIE-{id:08d}` or `LSC-CAT-{id:08d}`
- **020 (ISBN):** Auto-populated
- **040 (Cataloging source):** Library name
- **050/082 (Classification):** LC/Dewey from input
- **100/245 (Author/Title):** Non-filing char handling
- **264 (Publication info):** From form data
- **300 (Physical description):** Format-specific
- **336-338 (RDA content/media/carrier):** Format-mapped
- **500-560 (Notes/Contents):** From input
- **650 (Subject headings):** LCSH with auto-mapping
- **653 (Index terms):** Genre/tags
- **655 (Genre/form):** From genre field
- **710 (Corporate entry):** Library as provider
- **856 (Electronic location):** For ebooks

**Supported Content Types (Catalog Items):**
- Books, Audiobooks, E-books
- DVDs, Blu-rays
- CDs, Vinyl records
- Magazines
- Video games
- Equipment/Kits

**Genre-to-LCSH Mapping:**
Dictionary-based auto-mapping from genre to Library of Congress Subject Headings

**Gaps:**
- ❌ No template selection UI
- ❌ Cannot save custom templates
- ❌ No template variants (minimal, standard, comprehensive)
- ❌ Cannot modify template before generation
- ❌ No template preview

**Recommendation:** Create template system:
- Template library with presets
- Editable templates per collection
- Template configuration UI
- Template versioning

---

### 8. Copy Cataloging Workflow with Local Edits
**Status:** ✅ **IMPLEMENTED** (Good)

**Current Workflow:**

**Phase 1: Search**
- Staff enters ISBN/Title/Author
- System searches Z39.50 sources (LOC/OCLC)
- Results scored by match confidence (0-100 points)

**Phase 2: Select & Import**
- Match scoring breakdown:
  - Title: 20 points
  - Author: 15 points
  - ISBN: 20 points
  - Publisher: 10 points
  - Publication year: 10 points
  - LC call number: 10 points
  - Dewey decimal: 5 points
  - Description: 5 points
  - Subjects: 5 points
  - Quality labels: Excellent (80+), Good (60-79), Fair (40-59), Minimal (<40)

**Phase 3: Edit**
- Form auto-populated with: title, author, ISBN, publisher, pub year, description, subjects
- Staff can manually edit before save

**Phase 4: Enhance**
- Add/edit LCSH subjects
- Add LC/Dewey call numbers
- Add custom MARC notes
- Upload cover image

**Phase 5: Export**
- Single or batch export to MARC21/MARCXML
- Marked with timestamp and cataloger info

**File References:**
- Frontend: `/home/user/lsc/frontend/src/pages/StaffCatalogingPage.tsx:164-205`
- Z39.50 API: `/home/user/lsc/backend/app/api/v1/z3950_cataloging.py`
- Search: `/home/user/lsc/services/cataloging-api.ts`

**Strengths:**
- ✅ Duplicate detection built-in
- ✅ Match confidence scoring
- ✅ Multiple search criteria support
- ✅ Efficient staff workflow
- ✅ Local edits supported

**Gaps:**
- ⚠️ MARC overlay doesn't merge local 9XX fields
- ⚠️ Cannot import full MARC record (form fields only)
- ❌ No workflow persistence (in-progress overlays not saved)
- ❌ No copy cataloging queue tracking
- ❌ No approval workflow for sourced records

**Pending Cataloging Queue:**
- **Endpoint:** `GET /indie/staff/marc/pending-cataloging`
- Shows approved ebooks not yet exported
- Paginated results
- Helps staff prioritize work

---

## Additional Findings

### Field Access Control
**Status:** ✅ **IMPLEMENTED**
- All MARC operations require STAFF/ADMIN/SUPER_ADMIN role
- Separate endpoints for indie vs. catalog items
- Audit logging with staff ID and timestamp

**Rate Limiting:**
- Single MARC export: 20/hour
- Batch MARC export: 10/hour
- Z39.50 search: Configurable
- Duplicate checks: 60/minute

### Supported Export Formats
- ✅ MARC21 (binary, .mrc)
- ✅ MARCXML (.xml)
- ✅ Dublin Core (.xml)

### Audit Trail
- ✅ `cataloged_by_id` - Staff member who performed cataloging
- ✅ `cataloged_at` - Timestamp
- ✅ `marc_exported` / `marc_exported_at` - Export tracking
- ✅ Logging of all MARC operations

---

## Critical Gaps Summary

### High Priority (Blocking Efficient Workflows)
1. **No 9XX field protection during overlay** - Risk of data loss
2. **No batch MARC field updates** - Inefficient for bulk subject additions
3. **Limited field editing** - Only preset fields editable
4. **No overlay merge strategy** - Local fields not protected

### Medium Priority (Workflow Inefficiencies)
5. **No MARC field-level UI** - Staff must use API/form
6. **No template customization** - Fixed templates only
7. **No field deletion capability** - Cannot correct mistakes
8. **No authority control** - LCSH not validated against LC authorities

### Low Priority (Nice-to-Have)
9. No workflow persistence (in-progress work not saved)
10. No copy cataloging approval workflow
11. Limited template variants
12. No MARC indicators editing

---

## Staff Efficiency Assessment

### Current Workflow Efficiency: ⚠️ ADEQUATE

**Typical Cataloging Task (New Book):**
1. **Search Z39.50:** ~30 seconds (import from LOC)
2. **Review & Edit:** ~2-5 minutes
3. **Add Local Fields:** ~1-2 minutes
4. **Save & Export:** ~1 minute
5. **Total:** ~4-9 minutes per record

**Batch Operations (Add subject to 50 records):**
- Current: 50 × 4-9 minutes = **3-7 hours** ❌
- With batch updates: ~5 minutes ✅

**Copy Cataloging (Existing Record with Local Edits):**
- Current: 2-3 minutes ✅
- Workflow is efficient

**Overlay with Local Field Protection:**
- Current: Manual preservation needed ⚠️
- Risk of data loss

---

## Recommendations by Priority

### PRIORITY 1 - CRITICAL (Implement First)
**Implement Local Field Protection Framework**
- Track field origin (local vs. imported)
- Protect 9XX fields during overlay
- Prevent accidental data loss
- **Estimated effort:** 40-60 hours

**Add Batch MARC Field Updates**
- Bulk subject heading addition
- Bulk field replacement
- Conditional updates
- **Estimated effort:** 30-40 hours

### PRIORITY 2 - HIGH
**Enhance Field Editing UI**
- Full MARC field editor component
- Subfield-level editing
- Indicator management
- Real-time validation
- **Estimated effort:** 30-50 hours

**Implement Authority Control**
- LCSH vocabulary validation
- LC name authorities lookup
- Auto-complete for known values
- **Estimated effort:** 20-30 hours

### PRIORITY 3 - MEDIUM
**Add Field Management Features**
- Field deletion capability
- Field reordering
- Duplicate field handling
- **Estimated effort:** 15-20 hours

**Create Template Management System**
- Save custom templates
- Template variants (minimal/standard/full)
- Template preview
- **Estimated effort:** 20-25 hours

---

## Testing Recommendations

### Manual Testing Checklist

- [ ] Edit LCSH subjects and verify save
- [ ] Edit call numbers and verify export
- [ ] Add custom MARC notes (500, 520, etc.)
- [ ] Perform Z39.50 search and verify import
- [ ] Edit fields after Z39.50 import
- [ ] Batch export multiple records
- [ ] Verify audit trail entries
- [ ] Test rate limiting on batch export
- [ ] Verify access control (non-staff rejected)
- [ ] Test duplicate detection during Z39.50 import
- [ ] Verify MARC validation on save
- [ ] Export to different formats and verify structure
- [ ] Test pending cataloging queue pagination
- [ ] Verify ISBN/ISSN validation
- [ ] Test leader/008 field generation

### Automated Testing Areas
- MARC validation rules
- Z39.50 field extraction
- Export format generation
- ISBN check digit calculation
- Authority lookup (when implemented)
- Rate limit enforcement

---

## Conclusion

The LSC MARC editing system provides a **solid foundation** for cataloging operations with functional copy cataloging, validation, and export capabilities. However, **significant gaps** in local field protection and batch operations limit staff efficiency for large-scale cataloging projects.

**Key Strengths:**
- ✅ Functional copy cataloging workflow
- ✅ Z39.50 integration with multiple sources
- ✅ Good validation and audit trail
- ✅ Multiple export formats
- ✅ Duplicate detection

**Key Weaknesses:**
- ❌ No local field protection during overlay
- ❌ No batch field updates
- ❌ Limited field editing capabilities
- ❌ No authority control
- ⚠️ Risk of data loss during overlay operations

**Overall Rating:** 6.5/10 - Adequate for basic cataloging, requires enhancements for efficient bulk operations.

**Immediate Action Required:** Implement local field protection (Priority 1) to prevent data loss during record overlay operations.

---

## Appendix: API Endpoints Summary

### Indie Ebook MARC Endpoints
- `GET /indie/staff/ebooks/{ebook_id}/marc` - Retrieve MARC data
- `PATCH /indie/staff/ebooks/{ebook_id}/marc` - Update MARC data
- `GET /indie/staff/ebooks/{ebook_id}/marc/export` - Export single record
- `GET/POST /indie/staff/marc/export-batch` - Batch export
- `GET /indie/staff/marc/pending-cataloging` - Pending queue

### Z39.50 Cataloging Endpoints
- `POST /cataloging/z3950/search` - Search external sources
- `GET /cataloging/z3950/sources` - List available sources
- `GET /cataloging/z3950/record/{control_number}` - Get specific record

### Catalog Item Endpoints
- `GET /catalog/marc/export-batch` - Batch export catalog items
- `POST /catalog/bulk-update` - Bulk update (status, location)

---

**Report Generated:** 2026-02-04
**Prepared by:** Claude Code Verification System
