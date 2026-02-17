# Orphaned Endpoints by Module

Breakdown of 2,350 orphaned endpoints organized by backend module.

**Generated:** 2026-02-17
**Data Source:** PHASE_2_ORPHANED_ENDPOINTS_AUDIT.json

## Executive Summary

- **Total orphaned endpoints:** 2,350 (88.1% of 2,668 total)
- **Modules with orphaned endpoints:** 184
- **Average orphaned per module:** 12.8 endpoints
- **Median orphaned per module:** 6 endpoints
- **Modules with >40 orphaned:** 5 modules (2.7% of modules, 11% of orphaned endpoints)
- **Modules with 20-40 orphaned:** ~35 modules (19% of modules, 43% of orphaned endpoints)
- **Modules with <10 orphaned:** ~86 modules (47% of modules, 10% of orphaned endpoints)

## Distribution Analysis

### High-Orphan Modules (>40 endpoints)

These 5 modules contain 260+ orphaned endpoints (11% of total orphaned endpoints).

#### 1. cannabis_strains.py - 67 orphaned endpoints
**Status:** Unclear - requires manual review
**Category breakdown:**
- Unclear: 67 endpoints (100%)

**Analysis:**
This appears to be a specialized domain module. Possible explanations:
- Feature developed but not yet connected to UI
- Backend API for future mobile app
- Third-party integration endpoints
- Experimental/pilot feature

**Risk of removal:** UNKNOWN - requires domain expert review
**Recommendation:**
1. Consult with product team about cannabis strain tracking feature
2. Check for mobile app or third-party integration plans
3. Review feature roadmap and business requirements
4. If feature is abandoned, mark for removal
5. If feature is planned, document and protect endpoints

**Estimated review time:** 4-6 hours

---

#### 2. staff_makerspace.py - 57 orphaned endpoints
**Status:** Unclear - requires manual review
**Category breakdown:**
- Unclear: 57 endpoints (100%)

**Analysis:**
Staff-facing makerspace management module with high orphan rate.
Possible explanations:
- Admin/staff UI uses different routing
- Mobile or tablet interface for makerspace staff
- Backend operations triggered by external systems
- Feature partially implemented

**Risk of removal:** MEDIUM - likely staff-critical features
**Recommendation:**
1. Review with makerspace/staff operations team
2. Check for tablet/mobile staff apps
3. Verify actual usage in production logs
4. Document all staff-facing workflows
5. Keep critical endpoints, remove dead code

**Estimated review time:** 5-7 hours

---

#### 3. staff_lost_damaged.py - 47 orphaned endpoints
**Status:** Unclear - requires manual review
**Category breakdown:**
- Unclear: 47 endpoints (100%)

**Analysis:**
Lost and damaged items tracking for staff. High orphan count suggests:
- Staff-only administrative interface
- Backend processing workflows
- Integration with circulation/inventory systems
- Batch processing endpoints

**Risk of removal:** MEDIUM-HIGH - likely operational
**Recommendation:**
1. Consult circulation/inventory teams
2. Check for batch processing jobs
3. Review integration points with ILS
4. Verify staff workflow requirements
5. Document all operational endpoints

**Estimated review time:** 4-6 hours

---

#### 4. branches.py - 45 orphaned endpoints
**Status:** Mixed - contains dead code and unclear endpoints
**Category breakdown:**
- Internal only: 8 endpoints (18%)
- Unclear: 45 endpoints (82%)

**Analysis:**
Branch management with system-level endpoints. Split between:
- System management (8 internal endpoints) - likely critical
- Branch operations (45 unclear) - needs review

**Risk of removal:**
- Internal endpoints: HIGH risk (system-critical)
- Unclear endpoints: MEDIUM risk (operational features)

**Recommendation:**
1. **Protect** 8 internal/system endpoints immediately
2. Review 45 unclear endpoints with branch operations team
3. Check for multi-branch consortium features
4. Verify system integration points
5. Document branch hierarchy and system architecture

**Estimated review time:** 5-8 hours

---

#### 5. equipment.py - 42 orphaned endpoints
**Status:** Unclear - requires manual review
**Category breakdown:**
- Unclear: 42 endpoints (100%)

**Analysis:**
Equipment/asset management module with high orphan rate.
Possible explanations:
- Asset tracking backend processes
- Integration with RFID/barcode systems
- Mobile app for equipment checkout
- Inventory management workflows

**Risk of removal:** MEDIUM - likely operational
**Recommendation:**
1. Review with facilities/equipment team
2. Check for RFID reader integrations
3. Verify mobile checkout app usage
4. Document asset tracking workflows
5. Keep operational endpoints, remove unused

**Estimated review time:** 4-6 hours

---

**Total for high-orphan modules:**
- Modules: 5
- Endpoints: 260
- Review time: 22-33 hours
- Risk: MEDIUM to HIGH
- Action: Manual review with domain experts

