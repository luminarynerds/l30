# Library Operations Dashboard Consolidation

**Date:** 2026-04-21
**Status:** Draft
**Scope:** Frontend consolidation of 11 Library Operations admin pages into 2 dashboards + exclusion of 2 CRUD pages

## Problem

Library Operations is the largest category in the Settings Hub with 11 items.
Admins must click through separate pages to configure related settings that
affect each other -- e.g., patron type policies on one page, circulation rules
on another, system limits on a third, and financial fines on a fourth. There is
no single view that answers "how is my library configured for circulation?" or
"what are all the site-wide settings in one place?"

The current 11 items fall into three natural groups:

1. **Site-wide configuration** -- settings that define what the library is and
   what features are on (Site Settings, Organization Features, Community Resources)
2. **Circulation and patron policy** -- interrelated rules governing what
   patrons can borrow, for how long, what they pay, and how staff is structured
   (Financial Config, Patron Settings, Staff Settings, Circulation Rules,
   System Limits, Material Costs)
3. **People CRUD** -- individual account management screens (User Management,
   Staff Management) that are not policy settings at all

Eleven cards on one dashboard exceeds the cognitive load ceiling we established
in the AI Settings spec (max 6 cards). Mixing CRUD screens with policy forms
further muddies the mental model.

## Goal

Split Library Operations into:

1. **Library Configuration** dashboard at `/staff/admin/library-config` (3 cards)
   -- site identity, feature toggles, community resources
2. **Circulation & Policy** dashboard at `/staff/admin/circulation-policy` (6 cards)
   -- all the interrelated rules governing borrowing, fines, limits, costs, and
   staff/patron type policies

User Management and Staff Management stay as standalone pages linked directly
from the Settings Hub. They are CRUD screens for individual accounts, not
policy dashboards.

**Build order:** Circulation & Policy first. It has the most interrelated pages
(6 cards, heavy overlap in data like patron types appearing in 4 different
places), and consolidating it gives the biggest UX win. Library Configuration
second -- it is simpler (3 mostly independent cards) and can wait.

## Audience

Same as AI Settings and Compliance: small-library staff and board members who
may be neurodivergent. Need low cognitive load, clear wayfinding, no surprises.
Additionally, these are the most-visited admin pages (circulation rules change
seasonally, fines get reviewed at board meetings), so speed and scannability
matter.

---

## Part 1: Circulation & Policy Dashboard

### Route

`/staff/admin/circulation-policy`

### Landing: Dashboard Cards

Default view is a dashboard with 6 status cards. Same card pattern as AI
Settings and Compliance dashboards. Each card shows:

- Plain-language name and 1-2 sentence description
- Summary status (counts, key values)
- Click-through to detail section

#### Cards

**1. Circulation Rules**
- Description: "How long patrons can borrow each type of material, and
  how many times they can renew. The matrix that controls it all."
- Status: X material types configured, X special rules active
- Hash: `#circulation-rules`
- Source page: AdminCirculationRulesPage (797 lines)
- Detail: Existing 3 sections -- Default Rules, Patron/Material Matrix,
  Special Rules, Material Type Config
- API: `useConfigurationSection('circulation_rules')`

**2. Financial Policies**
- Description: "Fines for overdue items, damage charges, lost item fees,
  and patron claim limits. What it costs when things go wrong."
- Status: Daily fine rate, max fine, grace period days
- Hash: `#financial`
- Source page: AdminFinancialConfigPage (241 lines)
- Detail: 4 existing sections (Fine Policies, Damage Charges, Lost Items,
  Claims & Limits) + audit trail accordion
- API: `useConfigurationSection('financial')`

**3. Patron Types & Policies**
- Description: "Registration rules, library card policies, privacy settings,
  and communication defaults. How patrons join and stay."
- Status: X patron types, self-registration on/off, card expiry period
- Hash: `#patron-settings`
- Source page: AdminPatronSettingsPage (470 lines)
- Detail: 5 existing sections (Patron Types table, Registration Settings,
  Library Card Policies, Privacy & Data, Communication Defaults)
- API: `useConfigurationSection('patron_settings')`

**4. Staff Roles & Policies**
- Description: "Staff roles, permissions, departments, security policies,
  scheduling, and training requirements."
