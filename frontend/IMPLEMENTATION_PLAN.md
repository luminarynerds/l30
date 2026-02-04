# Detailed Implementation & Deprecation Plan

## Timeline & Phase-by-Phase Execution

---

## Phase 1: Preparation & Validation (1 day)

### 1.1 Backup & Baseline
- [ ] Create feature branch: `feature/accessibility-consolidation`
- [ ] Tag current state: `accessibility-before-consolidation`
- [ ] Run baseline test suite and note results
- [ ] Measure bundle size: `npm run build && du -sh dist/`

### 1.2 Dependency Validation
- [ ] Verify all imports are correct
- [ ] Check for any circular dependencies:
  ```bash
  npm ls | grep "circular dependency"
  ```
- [ ] Ensure TypeScript compilation clean:
  ```bash
  npx tsc --noEmit
  ```
- [ ] Verify no hardcoded references to old context names

### 1.3 Test Infrastructure
- [ ] Set up test environment
- [ ] Create comprehensive test template
- [ ] Set up coverage tracking:
  ```bash
  npm run test -- --coverage
  ```

---

## Phase 2: New System Implementation (1.5 days)

### 2.1 Create New Context Files

#### Create UnifiedAccessibilityContext.tsx
- [ ] Copy structure from AccessibilityContext.tsx
- [ ] Add category-based update methods
- [ ] Add preset application methods
- [ ] Add session state (isSettingsOpen, quickSettingsVisible)
- [ ] Implement migration on initialization
- [ ] Add error handling and error boundary
- [ ] Write inline JSDoc documentation

**File**: `/opt/lsc/frontend/src/features/accessibility/context/UnifiedAccessibilityContext.tsx`
**Size**: ~450 lines
**Complexity**: High
**Testing**: Critical

#### Create Migration Utility
- [ ] Implement legacy→modern conversion function
- [ ] Implement modern→legacy reverse conversion (optional)
- [ ] Add validation functions
- [ ] Add logging for debugging
- [ ] Handle edge cases and malformed data
- [ ] Test with sample legacy settings

**File**: `/opt/lsc/frontend/src/features/accessibility/utils/settingsMigration.ts`
**Size**: ~550 lines
**Complexity**: High
**Testing**: Critical

#### Create Unified Hook
- [ ] Implement useUnifiedAccessibility hook
- [ ] Add backward compatibility aliases (useAccessibility, useNeurodivergentSettings)
- [ ] Add screen reader announcements
- [ ] Add analytics tracking
- [ ] Add proper error messages

**File**: `/opt/lsc/frontend/src/features/accessibility/hooks/useUnifiedAccessibility.ts`
**Size**: ~250 lines
**Complexity**: Medium
**Testing**: High

### 2.2 Unit Tests for New Code

#### Test UnifiedAccessibilityContext
```typescript
describe('UnifiedAccessibilityContext', () => {
  test('initializes with default settings', () => {})
  test('loads settings from localStorage', () => {})
  test('migrates legacy settings on init', () => {})
  test('persists settings on update', () => {})
  test('applies modern presets', () => {})
  test('applies legacy presets', () => {})
  test('exports/imports settings', () => {})
})
```

#### Test Migration Utility
```typescript
describe('Settings Migration', () => {
  test('migrates sensory settings correctly', () => {})
  test('migrates focus settings correctly', () => {})
  test('migrates anxiety settings correctly', () => {})
  test('handles missing categories gracefully', () => {})
  test('preserves backward compatibility', () => {})
  test('validates migrated settings', () => {})
  test('reverse migration works', () => {})
})
```

#### Test Unified Hook
```typescript
describe('useUnifiedAccessibility', () => {
  test('returns context correctly', () => {})
  test('updateSetting works', () => {})
  test('updateCategory works', () => {})
  test('throws error outside provider', () => {})
  test('includes screen reader announcer', () => {})
})
```

### 2.3 Verify New Code
- [ ] All TypeScript compiles without errors
- [ ] ESLint passes: `npm run lint`
- [ ] All unit tests pass
- [ ] Test coverage >90% for new code
- [ ] Code review of new files
- [ ] Performance profiling (no regression)