---

## Medium-Orphan Modules (20-40 endpoints)

These ~35 modules contain approximately 980 orphaned endpoints (43% of total).

### Top 15 Medium-Orphan Modules

#### 6. print_notices.py - 39 orphaned endpoints
**Categories:**
- Incomplete feature: 2 endpoints (5%)
- Unclear: 39 endpoints (95%)

**Analysis:** Print notice batch processing with some incomplete features
**Risk:** MEDIUM
**Action:** Complete 2 incomplete features, review remaining 37

---

#### 7. rfid.py - 37 orphaned endpoints
**Categories:**
- Unclear: 37 endpoints (100%)

**Analysis:** RFID reader integration - likely backend-only
**Risk:** HIGH (hardware integration)
**Action:** Verify RFID reader usage, document all endpoints

---

#### 8. storytime.py - 36 orphaned endpoints
**Categories:**
- Unclear: 36 endpoints (100%)

**Analysis:** Children's programming/storytime management
**Risk:** MEDIUM
**Action:** Review with youth services team

---

#### 9. usage_statistics.py - 35 orphaned endpoints
**Categories:**
- Unclear: 35 endpoints (100%)

**Analysis:** Analytics/reporting backend - likely scheduled jobs
**Risk:** MEDIUM-HIGH (reporting critical)
**Action:** Check for scheduled reports and dashboards

---

#### 10. consortiums.py - 34 orphaned endpoints
**Categories:**
- Internal only: 1 endpoint (3%)
- Unclear: 34 endpoints (97%)

**Analysis:** Multi-library consortium features
**Risk:** MEDIUM-HIGH (inter-library features)
**Action:** Verify consortium integrations

---

#### 11. makerspace.py - 34 orphaned endpoints
**Categories:**
- Unclear: 34 endpoints (100%)

**Analysis:** Public makerspace (vs. staff_makerspace)
**Risk:** MEDIUM
**Action:** Review with makerspace team

---

#### 12. main.py - 33 orphaned endpoints
**Categories:**
- Unclear: 33 endpoints (100%)

**Analysis:** Main/core module - likely fundamental features
**Risk:** HIGH
**Action:** Careful review - may be core infrastructure

---

#### 13. rooms.py - 32 orphaned endpoints
**Categories:**
- Incomplete feature: 1 endpoint (3%)
- Unclear: 32 endpoints (97%)

**Analysis:** Room reservation system
**Risk:** MEDIUM-HIGH (public-facing feature)
**Action:** Complete incomplete feature, verify reservation workflows

---

#### 14. motions.py - 32 orphaned endpoints
**Categories:**
- Unclear: 32 endpoints (100%)

**Analysis:** Board/committee motion tracking
**Risk:** MEDIUM
**Action:** Review with governance team

---

#### 15. public_records.py - 30 orphaned endpoints
**Categories:**
- Unclear: 30 endpoints (100%)

**Analysis:** Public records request management
**Risk:** MEDIUM-HIGH (legal compliance)
**Action:** Verify legal requirements and workflows

---

#### 16. catalog.py - 29 orphaned endpoints
**Categories:**
- Unclear: 29 endpoints (100%)

**Analysis:** Catalog/bibliographic records
**Risk:** HIGH (core library function)
**Action:** Verify ILS integrations and catalog workflows

---

#### 17. book_drop.py - 29 orphaned endpoints
**Categories:**
- Unclear: 29 endpoints (100%)

**Analysis:** Book drop/return processing
**Risk:** MEDIUM-HIGH (circulation operations)
**Action:** Check for automated sorting system integrations

---

#### 18. knowledge.py - 28 endpoints
**Categories:**
- Unclear: 28 endpoints (100%)

**Analysis:** Knowledge base/FAQ management
**Risk:** MEDIUM
**Action:** Review with reference/help desk team

---

#### 19. outreach.py - 28 orphaned endpoints
**Categories:**
- Dead code: 5 endpoints (18%)
- Unclear: 28 endpoints (82%)

**Analysis:** Community outreach with some dead code
**Risk:** LOW-MEDIUM
**Action:** Remove 5 dead code endpoints, review remaining 23

---

#### 20. edi.py - 28 orphaned endpoints
**Categories:**
- Unclear: 28 endpoints (100%)

**Analysis:** EDI (Electronic Data Interchange) integration
**Risk:** HIGH (vendor integrations)
**Action:** Verify vendor integration requirements

---

**Summary for medium-orphan modules (top 15):**
- Modules: 15
- Endpoints: 481
- Average per module: 32
- High risk modules: 6 (main, catalog, edi, rfid, usage_statistics, public_records)
- Medium risk modules: 7
- Low risk modules: 2

**Estimated review time:** 40-60 hours for all medium-orphan modules

