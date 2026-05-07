<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Journey Analytics Requirements & Metrics

## Overview
This document defines the specific metrics, KPIs, and analytical requirements for each journey, along with the expected data structure and real-time alerting rules.

---

## METRICS FRAMEWORK

### Universal Metrics (All Journeys)

#### 1. Funnel Metrics
```
Funnel Completion Rate = (Users reaching success / Users at entry point) × 100

Example for Search→Hold:
- Entry: search.initiated count
- Step 2: title.viewed count
- Step 3: hold.initiated count
- Step 4: hold.completed count

Completion Rate = hold.completed / search.initiated
```

#### 2. Abandonment Metrics
```
Abandonment Rate = ((Initiated - Completed) / Initiated) × 100

Abandonment by Stage = Users abandoning at stage X / Users reaching stage X

Reasons for Abandonment:
- Categorized by last event before abandonment
- Aggregated by device type, user status, accessibility mode
```

#### 3. Time-to-Completion Metrics
```
Median Time to Complete = 50th percentile of total_journey_time_ms
P90 Time to Complete = 90th percentile
P95 Time to Complete = 95th percentile
P99 Time to Complete = 99th percentile

Median Stage Duration = median(time_on_section_ms) per stage
Variance = indicates consistency issues if high
```

#### 4. Error & Failure Rates
```
Error Rate = (failed_events / total_event_attempts) × 100

Error Distribution = {
  error_code: count,
  error_category: count
}

Retry Success Rate = (successful_retries / total_retries) × 100
```

#### 5. Segmentation Metrics

All metrics above calculated for each combination of:
- **Device Type**: Mobile, Desktop, Tablet
- **User Status**: First-time, Returning, Staff (where applicable)
- **Accessibility Mode**: Enabled, Disabled
- **Browser Type**: Chrome, Safari, Firefox, Edge, Other
- **Geographic Region**: By IP country/region (if applicable)

Example:
```
Completion Rate:
  - Overall: 75%
  - Mobile: 68% (⚠️ lower)
  - Desktop: 82% (✓ healthy)
  - Accessibility Enabled: 65% (⚠️ concerning)
  - Accessibility Disabled: 76%
  - First-time Mobile: 62%
  - Returning Mobile: 71%
```

---

## JOURNEY-SPECIFIC METRICS

### 1. Search→Hold Journey

#### Key Performance Indicators
```
Primary KPIs:
1. Hold Completion Rate
   - Definition: hold.completed / search.initiated
   - Healthy Threshold: >= 60%
   - Alert Threshold: < 50%
   - Measurement: Real-time, tracked per segment

2. Hold Abandonment Rate
   - Definition: hold.abandoned / search.initiated
   - Healthy Threshold: <= 30%
   - Alert Threshold: > 40%

3. Time to Hold
   - Definition: average(total_journey_time_ms from search.initiated to hold.completed)
   - Healthy Threshold: <= 180 seconds (3 minutes)
   - Alert Threshold: > 300 seconds (5 minutes)
   - Percentiles: P50, P90, P95, P99

4. Search-to-Click Rate
   - Definition: title.viewed / search.completed
   - Healthy Threshold: >= 25%
   - Indicates search result quality

5. Hold Placement Failure Rate
   - Definition: hold.failed / hold.initiated
   - Healthy Threshold: <= 2%
   - Alert Threshold: > 5%
```

#### Funnel Stages
```
Stage 1: Search Initiated
  - Metric: Count
  - Segmentation: Device, User Status
  - Properties tracked: search_method, search_query_length

Stage 2: Search Results Retrieved
  - Metric: Count, Time to Results (ms)
  - Filter: search.completed events
  - Drop-off: (initiated - completed) / initiated

Stage 3: Title Viewed
  - Metric: Count, Click-through Rate
  - Drop-off: (results returned - title.viewed) / results returned
  - Quality: CTR by result position (position 1 should be highest)

Stage 4: Hold Initiated
  - Metric: Count, Time from search start
  - Drop-off: (title.viewed - hold.initiated) / title.viewed
  - Hold Type Distribution: physical, ebook, audiobook, digital

Stage 5: Hold Completed
  - Metric: Count, Confirmation sent
  - Drop-off: (initiated - completed) / initiated
  - Success Factors: Queue position, notification method
```