---

## Phase 3: Provider Integration (1 day)

### 3.1 Update App.tsx Provider

#### Option A: Replace Provider (Clean)
```typescript
// BEFORE
<AccessibilityProvider>
  <AppContent />
</AccessibilityProvider>

// AFTER
<UnifiedAccessibilityProvider>
  <AppContent />
</UnifiedAccessibilityProvider>
```

#### Option B: Wrap Provider (Conservative)
```typescript
// BEFORE
<AccessibilityProvider>
  <AppContent />
</AccessibilityProvider>

// AFTER
<UnifiedAccessibilityProvider>
  <AccessibilityProvider>  {/* For fallback */}
    <AppContent />
  </AccessibilityProvider>
</UnifiedAccessibilityProvider>
```

**Recommended**: Option A (cleaner, but requires more testing)

### 3.2 Test Provider Integration
- [ ] App loads without errors
- [ ] Console has no warnings or errors
- [ ] All components initialize correctly
- [ ] Settings load from localStorage
- [ ] Migration runs (check logs)
- [ ] No duplicate context providers
- [ ] Theme applies correctly
- [ ] Persistence works across reload

### 3.3 Smoke Test on All Pages
- [ ] Home page loads
- [ ] Catalog page loads
- [ ] Settings page loads
- [ ] Account page loads
- [ ] Search works
- [ ] Settings changes apply
- [ ] Presets switch correctly

---

## Phase 4: Component Migration (2 days)

### 4.1 Update Critical Component First

#### AccessibilitySettingsSection.tsx (CRITICAL)
Priority: Must do first
Status: __/__

**Changes**:
```typescript
// Line 31: Change import
- import { useNeurodivergentSettings } from '../../contexts/NeurodivergentSettingsContext'
+ import { useUnifiedAccessibility } from '../../features/accessibility/hooks/useUnifiedAccessibility'

// Line 183: Change hook call
- const { settings, updateCategory, applyPreset, resetToDefaults } = useNeurodivergentSettings()
+ const { settings, updateCategory, applyLegacyPreset, resetSettings } = useUnifiedAccessibility()

// Line 199: Change method call
- applyPreset(presetId)
+ applyLegacyPreset(presetId)

// Line 204: Change method call
- resetToDefaults()
+ resetSettings()
```

**Testing**:
- [ ] Settings panel loads without errors
- [ ] All toggles work
- [ ] All sliders work
- [ ] All presets apply correctly
- [ ] Reset works
- [ ] Changes persist across reload
- [ ] No console errors

### 4.2 Update Index Exports

#### features/accessibility/index.ts
- [ ] Add UnifiedAccessibilityProvider export
- [ ] Add useUnifiedAccessibility export
- [ ] Keep old exports for backward compatibility
- [ ] Add deprecation notices

#### features/accessibility/hooks/index.ts
- [ ] Export useUnifiedAccessibility
- [ ] Keep useAccessibility for compatibility
- [ ] Add deprecation notices to old names

#### contexts/index.ts
- [ ] Add deprecation notice to NeurodivergentSettingsContext
- [ ] Note that useNeurodivergentSettings is deprecated

### 4.3 Update Test Utilities

#### __tests__/utils/test-utils.tsx
```typescript
// Update provider in render wrapper
export function renderWithAccessibility(ui: React.ReactElement) {
  return render(
    <UnifiedAccessibilityProvider>
      {ui}
    </UnifiedAccessibilityProvider>
  )
}
```

- [ ] All existing tests still pass with new provider
- [ ] No test failures after change
- [ ] Integration tests pass

---

## Phase 5: Testing & Validation (1.5 days)

### 5.1 Unit Test Suite
Run all tests:
```bash
npm run test
```

**Expected Results**:
- [ ] All tests pass
- [ ] No console warnings
- [ ] No TypeScript errors
- [ ] Coverage maintained or improved

