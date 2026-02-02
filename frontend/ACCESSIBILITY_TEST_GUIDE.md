# Accessibility Testing Guide

## Overview

This guide covers how to run accessibility tests for the LSC Library Frontend, including unit tests using jest-axe, and how to prepare for end-to-end accessibility testing.

## Quick Start

```bash
# Run jest-axe accessibility tests for public pages
npm run test:a11y

# Run specific test file
npm run test:a11y -- --reporter=verbose

# Watch mode for development
npm run test:a11y -- --watch
```

## Test Files

- **Unit Accessibility Tests**: `/src/__tests__/pages/public-pages-accessibility.test.tsx`
- **Accessibility Utilities**: `/src/__tests__/utils/accessibility.ts`

## Part 1: Unit Accessibility Tests (jest-axe)

### What Gets Tested

The test suite (`public-pages-accessibility.test.tsx`) performs comprehensive accessibility checks on 21+ public-facing pages, verifying WCAG 2.1 AA compliance:

- **Color Contrast**: Ensures text has sufficient contrast against backgrounds
- **Keyboard Navigation**: Verifies all interactive elements are keyboard accessible
- **Screen Reader Compatibility**: Tests ARIA labels, roles, and semantic HTML
- **Semantic HTML**: Validates proper use of heading hierarchy and landmark regions
- **ARIA Attributes**: Checks for proper ARIA descriptions and live regions

### Pages Tested

#### Main Navigation Pages
- HomePage
- CatalogPage
- EventsPage
- ReadingProgramsPage
- ReleaseRadarPage

#### Resource Pages
- DigitalResourcesPage
- AIToolsPage
- BusinessResourcesPage
- LegalResourcesPage
- CommunityResourcesPage
- TechSupportPage
- MakerspacePage

#### Information Pages
- AboutUsPage
- OurStoryPage
- AccessibilityPage
- ContactPage
- PrivacyPage
- StrategicPlanPage

#### Learning Pages
- LearnPage
- LearnCatalogPage
- LearningPathsPage
- LabsPage

#### Error Pages
- NotFoundPage

#### Auth Pages
- LoginPage
- RegisterPage
- ForgotPasswordPage
- ResetPasswordPage
- VerifyEmailPage

### Running Tests

```bash
# Run all accessibility tests
npm run test:a11y

# Run with verbose output
npm run test:a11y -- --reporter=verbose

# Run specific test file
npm run test:a11y -- src/__tests__/pages/public-pages-accessibility.test.tsx

# Watch mode (re-runs on file changes)
npm run test:a11y -- --watch

# Show coverage
npm run test:a11y -- --coverage
```

### Expected Results

**Current Baseline (as of implementation):**
- Tests: 36 total
- Passing: 30
- Failing: 6
- Errors: 1
- Duration: ~22 seconds

**Failing Tests (Known Issues):**
1. EventsPage - Data binding issue with calendar view
2. LearnPage - Course data structure incompatibility
3. LearnCatalogPage - Course filtering logic expects array
4. LabsPage - Related component data issue
5. LearningPathsPage - Undefined data in path list component
6. Contact Form - Various form components need accessibility improvements

**Note**: These tests are integration tests that render full page components. Some failures are due to components expecting specific data structures or application state that needs to be mocked more accurately.

### Test Output Interpretation

```
Test Files  1 failed (1)
      Tests  6 failed | 30 passed (36)
     Errors  1 error
```

- **Failed**: Tests where accessibility violations were found
- **Passed**: Pages with no WCAG 2.1 AA violations detected
- **Errors**: Runtime errors during test execution

### Accessibility Violations

When tests fail, violations are reported with:
- **Impact Level**: Critical, Serious, Moderate, Minor
- **Affected Elements**: CSS selectors for problem elements
- **Recommended Fix**: WCAG guidance for resolution

Example:
```
color-contrast: Elements must have sufficient color contrast
  - Impact: Critical
  - Element: .button-primary
  - Fix: Increase contrast ratio to 4.5:1 for text
```

## Part 2: Accessibility Test Utilities

### testAccessibility Function

