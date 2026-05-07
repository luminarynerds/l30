<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Staff Schedule Fairness Policy

**Fair schedules = Happy staff. Happy staff = Better service.**

## Overview

The LSC Staff Scheduling Fairness system ensures equitable distribution of shifts, hours, and working conditions across all library staff. This policy protects staff welfare, improves retention, and provides operational consistency.

## Core Principles

1. **Equity**: All staff receive fair treatment regarding shift distribution, hours, and conditions
2. **Transparency**: All fairness rules are documented and applied consistently
3. **Respect**: Staff preferences and limitations are honored when operationally feasible
4. **Accountability**: Violations are tracked and exceptions are documented
5. **Sustainability**: Policies prevent burnout and ensure staff well-being

## Nine Fairness Rules

### 1. Equal Weekend Rotation

**Rule**: All staff should have comparable opportunities to work or be off on weekends.

**Why**: Weekends are desirable/undesirable depending on personal circumstances. Fair rotation prevents one person from always having weekends off or always working them.

**Enforcement**:
- Weekend shifts are tracked per staff member
- Distribution is monitored quarterly
- Maximum variance: 1 shift difference per quarter
- Status: **SOFT VIOLATION** (warning, improve scheduling)

**Example**:
- Sarah: 8 weekend shifts in Q1
- Mark: 8 weekend shifts in Q1
- Jennifer: 7 weekend shifts in Q1
- → Fair rotation (all within 1 shift difference)

---

### 2. Holiday Rotation Tracking

**Rule**: Holiday shifts must be distributed fairly across staff.

**Why**: Holiday shifts can be desirable (premium pay, family importance) or undesirable (missing family time). Rotation ensures fairness and prevents resentment.

**Enforcement**:
- Holiday shifts are flagged in the system
- Distribution is tracked annually
- Maximum variance: 2 shift difference per year
- Seniority can be a factor (senior staff may work more holidays for higher pay)
- Status: **SOFT VIOLATION** (warning, improve scheduling)

**Example**:
- Thanksgiving 2024: Rotate opening shift among 4 staff
- Christmas 2024: Give preference to senior staff, share with others
- Track cumulative: Ensure annual equity

---

### 3. Preferred Shift Distribution

**Rule**: Honor staff preferences for shift times and days when operationally possible.

**Why**: Staff work better when their schedules match their lives (school pickup, childcare, classes, etc.). Respecting preferences improves morale and attendance.

**System Features**:
- Staff input preferences (preferred/acceptable/unavailable)
- Scheduling honors 80%+ of preferences
- Unavailable shifts require documented exceptions
- Status: **SOFT VIOLATION** (warning, adjust preferences)

**How Staff Set Preferences**:
```
Example: Alex's preferences
- Monday:    PREFERRED opening shifts (before 2pm)
- Tuesday:   UNAVAILABLE (class until 6pm)
- Wednesday: ACCEPTABLE any shift
- Thursday:  PREFERRED closing shifts (after 4pm)
- Friday:    ACCEPTABLE any shift
- Weekend:   PREFERRED (flexible family schedule)
```

---

### 4. Overtime Distribution Equity

**Rule**: Overtime should be distributed fairly among staff.

**Why**: Overtime is often desired (extra money) but can be burdensome (fatigue). Fair distribution prevents some staff from being overloaded while others are left out.

**Enforcement**:
- Monthly overtime hours tracked per staff member
- Maximum per staff: 20 hours/month
- Distribution variance: ≤ 1.5x the average
- Seniority order for first offers: senior staff get first choice
- Status: **SOFT VIOLATION** (warning, adjust offers)

**Example**:
- Total overtime needed: 30 hours
- Staff: 5 people
- Target: 6 hours each
- Actual:
  - Sarah: 9 hours (senior, chose more)
  - Mark: 6 hours
  - Jennifer: 5 hours
  - Tom: 5 hours
  - Alex: 5 hours
- → Within acceptable variance (1.8x average)

---

### 5. Consecutive Days Off Requirements

**Rule**: Staff must have at least 2 consecutive days off per week to prevent burnout.

**Why**: Consecutive time off allows proper rest and mental recovery. Breaks prevent exhaustion and errors.

**Enforcement**:
- Each week must have ≥2 consecutive off days
- Tracked per week (Mon-Sun)
- Status: **SOFT VIOLATION** (warning, adjust schedule)

**Why 2 Days?**:
- Allows one full day to rest
- Allows one day to handle personal matters
- Provides psychological recovery time
- Reduces error rates and injuries

---

### 6. Clopening Prevention (Close Then Open)

**Rule**: Never schedule an employee to close one day and open the next day.

**Why**: Clopenings are exhausting (no proper sleep) and unfair (disrupts personal life).

**Enforcement**:
- Closing shift (end ≥ 8pm) + Opening shift (start ≤ 7am) next day = BLOCKED
- System prevents scheduling
- Minimum gap: 10 hours between closing and opening
- Status: **HARD VIOLATION** (never allowed)

