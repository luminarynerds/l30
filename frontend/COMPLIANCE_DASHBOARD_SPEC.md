<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Compliance Dashboard Specification

**Admin Dashboard for Accessibility & Compliance Monitoring**

**Document Version:** 1.0
**Status:** Specification (Ready for Implementation)
**Estimated Effort:** 6-8 hours (one developer)
**Priority:** High

---

## Overview

The Compliance Dashboard is an admin-only interface for monitoring and tracking accessibility and regulatory compliance status across the LSC system in real-time.

### Goals

✅ **Real-time Visibility** - See current compliance status at a glance
✅ **Historical Tracking** - Monitor compliance trends over time
✅ **Issue Management** - Track accessibility issues and remediation
✅ **Audit Evidence** - Generate compliance reports for auditors
✅ **Team Accountability** - Track who's responsible for what

---

## Pages & Features

### 1. Dashboard Home

**URL:** `/admin/compliance`

**At-a-Glance Metrics:**

```
┌─────────────────────────────────────────────────────┐
│                   Compliance Status                  │
├─────────────────────────────────────────────────────┤
│                                                      │
│  WCAG 2.1 AA        │  36/36 Tests ✅ (100%)      │
│  Last Checked: Today, 2:15 AM                       │
│                                                      │
│  Keyboard Nav       │  All Tests ✅ Passing        │
│  Last Checked: Today, 2:15 AM                       │
│                                                      │
│  COPPA Compliance   │  ✅ Parental Consent OK      │
│  Last Checked: Today, 6:30 AM                       │
│                                                      │
│  CAN-SPAM          │  ✅ All Emails Compliant     │
│  Last Checked: Today, 6:30 AM                       │
│                                                      │
│  Audit Logging     │  ✅ 100+ Actions Tracked     │
│  Last Checked: Today, 6:30 AM                       │
│                                                      │
│  Law Enforcement   │  ✅ Secure (5 requests)      │
│  Last Checked: Today, 6:30 AM                       │
│                                                      │
└─────────────────────────────────────────────────────┘
```

**Each section clickable to drill-down:**

- Click "WCAG 2.1 AA" → See detailed test results
- Click "COPPA Compliance" → See parental consent audit trail
- Click "Audit Logging" → See recent audit events

---

### 2. WCAG Accessibility Tests

**URL:** `/admin/compliance/wcag`

**Test Results Table:**

```
┌──────────────────────────────────────────────────────────────┐
│ WCAG 2.1 AA Test Results                                    │
├──────────────────────────────────────────────────────────────┤
│ Status: PASSING ✅  |  Last Run: Today 2:15 AM              │
│ Pass Rate: 36/36 (100%)  |  Duration: 9.87s                │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  Category          │ Count │ Status  │ Details             │
│ ────────────────────────────────────────────────────────── │
│  Page Accessibility│  8    │   ✅    │ All pages compliant │
│  Form Validation  │  8    │   ✅    │ All labels present  │
│  Link Descriptors │  8    │   ✅    │ No generic text     │
│  ARIA Attributes  │  8    │   ✅    │ All valid           │
│  Heading Hierarchy│  4    │   ✅    │ Proper structure    │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

**Actions:**
- [View Full Report] - Detailed test results
- [Run Tests Now] - Manually trigger tests
- [View History] - See past test runs
- [Download Report] - CSV/PDF export

**History Graph:**
```
Pass Rate Over Time (Last 30 days)
100% ┤ ●─●─●─●─●─●─●─●─●─●─●─●─●─●─●
     │ │ │ │ │ │ │ │ │ │ │ │ │ │ │ │
  98%┤ │ │ │ │ │ │ │ │ │ │ │ │ │ │ │
     │ │ │ │ │ │ │ │ │ │ │ │ │ │ │ │
  96%┤ │ │ │ │ │ │ │ │ │ │ │ │ │ │ │
     └─┴─┴─┴─┴─┴─┴─┴─┴─┴─┴─┴─┴─┴─┴─┘
     1  5  10 15 20 25 30
```

---

### 3. Keyboard Navigation

**URL:** `/admin/compliance/keyboard`

**E2E Test Results:**

```
┌──────────────────────────────────────────────────────────────┐
│ Keyboard Navigation E2E Tests                               │
├──────────────────────────────────────────────────────────────┤
│ Status: PASSING ✅  |  Last Run: Today 2:20 AM              │
│ Pass Rate: 50/50 (100%)  |  Duration: 5.43s                │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  Test Suite             │ Count │ Status  │ Notes          │
│ ─────────────────────────────────────────────────────────── │
│  Tab Navigation         │  10   │   ✅    │  All pages     │
│  Focus Indicators       │  10   │   ✅    │  3px+ visible  │
│  Form Interaction       │  8    │   ✅    │  All working   │
│  Keyboard Shortcuts     │  10   │   ✅    │  Functional    │
│  No Keyboard Traps      │  8    │   ✅    │  Can always tab│
│  Menu Navigation        │  4    │   ✅    │  Arrow keys OK │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