---

## Low-Orphan Modules (10-20 endpoints)

Approximately 58 modules with 10-20 orphaned endpoints each (~812 endpoints total, 36% of orphaned).

**Characteristics:**
- Smaller, more focused modules
- Mix of specialized features
- Generally easier to review (smaller scope)
- Lower risk of critical dependencies

**Approach:**
- Group by functional area (circulation, cataloging, patron services, etc.)
- Review in batches of 5-10 modules
- Estimated 2-4 hours per module review
- Total estimated time: 100-150 hours

**Examples:**
- Circulation subsystems
- Specialized reporting modules
- Integration adapters
- Administrative utilities

---

## Very-Low-Orphan Modules (<10 endpoints)

Approximately 86 modules with fewer than 10 orphaned endpoints each (~228 endpoints total, 10% of orphaned).

**Characteristics:**
- Well-utilized modules or very small modules
- Likely have good UI coverage
- Few orphaned endpoints suggests good integration
- Lower cleanup priority (small impact)

**Approach:**
- Review opportunistically
- Focus on obvious dead code only
- Don't spend excessive time on small wins
- Total estimated time: 15-30 hours

**Recommendation:**
- Address as part of normal development
- Not worth dedicated cleanup effort
- Keep for now unless obvious dead code

---

## Special Categories Analysis

### Dead Code Modules (29 endpoints total)

**Modules with dead code endpoints:**
1. outreach: 5 endpoints
2. sms: 3 endpoints
3. learning_quizzes: 3 endpoints
4. patron_communication: 3 endpoints
5. reports: 3 endpoints
6. circulation: 2 endpoints
7. overdrive: 2 endpoints
8. workflows: 2 endpoints
9. templates: 2 endpoints
10. undo_operations: 1 endpoint
11. book_clubs: 1 endpoint
12. patron_boundaries: 1 endpoint
13. import_routes: 1 endpoint

**Priority:** HIGHEST - immediate removal
**Risk:** VERY LOW
**Time:** 2-4 hours total

---

### Incomplete Feature Modules (11 endpoints total)

**Modules with incomplete features:**
1. print_notices: 2 endpoints
2. emergency_operations: 2 endpoints
3. indie_royalties: 1 endpoint
4. financial_reports: 1 endpoint
5. staff_rooms: 1 endpoint
6. rooms: 1 endpoint
7. review: 1 endpoint
8. focus_time: 1 endpoint
9. marc: 1 endpoint

**Priority:** HIGH - complete or remove
**Risk:** LOW (removal) / MEDIUM (completion)
**Time:** 2-3 hours (removal) or 20-30 hours (completion)

---

### Internal-Only Modules (30 endpoints total)

**Modules with internal-only endpoints:**
1. system_status: 19 endpoints (system monitoring/auto-save)
2. branches: 8 endpoints (system management)
3. safety: 1 endpoint (safety system status)
4. consortiums: 1 endpoint (searchable systems)
5. onboarding: 1 endpoint (system access provisioning)

**Priority:** MEDIUM - document and protect
**Risk:** HIGH if removed (likely critical)
**Time:** 8-12 hours (documentation + access control)

---

## Module Health Scorecard

### Healthiest Modules (0 orphaned endpoints)
Approximately 111 modules have zero orphaned endpoints (7 modules not in v1 API, 104 with perfect coverage).

**Characteristics:**
- All endpoints actively used
- Good UI/backend integration
- Well-maintained
- Examples of best practices

**Action:** Use as reference for cleanup of other modules

---

### Critical Review Modules (High Risk if Removed)

**Tier 1 - System Critical:**
1. system_status (19 internal endpoints)
2. main (33 unclear endpoints)
3. branches (53 total: 8 internal + 45 unclear)

**Tier 2 - Core Operations:**
1. catalog (29 endpoints)
2. circulation (multiple modules)
3. rfid (37 endpoints)
4. usage_statistics (35 endpoints)

**Tier 3 - Compliance/Legal:**
1. public_records (30 endpoints)
2. edi (28 endpoints)
3. safety (1 internal endpoint)

**Action:** Protect these modules, review very carefully

---

### Cleanup Opportunity Modules (Low Risk)

**Quick Wins:**
1. outreach (5 dead code endpoints)
2. templates (2 dead code endpoints)
3. workflows (2 dead code endpoints)

**Completion Opportunities:**
1. print_notices (2 incomplete features)
2. emergency_operations (2 incomplete features)
3. rooms (1 incomplete feature)

**Action:** Prioritize for Week 1-2 cleanup

---

## Recommended Module Review Order

### Phase 1 (Week 1-2): Low Risk, High Value
1. Dead code modules (13 modules, 29 endpoints) - 4 hours
2. Incomplete feature modules (9 modules, 11 endpoints) - 2-30 hours
3. Quick wins from low-orphan modules - 4 hours

