# Phase 6: Integration Tests & Quality Assurance Plan

**Status**: IN PROGRESS
**Date**: February 3, 2026
**Effort**: 20-30 hours
**Timeline**: 2-3 weeks

---

## Overview

Phase 6 focuses on comprehensive testing of all Phase 2-4 components and preparing for production deployment. This phase ensures code quality, accessibility compliance, performance standards, and user experience are all verified.

---

## Testing Framework Setup

### Current Configuration
- **Unit Testing**: Vitest with jsdom environment
- **E2E Testing**: Playwright
- **Setup Files**: `src/__tests__/setup.ts`
- **Test Scripts**:
  - `npm run test` - Run all tests
  - `npm run test:coverage` - Generate coverage report
  - `npm run test:e2e` - Run E2E tests
  - `npm run test:e2e:ui` - Interactive E2E test UI

---

## Components to Test (From Phases 2-4)

### Phase 2-4 Components (943 lines total)

#### Staff Operations Components
1. **StaffOperationsStatistics.tsx** (265 lines)
   - Dashboard statistics display
   - Auto-refresh functionality
   - Error handling and fallbacks
   - Dark mode support

2. **AtRiskPatronsPanel.tsx** (328 lines)
   - Patron list filtering
   - Bulk selection (single, multi, select-all)
   - Bulk operations (send notices, waive fines)
   - Confirmation dialogs
   - Toast notifications

#### Event Management Components
3. **EventCard.tsx**
   - Event display
   - Interaction handling

4. **RecommendedEventsSection.tsx**
   - Event recommendations
   - Filtering and sorting

5. **MyEventsSection.tsx**
   - Patron event management
   - Event registration

6. **SavedEventsSection.tsx**
   - Saved events display

7. **EventPreferencesModal.tsx**
   - Event preference configuration

#### Content Moderation Components
8. **ReviewResponseModal.tsx**
   - Review response handling
   - Text validation
   - Submission

9. **ReviewModerationPanel.tsx**
   - Review display
   - Moderation actions

10. **ContentFlaggingPanel.tsx**
    - Flag content display
    - Moderation workflows

#### Additional Staff Components
11. **BulkPatronOperations.tsx** (21KB)
12. **BulkItemOperations.tsx** (25KB)
13. **BulkOperationsPanel.tsx** (23KB)
14. **SendNotificationModal.tsx** (12KB)
15. **QuickCheckoutModal.tsx** (8KB)
16. **PatronQuickActionsMenu.tsx** (8KB)
17. **KeyboardShortcutsHelpModal.tsx** (4KB)
18. **StaffFeatureFlagsModal.tsx** (9KB)
19. **StaffFeatureFlagsPage.tsx** (13KB)

---

## Test Coverage Strategy

### Unit Tests (Per Component)

#### 1. StaffOperationsStatistics.tsx
```typescript
describe('StaffOperationsStatistics', () => {
  // Rendering tests
  test('renders without crashing')
  test('displays all stat cards')
  test('shows loading spinner while fetching')
  test('displays error state on fetch failure')

  // Data fetching tests
  test('fetches data on mount')
  test('fetches data on manual refresh')
  test('respects autoRefresh prop')
  test('respects refreshInterval prop')

  // Error handling tests
  test('handles API errors gracefully')
  test('displays fallback data on error')
  test('shows toast notification on error')

  // User interaction tests
  test('calls onRefresh callback when data refreshes')
  test('manual refresh button works')
  test('refresh button disabled while loading')

  // Styling tests
  test('applies correct colors to cards')
  test('dark mode styles applied correctly')

  // Data display tests
  test('formats large numbers with commas')
  test('displays trend indicators correctly')
  test('shows last refresh timestamp')
})
```

#### 2. AtRiskPatronsPanel.tsx
```typescript
describe('AtRiskPatronsPanel', () => {
  // Rendering tests
  test('renders patron list')
  test('displays risk level indicators')
  test('shows patron information cards')

  // Filtering tests
  test('filters patrons by risk level')
  test('displays correct count for each risk level')
  test('applies filter styling')

  // Selection tests
  test('select individual patron')
  test('deselect individual patron')
  test('select all patrons')
  test('deselect all patrons')
  test('shows selected count in toolbar')

  // Bulk operations tests
  test('send notices to selected patrons')
  test('waive fines for selected patrons')
  test('waive fines confirmation dialog')
  test('disables bulk actions when none selected')

  // API tests
  test('makes POST request to send notices endpoint')
  test('makes POST request to waive fines endpoint')
  test('handles API errors gracefully')
  test('displays operation results')

  // Toast notification tests
  test('shows success toast on bulk operation')
  test('shows error toast on API failure')
  test('includes success/failure counts in toast')

  // Accessibility tests
  test('checkboxes have aria-labels')
  test('buttons are keyboard accessible')
  test('risk indicators have semantic meaning')
})
```

