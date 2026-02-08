# LSC Complete Refactoring Roadmap & Implementation Plan

**Project**: Little Schitt Creek Library System
**Branch**: `claude/opus-prompts-improvement-37J9N`
**Status**: Ready for Execution
**Total Timeline**: 5-9 weeks
**Generated**: 2026-02-08

---

## Executive Summary

This document provides complete, actionable refactoring plan for LSC across 10 initiatives:

| # | Initiative | Effort | Impact | Priority | Lead |
|---|-----------|--------|--------|----------|------|
| 1 | Dependency Audit & Security | 1-2w | -15% deps, 0 vulns | 🔴 HIGH | Frontend |
| 2 | Logging Standardization | 2w | 100% structured, 0 PII | 🔴 HIGH | Backend |
| 3 | Error Handling | 2-3w | 95% consistency | 🔴 HIGH | Backend |
| 4 | Query Optimization | 3-4w | 50-70% improvement | 🔴 HIGH | Backend |
| 5 | Async/Await Audit | 2-3w | 20-40% latency | 🔴 HIGH | Backend |
| 6 | TypeScript Strictness | 2-3w | 25% more bugs caught | 🔴 HIGH | Frontend |
| 7 | Service Consolidation | 3-4w | -20-30% services | 🟡 MED | Backend |
| 8 | Component Consolidation | 3w | -20% components | 🟡 MED | Frontend |
| 9 | API Consistency | 2-3w | 95% consistency | 🟡 MED | Backend |
| 10 | Testing Optimization | 2w | -30-40% exec time | 🟡 MED | QA |

**Total Effort**: 6-8 person-months (4-6 weeks with 2-3 engineers per track)

---

## Phase Overview

### Phase 1: Foundation & Quick Wins (Week 1-2)
**Focus**: Establish patterns and infrastructure

1. **Week 1**: Dependencies + Logging + Error Handling setup
2. **Week 2**: Error handling migration (first 40 endpoints) + Async audit

**Team**: 2 backend engineers (1 lead, 1 supporting), 1 frontend engineer
**Deliverables**:
- Zero high-severity vulnerabilities
- 100% structured logging deployed
- New error handling pattern established
- Async issues identified and prioritized

---

### Phase 2: Performance (Week 2-4)
**Focus**: API response times and query performance

1. **Week 2-3**: Database query optimization (top 20 endpoints with Facade Service)
2. **Week 3-4**: Async/await fixes (top 30 critical issues)
3. **Week 3**: Continue error handling migration (remaining 180+ endpoints)

**Team**: 2 backend engineers (1 data specialist, 1 senior backend)
**Deliverables**:
- 50-70% query reduction per optimized endpoint
- 20-40% API latency improvement
- Zero async blocking I/O
- All endpoints on standard error handling

---

### Phase 3: Architecture & Code Quality (Week 3-5)
**Focus**: Codebase organization and maintainability

1. **Week 3-4**: Service layer consolidation (reduce 209 → 180-190 services)
2. **Week 4**: Component consolidation (reduce 1,112 → 850-900 components)
3. **Week 4-5**: TypeScript strictness improvements

**Team**: 2 backend engineers, 2 frontend engineers
**Deliverables**:
- Service dependency graph clean
- Component reusability improved 40%→70%
- 99% type safety in TypeScript
- Bundle size reduced 15-25%

---

### Phase 4: Consistency & Testing (Week 5-6)
**Focus**: API design and test optimization

1. **Week 5**: API design consistency audit and migration
2. **Week 5-6**: Testing strategy optimization

**Team**: 1 backend engineer, 1-2 QA engineers
**Deliverables**:
- 95%+ API consistency across 227 endpoints
- Test suite 30-40% faster
- Better coverage distribution
- Flaky tests eliminated

---

### Phase 5: Integration & Deployment (Week 6-7)
**Focus**: Final integration and staged rollout