**Example**:
```
❌ NOT ALLOWED:
Monday:   4pm - 10pm (Closing)
Tuesday:  6am - 2pm  (Opening)
Gap: 8 hours (not enough rest)

✓ ALLOWED:
Monday:   4pm - 10pm (Closing)
Tuesday:  Off
Wednesday: 6am - 2pm (Opening)
Gap: 32 hours (adequate rest)
```

---

### 7. Maximum Hours Per Week

**Rule**: No staff member should work more than their contracted maximum hours per week.

**Why**: Protects staff from overwork and ensures compliance with labor laws and collective bargaining agreements.

**Enforcement**:
- Full-time staff: Maximum 40 hours/week
- Part-time staff: Maximum 25 hours/week (configurable per contract)
- Week: Monday-Sunday
- Status: **HARD VIOLATION** (never allowed)

**How it Works**:
```
Week of Feb 5-11:
- Monday:    8 hours
- Tuesday:   8 hours
- Wednesday: 8 hours
- Thursday:  8 hours
- Friday:    8 hours
- Saturday:  0 hours
- Sunday:    0 hours
TOTAL: 40 hours ✓ ALLOWED

Week of Feb 12-18:
- Monday:    8 hours
- Tuesday:   8 hours
- Wednesday: 8 hours
- Thursday:  8 hours
- Friday:    8 hours
- Saturday:  8 hours
- Sunday:    4 hours
TOTAL: 52 hours ❌ NOT ALLOWED (exceeds 40 max)
```

---

### 8. Minimum Hours Guaranteed

**Rule**: All staff must be guaranteed minimum hours per week for financial stability.

**Why**: Staff plan their expenses based on expected income. Guaranteed minimums provide certainty and prevent financial hardship.

**Enforcement**:
- Full-time staff: Minimum 35 hours/week
- Part-time staff: Minimum 15 hours/week (configurable per contract)
- Week: Monday-Sunday
- Status: **SOFT VIOLATION** (warning, adjust staffing)

**Rationale**:
- Minimum wage worker at $15/hour needs ~$525/week to cover basic expenses
- 35 hours × $15 = $525 (livable)
- 15 hours × $15 = $225 (supplemental income)

---

### 9. Seniority Considerations

**Rule**: Senior staff should receive preference for desirable shifts and schedules.

**Why**: Rewards loyalty and improves retention of experienced, skilled staff.

**Benefits of Seniority** (>1 year tenure):
- First choice of desirable shifts (opening, evening, weekend)
- Preference for holiday scheduling
- Priority for preferred days off
- Consideration in overtime offers
- Flexibility for personal circumstances

**How it Works**:
```
Scenario: Friday evening shift (desirable)
Available: Sarah (3 years), Mark (1.5 years), Jennifer (4 months)

Offer order:
1. Jennifer (UNAVAILABLE due to class)
2. Mark (ACCEPTS 5pm-10pm shift)
3. Sarah (Already has Friday shift this week)

Result: Mark gets the shift based on first-come, not seniority
(Seniority is a preference, not absolute priority)
```

---

## Policy Exceptions

### When Exceptions Are Allowed

Exceptions to fairness rules can be granted for:

1. **Emergency Coverage** (e.g., staff illness)
   - Clopening to cover absence
   - Overtime over max hours
   - Requires: Manager approval + documentation

2. **Business Necessity** (e.g., special event)
   - Scheduling conflicts for important event
   - Requires: Director approval + 2-week notice to staff

3. **Staff Request** (e.g., personal circumstance)
   - Staff voluntarily works clopening for extra pay
   - Staff wants extra overtime
   - Requires: Written staff request + manager signature

4. **Operational Constraints** (e.g., facility closure, renovation)
   - Temporary schedule adjustments
   - Requires: Director approval + notification to HR

### Exception Process

1. **Request**: Manager or staff submits exception request with:
   - Reason and justification
   - Affected shifts and dates
   - Impact on other staff
   - Alternative solutions considered

2. **Review**: Director or HR reviews within 48 hours
   - Consults fairness service for impact analysis
   - Checks if exception affects multiple staff fairly

3. **Approval**: Director approves or denies
   - Approved exceptions are documented in system
   - Staff are notified
   - Impact tracked for future scheduling

4. **Tracking**: System logs all exceptions
   - Prevents same staff from repeated exceptions
   - Identifies patterns of inequitable treatment
   - Used in annual fairness review

### Example Exception

**Scenario**: Emergency hospital visit
```
Date: Friday, Feb 16
Shift: 6am-2pm (Opening)
Staff: Alex
Reason: Emergency room visit (medical)

Manager approves CLOPENING exception:
Thursday Feb 15: 4pm-10pm (Closing) - original shift
Friday Feb 16: 6am-2pm (Opening) - exception approved

Documentation:
- Reason: Medical emergency
- Approved by: Manager Smith
- Date approved: Feb 15
- Valid from: Feb 15-16
```

---

## Monitoring & Compliance

### How Fairness is Monitored

1. **Daily**: System checks for hard violations (clopening, max hours)
2. **Weekly**: Schedule analyzer runs soft violation checks
3. **Monthly**: Metrics calculated for each staff member
4. **Quarterly**: Leadership reviews fairness reports
5. **Annually**: Complete audit of fairness metrics