**Pages Tested:**
- Home
- Catalog
- Events
- Login
- Contact
- Forms (all)

---

### 4. COPPA Compliance

**URL:** `/admin/compliance/coppa`

**Status Overview:**

```
┌──────────────────────────────────────────────────────────────┐
│ COPPA (Children's Privacy Protection)                       │
├──────────────────────────────────────────────────────────────┤
│ Status: COMPLIANT ✅                                        │
│ Age Threshold: 13 years (Federal Law)                       │
│ Last Verification: Today, 6:30 AM                           │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  Requirement              │ Status │ Last Checked          │
│ ─────────────────────────────────────────────────────────── │
│  Age Verification        │   ✅   │  Today 6:30 AM        │
│  Parental Consent        │   ✅   │  Today 6:30 AM        │
│  Data Minimization       │   ✅   │  Today 6:30 AM        │
│  Parent Notification     │   ✅   │  Today 6:30 AM        │
│  Automatic Age Transition│   ✅   │  Today 6:30 AM        │
│  Account Deletion        │   ✅   │  Today 6:30 AM        │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

**Child Accounts Statistics:**

```
┌──────────────────────────────┐
│ Active Child Accounts: 247   │
│ Pending Consent: 12          │
│ Consented: 235               │
│ Age-Transitioned: 89         │
│ Deleted (Request): 5         │
└──────────────────────────────┘
```

**Parental Consent Audit Trail:**
```
Date        │ Event                    │ Email        │ Status
────────────┼──────────────────────────┼──────────────┼──────────
Today 10:30 │ Parent Verified Consent  │ parent@... ✓ │ Accepted
Today 9:15  │ Verification Email Sent  │ parent@... ✓ │ Delivered
Today 8:45  │ Child Account Created    │ child@...    │ Pending
```

**Actions:**
- [Audit Parental Consents] - Review consent records
- [Age Transition Report] - See accounts that auto-transitioned
- [Request Audit] - Run compliance check

---

### 5. CAN-SPAM Compliance

**URL:** `/admin/compliance/can-spam`

**Email Compliance Status:**

```
┌──────────────────────────────────────────────────────────────┐
│ CAN-SPAM Compliance (Email Marketing Laws)                  │
├──────────────────────────────────────────────────────────────┤
│ Status: COMPLIANT ✅                                        │
│ Last Verification: Today, 6:30 AM                           │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  Requirement              │ Status │ Last Checked          │
│ ─────────────────────────────────────────────────────────── │
│  Physical Address        │   ✅   │  123 Main St...       │
│  Unsubscribe Links       │   ✅   │  All emails            │
│  Transactional Email Mark│   ✅   │  All templates        │
│  Subject Line Honesty    │   ✅   │  Templates reviewed    │
│  Sender Identity         │   ✅   │  "LSC Library"         │
│  Reply-To Address        │   ✅   │  help@lsc.library      │
│  Unsubscribe Processing  │   ✅   │  10 day limit          │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

**Email Template Audit:**
```
Template              │ Status │ Footer │ Unsubscribe │ Last Sent
──────────────────────┼────────┼────────┼─────────────┼──────────
po_submitted.html     │   ✅   │   ✓    │      ✓      │ Today
po_approved.html      │   ✅   │   ✓    │      ✓      │ Today
po_rejected.html      │   ✅   │   ✓    │      ✓      │ Today
```

**Unsubscribe Statistics:**
```
Unsubscribe Requests (Last 30 days): 12
Processed Successfully: 12 (100%)
Failed: 0
Avg Processing Time: 2 hours
```

---

### 6. Audit Logging

**URL:** `/admin/compliance/audit-logging`

**Audit Log Statistics:**

