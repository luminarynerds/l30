# API Deprecation and Removal Policy

## Purpose

This policy establishes guidelines for safely deprecating and removing unused API endpoints while maintaining system stability and ensuring business continuity.

**Scope:** All backend API endpoints in the Library Services Catalog (LSC) system
**Effective Date:** 2026-02-17
**Owner:** Engineering Team
**Review Cycle:** Quarterly

## Principles

1. **Safety First:** Verify zero usage before removal - production stability is paramount
2. **Gradual:** Provide migration period for any dependent code - no surprise breakage
3. **Transparent:** Document all deprecations clearly - communicate changes
4. **Reversible:** Keep removed code in git history for recovery - easy rollback
5. **Measurable:** Track impact and validate assumptions - data-driven decisions
6. **Collaborative:** Involve stakeholders in decisions - no siloed removals

## Deprecation Timeline

### Phase 1: Mark for Deprecation (Week 1-2)

For each endpoint identified for deprecation:

#### Code Changes
1. Add `@deprecated` decorator to endpoint function (if framework supports)
2. Add deprecation warning to docstring with:
   - Deprecation date
   - Removal target date
   - Migration path or alternative endpoint
   - Contact for questions
3. Add deprecation header to API response: `X-API-Deprecated: true`
4. Add deprecation notice in response body (if appropriate)

#### Documentation Updates
1. Update API documentation with deprecation notice
2. Add migration guide (if alternative exists)
3. Update OpenAPI/Swagger spec with deprecation markers
4. Create deprecation announcement (if public API)

#### Logging
1. Add logging for all calls to deprecated endpoint
2. Include caller information (IP, user, service) if available
3. Log to dedicated deprecation log file
4. Set up alerts for unexpected usage spikes

**Example deprecation notice:**
```python
@router.get("/old-endpoint")
@deprecated(
    deprecated_in="2026-02-17",
    removed_in="2026-04-17",
    details="Use /v2/new-endpoint instead. See migration guide: /docs/migrations/endpoint-v2"
)
def old_endpoint():
    """
    DEPRECATED: This endpoint will be removed on 2026-04-17.
    Please migrate to /v2/new-endpoint.

    Deprecation reason: Replaced by improved v2 implementation
    Migration guide: /docs/migrations/endpoint-v2
    Contact: api-team@library.org
    """
    # Log deprecation usage
    log_deprecation("old_endpoint", request.client.host, request.user)

    # Add deprecation headers
    response.headers["X-API-Deprecated"] = "true"
    response.headers["X-API-Deprecated-Date"] = "2026-02-17"
    response.headers["X-API-Removal-Date"] = "2026-04-17"
    response.headers["X-API-Alternative"] = "/v2/new-endpoint"

    # Return response with deprecation notice
    return {
        "deprecated": True,
        "deprecation_notice": "This endpoint is deprecated and will be removed on 2026-04-17",
        "alternative": "/v2/new-endpoint",
        "data": actual_data
    }
```

---

### Phase 2: Notify & Monitor (Week 3-4)

#### Internal Notification
1. Search entire codebase for references to deprecated endpoint
2. Create tickets for any internal usage found
3. Notify owning teams via:
   - Email to team aliases
   - Slack/Teams announcements
   - Jira tickets
   - Sprint planning discussions
4. Update internal API registry with deprecation status

#### External Notification (if applicable)
1. Email notification to API consumers (if known)
2. Post to API changelog/release notes
3. Update developer portal with deprecation notice
4. Announce in API community forums/Slack

#### Monitoring Setup
1. Monitor deprecation logs daily
2. Track unique callers and call frequency
3. Set up dashboard for deprecation metrics:
   - Total calls per day
   - Unique callers
   - Caller breakdown (internal vs. external)
   - Usage trends over time
4. Alert on any unexpected usage increase

#### Usage Analysis
1. Collect metrics on usage patterns:
   - Peak usage times
   - Most frequent callers
   - Error rates
   - Response times
