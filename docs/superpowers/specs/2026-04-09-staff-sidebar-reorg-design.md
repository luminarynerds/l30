# Staff Sidebar Reorganization — Design Spec

**Date:** 2026-04-09
**Status:** Draft
**Goal:** Reduce cognitive load from 104 items / 9 categories to ~7 categories with collapsible sub-groups, optimized for a solo director-librarian running the whole library.

## Design Principles

- **Task-based grouping:** "What mode am I in?" not "What's my role?"
- **Neurodivergent-first:** Max 7 top-level categories (cognitive load research). Sub-groups collapsed by default.
- **Progressive disclosure:** Front Desk is flat and fast. Admin uses collapsible sub-groups — you see 7 headings, not 35 items.
- **Feature-gated:** Every item respects organization feature toggles. Small library preset hides disabled features.
- **Permission-aware:** Existing role-based access system maps to new category IDs.

## New Structure

### 1. Dashboard
No sub-groups. Always visible to all roles.

| Item | Path |
|------|------|
| Dashboard | `/staff` |

### 2. Front Desk
No sub-groups. The panic-button section — stuff you need mid-patron-interaction.

| Item | Path | Feature Flag |
|------|------|-------------|
| Circulation | `/staff/circulation` | — |
| Fast Checkout | `/staff/checkout/streamlined` | — |
| Patrons | `/staff/patrons` | — |
| Holds Shelf | `/staff/holds/shelf` | — |
| Book Drop | `/staff/book-drop` | — |
| Cash Drawer | `/staff/cash-drawer` | — |
| Panic Alert | `/staff/panic-alerts` | `emergency_services_enabled` |

### 3. Collection
Three collapsible sub-groups. "Stuff we have."

**Catalog:**

| Item | Path | Feature Flag |
|------|------|-------------|
| Cataloging | `/staff/cataloging` | — |
| Acquisitions | `/staff/acquisition` | `acquisition_enabled` |
| Inventory | `/staff/inventory` | — |
| Item Lifecycle | `/staff/lifecycle` | — |

**Management:**

| Item | Path | Feature Flag |
|------|------|-------------|
| Staff Picks | `/staff/picks` | — |
| Processing Queue | `/staff/processing` | `processing_queue_enabled` |
| Weeding | `/staff/weeding` | — |

**Indie Platform** (collapsed by default):

| Item | Path | Feature Flag |
|------|------|-------------|
| Author Applications | `/staff/author-applications` | — |
| Settings | `/staff/indie-settings` | — |
| Authors | `/staff/indie-authors` | — |
| Content | `/staff/indie-content` | — |
| Collectible Cards | `/staff/indie-cards` | — |
| Financials | `/staff/indie-financials` | — |
| Analytics | `/staff/indie-analytics` | — |
| Audit Log | `/staff/indie-audit` | — |
| DMCA Review | `/staff/indie-dmca` | — |
| Verification Queue | `/staff/indie-verification` | — |
| Download Monitor | `/staff/indie-downloads` | — |
| Curation | `/staff/indie-curation` | — |

Category feature flag: `indie_platform_enabled` (hides entire sub-group when disabled).

### 4. Library
Three collapsible sub-groups. "Stuff we do."

**Programs:**

| Item | Path | Feature Flag |
|------|------|-------------|
| Events | `/staff/events` | `events_enabled` |
| Reading Programs | `/staff/admin/reading-programs` | `reading_programs_enabled` |
| Author AMAs | `/staff/admin/amas` | `ama_enabled` |
| Book Clubs | — | `book_clubs_enabled` |
| Storytime | — | `storytime_enabled` |
| Program Planning | `/staff/program-planning` | `events_enabled` |

**Services:**

| Item | Path | Feature Flag |
|------|------|-------------|
| Home Delivery | `/staff/home-delivery` | `home_delivery_enabled` |
| Interlibrary Loan | `/staff/interlibrary-loan` | `ill_enabled` |
| Makerspace | `/staff/makerspace` | `makerspace_enabled` |
| Rooms | `/staff/rooms` | `meeting_rooms_enabled` |
| Legal Help | `/staff/admin/legal` | `legal_services_enabled` |