#### Critical Drop-off Analysis
```
Drop-off Point Analysis:

If abandonment spikes at Title Viewed → Hold Initiated:
  - Investigate: Hold display design, queue position visibility
  - Check: Availability status clarity, notification options
  - Consider: Mobile-specific UX issues

If abandonment spikes at Hold Completed:
  - Investigate: Confirmation page clarity
  - Check: Notification preference options
  - Consider: System errors in final step

If abandonment spikes at search results:
  - Investigate: Result relevance, search quality
  - Check: Filtering/sorting options
  - Consider: Search index performance
```

#### Trend Analysis
```
Day-over-Day (DoD):
- Completion rate change: % point change vs. previous day
- Alert if: > 5 percentage point drop
- Seasonal factors: Compare to same day previous weeks/months

Week-over-Week (WoW):
- 7-day moving average of completion rate
- Alert if: > 3 percentage point drop

Month-over-Month (MoM):
- Compare same period (e.g., 1-7th of each month)
- Identify seasonal patterns
- Account for feature releases, marketing campaigns
```

---

### 2. Register→Onboard Journey

#### Key Performance Indicators
```
Primary KPIs:
1. Registration Completion Rate
   - Definition: registration.completed / registration.initiated
   - Healthy Threshold: >= 70%
   - Alert Threshold: < 60%
   - Critical if: < 50%

2. Registration Abandonment Rate
   - Definition: registration.abandoned / registration.initiated
   - Healthy Threshold: <= 25%
   - Alert Threshold: > 35%

3. Time to Completion
   - Definition: average(total_journey_time_ms)
   - Healthy Threshold: <= 600 seconds (10 minutes)
   - Alert Threshold: > 900 seconds (15 minutes)
   - This is a complex multi-step journey, so longer is acceptable

4. Form Field Error Rate
   - Definition: sum(validation_errors_count) / total_fields_submitted
   - Healthy Threshold: <= 5%
   - Alert Threshold: > 10%
   - Can indicate UX problems or data quality issues

5. Section Completion Rate
   - Definition: (users reaching step N / users starting step N) × 100
   - Tracked per section: personal_info, address, contact, preferences
   - Identifies problem sections

6. Address Verification Success Rate
   - Definition: address.verified[success=true] / address.verified[total]
   - Healthy Threshold: >= 90%
   - Alert Threshold: < 85%

7. Identity Verification Success Rate
   - Definition: identity.verified[success=true] / identity.verified[total]
   - Healthy Threshold: >= 98%
   - Alert Threshold: < 95%
```

#### Funnel Stages
```
Stage 1: Registration Initiated
  - Metric: Count
  - Segmentation: Device, Referral Source, Is Returning
  - Properties: registration_method (web/app/in_person)

Stage 2: Form Started
  - Metric: Count, Form View Time
  - Drop-off: (initiated - form_started) / initiated
  - Indicates pre-form abandonment

Stage 3: Personal Info Completed
  - Metric: Count
  - Drop-off: (form_started - section_1_completed) / form_started
  - Track validation errors

Stage 4: Address Completed & Verified
  - Metric: Count, Verification Success Rate
  - Drop-off: (prev_section - address_verified) / prev_section
  - Verification failures vs. abandonments

Stage 5: Identity Verified
  - Metric: Count, Verification Success Rate
  - Drop-off: (address_verified - identity_verified) / address_verified
  - MFA failures, knowledge base issues

Stage 6: Library Card Generated
  - Metric: Count, Card Type Distribution
  - Drop-off: (identity_verified - card_generated) / identity_verified
  - Indicates final system step failures

Stage 7: Registration Completed
  - Metric: Count
  - Account Status: active, pending_verification, suspended
  - Success: active_status / completed
```