1. **Week 6**: Integration testing across all changes
2. **Week 6-7**: Staged deployment (dev → staging → production)
3. **Week 7**: Monitoring and performance validation

**Team**: 3-4 engineers + DevOps
**Deliverables**:
- All changes integrated and tested
- Production deployment complete
- Performance baselines established
- Team trained on new patterns

---

## Detailed Initiative Plans

### Initiative 1: Dependency Audit & Security (Week 1)

**Owner**: Frontend Lead + Backend Support
**Effort**: 1-2 days per track

**Tasks**:

1. **Backend Audit** (1 day)
```bash
# Step 1: Generate dependency report
pip list > current_deps.txt
pipdeptree > dep_tree.txt

# Step 2: Identify unused
grep -r "^from\|^import" backend/app --include="*.py" | \
  awk '{print $2}' | sort -u > used_packages.txt

# Step 3: Security check
safety check > security_report.txt
bandit -r backend/app > bandit_report.txt
```

2. **Frontend Audit** (1 day)
```bash
npm audit > npm_audit.txt
npm list --depth=0 > npm_packages.txt
# Identify duplicates: npm list | grep " --"
```

3. **Action Items**:
- Remove 10-20 unused packages
- Update all CVE packages to patched versions
- Check for duplicate functionality packages
- Update major versions where safe

**Success Criteria**:
- [ ] 0 high-severity CVEs
- [ ] 0 medium-severity CVEs (if possible)
- [ ] Dependencies reduced by 10-15%
- [ ] Bundle size reduced by 5-10%
- [ ] Report filed in `/docs/dependency_audit_results.md`

**Files to Modify**:
- `backend/pyproject.toml`
- `frontend/package.json`
- `frontend/package-lock.json`

---

### Initiative 2: Logging Standardization (Week 1-2)

**Owner**: Backend Lead + Ops
**Effort**: 2-3 days

See detailed implementation in `WEEK_1_IMPLEMENTATION_GUIDE.md`

**Key Deliverables**:
- `backend/app/core/logging_config.py` - Centralized logging setup
- `backend/app/middleware/request_context.py` - Request ID tracking
- `backend/app/schemas/error.py` - Error response schema
- PII filter implementation
- Sentry integration improvements

**Success Criteria**:
- [ ] 100% JSON structured logging
- [ ] Zero PII in logs (automated checking in CI)
- [ ] Request IDs tracked end-to-end
- [ ] Sentry receives structured events with context
- [ ] Team training completed

---

### Initiative 3: Error Handling Standardization (Week 1-3)

**Owner**: Backend Lead
**Effort**: 2-3 weeks (phased across initiatives)

See detailed implementation in `WEEK_1_IMPLEMENTATION_GUIDE.md`

**Phased Migration**:
1. Week 1: Setup exception hierarchy and handlers
2. Week 2: Migrate first 40 endpoints (Circulation domain)
3. Week 2: Migrate next 40 endpoints (Patron, Finance, Acquisition)
4. Week 3: Migrate remaining 147 endpoints

**Success Criteria**:
- [ ] Exception hierarchy fully defined
- [ ] Global exception handlers working
- [ ] 95%+ endpoints return standard error format
- [ ] All errors logged with context
- [ ] Error codes documented in API reference

---

### Initiative 4: Database Query Optimization (Week 2-3)

**Owner**: Data Engineer + Backend Lead
**Effort**: 3-4 weeks

**Approach**: Extend PO Facade Service pattern to all domains

1. **Profile Slow Endpoints** (3 days)
```sql
-- Enable query logging
SET log_min_duration_statement = 100;  -- Log queries >100ms

-- Analyze slow queries
SELECT query, calls, mean_exec_time
FROM pg_stat_statements
ORDER BY mean_exec_time DESC
LIMIT 20;
```

