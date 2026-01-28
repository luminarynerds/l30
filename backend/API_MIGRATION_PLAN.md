# LSC API Standardization Migration Plan

**Status:** Ready for Implementation
**Timeline:** 8-12 weeks
**Effort:** 3-4 full-time engineers

---

## Executive Summary

This document outlines the strategy for migrating the LSC API from its current inconsistent state to a fully standardized v1 format, with a path to v2 that maintains backward compatibility.

**Key Principle:** Minimize disruption to clients while maximizing consistency moving forward.

---

## Phase Overview

| Phase | Timeline | Effort | Deliverable |
|-------|----------|--------|-------------|
| **Phase 0: Preparation** | Week 1 | 1-2 days | Standards approved, tools ready |
| **Phase 1: Utilities & Middleware** | Weeks 2-3 | 3-5 days | Response utils, error handling |
| **Phase 2: Reference Implementation** | Weeks 4-5 | 5-7 days | 3-5 updated endpoints |
| **Phase 3: Mass Migration** | Weeks 6-10 | 15-20 days | All ~60 endpoints updated |
| **Phase 4: Testing & QA** | Weeks 11-12 | 5-10 days | Full regression testing |

---

## Phase 0: Preparation (Week 1)

### Goals
- Finalize and approve standards
- Prepare development environment
- Train team on new patterns

### Deliverables

1. **Standards Approved**
   - [ ] API Design Guidelines document approved
   - [ ] Response schema approved
   - [ ] Error handling strategy approved
   - [ ] Naming conventions approved

2. **Development Tools Ready**
   - [ ] Response utilities implemented (`response_utils.py`)
   - [ ] Common schemas created (`schemas/common.py`)
   - [ ] Error handling middleware set up
   - [ ] Request ID tracking implemented
   - [ ] OpenAPI configuration updated

3. **Team Training**
   - [ ] Team reviews API Design Guidelines
   - [ ] Team reviews reference implementations
   - [ ] Establish code review checklist for standards
   - [ ] Create template/scaffold for new endpoints

### Tasks

```
□ Review and approve API_DESIGN_GUIDELINES.md
□ Review and approve response schemas
□ Create code review checklist
□ Set up development environment
□ Create endpoint migration template
□ Schedule team training session
□ Create FAQ document
```

---

## Phase 1: Utilities & Middleware (Weeks 2-3)

### Goals
- Implement all required utilities
- Set up error handling middleware
- Enable request ID tracking

### Deliverables

1. **Response Utilities** (`/opt/lsc/backend/app/core/response_utils.py`)
   - [x] `paginated_response()` function
   - [x] `success_response()` function
   - [x] `message_response()` function
   - [x] `error_response()` and specialized error builders
   - [x] Pagination parameter validation
   - [x] Convenience exception builders

2. **Common Schemas** (`/opt/lsc/backend/app/schemas/common.py`)
   - [x] `PaginatedResponse[T]` generic model
   - [x] `CursorPaginatedResponse[T]` model
   - [x] `ErrorResponse` model
   - [x] `SuccessResponse[T]` model
   - [x] `MessageResponse` model
   - [x] `BulkOperationResponse` model
   - [x] `JobResponse` model

3. **Error Handling Middleware**
   - [ ] Custom exception handler for validation errors
   - [ ] Custom exception handler for generic exceptions
   - [ ] Request ID generation and injection
   - [ ] Error logging with request ID
   - [ ] Automatic error response formatting

4. **Request ID Tracking**
   - [ ] Request ID middleware (generated per request)
   - [ ] Context variable storage
   - [ ] Correlation tracking across logs
   - [ ] Test request ID inclusion

### Testing

- [ ] Unit tests for response utilities
- [ ] Integration tests for error handling
- [ ] Test pagination with various page sizes
- [ ] Test error response formatting

---

## Phase 2: Reference Implementation (Weeks 4-5)

### Goals
- Create reference implementations
- Establish patterns for team to follow
- Validate standards work in practice

### Reference Endpoints

Implement these endpoints as complete reference implementations:

#### 1. Catalog Endpoints (`catalog.py`)

**Current Issues:**
- Uses `dict` for response_model
- Returns items/total/page/per_page
- Missing pagination metadata

**Migration:**
```python
@router.get("/items")
async def list_catalog_items(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    q: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
):
    """List all catalog items with pagination."""
    # Build query
    query = select(CatalogItem)
    count_query = select(func.count(CatalogItem.id))

    # Apply filters
    if q:
        search = f"%{q}%"
        search_filter = or_(
            CatalogItem.title.ilike(search),
            CatalogItem.author.ilike(search),
        )
        query = query.where(search_filter)
        count_query = count_query.where(search_filter)

    # Get total
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Get paginated items
    offset = (page - 1) * per_page
    result = await db.execute(query.offset(offset).limit(per_page))
    items = result.scalars().all()

    return paginated_response(items, total, page, per_page)
```

