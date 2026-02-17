# API Removal Candidates - Priority Roadmap

Generated from audit of 2,350 orphaned endpoints (88.1% of 2,668 total endpoints)

## Executive Summary

Based on the endpoint audit, we've identified removal candidates in 4 priority tiers:
- **CRITICAL REMOVE (Week 1):** 29 dead code endpoints - immediate removal
- **HIGH REMOVE (Week 2):** 11 incomplete feature stubs - clear removal path
- **MEDIUM ARCHIVE (Week 3):** 30 internal-only endpoints - document or restrict
- **REVIEW REQUIRED (Week 4+):** 2,280 unclear endpoints - manual analysis needed

**Current State:**
- Total endpoints: 2,668
- Used endpoints: 318 (11.9%)
- Orphaned endpoints: 2,350 (88.1%)
- Modules affected: 184

## Priority Tier 1: CRITICAL REMOVE (29 endpoints - Dead Code)

Safe for immediate removal - contain obvious dead code markers.

**Module breakdown:**
- outreach: 5 endpoints (template management)
- sms: 3 endpoints (admin templates)
- learning_quizzes: 3 endpoints (quiz attempts)
- patron_communication: 3 endpoints (message templates)
- reports: 3 endpoints (report templates)
- circulation: 2 endpoints (holds management)
- overdrive: 2 endpoints (hold suspension)
- workflows: 2 endpoints (workflow templates)
- templates: 2 endpoints (template seeding)
- undo_operations: 1 endpoint (hold undo)
- book_clubs: 1 endpoint (hold deletion)
- patron_boundaries: 1 endpoint (boundary templates)
- import_routes: 1 endpoint (import templates)

**Pattern Analysis:**
- Template-related endpoints: 13 endpoints (45%)
- Hold/circulation operations: 5 endpoints (17%)
- Quiz/learning features: 3 endpoints (10%)
- Communication/messaging: 3 endpoints (10%)
- Other operations: 5 endpoints (18%)

**Examples:**
- `GET /admin/templates` (sms module)
- `GET /notification-templates/{template_id}` (outreach module)
- `POST /holds/{hold_id}/mark-not-picked-up` (circulation module)
- `GET /templates/seed` (templates module)

**Removal time:** 2-4 hours
**Risk level:** VERY LOW
**Verification:** Zero frontend/internal usage confirmed by audit

**Estimated Impact:**
- Code reduction: ~300-500 lines
- Test reduction: ~150-300 lines
- Documentation cleanup: ~50-100 lines

## Priority Tier 2: HIGH REMOVE (11 endpoints - Incomplete Features)

Incomplete feature stubs that should be completed or removed.

**Module breakdown:**
- print_notices: 2 endpoints (batch processing with "pending" state)
- emergency_operations: 2 endpoints (paper submissions and sync queue)
- indie_royalties: 1 endpoint (royalties pending approval)
- financial_reports: 1 endpoint (acquisition spending)
- staff_rooms: 1 endpoint (incomplete prep notes)
- rooms: 1 endpoint (pending reservations)
- review: 1 endpoint (pending author reviews)
- focus_time: 1 endpoint (pending approvals)
- marc: 1 endpoint (pending cataloging)

**Status breakdown by keyword analysis:**
- "pending" operations: 7 endpoints (64%) - waiting state implementations
- "incomplete" operations: 1 endpoint (9%) - partial implementation
- "acquisition/board" reports: 1 endpoint (9%) - financial reporting
- "add-pending" batch operations: 2 endpoints (18%) - batch workflows

**Feature Completion Estimate:**
- 80-100% complete (needs minor fixes): 0 endpoints - recommend completion (0-2 hours each)
- 50-80% complete (needs moderate work): 3 endpoints - recommend completion (4-8 hours each)
- 10-50% complete (needs major work): 5 endpoints - recommend removal (2 hours each)
- 0-10% complete (stub only): 3 endpoints - recommend removal (30 mins each)

**Recommendation by endpoint:**
- **Complete:** emergency_operations (2), print_notices (2), rooms (1) - 5 endpoints
- **Remove:** indie_royalties (1), financial_reports (1), staff_rooms (1), review (1), focus_time (1), marc (1) - 6 endpoints

**If completing features:**
- Estimated time: 20-30 hours
- Risk level: MEDIUM
- Value: HIGH (completes pending workflows)

**If removing features:**
- Estimated time: 2-3 hours
- Risk level: LOW
- Value: MEDIUM (cleanup only)

