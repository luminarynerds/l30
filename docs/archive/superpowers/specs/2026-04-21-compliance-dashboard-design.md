# Unified Compliance Dashboard

**Date:** 2026-04-21
**Status:** Draft
**Scope:** Frontend consolidation of 7 compliance admin pages into one dashboard

## Problem

Compliance settings are spread across 6 separate admin pages (plus an audit log
buried in staff tools). Librarians cannot quickly answer "am I compliant?" or
"what needs my attention?" without clicking through multiple pages. These are
high-stakes settings with real legal consequences -- CIPA funding, law enforcement
response deadlines, state reporting deadlines, public records obligations.

## Goal

One page at `/staff/admin/compliance` that:

1. Shows compliance health at a glance with status badges
2. Surfaces action items (overdue deadlines, pending requests, open violations)
3. Uses plain language -- no unexplained legal jargon
4. Is accessible and ND-friendly (same standards as the AI Settings page)

## Audience

Same as AI Settings: small-library staff and board members who may be
neurodivergent and need low cognitive load, clear wayfinding, no surprises.
Additionally, these users are anxious about compliance -- they need reassurance
("you're covered") more than technical detail.

## Architecture

### Landing: Dashboard Cards

The default view is a dashboard with 7 status cards. Each card shows:

- Plain-language name and 1-2 sentence description
- Compliance status badge (green/yellow/red with icon + text)
- Action items if anything needs attention
- Click-through to detail section

#### Cards

**1. Compliance Overview**
- Status badge: Green if no open violations, yellow if open violations, red if critical
- Description: "Cross-regulation compliance overview. Shows where your library
  stands across all requirements."
- Action items: "X open violations", "X unresolved incidents"
- Hash: `#audit`
- Detail: Existing 5 tabs from UnifiedComplianceAuditPage (overview, violations,
  incidents, audit-trail, reports)

**2. Internet Filtering (CIPA)**
- Status badge: Green if filtering rate > 95%, yellow if 80-95%, red if < 80%
- Description: "Internet filtering for children's safety. Required for E-Rate
  funding."
- Action items: "X bypass requests pending", "X overtime sessions"
- Hash: `#cipa`
- Detail: Existing single-view dashboard from AdminCIPACompliancePage

**3. State Reporting**
- Status badge: Based on reporting deadlines
- Description: "State library reporting requirements. Tracks deadlines and
  submissions so nothing slips through."
- Action items: "Next report due [date]" or "X reports overdue"
- Hash: `#state`
- Detail: Existing single-view from AdminStateCompliancePage

**4. Law Enforcement Requests**
- Status badge: Red if any requests past response deadline, yellow if open
  requests, green if none
- Description: "Track and respond to law enforcement requests for patron
  records. Every request is logged."
- Action items: "X open requests", "X past response deadline"
- Hash: `#law-enforcement`
- Detail: Existing single-view from AdminLawEnforcementPage

**5. Book Challenge Tracker**
- Status badge: Yellow if active challenges, green if none
- Description: "Track book challenges, bans, and your library's response.
  Public transparency page included."
- Action items: "X active challenges", "X catalog matches"
- Hash: `#ban-tracker`
- Detail: Existing 3 tabs from AdminBanTrackerPage (matches, all reports,
  letter templates)

**6. Public Records Requests**
- Status badge: Red if any past due, yellow if open requests, green if clear
- Description: "Manage public records requests. Track deadlines and maintain
  response documentation."
- Action items: "X open requests", "X past due date"
- Hash: `#public-records`
- Detail: Existing single-view from AdminPublicRecordsPage

**7. Operations Audit**
- Status badge: Always green (informational, not a compliance obligation)
- Description: "Who did what and when. Searchable activity trail for board
  questions and internal review."
- Action items: None (always informational)
- Hash: `#ops-audit`
- Detail: Existing single-view from StaffAuditLogPage

### Compliance Status Badge

New component similar to DataLocalityBadge. Uses color + icon + text (never
color alone):

- **Compliant** -- green badge, CheckCircle icon, "Compliant" text.
  aria-label: "No issues found"
- **Needs attention** -- amber badge, AlertTriangle icon, "Needs attention" text.
  aria-label: "Some items need review"
- **Action required** -- red badge, AlertCircle icon, "Action required" text.
  aria-label: "Urgent items need immediate attention"
- **Informational** -- blue/gray badge, Info icon, "Informational" text.
  aria-label: "No action needed, view-only"

### Compliance Status Card

New component similar to AIStatusCard. Differences from AI version:

- Uses ComplianceStatusBadge instead of DataLocalityBadge
- Has an `actionItems` list that renders below the description as short
  highlighted lines (e.g., "2 open requests" in amber, "1 past deadline" in red)
- Click-through behavior is identical

### Dashboard Status Fetching

The dashboard needs lightweight status data from existing endpoints to populate
the cards. Use `Promise.allSettled` so one failed endpoint does not break the
whole dashboard. Specific endpoints per card:

1. **Compliance Overview**: `GET /api/v1/compliance/dashboard` (already exists
   in UnifiedComplianceAuditPage)
2. **CIPA**: `GET /api/v1/cipa/dashboard` (already exists)
3. **State Reporting**: `GET /api/v1/state-compliance/reports` (already exists)
4. **Law Enforcement**: `GET /api/v1/law-enforcement/requests?status=open`
   (already exists)
5. **Ban Tracker**: `GET /api/v1/ban-tracker/matches/summary` (already exists)
6. **Public Records**: `GET /api/v1/public-records/requests?status=open`
   (already exists)
