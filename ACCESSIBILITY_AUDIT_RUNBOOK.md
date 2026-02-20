# LSC Library System - Accessibility & Compliance Audit Runbook

**Document Version:** 1.0
**Last Updated:** February 20, 2026
**Audit Cadence:** Quarterly (Q1, Q2, Q3, Q4)

---

## Overview

This runbook provides step-by-step instructions for conducting quarterly accessibility and compliance audits of the LSC Library System. Regular audits ensure continuous WCAG 2.1 AA compliance and regulatory adherence.

### Quick Reference

| Frequency | Quarter | Dates | Owner |
|-----------|---------|-------|-------|
| Q1 | January-March | February 20 | Development Lead |
| Q2 | April-June | May 20 | Development Lead |
| Q3 | July-September | August 20 | Development Lead |
| Q4 | October-December | November 20 | Development Lead |

---

## Pre-Audit Checklist (1 week before)

- [ ] Schedule audit time with team
- [ ] Ensure staging environment is available and up-to-date
- [ ] Update testing tools to latest versions
- [ ] Review previous audit findings and remediation status
- [ ] Notify stakeholders of audit window
- [ ] Prepare testing devices/browsers
- [ ] Gather test user accounts (if needed)

---

## Part 1: Automated Testing (2-3 hours)

### 1.1 Frontend Accessibility Tests

Run automated accessibility tests against patron-facing pages:

```bash
# Navigate to frontend directory
cd frontend

# Run accessibility unit tests
npm run test:a11y

# Expected result: 36/36 tests passing (100%)
# Success criteria: All tests pass
```

**What gets tested:**
- WCAG 2.1 AA accessibility violations (via axe-core)
- Form labels and semantic HTML
- Color contrast ratios
- Main content region presence
- Heading hierarchy
- ARIA attributes

**Troubleshooting:**
- If tests fail, review error output carefully
- Failures indicate actual accessibility violations needing fixes
- Check if changes were made to components since last audit
- Run tests with `--reporter=verbose` for detailed output

### 1.2 End-to-End Keyboard Navigation Tests

```bash
# Run E2E keyboard navigation tests
npm run test:e2e -- e2e/keyboard-navigation.spec.ts

# Expected duration: 3-5 minutes
# Success criteria: All tests pass
```

**What gets tested:**
- Tab navigation through interactive elements
- Focus indicators visibility
- Keyboard shortcuts (/, Ctrl+K, Escape, etc.)
- No keyboard traps (can always exit)
- Form submission with keyboard
- Modal/dropdown keyboard interaction
- Shift+Tab backwards navigation

**Troubleshooting:**
- If keyboard tests fail, manually verify the feature works
- Playwright may timeout on slow systems - increase timeout if needed
- Run with `--headed` flag to see browser interactions

### 1.3 General E2E Test Suite

```bash
# Run full E2E test suite
npm run test:e2e

# Expected duration: 10-15 minutes
# Success criteria: All tests pass
```

**What gets tested:**
- Public pages load successfully
- Responsive design on multiple devices
- Cross-browser compatibility
- Link validity
- Admin role/permission workflows

### 1.4 Lighthouse Accessibility Audit

```bash
# Run Lighthouse CI
npm run test:lighthouse

# OR manually check in browser DevTools:
# 1. Open Chrome DevTools
# 2. Go to Lighthouse tab
# 3. Select "Accessibility" category
# 4. Click "Analyze page load"
```

**Target scores:**
- Accessibility: ≥ 90
- Best Practices: ≥ 85
- Performance: ≥ 75 (for reference)

**What it checks:**
- Color contrast
- Focus indicators
- ARIA attributes
- Button and link labels
- Form labels
- Page structure

### 1.5 Type Checking and Linting

```bash
# Verify TypeScript types
npm run typecheck

# Run ESLint (includes a11y rules)
npm run lint

# Expected: No errors or warnings
```

