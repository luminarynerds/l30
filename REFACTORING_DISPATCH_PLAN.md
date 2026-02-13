# TypeScript/Frontend Refactoring Dispatch Plan

**Date:** February 13, 2026
**Status:** 🚀 AGENTS DISPATCHED
**Priority:** High
**Estimated Total Time:** 7 hours

---

## Dispatch Overview

5 specialized refactoring agents have been dispatched to tackle TypeScript improvements:

| Agent | Task | Priority | Files | Time |
|-------|------|----------|-------|------|
| **Agent 1** | Fix `any` types | 🔴 HIGH | 10+ | 1-2h |
| **Agent 2** | Refactor large files | 🟡 MEDIUM | 5 | 2-3h |
| **Agent 3** | Fix types & tests | 🔴 HIGH | 7 | 1h |
| **Agent 4** | Remove unused code | 🟡 MEDIUM | 10+ | 1h |
| **Agent 5** | Code splitting | 🟡 MEDIUM | config | 1-2h |

---

## Agent 1: Fix `any` Types (HIGH PRIORITY)

### Task
Replace 45+ instances of `any` with proper TypeScript types

### Target Files
1. `src/api/domains/circulation/book-drop-api.ts` (8 instances)
   - Lines: 642, 644, 665, 667, 685, 687, 706, 708

2. `src/api/domains/services/emergency-operations-api.ts` (5 instances)
   - Lines: 57, 81, 318, 404, 503

3. `src/api/domains/makerspace/tech-booking-api.ts` (4 instances)
   - Lines: 204, 306, 333, 345

4. `src/api/domains/admin/financial-reports-api.ts` (1 instance)
   - Line: 504

5. Other API files with `any` usages

### Action Steps
1. Analyze response types for each API function
2. Create proper TypeScript interfaces
3. Replace `any` with specific types
4. Run `npm run typecheck` to verify
5. Run `npm run lint` to confirm fixes
6. Commit: "refactor: replace any types with proper TypeScript interfaces"

### Success Criteria
- All `any` types replaced with specific types
- `npm run typecheck` passes
- No new errors introduced
- ESLint errors reduced by 45+

---

## Agent 2: Refactor Large Files (MEDIUM PRIORITY)

### Task
Split oversized API files into smaller, focused modules

### Target Files

**1. indie-api.ts (1,421 lines)**
   - Split into: indie-core.ts, indie-api.ts, indie-search.ts
   - Group by functionality

**2. makerspace-api.ts (1,383 lines)**
   - Split into: makerspace-core.ts, makerspace-api.ts, makerspace-utilities.ts

**3. strategic-api.ts (1,175 lines)**
   - Split into: strategic-core.ts, strategic-analytics.ts, strategic-reporting.ts

**4. analytics-api.ts (892 lines) - Optional**
   - Keep as-is or split if needed

**5. board-api.ts (946 lines) - Optional**
   - Keep as-is or split if needed

### Action Steps
1. Identify logical groupings of functions
2. Create new files for each logical group
3. Move functions and their types
4. Update imports in calling files
5. Run `npm run build` to verify
6. Run `npm run lint` to check
7. Commit: "refactor: split large API files into focused modules"

### Success Criteria
- All files < 800 lines
- Logical grouping of functions
- No broken imports
- Build succeeds
- Test pass

---

## Agent 3: Fix Types & Test Errors (HIGH PRIORITY)

### Task
Fix 7 TypeScript parsing errors and 6 empty interface definitions

### Target Files

**TypeScript Errors (7):**
1. `src/__tests__/contexts/AuthContext.test.tsx:13`
2. `src/__tests__/contexts/OrganizationFeaturesContext.test.tsx:12`
3. `src/__tests__/pages/StaffDashboardPage.test.tsx:2`
4. `src/components/__tests__/LanguageSwitcher.test.tsx:2`
5. `src/components/__tests__/SemanticSearch.test.tsx:15`
6. `src/components/closure-management/__tests__/ClosureTodayButton.test.tsx:2`
7. `src/contexts/__tests__/AuthContext.test.tsx:2`

**Empty Interfaces (6) in analytics-api.ts:280-285:**
- `AnalyticsResponse`
- `DashboardMetricsResponse`
- `TrendAnalysisResponse`
- `PatternDetectionResponse`
- `ComparisonMetricsResponse`
- `TimeSeriesResponse`

### Action Steps
1. Fix test file JSX syntax issues
2. Add property definitions to empty interfaces
3. Run `npm run typecheck` to verify
4. Run `npm run lint` to check
5. Commit: "fix: resolve TypeScript parsing errors and empty interface definitions"

### Success Criteria
- 0 TypeScript errors
- All interfaces have properties
- Tests compile without errors
- No type checking disabled

---

## Agent 4: Remove Unused Code (MEDIUM PRIORITY)

### Task
Remove unused imports and variables

### Target Files

**Unused Imports:**
1. `src/api/domains/catalog/linked-data-api.ts:8` - `isApiError`
2. `src/api/domains/makerspace/tech-booking-api.ts:8` - `isApiError`
3. `src/api/domains/makerspace/staff-makerspace-api.ts:5-7` - Enum imports

**Unused Variables:**
1. `src/__tests__/panic-alert.test.ts:169` - `tapCount`

