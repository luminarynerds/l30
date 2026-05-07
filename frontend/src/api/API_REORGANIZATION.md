<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# API Reorganization Guide

## Overview

This document describes the reorganization of the frontend API services from a flat, monolithic structure (113 fragmented files in `/services/`) to a clean, domain-organized architecture in `/api/`.

### Goals Achieved

- **Reduced complexity**: 113 fragmented files → 8 organized domain modules + shared APIs
- **Improved discoverability**: APIs grouped by business domain
- **Better maintainability**: Related APIs in dedicated directories
- **Cleaner imports**: Unified entry point with domain-based organization
- **Full backward compatibility**: All existing imports continue to work

## Directory Structure

```
/frontend/src/api/
├── domains/                     # Domain-specific API modules
│   ├── admin/                   # Administrative operations (board, strategic, compliance)
│   │   ├── index.ts            # Domain barrel export
│   │   ├── admin-analytics-api.ts
│   │   ├── board-api.ts
│   │   ├── board-committees-api.ts
│   │   ├── board-motions-api.ts
│   │   ├── board-public-comments-api.ts
│   │   ├── strategic-api.ts
│   │   ├── annual-reports-api.ts
│   │   ├── financial-reports-api.ts
│   │   ├── audit-log-api.ts
│   │   ├── acquisition-api.ts
│   │   ├── acquisition-po-api.ts
│   │   ├── material-cost-api.ts
│   │   ├── edi-api.ts
│   │   ├── cannabis-api.ts
│   │   ├── state-compliance-api.ts
│   │   └── volunteer-api.ts
│   │
│   ├── catalog/                 # Catalog management and search
│   │   ├── index.ts
│   │   ├── catalog-api.ts
│   │   ├── cataloging-api.ts
│   │   ├── z3950-cataloging-api.ts
│   │   ├── recommendations-api.ts
│   │   ├── linked-data-api.ts
│   │   ├── lcsh-api.ts
│   │   ├── unified-search-api.ts
│   │   └── gutenberg-api.ts
│   │
│   ├── circulation/             # Circulation operations (checkouts, holds)
│   │   ├── index.ts
│   │   ├── circulation-api.ts
│   │   ├── book-drop-api.ts
│   │   ├── overdrive-api.ts
│   │   └── sip2-api.ts
│   │
│   ├── content/                 # Content management (indie, reading, reviews)
│   │   ├── index.ts
│   │   ├── indie-api.ts
│   │   ├── reading-gamification-api.ts
│   │   ├── reading-minutes-api.ts
│   │   ├── reading-lists-public-api.ts
│   │   ├── reading-programs-api.ts
│   │   ├── staff-picks-api.ts
│   │   ├── review-response-api.ts
│   │   ├── social-sharing-api.ts
│   │   └── sharing-analytics-api.ts
│   │
│   ├── makerspace/              # Makerspace and equipment management
│   │   ├── index.ts
│   │   ├── makerspace-api.ts
│   │   ├── equipment-api.ts
│   │   ├── rfid-api.ts
│   │   ├── rfid-simulator-api.ts
│   │   ├── tech-booking-api.ts
│   │   └── staff-makerspace-api.ts
│   │
│   ├── patron/                  # Patron management
│   │   ├── index.ts
│   │   ├── patron-claims-returned-api.ts
│   │   ├── patron-communication-api.ts
│   │   ├── patron-segmentation-api.ts
│   │   └── card-applications-api.ts
│   │
│   ├── services/                # Community services
│   │   ├── index.ts
│   │   ├── home deliveryApi.ts
│   │   ├── outreach-api.ts
│   │   ├── staff-outreach-api.ts
│   │   ├── law-enforcement-api.ts
│   │   └── emergency-operations-api.ts
│   │
│   └── staff/                   # Staff operations
│       ├── index.ts
│       ├── staff-api.ts
│       ├── staff-fines-api.ts
│       ├── staff-rooms-api.ts
│       ├── shift-swap-api.ts
│       └── print-notices-api.ts
│
├── types/                       # Shared type definitions
│   └── (future consolidation)
│
├── utils/                       # Shared utilities
│   └── share-service.ts
│
├── client.ts                    # API client factory (centralized configuration)
├── types.ts                     # Shared base types (API_BASE, MessageResponse)
├── api.ts                       # Legacy re-export for backward compatibility
├── index.ts                     # Main barrel export (preferred entry point)
│
└── [re-export files]            # Root-level re-exports for domain APIs
    ├── admin-analytics-api.ts   → exports from ./domains/admin/
    ├── board-api.ts             → exports from ./domains/admin/
    ├── catalog-api.ts           → exports from ./domains/catalog/
    ├── circulation-api.ts        → exports from ./domains/circulation/
    ├── indie-api.ts             → exports from ./domains/content/
    ├── staff-api.ts             → exports from ./domains/staff/
    ├── makerspace-api.ts        → exports from ./domains/makerspace/
    └── ... (other re-exports)
```