#### 3. EventCard.tsx
```typescript
describe('EventCard', () => {
  test('displays event details')
  test('shows event date and time')
  test('displays event description')
  test('renders action buttons')
  test('handles click events')
  test('shows event image')
  test('applies dark mode styles')
})
```

#### 4. ReviewResponseModal.tsx
```typescript
describe('ReviewResponseModal', () => {
  test('renders response form')
  test('validates text input')
  test('enforces character limit')
  test('enables submit only when valid')
  test('submits response to API')
  test('handles API errors')
  test('closes modal after submission')
  test('accessible form controls')
})
```

### Integration Tests

#### API Connectivity
```typescript
describe('API Integration', () => {
  // Staff operations
  test('StaffOperationsStatistics fetches from /api/v1/staff/statistics/dashboard')
  test('AtRiskPatronsPanel fetches from /api/v1/reports/at-risk-patrons')
  test('AtRiskPatronsPanel sends notices to /api/v1/patrons/bulk/send-notice')
  test('AtRiskPatronsPanel waives fines at /api/v1/fines/bulk/waive')

  // Events
  test('EventCard fetches event details')
  test('Event components handle registration API')

  // Reviews and moderation
  test('ReviewResponseModal submits to review API')
  test('Moderation panel fetches flagged content')

  // Error handling
  test('All components handle 404 responses')
  test('All components handle 500 responses')
  test('All components handle network timeouts')
  test('All components handle malformed JSON')
})
```

#### Bulk Operations Workflows
```typescript
describe('Bulk Operations Workflows', () => {
  test('Select multiple patrons -> Send notices -> Verify results')
  test('Select multiple patrons -> Waive fines -> Verify confirmation -> Verify results')
  test('Bulk operation error handling')
  test('Partial success handling (some fail, some succeed)')
})
```

#### Event Management Workflows
```typescript
describe('Event Workflows', () => {
  test('Browse events -> View details -> Register')
  test('Filter events by preferences')
  test('Save events to list')
  test('Receive event recommendations')
})
```

### E2E Tests (Playwright)

#### User Workflows

1. **Staff Dashboard Workflow**
   ```typescript
   test('Staff views dashboard, sees statistics, refreshes data, checks at-risk patrons')
   ```

2. **Bulk Operations Workflow**
   ```typescript
   test('Staff selects multiple at-risk patrons -> Sends notices -> Verifies confirmation')
   ```

3. **Event Management Workflow**
   ```typescript
   test('Patron browsing events -> Filters by preferences -> Registers -> Receives confirmation')
   ```

4. **Review Response Workflow**
   ```typescript
   test('Staff views review -> Writes response -> Submits -> Sees confirmation')
   ```

5. **Content Moderation Workflow**
   ```typescript
   test('Moderator views flagged content -> Takes action -> Verifies resolution')
   ```

---

## Accessibility Testing

### WCAG AA Compliance Checks

#### 1. All Components Must Have
- [ ] Semantic HTML elements (buttons, forms, nav)
- [ ] Proper heading hierarchy
- [ ] ARIA labels for interactive elements
- [ ] ARIA live regions for dynamic content
- [ ] Color contrast ratio ≥ 4.5:1 for text
- [ ] Focus visible on all interactive elements
- [ ] Keyboard navigation support

#### 2. Specific Tests
```typescript
describe('Accessibility - WCAG AA', () => {
  test('Color contrast meets minimum standards')
  test('All images have alt text')
  test('Form labels associated with inputs')
  test('Error messages linked to form fields')
  test('Modal has focus trap')
  test('Dialogs can be closed with Escape key')
  test('Buttons have aria-labels if needed')
  test('Live regions announce updates')
  test('Skip links work for navigation')
  test('Focus order logical')
})
```

#### 3. Automated Accessibility Testing
Using `jest-axe` or `playwright/expect`:
```typescript
import { injectAxe, checkA11y } from 'axe-playwright'

test('StaffOperationsStatistics has no accessibility violations', async ({ page }) => {
  await injectAxe(page)
  await checkA11y(page, null, {
    detailedReport: true,
    detailedReportOptions: { html: true }
  })
})
```