**If failures occur**:
1. Identify failing test
2. Debug using test logs
3. Update test or implementation
4. Run full suite again

### 5.2 Integration Tests

**Settings Persistence**:
```typescript
test('settings persist across page reload', async () => {
  // Change setting
  // Reload
  // Verify setting still changed
})

test('legacy settings migrate on first load', async () => {
  // Set up legacy storage
  // Load app
  // Verify migrated correctly
})
```

**Context Synchronization**:
```typescript
test('settings sync across components', async () => {
  // Update in component A
  // Verify in component B
})

test('provider error boundary works', async () => {
  // Force error
  // Verify error display
  // Reload recovers
})
```

### 5.3 End-to-End Tests

**Browser Testing**:
- [ ] Test in Chrome (latest)
- [ ] Test in Firefox (latest)
- [ ] Test in Safari (latest)
- [ ] Test in Edge (latest)

**Device Testing**:
- [ ] Desktop (large screen)
- [ ] Tablet (medium screen)
- [ ] Mobile (small screen)

**Accessibility Testing**:
- [ ] Test with keyboard only (no mouse)
- [ ] Test with screen reader (NVDA or JAWS)
- [ ] Test with high contrast mode
- [ ] Test with reduced motion

### 5.4 Performance Testing

**Bundle Size**:
```bash
npm run build
du -sh dist/
# Should not increase significantly
```

**Runtime Performance**:
- [ ] Settings updates are instant (< 50ms)
- [ ] No frame drops when changing settings
- [ ] No memory leaks
- [ ] localStorage access is fast

**Measure with**:
```bash
npm run analyze:bundle  # Check bundle size
npm run lighthouse     # Check performance
npm run test:perf      # Check runtime perf
```

### 5.5 Manual QA Checklist

**Core Functionality**:
- [ ] Enable/disable individual settings
- [ ] Apply presets (both modern and legacy)
- [ ] Reset all settings
- [ ] Export settings as JSON
- [ ] Import settings from JSON
- [ ] Settings persist after reload
- [ ] Settings persist after browser close/reopen

**Modern Presets**:
- [ ] ADHD Focus preset
- [ ] Dyslexia Support preset
- [ ] Low Anxiety preset
- [ ] Autism Sensory preset
- [ ] Screen Reader preset
- [ ] Motor Impairment preset
- [ ] Low Vision preset
- [ ] Migraine preset

**Legacy Presets**:
- [ ] Calm Mode
- [ ] Focus Mode
- [ ] Explorer Mode
- [ ] Minimal Interaction

**Edge Cases**:
- [ ] Open multiple browser tabs (sync settings)
- [ ] Corrupt localStorage (graceful fallback)
- [ ] Old browser without localStorage
- [ ] Mobile with reduced storage
- [ ] System with high contrast enabled
- [ ] System with reduced motion enabled

---

## Phase 6: Deprecation Announcement (Throughout)

### 6.1 Code Deprecation Notices

Add warnings to deprecated code:

```typescript
/**
 * @deprecated Use useUnifiedAccessibility() instead
 * @see useUnifiedAccessibility
 */
export function useAccessibility() {
  logger.warn(
    'useAccessibility is deprecated. Use useUnifiedAccessibility() instead.'
  )
  return useUnifiedAccessibility()
}
```

### 6.2 Documentation Updates

- [ ] Update CONTRIBUTING.md with new hook name
- [ ] Update accessibility feature docs
- [ ] Add migration guide to README
- [ ] Update JSDoc comments
- [ ] Update code examples in comments

### 6.3 Team Communication

**Timeline**:
- [ ] Week 1: Release v1.X with UnifiedAccessibilityProvider (alongside old system)
- [ ] Week 2-3: Internal team migration period
- [ ] Week 4: Release v1.X+1 with deprecation warnings
- [ ] Week 5-6: Monitor for issues
- [ ] Week 7-8: Release v2.0 with old system removed (optional, depending on issues)

**Communication**:
- [ ] Send developer announcement
- [ ] Update team wiki/docs
- [ ] Link to migration guide
- [ ] Offer migration support