**Removal time:** 2-3 hours (removal) or 20-30 hours (completion)
**Risk level:** LOW (removal) or MEDIUM (completion)
**Verification:** Check for any internal dependencies or pending business requirements

## Priority Tier 3: MEDIUM ARCHIVE (30 endpoints - Internal Only)

System/utility endpoints not called from frontend but possibly used internally.

**Module breakdown:**
- system_status: 19 endpoints (63% of tier)
  - Auto-save operations (2 endpoints)
  - System monitoring (17 endpoints)
- branches: 8 endpoints (27% of tier)
  - System management endpoints
- safety: 1 endpoint (3% of tier)
  - Safety system status
- consortiums: 1 endpoint (3% of tier)
  - Searchable systems
- onboarding: 1 endpoint (3% of tier)
  - System access provisioning

**Analysis:**
The majority (19/30) are system_status endpoints, suggesting these are:
- Backend monitoring/health check endpoints
- Auto-save/recovery mechanisms
- System administration utilities

**Recommendation:**
DO NOT REMOVE - These are likely critical system endpoints.

**Action Items:**
1. **Document** all 30 endpoints with clear purpose and usage
2. **Add access restrictions** - restrict to internal/admin access only
3. **Add monitoring** - track actual usage patterns
4. **Verify criticality** - confirm these are needed for system operations
5. **Consider API gateway rules** - prevent external/public access

**Action time:** 1-2 weeks (documentation + access control)
**Risk level:** HIGH if removed (likely system-critical)
**Verification:** Required - verify internal dependencies and system integrations

**Estimated Impact:**
- No code removal
- Documentation: +200-400 lines
- Access control updates: 2-4 hours
- Monitoring setup: 2-4 hours

## Priority Tier 4: REVIEW REQUIRED (2,280 endpoints - Unclear)

Endpoints that don't match any removal heuristic - require manual analysis.

**Top 20 affected modules:**
1. cannabis_strains: 67 endpoints
2. staff_makerspace: 57 endpoints
3. staff_lost_damaged: 47 endpoints
4. branches: 45 endpoints
5. equipment: 42 endpoints
6. print_notices: 39 endpoints
7. rfid: 37 endpoints
8. storytime: 36 endpoints
9. usage_statistics: 35 endpoints
10. consortiums: 34 endpoints
11. makerspace: 34 endpoints
12. main: 33 endpoints
13. rooms: 32 endpoints
14. motions: 32 endpoints
15. public_records: 30 endpoints
16. catalog: 29 endpoints
17. book_drop: 29 endpoints
18. knowledge: 28 endpoints
19. outreach: 28 endpoints
20. edi: 28 endpoints

**Distribution Analysis:**
- Modules with >40 endpoints: 5 modules (accounting for 260 endpoints = 11.4%)
- Modules with 20-40 endpoints: 35 modules (accounting for ~980 endpoints = 43%)
- Modules with 10-20 endpoints: 58 modules (accounting for ~812 endpoints = 36%)
- Modules with <10 endpoints: 86 modules (accounting for ~228 endpoints = 10%)

**Possible categories:**
1. **Backend-only features** - API endpoints used by internal services, cron jobs, or workers
2. **Mobile app endpoints** - Not captured in frontend audit (only checked web UI)
3. **Third-party integrations** - Called by external systems (ILS, RFID readers, etc.)
4. **Scheduled task endpoints** - Cron jobs, async workers, batch processors
5. **Administrative features** - Staff-only features not in public UI
6. **Deprecated but still used** - Legacy endpoints with undocumented consumers
7. **API-only features** - Designed for API consumption, not UI
8. **Testing/development endpoints** - Used in non-production environments

**Recommended approach:**

### Phase 1: Sample Analysis (Week 4-5)
1. Select 100 endpoints across top 10 modules (10 per module)
2. Manual review each endpoint:
   - Check for cron job/scheduled task usage
   - Search for mobile app references
   - Check for third-party integration docs
   - Review commit history for context
   - Check production logs for actual usage
3. Document findings and categorize
4. Identify new patterns/heuristics

**Time estimate:** 10-15 hours (6-9 minutes per endpoint)

### Phase 2: Heuristic Development (Week 6)
1. Based on sample findings, create automated detection rules:
   - Search for cron job configurations
   - Identify API-only patterns (no UI counterpart)
   - Find third-party integration patterns
   - Detect mobile app endpoints
2. Re-run categorization with new heuristics
3. Reduce "unclear" category by 30-50%