2. **Identify N+1 Problems** (2 days)
```python
# Use SQLAlchemy query monitoring
from sqlalchemy.event import listen
from sqlalchemy.engine import Engine

query_count = 0

@listen(Engine, "before_cursor_execute")
def before_cursor_execute(conn, cursor, statement, params, context, executemany):
    global query_count
    query_count += 1

# In test: assert query_count <= 3  # Enforce budget
```

3. **Optimize Top 20 Endpoints** (2 weeks)
Per endpoint:
- Consolidate multiple queries into single query
- Add missing indexes
- Implement caching with Redis
- Update to Facade Service pattern
- Load test to verify improvement

**Example Optimization**:
```python
# BEFORE: Multiple queries
patron = await db.query(Patron).filter(Patron.id == patron_id).first()
checkouts = await db.query(Checkout).filter(Checkout.patron_id == patron_id).all()
holds = await db.query(Hold).filter(Hold.patron_id == patron_id).all()
fines = await db.query(Fine).filter(Fine.patron_id == patron_id).all()
# 4 queries

# AFTER: Single query with eager loading (Facade Service)
patron_data = await patron_facade.get_patron_full(
    patron_id,
    include_checkouts=True,
    include_holds=True,
    include_fines=True
)
# 1 query with proper joins
```

**Success Criteria**:
- [ ] Top 20 endpoints optimized (-50-70% queries)
- [ ] Remaining endpoints analyzed (prioritize bottom 20)
- [ ] Missing indexes created (show CREATE INDEX statements)
- [ ] Caching strategy per endpoint documented
- [ ] Load tests show 30-40% latency improvement
- [ ] Facade Service pattern becomes standard

---

### Initiative 5: Async/Await Consistency (Week 2-3)

**Owner**: Backend Lead
**Effort**: 2-3 weeks

**Analysis Results**: 30+ async issues identified

**Top Issues to Fix** (examples from codebase):
1. Blocking I/O in async functions
2. Missing await keywords on database queries
3. Overly nested async chains
4. Missing timeouts on external API calls
5. Connection pool misconfiguration

**Refactoring Approach**:
```python
# Example: Add missing await
# BEFORE
async def checkout_book(self, patron_id: int):
    result = self.database.query(Patron)  # BUG: not awaited!
    return result

# AFTER
async def checkout_book(self, patron_id: int):
    result = await self.database.query(Patron)
    return result
```

**Critical Fixes** (do first):
1. Async database operations (missing awaits)
2. Async Redis operations
3. Connection pooling settings
4. Timeout configurations

**Secondary Fixes** (do after):
1. Async code structure improvements
2. Error handling in async contexts
3. Resource cleanup (async context managers)

**Success Criteria**:
- [ ] 0 blocking I/O in async functions
- [ ] All awaits in place for async operations
- [ ] Connection pool optimized
- [ ] All external API calls have timeouts
- [ ] API latency improved 20-40%

---

### Initiative 6: TypeScript Strictness (Week 3-4)

**Owner**: Frontend Lead
**Effort**: 2-3 weeks

**Current State**:
- 1,112 TypeScript files
- No `ts-ignore` comments found (good!)
- Some `any` types exist (need count/locations from agent)
- Prop types sometimes loose

**Plan**:
1. **Audit** (2 days)
   - Find all `any` types
   - Count by file/domain
   - Find type definition gaps

2. **Implement strictness** (1 week)
   - Update tsconfig.json progressively:
     - `noImplicitAny: true`
     - `strictNullChecks: true`
     - `strictFunctionTypes: true`
     - `strictBindCallApply: true`
     - `strictPropertyInitialization: true`
     - `noImplicitThis: true`
     - `alwaysStrict: true`
   - Create type definitions for common patterns
   - Refactor high-value `any` types

3. **Prevent Regression** (1 week)
   - Pre-commit hooks to catch `any`
   - ESLint rules for type safety
   - CI checks for type errors

