# Operations Monitoring Guide

**Last Updated**: 2026-02-01
**Version**: 1.0

This guide outlines what library staff and system administrators should monitor on a daily, weekly, and monthly basis to ensure smooth operation of all library systems.

---

## Table of Contents

1. [Daily Monitoring Tasks](#daily-monitoring-tasks)
2. [Weekly Monitoring Tasks](#weekly-monitoring-tasks)
3. [Monthly Monitoring Tasks](#monthly-monitoring-tasks)
4. [Alert Thresholds](#alert-thresholds)
5. [Incident Response](#incident-response)
6. [Escalation Procedures](#escalation-procedures)

---

## Daily Monitoring Tasks

### 1. System Health Check (Morning - First Thing)

**Time Required**: 5-10 minutes
**Responsible**: Operations Staff / System Administrator

**Tasks**:

1. **Check Overall System Health**
   ```bash
   curl -X GET "$BASE_URL/monitoring/health/detailed" -H "Authorization: Bearer $TOKEN"
   ```

   **What to Check**:
   - Status should be "healthy"
   - Database connected: true
   - Query latency < 100ms (warning if > 200ms)
   - No problematic endpoints listed

2. **Review API Status**
   ```bash
   curl -X GET "$BASE_URL/api-status" -H "Authorization: Bearer $TOKEN"
   ```

   **What to Check**:
   - All critical services "operational"
   - No degraded performance warnings
   - Response time < 2 seconds

3. **Check Performance Dashboard**
   ```bash
   curl -X GET "$BASE_URL/monitoring/metrics/endpoints/summary" -H "Authorization: Bearer $TOKEN"
   ```

   **Red Flags**:
   - Error rate > 5% on any endpoint
   - Average response time > 1000ms
   - Any endpoint with 100% error rate

**Action if Issues Found**:
- Minor issues: Document and monitor
- Error rate 5-10%: Investigate cause, create ticket
- Error rate > 10% or critical service down: Escalate immediately

---

### 2. Content Moderation Queue (Morning & Afternoon)

**Time Required**: 15-30 minutes (morning), 10-15 minutes (afternoon)
**Responsible**: Content Moderation Staff

**Tasks**:

1. **Check Event Review Queue**
   ```bash
   curl -X GET "$BASE_URL/events/moderation/queue?status_filter=PENDING" -H "Authorization: Bearer $TOKEN"
   ```

   **Target**: Clear all PENDING reviews within 48 hours

   **What to Check**:
   - Number of pending reviews
   - Any reviews older than 48 hours
   - Unusual patterns (spam, multiple from same user)

2. **Review Moderation Stats**
   ```bash
   curl -X GET "$BASE_URL/events/reviews/stats" -H "Authorization: Bearer $TOKEN"
   ```

   **Targets**:
   - Pending reviews < 50 (or custom threshold)
   - Approval rate 60-80% (too high or low suggests issue)

3. **Check Deletion History**
   ```bash
   curl -X GET "$BASE_URL/staff/moderation/deleted-reviews?days=1" -H "Authorization: Bearer $TOKEN"
   ```

   **What to Check**:
   - Any unusual deletion spike
   - Verify deletion reasons are documented
   - Check for patterns

**Action if Issues Found**:
- Pending backlog > 100: Assign additional staff
- Approval rate < 40%: Review moderation criteria
- Approval rate > 90%: May indicate insufficient scrutiny
- Deletion spike: Investigate cause (spam attack? policy change?)

---

### 3. Privacy & Security Monitoring

**Time Required**: 10-15 minutes
**Responsible**: Security Officer / Privacy Coordinator

**Tasks**:

1. **Review Recent Privacy Changes**
   ```bash
   curl -X GET "$BASE_URL/admin/audit/privacy-changes?days_back=1" -H "Authorization: Bearer $TOKEN"
   ```

   **What to Check**:
   - Normal volume of privacy changes
   - No unusual IP addresses
   - No mass changes from single user

2. **Check for Suspicious Activity**

   **Red Flags**:
   - Same user making many privacy changes quickly
   - Changes from unusual locations (VPN, foreign IPs)
   - Privacy changes on accounts with recent login issues
   - Bulk changes suggesting script/automation

3. **Review Failed Login Attempts** (if available)

   **What to Check**:
   - Spike in failed logins
   - Brute force patterns
   - Failed logins from unusual locations

**Action if Issues Found**:
- Suspicious patterns: Flag accounts for review
- Multiple failed logins: Consider temporary lock
- Bulk automated changes: Escalate to security team
- Confirmed compromise: Reset password, escalate immediately

---

### 4. Database & Performance Metrics

**Time Required**: 5-10 minutes
**Responsible**: Database Administrator / DevOps

**Tasks**:

1. **Check Slow Queries**
   ```bash
   curl -X GET "$BASE_URL/monitoring/metrics/slow-queries?limit=20&hours=24" -H "Authorization: Bearer $TOKEN"
   ```

   **Targets**:
   - Slow query rate < 5%
   - No queries consistently > 2000ms
   - No new slow queries appearing

2. **Review Query Frequency**
   ```bash
   curl -X GET "$BASE_URL/monitoring/metrics/query-frequency?top_n=10" -H "Authorization: Bearer $TOKEN"
   ```

   **What to Check**:
   - Top queries are expected (catalog search, auth, etc.)
   - No unusual queries appearing in top 10
   - Frequency patterns match expected traffic

3. **Check Cache Effectiveness**
   ```bash
   curl -X GET "$BASE_URL/staff/cache/metrics" -H "Authorization: Bearer $TOKEN"
   ```

   **Targets**:
   - Cache hit rate > 80%
   - Eviction rate reasonable (not excessive)
   - Cache size within expected bounds

**Action if Issues Found**:
- Slow query rate > 10%: Investigate queries, add indexes
- New slow query pattern: Review recent code changes
- Cache hit rate < 60%: Review cache configuration
- Unusual queries in top 10: Investigate potential attack or bug

---

### 5. Patron-Facing Services Check

**Time Required**: 5 minutes
**Responsible**: Public Services Staff

**Tasks**:

1. **Test Critical User Flows**
   - Login/logout
   - Catalog search
   - Checkout/return simulation
   - Event registration
   - Review submission

2. **Check for Patron Reports**
   - Review help desk tickets
   - Check social media mentions
   - Review patron feedback forms

3. **Verify Public Website**
   - Home page loads
   - Search functionality works
   - Events page displays correctly
   - No broken links on main pages

**Action if Issues Found**:
- Critical functionality broken: Escalate immediately
- Minor issues: Create ticket, document
- Multiple patron reports of same issue: High priority

---

## Weekly Monitoring Tasks

### 1. Comprehensive Performance Review (Monday Morning)

**Time Required**: 30-45 minutes
**Responsible**: System Administrator / DevOps Lead

**Tasks**:

1. **Export Full Performance Report**
   ```bash
   curl -X GET "$BASE_URL/monitoring/metrics/export" -H "Authorization: Bearer $TOKEN" > performance_report_$(date +%Y%m%d).json
   ```

2. **Analyze Key Metrics**

   **Review**:
   - Average response times (trend over past week)
   - Error rates by endpoint
   - Traffic patterns and peak times
   - Slow query trends
   - Cache performance trends

3. **Compare to Previous Week**

   **Look for**:
   - Degrading performance trends
   - New errors appearing
   - Unusual traffic spikes
   - Changes in user behavior patterns

4. **Generate Weekly Report**

   **Include**:
   - Summary of system health
   - Notable incidents and resolutions
   - Performance trends
   - Recommendations for optimization

**Action Items**:
- Identify optimization opportunities
- Schedule maintenance if needed
- Update capacity planning if traffic increasing
- Review and close stale tickets

---

### 2. Content Moderation Review (Tuesday)

**Time Required**: 20-30 minutes
**Responsible**: Content Moderation Lead

**Tasks**:

1. **Pull 7-Day Deletion Stats**
   ```bash
   curl -X GET "$BASE_URL/staff/moderation/deletion-stats" -H "Authorization: Bearer $TOKEN"
   ```

2. **Analyze Moderation Patterns**

   **Review**:
   - Total deletions by type (cannabis, indie, events)
   - Most common deletion reasons
   - Moderator activity (who's moderating what)
   - Approval/rejection ratios

3. **Quality Assurance**

   **Sample Review**:
   - Pull 10 random approved reviews - should they have been approved?
   - Pull 10 random rejected reviews - was rejection appropriate?
   - Check for consistency across moderators

4. **Team Feedback**

   **Discuss**:
   - Difficult moderation decisions from past week
   - Policy clarifications needed
   - Training opportunities
   - Process improvements

**Action Items**:
- Update moderation guidelines if needed
- Schedule training for inconsistent areas
- Recognize staff for good moderation work
- Address any concerning patterns

---

### 3. Privacy & Compliance Audit (Wednesday)

**Time Required**: 20-30 minutes
**Responsible**: Privacy Officer / Compliance Lead

**Tasks**:

1. **Review 7-Day Privacy Changes**
   ```bash
   curl -X GET "$BASE_URL/admin/audit/privacy-changes?days_back=7&page_size=100" -H "Authorization: Bearer $TOKEN"
   ```

2. **Analyze Trends**

   **Look for**:
   - Volume of privacy changes
   - Most common privacy settings chosen
   - Any security concerns
   - User patterns (making things more or less private?)

3. **Review GDPR/Privacy Requests**

   **Check**:
   - Any pending data subject access requests
   - Privacy policy questions from patrons
   - Deletion requests status
   - Compliance deadlines

4. **Audit Log Integrity**

   **Verify**:
   - All privacy changes are logged
   - No gaps in audit trail
   - Log retention is working correctly
   - Logs are immutable (cannot be edited)

**Action Items**:
- Respond to any pending privacy requests
- Update privacy documentation if needed
- Train staff on privacy procedures
- Document compliance status

---

### 4. Security Review (Thursday)

**Time Required**: 30 minutes
**Responsible**: Security Officer / IT Security

**Tasks**:

1. **Review Access Logs**

   **Check for**:
   - Unusual login patterns
   - Failed authentication spikes
   - Access from unusual locations
   - Potential brute force attempts

2. **Review Deleted Content**

   **Look for**:
   - Patterns of policy violations
   - Potential coordinated attacks
   - Spam or bot activity
   - Concerning user behavior

3. **Check System Updates**

   **Verify**:
   - All systems are patched
   - Security updates applied
   - Dependencies up to date
   - No critical vulnerabilities

4. **Review Security Incidents**

   **Document**:
   - Any security events from past week
   - Actions taken
   - Lessons learned
   - Preventive measures

**Action Items**:
- Apply any needed security patches
- Update security policies
- Conduct security training if needed
- Report incidents to management

---

### 5. Backup & Disaster Recovery Verification (Friday)

**Time Required**: 15-20 minutes
**Responsible**: Database Administrator / DevOps

**Tasks**:

1. **Verify Backups Completed**

   **Check**:
   - Daily backups ran successfully
   - Backup sizes are reasonable
   - No backup errors in logs
   - Offsite backups synced

2. **Test Backup Integrity**

   **Action** (monthly rotation, not all every week):
   - Restore recent backup to test environment
   - Verify data integrity
   - Test key queries work
   - Document restore time

3. **Review Disaster Recovery Plan**

   **Ensure**:
   - Contact information current
   - Procedures documented
   - Staff trained
   - Recovery time objectives can be met

**Action Items**:
- Fix any backup failures immediately
- Update disaster recovery documentation
- Schedule DR drill if needed
- Document backup/restore procedures

---

## Monthly Monitoring Tasks

### 1. Comprehensive System Audit (First Monday)

**Time Required**: 2-3 hours
**Responsible**: IT Director / System Administrator

**Tasks**:

1. **Full Performance Analysis**

   **Review 30-day metrics**:
   - Overall system uptime
   - Average response times by endpoint
   - Error rates and trends
   - Traffic growth patterns
   - Peak usage times
   - Resource utilization (CPU, memory, disk)

2. **Capacity Planning**

   **Analyze**:
   - Database growth rate
   - Storage capacity remaining
   - Network bandwidth usage
   - Server load trends
   - Projected needs for next 3-6 months

3. **Cost Analysis**

   **Review**:
   - Infrastructure costs
   - Cloud service usage
   - Unexpected expenses
   - Cost optimization opportunities

**Deliverable**: Monthly System Health Report to management

---

### 2. Content & Moderation Analytics (First Week)

**Time Required**: 1-2 hours
**Responsible**: Content Services Manager

**Tasks**:

1. **30-Day Moderation Analysis**

   **Compile**:
   - Total reviews moderated by type
   - Approval/rejection rates
   - Deletion reasons breakdown
   - Moderator productivity
   - Average time to moderate

2. **Content Quality Assessment**

   **Sample**:
   - 50 random approved reviews - quality check
   - 25 random rejections - consistency check
   - All removals - appropriate?

3. **Patron Feedback Analysis**

   **Review**:
   - Complaints about moderation
   - Positive feedback on content
   - Feature requests
   - Confusion about policies

**Deliverable**: Monthly Content Moderation Report

---

### 3. Privacy & Compliance Report (First Week)

**Time Required**: 1-2 hours
**Responsible**: Privacy Officer

**Tasks**:

1. **30-Day Privacy Activity**

   **Compile**:
   - Total privacy changes by type
   - Privacy setting preferences
   - GDPR requests processed
   - Privacy incidents

2. **Compliance Status**

   **Verify**:
   - All GDPR requests met deadlines
   - Data retention policies followed
   - Audit logs complete and immutable
   - Privacy policy up to date

3. **Training & Awareness**

   **Review**:
   - Staff training completion
   - Policy violations by staff
   - Areas needing more training

**Deliverable**: Monthly Privacy & Compliance Report

---

### 4. Security Posture Review (Second Week)

**Time Required**: 2-3 hours
**Responsible**: Security Officer / CISO

**Tasks**:

1. **Threat Analysis**

   **Review**:
   - Security incidents from past month
   - Failed attack attempts
   - Vulnerability scans
   - Penetration test results (if applicable)

2. **Access Review**

   **Audit**:
   - User accounts and permissions
   - Staff role assignments
   - Inactive accounts to disable
   - Privileged access usage

3. **Security Metrics**

   **Track**:
   - Failed login rate
   - Successful attacks (should be zero)
   - Mean time to detect incidents
   - Mean time to respond
   - Security patch lag time

**Deliverable**: Monthly Security Report

---

### 5. User Experience & Feature Usage (Third Week)

**Time Required**: 1-2 hours
**Responsible**: Product Manager / UX Lead

**Tasks**:

1. **Feature Usage Analysis**

   **Track**:
   - Event registrations and reviews
   - Privacy setting changes
   - Cannabis resource usage (age-verified users)
   - Indie ebook borrows and reviews
   - Active vs. inactive features

2. **User Feedback Compilation**

   **Review**:
   - Help desk tickets by category
   - Feature requests
   - Bug reports
   - Usability complaints

3. **Engagement Metrics**

   **Analyze**:
   - Daily/monthly active users
   - User retention rates
   - Feature adoption rates
   - Drop-off points

**Deliverable**: Monthly UX & Product Report

---

### 6. Database Maintenance & Optimization (Fourth Week)

**Time Required**: 2-4 hours
**Responsible**: Database Administrator

**Tasks**:

1. **Database Health Check**

   **Run**:
   - VACUUM ANALYZE (PostgreSQL)
   - Index maintenance
   - Statistics update
   - Orphaned record cleanup

2. **Performance Optimization**

   **Review**:
   - Slow query log
   - Missing indexes
   - Query plan analysis
   - Table bloat

3. **Data Quality**

   **Check**:
   - Referential integrity
   - Data consistency
   - Duplicate records
   - Orphaned data

4. **Backup Testing**

   **Perform**:
   - Full backup restore test
   - Point-in-time recovery test
   - Document recovery time
   - Update procedures

**Deliverable**: Database Health Report

---

## Alert Thresholds

### Critical (Immediate Response Required)

| Metric | Threshold | Action |
|--------|-----------|--------|
| System Down | Any critical service unavailable | Escalate to on-call engineer immediately |
| Database Unavailable | Cannot connect to database | Page DBA and DevOps lead |
| Error Rate | > 25% on any endpoint | Stop deployments, investigate immediately |
| Security Breach | Confirmed unauthorized access | Activate incident response team |
| Data Loss | Any indication of data corruption | Stop writes, restore from backup |

### High Priority (Response within 1 hour)

| Metric | Threshold | Action |
|--------|-----------|--------|
| Error Rate | 10-25% on critical endpoint | Investigate, prepare rollback plan |
| Response Time | Average > 3000ms | Check server resources, slow queries |
| Disk Space | < 10% free | Clean up logs, plan capacity increase |
| CPU Usage | > 90% sustained 15+ minutes | Check for runaway processes |
| Memory Usage | > 90% | Investigate memory leaks, consider restart |

### Medium Priority (Response within 4 hours)

| Metric | Threshold | Action |
|--------|-----------|--------|
| Error Rate | 5-10% | Create ticket, investigate during business hours |
| Response Time | Average > 1500ms | Review slow queries, consider optimization |
| Slow Queries | > 10% of queries | Add to optimization backlog |
| Cache Hit Rate | < 70% | Review cache configuration |
| Moderation Backlog | > 100 pending reviews | Assign additional moderators |

### Low Priority (Response within 24 hours)

| Metric | Threshold | Action |
|--------|-----------|--------|
| Error Rate | 2-5% | Document, monitor, investigate if persists |
| Response Time | Average > 1000ms | Add to optimization list |
| Disk Space | < 20% free | Plan cleanup or expansion |
| Privacy Changes Spike | 3x normal volume | Review for suspicious activity |

---

## Incident Response

### Incident Classification

**Severity 1 (Critical)**:
- System completely down
- Data breach or security incident
- Data loss or corruption
- Legal/compliance violation

**Severity 2 (High)**:
- Major functionality broken
- Significant performance degradation
- Security vulnerability discovered
- Compliance deadline at risk

**Severity 3 (Medium)**:
- Non-critical feature broken
- Moderate performance issues
- Minor security concern
- Routine compliance task

**Severity 4 (Low)**:
- Cosmetic issues
- Feature enhancement requests
- Documentation updates
- Routine maintenance

### Response Procedures

**For Severity 1 Incidents**:

1. **Immediate Actions** (within 5 minutes):
   - Declare incident
   - Page on-call team
   - Create incident ticket
   - Start incident log

2. **Assessment** (within 15 minutes):
   - Determine scope and impact
   - Identify root cause if possible
   - Determine affected users
   - Estimate time to resolution

3. **Communication** (within 30 minutes):
   - Notify management
   - Post status update for staff
   - Prepare patron communication if needed
   - Update every 30 minutes

4. **Resolution**:
   - Fix issue or implement workaround
   - Verify fix in production
   - Monitor for recurrence
   - Document resolution

5. **Post-Incident** (within 48 hours):
   - Conduct post-mortem
   - Document lessons learned
   - Create prevention tasks
   - Update runbooks

---

## Escalation Procedures

### Level 1: First Responder (Staff Member)

**Handle**:
- Routine monitoring
- Low severity issues
- Standard moderation decisions

**Escalate to Level 2 if**:
- Issue persists after standard troubleshooting
- Security concern identified
- Unsure of appropriate action
- Policy interpretation needed

### Level 2: Team Lead / Supervisor

**Handle**:
- Medium severity issues
- Policy interpretation
- Staff support and training
- Non-urgent security concerns

**Escalate to Level 3 if**:
- High severity issue
- Security incident
- Compliance violation
- Legal implications
- Resource constraints

### Level 3: Department Manager

**Handle**:
- High severity issues
- Resource allocation
- Policy decisions
- Vendor coordination
- Major security incidents

**Escalate to Level 4 if**:
- Critical system failure
- Confirmed data breach
- Legal action threatened
- Major budget implications
- Public relations crisis

### Level 4: Executive Team

**Handle**:
- Critical incidents
- Legal matters
- Major security breaches
- Public communications
- Regulatory issues

---

## Contact Directory

### Primary Contacts

| Role | Contact | Phone | Email | Hours |
|------|---------|-------|-------|-------|
| On-Call Engineer | Rotation | (555) 123-4500 | oncall@library.example.com | 24/7 |
| Database Admin | Alice Johnson | (555) 123-4501 | dba@library.example.com | 8am-6pm |
| Security Officer | Bob Smith | (555) 123-4502 | security@library.example.com | 24/7 |
| IT Director | Carol Williams | (555) 123-4503 | itdirector@library.example.com | Business hours |

### Escalation Contacts

| Level | Contact | Phone | Email |
|-------|---------|-------|-------|
| Operations Manager | David Chen | (555) 123-4510 | opsmanager@library.example.com |
| Library Director | Emily Rodriguez | (555) 123-4520 | director@library.example.com |
| Legal Counsel | Frank Martinez | (555) 123-4530 | legal@library.example.com |

### Vendor Support

| Service | Contact | Phone | SLA |
|---------|---------|-------|-----|
| Cloud Provider | support@cloudprovider.com | (800) 555-0100 | 1 hour |
| Database Vendor | support@dbvendor.com | (800) 555-0200 | 4 hours |

---

## Monitoring Tools & Dashboards

### Internal Tools

1. **Performance Dashboard**: `$BASE_URL/monitoring/metrics/performance`
2. **Health Check**: `$BASE_URL/monitoring/health/detailed`
3. **Moderation Queue**: `$BASE_URL/events/moderation/queue`
4. **Privacy Audit**: `$BASE_URL/admin/audit/privacy-changes`

### External Monitoring (if configured)

1. **Uptime Monitoring**: e.g., Pingdom, UptimeRobot
2. **Application Performance**: e.g., New Relic, DataDog
3. **Log Aggregation**: e.g., Splunk, ELK Stack
4. **Error Tracking**: e.g., Sentry, Rollbar

---

## Change Log

- **Version 1.0** (2026-02-01): Initial operations monitoring guide created
- Updates will be tracked here as procedures evolve

---

**For Questions or Updates**: Contact the Operations Manager or IT Director