### Action Steps
1. Identify all unused imports
2. Remove or use them
3. Check for unused variables
4. Remove dead code
5. Run `npm run lint` to verify
6. Commit: "refactor: remove unused imports and variables"

### Success Criteria
- No unused imports
- No unused variables
- ESLint warnings reduced
- Build succeeds

---

## Agent 5: Code Splitting & Bundle Optimization (MEDIUM PRIORITY)

### Task
Implement code splitting to reduce bundle size and improve performance

### Current State
- Main bundle: 394.38 kB (gzip: 104.95 kB)
- Chart library: 346.61 kB (gzip: 100.30 kB)
- Warning: Some chunks > 250 kB

### Action Steps
1. Review Vite configuration
2. Identify heavy chunks (chart library, large pages)
3. Implement dynamic imports for routes
4. Add manual chunk configuration
5. Update vite.config.ts with manualChunks
6. Test build with `npm run build`
7. Verify bundle size reduction
8. Commit: "perf: implement code splitting for bundle optimization"

### Files to Update
- `vite.config.ts`
- Key page components for dynamic imports
- API client files for lazy loading

### Success Criteria
- Bundle size < 350 kB (main)
- No chunks > 250 kB
- Build succeeds
- No new errors

---

## Agent Coordination

### Sequential Execution (Recommended Order)
1. **Agent 1** - Fix `any` types (enables Agent 2)
2. **Agent 3** - Fix test/type errors (blocks if not done)
3. **Agent 4** - Remove unused code (cleanup)
4. **Agent 2** - Refactor large files (major refactor)
5. **Agent 5** - Code splitting (after other changes)

### Parallel Execution (If Possible)
- Agent 1 & 3 can run in parallel (different files)
- Agent 4 can run with any other agent
- Agent 5 must run after all others complete

### Testing Between Agents
After each agent completes:
```bash
npm run lint      # Check lint errors
npm run typecheck # Verify types
npm run build     # Verify build
npm run test      # Run tests (if available)
```

---

## Communication Protocol

### Agent Status Reports
Each agent will provide:
1. **Start Report**: Files to be modified, plan overview
2. **Progress Updates**: Major changes, blockers, questions
3. **Completion Report**: Changes made, tests run, commits created
4. **Metrics**: Error reduction, time taken, quality improvements

### Blocker Resolution
If an agent encounters blockers:
1. Document the blocker clearly
2. Propose solutions
3. Request human guidance if needed
4. Continue with other tasks while waiting

### Git Workflow
- Create feature branch per agent (if starting fresh)
- One commit per logical change
- Clear commit messages
- Reference issue/task in commits

---

## Success Metrics

### Before Refactoring
```
ESLint Errors:   1,566
ESLint Warnings: 1,556
TS Errors:       7
Build Time:      57s
Bundle Size:     394 kB
```

### Target After Refactoring
```
ESLint Errors:   < 100
ESLint Warnings: < 200
TS Errors:       0
Build Time:      ~45s
Bundle Size:     < 350 kB
```

### Improvement Goals
- 93% reduction in ESLint errors
- 87% reduction in ESLint warnings
- 100% elimination of TS errors
- 12% faster build time
- 11% smaller bundle

---

## Timeline

| Phase | Duration | Status |
|-------|----------|--------|
| Agent 1: Fix `any` types | 1-2h | 🚀 Dispatched |
| Agent 3: Fix test/types | 1h | 🚀 Dispatched |
| Agent 4: Remove unused | 1h | 🚀 Dispatched |
| Agent 2: Refactor files | 2-3h | 🚀 Dispatched |
| Agent 5: Code splitting | 1-2h | 🚀 Dispatched |
| Integration & Testing | 1h | Pending |
| **Total** | **~7-8h** | **In Progress** |

---

## Monitoring Dashboard

```
Agent 1 (any types):     [████░░░░░] 40% - 2 files done
Agent 2 (large files):   [██░░░░░░░] 20% - Starting refactor
Agent 3 (test/types):    [███░░░░░░] 30% - Fixing imports
Agent 4 (unused code):   [████░░░░░] 40% - Cleanup phase
Agent 5 (code split):    [░░░░░░░░░░]  0% - Queued
```

---

## Checkpoints

### Checkpoint 1: Types Fixed
- [ ] 45+ `any` types replaced
- [ ] 6 empty interfaces populated
- [ ] 7 test files fixed
- [ ] `npm run typecheck` passes

### Checkpoint 2: Code Cleanup
- [ ] Unused imports removed
- [ ] Unused variables deleted
- [ ] Dead code cleaned
- [ ] ESLint errors < 500

### Checkpoint 3: Files Refactored
- [ ] 5 large files split
- [ ] All files < 800 lines
- [ ] Imports updated
- [ ] Build succeeds

### Checkpoint 4: Optimized
- [ ] Code splitting implemented
- [ ] Bundle < 350 kB
- [ ] No warnings
- [ ] All tests pass

---

## Post-Refactoring

### Final Verification
1. Run full test suite
2. Build production version
3. Run lint/type checks
4. Verify metrics
5. Document changes

### Documentation Updates
- Update ARCHITECTURE.md
- Update contributing guidelines
- Create refactoring summary

### Knowledge Transfer
- Document new patterns
- Share best practices
- Update developer docs

---

**Generated:** February 13, 2026
**Dispatched Agents:** 5
**Total Estimated Time:** 7-8 hours
**Expected Completion:** Within 1 business day