7. **Operations Audit**: No status fetch needed (always informational)

If an endpoint fails, the card renders with status badge hidden and a
"Could not load status" message. The card is still clickable.

### Navigation

Identical pattern to AI Settings:

- Dashboard is the default view at `/staff/admin/compliance`
- Clicking a card opens that section (card grid hides, section appears)
- Persistent "Back to Compliance Dashboard" button at top-left
- URL updates with hash for bookmarking/sharing
- Browser back button works correctly
- Escape key returns from section to dashboard

### Settings Hub Changes

"Compliance & Legal" category becomes:

```
{
  title: "Compliance & Legal",
  icon: Shield,
  items: [
    { label: "Compliance Dashboard",
      path: "/staff/admin/compliance",
      description: "All compliance requirements, deadlines, and action items in one place" },
    { label: "Legal Resources",
      path: "/staff/admin/legal",
      description: "Legal aid clinics, providers, forms, and guides for patrons" },
  ],
}
```

### Route Changes

Old routes redirect to the unified page:

| Old route | Redirects to |
|-----------|-------------|
| `/staff/admin/unified-compliance` | `/staff/admin/compliance#audit` |
| `/staff/admin/cipa` | `/staff/admin/compliance#cipa` |
| `/staff/admin/state-compliance` | `/staff/admin/compliance#state` |
| `/staff/admin/law-enforcement` | `/staff/admin/compliance#law-enforcement` |
| `/staff/admin/ban-tracker` | `/staff/admin/compliance#ban-tracker` |
| `/staff/admin/public-records` | `/staff/admin/compliance#public-records` |
| `/staff/admin/legal` | stays (moved to Content & Programs in hub) |
| `/staff/audit-logs` | `/staff/admin/compliance#ops-audit` |

Route files modified:
- `routes/StaffRoutes.tsx`
- `routes/AdminRoutes.tsx` (if compliance routes exist there too)

## Accessibility & ND Requirements

Same hard requirements as the AI Settings page. Already enforced by reusing
`SectionShell` from the AI settings implementation:

- Spatial consistency (cards in fixed grid positions, back button always top-left)
- Keyboard navigation (Tab through cards, Enter to open, Escape to go back,
  arrow keys within tab bars)
- Screen reader support (nav landmarks, aria-labels, aria-live for status)
- Color independence (badges use color + icon + text)
- Respect prefers-reduced-motion
- Skeleton placeholders during loading (match final dimensions)
- Plain language descriptions, no acronyms without explanation on first use
- Destructive actions require confirmation dialog
- Toast notifications persist minimum 5 seconds

## Component Reuse

### Reused from AI Settings (already built)
- `SectionShell` -- back button + ARIA tab bar wrapper

### New Components
| File | Responsibility |
|------|---------------|
| `components/admin/compliance/ComplianceStatusBadge.tsx` | Green/yellow/red badge with icon + text |
| `components/admin/compliance/ComplianceStatusCard.tsx` | Dashboard card with status badge + action items |
| `components/admin/compliance/ComplianceDashboard.tsx` | Card grid landing with status fetching |
| `components/admin/compliance/AuditSection.tsx` | Wraps UnifiedComplianceAuditPage content |
| `components/admin/compliance/CIPASection.tsx` | Wraps AdminCIPACompliancePage content |
| `components/admin/compliance/StateComplianceSection.tsx` | Wraps AdminStateCompliancePage content |
| `components/admin/compliance/LawEnforcementSection.tsx` | Wraps AdminLawEnforcementPage content |
| `components/admin/compliance/BanTrackerSection.tsx` | Wraps AdminBanTrackerPage content |
| `components/admin/compliance/PublicRecordsSection.tsx` | Wraps AdminPublicRecordsPage content |
| `components/admin/compliance/OpsAuditSection.tsx` | Wraps StaffAuditLogPage content |

### New Page
- `pages/AdminComplianceDashboardPage.tsx` -- unified page with dashboard +
  hash-based section routing + lazy loading (same pattern as AdminAISettingsPage)

### Modified Files
| File | Change |
|------|--------|
| `pages/AdminSettingsHubPage.tsx` | Update Compliance & Legal category |
| `routes/StaffRoutes.tsx` | Add new route, replace old routes with redirects |
| `routes/AdminRoutes.tsx` | Replace old routes with redirects (if applicable) |

### Deleted Files (after redirects work)
| File | Replaced by |
|------|------------|
| `pages/UnifiedComplianceAuditPage.tsx` | AuditSection |
| `pages/AdminCIPACompliancePage.tsx` | CIPASection |
| `pages/AdminStateCompliancePage.tsx` | StateComplianceSection |
| `pages/AdminLawEnforcementPage.tsx` | LawEnforcementSection |
| `pages/AdminBanTrackerPage.tsx` | BanTrackerSection |
| `pages/AdminPublicRecordsPage.tsx` | PublicRecordsSection |

Note: `StaffAuditLogPage.tsx` is kept since its route (`/staff/audit-logs`)
may be used by non-admin staff. The redirect and the section wrapper both
point to the same content.

## Out of Scope

- Backend API changes (all existing endpoints stay the same)
- Changing what compliance features do
- Adding new compliance features (privacy admin, security reports)
- Building new admin pages for privacy/consent management
- Moving Security Settings from System & Monitoring
- The public-facing pages (PublicBanTrackerPage, LegalResourcesPage, etc.)
- Emergency operations pages (operational tools, not compliance settings)