**Status:** Response format, single items, error handling

#### 2. Users Endpoints (`users.py`)

**Current Issues:**
- Uses `limit` instead of `per_page`
- Inconsistent response wrapper

**Migration:**
- Standardize pagination parameters
- Use `paginated_response()` utility
- Update error handling

#### 3. Circulation Endpoints (`circulation.py`)

**Current Issues:**
- Some endpoints return bare lists
- Inconsistent pagination implementation
- Job endpoints use custom response format

**Migration:**
- All list endpoints use `paginated_response()`
- All job endpoints use `job_response()`
- All errors use standardized format

### Deliverables

- [ ] Fully migrated `catalog.py`
- [ ] Fully migrated `users.py`
- [ ] Fully migrated `circulation.py`
- [ ] Complete test suite for reference endpoints
- [ ] Documentation updates
- [ ] Client migration examples

### Testing

- [ ] Integration tests for all reference endpoints
- [ ] Test pagination edge cases (page 1, last page, empty results)
- [ ] Test error scenarios (404, 403, validation errors)
- [ ] Test parameter validation

---

## Phase 3: Mass Migration (Weeks 6-10)

### Goals
- Migrate all remaining ~57 endpoints
- Apply standards consistently across codebase
- Maintain backward compatibility where possible

### Endpoint Migration Priority

#### Priority 1: High-Traffic Endpoints (Week 6)
```
circulation/checkouts
circulation/holds
circulation/return
circulation/checkout
catalog/items
```

#### Priority 2: Staff & Admin Endpoints (Week 7)
```
staff/patrons
staff/patrons/{id}
admin/reports
users (admin)
```

#### Priority 3: Feature Endpoints (Weeks 8-9)
```
learning/courses
learning/enrollments
indie_discovery
reading (user-facing)
favorites
```

#### Priority 4: Remaining Endpoints (Week 10)
```
announcements
events
training
community
ai_tools
All remaining endpoints
```

### Migration Process

For each endpoint:

1. **Analyze**
   - Current response format
   - Current error handling
   - Current pagination (if list)
   - Parameter naming
   - Documentation

2. **Update Schema** (if needed)
   - Ensure Pydantic models exist
   - Add field descriptions
   - Add examples in Config

3. **Update Handler**
   ```python
   # Apply response utilities
   # Update error handling
   # Fix pagination parameters
   # Update docstring
   ```

4. **Update Tests**
   - Verify new response format
   - Test pagination
   - Test error cases
   - Test edge cases

5. **Document**
   - Update OpenAPI tags
   - Document parameter changes
   - Provide migration example for clients

### Checklist Template

```python
# [ ] Endpoint path verified
# [ ] Response format: [list/single/message/job]
# [ ] Pagination: [yes/no] - [standard/custom]
# [ ] Error handling: [uses raise_*() utils / needs update]
# [ ] Parameters: [use snake_case / already correct]
# [ ] Docstring: [complete / needs update]
# [ ] Tests: [updated / added]
# [ ] Status codes: [correct / verify]
```

### Testing Strategy

- [ ] Automated schema validation tests
- [ ] Sample client code for each endpoint type
- [ ] Integration tests for full workflows
- [ ] Performance testing (no regressions)
- [ ] Load testing on high-traffic endpoints

---

## Phase 4: Testing & QA (Weeks 11-12)

### Goals
- Comprehensive regression testing
- Performance validation
- Client compatibility verification

### Testing Activities

#### 1. Integration Testing
- [ ] Full workflow tests (create → read → update → delete)
- [ ] Pagination tests (first page, middle page, last page, edge cases)
- [ ] Error scenario tests (404, 403, 400, etc.)
- [ ] Role-based access tests

#### 2. Client Compatibility Testing
- [ ] Frontend client compatibility
- [ ] Third-party client compatibility
- [ ] Mobile app compatibility
- [ ] Legacy client compatibility

#### 3. Performance Testing
- [ ] Pagination performance (no N+1 queries)
- [ ] Response size validation
- [ ] Error handling performance
- [ ] Baseline performance regression testing

#### 4. Documentation Testing
- [ ] OpenAPI specification accuracy
- [ ] Generated client code validity
- [ ] Example requests/responses accuracy
- [ ] Error codes documentation completeness

### Test Coverage Goals

