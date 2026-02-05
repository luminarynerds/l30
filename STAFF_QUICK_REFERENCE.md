<!--
Title: LSC Library Staff Quick Reference
Purpose: Quick reference guide for daily staff operations and procedures
Owner: Training Team
Last-Reviewed: 2026-02-05
Status: current
Category: training
-->

# LSC Library Staff Quick Reference

**Version**: 1.0
**Last Updated**: 2026-02-01
**Print this page and keep at your desk for quick lookups**

---

## Emergency Contacts

| Issue Type | Contact | Phone | Response Time |
|------------|---------|-------|---------------|
| System Down | IT Support | (555) 123-4500 | Immediate |
| Security Incident | Security Officer | (555) 123-4502 | Immediate |
| Database Emergency | Database Admin | (555) 123-4501 | 1 hour |
| Privacy/Legal | Privacy Officer | (555) 123-4550 | 4 hours |
| General IT Help | IT Helpdesk | (555) 123-4500 | 4 hours |

**After Hours Emergency**: Call (555) 123-9999 and press 1 for on-call technician

---

## Quick Access URLs

| Resource | URL | Notes |
|----------|-----|-------|
| Staff Portal | `/staff` | Main dashboard |
| Event Moderation | `/events/moderation/queue` | PENDING reviews |
| Privacy Audit | `/admin/audit/privacy-changes` | Last 7 days default |
| Deleted Reviews | `/staff/moderation/deleted-reviews` | All review types |
| System Health | `/monitoring/health/detailed` | Check before escalating issues |
| API Status | `/api-status` | Service availability |

---

## Daily Tasks Checklist

### Morning (First 15 Minutes)

- [ ] **System Health**: Check `/monitoring/health/detailed` (all green?)
- [ ] **Moderation Queue**: Review pending event reviews (`/events/moderation/queue`)
- [ ] **Flagged Content**: Check for overnight flags or reports
- [ ] **Email**: Respond to urgent patron inquiries
- [ ] **Scheduled Jobs**: Verify overnight jobs ran (fines, holds, backups)

### Afternoon (10 Minutes)

- [ ] **Clear Moderation Queue**: Process remaining pending reviews
- [ ] **Privacy Audit**: Quick scan of last 24 hours (`/admin/audit/privacy-changes`)
- [ ] **Patron Support**: Respond to review/privacy questions
- [ ] **Document Issues**: Log any problems encountered

### End of Day (5 Minutes)

- [ ] **System Status**: Final health check
- [ ] **Pending Items**: Note any urgent items for tomorrow
- [ ] **Escalations**: Ensure all issues reported or resolved

---

## Event Review Moderation

### Quick Decision Guide

| Scenario | Action | Notes |
|----------|--------|-------|
| Constructive feedback, appropriate language | **APPROVE** | Default for quality reviews |
| Off-topic, too short, duplicate | **REJECT** | Provide reason |
| Profanity, personal attacks, hate speech | **REMOVE** | Document thoroughly |
| Sarcasm or borderline content | **APPROVE** (if not mean-spirited) | When in doubt, err on side of approval |

### Moderation Workflow

1. **Access Queue**: Events > Review Moderation (or `/events/moderation/queue`)
2. **Filter**: PENDING status (default)
3. **Read Review**: Full text + rating + patron info
4. **Choose Action**: Approve / Reject / Remove
5. **Provide Reason**: Required for reject/remove
6. **Confirm**: Action takes effect immediately

### Keyboard Shortcuts

- **A** - Approve selected review
- **R** - Reject selected review
- **X** - Remove selected review
- **N** - Next review
- **P** - Previous review
- **?** - Help / Show all shortcuts

### Target Metrics

- **Response Time**: Clear within 48 hours
- **Approval Rate**: 70-85% (too low or high suggests issue)
- **Processing Time**: 1-2 minutes per review average

---

## Privacy Audit

### When to Check

- **Daily**: Morning scan (15 min) - last 24 hours
- **Weekly**: Full review (30 min) - last 7 days
- **On Request**: Patron reports suspicious activity

### Red Flags

| Pattern | Possible Issue | Action |
|---------|----------------|--------|
| 10+ changes from one user in 1 hour | Account compromise | Investigate, reset password |
| Changes from foreign IP / VPN | Suspicious access | Contact patron to verify |
| Changes at 3 AM local time | Unusual timing | Check if legitimate |
| Mass changes (50+ users same hour) | System issue or campaign | Investigate cause |

### Investigation Steps