**Time estimate:** 8-12 hours

### Phase 3: Module-by-Module Review (Week 7-12)
1. Start with high-orphan modules (>40 endpoints)
2. Review each module systematically
3. Collaborate with module owners/developers
4. Make removal decisions with domain context
5. Document all decisions

**Time estimate:** 40-60 hours (6-10 weeks at 1-2 days/week)

### Phase 4: Bulk Removal (Week 13-16)
1. Remove confirmed unused endpoints in batches
2. Test thoroughly after each batch
3. Monitor production for issues
4. Document all removals

**Time estimate:** 20-30 hours

**Total estimated time:** 80-120 hours over 12-16 weeks
**Risk level:** HIGH if automated, MEDIUM if manual with domain expert input
**Mitigation:**
- Start with small samples
- Expand gradually
- Involve module owners
- Monitor production closely
- Maintain easy rollback capability

**Expected outcome after full review:**
- Confirmed removable: 800-1,200 endpoints (35-50% of unclear)
- Internal/system critical: 400-600 endpoints (18-26% of unclear)
- Mobile/third-party: 300-500 endpoints (13-22% of unclear)
- Keep for other reasons: 280-380 endpoints (12-17% of unclear)

## Overall Removal Roadmap

### Week 1: Quick Wins - Dead Code Removal
**Target:** 29 endpoints

**Activities:**
- Review dead code endpoint list
- Verify zero dependencies
- Remove endpoint code
- Remove associated tests
- Update documentation
- Commit and deploy

**Estimated time:** 4 hours
**Risk:** VERY LOW
**Impact:** -1.1% of total endpoints (29/2,668)
**Value:** Immediate cleanup, builds momentum

**Success criteria:**
- All 29 endpoints removed
- All tests pass
- No production issues
- Documentation updated

### Week 2: Incomplete Features - Complete or Remove
**Target:** 11 endpoints

**Activities:**
- Analyze each incomplete feature
- Consult with product/business stakeholders
- Decision: complete (5 endpoints) or remove (6 endpoints)
- For completion: implement missing functionality
- For removal: remove code and tests
- Update documentation

**Estimated time:**
- If removing all: 2-3 hours
- If completing 5, removing 6: 20-25 hours

**Risk:** LOW (removal) / MEDIUM (completion)
**Impact:** -0.4% of total endpoints (removal only)
**Value:** HIGH (completes features or cleans up)

**Success criteria:**
- 5 features completed and tested (if chosen)
- 6 endpoints removed (if chosen)
- Business requirements met
- All tests pass

### Week 3: Internal-Only - Document and Protect
**Target:** 30 endpoints

**Activities:**
- Document each endpoint's purpose and usage
- Identify system-critical vs. utility endpoints
- Add access restrictions (internal/admin only)
- Add monitoring/logging
- Update API documentation
- Create runbook for system endpoints

**Estimated time:** 8-12 hours
**Risk:** MEDIUM (if modified), LOW (if only documenting)
**Impact:** No removal, improved documentation and security
**Value:** HIGH (protects critical infrastructure)

**Success criteria:**
- All 30 endpoints documented
- Access restrictions implemented
- Monitoring in place
- No system disruptions

### Week 4-5: Unclear Endpoints - Sample Analysis
**Target:** 100 sample endpoints from top 10 modules

**Activities:**
- Select representative sample
- Manual review and categorization
- Document findings and patterns
- Create new heuristic rules
- Report findings to team

**Estimated time:** 12-18 hours
**Risk:** LOW (analysis only)
**Impact:** Understanding gained, patterns identified
**Value:** HIGH (informs future cleanup)

**Success criteria:**
- 100 endpoints analyzed
- New patterns identified
- Heuristics documented
- Categorization improved

### Week 6-12: Unclear Endpoints - Iterative Cleanup (Ongoing)
**Target:** 2,280 endpoints - reduce by 30-50%

**Activities:**
- Apply new heuristics from sample analysis
- Module-by-module review
- Consult with module owners
- Remove confirmed unused endpoints in batches
- Test and monitor after each batch

**Estimated time:** 60-80 hours over 6-8 weeks
**Risk:** MEDIUM (requires careful analysis)
**Impact:** -500-800 endpoints (major cleanup)
**Value:** VERY HIGH (significant maintenance reduction)

**Success criteria:**
- 50% of unclear endpoints categorized
- 30-40% of unclear endpoints removed
- No production issues
- Improved codebase clarity

## Expected Outcomes

