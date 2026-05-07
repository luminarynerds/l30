<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# API/Services Overlap Inventory

Canonical location: `frontend/src/api/`

## Migration complete

All 51 overlapping stems have been resolved. The deprecated `services/` files
have been deleted and all imports now point to the canonical `api/` tree.

### What was done
- 41 duplicate `services/` files deleted (api/ already had its own implementation)
- 5 api/ re-export shims replaced with actual implementations from services/
  (`manga-cataloging-api`, `pto-api`, `system-status-api`, `unified-compliance-api`, `staff-api`)
- `services/staff-api/` directory (15 modules) moved to `api/staff-api/`
- `services/staff/` directory (7 modules) deleted; needed exports inlined into `api/reports-api.ts`
- 19 component imports updated from `@/services/staff-api` to `@/api/staff-api`
- 4 api/ barrel exports updated to remove `../services/` references
- 1 test import updated (`learning-paths-api.test.ts`)

### Remaining services/ files (not overlapping, actively used)
- `services/dashboardApi.ts` - used by dashboard components
- `services/staff-search-service.ts` - used by AdvancedStaffSearchModal