**ESLint a11y rules include:**
- `jsx-a11y/aria-role` - Valid ARIA roles
- `jsx-a11y/aria-props` - Valid ARIA attributes
- `jsx-a11y/role-has-required-aria-props` - Required ARIA props
- `jsx-a11y/aria-unsupported-elements` - ARIA on unsupported elements
- `jsx-a11y/click-events-have-key-events` - Keyboard support for clickable elements
- `jsx-a11y/no-static-element-interactions` - Don't add handlers to static elements

### 1.6 Backend Compliance Checks

```bash
# Navigate to backend directory
cd ../backend

# Run backend tests
pytest tests/ -v -k "audit or compliance or coppa or law_enforcement"

# Expected: All tests pass
```

**What gets tested:**
- Audit logging captures all action types
- COPPA parental consent workflow
- Law enforcement request handling
- GDPR data export/deletion
- CAN-SPAM email compliance
- Access control enforcement

---

## Part 2: Manual Testing (2-3 hours)

### 2.1 Keyboard Navigation - Manual Test

Navigate each public page with **keyboard only** (no mouse):

**Test Pages:**
1. HomePage (`/`)
2. CatalogPage (`/catalog`)
3. EventsPage (`/events`)
4. LoginPage (`/login`)
5. RegisterPage (`/register`)
6. ContactPage (`/contact`)
7. AccessibilityPage (`/accessibility`)

**For each page:**

```
1. Tab through all interactive elements
   ✓ Can reach all buttons, links, forms
   ✓ Tab order is logical (left to right, top to bottom)
   ✓ No elements skipped or inaccessible
   ✓ Can exit dropdowns with Tab or Escape

2. Focus indicators
   ✓ Visible when tabbing
   ✓ At least 3px thickness
   ✓ 3:1 contrast with background
   ✓ Visible on light backgrounds
   ✓ Visible on dark backgrounds
   ✓ Not obscured by sticky elements

3. Skip links
   ✓ Press Tab once - skip link appears
   ✓ Skip to main content works
   ✓ Skip to navigation works
   ✓ Link is visible when focused

4. Form interaction
   ✓ Can reach all form inputs with Tab
   ✓ Can fill form with keyboard alone
   ✓ Can submit form with Enter key
   ✓ Error messages appear and are associated with inputs

5. Dropdowns/Modals (if present)
   ✓ Can open with Enter/Space
   ✓ Can navigate items with arrow keys
   ✓ Can select with Enter
   ✓ Can close with Escape
   ✓ Focus returns to trigger when closed
```

**Documentation Template:**

```markdown
## Manual Keyboard Navigation Test - [Page Name]

**Page:** [URL]
**Date:** [Date]
**Tester:** [Name]
**Browser:** [Chrome/Firefox/Safari/Edge version]

### Results

| Aspect | Status | Notes |
|--------|--------|-------|
| All buttons reachable | ✓/✗ | |
| Logical tab order | ✓/✗ | |
| Focus indicators visible | ✓/✗ | |
| Skip links work | ✓/✗ | |
| Forms keyboard accessible | ✓/✗ | |
| No keyboard traps | ✓/✗ | |

### Issues Found
- [Issue 1]
- [Issue 2]
```

### 2.2 Screen Reader Testing - Optional (if resources available)

Test with at least one screen reader:

**NVDA (Windows) - Free**
```
1. Download: https://www.nvaccess.org/
2. Install and start NVDA
3. Navigate to test page
4. Use NVDA commands to verify:
   - Page structure is announced correctly
   - Form labels are associated with inputs
   - ARIA labels are read properly
   - Landmark regions are identified
   - Focus changes are announced
```

**VoiceOver (macOS) - Built-in**
```
1. Enable: System Preferences > Accessibility > VoiceOver
2. Press VO (Control + Option) + U to show rotor
3. Navigate through page structure
4. Verify all interactive elements are announced
5. Disable when done
```