- Status: X roles defined, X departments, 2FA required/not
- Hash: `#staff-settings`
- Source page: AdminStaffSettingsPage (667 lines)
- Detail: 5 existing collapsible sections (Roles & Permissions, Departments,
  Staff Policies, Scheduling, Training)
- API: direct `api.get/patch` calls (not yet on useConfigurationSection)

**5. System Limits**
- Description: "Age thresholds, quiz passing scores, card expiration grace
  periods, and inactive account cleanup. The numbers that trigger
  automatic system behavior."
- Status: COPPA threshold, age transition, card grace period
- Hash: `#system-limits`
- Source page: AdminSystemLimitsPage (452 lines)
- Detail: 4 collapsible sections (Age & Compliance, Circulation Limits,
  Inactive Accounts, Content Limits) with impact panels
- API: `useOrganizationFeaturesFields`

**6. Material Costs**
- Description: "Replacement costs and processing fees for the public
  transparency tool. What materials actually cost."
- Status: X cost entries, X categories
- Hash: `#material-costs`
- Source page: AdminMaterialCostsPage (72 lines -- thin wrapper over 4 tabs)
- Detail: 4 existing tabs (Dashboard, Cost Entries, Categories, Reports)
- API: Dedicated material-costs API endpoints via react-query

### Navigation

- Dashboard is the default view at `/staff/admin/circulation-policy`
- Clicking a card opens that section (tabs/content appear, card grid hides)
- Persistent "Back to Circulation & Policy" button at top-left
- URL updates with hash for bookmarking
- Browser back button works
- Escape key returns to dashboard

### Cross-Card Data Awareness

Several of these cards share concepts:

- **Patron types** appear in Circulation Rules (matrix columns), Patron
  Settings (type table), and Financial Config (implicit in fine rates).
  The dashboard should show patron type names consistently. No data
  duplication -- each card reads from its own API, but displays patron
  type names from the same source.
- **Fine rates** appear in both Financial Config (global) and Patron
  Settings (per-type override). An info banner in Patron Settings should
  note: "Per-type fine rates override the global rate set in Financial
  Policies."

### Settings Hub Changes

The "Library Operations" category in AdminSettingsHubPage changes from
11 items to:

```
[
  { label: "Circulation & Policy",
    path: "/staff/admin/circulation-policy",
    description: "Borrowing rules, fines, patron and staff policies, limits, and costs" },
  { label: "Library Configuration",
    path: "/staff/admin/library-config",
    description: "Site settings, feature toggles, and community resources" },
  { label: "User Management",
    path: "/staff/admin/users",
    description: "Patron accounts and roles" },
  { label: "Staff Management",
    path: "/staff/admin/staff",
    description: "Staff accounts and permissions" },
]
```

### Route Changes

Old routes redirect to the unified page:

| Old route | Redirects to |
|-----------|-------------|
| `/staff/admin/circulation-rules` | `/staff/admin/circulation-policy#circulation-rules` |
| `/staff/admin/financial-config` | `/staff/admin/circulation-policy#financial` |
| `/staff/admin/patron-settings` | `/staff/admin/circulation-policy#patron-settings` |
| `/staff/admin/staff-settings` | `/staff/admin/circulation-policy#staff-settings` |
| `/staff/admin/system-limits` | `/staff/admin/circulation-policy#system-limits` |
| `/staff/admin/material-costs` | `/staff/admin/circulation-policy#material-costs` |

### Component Reuse

#### Reused As-Is (existing page content becomes card detail)
- AdminCirculationRulesPage inner content (extract from AdminShell wrapper)
- AdminFinancialConfigPage inner content (already uses SettingsFormPage)
- AdminPatronSettingsPage inner content
- AdminStaffSettingsPage inner content
- AdminSystemLimitsPage inner content
- AdminMaterialCostsPage inner content (thin wrapper over tab components)

#### New Components
- `components/admin/circulation-policy/CirculationPolicyDashboard.tsx` -- card grid
- `components/admin/circulation-policy/PolicyStatusCard.tsx` -- individual card
  (or reuse AIStatusCard pattern with different styling)
- `components/admin/circulation-policy/SectionShell.tsx` -- back-button +
  content wrapper (share with AI Settings SectionShell if extracted to common)

