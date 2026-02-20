# Accessibility CI/CD Pipeline

**Document Version:** 1.0
**Last Updated:** February 20, 2026

---

## Overview

The LSC Library System implements a comprehensive automated accessibility testing pipeline that validates WCAG 2.1 AA compliance on every pull request and commit.

### Pipeline Goals

✅ **Prevent Regressions** - Catch accessibility issues before they reach production
✅ **Enforce Standards** - Ensure all code meets WCAG 2.1 AA and LSC standards
✅ **Developer Feedback** - Quick feedback to developers with actionable results
✅ **Compliance Documentation** - Automatic generation of compliance records

---

## GitHub Actions Workflow

### Workflow Name: `accessibility.yml`

**Location:** `.github/workflows/accessibility.yml`

**Triggers:**
- ✅ Pull requests to `main` or `develop` branches
- ✅ Pushes to `main` or `develop` branches
- ✅ Weekly schedule (Sundays 2:00 AM UTC)
- ✅ Manual trigger via GitHub Actions UI

**When It Runs:**
```
On PR or push when any of these change:
- frontend/src/**
- frontend/e2e/**
- frontend/package.json
- frontend/playwright.config.ts
- .github/workflows/accessibility.yml
```

---

## Pipeline Stages

### Stage 1: Code Checkout & Setup (1 min)

```yaml
- Checkout latest code from branch
- Setup Node.js 20 with npm cache
- Install frontend dependencies (npm ci)
```

**Ensures:** Fresh, clean environment for testing

---

### Stage 2: Code Quality (3 mins)

#### Type Checking
```bash
npm run typecheck
```
**Checks:**
- TypeScript type safety
- ARIA type definitions correct
- Prop types for accessibility components

**Failure:** ❌ Blocks PR

#### Linting (ESLint with a11y rules)
```bash
npm run lint
```
**Checks:**
- `jsx-a11y/aria-role` - Valid ARIA roles
- `jsx-a11y/aria-props` - Valid ARIA attributes
- `jsx-a11y/role-required-aria-props` - Required ARIA props
- `jsx-a11y/click-events-have-key-events` - Keyboard support
- `jsx-a11y/no-static-element-interactions` - Proper button markup
- `jsx-a11y/alt-text` - Image alt text
- `jsx-a11y/label-has-associated-control` - Form labels

**Failure:** ❌ Blocks PR

---

### Stage 3: Unit Accessibility Tests (4 mins)

#### Frontend Accessibility Tests
```bash
npm run test:a11y -- --run
```

**Test File:** `frontend/src/__tests__/pages/public-pages-accessibility.test.tsx`

**Tests 36 Items:**

| Category | Count | Examples |
|----------|-------|----------|
| Page Load Tests | 8 | HomePage, CatalogPage, EventsPage, etc. |
| ARIA Tests | 8 | Labels, roles, state indicators |
| Form Tests | 8 | Label associations, required attrs |
| Link Tests | 8 | Descriptive text, no "click here" |
| Heading Tests | 4 | H1 presence, hierarchy checks |

**Tools:** axe-core + jest-axe

**Failure:** ❌ Blocks PR

**Success Criteria:** 36/36 passing (100%)

---

### Stage 4: E2E Keyboard Navigation Tests (5-8 mins)

#### Public Pages E2E
```bash
npm run test:e2e -- e2e/public-pages.spec.ts
```

**Covers:** Page loads, responsive design, cross-browser

#### Keyboard Navigation E2E
```bash
npm run test:e2e -- e2e/keyboard-navigation.spec.ts
```

**Test Suite:** 30+ keyboard navigation tests

**Tests Include:**

| Test | Coverage |
|------|----------|
| Tab Navigation | Logical tab order on all pages |
| Focus Indicators | Visible on all backgrounds |
| Form Interaction | Keyboard-only form submission |
| Keyboard Shortcuts | /, Ctrl+K, Escape, Alt keys |
| No Keyboard Traps | Can always Tab out |
| Skip Links | Present and functional |
| Dropdown Navigation | Arrow keys, Enter, Escape |
| Screen Reader Support | ARIA labels and roles |