**Test Checklist:**

- [ ] Headings announced with level (h1, h2, etc.)
- [ ] Navigation landmarks announced
- [ ] Form labels associated and announced
- [ ] Button purpose clear from announcement
- [ ] ARIA labels read correctly
- [ ] Error messages announced
- [ ] Dynamic content announced with live regions
- [ ] Page structure makes sense when read linearly

### 2.3 Color Contrast Testing

Test color combinations for WCAG AA compliance (4.5:1 for normal text):

**Tools:**
- [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/)
- Chrome DevTools (Accessibility panel)
- Lighthouse audit results

**What to check:**
- Text on backgrounds
- Button colors
- Focus ring colors
- Link colors
- Form input borders
- Disabled state colors
- All theme modes (light, dark, high contrast)

**Test Cases:**
```
1. Light mode text on light background
2. Dark mode text on dark background
3. Focus ring on light background
4. Focus ring on dark background
5. Disabled button colors
6. Link colors (normal, visited, hover, focus)
7. Form input borders and text
8. Error states and validation messages
9. High contrast mode on Windows
```

### 2.4 Responsive Design Testing

Test accessibility on different screen sizes:

**Test Devices:**
- Desktop (1920x1080)
- Tablet (768x1024)
- Mobile (375x667)

**Keyboard behavior to verify:**
- Focus indicators visible at all sizes
- Touch targets ≥ 44x44px on mobile
- External keyboard works with mobile browser
- No horizontal scrolling needed
- All interactive elements reachable

### 2.5 Dark Mode and Theme Testing

Test with accessibility settings enabled:

```
1. Enable Dark Mode
   ✓ All text visible and contrasted
   ✓ Focus rings visible
   ✓ Colors adapted properly
   ✓ No color-only information

2. Enable High Contrast
   ✓ All borders visible
   ✓ Focus rings prominent
   ✓ Information conveyed without color
   ✓ All interactive elements identifiable

3. Dyslexia-Friendly Font
   ✓ OpenDyslexic font applied
   ✓ Text is readable
   ✓ Focus indicators still visible

4. Color Blind Modes (if available)
   ✓ Deuteranopia mode
   ✓ Protanopia mode
   ✓ Tritanopia mode
   ✓ Achromatopsia mode
```

---

## Part 3: Compliance Verification (1-2 hours)

### 3.1 COPPA Verification

Review child account handling:

**Checklist:**
- [ ] Child account requires parental email
- [ ] Parent receives verification email
- [ ] Parent consent workflow is clear
- [ ] Child account has restrictions (if applicable)
- [ ] Automatic age-based transition at 13
- [ ] Audit log captures age transitions
- [ ] Test account transitions are logged

**Test Case:**
```
1. Create test account with birthdate < 13
2. Verify parent consent email sent
3. Verify consent verification link works
4. Verify account restrictions in place
5. Check audit log: CHILD_TO_ADULT_TRANSITION
```

### 3.2 CAN-SPAM Verification

Check email compliance:

**Checklist:**
- [ ] All marketing emails include physical address
- [ ] Unsubscribe link present and functional
- [ ] Transactional emails properly marked
- [ ] No sender spoofing
- [ ] Subject lines are honest
- [ ] Reply-to address is valid
- [ ] Quick unsubscribe process (10 days)

**Test Case:**
```
1. Send test email
2. Verify physical address in footer
3. Click unsubscribe link
4. Verify unsubscribe processed
5. Send another email
6. Verify no longer receive marketing emails
```

### 3.3 Audit Logging Verification

Verify comprehensive audit trail:

**Checklist:**
- [ ] User creation logged
- [ ] Password resets logged
- [ ] Role changes logged
- [ ] Account locks/unlocks logged
- [ ] GDPR deletions logged
- [ ] Fine waivers logged
- [ ] Privacy setting changes logged
- [ ] All logs include timestamp and user ID

