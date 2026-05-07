<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# API Reorganization - File Manifest

## Overview
This document lists all files created and reorganized as part of the API restructuring from `/services/` to `/api/`.

## Directory Structure

### Root Entry Points
- **`index.ts`** - Main barrel export (re-exports all domain APIs + shared APIs)
- **`api.ts`** - Legacy re-export for backward compatibility
- **`client.ts`** - Centralized API client factory with HTTP methods
- **`types.ts`** - Shared base types (API_BASE, MessageResponse)
- **`API_REORGANIZATION.md`** - Complete migration guide and reference

### Domain Directories (8 total)

#### `/domains/admin/` (17 files)
**Purpose**: Administrative operations, board management, compliance, acquisition

Implementation files:
- `admin-analytics-api.ts` - Admin dashboard analytics
- `board-api.ts` - Board management (3,684 lines - largest file)
- `board-committees-api.ts` - Committee management
- `board-motions-api.ts` - Board motions and resolutions
- `board-public-comments-api.ts` - Public comment management
- `strategic-api.ts` - Strategic planning
- `annual-reports-api.ts` - Annual report management
- `financial-reports-api.ts` - Financial reporting
- `audit-log-api.ts` - Audit logging
- `acquisition-api.ts` - Acquisition and fund management
- `acquisition-po-api.ts` - Purchase order management
- `material-cost-admin-api.ts` - Material cost administration
- `material-cost-api.ts` - Material cost tracking
- `edi-api.ts` - EDI integration
- `cannabis-api.ts` - Cannabis management (restricted access)
- `state-compliance-api.ts` - State compliance tracking
- `volunteer-api.ts` - Volunteer management
- `index.ts` - Domain barrel export

#### `/domains/catalog/` (8 files)
**Purpose**: Catalog management, search, recommendations, cataloging

Implementation files:
- `catalog-api.ts` - Core catalog operations
- `cataloging-api.ts` - Z39.50 copy cataloging
- `z3950-cataloging-api.ts` - Dedicated Z39.50 service
- `recommendations-api.ts` - Item recommendations
- `linked-data-api.ts` - Linked data operations
- `lcsh-api.ts` - Library of Congress Subject Headings
- `unified-search-api.ts` - Unified search functionality
- `gutenberg-api.ts` - Project Gutenberg integration
- `index.ts` - Domain barrel export

#### `/domains/circulation/` (4 files)
**Purpose**: Circulation operations (checkouts, holds, returns)

Implementation files:
- `circulation-api.ts` - Core circulation (checkouts, renewals, etc.)
- `book-drop-api.ts` - Book drop management
- `overdrive-api.ts` - OverDrive eBook integration
- `sip2-api.ts` - SIP2 ILS protocol integration
- `index.ts` - Domain barrel export

#### `/domains/content/` (9 files)
**Purpose**: Content management, indie authors, reading, social engagement

Implementation files:
- `indie-api.ts` - Indie author platform (1,585 lines - 2nd largest)
- `reading-gamification-api.ts` - Reading gamification features
- `reading-minutes-api.ts` - Reading time tracking
- `reading-lists-public-api.ts` - Public reading list discovery
- `reading-programs-api.ts` - Reading program management
- `staff-picks-api.ts` - Staff recommendations
- `review-response-api.ts` - Review responses
- `social-sharing-api.ts` - Social sharing features
- `sharing-analytics-api.ts` - Sharing analytics
- `index.ts` - Domain barrel export

#### `/domains/makerspace/` (6 files)
**Purpose**: Makerspace operations, equipment, RFID, tech bookings

Implementation files:
- `makerspace-api.ts` - Core makerspace management
- `equipment-api.ts` - Equipment tracking (1,496 lines)
- `rfid-api.ts` - RFID integration
- `rfid-simulator-api.ts` - RFID simulator
- `tech-booking-api.ts` - Tech booking system
- `staff-makerspace-api.ts` - Staff makerspace operations
- `index.ts` - Domain barrel export