---

## Performance Testing

### Component Performance

#### Metrics to Monitor
- Render time (target: <100ms)
- Re-render on props change (target: <50ms)
- Component mount time (target: <200ms)
- Memory usage during lifecycle

#### Tests
```typescript
describe('Performance', () => {
  test('StaffOperationsStatistics renders in <100ms', () => {
    const startTime = performance.now()
    render(<StaffOperationsStatistics />)
    const renderTime = performance.now() - startTime
    expect(renderTime).toBeLessThan(100)
  })

  test('AtRiskPatronsPanel filtering re-renders in <50ms')
  test('Bulk selection on 1000 items completes in <200ms')
})
```

### API Response Performance
```typescript
describe('API Performance', () => {
  test('Staff statistics endpoint returns in <500ms')
  test('At-risk patrons endpoint returns in <500ms')
  test('Bulk operation endpoints return in <1000ms')
})
```

---

## Dark Mode Testing

### Visual Testing
```typescript
describe('Dark Mode Support', () => {
  test('All components render in dark mode')
  test('Text is readable in dark mode (contrast ≥ 4.5:1)')
  test('Colors are appropriate for dark theme')
  test('Gradients work in dark mode')
  test('Borders visible in dark mode')

  // Per component
  test('StaffOperationsStatistics dark mode')
  test('AtRiskPatronsPanel dark mode')
  test('EventCard dark mode')
  test('All modals dark mode')
})
```

---

## Responsive Design Testing

### Breakpoints
```typescript
describe('Responsive Design', () => {
  const breakpoints = {
    mobile: 375,
    tablet: 768,
    desktop: 1024,
    wide: 1440,
  }

  Object.entries(breakpoints).forEach(([name, width]) => {
    describe(`${name} (${width}px)`, () => {
      test('StaffOperationsStatistics layouts correctly')
      test('PatronListPanel displays properly')
      test('Modals are usable')
      test('No horizontal scroll')
    })
  })
})
```

---

## Error Handling Testing

### Scenarios
```typescript
describe('Error Handling', () => {
  test('404 errors handled gracefully')
  test('500 errors handled gracefully')
  test('Network timeout handled gracefully')
  test('Malformed API response handled')
  test('Missing required props handled')
  test('Invalid data types handled')
  test('User-friendly error messages displayed')
  test('Error recovery actions available')
})
```

---

## Test File Structure

```
frontend/src/__tests__/
├── setup.ts                              # Test configuration
├── mocks/
│   ├── api.ts                           # MSW mock handlers
│   ├── data.ts                          # Mock data
│   └── handlers.ts                      # API response handlers
├── utils/
│   ├── test-utils.tsx                   # Custom render functions
│   ├── accessibility.ts                 # A11y testing utilities
│   └── performance.ts                   # Performance testing utilities
├── components/
│   ├── staff/
│   │   ├── StaffOperationsStatistics.test.tsx
│   │   ├── AtRiskPatronsPanel.test.tsx
│   │   ├── BulkPatronOperations.test.tsx
│   │   ├── BulkItemOperations.test.tsx
│   │   ├── SendNotificationModal.test.tsx
│   │   └── __snapshots__/
│   ├── events/
│   │   ├── EventCard.test.tsx
│   │   ├── RecommendedEventsSection.test.tsx
│   │   ├── MyEventsSection.test.tsx
│   │   └── EventPreferencesModal.test.tsx
│   ├── content/
│   │   ├── ReviewResponseModal.test.tsx
│   │   ├── ReviewModerationPanel.test.tsx
│   │   └── ContentFlaggingPanel.test.tsx
│   └── modals/
│       ├── QuickCheckoutModal.test.tsx
│       ├── StaffFeatureFlagsModal.test.tsx
│       └── KeyboardShortcutsHelpModal.test.tsx
├── integration/
│   ├── api-connectivity.test.ts
│   ├── bulk-operations.test.tsx
│   ├── event-workflows.test.tsx
│   └── moderation-workflows.test.tsx
├── e2e/
│   ├── staff-dashboard.spec.ts
│   ├── bulk-operations.spec.ts
│   ├── event-management.spec.ts
│   ├── review-moderation.spec.ts
│   └── accessibility.spec.ts
└── accessibility/
    ├── wcag-compliance.test.ts
    └── contrast-checker.test.ts
```

---

## Test Dependencies

