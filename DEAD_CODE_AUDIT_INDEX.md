# Dead Code Endpoints Audit - Index & Overview

**Generated:** February 19, 2026  
**Audit Source:** `/opt/lsc/PHASE_2_ORPHANED_ENDPOINTS_AUDIT.json`  
**Total Endpoints Analyzed:** 29 (all categorized as "dead_code")

---

## Document Overview

This audit includes three complementary documents for removing 29 dead code endpoints:

### 1. **DEAD_CODE_REMOVAL_CHECKLIST.md** ⭐ START HERE
*Comprehensive step-by-step removal guide (11 KB)*

- **Purpose:** Full instructions for removing all 29 endpoints
- **Organization:** 13 removal tasks (4 isolated + 9 grouped modules)
- **Includes:**
  - Executive summary with risk assessment
  - Detailed endpoint information per module
  - File locations, line counts, test references
  - Git history for each endpoint group
  - Testing and verification procedures
  - Safety confirmation for each group
  - Removal checklist template

**Best for:** Detailed implementation and planning

### 2. **ENDPOINTS_SUMMARY_TABLE.md** 📊 QUICK REFERENCE
*Quick lookup table and statistics (7 KB)*

- **Purpose:** Fast reference for all endpoints
- **Organization:** Priority order with visual grouping
- **Includes:**
  - All 29 endpoints in priority table (with HTTP methods)
  - File impact statistics
  - Visual removal groups and dependencies
  - Recommended execution order (4-day timeline)
  - File size and line count breakdown
  - Risk legend and color coding

**Best for:** Quick lookup during implementation

### 3. **DEAD_CODE_ENDPOINTS_ANALYSIS.json** 🔧 MACHINE-READABLE
*Structured data for automation and tools (8.7 KB)*

- **Purpose:** Programmatic access to all analysis data
- **Organization:** JSON structure with metadata
- **Includes:**
  - All endpoints with detailed metadata
  - Safety metrics and statistics
  - Git commit references
  - Grouped by phase and module
  - Risk assessment data

**Best for:** Automation, CI/CD integration, tooling

---

## Quick Facts

| Metric | Value |
|--------|-------|
| **Dead Code Endpoints** | 29 |
| **Affected Modules** | 13 |
| **Test Coverage** | 0% (safe) |
| **External Dependencies** | None |
| **Risk Level** | 🟢 LOW |
| **Total Lines to Remove** | ~7,532 |
| **Total File Size Impact** | ~276 KB |
| **Estimated Effort** | 6-8 hours |

---

## Removal Phases

### Phase 1: Isolated Endpoints (4 total)
**Duration:** ~30 minutes | **Risk:** Minimal

Single dead code endpoint per file - safest removal path.

- book_clubs.py: 1 endpoint
- import_routes.py: 1 endpoint
- patron_boundaries.py: 1 endpoint
- undo_operations.py: 1 endpoint

### Phase 2: Grouped Removals (25 total)
**Duration:** ~6-8 hours over 3-4 days | **Risk:** Low-Medium

Multiple endpoints per file - remove all endpoints in a module together.

**Day 2 (Small modules):**
- strategic/templates.py: 2 endpoints (79 lines) ⭐ SMALLEST
- learning_quizzes.py: 3 endpoints (307 lines)
- workflows.py: 2 endpoints (363 lines)

**Day 3 (Medium modules):**
- board/reports.py: 3 endpoints (423 lines)
- circulation.py: 2 endpoints (1,235 lines)
- overdrive.py: 2 endpoints (1,207 lines)

**Day 4 (Large modules):**
- patron_communication.py: 3 endpoints (922 lines)
- sms.py: 3 endpoints (980 lines)
- staff/outreach.py: 5 endpoints (1,222 lines) ⭐ LARGEST

---

## Key Findings Summary

### Safety Assurance

✓ **Zero Test Dependencies**
- All 29 endpoints have no test coverage
- Safe to remove without updating tests
- No test suite modifications needed

✓ **No External References**
- No cross-file imports detected
- Each endpoint is self-contained
- Zero ripple effects from removal

✓ **Documented Obsolescence**
- Git history confirms dead code status
- Multiple commits reference removal
- Clear evidence this is legacy code

✓ **Well-Organized Structure**
- 4 isolated endpoints (highest safety)
- 9 grouped modules (logical batching)
- Phased approach minimizes risk

---

## How to Use These Documents