#### Critical Drop-off Analysis
```
If abandonment spikes at Personal Info Section:
  - Investigate: Field complexity, required fields count
  - Check: Auto-fill functionality
  - Consider: Mobile form usability

If abandonment spikes at Address Verification:
  - Investigate: Address validation service failures
  - Check: Verification success rate, failure reasons
  - Consider: Allow manual override option visibility

If abandonment spikes at Identity Verification:
  - Investigate: Verification method difficulty
  - Check: MFA delivery failures (SMS, email)
  - Consider: Knowledge base question difficulty

High validation error rate:
  - Investigate: Field validation rules (too strict?)
  - Check: Error messaging clarity
  - Consider: Real-time field validation feedback
```

#### Trend Analysis
```
Rolling Metrics:
- 7-day completion rate
- 14-day completion rate (accounts for longer journeys)
- Monthly cohort analysis (track users by registration date)

Cohort Trends:
- Device cohort: Mobile users registering today vs. 30 days ago
- User source cohort: How does referral source affect completion?
- Geographic cohort: Regional variations in completion

Operational Metrics:
- Track alongside marketing campaigns
- Track alongside UX changes (form redesigns)
- Track alongside backend changes (verification service updates)
```

---

### 3. Renewal Journey

#### Key Performance Indicators
```
Primary KPIs:
1. Renewal Completion Rate
   - Definition: renewal.completed / renewal.initiated
   - Healthy Threshold: >= 85%
   - Alert Threshold: < 75%
   - Rationale: Renewal is usually low-friction; low rates indicate problems

2. Item-Level Renewal Success Rate
   - Definition: items_renewed / items_submitted
   - Healthy Threshold: >= 90%
   - Alert Threshold: < 85%

3. Partial Success Rate
   - Definition: renewals with (items_renewed > 0 AND items_failed > 0) / completed
   - Healthy Threshold: <= 10%
   - Alert Threshold: > 15%

4. Renewal Failure Rate
   - Definition: renewal.failed / renewal.initiated
   - Healthy Threshold: <= 5%
   - Alert Threshold: > 10%

5. Time to Completion
   - Definition: average(total_journey_time_ms)
   - Healthy Threshold: <= 30 seconds
   - Alert Threshold: > 60 seconds
   - This should be very quick

6. Most Common Failure Reasons
   - Metric: Count & percentage
   - Track top reasons: on_hold_by_other, exceeds_renewal_limit, item_not_found
   - Alert if: One reason dominates (>50%)
```

#### Funnel Stages
```
Stage 1: Renewal Initiated
  - Metric: Count
  - Segmentation: Device, User Status, Renewal Source
  - Properties: item_count_selected, items_due_soon_count

Stage 2: Eligibility Checked
  - Metric: Count, Eligibility Rate
  - Eligible Rate = items_eligible / items_submitted
  - Drop-off: (initiated - eligibility_checked) / initiated

Stage 3: Processing
  - Metric: Count, Success Rate
  - Success Rate = items_renewed / items_eligible
  - Identifies processing failures

Stage 4: Completed
  - Metric: Count, Confirmation Sent
  - Success = (completed AND confirmation_sent) / initiated
```

#### Critical Drop-off Analysis
```
If Eligibility Check drops significantly:
  - Investigate: Which items are ineligible? (on_hold_by_other is expected)
  - Check: Eligibility logic changes in backend
  - Monitor: Recent checkout/hold spike

If Processing drops significantly:
  - Investigate: System performance during bulk renewals
  - Check: External service availability (ILS system)
  - Monitor: Database lock contention

If abandonment happens between steps:
  - Investigate: Time between events (too long = impatience)
  - Check: UI feedback clarity
  - Consider: Mobile responsiveness
```

#### Trend Analysis
```
Hourly Trends:
- Identify peak renewal times
- Monitor for performance degradation under load
- Alert if: Completion rate varies >10% by hour

Daily Patterns:
- Identify day-of-week patterns
- Peak renewal days (e.g., Mondays)
- Weekend vs. weekday differences

Renewal Timing Analysis:
- % renewals by days_until_due: 7-14 days, 1-6 days, 0 days (overdue)
- Hypothesis: Closer to due date = higher success rate? Or failure?
- Segmentation: First-time vs. returning users
```

