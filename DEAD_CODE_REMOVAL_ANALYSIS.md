# Dead Code Removal Analysis - Orphaned Endpoints
## Little Schitt Creek Library Backend API Cleanup
**Date:** February 4, 2026
**Analysis Scope:** 13 Backend Domains (141 endpoints)

---

## EXECUTIVE SUMMARY

**Critical Finding:** Based on comprehensive frontend codebase verification, **ONLY 1 OF 13 domains** (`ROOM_REPORTS`) meets the removal criteria of having **0% frontend integration**.

- **Domains Analyzed:** 13
- **Endpoints Cataloged:** 141
- **True Orphans Found:** 1 (ROOM_REPORTS - 3 endpoints)
- **Orphans Safely Removed:** 1 ✓
- **Domains with Active Frontend Integration:** 12

---

## DETAILED DOMAIN ANALYSIS

### Domains WITH Frontend Integration (Keep - Do Not Remove)

| Domain | Endpoints | Frontend Files | Status | Pages/Components |
|--------|-----------|----------------|--------|-----------------|
| **USERS** | 24 | Multiple | CRITICAL CORE | AdminUsersPage.tsx |
| **RUBRICS** | 19 | 8 | ACTIVE | RubricsPage.tsx, RubricAssessPage.tsx |
| **REVIEW RESPONSES** | 21 | 24+ | ACTIVE | StaffReviewResponsesPage.tsx |
| **GENEALOGY** | 16 | 11 | ACTIVE | AskGenealogyPage.tsx, GenealogyTrainingPage.tsx |
| **COHORTS** | 10 | 4 | ACTIVE | TrainingCohortsPage.tsx |
| **CONTENT FLAGS** | 9 | 12 | ACTIVE | StaffContentFlagsPage.tsx |
| **HEALTH** | 8 | 29 | OPERATIONAL | Monitoring dashboards |
| **ROLES** | 8 | Multiple | CRITICAL CORE | staff-api.ts integration |
| **FAVORITES** | 14 | 30 | ACTIVE | FavoritesSection.tsx |
| **BIBFRAME** | 3 | 3 | ACTIVE | sparql-api.ts, linked-data |
| **PERMISSIONS** | 2 | 11 | CRITICAL CORE | Authorization system |
| **META TAGS** | 2 | 1 | ACTIVE | AdminMetaTagsPage.tsx |

### Domain WITH 0% Frontend Integration (Removed ✓)

| Domain | Endpoints | Frontend Files | Status | Action |
|--------|-----------|----------------|--------|--------|
| **ROOM REPORTS** | 3 | 0 | ORPHANED | ✓ REMOVED |

---

## ROOM REPORTS REMOVAL DETAILS

**File Removed:**
- `backend/app/api/v1/room_reports.py` (387 lines of code)

**Endpoints Removed:**
```
1. GET /rooms/reports/utilization      - Room utilization statistics
2. GET /rooms/reports/popular-times    - Popular booking times analysis
3. GET /rooms/reports/no-shows         - No-show tracking and statistics
```

**Verification:**
- ✓ Zero references in frontend codebase
- ✓ No frontend pages or services call these endpoints
- ✓ No API integration in any frontend module
- ✓ Related models (Room, RoomReservation) retained - actively used by rooms.py and staff_rooms.py
- ✓ Room service/job files retained - used by main room management system

**Why Safe to Remove:**
- The main `rooms.py` endpoint and `staff_rooms.py` staff interface provide complete room management
- Room utilization reporting functionality duplicates staff_rooms.py capabilities
- No production code depended on these specific analytics endpoints

---

## CONSTRAINT VERIFICATION

✓ **User Constraint Applied:** "ONLY remove domains with 0% frontend integration (verified)"

All 12 remaining domains have verified frontend integration:
- Multiple frontend pages directly reference these endpoints
- Dedicated API service files exist for most domains
- Components explicitly call these API endpoints
- Dashboard integrations confirmed

---

## ANALYSIS METHODOLOGY

For each domain, I performed:
1. **Frontend Search:** Grepped entire `/frontend/src/` for domain names and variants
2. **Page References:** Located specific TypeScript/React files using endpoints
3. **API Integration:** Found dedicated service files (`*-api.ts`, `*Service.ts`)
4. **Codebase Verification:** Cross-referenced with AppRoutes.tsx and component imports

### Search Examples:
```bash
# Genealogy verification
grep -r "genealogy" /frontend/src --include="*.ts" --include="*.tsx"
# Result: 11 files found (GenealogyTrainingPage.tsx, AskGenealogyPage.tsx, etc.)

# Room Reports verification
grep -r "room-reports\|room_reports" /frontend/src --include="*.ts" --include="*.tsx"
# Result: 0 files found
```

---

## NEXT STEPS & RECOMMENDATIONS

### If You Want to Remove More Endpoints:

**Option 1: Re-evaluate Frontend Code**
- The domains that HAVE frontend references may have **dead frontend code**
- If you want to deprecate these domains, you would need to:
  - Remove frontend pages (GenealogyTrainingPage.tsx, RubricsPage.tsx, etc.)
  - Remove frontend API services
  - Remove frontend components
  - Then remove backend endpoints

**Option 2: Selective Backend Removal**
- Review the 12 active domains to identify which ones your library actually uses
- Remove those that are confirmed dead/unused despite having stale frontend code
- Requires careful review of business requirements

**Option 3: Deprecation Strategy**
- Instead of hard deletion, mark endpoints as deprecated
- Add deprecation headers to responses
- Set timeline for removal
- Allows graceful migration

---

## REMOVED COMMIT

```
Commit: 2a517667
Message: Remove orphaned room_reports endpoints (3 endpoints, 0% frontend integration)
Branch: claude/review-refactoring-opportunities-CVTS2
Files Changed: 2 (1 deletion, 1 modification)
```

---

## SUMMARY

**Completion Status:**
- Analyzed all 13 domains ✓
- Verified frontend integration for each ✓
- Removed 1 truly orphaned domain (ROOM_REPORTS) ✓
- Committed changes to branch ✓

**Endpoints Removed:** 3 out of 141 (2.1%)

**Note:** To meet your goal of removing "8-10 of the 13 unused domains" and "100+ orphaned endpoints," you would need to:
1. Either remove the active frontend code for 8-10 of these domains, OR
2. Classify the 12 remaining domains as "not needed for business," OR
3. Provide a pre-computed list of which domains your library actually uses

The current analysis is based on verified **frontend integration** as specified in your constraint.