- [x] 100% of endpoints have integration tests
- [ ] 90%+ code coverage for new utilities
- [ ] All error paths tested
- [ ] All pagination edge cases tested
- [ ] All authentication/authorization paths tested

### QA Checklist

```
□ All 60+ endpoints tested
□ Pagination works across all list endpoints
□ Error responses standardized
□ HTTP status codes correct
□ Response times acceptable
□ No breaking changes for clients
□ Documentation complete and accurate
□ OpenAPI spec valid
□ All tests passing
□ Performance baselines maintained
```

---

## Backward Compatibility Strategy

### Option 1: In-place Migration (Recommended)

**Approach:** Update endpoints in-place without breaking API contract

**Advantages:**
- No v2 needed
- Clients automatically benefit from improvements
- Simpler maintenance

**Challenges:**
- Must be very careful with response format changes
- Some changes require coordination with clients

**Implementation:**
- Pagination: Use v1 parameter names (`page`, `per_page`) consistently
- Response format: Accept that some endpoints return items directly
- Error format: Can be improved with middleware
- Naming: Update new endpoints, grandfather in existing ones

### Option 2: Parallel v1/v2 (Conservative)

**Approach:** Create v2 API with new standards while keeping v1 functional

**Advantages:**
- Complete backward compatibility
- Clients can migrate at own pace
- Cleaner v2 specification

**Challenges:**
- Double maintenance burden
- More code to maintain
- Confusion about which version to use

**Implementation:**
- Create `/api/v2/` routing
- Implement new standards in v2
- Keep v1 endpoints unchanged
- Add deprecation headers to v1
- Sunset v1 after 6 months

### Recommended Approach

**Use Option 1 (In-place Migration) with Careful Phasing:**

1. **Weeks 1-5:** Implement utilities, standards, and reference implementations
2. **Weeks 6-10:** Migrate endpoints in phases, testing thoroughly
3. **Week 12:** Final QA and communication to clients
4. **Post-Release:** Monitor for issues, support client questions

**For Breaking Changes Only:**
- If an endpoint's response format fundamentally changes, create v2 for that endpoint
- Use deprecation headers to direct clients to v2
- Support both versions for 6 months
- Remove v1 after sunset date

---

## Client Communication Plan

### Timeline

- **Week 5:** Announce standardization to clients
- **Week 6:** Begin phased rollout
- **Week 12:** Announce completion
- **Weeks 13-18:** Support period with dual versions (if needed)

### Communication Templates

#### Announcement (Week 5)

```
Subject: API Standardization - Improvements Coming

We're standardizing the LSC API to provide a more consistent
and predictable experience for all clients.

Changes include:
- Consistent pagination across all list endpoints
- Standardized error response format
- Improved API documentation
- Better request tracking for debugging

Timeline:
- Implementation: Weeks 6-10
- Full rollout: Week 12
- Support period: 6 months

Your Action Items:
- None immediately required
- Review migration guide when available
- Test with the new format
- Update clients if you have specific format dependencies

Questions? Contact: api-support@lsc.org
Migration guide: https://docs.lsc.org/api/migration-guide
```

#### Migration Guide (Week 6)

```
# API Standardization Migration Guide

## What Changed

### Pagination Format (All List Endpoints)

Before:
{
  "items": [...],
  "total": 100,
  "page": 1
}

After:
{
  "data": [...],
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total": 100,
    "total_pages": 5,
    "has_next": true,
    "has_previous": false
  }
}

## Migration Steps

1. Update pagination parsing code
2. Use 'pagination.total_pages' instead of calculating
3. Use 'pagination.has_next' for "Load more" UI
4. Test with various page numbers

## Examples

[Provide before/after code examples for popular clients]
```

---

## Risk Mitigation

### Risks and Mitigation Strategies

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|-----------|
| **Client breaks** | Medium | High | Phased rollout, beta period, communication |
| **Performance regression** | Low | High | Load testing, performance baselines |
| **Incomplete migration** | Low | Medium | Checklist, code review, testing |
| **Developer confusion** | Medium | Low | Guidelines, examples, training |
| **Rollback needed** | Low | High | Feature branches, testing, approval gates |

### Contingency Plans

**If Issues Found During Migration:**
1. Keep problematic endpoint on old format
2. Create v2 for that specific endpoint only
3. Document exception in style guide
4. Schedule revisit in next quarter

**If Clients Report Issues:**
1. Immediate: Provide support and workarounds
2. Short-term: Create compatibility layer if needed
3. Medium-term: Collect feedback and iterate
4. Long-term: Monitor adoption and sunset old format

---

## Success Metrics

### Completion Metrics
- [ ] 100% of endpoints migrated to standards
- [ ] All tests passing (90%+ coverage minimum)
- [ ] 0 blocking issues in QA
- [ ] Documentation complete and accurate
- [ ] OpenAPI spec valid and passing validation