---

### 4. Account Self-Service Journey

#### Key Performance Indicators
```
Primary KPIs:
1. Login Success Rate
   - Definition: login.successful / login.initiated
   - Healthy Threshold: >= 95%
   - Alert Threshold: < 90%
   - Critical if: < 85%

2. Login Time
   - Definition: average(time_to_login_ms)
   - Healthy Threshold: <= 3 seconds
   - Alert Threshold: > 5 seconds

3. Task Completion Rate (Overall)
   - Definition: task.completed / task.initiated
   - Healthy Threshold: >= 80%
   - Alert Threshold: < 70%
   - Varies by task_type (see below)

4. Task-Specific Completion Rates
   - Profile Update: >= 85%
   - View Holds: >= 90%
   - Manage Notifications: >= 80%
   - View History: >= 95%
   - Reset Password: >= 75%
   - Manage Payment: >= 80%

5. Task Abandonment Rate
   - Definition: task.abandoned / task.initiated
   - Alert if: Increases > 5 percentage points

6. Time to Task Completion
   - Definition: average(total_journey_time_ms)
   - Varies by task_type
   - Example: Update profile <= 60 seconds, View history <= 10 seconds

7. Session Timeouts
   - Definition: count(session_expired) / total_sessions
   - Healthy Threshold: <= 2%
   - Alert Threshold: > 5%
   - Indicates session timeout too short
```

#### Funnel Stages (Multi-Journey - Task Dependent)
```
Standard Funnel:

Stage 1: Login Initiated
  - Metric: Count
  - Segmentation: Device, Login Method, User Status

Stage 2: Authentication Attempted
  - Metric: Count, Success Rate
  - Drop-off: (initiated - attempted) / initiated
  - Indicates login form abandonment

Stage 3: Login Successful
  - Metric: Count
  - Drop-off: (attempted - successful) / attempted
  - Indicates auth failures

Stage 4: Task Initiated
  - Metric: Count, Task Type Distribution
  - Drop-off: (login_successful - task_initiated) / login_successful
  - Indicates users closing after login without acting

Stage 5: Task Steps (Variable)
  - Metric: Count per step
  - Track completion % per step
  - Identify problem steps

Stage 6: Task Completed
  - Metric: Count
  - Success = task.completed / task.initiated
```

#### Critical Drop-off Analysis
```
High Login Abandonment (Stage 1→2):
  - Investigate: Login form visibility, instructions clarity
  - Check: Social login availability
  - Consider: Account recovery options visibility

High Authentication Failure (Stage 2→3):
  - Investigate: Wrong password rate, account lockouts
  - Check: Password reset functionality
  - Monitor: Failed login spike (potential attack)

Task-Specific Abandonment:
  - View Holds high abandonment: Investigate hold display information
  - Update Profile high abandonment: Investigate form complexity
  - Reset Password high failure: Check email delivery, token validity

Session Timeout Issues:
  - Monitor: Frequent session_expired errors
  - Compare to expected timeout setting
  - Alert: If actual timeouts < expected timeout
```

#### Accessibility-Focused Analysis
```
Accessibility Mode Metrics:
- Login success rate: accessibility_on vs. off
- Task completion rate: accessibility_on vs. off
- Time metrics: accessibility_on vs. off
- Alert: If any metric > 10% worse with accessibility enabled

Accessibility Feature Analysis:
- Which features are used most? (screen_reader, high_contrast, etc.)
- Correlation to completion rates
- Specific issues reported with screen readers
```

#### Trend Analysis
```
Login Pattern Analysis:
- Time of day patterns
- Device-specific authentication rates
- Geographic patterns

Task Popularity:
- Which tasks most frequently performed?
- Which tasks have highest abandon rates?
- Seasonal patterns (e.g., renewals before due dates)

Multi-Session Behavior:
- % users returning to same task
- % users completing task in multiple sessions
- Average sessions to completion per task
```