**Verification Steps:**
```bash
# Query audit logs for recent actions
curl -X GET "http://localhost:8000/api/v1/audit-logs?action=CREATE_USER" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Check database directly
psql library_db -c "SELECT COUNT(*) FROM audit_logs;"
psql library_db -c "SELECT DISTINCT action FROM audit_logs ORDER BY action;"
```

### 3.4 Law Enforcement Request Handling

Verify secure workflow:

**Checklist:**
- [ ] Only DIRECTOR/LEGAL can access
- [ ] Request tracking numbers generated
- [ ] Legal review workflow enforced
- [ ] Patron notification tracked
- [ ] All actions immutably logged
- [ ] Audit log cannot be modified
- [ ] Gag orders respected
- [ ] Data minimization enforced

**Verification Steps:**
```bash
# Test unauthorized access
curl -X GET "http://localhost:8000/api/v1/law-enforcement/requests" \
  -H "Authorization: Bearer STAFF_TOKEN"
# Should return 403 Forbidden

# Test authorized access
curl -X GET "http://localhost:8000/api/v1/law-enforcement/requests" \
  -H "Authorization: Bearer DIRECTOR_TOKEN"
# Should return 200 with requests
```

---

## Part 4: Issue Documentation (30 minutes)

### 4.1 Record Findings

For each issue found, document using this template:

```markdown
## Issue: [Brief Title]

**Component:** [Component name/file]
**Page:** [URL or page name]
**Severity:** [Critical / High / Medium / Low]
**WCAG Criterion:** [e.g., 2.4.7 Focus Visible]

### Steps to Reproduce
1. Navigate to [page]
2. [Action 1]
3. [Action 2]

### Expected Behavior
[What should happen]

### Actual Behavior
[What actually happens]

### Impact
[Who is affected and how]

### Suggested Fix
[How to fix the issue]

### Browser/Device
[Browser version, OS, screen reader if applicable]

### Status
[ ] Not Started
[ ] In Progress
[ ] Fixed
[ ] Deferred
```

### 4.2 Prioritize Issues

Use this severity matrix:

| Severity | Definition | Fix Timeline | Examples |
|----------|-----------|-------------|----------|
| **Critical** | Feature unusable, legal risk | Before next release | No keyboard access, COPPA violation |
| **High** | Feature difficult to use | Next 2 weeks | Focus trap, missing labels, no contrast |
| **Medium** | Minor accessibility issue | Next sprint | Verbose ARIA labels, focus order confusion |
| **Low** | Polish/edge cases | Backlog | Color contrast margin, style improvements |

---

## Part 5: Accessibility Audit Report (1-2 hours)

### 5.1 Generate Report

Create a quarterly report with findings:

```markdown
# Q[Quarter] 20XX Accessibility Audit Report

**Audit Date:** [Date]
**Auditor:** [Name]
**Test Environment:** Staging

## Executive Summary
[One paragraph summary of compliance status]

## Audit Results

### Automated Testing
- Frontend tests: X/X passing (Y%)
- E2E keyboard tests: X/X passing (Y%)
- Lighthouse accessibility: X/100
- TypeScript errors: X
- ESLint violations: X

### Manual Testing
- Public pages tested: X/X
- Keyboard navigation: ✓/✗
- Screen reader compatible: ✓/✗
- Color contrast: ✓/✗
- Theme testing: ✓/✗

### Compliance Verification
- COPPA: ✓ Compliant
- CAN-SPAM: ✓ Compliant
- Audit logging: ✓ Complete
- Law enforcement: ✓ Secure

## Issues Found

### Critical
[List of critical issues]

### High
[List of high severity issues]

### Medium
[List of medium issues]

### Low
[List of low priority issues]

## Recommendations

1. [Prioritized recommendation]
2. [Prioritized recommendation]
3. [Prioritized recommendation]

## Compliance Status

- WCAG 2.1 AA: ✓ COMPLIANT
- COPPA: ✓ COMPLIANT
- CAN-SPAM: ✓ COMPLIANT
- Audit Logging: ✓ COMPLETE
- Law Enforcement: ✓ COMPLIANT

## Sign-Off

**Auditor:** [Name]
**Date:** [Date]
**Next Audit:** [Date]
**Approved By:** [Manager/Director]
```