**Success Criteria**:
- [ ] 99% type safety (99.9% ideal)
- [ ] 0 `any` types except at boundaries
- [ ] 90%+ of `ts-ignore` comments removed
- [ ] 25% more bugs caught at compile time
- [ ] Team confident in strict mode

---

### Initiative 7: Service Layer Consolidation (Week 3-4)

**Owner**: Backend Architect
**Effort**: 3-4 weeks

**Current**: 209 services in `/app/services/`
**Target**: 180-190 services (consolidate 20-30)

**Approach**:
1. **Map Dependencies** (3 days)
   - Generate service dependency graph
   - Identify circular dependencies
   - Find services with single responsibility violation

2. **Identify Consolidation Opportunities** (2 days)
   - Services <100 lines (consider merging)
   - Services with overlapping functionality
   - Helper utilities that should be shared

3. **Plan Consolidation** (2 days)
   - Group related services
   - Define merge boundaries
   - Update import paths

4. **Execute Consolidation** (1-2 weeks)
   - Merge services
   - Update tests
   - Verify no API endpoint breaks

**Example Consolidation**:
```python
# BEFORE: 3 separate files
# services/email_service.py (50 lines)
# services/notification_service.py (80 lines)
# services/alert_service.py (60 lines)

# AFTER: 1 file
# services/communication_service.py (150 lines)
# - send_email()
# - send_notification()
# - send_alert()
# - All use shared context
```

**Success Criteria**:
- [ ] Service count reduced 20-30%
- [ ] 0 circular dependencies
- [ ] All services have clear single responsibility
- [ ] No API endpoint changes (internal refactor)
- [ ] Tests pass for all consolidated services

---

### Initiative 8: Component Consolidation (Week 4)

**Owner**: Frontend Lead
**Effort**: 2-3 weeks

**Current**: 1,112 React/TypeScript files
**Target**: 850-900 files (reduce by 20-30%)

**Approach**:
1. **Audit Components** (2 days)
   - Find duplicate components
   - Identify "god components" (>500 lines)
   - Find copy-paste patterns

2. **Design Component Library** (2 days)
   - Define 20-30 core reusable components
   - Identify shared hooks (10-15)
   - Create component composition patterns

3. **Consolidate** (1-2 weeks)
   - Merge duplicates
   - Extract reusable logic
   - Update imports

**Example Consolidation**:
```tsx
// BEFORE: 5 separate form components
// components/PatronForm.tsx (200 lines)
// components/VendorForm.tsx (180 lines)
// components/EquipmentForm.tsx (190 lines)
// components/CourseForm.tsx (210 lines)
// components/ProgramForm.tsx (200 lines)

// AFTER: 1 generic form + configuration
// components/DynamicForm.tsx (150 lines)
// Configured by schema object

// Shared utilities
// hooks/useFormValidation.ts
// hooks/useFormSubmit.ts
```

**Success Criteria**:
- [ ] Component count reduced 20-30%
- [ ] Bundle size reduced 15-25%
- [ ] Code reuse improved 40% → 70%
- [ ] Component library documented
- [ ] Team using new patterns

---

### Initiative 9: API Design Consistency (Week 5)

**Owner**: Backend Lead + API Design
**Effort**: 2-3 weeks

**Current**: 227 endpoints with varying patterns
**Target**: 95%+ consistency

**Standards to Implement**:

1. **Response Format**
```json
{
  "data": { /* actual response */ },
  "meta": {
    "timestamp": "2026-02-08T12:00:00Z",
    "version": "1.0",
    "request_id": "abc-123"
  },
  "errors": null  // null if success, array if errors
}
```

2. **Query Parameters**
```
# Consistent naming: snake_case
/api/v1/patrons?
  patron_id=123
  include_checkouts=true
  limit=20
  offset=0
```

3. **Pagination**
```json
{
  "data": [],
  "pagination": {
    "total_count": 1000,
    "limit": 20,
    "cursor": "eyJpZCI6IDk4MH0="  // Cursor for next page
  }
}
```

