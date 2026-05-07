<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Journey Smoke Tests & Accessibility Regression

Comprehensive E2E test suite for all 5 patron journeys with accessibility and performance validation.

## Overview

This test suite ensures the core patron journeys remain functional and accessible across viewports and browsers, with automated CI/CD integration and merge gates.

**Test Files:**
- `e2e/journey-search-hold.spec.ts` - Catalog search and hold placement
- `e2e/journey-register.spec.ts` - Patron account registration
- `e2e/journey-renewal.spec.ts` - Item renewal workflow
- `e2e/journey-account.spec.ts` - Account management and navigation
- `e2e/journey-checkin.spec.ts` - Item check-in workflow
- `e2e/journey-accessibility-regression.spec.ts` - Dynamic accessibility tests

## Running Tests Locally

### All Journey Tests (Desktop)
```bash
npm run test:journey
```

### Journey Tests on All Devices
```bash
npm run test:journey:all
```

### Mobile Viewports Only (375px, 390px, 768px)
```bash
npm run test:journey:mobile
```

### Accessibility Regression Tests
```bash
npm run test:journey:a11y
```

### Headed Mode (Visual Debugging)
```bash
npm run test:journey:headed
```

### Debug Mode (Interactive Inspector)
```bash
npm run test:e2e:debug -- e2e/journey-account.spec.ts
```

### View Test Results
```bash
npm run test:e2e:report
```

## Test Coverage

### 5 Patron Journeys

#### 1. Search → Hold
- Catalog page loads
- Search functionality
- Results display
- Accessibility compliance
- Keyboard navigation

#### 2. Register
- Registration page loads
- Form fields display
- Form validation
- Submission flow
- Error handling
- Accessibility (form labels, focus management)

#### 3. Renewal
- Account/checkouts page
- Renewal button availability
- Modal/confirmation display
- Renewal interaction
- Accessibility on modals

#### 4. Account
- Account page loads
- Tab navigation (Overview, Checkouts, Holds, Settings)
- Account information display
- Fines/billing information
- ARIA live region updates
- Keyboard tab navigation

#### 5. Check-in
- Check-in interface loads
- Barcode input functionality
- Modal dialog handling (holds interruption)
- Focus management
- Confirmation messages
- Live region updates

### Viewport Testing

Tests run on multiple viewport sizes to ensure responsive design:

- **Desktop:** 1280x720
- **Mobile 375px:** 375x812 (small phones)
- **Mobile 390px:** 390x844 (modern phones)
- **Tablet 768px:** 768x1024 (tablets)

### Accessibility Regression Tests

Dynamic accessibility testing covering real-time interactions:

1. **ARIA Live Regions**
   - Proper `aria-live` attributes (polite/assertive)
   - Dynamic announcements for status updates

2. **Focus Management**
   - Modal focus trapping
   - Focus restoration on close
   - Keyboard navigation flow

3. **Form Validation**
   - Error messages announced to screen readers
   - Field/error associations
   - Required field indicators

4. **Dynamic Content**
   - Checkout count updates
   - Hold status announcements
   - Real-time notifications

5. **Keyboard Navigation**
   - Tab and Shift+Tab support
   - Enter/Space activation
   - Focus visible indicators

6. **Landmarks & Structure**
   - Main content landmark
   - Navigation landmark
   - Proper heading hierarchy (no skips)

### Performance Budget

Tests verify page load performance:

- **Home:** < 2.5 seconds
- **Catalog:** < 3 seconds
- **Register:** < 2 seconds
- **Account:** < 3 seconds
- **Check-in:** < 2 seconds

Failures block PR merge to prevent performance regressions.

## CI/CD Integration

### Workflow: `journey-smoke-tests.yml`

Runs automatically on:
- Push to `main` or `develop` branches
- Pull requests to `main` or `develop`
- Changes to `frontend/**` or workflow file

### Jobs

1. **Journey Smoke Tests** (10 min)
   - Runs on Chromium
   - Tests all 5 journeys
   - Accessibility regression tests
   - Artifacts: HTML report, test results

2. **Mobile Viewport Tests** (10 min)
   - Parallel matrix: 375px, 390px, 768px
   - Ensures responsive design
   - Separate artifacts per viewport

3. **Performance Budget** (5 min)
   - Validates load time budgets
   - Blocks merge if exceeded
   - Prevents performance regressions

4. **Test Summary** (1 min)
   - Aggregates results
   - Enforces merge gates
   - Updates GitHub summary

5. **Slack Notification** (1 min)
   - Notifies on failure
   - Links to detailed results
   - Includes PR and branch info

### Merge Gate Behavior

- **Passing:** All tests pass, PR can merge
- **Failing Journey Tests:** PR blocked (critical)
- **Failing Accessibility:** PR blocked (critical)
- **Failing Performance:** PR blocked
- **Timeout (>15 min):** Investigation required

### GitHub Comments