```
┌──────────────────────────────────────────────────────────────┐
│ Audit Logging Coverage                                      │
├──────────────────────────────────────────────────────────────┤
│ Status: COMPREHENSIVE ✅                                    │
│ Total Action Types: 100+                                    │
│ Total Logged Events (Last 30 days): 45,237                  │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  Category              │ Actions │ Events (30d)│ Status     │
│ ─────────────────────────────────────────────────────────── │
│  User Management      │   10    │    2,345    │    ✅      │
│  GDPR Operations      │    5    │      234    │    ✅      │
│  Circulation          │   15    │    8,456    │    ✅      │
│  Fine Management      │    6    │    3,421    │    ✅      │
│  Privacy Settings     │    7    │      891    │    ✅      │
│  Content Moderation   │    4    │      156    │    ✅      │
│  Board/Governance     │   48    │      723    │    ✅      │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

**Recent Audit Events:**
```
Timestamp      │ Action              │ User           │ Entity     │ Status
───────────────┼────────────────────┼────────────────┼────────────┼────────
Today 10:30 AM │ GDPR_DELETION_COMP │ sys-admin      │ User #456  │   ✅
Today 09:45 AM │ RESET_PASSWORD     │ staff-001      │ User #123  │   ✅
Today 08:15 AM │ PRIVACY_SETTING_CHANGED │ User#789  │ User #789  │   ✅
Today 07:30 AM │ FEE_WAIVED         │ staff-002      │ Fine #567  │   ✅
```

**Immutability Status:**
- ✅ All logs are append-only (cannot be modified)
- ✅ Database-level protections enforced
- ✅ No deletion of historical records
- ✅ Timestamps are server-generated

---

### 7. Law Enforcement Requests

**URL:** `/admin/compliance/law-enforcement`

**Request Tracking:**

```
┌──────────────────────────────────────────────────────────────┐
│ Law Enforcement Request Handling                            │
├──────────────────────────────────────────────────────────────┤
│ Status: SECURE ✅                                           │
│ Total Requests (All Time): 8                                │
│ Active Requests: 2                                          │
│ Completed Successfully: 6                                   │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  Request Type      │ Count │ Completed │ Status             │
│ ─────────────────────────────────────────────────────────── │
│  Subpoena          │   3   │     3     │     ✅             │
│  Warrant           │   2   │     1     │  1 pending        │
│  Court Order       │   2   │     2     │     ✅             │
│  NSL                │   1   │     0     │  Under review     │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

**Request Details:**

```
ID  │ Type      │ Agency      │ Status  │ Received│ Responded│ Notes
────┼───────────┼─────────────┼─────────┼──────────┼──────────┼──────────
LE1 │ Subpoena  │ FBI         │ Closed  │ Jan 15  │ Jan 20   │ Complied
LE2 │ Warrant   │ Police Dept │ Pending │ Feb 10  │ In prog. │ Legal review
LE3 │ Court Ord │ District Ct │ Closed  │ Feb 5   │ Feb 8    │ Complied
LE4 │ NSL       │ NSA         │ Under   │ Feb 15  │ Pending  │ Gag order
```

**Access Control Status:**
- ✅ Restricted to DIRECTOR and LEGAL roles only
- ✅ All access is logged
- ✅ Audit trail cannot be modified
- ✅ Patron notification tracked

**Actions:**
- [View Request Details] - Full audit trail
- [Review Responses] - See documents sent
- [Transparency Report] - Generate annual report
- [Access Log] - Who accessed these records

---

### 8. Issues & Remediation

**URL:** `/admin/compliance/issues`

**Open Issues:**

```
┌──────────────────────────────────────────────────────────────┐
│ Known Accessibility & Compliance Issues                     │
├──────────────────────────────────────────────────────────────┤
│ Total: 3 | Critical: 0 | High: 1 | Medium: 2 | Low: 0       │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│ ⚠️  HIGH: Color Contrast Issue                              │
│   Component: EventCard component                             │
│   Found: Feb 15, 2026                                        │
│   Severity: High (fails 4.5:1 ratio)                         │
│   Assigned To: Sarah Chen                                    │
│   Status: In Progress (PR #2847)                             │
│   Target Fix: Feb 25, 2026                                   │
│                                                              │
│ 🟡  MEDIUM: Missing ARIA Label                              │
│   Component: SearchButton (icon-only)                        │
│   Found: Feb 14, 2026                                        │
│   Severity: Medium                                           │
│   Assigned To: Marcus Johnson                                │
│   Status: Pending Review (PR #2836)                          │
│   Target Fix: Feb 22, 2026                                   │
│                                                              │
│ 🟡  MEDIUM: Keyboard Trap in Modal                          │
│   Component: FilterModal                                     │
│   Found: Feb 10, 2026                                        │
│   Severity: Medium                                           │
│   Assigned To: Unassigned                                    │
│   Status: Not Started                                        │
│   Target Fix: Mar 5, 2026                                    │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

**Actions:**
- [Create New Issue] - Report a problem
- [Assign Issue] - Assign to developer
- [Change Status] - Update progress
- [View History] - See past issues
- [Export Report] - CSV/PDF of all issues

---

### 9. Quarterly Audit Report

**URL:** `/admin/compliance/reports`

**Report Generation:**

```
┌──────────────────────────────────────────────────────────────┐
│ Quarterly Audit Reports                                    │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  Q4 2025  │ Generated: Jan 15  │ All Tests Passing ✅       │
│  Q3 2025  │ Generated: Oct 15  │ 1 Issue Fixed (High)       │
│  Q2 2025  │ Generated: Jul 20  │ Audit Complete             │
│  Q1 2025  │ Generated: Apr 18  │ Minor Issues Found         │
│                                                              │
│ [Generate Q1 2026 Report] [View Q4 2025] [Download PDF]    │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