**Tools:** Playwright + axe-core

**Failure:** ❌ Blocks PR

**Test Devices:**
- Ubuntu Linux (latest)
- Simulated desktop viewport
- Chromium browser

---

### Stage 5: Reporting & Artifacts (2 mins)

#### Playwright HTML Report
```bash
npm run test:e2e:report
```

**Generated:** `frontend/playwright-report/`

**Contents:**
- Test results with screenshots
- Browser console logs
- Network activity
- Video recordings (on failure)

**Retention:** 30 days

#### Test Results Archive
```
frontend/test-results/
frontend/coverage/
```

**Includes:**
- JUnit XML reports
- Coverage reports
- axe-core JSON exports

**Retention:** 30 days

---

### Stage 6: PR Comment with Results

**Automatically posts to PR:**

```
## Accessibility Testing Report

### Test Summary
✅ **All accessibility tests passed!**

- Unit accessibility tests (jest-axe): PASSED
- E2E public pages tests: PASSED
- E2E keyboard navigation tests: PASSED
- Type checking: PASSED
- Linting: PASSED

### Artifacts
- [Playwright Report](...)
- [Test Results](...)

### Guidelines
See ACCESSIBILITY_CI_CD.md for more info.
```

**On Failure:**

```
❌ **Some tests failed**

Please review the failed checks above and:
1. Check the Playwright report artifact
2. Review test results in the Actions tab
3. Run tests locally: `npm run test:a11y -- --run`
4. For E2E tests: `npm run test:e2e -- e2e/public-pages.spec.ts`
```

---

## Running Tests Locally

### Before Committing

Run all accessibility tests locally to catch issues early:

```bash
cd frontend

# Run unit tests
npm run test:a11y

# Run E2E tests
npm run test:e2e

# Run linting
npm run lint

# Type checking
npm run typecheck
```

### Troubleshooting Failed Tests

#### Unit Test Failures

```bash
# Run with verbose output
npm run test:a11y -- --reporter=verbose

# Run specific test
npm run test:a11y -- HomePage

# Debug mode
npm run test:a11y -- --inspect-brk
```

**Common Issues:**
- Missing ARIA labels → Add `aria-label` or `aria-labelledby`
- Color contrast below 4.5:1 → Adjust colors
- Missing main content region → Add `<main>` or `role="main"`
- Heading hierarchy issues → Ensure single h1, sequential levels

#### E2E Test Failures

```bash
# Run in headed mode to see browser
npm run test:e2e:headed -- e2e/keyboard-navigation.spec.ts

# Run with UI mode
npm run test:e2e:ui -- e2e/keyboard-navigation.spec.ts

# Run specific test
npm run test:e2e -- e2e/keyboard-navigation.spec.ts -g "Tab Navigation"

# Debug mode
npm run test:e2e:debug -- e2e/keyboard-navigation.spec.ts
```

**Common Issues:**
- Focus not visible → Add `focus-visible:ring` classes
- Tab order incorrect → Check DOM order vs visual order
- Form submission fails → Verify Enter key handler
- Keyboard shortcuts don't work → Check event listeners

---

## Compliance Checks in Pipeline

### What Gets Checked

#### ✅ Accessibility Standards
- WCAG 2.1 Level A compliance
- WCAG 2.1 Level AA compliance
- Section 508 compliance (inherited from WCAG)

#### ✅ Code Quality
- TypeScript strict mode
- ESLint with accessibility rules
- Proper semantic HTML

#### ✅ Keyboard Navigation
- All interactive elements reachable via Tab
- Focus indicators visible
- No keyboard traps
- Logical tab order

#### ✅ Screen Reader Support
- ARIA attributes correct
- Labels associated with form inputs
- Roles properly defined
- Live regions for dynamic content

#### ✅ Browser Compatibility
- Chrome/Chromium
- Firefox (on-demand via local testing)
- Safari (on-demand via local testing)
- Edge (on-demand via local testing)

#### ✅ Device Compatibility
- Desktop (tested in CI)
- Mobile/Tablet (manual testing)
- Touch devices (manual testing)

---

## Requirements for PR Merge

### Must Pass Before Merging