### Metrics Tracked per Staff Member

For each month/quarter/year:
- Total hours (vs. target)
- Weekend shifts (vs. team average)
- Holiday shifts (vs. team average)
- Opening/closing balance
- Overtime hours
- Clopening incidents
- Max consecutive days worked
- Min consecutive days off
- **Overall Fairness Score** (0-100)

### Fairness Score Calculation

```
Overall = (40% Hours) + (25% Shift Types) + (20% Weekend) + (15% Holiday)

Where:
- Hours Score: How close to target hours/week
- Shift Types Score: Balance of opening/closing/midday
- Weekend Score: Equal distribution of weekends worked
- Holiday Score: Equal distribution of holiday shifts

Perfect Score: 100 = Complete fairness
Excellent: 90-100
Good: 80-90
Fair: 70-80
Poor: <70 (requires attention)
```

### What Happens with Poor Scores

1. **Investigation**: Why is staff member below 70?
   - Excessive clopenings?
   - Over/under hours?
   - Unfair shift distribution?

2. **Action Plan**: Manager and staff collaborate
   - Adjust next month's schedule
   - Offer preference shifts
   - Reduce overtime if excessive

3. **Follow-up**: Monitor improvement
   - Re-calculate next period
   - Document changes made
   - Celebrate when fairness improves

---

## Staff Rights & Responsibilities

### Staff Rights

1. **Right to Fair Treatment**: Schedule should comply with fairness rules
2. **Right to Input Preferences**: Submit shift/day preferences
3. **Right to Explanation**: Understanding why scheduling decisions made
4. **Right to Appeal**: Challenge unfair scheduling (with evidence)
5. **Right to Exception Review**: Request exceptions when needed
6. **Right to Privacy**: Personal circumstances respected

### Staff Responsibilities

1. **Accuracy**: Provide accurate preferences and availabilities
2. **Communication**: Update manager of changes promptly
3. **Flexibility**: Understand operational constraints exist
4. **Coverage**: Help find swaps if unable to work shift
5. **Documentation**: Keep records of worked hours

---

## Manager Responsibilities

1. **Compliance**: Follow all fairness rules in scheduling
2. **Transparency**: Explain scheduling decisions to staff
3. **Monitoring**: Watch for fairness issues monthly
4. **Exception Management**: Document and approve exceptions properly
5. **Communication**: Notify staff of policy changes

---

## Leadership Responsibilities

1. **Oversight**: Review quarterly fairness reports
2. **Standards**: Maintain fairness policies and update as needed
3. **Support**: Ensure manager training on fairness rules
4. **Resolution**: Address fairness complaints escalated by staff
5. **Innovation**: Seek improvements to fairness system

---

## Technical Implementation

### Models Created

1. **StaffShift**: Individual shift assignments
2. **ShiftPreference**: Staff time/day preferences
3. **FairnessPolicy**: System fairness rules (9 total)
4. **PolicyException**: Documented exceptions/overrides
5. **ShiftConstraintViolation**: Logged fairness violations
6. **ScheduleBalanceMetrics**: Monthly fairness scores per staff

### Services Provided

- **StaffScheduleFairnessService**
  - Validates schedules against all 9 rules
  - Calculates fairness metrics
  - Logs violations for tracking
  - Manages exceptions

### API Endpoints

- `GET /api/staff/{id}/fairness-metrics` - Get staff fairness score
- `GET /api/branch/{id}/fairness-report` - Get branch fairness report
- `POST /api/schedule/validate` - Check schedule for violations
- `POST /api/exceptions` - Request policy exception

---

## Training & Communication

### For Staff

- Orientation: 30-minute overview of fairness policies
- Preferences: Show how to input time preferences
- Questions: Open door policy for fairness questions
- Updates: Email when policies change

### For Managers

- Training: 2-hour manager training on fairness system
- Tools: Overview of fairness dashboard and reports
- Escalation: How to handle staff complaints
- Updates: Email when policies change

### For Leadership

- Monthly: Fairness metrics report
- Quarterly: Full compliance audit
- Annual: Detailed fairness review with recommendations

---

## Appeals & Complaints

If staff believe scheduling is unfair:

1. **Informal**: Talk to manager within 5 days
2. **Formal**: Submit written appeal to HR within 10 days
3. **Review**: HR analyzes with fairness service
4. **Decision**: Written response within 10 days
5. **Appeal**: escalate to Director if unsatisfied

---

## Updates & Reviews

- **Policy Review**: Annually, January
- **Metrics Review**: Quarterly, end of quarter
- **Rule Adjustments**: As needed based on impact
- **Communication**: All changes communicated 30+ days in advance

---

## Contact & Questions

For questions about staff scheduling fairness:

- **Manager**: Direct supervisor
- **HR**: [HR contact info]
- **Director**: [Director contact info]
- **Fairness Champion**: [Designated staff member]

---

**Last Updated**: February 2024
**Next Review**: February 2025
**Policy Owner**: HR Department
**Questions?** Contact HR or your manager anytime.

Fair schedules make for happy, healthy, productive staff.
Happy staff provide better service to our community.
Better service means thriving libraries. 📚