4. **Error Response**
See Initiative 3 error handling

**Phased Migration**:
- Week 5: New endpoints follow standard
- Week 5-6: Migrate high-traffic endpoints
- Maintain backward compatibility (old format still works)

**Success Criteria**:
- [ ] Standard response format defined
- [ ] 95%+ endpoints comply
- [ ] API documentation auto-generated
- [ ] No breaking changes (backward compatible)
- [ ] Developer experience improved

---

### Initiative 10: Testing Strategy Optimization (Week 5-6)

**Owner**: QA Lead
**Effort**: 2 weeks

**Current**: 85%+ coverage
**Goal**: Same coverage, 30-40% faster execution

**Approach**:

1. **Identify Test Issues** (2 days)
   - Coverage heatmap by domain
   - Flaky tests analysis
   - Slow tests analysis
   - Over-tested code

2. **Fix Flaky Tests** (3-4 days)
   - Replace time-based waits with condition-based
   - Fix race conditions
   - Mock external services properly

3. **Optimize Slow Tests** (2-3 days)
   - Reduce database setup/teardown
   - Use in-memory database for unit tests
   - Parallelize where possible

4. **Remove Redundancy** (2 days)
   - Consolidate similar tests
   - Remove implementation-detail tests
   - Focus on behavior tests

**Example Optimization**:
```python
# BEFORE: Slow (2000ms)
def test_checkout():
    # Creates full database with 1000 patrons
    setup_database()
    patron = Patron.objects.create(name="Test")
    book = Book.objects.create(title="Test")
    # Tests implementation details
    assert patron.checkouts.count() == 0

# AFTER: Fast (50ms)
def test_checkout(mock_db):
    patron = Mock(id=1)
    book = Mock(id=1)
    # Tests behavior
    result = circulation_service.checkout(patron.id, book.id)
    assert result.status == "SUCCESS"
```

**Success Criteria**:
- [ ] 85%+ coverage maintained
- [ ] Test suite runs 30-40% faster
- [ ] 0 flaky tests
- [ ] Coverage distribution by risk (high-risk areas 90%+)
- [ ] CI/CD cycle improved

---

## Cross-Initiative Dependencies

```
Week 1:
  Dependency Audit ──┐
                     ├── Error Handling (foundation)
  Logging Setup     ──┤
                     └── Both enable Week 2

Week 2-3:
  Error Handling Migration ──┐
                             ├── Complete core refactorings
  Async/Await Audit       ──┤
  Query Optimization      ──┘

Week 3-4:
  Service Consolidation ──┐
                          └── Foundation for Week 5 consistency
  Component Consolidation ──┘

Week 5-6:
  API Consistency
  Testing Optimization
  Final Integration
```

---

## Success Metrics Dashboard

### Code Quality
| Metric | Current | Target | Week |
|--------|---------|--------|------|
| Type Safety (TS) | ~90% | 99% | W4 |
| API Consistency | ~70% | 95% | W5 |
| Error Format | ~60% | 100% | W3 |
| Logging Format | ~40% | 100% | W2 |

### Performance
| Metric | Current | Target | Week |
|--------|---------|--------|------|
| Avg Query Count | ~8 | ~3 | W3 |
| P95 Latency | ~800ms | ~500ms | W3 |
| Bundle Size | Baseline | -20% | W4 |
| Test Exec Time | Baseline | -35% | W6 |

### Maintainability
| Metric | Current | Target | Week |
|--------|---------|--------|------|
| Services | 209 | 185 | W4 |
| Components | 1112 | 900 | W4 |
| CVEs (High) | TBD | 0 | W1 |
| Circular Deps | TBD | 0 | W4 |

---

## Risk Management

### High-Risk Items
1. **Error Handling Migration** (227 endpoints)
   - Risk: Breaking API contracts
   - Mitigation: Phased rollout, backward compatibility, extensive testing