- [ ] ✅ All 36 unit accessibility tests passing
- [ ] ✅ All E2E public pages tests passing
- [ ] ✅ All E2E keyboard navigation tests passing
- [ ] ✅ TypeScript type checking
- [ ] ✅ ESLint accessibility rules
- [ ] ✅ GitHub PR comment shows "All tests passed"

### Code Review Checklist

Before approving PR, reviewer should check:

- [ ] No new accessibility violations introduced
- [ ] ARIA attributes are correct and meaningful
- [ ] Focus indicators are visible (check Playwright screenshots)
- [ ] Keyboard navigation works (review video recordings)
- [ ] Form labels are properly associated
- [ ] Error messages are accessible
- [ ] Color is not the only means of conveying information
- [ ] Images have descriptive alt text

---

## Fixing Failing Tests

### Step-by-Step Process

#### 1. Understand the Failure

```bash
# Run failing test locally
npm run test:a11y -- --reporter=verbose

# Look for specific error messages
# Example: "color-contrast: Elements must have sufficient color contrast"
```

#### 2. Locate the Issue

```bash
# Find the component mentioned in error
grep -r "ComponentName" frontend/src --include="*.tsx"

# Open in editor
code frontend/src/components/ComponentName.tsx
```

#### 3. Apply Fix

**Common Fixes:**

| Issue | Fix |
|-------|-----|
| Color contrast | Adjust text/background colors to 4.5:1+ ratio |
| Missing label | Add `<label htmlFor="input-id">` or `aria-label` |
| Invalid ARIA | Check ARIA values against spec |
| No focus indicator | Add `focus-visible:ring-*` classes |
| Missing alt text | Add `alt="descriptive text"` to images |
| Keyboard trap | Ensure Escape key closes modals |
| Wrong heading level | Use h1, h2, h3 in order |

#### 4. Test Locally

```bash
# Run just the failing test
npm run test:a11y -- ComponentName

# Or run E2E with headed mode
npm run test:e2e:headed -- e2e/keyboard-navigation.spec.ts
```

#### 5. Commit and Push

```bash
git add .
git commit -m "Fix a11y: [specific issue]

- Fixed [what was wrong]
- Verified with [test/manual verification]
- Tested in [browser/viewport]"

git push origin your-branch
```

#### 6. Verify PR

- Watch GitHub Actions workflow run
- Check PR comment for "All tests passed"
- Review artifacts if needed
- Get approval from code reviewer

---

## Continuous Compliance

### Weekly Automated Runs

Every Sunday at 2:00 AM UTC:
- Runs full accessibility test suite
- Generates compliance report
- Alerts team of any regressions

**Useful for:** Catching issues from dependency updates

### On-Demand Manual Runs

To run accessibility tests manually:

1. Go to GitHub repo
2. Click **Actions** tab
3. Click **Accessibility Tests** workflow
4. Click **Run workflow**
5. Select branch (main/develop)
6. Click **Run workflow**

**Results appear in:** Actions tab → workflow run

---

## Monitoring & Metrics

### Track Over Time

```bash
# Get test pass rate history
git log --oneline --grep="accessibility"

# Extract metrics from workflow runs
# Via GitHub Actions API or dashboard
```

### Key Metrics to Monitor

| Metric | Target | Current |
|--------|--------|---------|
| Unit test pass rate | 100% | 36/36 ✅ |
| E2E test pass rate | 100% | Tracked |
| ESLint violations | 0 | Tracked |
| Type errors | 0 | Tracked |
| Avg test duration | < 15 mins | ~12 mins |

### Dashboard

Check GitHub Actions dashboard regularly:
- **Workflow:** `accessibility.yml`
- **Branch:** `main`, `develop`
- **Frequency:** Every PR + weekly

---

## Troubleshooting Workflow Issues

### Workflow Fails to Run

**Issue:** Workflow not triggering on PR

**Solutions:**
1. Check file paths in `paths:` filter
2. Verify branch name is `main` or `develop`
3. Check `.github/workflows/accessibility.yml` is committed
4. Try manual trigger from Actions tab

### Tests Pass Locally but Fail in CI

**Issue:** Tests work locally but fail in GitHub Actions