#### `/domains/patron/` (4 files)
**Purpose**: Patron management and patron-specific operations

Implementation files:
- `patron-claims-returned-api.ts` - Claims returned (disputed items)
- `patron-communication-api.ts` - Patron communication
- `patron-segmentation-api.ts` - Patron segmentation and tagging
- `card-applications-api.ts` - Card application management
- `index.ts` - Domain barrel export

#### `/domains/services/` (5 files)
**Purpose**: Community services (home delivery, outreach, emergency)

Implementation files:
- `home deliveryApi.ts` - Home Delivery delivery service
- `outreach-api.ts` - Outreach program management
- `staff-outreach-api.ts` - Staff outreach operations
- `law-enforcement-api.ts` - Law enforcement coordination (restricted)
- `emergency-operations-api.ts` - Emergency operations
- `index.ts` - Domain barrel export

#### `/domains/staff/` (5 files)
**Purpose**: Staff-specific operations and administrative functions

Implementation files:
- `staff-api.ts` - Core staff operations (3,684 lines - largest file)
- `staff-fines-api.ts` - Patron fines management
- `staff-rooms-api.ts` - Room/space management
- `shift-swap-api.ts` - Shift swap operations
- `print-notices-api.ts` - Print notice generation
- `index.ts` - Domain barrel export

### Utilities Directory
- **`utils/share-service.ts`** - Shared service utilities (previously contentFlagService.ts)

### Root-Level Re-export Files (47 files)
These files enable backward compatibility by re-exporting from domain implementations:

**Re-exports from domain directories** (organized by domain):

Admin domain re-exports:
- `admin-analytics-api.ts` → exports from `./domains/admin/`
- `board-api.ts` → exports from `./domains/admin/`
- `board-committees-api.ts` → exports from `./domains/admin/`
- `board-motions-api.ts` → exports from `./domains/admin/`
- `board-public-comments-api.ts` → exports from `./domains/admin/`
- `strategic-api.ts` → exports from `./domains/admin/`
- `annual-reports-api.ts` → exports from `./domains/admin/`
- `financial-reports-api.ts` → exports from `./domains/admin/`
- `audit-log-api.ts` → exports from `./domains/admin/`
- `acquisition-api.ts` → exports from `./domains/admin/`
- `acquisition-po-api.ts` → exports from `./domains/admin/`
- `material-cost-admin-api.ts` → exports from `./domains/admin/`
- `material-cost-api.ts` → exports from `./domains/admin/`
- `edi-api.ts` → exports from `./domains/admin/`
- `cannabis-api.ts` → exports from `./domains/admin/`
- `state-compliance-api.ts` → exports from `./domains/admin/`
- `volunteer-api.ts` → exports from `./domains/admin/`

Catalog domain re-exports:
- `catalog-api.ts` → exports from `./domains/catalog/`
- `cataloging-api.ts` → exports from `./domains/catalog/`
- `z3950-cataloging-api.ts` → exports from `./domains/catalog/`
- `recommendations-api.ts` → exports from `./domains/catalog/`
- `linked-data-api.ts` → exports from `./domains/catalog/`
- `lcsh-api.ts` → exports from `./domains/catalog/`
- `unified-search-api.ts` → exports from `./domains/catalog/`
- `gutenberg-api.ts` → exports from `./domains/catalog/`

Circulation domain re-exports:
- `circulation-api.ts` → exports from `./domains/circulation/`
- `book-drop-api.ts` → exports from `./domains/circulation/`
- `overdrive-api.ts` → exports from `./domains/circulation/`
- `sip2-api.ts` → exports from `./domains/circulation/`

Content domain re-exports:
- `indie-api.ts` → exports from `./domains/content/`
- `reading-gamification-api.ts` → exports from `./domains/content/`
- `reading-minutes-api.ts` → exports from `./domains/content/`
- `reading-lists-public-api.ts` → exports from `./domains/content/`
- `reading-programs-api.ts` → exports from `./domains/content/`
- `staff-picks-api.ts` → exports from `./domains/content/`
- `review-response-api.ts` → exports from `./domains/content/`
- `social-sharing-api.ts` → exports from `./domains/content/`
- `sharing-analytics-api.ts` → exports from `./domains/content/`