2. Identify any critical dependencies
3. Reach out to heavy users proactively
4. Document any unexpected use cases

**Monitoring checklist:**
- [ ] Deprecation logs configured
- [ ] Dashboard created
- [ ] Alerts set up
- [ ] Internal search completed
- [ ] External users notified
- [ ] Usage baseline established
- [ ] Migration support available

---

### Phase 3: Wait Period (Week 5-12)

Maintain deprecated endpoints for **minimum 4-8 weeks** to:
- Catch any unexpected dependencies
- Allow developers time to migrate
- Build confidence in removal safety
- Collect usage data

#### Weekly Reviews
Every week during wait period:
1. Review deprecation logs
2. Check for any new callers
3. Follow up with teams that haven't migrated
4. Update migration progress tracker
5. Report to stakeholders

#### Wait Period Length by Endpoint Type

**Tier 1 - Dead Code (2 weeks minimum):**
- Endpoints with obvious dead code markers
- Already marked deprecated in code
- Zero usage in production logs
- Example: test_, debug_, deprecated_ prefixes

**Tier 2 - Internal Only (4 weeks minimum):**
- Internal API endpoints
- Used by backend services only
- No external consumers
- Example: system status, admin utilities

**Tier 3 - Public API (8 weeks minimum):**
- External/public API endpoints
- May have third-party consumers
- Documented in public API docs
- Example: patron-facing features

**Tier 4 - Critical Systems (12+ weeks minimum):**
- Core library operations
- Integration with external systems (ILS, RFID)
- Compliance/legal requirements
- Example: circulation, cataloging, EDI

#### Migration Support
During wait period, provide:
1. Migration documentation and examples
2. Office hours for migration questions
3. Code review for migrations
4. Testing assistance
5. Dedicated Slack channel or support queue

#### Extension Criteria
Extend wait period if:
- Active usage continues (>10 calls/day)
- Critical use case discovered
- External stakeholder requests more time
- Migration blockers identified
- Business priorities change

---

### Phase 4: Remove (Week 13+)

**Only remove endpoints that meet ALL criteria:**

#### Pre-Removal Checklist

**Usage Verification:**
- [ ] Zero calls in past 4 weeks (8 weeks for public API)
- [ ] Zero log entries in deprecation logs
- [ ] No new callers discovered
- [ ] All known consumers migrated
- [ ] No external stakeholder objections

**Code Verification:**
- [ ] Zero code references in codebase (search completed)
- [ ] No internal service dependencies found
- [ ] No scheduled job dependencies
- [ ] No third-party integration dependencies
- [ ] No mobile app dependencies

**Process Verification:**
- [ ] Deprecation warning in place for minimum wait period
- [ ] Documentation updated/removed
- [ ] Tests removed or updated
- [ ] Endpoint owner notified and approved removal
- [ ] Stakeholder sign-off obtained

**Technical Verification:**
- [ ] Removal branch created
- [ ] Tests pass without endpoint
- [ ] No breaking changes in test suite
- [ ] Rollback procedure documented
- [ ] Production deployment plan ready

**Business Verification:**
- [ ] No active customers using endpoint
- [ ] No legal/compliance requirements
- [ ] No contractual obligations
- [ ] No revenue impact
- [ ] Business owner approval obtained

#### Removal Process

**1. Preparation**
```bash
# Create removal branch
git checkout -b remove/endpoint-name-YYYY-MM-DD

# Document removal
cat > docs/removals/endpoint-name.md << EOF
# Removal: /api/endpoint-name

**Removed:** 2026-MM-DD
**Reason:** No usage detected, replaced by /v2/new-endpoint
**Deprecation date:** 2026-02-17
**Wait period:** 8 weeks
**Usage during wait period:** 0 calls

## Verification
- Deprecation logs: 0 calls in 8 weeks
- Code search: 0 references
- Stakeholder approval: tech-lead@library.org (2026-MM-DD)

## Rollback
To restore this endpoint:
git revert [commit-hash]
git cherry-pick [original-commit-hash]
EOF
```

