# Accessibility CI/CD Pipeline Documentation

## Overview

This document explains the automated accessibility testing pipeline that runs on every commit and pull request. The pipeline ensures that all code changes maintain or improve accessibility standards (WCAG 2.1 Level AA).

## How CI/CD Works

### Trigger Events

The accessibility pipeline runs automatically on:

1. **Commits to `main` or `develop` branches** - Validates all merged code
2. **Pull Requests** - Runs before review to catch issues early
3. **Weekly Schedule** - Sunday 2 AM UTC for regression testing

The pipeline only runs if these files are modified:
- `frontend/src/**` - Component/page changes
- `frontend/e2e/**` - End-to-end test updates
- `frontend/package.json` - Dependency changes
- `frontend/playwright.config.ts` - Test configuration
- `.github/workflows/accessibility.yml` - Workflow changes

### Test Stages

#### 1. Type Checking
```bash
npm run typecheck
```
Validates TypeScript types to catch potential runtime errors that could affect accessibility.

#### 2. Linting
```bash
npm run lint
```
Enforces code quality rules including accessibility rules from `eslint-plugin-jsx-a11y`.

#### 3. Unit Accessibility Tests (jest-axe)
```bash
npm run test:a11y -- --run
```
**File:** `/frontend/src/__tests__/pages/public-pages-accessibility.test.tsx`

Runs axe-core accessibility audit on React components to detect:
- Missing ARIA labels
- Color contrast issues
- Missing alt text
- Improper heading hierarchy
- Keyboard navigation problems
- Form accessibility issues

#### 4. E2E Accessibility Tests (Playwright + axe)
```bash
npm run test:e2e -- e2e/public-pages.spec.ts
```
**File:** `/frontend/e2e/public-pages.spec.ts`

Tests accessibility in real browser environments:
- End-to-end user flows
- Dynamic content accessibility
- Focus management
- Screen reader compatibility
- Interactive component behavior

### Build Success/Failure

The pipeline **fails the build** if:
- Type checking finds errors
- Linting finds issues
- jest-axe tests fail
- Playwright E2E tests fail

This prevents merging code with accessibility regressions.

## Interpreting Results

### Successful Run

All checks pass:
```
✅ Type checking: PASSED
✅ Linting: PASSED
✅ Unit accessibility tests: PASSED
✅ E2E accessibility tests: PASSED
```

The PR can be merged after approval.

### Failed Run

One or more checks failed:
```
❌ Type checking: FAILED
- Missing type definitions

❌ Unit accessibility tests: FAILED
- jest-axe found contrast ratio issues
- Missing ARIA labels on interactive elements
```

**What to do:**
1. Click "Details" next to the failed check
2. Review the error messages
3. Run tests locally to debug
4. Fix the issues
5. Push changes - tests run automatically

### Artifacts

After each run, artifacts are available for 30 days:

- **playwright-accessibility-report/** - HTML test report with violations
- **accessibility-test-results/** - Detailed test results and coverage
- **test-results/** - Playwright test traces and screenshots

Access artifacts:
1. Go to the Actions tab
2. Click the workflow run
3. Scroll to "Artifacts" section
4. Download the report

## Running Tests Locally

Before pushing changes, simulate the CI environment:

### All Tests
```bash
cd frontend
npm ci                              # Install dependencies
npm run typecheck                   # Type checking
npm run lint                        # Linting
npm run test:a11y -- --run         # Unit a11y tests
npx playwright install --with-deps # Install browsers
npm run test:e2e -- e2e/public-pages.spec.ts  # E2E a11y tests
```

### Quick Accessibility Check
```bash
cd frontend
npm run test:a11y -- --run
npm run test:e2e -- e2e/public-pages.spec.ts
```

### Debug Mode
```bash
cd frontend
# Debug unit tests
npm run test:a11y

# Debug E2E tests
npm run test:e2e:debug -- e2e/public-pages.spec.ts

# Watch mode
npm run test:e2e:headed -- e2e/public-pages.spec.ts

# View report
npm run test:e2e:report
```

## Pre-Commit Hooks

The project uses Husky to run accessibility tests before commits:

```bash
# When you run: git commit
# Automatically runs: npm run test:a11y -- --run

# If tests fail, commit is blocked
# Fix issues and try again
```

**Skip pre-commit checks** (not recommended):
```bash
git commit --no-verify
```

## Adding New Tests

### Unit Tests (jest-axe)

Add tests to `/frontend/src/__tests__/pages/public-pages-accessibility.test.tsx`:

```typescript
import { render } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import MyComponent from '@/components/MyComponent';

expect.extend(toHaveNoViolations);

it('should not have any accessibility violations', async () => {
  const { container } = render(<MyComponent />);
  const results = await axe(container);
  expect(results).toHaveNoViolations();
});
```

### E2E Tests (Playwright)

Add tests to `/frontend/e2e/public-pages.spec.ts`:

```typescript
import { test, expect } from '@playwright/test';
import { injectAxe, checkA11y } from 'axe-playwright';

test('page should not have accessibility violations', async ({ page }) => {
  await page.goto('/my-page');
  await injectAxe(page);
  await checkA11y(page);
});
```

### Run New Tests

```bash
cd frontend

# Unit tests only
npm run test:a11y -- --run

# E2E tests only
npm run test:e2e -- e2e/public-pages.spec.ts

# All tests
npm run test:all
```

## Troubleshooting

### jest-axe Test Fails

**Common Issues:**

1. **Color contrast below 4.5:1**
   ```typescript
   // Bad
   <span style={{ color: '#999' }}>Text</span>

   // Good
   <span style={{ color: '#333' }}>Text</span>
   ```

2. **Missing ARIA label**
   ```typescript
   // Bad
   <button onClick={handleClose}>X</button>

   // Good
   <button onClick={handleClose} aria-label="Close modal">X</button>
   ```

3. **Missing alt text**
   ```typescript
   // Bad
   <img src="icon.svg" />

   // Good
   <img src="icon.svg" alt="Warning icon" />
   ```

4. **Improper heading hierarchy**
   ```typescript
   // Bad
   <h1>Title</h1>
   <h3>Subtitle</h3>  // Skips h2

   // Good
   <h1>Title</h1>
   <h2>Subtitle</h2>
   ```

### Playwright E2E Test Fails

**Common Issues:**

1. **Element not keyboard accessible**
   - Use semantic HTML (button, a, input)
   - Add proper tabindex only when needed
   - Ensure focus visible styling

2. **Focus not visible**
   ```css
   /* Bad: Removing focus outline */
   button:focus { outline: none; }

   /* Good: Custom focus style */
   button:focus-visible { outline: 2px solid blue; }
   ```

3. **Modal not properly trapped**
   - Use `AccessibleModal` component
   - Ensure focus trap is active
   - Test with keyboard navigation

### Playwright Report Not Generated

If the report fails to generate:

```bash
cd frontend

# Clear old report
rm -rf playwright-report test-results

# Reinstall browsers
npx playwright install --with-deps

# Run tests again
npm run test:e2e -- e2e/public-pages.spec.ts

# View report
npm run test:e2e:report
```

### Tests Pass Locally but Fail in CI

**Common Causes:**

1. **Different Node version**
   - Use Node 18+ (CI uses 18)
   - Check `node --version`

2. **Cache issues**
   - Clear npm cache: `npm cache clean --force`
   - Reinstall: `rm -rf node_modules && npm ci`

3. **Browser differences**
   - CI uses Ubuntu latest
   - Run Playwright tests with: `npm run test:e2e:headed`

4. **Environment variables**
   - Ensure `.env.local` is set correctly
   - CI doesn't use `.env` files (security)

## Best Practices

### Before Pushing

1. Run tests locally: `npm run test:a11y -- --run`
2. Fix any violations
3. Review the accessibility checklist
4. Commit only passing code

### When Tests Fail

1. Read the error message carefully
2. Check the Playwright report
3. Search for the violation type in docs
4. Use the troubleshooting guide above
5. Ask in #accessibility Slack channel if stuck

### Code Review

Review for accessibility:
- [ ] Tests passing in CI
- [ ] No new accessibility violations
- [ ] ARIA used correctly (not redundantly)
- [ ] Images have alt text
- [ ] Forms have labels
- [ ] Color contrast >= 4.5:1
- [ ] Keyboard navigation works
- [ ] Focus visible on interactive elements

### Documentation

When adding new accessibility patterns:
1. Document in code comments
2. Add example in this guide
3. Update the checklist
4. Create test case

## Resources

- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
- [axe DevTools Rules](https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md)
- [jest-axe Documentation](https://github.com/dequelabs/jest-axe)
- [Playwright axe Integration](https://github.com/dequelabs/axe-playwright)
- [aria-practices Guide](https://www.w3.org/WAI/ARIA/apg/)
- [ESLint jsx-a11y Plugin](https://github.com/jsx-eslint/eslint-plugin-jsx-a11y)

## Support

For questions or issues:

1. Check this documentation
2. Review test error messages
3. Check the accessibility checklist
4. Search GitHub issues
5. Ask in #accessibility Slack channel
6. Create an issue on GitHub

## Workflow YAML

The workflow is defined in: `.github/workflows/accessibility.yml`

Key configuration:
- Runs on: push to main/develop, pull requests, weekly schedule
- Node version: 18
- Timeout: 30 minutes
- Artifact retention: 30 days
- Reports: Playwright HTML report, test results

Modify the workflow:
1. Edit `.github/workflows/accessibility.yml`
2. Commit changes
3. Next workflow run uses new config
4. No manual deployment needed