On each PR, posts test results:
```
## Journey Smoke Tests Results

- **Tests Passed:** 150
- **Tests Failed:** 0
- **Duration:** 425s

[View detailed report](...)
```

## Accessibility Compliance

Tests verify **WCAG 2.1 AA** compliance:

- ✅ Proper heading hierarchy
- ✅ ARIA landmarks (main, nav)
- ✅ Form labels and descriptions
- ✅ Error announcements
- ✅ Live region updates
- ✅ Keyboard navigation
- ✅ Focus visible indicators
- ✅ Modal focus trapping
- ✅ Screen reader compatibility

Runs via **axe-core** integration with Playwright.

## Test Architecture

### Smart Selectors

Tests use resilient selectors that handle variations:

```typescript
// Searches for inputs by multiple patterns
const emailInput = page.locator(
  'input[type="email"], input[name="email"], input[placeholder*="email" i]'
)

// Works even if exact structure differs
const searchButton = page.locator(
  'button[type="submit"], button:has-text("Search")'
)
```

### Viewport-Aware Testing

Each test runs on multiple viewports dynamically:

```typescript
const testViewports = [
  { name: 'desktop', width: 1280, height: 720 },
  { name: 'mobile', width: 375, height: 812 },
  { name: 'tablet', width: 768, height: 1024 },
]

for (const viewport of testViewports) {
  test(`should work on ${viewport.name}`, async ({ page }) => {
    page.setViewportSize(viewport)
    // Test logic
  })
}
```

### Error Tolerance

Tests are designed to gracefully handle variations:
- ✅ Page structure differences
- ✅ Optional sections
- ✅ Dynamic content
- ✅ Different route paths
- ✅ Timing variations

## Debugging

### Visual Inspection
```bash
npm run test:journey:headed
```

### Interactive Inspector
```bash
npm run test:e2e:debug -- e2e/journey-account.spec.ts
```

### HTML Report
```bash
npm run test:e2e:report
```

### Specific Test
```bash
npm run test:e2e -- --grep "should load account page"
```

### With Logging
```bash
npm run test:e2e -- --project=chromium -v
```

## Performance Metrics

CI workflow captures:
- Page load times
- Network idle times
- Time to interactive
- Test duration (target: <5 minutes)

Results stored in:
- `frontend/playwright-report/results.json`
- `frontend/test-results/` (artifacts)
- GitHub Actions summary

## Integration Points

### Slack Notifications

When tests fail on PR:
- Message to configured Slack webhook
- Includes PR number, branch, failed jobs
- Direct link to run

Set up: Add `SLACK_WEBHOOK_URL` secret to GitHub repo

### GitHub PR Comments

Auto-posts test results with:
- Test count (passed/failed)
- Total duration
- Link to detailed HTML report

### Merge Blocking

Critical failures prevent merge:
- Pull request checks fail
- Merge button disabled
- Must fix and push new commit

## Customization

### Adding New Journey Tests

Create `e2e/journey-*.spec.ts` with same pattern:

```typescript
import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const testViewports = [
  { name: 'desktop', width: 1280, height: 720 },
  { name: 'mobile', width: 375, height: 812 },
]

test.describe('Journey: X', () => {
  for (const viewport of testViewports) {
    test(`should work on ${viewport.name}`, async ({ page }) => {
      // Tests here
    })
  }
})
```

### Adjusting Performance Budgets

Edit `journey-smoke-tests.yml` in the performance-budget job:

```yaml
{ path: '/my-page', budget: 2500 },  // 2.5 seconds
```

### Adding Slack Notifications

Set up:
1. Create Slack webhook: https://api.slack.com/apps
2. Add to GitHub secrets as `SLACK_WEBHOOK_URL`
3. Notifications enable automatically

## Troubleshooting

### Tests Timing Out
- Increase `timeout` in playwright.config.ts
- Check server is running: `npm run dev`
- Verify network connection

### Flaky Tests
- Increase waits: `await page.waitForTimeout(1000)`
- Use `waitForLoadState()` instead of fixed waits
- Add retry logic to CI

### False Failures
- Review HTML report to see what happened
- Check if selectors changed
- Run locally to reproduce

### Performance Failures
- Check network throttling in devtools
- Profile page with Lighthouse
- Identify slow resources

## Future Enhancements

- [ ] Visual regression testing (screenshots)
- [ ] Cross-browser testing (Firefox, Safari)
- [ ] Mobile device cloud testing (BrowserStack)
- [ ] Continuous performance monitoring
- [ ] Database seeding for consistent test data
- [ ] API mocking for faster tests
- [ ] Load testing (k6, Locust)
- [ ] Axe accessibility detailed reports

## Related Documentation

- Playwright Docs: https://playwright.dev/docs/intro
- axe DevTools: https://www.deque.com/axe/devtools/
- WCAG 2.1: https://www.w3.org/WAI/WCAG21/quickref/
- GitHub Actions: https://docs.github.com/en/actions