---

### 5. Staff Check-In Journey

#### Key Performance Indicators
```
Primary KPIs:
1. Check-In Accuracy Rate
   - Definition: items_successfully_checked_in / items_scanned
   - Healthy Threshold: >= 95%
   - Alert Threshold: < 90%
   - Critical if: < 85%

2. Check-In Session Completion Rate
   - Definition: sessions_completed / sessions_initiated
   - Healthy Threshold: >= 98%
   - Alert Threshold: < 95%
   - Rationale: Staff sessions should rarely be interrupted

3. Items Checked In Per Hour
   - Definition: items_scanned / (session_duration_ms / 3600000)
   - Healthy Threshold: varies by site (e.g., 40-60 items/hour)
   - Alert if: Drops >20% below baseline (indicates problems)

4. Item Validation Success Rate
   - Definition: items_found_in_system / items_scanned
   - Healthy Threshold: >= 98%
   - Alert Threshold: < 95%
   - Indicates data quality or scanning issues

5. Hold Notification Delivery Rate
   - Definition: notifications_sent / items_with_holds
   - Healthy Threshold: >= 99%
   - Alert Threshold: < 98%

6. Average Time Per Item
   - Definition: average(total_session_time_ms / items_scanned)
   - Healthy Threshold: <= 10 seconds
   - Alert Threshold: > 15 seconds
   - Variance indicates process issues

7. Equipment/Station Health
   - Metric: error_rate per station
   - Alert: If one station > 2x average
   - Indicates hardware issues
```

#### Funnel Stages
```
Stage 1: Check-In Session Started
  - Metric: Count
  - Segmentation: Checkout Station, Device Type
  - Properties: checkin_method, expected_item_count

Stage 2: Item Scanned
  - Metric: Count, Scan Rate
  - Properties: scan_method (barcode vs. manual)
  - Drop-off: (sessions_started - items_scanned) / sessions_started

Stage 3: Item Validated
  - Metric: Count, Validation Success Rate
  - Success = items_found / items_scanned
  - Identifies not-in-system issues

Stage 4: Item Status Updated
  - Metric: Count, Status Update Success Rate
  - Track new_status distribution (available, on_hold_shelf, etc.)

Stage 5: Condition Assessed (If Applicable)
  - Metric: Count, Damage Rate
  - Properties: condition_status, quarantine_needed
  - Damaged items % of total

Stage 6: Hold Notification (If Applicable)
  - Metric: Count, Notification Sent Rate
  - Properties: notification_method
  - Not all items have holds

Stage 7: Session Completed
  - Metric: Count
  - Success = session_completed / session_started
  - Time metrics, accuracy rate
```

#### Critical Drop-off Analysis
```
If Scanning Rate drops (Stage 1→2):
  - Investigate: Station equipment issues
  - Check: Network connectivity
  - Monitor: System performance

If Validation drops (Stage 2→3):
  - Investigate: Barcode printing quality
  - Check: System data integrity
  - Monitor: Recent checkout/return processes

If Item Status Update fails:
  - Investigate: ILS system issues
  - Check: Permission/authorization problems
  - Monitor: Concurrent check-in load

If Condition Assessment shows spike in damaged items:
  - Investigate: Actual damage increase (possible)
  - Check: Staff training on condition assessment
  - Monitor: Item handling in other parts of system

If Session interrupted frequently:
  - Investigate: Network stability
  - Check: System availability/crashes
  - Monitor: Session timeout settings
```

#### Station & Performance Analysis
```
Per-Station Metrics:
- Check-in volume by station
- Error rate by station
- Accuracy rate by station
- Average time per item by station
- Equipment uptime by station
- Alert: If station error rate > mean + 2 std dev

Peak Load Analysis:
- Hourly check-in volume
- Time to completion during peak vs. off-peak
- Error rates during peak vs. off-peak
- Resource contention indicators

Staff Performance (Anonymized):
- Accuracy rate by staff_id
- Items per hour by staff_id
- Error patterns by staff_id
- Training needs identification
```