**Report Contents:**
- WCAG 2.1 AA test results
- Keyboard navigation status
- COPPA compliance verification
- CAN-SPAM compliance check
- Audit logging verification
- Law enforcement security review
- Issues found and remediation status
- Recommendations for next quarter
- Sign-off and approval

---

## Data & Metrics

### Real-Time Updates

All metrics update when:
- Tests run (automatically or manually)
- PR merged to main/develop
- Admin makes manual updates
- Audit events occur

### Data Persistence

Store in PostgreSQL:
- `compliance_metrics` table (current status)
- `compliance_history` table (historical data)
- `compliance_reports` table (generated reports)

### API Endpoints Needed

```
GET ${API_BASE}/admin/compliance/dashboard
GET ${API_BASE}/admin/compliance/wcag
GET ${API_BASE}/admin/compliance/keyboard
GET ${API_BASE}/admin/compliance/coppa
GET ${API_BASE}/admin/compliance/can-spam
GET ${API_BASE}/admin/compliance/audit-logging
GET ${API_BASE}/admin/compliance/law-enforcement
GET ${API_BASE}/admin/compliance/issues
GET ${API_BASE}/admin/compliance/reports
POST ${API_BASE}/admin/compliance/run-tests
POST ${API_BASE}/admin/compliance/reports/generate
```

---

## Access Control

**Who can access:**
- SUPER_ADMIN ✅
- ADMIN ✅
- DIRECTOR ✅
- LEGAL (limited - law enforcement section only)
- STAFF ❌
- PATRON ❌

**Role-based features:**
- DIRECTOR: Full access
- ADMIN: Full access
- LEGAL: Law enforcement section only
- Others: No access (403 Forbidden)

---

## Pages & Routes

```
/admin/compliance
├── / (home/overview)
├── /wcag (detailed test results)
├── /keyboard (E2E tests)
├── /coppa (child privacy)
├── /can-spam (email compliance)
├── /audit-logging (audit trail)
├── /law-enforcement (requests)
├── /issues (known issues)
└── /reports (quarterly reports)
```

---

## Components Needed

| Component | Purpose |
|-----------|---------|
| `ComplianceOverview` | Home page with metrics |
| `TestResults` | Detailed test table |
| `StatusCard` | Status indicator + metadata |
| `MetricChart` | Line/bar chart for trends |
| `IssueList` | Open issues with filters |
| `ReportGenerator` | Generate quarterly reports |
| `AccessLog` | View who accessed what |
| `AuditTrail` | Timeline of events |

---

## Implementation Timeline

**Phase 1 (Week 1-2):** Backend APIs
- Create endpoints
- Database schema
- Data models

**Phase 2 (Week 2-3):** Components & Pages
- Build React components
- Layout and styling
- Connect to APIs

**Phase 3 (Week 3):** Testing & Refinement
- Test all functionality
- Bug fixes
- Performance optimization

**Estimated Total:** 6-8 developer hours

---

## Success Criteria

- [ ] All metrics display correctly
- [ ] Real-time updates work
- [ ] Reports generate successfully
- [ ] Access control enforced
- [ ] Dashboard is responsive (mobile-friendly)
- [ ] Performance: Load < 3 seconds
- [ ] All tests pass
- [ ] Accessible (WCAG 2.1 AA)

---

## Notes for Implementation

1. **Use existing design system** - Match LSC colors and typography
2. **Make it mobile-friendly** - Dashboard used on phones too
3. **Add export functionality** - CSV, PDF downloads
4. **Include refresh button** - Let admin manually refresh data
5. **Show last update time** - When was data last checked?
6. **Add date filters** - "Last 7 days", "Last 30 days", custom range
7. **Email alerts** - Notify admins when tests fail
8. **Archive old reports** - Keep historical data for audits

---

**Ready for Implementation!**

Next step: Create GitHub issue with this specification and assign to developer.