### Immediate (Week 1-3)
- **Endpoints removed:** 35-40 endpoints (29 dead code + 6-11 incomplete)
- **Endpoints documented:** 30 endpoints (internal-only)
- **Endpoints completed:** 0-5 endpoints (if incomplete features completed)
- **Reduction:** 1.3-1.5% of total endpoints
- **Time invested:** 14-24 hours

### Short-term (Week 4-8)
- **Endpoints analyzed:** 100+ sample endpoints
- **New patterns identified:** 3-5 new categories
- **Heuristics developed:** Automated detection rules
- **Reduction (additional):** 100-200 endpoints
- **Total reduction:** 4.7-9% of total endpoints
- **Time invested:** 40-60 hours cumulative

### Long-term (Week 9-16)
- **Endpoints analyzed:** 1,000+ endpoints
- **Endpoints removed:** 500-800 total
- **Endpoints documented:** 400-600 (internal/special cases)
- **Total reduction:** 19-30% of total endpoints
- **Final endpoint count:** 1,870-2,168 endpoints
- **Time invested:** 100-150 hours cumulative

### Final State (After full cleanup)
- **Total endpoints:** 1,870-2,168 (down from 2,668)
- **Used endpoints:** 318 (unchanged)
- **Documented internal:** 400-600 endpoints
- **Orphaned remaining:** 1,150-1,450 (down from 2,350)
- **New coverage:** 15-17% (up from 11.9%)
- **Maintenance burden:** Reduced by 20-35%
- **Code quality:** Significantly improved

### Quality Metrics
- **Dead code removed:** 100%
- **Incomplete features resolved:** 100%
- **Critical endpoints protected:** 100%
- **Documentation coverage:** 80%+ for remaining endpoints
- **Test coverage:** Maintained or improved
- **Production stability:** No degradation

## Risk Mitigation

### Technical Risks
1. **Accidental removal of needed endpoints**
   - Mitigation: Multi-step verification, rollback capability
2. **Breaking internal integrations**
   - Mitigation: Check logs, search codebase, test thoroughly
3. **Production issues**
   - Mitigation: Gradual rollout, monitoring, quick rollback
4. **Test suite degradation**
   - Mitigation: Maintain tests, verify coverage

### Process Risks
1. **Time overruns**
   - Mitigation: Start with small batches, adjust timeline as needed
2. **Stakeholder disagreement**
   - Mitigation: Clear communication, involve stakeholders early
3. **Analysis paralysis**
   - Mitigation: Set time limits, make decisions with available data
4. **Loss of momentum**
   - Mitigation: Quick wins first, regular progress updates

## Success Criteria

### Technical Success
- [ ] Zero production incidents from removals
- [ ] All tests passing after each phase
- [ ] Documentation complete for remaining endpoints
- [ ] 20-30% reduction in total endpoint count
- [ ] Improved code maintainability scores

### Business Success
- [ ] Reduced maintenance burden
- [ ] Faster development cycles
- [ ] Improved system clarity
- [ ] Better onboarding for new developers
- [ ] Reduced technical debt

### Process Success
- [ ] Roadmap executed on schedule (+/- 2 weeks)
- [ ] Clear removal policy established
- [ ] Team alignment and buy-in
- [ ] Repeatable process for future cleanups
- [ ] Knowledge transfer complete

## Next Steps

1. **Immediate (This Week)**
   - [ ] Review and approve this roadmap
   - [ ] Assign ownership for Week 1 tasks
   - [ ] Schedule kickoff meeting
   - [ ] Set up tracking/reporting

2. **Short-term (Next 2 Weeks)**
   - [ ] Execute Week 1: Dead code removal
   - [ ] Execute Week 2: Incomplete features decision
   - [ ] Execute Week 3: Internal endpoint documentation
   - [ ] Report progress to stakeholders

3. **Medium-term (Next 4-8 Weeks)**
   - [ ] Execute sample analysis
   - [ ] Develop new heuristics
   - [ ] Begin module-by-module review
   - [ ] Start batch removals

4. **Long-term (Next 3-4 Months)**
   - [ ] Complete unclear endpoint analysis
   - [ ] Execute bulk removal phases
   - [ ] Document all findings
   - [ ] Establish ongoing cleanup process

---

**Document Version:** 1.0
**Generated:** 2026-02-17
**Data Source:** PHASE_2_ORPHANED_ENDPOINTS_AUDIT.json
**Next Review:** 2026-03-17 (or after Week 3 completion)