#### Modified
- `AdminSettingsHubPage.tsx` -- replace 11 Library Operations items with 4
- `AdminRoutes.tsx` -- add new route, add redirects for 6 old routes

#### Deleted (after redirects are in place)
- `AdminCirculationRulesPage.tsx` (standalone)
- `AdminFinancialConfigPage.tsx` (standalone)
- `AdminPatronSettingsPage.tsx` (standalone)
- `AdminStaffSettingsPage.tsx` (standalone)
- `AdminSystemLimitsPage.tsx` (standalone)
- `AdminMaterialCostsPage.tsx` (standalone)

---

## Part 2: Library Configuration Dashboard

### Route

`/staff/admin/library-config`

### Landing: Dashboard Cards

3 cards. Same card pattern.

#### Cards

**1. Site Settings**
- Description: "General library configuration -- circulation defaults, fine
  defaults, hold policies, transit rules, notification timing, and feature
  flags. The foundation everything else builds on."
- Status: Library system name, loan period, checkout limit
- Hash: `#site-settings`
- Source page: AdminSiteSettingsPage (713 lines)
- Detail: 8 existing sections (Circulation Policies, Fine Policies, Lost
  Items, Hold Policies, Transit, Patron Policies, Notifications, Features)
  all as form fields within a single scrollable view
- API: `api.get/patch` on `/branches/systems/{id}/settings`
- Note: Multi-system selector stays in the card detail header

**2. Organization Features**
- Description: "Turn library features on or off. Gamification, reading
  programs, board tools, training, community features, self-checkout --
  flip the switches here."
- Status: X features enabled out of Y total
- Hash: `#features`
- Source page: AdminOrganizationFeaturesPage (338 lines)
- Detail: Feature Toggles with presets, Limits & Defaults, Age-Group
  Circulation Limits (collapsible), Reason for Changes
- API: `useOrganizationFeaturesFields`

**3. Community Resources**
- Description: "Links to local organizations, services, and agencies shown
  on public pages. Curated by staff or discovered by AI."
- Status: X resources across Y categories, X AI-suggested
- Hash: `#community-resources`
- Source page: AdminCommunityResourcesPage (546 lines)
- Detail: Category groups with inline editing, add/delete, AI discovery modal
- API: Dedicated community-resources API via react-query

### Navigation

Same pattern as Circulation & Policy dashboard:
- Dashboard at `/staff/admin/library-config`
- Cards open sections, back button returns
- Hash-based URLs, browser back works, Escape returns

### Route Changes

| Old route | Redirects to |
|-----------|-------------|
| `/staff/admin/site-settings` | `/staff/admin/library-config#site-settings` |
| `/staff/admin/features` | `/staff/admin/library-config#features` |
| `/staff/admin/community-resources` | `/staff/admin/library-config#community-resources` |

### Component Reuse

#### Reused As-Is
- AdminSiteSettingsPage inner content
- AdminOrganizationFeaturesPage inner content
- AdminCommunityResourcesPage inner content

#### New Components
- `components/admin/library-config/LibraryConfigDashboard.tsx` -- card grid
- Can share SectionShell and card components with Circulation & Policy

#### Modified
- `AdminRoutes.tsx` -- add route, add 3 redirects

#### Deleted (after redirects)
- `AdminSiteSettingsPage.tsx` (standalone)
- `AdminOrganizationFeaturesPage.tsx` (standalone)
- `AdminCommunityResourcesPage.tsx` (standalone)

---

## Accessibility & ND Requirements

Same hard requirements as AI Settings and Compliance dashboards.

### Spatial Consistency
- Dashboard cards render in fixed grid positions
- Back button always top-left, same position in every section
- No layout shift when data loads (skeleton placeholders)

### Keyboard Navigation
- All cards, tabs, buttons, and form controls keyboard-accessible
- Visible focus indicators on every interactive element
- Tab order follows visual reading order
- Escape returns from section to dashboard
- Arrow keys navigate within tab bars

### Screen Reader Support
- Dashboard uses `<nav aria-label="[dashboard name]">` landmark
- Each card section uses `<section aria-label="[card name]">`
- Status badges have descriptive aria-labels
- Tab panels use proper ARIA roles
- Loading states announced with `aria-live="polite"`