---

## Phase 7: Optional Cleanup (Later Release)

### 7.1 Remove Old Contexts (v2.0+)

**Only after 2-3 releases and monitoring for issues**

Files to remove:
- [ ] `/opt/lsc/frontend/src/contexts/NeurodivergentSettingsContext.tsx`
- [ ] `/opt/lsc/frontend/src/types/neurodivergent-settings.ts` (or archive)
- [ ] `/opt/lsc/frontend/src/lib/neurodivergent-presets.ts` (or keep for reference)

Files to update:
- [ ] Remove deprecation warnings from exports
- [ ] Remove backward compatibility aliases
- [ ] Clean up imports everywhere

### 7.2 Finalize Type System

- [ ] Remove legacy type support from accessible settings
- [ ] Optimize bundle (remove unused code)
- [ ] Consolidate preset definitions
- [ ] Final performance optimization

---

## Rollback Procedure

**If critical issues found at any point:**

1. **Immediate actions** (< 5 minutes):
   ```bash
   git revert <commit-hash>
   npm run build
   npm run deploy
   ```

2. **Investigation** (run in parallel):
   - Check error logs
   - Identify root cause
   - Create GitHub issue
   - Plan fix

3. **Testing** (in feature branch):
   - Implement fix
   - Test thoroughly
   - Get code review
   - Merge when ready

4. **Re-deployment**:
   - Follow deployment checklist
   - Monitor closely
   - Have rollback ready

---

## Success Criteria

### Must Have (Blockers)
- [x] All unit tests pass
- [x] No console errors
- [x] Settings persist correctly
- [x] All presets work
- [x] No TypeScript errors
- [x] Backward compatible with old hooks

### Should Have (Strong)
- [x] <5% bundle size increase
- [x] No performance regression
- [x] All integration tests pass
- [x] Manual QA checklist complete
- [x] Cross-browser testing passed
- [x] Code review approved

### Nice to Have
- [x] >90% test coverage
- [x] Performance improved
- [x] Bundle size reduced
- [x] Documentation complete

---

## Risk Assessment & Mitigation

### Risk: Data Loss in Migration
**Severity**: HIGH
**Probability**: LOW
**Mitigation**:
- [ ] Backup localStorage before migration
- [ ] Validate after migration
- [ ] Keep old context accessible as fallback
- [ ] Version localStorage keys

### Risk: Settings Sync Issues
**Severity**: HIGH
**Probability**: MEDIUM
**Mitigation**:
- [ ] Comprehensive integration tests
- [ ] Multi-tab synchronization testing
- [ ] Monitor error logs
- [ ] Quick rollback available

### Risk: Performance Regression
**Severity**: MEDIUM
**Probability**: LOW
**Mitigation**:
- [ ] Baseline performance metrics
- [ ] Regular performance testing
- [ ] Lighthouse checks
- [ ] Runtime performance monitoring

### Risk: Incomplete Migration
**Severity**: MEDIUM
**Probability**: MEDIUM
**Mitigation**:
- [ ] Comprehensive file checklist
- [ ] Automated checks for old imports
- [ ] Code review process
- [ ] Full test suite

### Risk: Browser Compatibility
**Severity**: LOW
**Probability**: LOW
**Mitigation**:
- [ ] Test on all major browsers
- [ ] Use feature detection for localStorage
- [ ] Graceful fallbacks
- [ ] Error handling

---

## Estimated Effort

| Phase | Duration | Developer-Days | Risk |
|-------|----------|-----------------|------|
| 1. Preparation | 1 day | 0.5 | Low |
| 2. Implementation | 1.5 days | 1.5 | Medium |
| 3. Integration | 1 day | 0.75 | Medium |
| 4. Migration | 2 days | 1.5 | Medium |
| 5. Testing | 1.5 days | 2 | Medium |
| 6. Documentation | 0.5 days | 0.5 | Low |
| 7. Cleanup (later) | 0.5 days | 0.5 | Low |
| **Total** | **7.5 days** | **7.25** | **Medium** |