```typescript
import { testAccessibility } from '../utils/accessibility'

it('should be accessible', async () => {
  const { container } = render(<MyComponent />)
  await testAccessibility(container)
})
```

### getAccessibilityResults Function

Returns detailed results for debugging:

```typescript
import { getAccessibilityResults } from '../utils/accessibility'

const results = await getAccessibilityResults(container)
// results.violations - Array of accessibility issues
// results.passes - Tests that passed
// results.incomplete - Rules that need manual verification
```

### Accessibility Patterns

Utility patterns for manual accessibility checks:

```typescript
import { a11yPatterns } from '../utils/accessibility'

// Check keyboard accessibility
a11yPatterns.hasKeyboardAccess(element)

// Check for accessible names
a11yPatterns.hasAccessibleName(element)

// Check dialog accessibility
a11yPatterns.isAccessibleDialog(element)
```

## Part 3: API Mocks

The test suite includes comprehensive mocks for all API services:

### Mocked Services

1. **auth-api**: `getMe`, `login`, `register`, `logout`, `updateMe`, `refreshAccessToken`
2. **events-api**: `getEvents`, `getEventTags`, `getRelatedEvents`, `registerForEvent`, `submitEventReview`, etc.
3. **reading-programs-api**: `getReadingPrograms`, `getMyRegistrations`, `registerForProgram`
4. **community-api**: `getStaffBios`, `getLatestErnieSighting`, `getCurrentCookie`
5. **catalog-api**: `searchCatalog`, `getCatalogItem`
6. **makerspace-api**: `getResources`, `getCertificationTypes`, `getMyJobs`, etc.

### Mock Data Structure

```typescript
// Events API returns both 'items' and 'data' for compatibility
{
  data: [],        // Array of Event objects
  items: [],       // Same as data
  total: 0,
  page: 1,
  per_page: 20
}

// Other APIs return arrays or simple objects
[]  // Most endpoints return empty arrays for safety
{}  // Result objects with minimal required fields
```

### Adding New Mocks

If you add new API calls to tested pages:

```typescript
vi.mock("../../services/your-service-api", () => ({
  yourFunction: vi.fn().mockResolvedValue(expectedReturnValue),
}))
```

## Part 4: E2E Accessibility Testing (Playwright)

### Setup

```bash
# Install Playwright browsers
npx playwright install

# Install Playwright test dependencies
npm install --save-dev @axe-core/playwright
```

### Running E2E Tests

```bash
# Run all e2e tests
npx playwright test

# Run with headed browser (see tests run)
npx playwright test --headed

# Run specific test file
npx playwright test e2e/public-pages.spec.ts

# Debug mode
npx playwright test --debug

# Generate report
npx playwright test --reporter=html
open playwright-report/index.html
```

### Example E2E Accessibility Test

```typescript
import { injectAxe, checkA11y } from 'axe-playwright'

test('HomePage is accessible', async ({ page }) => {
  await page.goto('/')

  // Inject axe-core
  await injectAxe(page)

  // Check accessibility
  await checkA11y(page, null, {
    detailedReport: true,
    detailedReportOptions: { html: true }
  })
})
```

## Part 5: Lighthouse Audits

### Browser DevTools

1. Open Chrome DevTools (F12)
2. Go to "Lighthouse" tab
3. Select "Accessibility" category
4. Click "Analyze page load"

### CLI Lighthouse

```bash
# Global install
npm install -g lighthouse

# Run audit
lighthouse https://your-domain.com --only-categories=accessibility

# Save report
lighthouse https://your-domain.com --output=json > report.json
```

## WCAG 2.1 AA Compliance Checklist

### Perceivable
- [ ] Images have alt text
- [ ] Videos have captions and transcripts
- [ ] Text has sufficient color contrast (4.5:1 for normal text)
- [ ] No reliance on color alone to convey information

### Operable
- [ ] All interactive elements are keyboard accessible
- [ ] Keyboard focus is visible
- [ ] No keyboard traps
- [ ] Users have enough time to read and use content
- [ ] Seizure-prone animations avoided

### Understandable
- [ ] Page purpose is clear
- [ ] Links and button text is descriptive
- [ ] Form labels are associated with inputs
- [ ] Instructions are clear
- [ ] Pages are consistent