**Total time:** 10-38 hours
**Impact:** 40+ endpoints removed or completed

---

### Phase 2 (Week 3-4): Protection and Documentation
1. system_status module (19 internal endpoints) - 3 hours
2. branches module (8 internal endpoints) - 2 hours
3. Other internal-only modules (3 endpoints) - 1 hour
4. Create runbooks and access controls - 4 hours

**Total time:** 10 hours
**Impact:** 30 endpoints documented and protected

---

### Phase 3 (Week 5-8): High-Orphan Module Sample Analysis
1. cannabis_strains (67 endpoints) - 6 hours
2. staff_makerspace (57 endpoints) - 7 hours
3. staff_lost_damaged (47 endpoints) - 6 hours
4. equipment (42 endpoints) - 6 hours
5. Sample 20% of endpoints from each module

**Total time:** 25 hours
**Impact:** Understanding of 260+ endpoints, patterns identified

---

### Phase 4 (Week 9-16): Medium-Orphan Modules
1. Review top 20 medium-orphan modules systematically
2. 15 modules, ~481 endpoints
3. 3-4 hours per module average

**Total time:** 45-60 hours
**Impact:** 200-300 endpoints removed or documented

---

### Phase 5 (Week 17+): Low-Orphan Modules
1. Opportunistic cleanup
2. Focus on obvious dead code only
3. Don't over-invest in small modules

**Total time:** 15-30 hours
**Impact:** 50-100 endpoints removed

---

## Module-Specific Recommendations

### Immediate Action Required

**system_status (19 internal endpoints):**
- Action: Document all endpoints TODAY
- Risk: Critical system functionality
- Owner: DevOps/Infrastructure team

**outreach (5 dead code endpoints):**
- Action: Remove this week
- Risk: Very low
- Owner: Development team

---

### Investigation Required

**cannabis_strains (67 endpoints):**
- Question: Is this feature actively developed?
- Stakeholder: Product team
- Timeline: Week 5

**main (33 endpoints):**
- Question: Are these core infrastructure endpoints?
- Stakeholder: Tech lead
- Timeline: Week 4

**rfid (37 endpoints):**
- Question: Are RFID readers actively used?
- Stakeholder: Circulation/IT team
- Timeline: Week 6

---

### Completion vs. Removal Decision

**print_notices (2 incomplete endpoints):**
- Decision needed: Complete batch processing or remove?
- Stakeholder: Circulation team
- Timeline: Week 2

**emergency_operations (2 incomplete endpoints):**
- Decision needed: Complete paper submission workflow or remove?
- Stakeholder: Operations team
- Timeline: Week 2

---

## Summary Statistics

### By Orphan Count
- **>40 orphaned:** 5 modules (260 endpoints)
- **20-40 orphaned:** 35 modules (980 endpoints)
- **10-20 orphaned:** 58 modules (812 endpoints)
- **<10 orphaned:** 86 modules (228 endpoints)
- **0 orphaned:** 111 modules (0 endpoints)

### By Category
- **Dead code:** 13 modules (29 endpoints)
- **Incomplete:** 9 modules (11 endpoints)
- **Internal only:** 5 modules (30 endpoints)
- **Unclear:** 184 modules (2,280 endpoints)

### By Risk Level
- **Critical (don't remove):** ~10 modules (100-150 endpoints)
- **High (careful review):** ~20 modules (300-400 endpoints)
- **Medium (thorough analysis):** ~50 modules (800-1,000 endpoints)
- **Low (safe to remove):** ~20 modules (50-100 endpoints)
- **Very low (immediate removal):** ~15 modules (40-50 endpoints)

### By Recommended Action
- **Remove immediately:** 13 modules (29 endpoints)
- **Complete or remove:** 9 modules (11 endpoints)
- **Document and protect:** 5 modules (30 endpoints)
- **Manual review required:** 157 modules (2,280 endpoints)

---

## Next Steps

1. **Week 1:** Remove 29 dead code endpoints across 13 modules
2. **Week 2:** Analyze and complete/remove 11 incomplete feature endpoints across 9 modules
3. **Week 3:** Document and protect 30 internal-only endpoints across 5 modules
4. **Week 4-5:** Sample analysis of top 5 high-orphan modules (260 endpoints)
5. **Week 6-12:** Systematic review of medium-orphan modules (980 endpoints)
6. **Week 13+:** Opportunistic cleanup of low-orphan modules (1,040 endpoints)

---

**Document Version:** 1.0
**Generated:** 2026-02-17
**Data Source:** PHASE_2_ORPHANED_ENDPOINTS_AUDIT.json
**Total Modules Analyzed:** 184 modules with orphaned endpoints
**Total Orphaned Endpoints:** 2,350
**Next Review:** After Week 3 completion