Makerspace domain re-exports:
- `makerspace-api.ts` → exports from `./domains/makerspace/`
- `equipment-api.ts` → exports from `./domains/makerspace/`
- `rfid-api.ts` → exports from `./domains/makerspace/`
- `rfid-simulator-api.ts` → exports from `./domains/makerspace/`
- `tech-booking-api.ts` → exports from `./domains/makerspace/`
- `staff-makerspace-api.ts` → exports from `./domains/makerspace/`

Patron domain re-exports:
- `patron-claims-returned-api.ts` → exports from `./domains/patron/`
- `patron-communication-api.ts` → exports from `./domains/patron/`
- `patron-segmentation-api.ts` → exports from `./domains/patron/`
- `card-applications-api.ts` → exports from `./domains/patron/`

Services domain re-exports:
- `home deliveryApi.ts` → exports from `./domains/services/`
- `outreach-api.ts` → exports from `./domains/services/`
- `staff-outreach-api.ts` → exports from `./domains/services/`
- `law-enforcement-api.ts` → exports from `./domains/services/`
- `emergency-operations-api.ts` → exports from `./domains/services/`

Staff domain re-exports:
- `staff-api.ts` → exports from `./domains/staff/`
- `staff-fines-api.ts` → exports from `./domains/staff/`
- `staff-rooms-api.ts` → exports from `./domains/staff/`
- `shift-swap-api.ts` → exports from `./domains/staff/`
- `print-notices-api.ts` → exports from `./domains/staff/`

### Core/Shared APIs (47 files at root level)
These are cross-domain APIs available at `/api/` root, also re-exported in `index.ts`:

Core infrastructure:
- `auth-api.ts` - Authentication
- `api-status-api.ts` - API status monitoring
- `organization-features-api.ts` - Feature toggles

Communication & notifications:
- `announcements-api.ts` - Announcements
- `notifications-api.ts` - Notification system
- `sms-api.ts` - SMS notifications
- `events-api.ts` - Events and calendar

Community & engagement:
- `community-api.ts` - Community features
- `collections-api.ts` - Favorites and collections
- `social-sharing-api.ts` - Social sharing

Learning & development:
- `learning-api.ts` - Learning management
- `learning-paths-api.ts` - Learning paths
- `certificates-api.ts` - Certificates
- `courses-api.ts` - Courses
- `training-api.ts` - Staff training

Content & discovery:
- `library-agents-api.ts` - AI agents
- `streaming-api.ts` - Streaming services (Palace Project, Kanopy)
- `knowledge-base-api.ts` - Knowledge base

Data management & reporting:
- `analytics-api.ts` - Analytics
- `databases-api.ts` - Database access
- `database-subscriptions-api.ts` - Database subscriptions
- `consortium-api.ts` - Consortium management
- `reports-api.ts` - Report generation
- `usage-statistics-api.ts` - Usage statistics

Location & branch:
- `branch-api.ts` - Branch/location info

Legal & compliance:
- `legal-api.ts` - Legal resources
- `book-challenges-api.ts` - Book challenges
- `public-records-api.ts` - Public records (FOIA)
- `cipa-compliance-api.ts` - CIPA compliance

AI & automation:
- `ai-settings-api.ts` - AI configuration
- `ai-tools-api.ts` - AI tools

Inventory & operations:
- `inventory-api.ts` - Inventory management
- `lifecycle-api.ts` - Patron lifecycle

Utilities:
- `support-api.ts` - Support features
- `tech-support-api.ts` - Technical support
- `marketing-api.ts` - Marketing features
- `onboarding-api.ts` - Onboarding
- `privacy-api.ts` - Privacy settings
- `releases-api.ts` - Release management
- `monitoring-api.ts` - System monitoring
- `link-health-api.ts` - Link health checking
- `sparql-api.ts` - SPARQL endpoint
- `guide-feedback-api.ts` - Guide feedback
- `contentFlagService.ts` - Content flagging