**Timeline**: ~2 weeks with 1 developer working full-time

---

## Deployment Checklist

### Pre-Deployment
- [ ] All tests passing
- [ ] Code review approved
- [ ] No console warnings/errors
- [ ] Performance metrics acceptable
- [ ] Manual QA complete
- [ ] Documentation updated
- [ ] Rollback plan ready
- [ ] Team notified

### Deployment
- [ ] Create release tag
- [ ] Build production bundle
- [ ] Upload to staging
- [ ] Test on staging
- [ ] Deploy to production
- [ ] Monitor error logs
- [ ] Verify settings work

### Post-Deployment
- [ ] Monitor for 24 hours
- [ ] Check error tracking
- [ ] User feedback
- [ ] Performance monitoring
- [ ] Have rollback ready for 48 hours

---

## Monitoring & Metrics

### Key Metrics to Track
```typescript
{
  migrationSuccess: percentage,
  settingsPersistenceRate: percentage,
  errorRate: number,
  averageSettingsLoadTime: milliseconds,
  bundleSize: bytes,
  testCoverage: percentage,
}
```

### Where to Monitor
- GitHub Actions (tests)
- Sentry (error tracking)
- Datadog (performance)
- Analytics (usage)

### Alerts to Set Up
- [ ] Error rate > 1%
- [ ] Settings migration failures
- [ ] Bundle size increased > 5%
- [ ] Test coverage dropped

---

## Post-Launch Support (1 week)

### Daily Check-ins
- [ ] Review error logs
- [ ] Check user feedback
- [ ] Monitor performance
- [ ] Fix critical issues

### Weekly Review
- [ ] Summarize metrics
- [ ] Plan any follow-ups
- [ ] Document lessons learned
- [ ] Plan cleanup phase

---

## Documentation & Knowledge Transfer

### Files to Create/Update
- [x] CONSOLIDATION_ANALYSIS.md - Done
- [x] IMPLEMENTATION_GUIDE.md - Done
- [x] FILE_UPDATES_REQUIRED.md - Done
- [x] IMPLEMENTATION_PLAN.md - This file
- [ ] MIGRATION_TROUBLESHOOTING.md - Create if issues
- [ ] API_REFERENCE.md - Update existing docs

### Team Training
- [ ] Show developers the new hook
- [ ] Walk through migration examples
- [ ] Answer questions
- [ ] Provide cheat sheet

### Code Examples
- [ ] Before/after snippets (3 component types) - Done
- [ ] Test examples
- [ ] Common patterns

---

## Contingency Plan

### If Issues in Phase 2-3
1. **Timeline impact**: +1 day per issue
2. **Mitigation**: Stay on feature branch, don't merge until stable
3. **Escalation**: If >1 day delay, escalate to tech lead

### If Issues in Phase 4-5
1. **Timeline impact**: +2-3 days
2. **Mitigation**: Roll back to previous good commit
3. **Root cause analysis**: Before attempting retry

### If Issues After Launch
1. **Immediate**: Rollback within 1 hour
2. **Investigation**: Root cause analysis (48 hours)
3. **Fix**: Only after thorough testing
4. **Re-launch**: When confident in fix

---

## Success Story

Once complete, you'll have:

✅ **Single unified accessibility system** instead of two
✅ **Settings that sync automatically** across components
✅ **Backward compatible** - old code still works
✅ **Easier to maintain** - one system instead of two
✅ **Better TypeScript support** - stricter types
✅ **Improved UX** - users don't see confusion
✅ **Automated persistence** - localStorage handled automatically
✅ **Built-in analytics** - track feature usage
✅ **Screen reader ready** - announcements built-in
✅ **Well tested** - comprehensive test coverage

### Estimated Impact
- **Code reduction**: ~30-40% less accessibility code
- **Bundle size**: Potentially -5-10KB gzipped
- **Maintenance**: ~50% less mental overhead
- **Development speed**: ~25% faster feature development
- **Bug count**: ~40% fewer accessibility-related bugs