#### Trend Analysis
```
Hourly Patterns:
- Check-in volume by hour
- Accuracy rate by hour
- Equipment failures by hour
- Alert: If off-hours spike indicates after-hours issues

Daily Patterns:
- Day-of-week patterns
- Opening/closing shift differences
- Identify staffing issues

Weekly Trends:
- Week-over-week volume comparison
- Week-over-week accuracy comparison
- Monday spike (weekend returns)
- End-of-month patterns

Seasonal Patterns:
- School calendar impact
- Summer busy season
- Holiday return patterns

Equipment Maintenance Correlation:
- Accuracy drops after identified hardware issues
- Time-to-repair metrics
- Impact of new equipment deployment
```

---

## CROSS-JOURNEY ANALYTICS

### Device Type Analysis

**Mobile Performance Issues**

Alert if for any journey:
```
Mobile Completion Rate < (Desktop Completion Rate - 15 percentage points)
```

Investigation checklist:
- Form responsiveness on small screens
- Touch target sizes (buttons, fields)
- Mobile-specific network delays
- Battery/performance indicators
- Viewport configuration

**Desktop Outliers**

Alert if:
```
Desktop Error Rate > 3 × Mobile Error Rate
```

Investigation:
- Browser compatibility issues
- Outdated browser detection
- Screen resolution edge cases

### First-Time vs. Returning Users

**First-Time User Analysis**

Calculate separately:
```
- Completion rate for first-time users
- Time to completion for first-time users
- Error rate for first-time users
- Abandonment point distribution
```

Expected: First-time completion rates 10-20% lower due to unfamiliarity

Alert if:
```
First-Time Completion Rate < Returning Rate - 25 percentage points
```

Actions:
- Improve onboarding instructions
- Increase validation/error messaging
- Consider simplified first-time flow

### Accessibility Mode Analysis

**Accessibility Enabled Metrics**

Track separately:
```
- Login success rate
- Task completion rate
- Time to completion
- Specific feature usage (screen_reader_usage, high_contrast_usage, etc.)
```

Alert if:
```
Any metric with accessibility_enabled > 10% worse than accessibility_disabled
```

Investigation priorities:
1. Screen reader compatibility
2. Keyboard navigation
3. Color contrast
4. Focus indicators
5. ARIA labels

Report to accessibility team:
- Specific journeys with accessibility gaps
- Features causing issues
- User count affected

---

## REAL-TIME ALERTING RULES

### Alert Definitions

All alerts should include:
1. Severity Level: CRITICAL, WARNING, INFO
2. Evaluation Window: How far back data is evaluated (e.g., last 1 hour)
3. Threshold: Exact condition for alert
4. Notification: Who receives alert (teams, Slack, PagerDuty, etc.)
5. Investigation Runbook: Steps to diagnose

### Journey-Specific Alert Rules

#### Search→Hold

| Alert Name | Severity | Condition | Window | Action |
|---|---|---|---|---|
| Hold Completion Drop | CRITICAL | Completion rate < 50% | 1 hour | Page on-call, check ILS APIs, review errors |
| Hold Completion Degradation | WARNING | Completion rate < 60% | 4 hours | Notify analytics team, check for issues |
| High Abandonment | WARNING | Abandonment > 40% | 2 hours | Review funnel, check UI logs |
| Mobile Performance | WARNING | Mobile completion < Desktop - 15pp | 8 hours | Notify mobile team |
| Hold API Errors | CRITICAL | hold.failed > 5% | 30 minutes | Page on-call, check external APIs |
| Search Service Slow | WARNING | Search results > 5 seconds (p95) | 1 hour | Notify SRE, check search service |
| High First-Time Abandonment | WARNING | First-time abandonment > 50% | 24 hours | Notify UX team |

#### Register→Onboard