1. **Pull Audit Log**: `/admin/audit/privacy-changes?user_email=[patron@email.com]`
2. **Check IP Address**: Compare to patron's typical IPs (login history)
3. **Verify Timing**: Does timestamp match patron's usual activity?
4. **Contact Patron**: If suspicious, verify they made the changes
5. **Document**: Log findings in incident report
6. **Escalate**: If confirmed compromise, report to security

---

## Review Management

### Cannabis Review Deletion

**Who Can Delete**: Author (anytime) | Staff (anytime)

**Process**:
1. Find review on strain page
2. Click "Delete" button
3. Enter deletion reason (required)
4. Confirm

**API**:
```bash
curl -X DELETE "$BASE_URL/api/v1/cannabis/reviews/{id}" \
  -H "Authorization: Bearer $STAFF_TOKEN" \
  -d '{"reason": "User requested"}'
```

### Indie Ebook Review Deletion

**Who Can Delete**: Author (24 hours) | Staff (anytime)

**Process**:
1. Find review on ebook page or via borrows
2. Click "Delete Review"
3. Enter reason
4. Confirm

**Time-Based Authorization**:
- **Within 24h**: Author can self-delete
- **After 24h**: Author must contact staff (you)
- **Staff**: Can delete regardless of age

**Restoration** (Staff Only):
```bash
curl -X POST "$BASE_URL/api/v1/indie/borrows/{id}/review/restore" \
  -H "Authorization: Bearer $STAFF_TOKEN" \
  -d '{"restore_reason": "Deleted by mistake"}'
```

### Standard Deletion Reasons

Use consistent language for analytics:
- "User requested removal"
- "Inappropriate language / Profanity"
- "Personal attack / Harassment"
- "Spam / Advertising"
- "Off-topic / Irrelevant"
- "Duplicate review"
- "Privacy violation"
- "Hate speech / Discrimination"
- "Medical misinformation" (cannabis reviews)

---

## Data Subject Access Requests (DSARs)

### Timeline

| Regulation | Legal Deadline | Our Target |
|------------|----------------|------------|
| GDPR (EU) | 30 days | 14 days |
| CCPA (CA) | 45 days | 21 days |

### Process Overview