### Already Installed
- `vitest` - Unit/Integration testing
- `@testing-library/react` - Component testing
- `@testing-library/jest-dom` - DOM matchers
- `@playwright/test` - E2E testing

### To Install
```bash
npm install --save-dev \
  @testing-library/user-event \
  @testing-library/dom \
  msw \
  @axe-core/react \
  jest-axe \
  axe-playwright \
  @playwright/test
```

---

## Test Execution Plan

### Week 1: Setup & Unit Tests (50-60 hours)
- [ ] Configure test utilities and mock setup
- [ ] Create MSW mock handlers for all APIs
- [ ] Write unit tests for 5 core components
- [ ] Achieve 80%+ code coverage on tested components
- [ ] Set up CI/CD integration test running

### Week 2: Integration & E2E Tests (30-40 hours)
- [ ] Create integration tests for API connectivity
- [ ] Write E2E tests for critical user workflows
- [ ] Test all bulk operations workflows
- [ ] Verify event management workflows
- [ ] Test review and moderation workflows

### Week 3: Accessibility & Performance (20-30 hours)
- [ ] Run automated accessibility checks
- [ ] Manual WCAG AA compliance review
- [ ] Performance benchmarking
- [ ] Dark mode validation
- [ ] Responsive design testing

### Final: Review & Cleanup (10-15 hours)
- [ ] Fix failing tests
- [ ] Improve coverage to 85%+
- [ ] Clean up test code
- [ ] Create test documentation
- [ ] Generate coverage reports

---

## Coverage Targets

| Metric | Target | Current |
|--------|--------|---------|
| Line Coverage | 85% | TBD |
| Branch Coverage | 80% | TBD |
| Function Coverage | 85% | TBD |
| Statement Coverage | 85% | TBD |

---

## Continuous Integration

### GitHub Actions Workflow
```yaml
name: Tests

on: [push, pull_request]

jobs:
  unit-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npm run test -- --coverage
      - uses: codecov/codecov-action@v3

  e2e-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npx playwright install
      - run: npm run build
      - run: npm run test:e2e

  accessibility:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npm run test -- --grep 'Accessibility'
```

---

## Known Issues & Workarounds

### Issue 1: Mock API Data vs Real API
**Solution**: Use MSW (Mock Service Worker) to intercept API calls during tests

### Issue 2: Flaky E2E Tests
**Solution**: Use explicit waits, avoid `sleep()`, use Playwright's built-in waiting

### Issue 3: Dark Mode Testing
**Solution**: Use CSS media query overrides in test setup

### Issue 4: Accessibility Testing
**Solution**: Combine automated (axe) with manual review

---

## Success Criteria

### Unit Tests
- ✅ All Phase 2-4 components have unit tests
- ✅ 85%+ code coverage
- ✅ All critical paths tested
- ✅ Error scenarios covered

### Integration Tests
- ✅ All API endpoints tested
- ✅ Bulk operations workflows verified
- ✅ Error handling tested
- ✅ Data flow verified

### E2E Tests
- ✅ 5+ critical user workflows tested
- ✅ All major user paths covered
- ✅ Login/logout workflows tested
- ✅ Moderation workflows tested

### Accessibility
- ✅ WCAG AA compliance verified
- ✅ No axe violations
- ✅ Keyboard navigation works
- ✅ Screen reader compatible

### Performance
- ✅ Components render in <100ms
- ✅ API responses in <500ms
- ✅ No memory leaks
- ✅ Dark mode fully supported

---

## Deliverables

### Code
- [ ] Test files for all Phase 2-4 components
- [ ] Integration test suite
- [ ] E2E test suite
- [ ] Accessibility test suite
- [ ] Performance benchmark suite

### Documentation
- [ ] Test coverage report
- [ ] Test execution guide
- [ ] Debugging guide for failing tests
- [ ] CI/CD setup documentation

### Metrics
- [ ] Code coverage report (HTML)
- [ ] Test results summary
- [ ] Performance benchmarks
- [ ] Accessibility audit report

---

## Sign-Off Criteria

Phase 6 is complete when:
1. ✅ 85%+ code coverage achieved
2. ✅ All critical workflows E2E tested
3. ✅ WCAG AA compliance verified
4. ✅ No critical performance issues
5. ✅ Dark mode fully tested
6. ✅ Responsive design verified
7. ✅ CI/CD integration working
8. ✅ Documentation complete

---

**Next Steps**: Begin creating test utilities and mock setup