## File Statistics

### Total Files
- Domain implementation files: 58
- Re-export files: 47
- Root entry points: 5 (index.ts, api.ts, client.ts, types.ts, API_REORGANIZATION.md)
- Utility files: 1 (share-service.ts)
- **Total: 111 files**

### By Domain
| Domain | Files | Purpose |
|--------|-------|---------|
| Admin | 17 | Board, strategic, compliance, acquisition |
| Catalog | 8 | Catalog, search, recommendations |
| Circulation | 4 | Checkouts, holds, returns |
| Content | 9 | Indie, reading, social, gamification |
| Makerspace | 6 | Equipment, RFID, tech bookings |
| Patron | 4 | Patron management, segmentation |
| Services | 5 | Home Delivery, outreach, emergency |
| Staff | 5 | Staff operations, fines, rooms |
| **Subtotal** | **58** | Implementation files |
| **Root Level** | **47** | Re-exports + core APIs + entry points |

### Largest Files (Implementation)
1. `staff-api.ts` - 3,684 lines
2. `indie-api.ts` - 1,585 lines
3. `makerspace-api.ts` - 1,496 lines
4. `legal-api.ts` - 1,357 lines
5. `board-api.ts` - ~900 lines

## File Organization Rules

### What Goes in Each Domain
- **Admin**: Administrative tools, board, compliance, acquisition, reporting
- **Catalog**: Cataloging, search, recommendations, metadata
- **Circulation**: Checkouts, holds, returns, eBook integration
- **Content**: Reading, social, gamification, indie authors, reviews
- **Makerspace**: Equipment, RFID, tech bookings, reservations
- **Patron**: Patron-specific operations, segmentation, cards
- **Services**: Community services, outreach, emergency operations
- **Staff**: Staff-specific tools, fines, rooms, shifts

### What Stays at Root
- Authentication and authorization
- Cross-domain utilities (collections, notifications, announcements)
- Analytics and reporting (domain-agnostic)
- Configuration and feature toggles
- Streaming services, legal resources, compliance

## Import Patterns

### Re-export File Pattern
Each re-export file follows this pattern:
```typescript
export * from './domains/[domain]/[api-name]'
```

Example:
```typescript
// /api/staff-api.ts
export * from './domains/staff/staff-api'
```

### Domain Index Pattern
Each domain has an `index.ts`:
```typescript
// /api/domains/[domain]/index.ts
export * from './api-name-1'
export * from './api-name-2'
// ... etc
```

### Main Index Pattern
The main `/api/index.ts` re-exports:
```typescript
export * from './types'
export { api } from './api'
export * from './domains/patron'
export * from './domains/circulation'
// ... all other domains and root-level APIs
```

## Backward Compatibility Chain

Example flow from component to implementation:

```
Component:
import { getPatrons } from '@/api/staff-api'

↓

Root re-export (/api/staff-api.ts):
export * from './domains/staff/staff-api'

↓

Domain index (/api/domains/staff/index.ts):
export * from './staff-api'

↓

Implementation (/api/domains/staff/staff-api.ts):
export function getPatrons() { ... }

↓

Also available via main entry:
import { getPatrons } from '@/api'
```

## Documentation References

For more information:
- `/api/API_REORGANIZATION.md` - Complete migration guide
- `/domains/*/index.ts` - Domain-specific API lists
- Commit message - Technical details of changes
- This file - File manifest and organization

## Summary

The API reorganization creates a clear, hierarchical structure:
- **58 implementation files** organized in 8 domain directories
- **47 re-export files** for backward compatibility
- **5 entry points** (index.ts, api.ts, client.ts, types.ts, README)
- **Full backward compatibility** maintained
- **Clear separation** of concerns by business domain
- **Foundation** for future consolidation and enhancements