### Robust
- [ ] HTML is valid
- [ ] ARIA attributes are correctly used
- [ ] Semantic HTML is used appropriately
- [ ] Compatible with assistive technologies

## Interpreting Test Results

### Pass
Page has no accessibility violations detected by axe-core at AA level.

```
HomePage should have no accessibility violations ✓ PASS
```

### Fail
Page has one or more accessibility violations.

```
EventsPage should have no accessibility violations ✗ FAIL
  - color-contrast: Element has insufficient color contrast
  - aria-label: Required aria-label missing
```

### Incomplete
Violation requires manual verification (e.g., screen reader testing).

```
- link-name: Check link text is descriptive
  - Manual verification needed
```

## Manual Testing Requirements

The following cannot be automated and require manual testing:

1. **Screen Reader Compatibility**
   - Test with NVDA (Windows), JAWS, VoiceOver (Mac)
   - Verify announcements, labels, and landmarks are announced correctly

2. **Keyboard Navigation**
   - Navigate using Tab, Shift+Tab, Enter, Escape
   - Verify focus order is logical
   - Verify all interactive elements are reachable

3. **Touch & Mobile**
   - Test on actual mobile devices
   - Verify touch targets are at least 44x44px
   - Verify gestures have keyboard alternatives

4. **Color Blindness**
   - Use color blindness simulator tools
   - Verify information isn't conveyed by color alone

## Improving Test Coverage

### Add New Pages

1. Import the page component
2. Add test in appropriate `describe` block:

```typescript
it("NewPage should have no accessibility violations", async () => {
  const { container } = renderPage(NewPage, "/new-path")
  await waitFor(() => {
    expect(container.querySelector("main, [role='main'], h1")).toBeInTheDocument()
  }, { timeout: 3000 })
  await testAccessibility(container)
})
```

### Add New API Mocks

If a page uses new API functions:

```typescript
// In vi.mock for api service
yourNewFunction: vi.fn().mockResolvedValue(expectedData)
```

### Debug Failing Tests

```typescript
// Get detailed results instead of just pass/fail
const results = await getAccessibilityResults(container)
console.log('Violations:', results.violations)
console.log('Passes:', results.passes)
console.log('Incomplete:', results.incomplete)
```

## Performance

- Full test suite: ~22 seconds
- Single test: ~1-3 seconds
- Fastest tests: Home page variations
- Slowest tests: Pages with complex state management

## Troubleshooting

### Tests fail with "Cannot read properties of undefined"

**Cause**: Missing API mock or incorrect mock return value

**Solution**: Check that the page's API function is mocked with correct structure

### Tests timeout waiting for elements

**Cause**: Page components not rendering due to missing providers

**Solution**: Ensure `renderPage` includes all required Context Providers

### Mock not being used

**Cause**: Import path mismatch

**Solution**: Verify `vi.mock()` path matches exact import path in page component

### Accessibility violations in layout

**Cause**: Shared layout components aren't mocked

**Solution**: Add mocks for any components used across multiple pages

## Resources

- [WCAG 2.1 Specification](https://www.w3.org/WAI/WCAG21/quickref/)
- [axe-core Rules](https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md)
- [jest-axe Documentation](https://github.com/nickcolley/jest-axe)
- [Playwright Documentation](https://playwright.dev/)
- [WebAIM Resources](https://webaim.org/)

## CI/CD Integration

### GitHub Actions Example

```yaml
- name: Run Accessibility Tests
  run: npm run test:a11y

- name: Upload Coverage
  uses: codecov/codecov-action@v3
  with:
    files: ./coverage/coverage-final.json
```

### Pre-commit Hook

Add to `.husky/pre-commit`:

```bash
npm run test:a11y -- --changedFilesOnly
```

## Maintenance

### Regular Updates

- Monthly: Update axe-core: `npm update axe-core`
- Quarterly: Review WCAG guideline updates
- Per-sprint: Add tests for new pages and components

### Monitoring

Track metrics over time:
- Number of violations by severity
- Pass/fail ratio
- Average fix time
- Most common violation types