## Import Patterns

### Recommended: Use Main Entry Point

```typescript
// ✅ PREFERRED - All exports available from single entry point
import {
  getPatronDetails,
  type Patron,
  api,
} from '@/api'

// Get data
const patron = await api.get('${API_BASE}/patrons/123')
```

### Also Available: Legacy Re-export Pattern

```typescript
// ✅ STILL WORKS - For backward compatibility
import { getPatronDetails, type Patron } from '@/api/staff-api'
import { createCatalogItem } from '@/api/catalog-api'
```

### Domain-Specific Imports (Advanced)

```typescript
// ✅ WORKS - Direct domain imports for clarity
import { type Patron } from '@/api/domains/staff/staff-api'
import { type CatalogItem } from '@/api/domains/catalog/catalog-api'
```

## Migration Guide for Existing Code

### Old Import Pattern
```typescript
// OLD ❌
import { getPatronDetails, type Patron } from '@/services/staff-api'
import { createCatalogItem } from '@/services/catalog-api'
import api from '@/services/api'
```

### New Import Pattern
```typescript
// NEW ✅
import { getPatronDetails, type Patron, createCatalogItem, api } from '@/api'

// OR for clarity on domain:
import { getPatronDetails, type Patron } from '@/api/staff-api'
import { createCatalogItem } from '@/api/catalog-api'
```

## Domain Organization Reference

### Admin Domain
**Purpose**: Administrative operations, board management, compliance, and strategic planning

**Key APIs**:
- Board management (board-api.ts)
- Strategic planning (strategic-api.ts)
- Financial reporting (financial-reports-api.ts)
- Acquisition & vendor management (acquisition-api.ts)
- Compliance & audit (audit-log-api.ts, state-compliance-api.ts)

### Catalog Domain
**Purpose**: Catalog management, search, and item discovery

**Key APIs**:
- Catalog operations (catalog-api.ts)
- Search functionality (unified-search-api.ts)
- Item recommendations (recommendations-api.ts)
- Cataloging/copy cataloging (cataloging-api.ts, z3950-cataloging-api.ts)
- Linked data and metadata (linked-data-api.ts, lcsh-api.ts)

### Circulation Domain
**Purpose**: Circulation operations including checkouts, holds, and returns

**Key APIs**:
- Main circulation (circulation-api.ts)
- Book drops (book-drop-api.ts)
- eBook management (overdrive-api.ts)
- ILS integration (sip2-api.ts)

### Content Domain
**Purpose**: Content management, indie authors, reading programs, and community engagement

**Key APIs**:
- Indie author platform (indie-api.ts)
- Reading gamification (reading-gamification-api.ts)
- Reading programs (reading-programs-api.ts)
- Social features (social-sharing-api.ts)

### Makerspace Domain
**Purpose**: Makerspace operations and equipment management

**Key APIs**:
- Makerspace management (makerspace-api.ts)
- Equipment tracking (equipment-api.ts)
- RFID integration (rfid-api.ts, rfid-simulator-api.ts)
- Tech bookings (tech-booking-api.ts)

### Patron Domain
**Purpose**: Patron management and patron-specific operations

**Key APIs**:
- Claims returned (patron-claims-returned-api.ts)
- Communication (patron-communication-api.ts)
- Segmentation (patron-segmentation-api.ts)
- Card applications (card-applications-api.ts)

### Services Domain
**Purpose**: Community services including outreach and special programs

**Key APIs**:
- Home Delivery delivery (home deliveryApi.ts)
- Outreach programs (outreach-api.ts)
- Emergency operations (emergency-operations-api.ts)
- Law enforcement coordination (law-enforcement-api.ts)