### 5.2 File Report

Save report to repository:

```bash
# Save with consistent naming
cp audit_report.md docs/audits/audit_q[quarter]_20xx.md

# Commit to git
git add docs/audits/
git commit -m "Add Q[Quarter] 20XX accessibility audit report"
```

---

## Part 6: Remediation & Follow-up (Ongoing)

### 6.1 Fix Issues

For each issue:

```bash
# Create feature branch
git checkout -b fix/a11y-issue-title

# Make changes
# ... fix the issue ...

# Run tests to verify fix
npm run test:a11y
npm run lint

# Commit with issue reference
git commit -m "Fix a11y: [issue description]

This addresses issue #[number] from Q[quarter] audit.
- Fixed [specific change]
- Verified with [test/manual testing]"
```

### 6.2 Verify Fixes

```bash
# Re-run affected tests
npm run test:a11y

# Manual verification
# - Test in multiple browsers
# - Test with keyboard
# - Test with screen reader
# - Test in dark mode
```

### 6.3 Track Remediation Status

Maintain a tracking spreadsheet:

| Issue | Severity | Found | Fixed | Verified | Notes |
|-------|----------|-------|-------|----------|-------|
| Title | High | Q2 | Q2 | Q2 | Brief description |

---

## Appendix A: Testing Checklist Template

```markdown
# Q[X] 20XX - Accessibility Testing Checklist

**Test Date:** [Date]
**Tester:** [Name]

## Automated Tests
- [ ] `npm run test:a11y` - All passed
- [ ] `npm run test:e2e -- e2e/keyboard-navigation.spec.ts` - All passed
- [ ] `npm run test:e2e` - All passed
- [ ] `npm run test:lighthouse` - Score ≥ 90
- [ ] `npm run typecheck` - No errors
- [ ] `npm run lint` - No violations

## Manual Tests
- [ ] Keyboard navigation tested on HomePage
- [ ] Keyboard navigation tested on CatalogPage
- [ ] Keyboard navigation tested on EventsPage
- [ ] Keyboard navigation tested on LoginPage
- [ ] Keyboard navigation tested on ContactPage
- [ ] Dark mode tested
- [ ] High contrast tested (Windows only)
- [ ] Color contrast verified
- [ ] Focus indicators verified

## Compliance Tests
- [ ] COPPA parental consent workflow
- [ ] CAN-SPAM email footer
- [ ] Audit logging sample queries
- [ ] Law enforcement access control

## Issues Found: ___

**Critical:** ___
**High:** ___
**Medium:** ___
**Low:** ___

## Sign-Off

**Tester:** ________________
**Date:** ________________
**Status:** ☐ PASS ☐ FAIL
```

---

## Appendix B: Tool Versions to Track

Maintain compatibility with:

```bash
# Frontend
npm list @axe-core/playwright
npm list @axe-core/react
npm list jest-axe
npm list @testing-library/react
npm list @playwright/test

# Backend
pip show pytest
pip show axe_selenium_python
```

---

## Appendix C: Emergency Hotline

**Critical Issue Found?**

1. Assess severity using criteria above
2. Create GitHub issue with label `accessibility`
3. Notify team in Slack channel
4. If critical, escalate to Director
5. Create fix branch immediately
6. Test thoroughly before merging

---

## Document Control

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2026-02-20 | Dev Team | Initial runbook |

---

**Next Audit Scheduled:** May 20, 2026 (Q2)

For questions or updates, contact the Accessibility Team.