| Alert Name | Severity | Condition | Window | Action |
|---|---|---|---|---|
| Registration Collapse | CRITICAL | Completion rate < 50% | 1 hour | Page on-call, check all subsystems |
| Address Verification Failures | WARNING | Verification success < 85% | 2 hours | Notify integrations team, check USPS service |
| Form Validation Issues | WARNING | Validation errors > 10% | 4 hours | Notify backend team |
| Identity Verification Down | CRITICAL | Verification success < 90% | 30 minutes | Page on-call, check identity service |
| Form Abandonment Spike | WARNING | Personal info abandonment > 40% | 2 hours | Notify UX team |
| Mobile Registration Drop | WARNING | Mobile completion < Desktop - 20pp | 8 hours | Notify mobile team |
| Registration Time > 15 min | WARNING | P95 time > 900 seconds | 4 hours | Investigate form design |

#### Renewal

| Alert Name | Severity | Condition | Window | Action |
|---|---|---|---|---|
| Renewal Completion Drop | CRITICAL | Completion rate < 75% | 1 hour | Page on-call, check ILS APIs |
| Item Renewal Failure | WARNING | Item success rate < 85% | 2 hours | Notify backend team |
| Renewal Performance | WARNING | P95 time > 60 seconds | 1 hour | Notify SRE, check database performance |
| Renewal Error Rate | WARNING | Error rate > 5% | 1 hour | Investigate error types |
| High Partial Success | WARNING | Partial success rate > 15% | 4 hours | Monitor for pattern |

#### Account Self-Service

| Alert Name | Severity | Condition | Window | Action |
|---|---|---|---|---|
| Login Failure Spike | CRITICAL | Login success < 90% | 30 minutes | Page on-call, check auth service |
| Task Completion Drop | WARNING | Overall task completion < 70% | 2 hours | Notify product team |
| Session Timeout Issues | WARNING | Session timeout rate > 5% | 1 hour | Adjust timeout or investigate causes |
| Slow Login | WARNING | P95 login time > 5 seconds | 1 hour | Notify SRE, check auth performance |
| Mobile App Issues | WARNING | Mobile task completion < Desktop - 15pp | 4 hours | Notify mobile team |
| MFA Delivery Failures | WARNING | MFA success < 95% | 1 hour | Check SMS/email service |
| Password Reset Failures | WARNING | Task completion < 75% (password reset) | 2 hours | Check email delivery, token service |

#### Staff Check-In

| Alert Name | Severity | Condition | Window | Action |
|---|---|---|---|---|
| Check-In Accuracy Drop | CRITICAL | Accuracy < 90% | 1 hour | Page on-call, notify station operators |
| Session Interruption Spike | WARNING | Session interruption > 5% | 1 hour | Check network, system availability |
| Item Validation Failures | WARNING | Validation success < 95% | 1 hour | Notify operations, check barcode quality |
| Station Offline | CRITICAL | One station error rate > 50% | 15 minutes | Immediate physical check, IT support |
| Slow Item Processing | WARNING | Avg time per item > 15 seconds | 1 hour | Notify SRE, investigate bottleneck |
| Hold Notification Failures | WARNING | Notification success < 98% | 1 hour | Check notification service |
| Check-In Volume Drop | WARNING | Volume < baseline - 20% (for station) | 2 hours | Investigate staffing, equipment issues |

### Alert Evaluation & Noise Reduction

**Reducing False Positives:**
- Use 15-30 minute evaluation windows to account for noise
- Require sustained threshold breaches (e.g., 2 consecutive evaluations)
- Implement gradual degradation alerts (warning before critical)
- Suppress alerts during known maintenance windows
- Allow alert rules to be disabled per environment (dev, staging, prod)

**Alert Context:**
- Include baseline value and current value in alert
- Include relevant segments (e.g., "Mobile completion: 62% vs. desktop 82%")
- Link to dashboard with filtered data
- Include recent changes (deployments, config changes)

**Alert Routing:**
```
CRITICAL (< 5 minute response time):
- PagerDuty escalation
- SMS to on-call engineer
- Slack #incidents channel
- Email to leadership

WARNING (< 30 minute response time):
- Slack #analytics channel
- Email to team
- Dashboard highlight

INFO (< 24 hour response time):
- Weekly report
- Dashboard metric
```