1. **Receive Request**: Email, letter, or in-person
2. **Log Request**: Assign tracking number (DSAR-YYYY-MM-DD-###)
3. **Verify Identity**: Check ID, confirm account details
4. **Generate Export**: `/api/v1/privacy/export-data` (API)
5. **Review Export**: Remove other patrons' data, verify accuracy
6. **Deliver Securely**: Encrypted email or secure portal
7. **Document Completion**: Close tracking ticket

### Quick Export (API)

```bash
curl -X POST "$BASE_URL/api/v1/privacy/export-data" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"user_id": 12345}' \
  > patron_data_12345.json
```

---

## Account Deletion Requests

### Blockers (Must Resolve First)

- [ ] All items returned
- [ ] All fines paid
- [ ] No active holds
- [ ] No upcoming event registrations (within 7 days)

### Process

1. **Check Blockers**: Verify account is clear
2. **Grace Period**: Mark account "Pending Deletion" (30 days)
3. **Notify Patron**: Send confirmation with cancellation instructions
4. **Wait**: 30 days (patron can cancel anytime)
5. **Execute**: After 30 days, if no cancellation, delete account
6. **Block Email**: Add to blocklist for 90 days (prevent accidental re-registration)

### What Gets Deleted

- Personal information (name, email, phone, address)
- Reading history (if enabled)
- Preferences and settings
- Holds and favorites
- Reading lists
- Event registrations

### What Gets Anonymized (Not Deleted)

- Circulation statistics (user_id set to null)
- Financial records (legal requirement, user_id set to null)

---

## Common API Commands

### Authentication

```bash
# Get auth token (save to $STAFF_TOKEN)
curl -X POST "$BASE_URL/api/v1/auth/login" \
  -d '{"email": "staff@library.com", "password": "password"}'
```

### System Health

```bash
# Quick health check
curl "$BASE_URL/api/v1/health/live"

# Detailed health (includes DB, Redis)
curl "$BASE_URL/api/v1/health/detailed"

# Metrics
curl "$BASE_URL/api/v1/metrics"
```

### Moderation

```bash
# Event review moderation queue
curl "$BASE_URL/api/v1/events/moderation/queue?status_filter=PENDING" \
  -H "Authorization: Bearer $STAFF_TOKEN"

# Moderate event review
curl -X POST "$BASE_URL/api/v1/events/reviews/{id}/moderate" \
  -H "Authorization: Bearer $STAFF_TOKEN" \
  -d '{"action": "approve", "reason": "Quality feedback"}'

# Deletion statistics
curl "$BASE_URL/api/v1/staff/moderation/deletion-stats" \
  -H "Authorization: Bearer $STAFF_TOKEN"
```

### Privacy

```bash
# Privacy audit log (last 7 days)
curl "$BASE_URL/api/v1/admin/audit/privacy-changes?days_back=7" \
  -H "Authorization: Bearer $STAFF_TOKEN"

# Data export for patron
curl -X POST "$BASE_URL/api/v1/privacy/export-data" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"user_id": 12345}'
```

---

## Troubleshooting Quick Fixes

### Cannot Access Moderation Queue

**Try**:
1. Log out and back in
2. Clear browser cache (Ctrl+Shift+Delete)
3. Verify you have STAFF or ADMIN role
4. Try different browser

**Still Failing?** Email `itsupport@library.example.com`

### System Seems Slow

**Check**:
1. System health: `/monitoring/health/detailed`
2. Your internet connection (ping test)
3. Other services on your computer (close unused tabs/apps)
4. Time of day (peak usage = slower performance)

**Report if**: Slow across all staff, affects patrons, persists > 15 minutes

### Review Won't Delete

**Common Causes**:
- Already deleted (check deleted reviews dashboard)
- Insufficient permissions (need STAFF role)
- Session expired (log out/in)
- Database error (contact IT)

**Verify**: Try API direct:
```bash
curl -X DELETE "$BASE_URL/api/v1/cannabis/reviews/{id}" \
  -H "Authorization: Bearer $STAFF_TOKEN" \
  -d '{"reason": "Test"}'
```

### Privacy Export Fails

**Large Datasets**: Patron with 10,000+ records may timeout
- **Solution**: Request extended timeout or segment export

**Temporary Glitch**: Retry after 5 minutes

**Persistent Failure**: Email `dbadmin@library.example.com` with:
- User ID
- Error message
- Timestamp

---

## Escalation Decision Tree

### Level 1: Self-Troubleshoot (5 minutes)

- Check documentation (this page, training guides)
- Try common fixes (log out/in, clear cache, different browser)
- Check system status page
- Ask peer moderator for quick input

### Level 2: Team Lead / Supervisor

**Escalate If**:
- Issue persists after self-troubleshooting
- Policy interpretation needed
- Patron complaint
- Unusual moderation case
- Security concern

**Contact**: `moderation-lead@library.example.com` or (555) 123-4550

### Level 3: IT Support / Department Manager

**Escalate If**:
- Technical failure (database, API)
- System outage
- Security incident
- Legal concern
- Resource constraints (need more staff/tools)

**Contact**: `itsupport@library.example.com` or (555) 123-4500

### Level 4: Director / Legal Counsel

**Escalate If**:
- Data breach
- Legal action threatened
- Media attention
- Regulatory investigation
- Major policy decision

**Contact**: `director@library.example.com` or (555) 123-4520

---

## Weekly Metrics to Track

| Metric | How to Find | Target |
|--------|-------------|--------|
| Pending Event Reviews | `/events/moderation/queue` | < 50 |
| Average Review Age | Moderation queue | < 48 hours |
| Privacy Changes | `/admin/audit/privacy-changes?days_back=7` | Monitor trends |
| Deleted Reviews (7d) | `/staff/moderation/deletion-stats` | Track patterns |
| System Uptime | `/api-status` | > 99.5% |
| Slow Queries | `/monitoring/metrics/slow-queries` | < 5% of total |

---

## Keyboard Shortcuts & Productivity Tips

### Browser Shortcuts

- **Ctrl+Shift+T**: Reopen closed tab
- **Ctrl+L**: Focus address bar (quick navigation)
- **Ctrl+T**: New tab
- **Ctrl+W**: Close tab
- **Ctrl+Shift+N**: Incognito mode (test as public user)

### Moderation Shortcuts (in moderation queue)

- **A**: Approve
- **R**: Reject
- **X**: Remove
- **N**: Next
- **P**: Previous
- **F**: Filter
- **S**: Search
- **?**: Show all shortcuts

### Productivity Tips

1. **Use Filters**: Don't scroll through all reviews, filter by status
2. **Batch Process**: Process all reviews for one event at once
3. **Keyboard Nav**: Learn shortcuts, save time
4. **Take Breaks**: Don't moderate > 30 reviews without break (fatigue = errors)
5. **Document Edge Cases**: Save time for next occurrence

---

## Policy Quick Reference

### Content Policy (Reviews)

**APPROVE**:
- Constructive feedback
- Relevant to resource
- Appropriate language (even if critical)
- Specific details/examples

**REMOVE**:
- Personal attacks
- Profanity / hate speech
- Harassment / bullying
- Spam / advertising
- Private information
- Medical misinformation (cannabis)

**EDGE CASES**:
- Sarcasm: Allow if good-natured
- Strong opinions: Allow if respectful
- Negative reviews: Allow if constructive
- Staff reviews: Must disclose affiliation

### Privacy Policy

**Patron Rights**:
- Access their data (GDPR Article 15)
- Delete their data (GDPR Article 17)
- Export their data (GDPR Article 20)
- Correct inaccurate data
- Opt-out of optional data collection

**Our Responsibilities**:
- Respond within 30 days (we target 14)
- Verify identity before fulfilling requests
- Maintain audit trail (immutable logs)
- Protect patron privacy at all times
- Train staff on privacy practices

**Children (Under 13)**:
- Parental consent required (COPPA)
- Cannot collect unnecessary data
- Must delete on parent request
- Annual consent re-verification

---

## Printable Cheat Sheet (Cut Here)

```
┌─────────────────────────────────────────────────────────────┐
│              LSC LIBRARY STAFF CHEAT SHEET                  │
├─────────────────────────────────────────────────────────────┤
│ EMERGENCY CONTACTS                                          │
│ • IT Support: (555) 123-4500                                │
│ • Security: (555) 123-4502                                  │
│ • After Hours: (555) 123-9999 press 1                       │
├─────────────────────────────────────────────────────────────┤
│ DAILY CHECKS                                                │
│ ☐ System health (/monitoring/health/detailed)              │
│ ☐ Moderation queue (/events/moderation/queue)              │
│ ☐ Privacy audit (/admin/audit/privacy-changes)             │
│ ☐ Flagged content (check notifications)                    │
├─────────────────────────────────────────────────────────────┤
│ MODERATION QUICK GUIDE                                      │
│ • Constructive + Appropriate = APPROVE                      │
│ • Off-topic / Too short = REJECT                            │
│ • Profanity / Attacks = REMOVE                              │
│ • Keyboard: A=Approve, R=Reject, X=Remove, N=Next           │
├─────────────────────────────────────────────────────────────┤
│ PRIVACY RED FLAGS                                           │
│ • 10+ changes in 1 hour (same user)                         │
│ • Changes from foreign IP / VPN                             │
│ • Changes at unusual times (3 AM)                           │
│ • Mass changes (50+ users same hour)                        │
├─────────────────────────────────────────────────────────────┤
│ ESCALATION LEVELS                                           │
│ 1. Self-troubleshoot (5 min)                                │
│ 2. Team Lead: moderation-lead@library.example.com          │
│ 3. IT Support: itsupport@library.example.com               │
│ 4. Director: director@library.example.com                  │
├─────────────────────────────────────────────────────────────┤
│ DSAR RESPONSE TIME                                          │
│ • GDPR: 30 days max (target 14)                             │
│ • CCPA: 45 days max (target 21)                             │
├─────────────────────────────────────────────────────────────┤
│ ACCOUNT DELETION BLOCKERS                                   │
│ ☐ All items returned                                        │
│ ☐ All fines paid                                            │
│ ☐ No active holds                                           │
│ ☐ No upcoming events (7 days)                               │
└─────────────────────────────────────────────────────────────┘
```

---

## Additional Resources

| Document | Purpose | Location |
|----------|---------|----------|
| STAFF_TRAINING_EVENT_MODERATION.md | Comprehensive event review moderation guide | `/opt/lsc/` |
| STAFF_TRAINING_PRIVACY_AUDIT.md | Privacy compliance and audit procedures | `/opt/lsc/` |
| STAFF_TRAINING_REVIEW_MANAGEMENT.md | Cannabis and indie review management | `/opt/lsc/` |
| OPERATIONS_MONITORING.md | System monitoring procedures | `/opt/lsc/` |
| TROUBLESHOOTING_GUIDE.md | Detailed troubleshooting steps | `/opt/lsc/training/` |
| GOLIVE_CHECKLIST.md | Pre-launch checklist (reference) | `/opt/lsc/` |

---

## Version History

- **1.0** (2026-02-01): Initial quick reference created

---

**For Questions or Updates**: Contact `training@library.example.com` or your supervisor

**Printable Version**: This document is designed to be printed double-sided on 3-4 pages