**Solutions:**
1. Check Node version matches (20.x)
2. Clear npm cache: `npm ci` not `npm install`
3. Check environment variables
4. Compare system differences (Linux vs Mac/Windows)

### Playwright Report Not Generating

**Issue:** No HTML report artifact

**Solutions:**
1. Check Playwright is installed: `npm list @playwright/test`
2. Verify browsers installed: `npx playwright install`
3. Check `playwright.config.ts` has reporter config

### PR Comment Not Posted

**Issue:** GitHub Actions comment doesn't appear on PR

**Solutions:**
1. Verify `GITHUB_TOKEN` has permissions
2. Check `github-script` action version
3. Look for workflow errors in Actions tab
4. Ensure `if: github.event_name == 'pull_request'` condition met

---

## Best Practices

### For Developers

✅ **Do:**
- Run tests locally before pushing
- Read PR comment feedback carefully
- Fix all issues before requesting review
- Check Playwright screenshots for visual issues
- Test in multiple browsers locally

❌ **Don't:**
- Ignore failing tests
- Disable tests to bypass checks
- Skip accessibility reviews
- Assume dark mode testing isn't needed
- Mix accessibility fixes with unrelated changes

### For Reviewers

✅ **Do:**
- Check Playwright artifacts
- Verify keyboard navigation works
- Test manually if possible
- Request fixes for accessibility issues
- Approve only after all checks pass

❌ **Don't:**
- Merge failing tests
- Skip accessibility review
- Assume CI is sufficient (manual testing helps)
- Let "it works on my machine" slide
- Approve without checking artifacts

---

## Integration with Other Workflows

### Related Workflows

| Workflow | Triggers | Purpose |
|----------|----------|---------|
| `lint.yml` | Every PR | Code style checking |
| `frontend-build.yml` | Every PR | Build verification |
| `public-pages-tests.yml` | Every PR | Page load testing |
| `api-coverage.yml` | Every PR | API endpoint testing |
| `secrets-scan.yml` | Every PR | Security scanning |

### All Required for Merge

GitHub branch protection requires:
- ✅ accessibility.yml passing
- ✅ lint.yml passing
- ✅ frontend-build.yml passing
- ✅ Code review approval
- ✅ No conflicts with main/develop

---

## Performance Optimization

### Test Duration

Current typical times:
- Code checkout & setup: 1 min
- Type checking: 2 mins
- Linting: 1 min
- Unit tests: 4 mins
- E2E tests: 8 mins
- Reporting: 2 mins
- **Total: ~18 minutes**

### Ways to Speed Up

1. **Run in parallel** (future enhancement)
   - Type checking + Linting (independent)
   - Unit + E2E tests (independent)

2. **Cache improvements**
   - npm dependencies already cached
   - Playwright browsers cached

3. **Selective testing**
   - Only run affected tests based on file changes

---

## Documentation

### Links

- **Accessibility Testing Checklist:** `ACCESSIBILITY_TESTING_CHECKLIST.md`
- **Keyboard Navigation Guide:** `KEYBOARD_NAVIGATION.md`
- **Focus State Design Guidelines:** `FOCUS_STATE_DESIGN_GUIDELINES.md`
- **Audit Runbook:** `ACCESSIBILITY_AUDIT_RUNBOOK.md`
- **Audit Report:** `ACCESSIBILITY_COMPLIANCE_AUDIT_REPORT.md`

---

## Support & Questions

### Getting Help

1. **Test fails locally?**
   - Check error message in terminal
   - Run with `--reporter=verbose` for details
   - Check Playwright report in browser

2. **Need to understand an error?**
   - Google the WCAG criterion number
   - Check axe-core documentation
   - Review past PRs with similar issues

3. **Want to improve tests?**
   - Suggest improvements in team Slack
   - Create enhancement PR with tests
   - Reference this documentation

---

## Document Control

| Version | Date | Changes |
|---------|------|---------|
| 1.0 | 2026-02-20 | Initial CI/CD documentation |

---

**Last Updated:** February 20, 2026
**Maintained By:** Accessibility Team
**Questions?** Check GitHub Issues or team Slack