**2. Code Removal**
```python
# Remove endpoint function
# Remove from router registration
# Remove related helper functions
# Remove constants and configurations
# Update __all__ exports if applicable
```

**3. Test Removal**
```python
# Remove endpoint tests
# Update integration tests
# Remove fixture data
# Update test documentation
```

**4. Documentation Removal**
```yaml
# Remove from OpenAPI spec
# Remove from API documentation
# Add to removed endpoints list
# Update changelog
```

**5. Commit with Clear Message**
```bash
git add .
git commit -m "remove: /api/endpoint-name - no usage after 8 week deprecation

DEPRECATION HISTORY:
- Deprecated: 2026-02-17
- Wait period: 8 weeks
- Usage: 0 calls
- Alternative: /v2/new-endpoint

VERIFICATION:
- Deprecation logs reviewed: 0 calls
- Code search completed: 0 references
- Stakeholder approval: tech-lead@library.org

TESTING:
- Unit tests: passing
- Integration tests: passing
- E2E tests: passing

See: docs/removals/endpoint-name.md"
```

**6. Verification**
```bash
# Run full test suite
pytest

# Verify build succeeds
./scripts/build.sh

# Check for any references that might have been missed
rg -i "endpoint-name" --type py

# Review OpenAPI spec
./scripts/generate-openapi.sh
```

**7. Deployment**
- Deploy to staging environment
- Run smoke tests
- Monitor staging for 24-48 hours
- Deploy to production during low-traffic window
- Monitor production logs for 48 hours
- Keep rollback ready

**8. Post-Removal Monitoring**
- Monitor error logs for 404s on removed endpoint
- Check for any unexpected errors
- Monitor related endpoints for traffic shifts
- Collect metrics on system performance
- Document any issues and resolutions

---

## Categories by Removal Safety

### Tier 1: Safe for Immediate Removal (Very Low Risk)

**Examples:**
- Dead code with markers: `test_`, `debug_`, `tmp_`, `_deprecated`
- Endpoints already marked `@deprecated` in code for >6 months
- Endpoints with zero usage in logs for >3 months
- Development/testing endpoints in production code

**Timeline:** 2 weeks deprecation period minimum
**Risk:** VERY LOW
**Removal Time:** 30 mins per endpoint
**Approvals Required:** Tech lead only

**Checklist:**
- [ ] Dead code marker present OR zero usage >3 months
- [ ] No code references
- [ ] Tech lead approval
- [ ] 2 week wait period observed

---

### Tier 2: Safe for Staged Removal (Low Risk)

**Examples:**
- Incomplete features (WIP, TODO markers)
- Internal-only utility endpoints
- Endpoints with clear replacements
- Endpoints explicitly marked for deprecation

**Timeline:** 4 weeks deprecation period minimum
**Risk:** LOW
**Removal Time:** 2-3 hours per endpoint
**Approvals Required:** Tech lead + module owner

**Checklist:**
- [ ] Usage <10 calls/week
- [ ] No external dependencies
- [ ] Migration path documented
- [ ] Module owner approval
- [ ] 4 week wait period observed

---

### Tier 3: Requires Migration Planning (Medium Risk)

**Examples:**
- Legacy endpoints with documented consumers
- Internal system integrations
- Endpoints with moderate usage (<100 calls/day)
- Features with unclear ownership

**Timeline:** 8 weeks deprecation period minimum
**Risk:** MEDIUM
**Removal Time:** 4-8 hours per endpoint
**Approvals Required:** Tech lead + module owner + stakeholder

**Checklist:**
- [ ] Migration plan created
- [ ] All consumers identified and notified
- [ ] Alternative endpoint available and tested
- [ ] Migration support provided
- [ ] All consumers migrated
- [ ] Stakeholder approval obtained
- [ ] 8 week wait period observed

---

### Tier 4: High Risk - Requires Executive Approval (High Risk)

**Examples:**
- Public API endpoints
- Third-party integrations (ILS, RFID, payment processors)
- Core circulation/cataloging operations
- Compliance/legal requirements
- Revenue-impacting features