**Team:**

| Item | Path | Feature Flag |
|------|------|-------------|
| Training | `/staff/training` | `training_modules_enabled` |
| My Goals | `/staff/strategic` | `board_features_enabled` |
| Message Board | `/staff/message-board` | — |
| Marketing Hub | `/staff/marketing-hub` | `ai_tools_enabled` |
| Shift Swap | `/staff/shift-swap` | `staff_scheduling_enabled` |

### 5. Board
No sub-groups. Director/Admin only.

| Item | Path | Feature Flag |
|------|------|-------------|
| Meetings | `/board/meetings` | — |
| Management | `/staff/admin/board` | — |
| Treasurer | `/staff/admin/board-treasurer` | — |
| Strategic Planning | `/staff/admin/strategic` | — |
| Financial Reports | `/staff/admin/financial` | — |
| Annual Reports | `/staff/admin/annual-reports` | — |
| Public Comments | `/staff/admin/board/public-comments` | — |

Category feature flag: `board_features_enabled` (hides entire category when disabled).

### 6. Reports
No sub-groups. Flat list.

| Item | Path | Feature Flag |
|------|------|-------------|
| Analytics | `/staff/admin/analytics` | — |
| Unified Reports | `/staff/reports/unified` | — |
| Financial | `/staff/admin/financial` | `financial_reports_enabled` |
| Circulation | `/staff/reports` | — |
| Usage Stats | `/staff/usage-statistics` | — |
| Attendance | `/staff/attendance` | `events_enabled` |

### 7. Admin
Seven collapsible sub-groups. All collapsed by default. Admin/Director only.

**People:**

| Item | Path |
|------|------|
| Users | `/staff/admin/users` |
| Staff Management | `/staff/admin/staff` |
| Patron Settings | `/staff/admin/patron-settings` |
| Staff Settings | `/staff/admin/staff-settings` |

**Communications:**

| Item | Path | Feature Flag |
|------|------|-------------|
| Email & Comms | `/staff/admin/email-notifications` | `email_notifications_enabled` |
| SMS Settings | `/staff/admin/sms` | `notifications_enabled` |
| Email Marketing | `/staff/admin/email-marketing` | `marketing_enabled` |
| Social Sharing | `/staff/admin/social-sharing` | — |
| Meta Tags | `/staff/admin/meta-tags` | — |

**System:**

| Item | Path |
|------|------|
| System Health | `/staff/admin/system-health` |
| Monitoring | `/staff/admin/monitoring` |
| API Status | `/staff/admin/api-status` |
| Cache Metrics | `/staff/admin/cache` |
| Storage | `/staff/admin/storage` |
| Search Engine | `/staff/admin/search-engine` |
| Virus Scanning | `/staff/admin/virus-scan` |
| Link Health | `/staff/admin/link-health` |

**Compliance:**

| Item | Path | Feature Flag |
|------|------|-------------|
| CIPA Compliance | `/staff/admin/cipa` | `compliance_enabled` |
| State Compliance | `/staff/admin/state-compliance` | `compliance_enabled` |
| Law Enforcement | `/staff/admin/law-enforcement` | `compliance_enabled` |
| Public Records | `/staff/admin/public-records` | `compliance_enabled` |
| Unified Compliance | `/staff/admin/unified-compliance` | `compliance_enabled` |
| Ban Tracker | `/staff/admin/ban-tracker` | `banned_books_tracking_enabled` |

**Integrations:**

| Item | Path | Feature Flag |
|------|------|-------------|
| SIP2 Self-Checkout | `/staff/admin/sip2` | `sip2_rfid_enabled` |
| EDI | `/staff/admin/edi` | `acquisition_enabled` |
| Z39.50 | `/staff/admin/z3950` | — |
| Library Migration | `/staff/admin/migration-project` | `migration_enabled` |
| Quick Import | `/staff/admin/migration` | `migration_enabled` |

**Emergency:**