### Quality Metrics
- [ ] Response time: No regression (±5%)
- [ ] Error rate: No increase
- [ ] API uptime: 99.9%+ maintained
- [ ] Documentation quality: Excellent coverage

### Adoption Metrics (Post-Release)
- [ ] 80%+ clients using standardized endpoints within 1 month
- [ ] Positive client feedback (track via surveys)
- [ ] Reduced support requests for API inconsistencies
- [ ] Easier onboarding for new developers

---

## Post-Migration Maintenance

### Enforcement

**Code Review Checklist:**
- [ ] Response format uses standards
- [ ] Pagination uses `page`/`per_page`
- [ ] Error handling uses `raise_*()` utilities
- [ ] Docstring includes examples
- [ ] Status codes are correct
- [ ] Tests cover success and error cases

**Automated Validation:**
- [ ] Linter rules for response format compliance
- [ ] OpenAPI spec validation
- [ ] Test coverage thresholds
- [ ] Performance regression detection

### Ongoing Activities

- **Monthly:** Review new endpoints for compliance
- **Quarterly:** Review guidelines for improvements
- **Bi-annual:** Collect feedback from clients and developers
- **As-needed:** Update documentation and examples

---

## Implementation Notes

### Tools & Dependencies

Required:
- Pydantic (already installed)
- FastAPI (already installed)
- SQLAlchemy (already installed)
- Python 3.9+

New utilities to create:
- `app/core/response_utils.py` - Response builders
- `app/schemas/common.py` - Standard response schemas
- `app/middleware/error_handling.py` - Error handler middleware
- `app/middleware/request_tracking.py` - Request ID middleware

### Code Organization

```
app/
├── api/v1/
│   ├── auth.py           # Reference implementation
│   ├── users.py          # Reference implementation
│   ├── catalog.py        # Reference implementation
│   ├── circulation.py    # Reference implementation
│   └── ...
├── core/
│   ├── response_utils.py # NEW: Response utilities
│   └── ...
├── schemas/
│   ├── common.py         # NEW: Standard schemas
│   └── ...
└── middleware/
    ├── error_handling.py # NEW: Error handling
    └── request_tracking.py # NEW: Request IDs
```

---

## Sign-Off

**Created By:** Engineering Team
**Date:** 2026-01-28
**Status:** Ready for Implementation

**Approvals:**
- [ ] Tech Lead
- [ ] API Owner
- [ ] QA Lead
- [ ] Engineering Manager

**Review Schedule:** Quarterly

---

## Appendix A: Endpoint Migration Template

Use this template for each endpoint migration:

```markdown
### Endpoint: GET /resource

**Status:** [Not Started / In Progress / Completed]
**Assigned To:** [Name]
**Priority:** [1/2/3/4]

#### Current State
- Response format: [describe]
- Pagination: [yes/no - describe]
- Error handling: [describe]
- Parameters: [list]

#### Changes Required
- [ ] Response format
- [ ] Pagination
- [ ] Error handling
- [ ] Parameter names
- [ ] Documentation

#### Testing
- [ ] Unit tests
- [ ] Integration tests
- [ ] Error cases
- [ ] Pagination edge cases

#### Review
- [ ] Code review
- [ ] QA approval
- [ ] Documentation review

#### Notes
[Any special considerations]
```

---

## Appendix B: Testing Checklist

```
List Endpoint Testing:
[ ] GET /resource returns data with pagination
[ ] Pagination works: page=1, page=2, last page
[ ] per_page parameter respected
[ ] total_pages calculated correctly
[ ] has_next/has_previous correct
[ ] Empty results handled correctly
[ ] Filtering works with pagination
[ ] Sorting works with pagination

Single Item Endpoint Testing:
[ ] GET /resource/123 returns item
[ ] Item has correct fields
[ ] Related data loaded correctly
[ ] 404 on non-existent item
[ ] 403 on permission denied

Create Endpoint Testing:
[ ] POST /resource creates item
[ ] Returns 201 status
[ ] Returns created item with ID
[ ] Validation errors return 400
[ ] Validation errors have details

Update Endpoint Testing:
[ ] PUT/PATCH /resource/123 updates item
[ ] Returns 200 status
[ ] Returns updated item
[ ] Partial updates work (PATCH)
[ ] 404 on non-existent item
[ ] Validation errors handled

Delete Endpoint Testing:
[ ] DELETE /resource/123 deletes item
[ ] Returns 200 status
[ ] Returns success message
[ ] 404 on non-existent item
[ ] Subsequent GET returns 404
```