**Timeline:** 12+ weeks deprecation period minimum
**Risk:** HIGH
**Removal Time:** 8+ hours per endpoint
**Approvals Required:** Tech lead + product owner + executive sponsor + legal (if applicable)

**Checklist:**
- [ ] Business impact analysis completed
- [ ] Legal/compliance review completed
- [ ] All stakeholders identified and consulted
- [ ] Migration plan with dedicated resources
- [ ] Customer communication plan executed
- [ ] Support plan for migration issues
- [ ] Executive approval obtained
- [ ] 12+ week wait period observed
- [ ] Production monitoring plan ready

---

### Tier 5: Do Not Remove (Critical)

**Examples:**
- Active production endpoints with usage >1000 calls/day
- Endpoints required by law or contract
- Endpoints with no viable alternative
- Core system operations (health checks, monitoring)
- Currently used public APIs

**Timeline:** Indefinite - keep in production
**Risk:** CRITICAL if removed
**Action:** Document, maintain, and improve

**Recommendation:**
- Add comprehensive documentation
- Add monitoring and alerting
- Add tests if missing
- Improve error handling
- Consider API versioning for future improvements
- Regular maintenance and updates

---

## Removal Process by Tier

### Quick Reference Table

| Tier | Wait Period | Risk | Approvals | Removal Time | Monitoring |
|------|-------------|------|-----------|--------------|------------|
| 1 - Dead Code | 2 weeks | Very Low | Tech lead | 30 mins | 1 week post-removal |
| 2 - Low Risk | 4 weeks | Low | Tech lead + owner | 2-3 hours | 2 weeks post-removal |
| 3 - Medium Risk | 8 weeks | Medium | Tech lead + owner + stakeholder | 4-8 hours | 4 weeks post-removal |
| 4 - High Risk | 12+ weeks | High | Tech lead + product + exec | 8+ hours | 8 weeks post-removal |
| 5 - Critical | Never | Critical | N/A | N/A | Continuous |

---

## Metrics & Reporting

### Track and Report Monthly

**Quantitative Metrics:**
- Total endpoints removed (current month)
- Total endpoints deprecated (current month)
- Endpoints in deprecation pipeline (by tier)
- Code lines deleted (from removals)
- Test lines deleted (from removals)
- Average time from deprecation to removal
- Removal success rate (% without rollback)

**Qualitative Metrics:**
- Maintenance burden reduction (developer survey)
- Code clarity improvement (code review feedback)
- Time saved by reduction (estimated)
- Developer satisfaction (quarterly survey)
- Production stability (incident correlation)

**Risk Metrics:**
- Rollbacks required (count and reasons)
- Production incidents from removals
- Unexpected usage discovered after deprecation
- Stakeholder escalations
- Migration support hours required

### Reporting Dashboard

Create monthly report with:
1. **Summary:** Total removals, deprecations, and pipeline status
2. **Breakdown by Tier:** Count and percentage per tier
3. **Time Metrics:** Average deprecation duration by tier
4. **Impact Metrics:** Code reduction, maintenance impact
5. **Risk Metrics:** Rollbacks, incidents, issues
6. **Success Stories:** Significant cleanups, lessons learned
7. **Upcoming:** Next month's deprecation targets

**Report Recipients:**
- Engineering team (weekly summary)
- Tech leads (detailed monthly report)
- Product team (monthly highlights)
- Executive team (quarterly summary)

---

## Escalation Procedures

### During Deprecation Period

**If you discover active usage:**
1. STOP the deprecation process immediately
2. Investigate the usage source and purpose
3. Contact the user/team to understand requirements
4. Determine if usage is:
   - **Critical:** Move to Tier 5 (Do Not Remove)
   - **Migratable:** Extend wait period, provide migration support
   - **Unnecessary:** Discuss alternative approaches with user
5. Update endpoint categorization
6. Document findings and decision

