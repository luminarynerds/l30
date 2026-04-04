# Accessibility Conformance Statement

**L30 Community Library Digital Services**
littleschitt.com | librarians.cloud

**Date of Assessment:** April 4, 2026
**Standard:** Web Content Accessibility Guidelines (WCAG) 2.1 Level AA
**Conformance Level Claimed:** Partially Conformant

---

## 1. Scope

This statement covers the public-facing website and patron portal of the L30 Community Library digital platform, including:

- Public catalog and search
- Patron account management
- Event registration and calendar
- Digital resource access (ebooks, databases, streaming)
- Staff-facing administration tools
- All mobile and desktop viewports

## 2. Accessibility Features

The L30 platform includes the following accessibility capabilities:

**Perceivable**
- High-contrast theme with WCAG AA-compliant color pairings
- Color blind simulation filters (deuteranopia, protanopia, tritanopia, achromatopsia)
- Configurable font size (normal, large, extra-large) and line/letter spacing
- OpenDyslexic font option with bionic reading mode
- Screen reader-optimized markup with ARIA live regions for dynamic content
- Skip-to-content and skip-to-navigation links on every page
- Semantic HTML landmarks (header, nav, main, footer) throughout
- Decorative images marked with `aria-hidden`; content images carry descriptive alt text
- `prefers-reduced-motion` and `prefers-contrast` media query support

**Operable**
- Full keyboard navigation with visible focus indicators on all interactive elements
- Focus trapping in modal dialogs with return-to-trigger on close
- Escape key dismissal on all overlays and modals
- Voice control via Web Speech API (opt-in, requires user gesture to activate)
- Touch targets meet WCAG 2.5.8 minimum size (44px+) on mobile
- Session timeout warnings with `aria-live="assertive"` announcements
- Break reminders for extended sessions

**Understandable**
- Plain language mode that simplifies content vocabulary
- Content complexity indicators (reading level, estimated reading time, sensory warnings)
- Form validation errors announced to screen readers via `aria-live` regions
- Error messages associated to inputs via `aria-describedby`
- Consistent navigation structure across all pages

**Robust**
- ARIA roles, states, and properties used per WAI-ARIA 1.2 specification
- Tested with axe-core (Deque Systems) in both unit and end-to-end test suites
- Compatible with JAWS, NVDA, VoiceOver, and Dragon NaturallySpeaking
- Standards-compliant HTML validated against current specifications

**Neurodivergent Support**
- Pre-configured accessibility presets: ADHD Focus, Dyslexia Support, Calm Mode (low anxiety), Sensory Friendly
- Reading tools: line focus guide, reading mask, reading ruler
- Blinders overlay for distraction reduction
- Task breakdown helper and decision support hints
- Settings export/import for portability across devices

## 3. Testing Methodology

| Method | Tool | Scope |
|---|---|---|
| Automated WCAG scanning | axe-core 4.9 via jest-axe | Component-level (29 test cases) |
| End-to-end regression | @axe-core/playwright | Live page rendering (21 test cases, 4 viewports) |
| Keyboard navigation | Playwright + manual | Tab order, focus trapping, Escape handling |
| Screen reader landmarks | Playwright selectors | main, nav, heading hierarchy verification |
| Form accessibility | Automated + manual | Label association, error announcement, required indicators |

All automated accessibility tests pass as of the assessment date.

## 4. Known Limitations

The following areas have been identified for remediation:

| WCAG Criterion | Status | Description | Remediation Target |
|---|---|---|---|
| 1.4.3 Contrast (Minimum) | Under Review | Some `text-earth-400` utility classes may not meet 4.5:1 ratio on all background combinations. High-contrast mode mitigates but does not cover all class variants. | Q2 2026 |
| 1.3.1 Info and Relationships | Partial | Some multi-field forms lack `<fieldset>`/`<legend>` grouping. Public-facing forms (login, registration, contact) are prioritized for remediation. | Q2 2026 |
| 2.4.6 Headings and Labels | Partial | A small number of interior pages have heading level skips (e.g., h1 to h3). Homepage and primary navigation pages are conformant. | Q2 2026 |

## 5. Feedback and Contact

We welcome accessibility feedback from patrons and community members. If you encounter a barrier while using our website or services, please contact us:

- **Email:** howdy@littleschitt.com
- **Phone:** (555) 123-4567
- **Response time:** Within 2 business days (Monday through Friday)

If we cannot resolve the issue immediately, we will provide an explanation of our remediation plan and expected timeline.

## 6. Commitment

L30 Community Library is committed to digital equity and inclusive access. We continuously evaluate and improve our platform's accessibility through automated testing, manual audits, and community feedback. This statement will be updated as remediation milestones are completed.

---

*Prepared in accordance with Section 508 of the Rehabilitation Act, the Americans with Disabilities Act (ADA), and WCAG 2.1 Level AA guidelines.*