| Item | Path | Feature Flag |
|------|------|-------------|
| Operations Dashboard | `/emergency-operations` | `emergency_services_enabled` |
| Closures | `/emergency-operations/closures` | `emergency_services_enabled` |
| Recovery | `/emergency-operations/recovery` | `emergency_services_enabled` |
| Insurance | `/emergency-operations/insurance` | `emergency_services_enabled` |
| Assessment | `/emergency-operations/assessment` | `emergency_services_enabled` |
| Community Hubs | `/emergency-operations/community-hubs` | `emergency_services_enabled` |

**Config:**

| Item | Path |
|------|------|
| Site Settings | `/staff/admin/settings` |
| Feature Flags | `/staff/admin/features` |
| Personalization | `/staff/admin/personalization` |
| System Limits | `/staff/admin/system-limits` |
| Circulation Rules | `/staff/admin/circulation-rules` |
| Security | `/staff/admin/security` |
| Material Costs | `/staff/admin/material-costs` |
| Financial Config | `/staff/admin/financial-config` |
| Scheduler | `/staff/admin/scheduler` |

## Access Mapping

Existing role profiles remapped to new category IDs:

```typescript
const ROLE_PROFILES = {
  front_desk:    ['dashboard', 'front_desk'],
  cataloger:     ['dashboard', 'front_desk', 'collection'],
  youth_services:['dashboard', 'library'],
  manager:       ['dashboard', 'front_desk', 'collection', 'library', 'reports'],
  admin:         ['dashboard', 'front_desk', 'collection', 'library', 'board', 'reports', 'admin'],
  board_member:  ['dashboard', 'board'],
}
```

No backend changes required — the sidebar filtering logic already checks `profileAbilities.has(categoryAccess)`.

## Interaction Design

### Collapsible Sub-groups
- Sub-groups in Collection, Library, and Admin render as a bold label with a chevron
- Clicking toggles open/close with a smooth height transition
- **Indie Platform** defaults collapsed (12 items is a lot)
- **All Admin sub-groups** default collapsed
- Collapse state persists in localStorage per user

### Visual Hierarchy
- **Top-level categories:** Icon + bold label, separated by subtle dividers
- **Sub-group headers:** Smaller bold text with chevron, indented slightly
- **Items:** Standard weight text, indented under sub-group
- **Active item:** Orange highlight (existing pattern)
- **Feature-gated hidden items:** Not rendered at all (no empty slots)

## Items Removed / Relocated

| Old Location | Item | New Location | Rationale |
|---|---|---|---|
| Daily Operations | Rooms | Library > Services | Not a daily circ task |
| Team | Reports | Reports (top-level) | Standalone category now |
| Team | Unified Reports | Reports (top-level) | Standalone category now |
| Team | Analytics | Reports (top-level) | Standalone category now |
| Admin System | AI Settings | Removed (duplicate) | Already in Admin Content as AI Controls |
| Admin System | AI Agents | Removed (duplicate) | Already in Admin Content as AI Controls sub-page |
| Admin System | Training Pipeline | Removed (duplicate) | Accessed through AI Controls |
| Admin Content | About Us | Admin > Config | It's a settings page |
| Admin Content | Databases | Admin > Config | It's a settings page |
| Admin Content | Recommendations | Admin > Config | It's a settings page |
| Admin Content | Semantic Search | Admin > Config | It's a settings page |
| Admin Content | Partnership Tiers | Library > Programs | Program-related |
| Admin Content | Reading Ambassadors | Library > Programs | Program-related |
| Admin Content | Reading Bundles | Library > Programs | Program-related |
| Admin Content | School Impact | Reports | It's a report |
| Admin Reports | Board items | Board (top-level) | Own category now |

## What This Achieves

| Metric | Before | After |
|---|---|---|
| Top-level categories | 9 | 7 |
| Max visible items (no scrolling) | 104 | ~7 (collapsed) to ~25 (one section open) |
| Duplicate items | 3 (AI Settings) | 0 |
| Front desk staff sees | 5+ categories | 2 (Dashboard + Front Desk) |
| Time to find circulation | Scan 9 categories | Always first section |
| Admin config items visible by default | 50+ | 7 sub-group headings |