**If tests fail after marking deprecated:**
1. Investigate test failures
2. Determine if tests are:
   - **Valid:** Fix endpoint or update tests
   - **Outdated:** Update tests to reflect deprecation
   - **For removal:** Remove tests as part of deprecation
3. Do not proceed until tests pass
4. Document test changes

**If documentation references are found:**
1. Update all documentation to reflect deprecation
2. Add migration guides
3. Update examples to use new endpoints
4. Remove from "getting started" guides
5. Add to "deprecated endpoints" list

**If integration issues are discovered:**
1. STOP removal process
2. Document integration details
3. Assess integration criticality
4. Create integration migration plan
5. May require recategorization to higher tier

---

### During Removal Process

**If removal causes test failures:**
1. STOP deployment immediately
2. Investigate test failures thoroughly
3. Determine if tests are:
   - **Legitimate:** Indicates dependency - ABORT removal
   - **Outdated:** Update or remove tests
4. Do not proceed until all tests pass
5. Re-verify removal checklist

**If removal causes build failures:**
1. STOP immediately
2. Indicates code dependency missed in search
3. Find and remove/update dependent code
4. Re-run code search with different patterns
5. Consider using AST-based dependency analysis

**If production issues occur after deployment:**
1. Immediately assess severity:
   - **Critical:** Rollback immediately
   - **High:** Evaluate rollback vs. hotfix
   - **Medium:** Monitor and plan hotfix
   - **Low:** Document and address in next sprint
2. Notify stakeholders
3. Document issue details and resolution
4. Update removal process to prevent recurrence

---

### Governance

**Approval Requirements:**

| Decision | Approver(s) | Timeline |
|----------|------------|----------|
| Mark for deprecation (Tier 1-2) | Tech lead | Same day |
| Mark for deprecation (Tier 3) | Tech lead + Module owner | 1-2 days |
| Mark for deprecation (Tier 4) | Tech lead + Product owner | 1 week |
| Remove endpoint (Tier 1) | Tech lead | Same sprint |
| Remove endpoint (Tier 2) | Tech lead + Module owner | 1-2 sprints |
| Remove endpoint (Tier 3) | Tech lead + Module owner + Stakeholder | 2-4 sprints |
| Remove endpoint (Tier 4) | Tech lead + Product + Executive | 1-3 months |
| Emergency rollback | On-call engineer | Immediate |

**Review Period:**
- Tier 1-2: No public review required (internal only)
- Tier 3: 1 week team review period
- Tier 4: 2 week stakeholder review period

**Audit Trail:**
- All deprecations logged in JIRA/tracking system
- All removals documented in Git commit messages
- All decisions documented in removal docs
- Quarterly audit of deprecation pipeline
- Annual review of deprecation policy

**Change Control:**
- Deprecations: Normal change control process
- Removals (Tier 1-2): Standard deployment process
- Removals (Tier 3): Change advisory board review
- Removals (Tier 4): Executive change approval

---

## Communication Templates

### Deprecation Announcement Template

```
Subject: API Deprecation Notice - [Endpoint Name]

Dear [API Users/Team],

We are deprecating the following API endpoint:

ENDPOINT: [METHOD] /api/path/to/endpoint
DEPRECATED ON: YYYY-MM-DD
WILL BE REMOVED ON: YYYY-MM-DD
WAIT PERIOD: X weeks

REASON:
[Brief explanation of why endpoint is being deprecated]

ALTERNATIVE:
Please migrate to: [METHOD] /api/new/endpoint
Migration guide: [link to documentation]

IMPACT:
- Current usage: X calls/day
- Affected services: [list if known]
- Migration effort: [estimated hours/complexity]

SUPPORT:
- Documentation: [link]
- Office hours: [schedule]
- Contact: [email/slack]

TIMELINE:
- Now: Deprecation notice added to API responses
- [Date]: Migration support available
- [Date]: Final reminder sent
- [Date]: Endpoint removed

Please migrate by [date] to avoid service disruption.

Questions? Contact [team] at [email/slack].

Thanks,
[Your Name]
API Team
```

---