---

## DATA RETENTION & SAMPLING

### Retention Policy
```
Event data retention:
- Raw events: 90 days (hot storage)
- Aggregated metrics: 24 months (analytical storage)
- Archival: 7 years (compliance storage, access slow)

Sample retention by volume:
- High-volume events (check-in item scan): sample 10% after 30 days
- Medium-volume events (hold, renewal): retain 100% for 90 days
- Low-volume events (registration): retain 100% for 6 months
```

### Sampling Strategy
```
Sampling rules:
- Sample by session_id % hash to maintain journey integrity
- Don't sample entry point events (always 100%)
- Don't sample failure/error events (always 100%)
- Sample high-volume detail events (e.g., item_scanned)
- Maintain sampling rate in metadata for unbiased analysis
```

---

## SUCCESS CRITERIA MEASUREMENT

### 24-Hour Drop-Off Detection

Target: Identify significant drop-offs within 24 hours of occurrence

Implementation:
```
1. Hourly aggregation of funnel metrics
2. Compare current hour to baseline (same hour previous 4 weeks)
3. Alert if: > 2 standard deviations below baseline
4. Drill-down automatically: Which segment? Device? User type?
5. Report: Top 5 drop-off reasons by count
```

### Continuous Evidence of Journey Health

Target: Teams have real-time, continuous visibility into journey performance

Implementation:
```
1. Live dashboard with 5-minute data refresh
2. Segment breakdowns updating in real-time
3. Trend indicators (up/down from baseline)
4. Alert integration (show current alerts on dashboard)
5. Historical comparison (today vs. yesterday vs. last week)
```

### Measurable ROI on Fixes

Target: Quantify impact of product improvements

Methodology:
```
1. Baseline Establishment
   - Measure completion rate for 2 weeks before fix
   - Record by segment (device, user type, accessibility, etc.)
   - Calculate confidence interval around baseline

2. Fix Deployment
   - Mark deployment timestamp in analytics platform
   - Tag metrics with: fix_id, deployed_at, expected_impact

3. Post-Fix Measurement (A/B or before/after)
   - A/B approach: Compare cohorts (users before fix vs. after)
   - Before/after: If no A/B, compare post-fix vs. pre-fix baseline
   - Minimum 1 week post-deployment for stable measurements
   - Account for user learning curve (first week may be different)

4. Impact Calculation
   - Point estimate: (Post-fix rate - Pre-fix rate) / Pre-fix rate
   - Confidence interval: 95% CI around point estimate
   - Segmented impact: Which user groups benefited most?

5. Business Value
   - Additional holds placed: (impact rate % × baseline volume × 30 days)
   - Additional registrations: (impact rate % × baseline volume × 30 days)
   - Improved user satisfaction: correlation to NPS if available
   - Cost savings: staff time reduction from fewer support tickets

Example:
```
Fix: Improve mobile hold button visibility
Baseline: Mobile hold completion rate = 62%
Post-fix: Mobile hold completion rate = 71%
Impact: +9 percentage points (+14.5%)
Confidence: 95% CI [+7pp, +11pp]
Business: If 1,000 mobile users/day × 30 days = 30,000 monthly
          30,000 × 14.5% = 4,350 additional holds placed
Segments: First-time mobile users +12%, returning mobile users +8%
```

---

## STAKEHOLDER REPORTING

### Daily Report (Executive Summary)
- Top 3 journeys by volume
- Completion rates (% vs. baseline, trend indicator)
- Top 1-2 issues detected (with action owners)
- Alerts triggered (none = green, 1-3 = yellow, >3 = red)

### Weekly Deep Dive (Product/UX Team)
- Completion rates by segment
- Drop-off points by stage
- Mobile vs. desktop comparison
- First-time vs. returning comparison
- Key trends (DoD, WoW)
- Investigation findings from issues

### Monthly Strategic (Leadership)
- Journey health scorecard
- Top 5 issues resolved with impact measurement
- Roadmap recommendations based on data
- Accessibility metrics performance
- Comparison to previous quarters

