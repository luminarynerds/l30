# Unified Staff Navigation Redesign

**Date:** 2026-03-07
**Status:** Approved

## Problem

Two separate sidebars (Staff: 37 items, Admin: 35 items) = 72 nav items with no role filtering. Every staff member sees everything regardless of job function.

## Solution

Merge both sidebars into one unified sidebar under `/staff/*`. Role-based filtering so each staff member sees only what they need (10-15 items typical).

## Navigation Structure (6 categories, ~32 items)

### Daily Operations (all staff)
- Dashboard (`/staff`)
- Circulation (`/staff/circulation`) — Cash Drawer becomes a tab here
- Fast Checkout (`/staff/checkout/streamlined`)
- Patrons (`/staff/patrons`)
- Rooms (`/staff/rooms`)

### Collections (cataloger, manager, admin)
- Cataloging (`/staff/cataloging`)
- Acquisitions (`/staff/acquisition`)
- Inventory (`/staff/inventory`) — Smart Weeding becomes a tab here
- Item Lifecycle (`/staff/lifecycle`)

### Programs & Services (programs, manager, admin)
- Events (`/staff/events`)
- Reading Review (`/staff/reading-review`)
- Home Delivery (`/staff/home-delivery`) *flag-gated*
- Interlibrary Loan (`/staff/interlibrary-loan`) *flag-gated*
- Staff Picks (`/staff/picks`)
- Indie Review (`/staff/indie-review`)
- Program Planning (`/staff/program-planning`)

### Indie Platform (manager, admin) *flag-gated: indie_platform_enabled*
- Settings (`/staff/indie-settings`)
- Authors (`/staff/indie-authors`)
- Content (`/staff/indie-content`)
- Financials (`/staff/indie-financials`)
- Analytics (`/staff/indie-analytics`)
- Audit Log (`/staff/indie-audit`)

### Team (varies by item)
- Training (`/staff/training`) — all staff
- My Goals (`/staff/strategic`) — all staff
- Message Board (`/staff/message-board`) — all staff (Positivity Hub folded in as tab)
- Marketing Hub (`/staff/marketing-hub`) — manager, admin (Campaigns + Social Sharing folded in as tabs)
- Reports (`/staff/reports`) — manager, admin
- Analytics (`/staff/analytics`) — manager, admin

### System (admin only)
- Site Settings (`/staff/admin/settings`)
- Feature Flags (`/staff/admin/features`)
- Users (`/staff/admin/users`)
- Staff Management (`/staff/admin/staff`)
- Security (`/staff/admin/security`)
- Monitoring (`/staff/admin/monitoring`)
- API Status (`/staff/admin/api-status`)
- Cache Metrics (`/staff/admin/cache`)
- Storage (`/staff/admin/storage`)
- System Health (`/staff/admin/system-health`)
- Virus Scanning (`/staff/admin/virus-scan`)

## Role Profiles

```
front_desk:     Daily Operations (all), Team (Training, My Goals, Message Board)
cataloger:      Daily Operations (all), Collections (all), Team (Training, My Goals)
youth_services: Daily Operations (Dashboard, Patrons, Rooms), Programs & Services (all), Team (all)
manager:        Everything except System
admin:          Everything
```

Mapping in code:
```ts
const ROLE_PROFILES: Record<string, string> = {
  'STAFF': 'front_desk',       // default for generic staff
  'CATALOGER': 'cataloger',
  'YOUTH_SERVICES': 'youth_services',
  'DIRECTOR': 'manager',
  'ADMIN': 'admin',
  'SUPER_ADMIN': 'admin',
}
```

Each nav item has a `roles: string[]` array. Sidebar filters by matching user's mapped profile.

## Backend Changes

### User model
- Add `staff_role VARCHAR(50)` nullable column to users table
- Values: `front_desk`, `cataloger`, `youth_services`, `manager`, or null
- Null for patrons (don't need it) and admins (see everything)

### JWT payload
- Include `staff_role` alongside existing `role`

### API
- `PATCH /api/v1/admin/users/{id}` accepts `staff_role` field

### Seed data
- Assign staff_role to existing test users

## Route Migration

- All `/admin/*` routes move to `/staff/admin/*`
- `/admin/*` 301-redirects to `/staff/admin/*`
- `AdminLayout` + `StaffShell` merge into `StaffLayout`

## Components Affected

### Created
- `StaffLayout.tsx` — unified layout with sidebar
- `UnifiedStaffSidebar.tsx` — role-filtered sidebar component

### Deleted
- `AdminSidebar.tsx` — replaced by UnifiedStaffSidebar
- `AdminLayout.tsx` — replaced by StaffLayout
- `StaffShell.tsx` — replaced by StaffLayout
- `StaffSidebar` export from `StaffDashboardPage.tsx`

## Items Consolidated (reduce nav count)

| Item | Folded Into |
|---|---|
| Cash Drawer | Circulation (tab) |
| Smart Weeding | Inventory (tab) |
| Positivity Hub | Message Board (tab) |
| Campaigns | Marketing Hub (tab) |
| Social Sharing | Marketing Hub (tab) |

## Sidebar Behavior

- One category expanded at a time
- Auto-expands active route's category
- Pin/favorites row at top (3-5 quick-access items)
- Cmd+K command palette for power users (already exists)
- Orange header shows "Staff Portal" + user's staff_role label
- Mobile: overlay slide-in

## Implementation Phases

### Phase 1: Backend
1. Add `staff_role` column to users table
2. Add field to User SQLAlchemy model
3. Include `staff_role` in JWT payload
4. Update seed script with staff_role assignments
5. Rebuild backend container

### Phase 2: Unified Sidebar Component
1. Create `UnifiedStaffSidebar.tsx` with nav structure + role filtering
2. Create `StaffLayout.tsx` replacing AdminLayout + StaffShell
3. Add ROLE_PROFILES config
4. Wire up pin/favorites row

### Phase 3: Route Migration
1. Move `/admin/*` routes to `/staff/admin/*`
2. Add redirect rules
3. Update hardcoded `/admin` links in components

### Phase 4: Cleanup
1. Delete AdminSidebar.tsx, AdminLayout.tsx, StaffShell.tsx
2. Remove StaffSidebar export from StaffDashboardPage.tsx
3. Consolidate items into tabs (Cash Drawer, Weeding, etc.)

### Phase 5: Polish
1. Test all role profiles
2. Verify mobile sidebar
3. Verify feature flag gating