### Removal Notification Template

```
Subject: API Endpoint Removed - [Endpoint Name]

Dear [API Users/Team],

The following API endpoint has been removed from production:

ENDPOINT: [METHOD] /api/path/to/endpoint
REMOVED ON: YYYY-MM-DD
DEPRECATED ON: YYYY-MM-DD
WAIT PERIOD: X weeks

VERIFICATION:
- Usage during wait period: 0 calls
- All known consumers migrated: Yes
- Tests passing: Yes

ALTERNATIVE:
Please use: [METHOD] /api/new/endpoint
Documentation: [link]

If you encounter any issues or have questions, please contact [team] immediately.

Thanks,
[Your Name]
API Team
```

---

## Best Practices

### Before Deprecation
1. **Understand usage** - Review logs, search code, check integrations
2. **Consult stakeholders** - Talk to module owners, users, business
3. **Plan migration** - Create alternatives, document migration path
4. **Set timeline** - Choose appropriate tier and wait period

### During Deprecation
1. **Communicate clearly** - Multiple channels, multiple times
2. **Monitor actively** - Daily log reviews, usage tracking
3. **Provide support** - Office hours, migration help, testing assistance
4. **Document everything** - Usage patterns, decisions, issues

### During Removal
1. **Verify thoroughly** - Check all criteria on checklist
2. **Test extensively** - Unit, integration, E2E tests
3. **Deploy carefully** - Staging first, low-traffic window, rollback ready
4. **Monitor closely** - Logs, errors, related endpoints

### After Removal
1. **Watch for issues** - Monitor for 48 hours minimum
2. **Document lessons** - What went well, what didn't
3. **Update process** - Improve based on experience
4. **Share knowledge** - Team retrospective, documentation updates

---

## Common Pitfalls to Avoid

1. **Insufficient wait period** - Always err on the side of longer wait
2. **Inadequate usage verification** - Check logs, code, integrations, AND ask people
3. **Poor communication** - Multiple notifications are better than one
4. **Skipping documentation** - Future you will thank present you
5. **Ignoring edge cases** - Mobile apps, scheduled jobs, third-party integrations
6. **Rushing removal** - It's better to wait another month than cause an incident
7. **No rollback plan** - Always have a rollback plan ready
8. **Forgetting to update tests** - Tests should pass both with and without endpoint

---

## Success Stories & Lessons Learned

(To be populated as we execute deprecations)

### Example Entry Format:
```
DATE: 2026-03-01
ENDPOINT: GET /api/old/endpoint
TIER: 2 (Low Risk)
OUTCOME: Successfully removed
WAIT PERIOD: 4 weeks
LESSONS:
- Found unexpected mobile app usage during week 2
- Extended wait period by 2 weeks to allow mobile team to migrate
- Migration went smoothly with proper documentation
- No production issues
TIME SAVED: 30 minutes per month (ongoing maintenance)
```

---

## Related Documentation

- [REMOVAL_CANDIDATES.md](./analysis/REMOVAL_CANDIDATES.md) - Current removal priorities
- [ORPHANED_BY_MODULE.md](./analysis/ORPHANED_BY_MODULE.md) - Module-by-module analysis
- [PHASE_2_ORPHANED_ENDPOINTS_AUDIT.json](../PHASE_2_ORPHANED_ENDPOINTS_AUDIT.json) - Audit data
- API Documentation (link to OpenAPI/Swagger)
- Migration Guides (link to migration docs)

---

## Policy Updates

**Version History:**

| Version | Date | Changes | Author |
|---------|------|---------|--------|
| 1.0 | 2026-02-17 | Initial policy creation | Engineering Team |

**Next Review:** 2026-05-17 (3 months)

**Update Process:**
1. Quarterly review of policy effectiveness
2. Incorporate lessons learned from removals
3. Update based on team feedback
4. Publish updates to all stakeholders

---

**Policy Owner:** Engineering Team
**Last Updated:** 2026-02-17
**Next Review:** 2026-05-17
**Status:** Active