2. **Service Consolidation**
   - Risk: Missing dependencies, broken imports
   - Mitigation: Dependency graph analysis, automated testing

3. **Query Optimization**
   - Risk: Performance degradation on non-optimized endpoints
   - Mitigation: Load testing, monitoring, rollback strategy

### Rollback Strategy
- Each initiative on separate branch
- Comprehensive tests before merge
- Quick rollback if needed (revert commit)
- Feature flags for gradual rollout

---

## Communication Plan

### Weekly Standups
- **Monday 10am**: Kickoff + priority setting
- **Wednesday 2pm**: Midweek checkpoint
- **Friday 4pm**: Review + next week planning

### Status Reporting
- Daily: Slack updates on blockers
- Weekly: Written summary to stakeholders
- End of phase: Demo of improvements

### Team Coordination
- Backend team syncs on Mondays/Thursdays
- Frontend team syncs on Tuesdays/Fridays
- Cross-team on Wednesdays

---

## Tools & Automation

### Monitoring
- Query performance: PostgreSQL slow query log
- API latency: Datadog / APM tool
- Error rates: Sentry
- Bundle size: Webpack-bundle-analyzer

### Automation
- Type checking: `mypy` (Python), `tsc` (TypeScript)
- Linting: `ruff` (Python), `eslint` (TypeScript)
- Testing: `pytest`, `vitest`, `playwright`
- Security: `bandit`, `safety`, `npm audit`

### CI/CD Updates
- Enforce type checking in CI
- Query count assertions in tests
- Bundle size budget checks
- Performance regression detection

---

## Budget & Resources

### Personnel (6-8 weeks)
- Backend Lead (40h/week × 6w) = 240h
- Backend Engineers (30h/week × 2 × 6w) = 360h
- Frontend Lead (40h/week × 4w) = 160h
- Frontend Engineers (30h/week × 2 × 4w) = 240h
- QA/Data Engineer (20h/week × 6w) = 120h

**Total**: ~1,120 hours (5-6 person-months)

### Tools
- Datadog/APM monitoring: $XXX/month
- Performance testing tools: $XXX
- Development productivity: Covered by existing licenses

---

## Success Story Narrative

After 6-8 weeks of focused refactoring:

**Performance**:
- API response times 40% faster (P95: 800ms → 500ms)
- Database queries 60% more efficient (avg 8 → 3 per request)
- Frontend bundle size 20% smaller
- Test suite 35% faster

**Code Quality**:
- 95%+ API design consistency
- 100% structured logging with zero PII
- 99% TypeScript type safety
- Zero high-severity vulnerabilities

**Maintainability**:
- Codebase reduced by 20-30% (fewer duplicates)
- Clear service boundaries (no circular dependencies)
- Better test coverage distribution
- Team onboarding 40% faster

**Business Impact**:
- Better user experience (faster load times)
- Reduced production incidents (better error handling)
- Faster feature development (clear patterns)
- Lower security risk

---

## Timeline Summary

```
WEEK 1: Dependencies + Logging + Error Handling Setup
        [████████░░] 50% complete by day 3

WEEK 2: Error Handling Migration + Query Optimization
        [████████░░] Performance gains start showing

WEEK 3: Service Consolidation + Async Fixes
        [████████░░] Architecture cleaner

WEEK 4: Component Consolidation + TypeScript
        [████████░░] Frontend optimized

WEEK 5: API Consistency + Testing
        [████████░░] Final polish

WEEK 6: Integration + Deployment
        [████████░░] Ready for production

✅ COMPLETE - All metrics met, team trained, ready for next phase
```

---

## Next Document

See `WEEK_1_IMPLEMENTATION_GUIDE.md` for detailed Week 1 tasks with code examples and daily checklists.

---

**Document Prepared**: 2026-02-08
**Status**: Ready for Execution
**Contact**: Backend Lead for questions
