<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Legal Domain Completion - Phase 2 (Task 2)

**Status**: PLANNING
**Date**: February 22, 2026
**Focus**: Complete and enhance remaining 60+ legal endpoints

---

## Overview

Task 2 focuses on completing and enhancing the existing 107 legal endpoints with full business logic implementation, comprehensive error handling, advanced filtering, and proper test coverage.

### What's Already Done (Task 1)
- ✅ Base structure: models, schemas, routes established
- ✅ 41 tests passing (12 model + 13 schema + 16 route)
- ✅ Service layer functions implemented
- ✅ Router registration and endpoint stubs

### What Needs Completion (Task 2)

All 107 endpoints exist in code but need:
1. **Business Logic Completion** - Fill in TODO sections
2. **Advanced Filtering** - Implement sorting, pagination, faceting
3. **Search Functionality** - Full-text search with ranking
4. **Validation** - Input validation and constraints
5. **Error Handling** - Proper error messages and status codes
6. **Related Resources** - Link-based resource discovery
7. **Test Coverage** - Expand from basic to comprehensive tests

---

## Implementation Strategy

### Phase 2 Structure (Tasks 2-6)

**Task 2**: Forms & Guides Completion (30+ endpoints)
- GET /forms (with filters, sorting)
- POST /forms/search (advanced search)
- GET /forms/{id}/download
- GET /guides (with hierarchical filtering)
- GET /guides/{id}/publish
- GET /guides/{id}/helpful

**Task 3**: Clinics & Compliance Completion (24 endpoints)
- GET /clinics/upcoming
- POST /clinics/{id}/register
- GET /clinics/{id}/registrations
- DELETE /clinics/registrations/{id}
- GET /compliance/requirements
- POST /compliance/checklist

**Task 4**: Collections & Content Completion (20 endpoints)
- GET /collections (with search)
- GET /collections/{id}/helpful
- GET /wizard (multi-step form)
- POST /wizard/{session}/answer
- GET /reviews/cycles

**Task 5**: Reporting & Documents Completion (20 endpoints)
- GET /reporting/dashboard
- GET /reporting/alerts
- POST /reporting/alerts/{id}/acknowledge
- GET /documents
- POST /documents/{id}/approve

**Task 6**: Providers & Misc Completion (13 endpoints)
- GET /providers/search
- GET /courts
- GET /glossary
- GET /emergency
- GET /know-your-rights

---

## Current Endpoint Breakdown

### By Module (107 total)

| Module | Count | Status | Priority |
|--------|-------|--------|----------|
| guides.py | 22 | Partial | HIGH |
| reporting.py | 9 | Stub | HIGH |
| forms.py | 8 | Partial | HIGH |
| wizard.py | 8 | Partial | MEDIUM |
| compliance.py | 8 | Partial | MEDIUM |
| documents.py | 8 | Stub | MEDIUM |
| clinics.py | 8 | Partial | HIGH |
| reviews.py | 7 | Stub | LOW |
| calculators.py | 7 | Partial | MEDIUM |
| collections.py | 6 | Partial | MEDIUM |
| providers.py | 5 | Partial | MEDIUM |
| packets.py | 4 | Partial | MEDIUM |
| glossary.py | 3 | Partial | LOW |
| courts.py | 3 | Stub | LOW |
| emergency.py | 1 | Partial | LOW |

### Legend
- **Partial**: Some endpoints implemented, some TODO
- **Stub**: Endpoints defined but minimal implementation
- **Complete**: Full implementation with tests

---

## Completion Checklist for Task 2

### Step 1: Audit Current Implementation
- [ ] Identify all TODO comments in endpoint files
- [ ] Count endpoints with incomplete implementation
- [ ] Check service layer function completeness
- [ ] Review test coverage gaps

### Step 2: Forms Module Enhancement (8 endpoints)
- [ ] GET /forms - Add sorting, filtering, aggregations
- [ ] GET /forms/search - Implement full-text search
- [ ] GET /forms/{id} - Add related forms
- [ ] GET /forms/{id}/download - Track downloads, authentication
- [ ] PATCH /forms/{id} - Add validation
- [ ] POST /forms - Add validation
- [ ] POST /forms/search - Implement backend search
- [ ] Tests: 10+ new tests

### Step 3: Guides Module Enhancement (22 endpoints)
- [ ] GET /guides - Implement filtering by category, topic
- [ ] GET /guides/slug/{slug} - Slug-based lookup
- [ ] GET /guides/{id} - Add related content
- [ ] GET /guides/{id}/helpful - Vote tracking
- [ ] POST /guides/{id}/helpful - Vote submission
- [ ] GET /guides/{id}/publish - Publish status
- [ ] POST /guides/{id}/publish - Publish workflow
- [ ] Complete other 15+ endpoints
- [ ] Tests: 20+ new tests

### Step 4: Clinics Module Enhancement (8 endpoints)
- [ ] GET /clinics - List with filters
- [ ] GET /clinics/upcoming - Date filtering
- [ ] GET /clinics/{id} - Full details
- [ ] POST /clinics/{id}/register - Registration workflow
- [ ] GET /clinics/{id}/register - Check registration status
- [ ] GET /clinics/registrations/{id} - Registration details
- [ ] DELETE /clinics/registrations/{id} - Cancellation
- [ ] PATCH /clinics/{id} - Update clinic
- [ ] Tests: 12+ new tests

### Step 5: Compliance Module Enhancement (8 endpoints)
- [ ] GET /compliance/requirements - List requirements
- [ ] POST /compliance/requirements - Create requirement
- [ ] GET /compliance/requirements/{id} - Get requirement
- [ ] GET /compliance/requirements/{id}/checklist - Get checklist
- [ ] POST /compliance/requirements/{id}/checklist - Create checklist
- [ ] PUT /compliance/checklist-items/{id}/complete - Mark complete
- [ ] PUT /compliance/requirements/{id}/status - Update status
- [ ] Tests: 10+ new tests

---

## Test Strategy for Task 2

Each endpoint should have:
1. **Happy Path Test** - Successful request returns proper response
2. **Error Case Tests** - Various error conditions return proper status codes
3. **Filter Tests** - Filters work correctly
4. **Search Tests** - Search returns matching results
5. **Authentication Tests** - Protected endpoints require auth
6. **Pagination Tests** - Pagination parameters work correctly

### Test Targets
- 30+ new integration tests
- 50+ new schema validation tests
- Minimum 70% code coverage for legal domain

---

## Success Criteria

For Task 2 to be complete:
- [ ] All 107 endpoints have implementations (no TODOs)
- [ ] All endpoints have comprehensive test coverage (70%+)
- [ ] No failing tests
- [ ] Error handling consistent across endpoints
- [ ] Search and filtering work on all applicable endpoints
- [ ] All service layer functions fully implemented
- [ ] Documentation complete for all endpoints

---

## Implementation Order

1. Start with **forms** (high priority, simpler)
2. Move to **guides** (high priority, more complex)
3. Then **clinics** (high priority, critical features)
4. Then **compliance** (medium priority)
5. Then remaining modules in priority order

---

## Notes

- Leverage existing service layer functions
- Use paginated_response() helper for consistency
- Follow existing error handling patterns
- Add search analytics logging
- Consider rate limiting for search endpoints
- Implement proper authorization checks

---

**Next**: Begin Task 2 implementation with Forms module