### Color Independence
- Status indicators use color + icon + text (never color alone)
- All form validation shows inline error text, not just red borders

### Motion & Timing
- Respect `prefers-reduced-motion`
- Toast notifications persist minimum 5 seconds
- No auto-advancing content

### Cognitive Load
- Maximum 6 cards per dashboard (Circulation & Policy has exactly 6,
  Library Configuration has 3)
- Maximum 5 tabs per section
- Short sentences, common words, no unexplained jargon
- Destructive actions require plain-language confirmation dialogs
- Form validation inline next to the field

### Plain Language Standards
- "Circulation Rules" not "Circ Matrix"
- "Fine Policies" not "Financial Configuration" (rename on card only)
- Every section has a 1-2 sentence description at the top
- Error messages say what went wrong and what to do

---

## Component Reuse Across All Three Dashboards

The AI Settings, Compliance, and now these two dashboards all use the
same card-grid-to-section pattern. Extract shared components:

| Component | Current location | Proposed shared location |
|-----------|-----------------|-------------------------|
| SectionShell | ai-settings/SectionShell.tsx | components/admin/shared/SectionShell.tsx |
| StatusCard | ai-settings/AIStatusCard.tsx | components/admin/shared/DashboardCard.tsx |
| DataLocalityBadge | ai-settings/ (AI-specific) | stays in ai-settings/ |
| DashboardGrid | inline in each dashboard | components/admin/shared/DashboardGrid.tsx |

This extraction is optional for the first build but recommended before
building the third dashboard (Library Configuration). Doing it during
Circulation & Policy build avoids a refactor later.

---

## Out of Scope

- Backend API changes (all existing endpoints stay the same)
- Changing what any setting does (only changing where it lives in the UI)
- Adding new settings or features
- Merging overlapping fields (e.g., fine rates in Site Settings vs. Financial
  Config vs. Patron Settings -- that is a data model cleanup, not a UI
  consolidation)
- The PatronSettingsPage patron-type table is display/edit only; no CRUD
  for adding new patron types (that is a future feature)
- User Management and Staff Management page changes (they stay standalone)
- Mobile-specific layout changes (existing responsive behavior carries over)

---

## Page Audit Summary

| Page | Lines | API Pattern | Tabs/Sections | Notes |
|------|-------|-------------|---------------|-------|
| AdminSiteSettingsPage | 713 | Direct api.get/patch on /branches/systems/{id}/settings | 8 form sections, no tabs | Oldest code, manual state management, multi-system selector |
| AdminOrganizationFeaturesPage | 338 | useOrganizationFeaturesFields | 4 sections (toggles, limits, age groups, reason) | Has preset buttons (barebones/small/full), ConfirmDialog |
| AdminFinancialConfigPage | 241 | useConfigurationSection('financial') | 4 SettingsCard sections + audit trail | Best-structured page, uses all shared form components |
| AdminPatronSettingsPage | 470 | useConfigurationSection('patron_settings') | 5 sections (types table, registration, cards, privacy, comms) | Patron type inline editing, manual toggle components |
| AdminStaffSettingsPage | 667 | Direct api calls (not useConfigurationSection) | 5 collapsible sections (roles, depts, policies, scheduling, training) | Most complex -- full CRUD for roles/depts, permission matrix |
| AdminCirculationRulesPage | 797 | useConfigurationSection('circulation_rules') | Matrix + defaults + special rules + material types | Largest page, patron/material matrix with cell editing |
| AdminSystemLimitsPage | 452 | useOrganizationFeaturesFields | 4 collapsible sections with impact panels | Has validation, COPPA read-only field |
| AdminMaterialCostsPage | 72 | Delegates to 4 tab components | 4 tabs (dashboard, costs, categories, reports) | Thin wrapper, actual logic in tab components |
| AdminCommunityResourcesPage | 546 | react-query (getAdminCommunityResources) | Category groups, inline editing, AI discover modal | CRUD with AI discovery feature |
| AdminUsersPage | 160 + tabs | useUsersAdmin, useRolesPermissions hooks | 2 tabs (Users, Roles & Permissions) | Stays standalone -- CRUD for individual accounts |
| StaffManagementPage | 277 | listStaff/createStaffMember/etc | Single list with add/edit/delete | Stays standalone -- CRUD for individual staff |