### Staff Domain
**Purpose**: Staff-specific operations and administrative functions

**Key APIs**:
- Staff management (staff-api.ts)
- Fines management (staff-fines-api.ts)
- Room/space management (staff-rooms-api.ts)
- Shift swaps (shift-swap-api.ts)

## Shared/Core APIs (Cross-Domain)

These APIs are shared across multiple domains and remain at the root level of `/api/`:

- **auth-api.ts** - Authentication and authorization
- **analytics-api.ts** - Analytics and reporting
- **notifications-api.ts** - Notification system
- **announcements-api.ts** - System announcements
- **events-api.ts** - Event management
- **community-api.ts** - Community features
- **collections-api.ts** - Favorites and collections
- **lifecycle-api.ts** - Patron lifecycle
- **library-agents-api.ts** - AI agents
- **streaming-api.ts** - Streaming services
- **branch-api.ts** - Location/branch information
- **And 30+ other cross-domain APIs**

## API Client Usage

### Unified API Helper

All API files import from a centralized `client.ts` which provides HTTP methods:

```typescript
import { api } from '@/api'

// GET
const data = await api.get('${API_BASE}/patrons/123')

// POST
const created = await api.post('${API_BASE}/patrons', {
  first_name: 'John',
  last_name: 'Doe',
})

// PUT
const updated = await api.put('${API_BASE}/patrons/123', {
  first_name: 'Jane',
})

// PATCH
const patched = await api.patch('${API_BASE}/patrons/123', {
  first_name: 'Jan',
})

// DELETE
await api.delete('${API_BASE}/patrons/123')
```

The `api` helper automatically:
- Includes the authentication token from memory (from `tokenStore`)
- Formats JSON request/response data
- Handles error responses
- Maintains XSS security by not using localStorage

## Benefits of This Organization

### 1. **Improved Discoverability**
- Developers can easily find APIs by domain
- Domain index files clearly show all available APIs in that domain
- Clear relationship between related APIs

### 2. **Better Maintainability**
- APIs are grouped by business logic
- Easier to understand domain-specific features
- Simplified code reviews for domain changes

### 3. **Clearer Dependencies**
- Reduced circular dependencies
- Easier to identify cross-domain dependencies
- Better for future API versioning

### 4. **Scalability**
- Can split into separate packages per domain if needed
- New domains can be added without affecting existing structure
- Easier to implement domain-level access control

### 5. **Full Backward Compatibility**
- All existing imports continue to work
- Gradual migration path for existing code
- No breaking changes to component code

## Future Improvements

### 1. **Type Consolidation** (Planned)
- Move domain-specific types to `@/api/types/[domain].ts`
- Create shared type utils in `@/api/types/shared.ts`
- Reduce duplicate type definitions across APIs

### 2. **API Consolidation** (Planned)
- Combine related APIs within domains (e.g., `admin/acquisition.ts` combining acquisition-api.ts and acquisition-po-api.ts)
- Reduce file count from ~60 to ~20 implementation files
- Better code organization within domains

### 3. **Client Configuration** (Future)
- Add request/response interceptors
- Implement retry logic
- Add request timeout handling
- Support for API versioning

### 4. **Documentation** (Future)
- Auto-generated API documentation from JSDoc comments
- Interactive API explorer
- Real-time example viewer

## Statistics

**Before Reorganization**:
- 113 individual API service files in `/frontend/src/services/`
- Scattered imports across 300+ component files
- Difficult to discover available APIs
- Largest files: staff-api.ts (3,684 lines), indie-api.ts (1,585 lines)

**After Reorganization**:
- 8 organized domain directories + shared core APIs
- 60 API implementation files in domain directories
- 47 re-export files at root level for backward compatibility
- Clear entry point via `/api/index.ts`
- All 300+ component imports updated
- Maintained full backward compatibility

## Questions and Support

For questions about the API organization:
1. Check this document first
2. Review domain index files (e.g., `domains/admin/index.ts`)
3. Look at examples in component files
4. Check type definitions in API files

## Related Files

- `/api/index.ts` - Main barrel export
- `/api/client.ts` - Centralized API client
- `/api/types.ts` - Shared base types
- `/api/domains/*/index.ts` - Domain barrel exports