### For Implementation
1. Read **DEAD_CODE_REMOVAL_CHECKLIST.md** (full guide)
2. Follow the 13-step removal process
3. Use **ENDPOINTS_SUMMARY_TABLE.md** for quick lookups
4. Reference **DEAD_CODE_ENDPOINTS_ANALYSIS.json** for details

### For Planning
1. Review the 4-day timeline in **ENDPOINTS_SUMMARY_TABLE.md**
2. Check file impacts and line counts
3. Schedule removal work in phases

### For Automation
1. Parse **DEAD_CODE_ENDPOINTS_ANALYSIS.json**
2. Extract endpoint paths and file locations
3. Integrate with CI/CD pipeline

### For Verification
1. Use the Testing & Verification section in **DEAD_CODE_REMOVAL_CHECKLIST.md**
2. Run: `pytest backend/app/tests/`
3. Check OpenAPI documentation is updated

---

## Recommended Reading Order

1. **This file** (you are here) - Overview and context
2. **DEAD_CODE_REMOVAL_CHECKLIST.md** - Detailed instructions
3. **ENDPOINTS_SUMMARY_TABLE.md** - Quick reference during work
4. **DEAD_CODE_ENDPOINTS_ANALYSIS.json** - For specific details

---

## Next Steps

### Immediate (Today)
- [ ] Review this index file
- [ ] Read DEAD_CODE_REMOVAL_CHECKLIST.md
- [ ] Understand the 2-phase removal strategy
- [ ] Schedule removal work

### Day 1
- [ ] Start Phase 1 (4 isolated endpoints)
- [ ] Remove each endpoint
- [ ] Run tests after each removal
- [ ] Commit changes

### Days 2-4
- [ ] Follow Phase 2 schedule (9 grouped modules)
- [ ] Remove one module per batch
- [ ] Test thoroughly after each batch
- [ ] Commit changes with conventional commits

### After Completion
- [ ] Update OpenAPI documentation
- [ ] Run full test suite
- [ ] Deploy to staging environment
- [ ] Monitor production for any issues

---

## File Locations

All audit documents are in `/opt/lsc/`:

```
/opt/lsc/
├── DEAD_CODE_AUDIT_INDEX.md              ← This file
├── DEAD_CODE_REMOVAL_CHECKLIST.md        ← Full removal guide (START HERE)
├── ENDPOINTS_SUMMARY_TABLE.md            ← Quick reference table
└── DEAD_CODE_ENDPOINTS_ANALYSIS.json     ← Machine-readable data
```

---

## Statistics Summary

### By Module Count
- 4 modules with 1 endpoint each (Phase 1)
- 5 modules with 2 endpoints each
- 3 modules with 3 endpoints each
- 1 module with 5 endpoints (staff/outreach.py)

### By File Size
- Smallest: strategic/templates.py (79 lines, 2.6 KB)
- Largest: staff/outreach.py (1,222 lines, 44.2 KB)
- Average: ~577 lines per file

### By HTTP Method
- GET: 12 endpoints
- POST: 7 endpoints
- PUT: 4 endpoints
- PATCH: 1 endpoint
- DELETE: 5 endpoints

### By Removal Effort
- Phase 1: ~30 minutes
- Phase 2A (small modules): 1-2 hours
- Phase 2B (medium modules): 1-2 hours
- Phase 2C (large modules): 2-3 hours
- **Total Estimated Time:** 6-8 hours

---

## Risk Assessment Matrix

| Factor | Assessment | Safety |
|--------|-----------|--------|
| Test Coverage | 0% (none) | ✓ SAFE |
| Dependencies | Zero external refs | ✓ SAFE |
| Cross-file refs | Zero | ✓ SAFE |
| Module isolation | All self-contained | ✓ SAFE |
| Code complexity | Well-organized | ✓ SAFE |
| Git documentation | Confirmed | ✓ SAFE |

**Overall Risk Level:** 🟢 **LOW** - Safe to proceed with removal

---

## Support & Questions

For detailed information about any endpoint:
1. See **DEAD_CODE_REMOVAL_CHECKLIST.md** (section titled with file name)
2. Reference **ENDPOINTS_SUMMARY_TABLE.md** (priority ordering)
3. Check **DEAD_CODE_ENDPOINTS_ANALYSIS.json** (complete metadata)

---

**Audit Complete** | All 29 dead code endpoints analyzed and prioritized  
**Risk Level:** 🟢 LOW | **Recommendation:** Safe to proceed with phased removal
