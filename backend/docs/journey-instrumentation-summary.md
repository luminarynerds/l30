# Journey Instrumentation System - Executive Summary

## Problem Statement

Library staff and product teams currently rely on anecdotal feedback and indirect metrics to understand user journeys. There's no continuous, evidence-based visibility into:
- Where users are dropping off in critical workflows
- What device types or user segments are struggling
- How quickly issues are detected and measured
- The ROI of fixes on patron experience

This proposal establishes a comprehensive instrumentation system to provide real-time, segmented visibility into the 5 most critical patron and staff workflows.

---

## Proposed Solution Overview

A complete journey analytics system consisting of:

1. **Event Taxonomy**: 75+ specific events across 5 journeys, with clear success/failure definitions
2. **Backend API**: Secure, scalable event intake system handling 25-100 events/second
3. **Real-Time Processing**: Live funnel tracking and alert generation
4. **Dashboards**: Segmented views by device, user type, and accessibility
5. **Alerting**: Automated detection of journey regressions within 1 hour

---

## Detailed Deliverables

### 1. EVENT TAXONOMY (Complete Definition)

**Location**: `/opt/lsc/backend/docs/event-taxonomy.md`

Defines events for 5 journeys:

#### Search→Hold Journey (18 events)
- Entry: `patron.search.initiated`
- Milestones: Search completed, Title viewed, Hold initiated
- Success: `patron.hold.completed`
- Failures: `patron.hold.abandoned`, `patron.hold.failed`
- Key Metrics: Completion rate, time-to-hold, drop-off points

**Success Definition**: `hold.completed` event fired
**Failure Definition**: Hold not completed within 24 hours

#### Register→Onboard Journey (16 events)
- Entry: `patron.registration.initiated`
- Milestones: Form started, personal info completed, address verified, identity verified, library card generated
- Success: `patron.registration.completed` with `account_status: 'active'`
- Failures: `patron.registration.failed`, `patron.registration.abandoned`
- Critical Stages: Address verification, identity verification

**Success Definition**: Complete registration with active account
**Failure Definition**: Abandonment at any stage without completion

#### Renewal Journey (9 events)
- Entry: `patron.renewal.initiated`
- Milestones: Eligibility checked, renewal processed
- Success: `patron.renewal.completed` with all items renewed
- Partial Success: Some items renewed, some failed
- Failures: `patron.renewal.failed`, `patron.renewal.abandoned`

**Success Definition**: Items renewed within 30 seconds
**Expected Completion Rate**: >= 85%

#### Account Self-Service Journey (12 events)
- Entry: `patron.account.login_initiated`
- Milestones: Authentication attempted, login successful, task initiated, task steps
- Success: `patron.account.task_completed` (varies by task type)
- Tasks: Update profile, view holds, manage notifications, view history, reset password
- Failures: Login failed, task abandoned, task failed

**Success Definition**: Task completed in authenticated session
**Expected Login Success**: >= 95%

#### Staff Check-In Journey (14 events)
- Entry: `staff.checkin.session_started`
- Milestones: Item scanned, validated, status updated, condition assessed, hold notified
- Success: `staff.checkin.completed` with >= 95% accuracy
- Failures: Item failed, session interrupted, system error

**Success Definition**: 95%+ of items successfully checked in
**Key Metric**: Accuracy rate = items_successfully_checked_in / items_scanned

### Universal Event Properties

All events include:
- `event_type`: Classification (e.g., `patron.search.initiated`)
- `timestamp`: ISO 8601 with millisecond precision
- `session_id`: Unique session identifier
- `user_id`: Hashed identifier (no PII)
- `device_type`: 'mobile' | 'desktop' | 'tablet'
- `user_status`: 'first_time' | 'returning' | 'staff'
- `accessibility_mode`: boolean flag

---

### 2. ANALYTICS REQUIREMENTS & METRICS (Comprehensive Definition)

**Location**: `/opt/lsc/backend/docs/analytics-requirements.md`

#### Key Performance Indicators by Journey

**Search→Hold**:
- Completion rate: 60% threshold
- Time to hold: <= 180 seconds (P50)
- Abandonment by stage with root cause attribution

**Register→Onboard**:
- Completion rate: 70% threshold
- Form validation error rate: <= 5%
- Section-level completion rates (identify problem sections)

**Renewal**:
- Completion rate: 85% threshold (should be high)
- Item-level success rate: 90%
- Processing time: <= 30 seconds

**Account Self-Service**:
- Login success rate: 95% threshold
- Task completion by type (profile, holds, history, etc.)
- Session timeout rate: <= 2%

**Staff Check-In**:
- Accuracy rate: 95% threshold
- Items per hour: Baseline monitoring
- Session interruption: <= 5%

#### Segmentation Dimensions

All metrics calculated separately for:
- **Device Type**: Mobile, Desktop, Tablet
- **User Status**: First-time, Returning, Staff
- **Accessibility Mode**: Enabled, Disabled
- **Browser Type**: Chrome, Safari, Firefox, Edge
- **Geographic Region**: By country/region

Example segmented metric:
```
Completion Rate:
- Overall: 75%
- Mobile: 68% (⚠️ below desktop)
- Desktop: 82% (✓)
- Accessibility Enabled: 65% (⚠️ concerning)
- First-time Mobile: 62%
- Returning Mobile: 71%
```

#### Real-Time Alerting Rules

**Critical Alerts** (< 5 minute response):
- Hold completion drops below 50%
- Login success rate drops below 90%
- Check-in accuracy drops below 90%
- Staff check-in session interruption > 5%

**Warning Alerts** (< 30 minute response):
- Completion rate degradation of 10+ percentage points
- Error rate spikes
- Performance degradation (time to completion increases)
- Device type disparities (mobile 15pp below desktop)

**24-Hour Drop-Off Detection**:
- Compare current hour to baseline (same hour, previous 4 weeks)
- Alert if > 2 standard deviations below baseline
- Automatically drill-down to identify affected segment (device, user type)
- Report top 5 drop-off reasons by count

#### Success Criteria Measurement

**24-Hour Issue Detection**:
- Hourly aggregation of funnel metrics
- Automatic comparison to baseline
- Root cause identified (which stage? which segment?)

**Continuous Journey Health Evidence**:
- Live dashboard with 5-minute data refresh
- Trend indicators vs. baseline
- Alert integration showing current issues
- Historical comparison (today vs. yesterday vs. last week)

**Measurable ROI on Fixes**:
- Pre-fix baseline establishment (2 weeks)
- Post-fix measurement (1 week minimum)
- Calculation: (Post rate - Pre rate) / Pre rate
- Confidence intervals around point estimates
- Business impact: "Fix generated 4,350 additional holds placed per month"

---

### 3. BACKEND EVENT COLLECTION ARCHITECTURE

**Location**: `/opt/lsc/backend/docs/event-collection-architecture.md`

#### High-Level Data Flow

```
Sources (Frontend/Mobile/Staff)
         ↓
Event Intake API (Validation, Rate Limiting)
         ↓
      ↙    ↓    ↘
Real-Time   Persistent   Analytics
Metrics     Storage      Aggregation
(Redis)     (BigQuery)   (ClickHouse)
  ↓           ↓             ↓
Dashboards & Alerts ← Query Layer
```

#### Event Intake API Specification

**Endpoint**: `POST /api/v1/events`

**Request Format**:
```json
{
  "events": [
    {
      "event_type": "patron.search.initiated",
      "timestamp": "2024-02-22T14:30:45.123Z",
      "session_id": "sess_abc123def456",
      "user_id": "usr_hash_xyz789",
      "properties": {
        "device_type": "mobile",
        "user_status": "returning",
        "accessibility_mode": false,
        "search_method": "keyword",
        "search_query_length": 15
      }
    }
  ],
  "client_version": "2.1.0",
  "client_type": "web_app"
}
```

**Key Features**:
- Batch events (1-100 per request)
- Request deduplication (X-Request-ID header)
- Rate limiting: 1,000 events/min per client, 5,000 events/min per IP
- Request signature validation (HMAC-SHA256)
- PII detection: Prevents email, phone, names in events
- Partial success support: Accept valid events, report invalid ones

**Response (200 OK)**:
```json
{
  "status": "success",
  "events_received": 2,
  "events_accepted": 2,
  "request_id": "req_xyz123"
}
```

#### Processing Architecture Options

**Option A: Message Queue-Based** (Recommended for scale)
- Kafka/RabbitMQ with partitioning by session_id
- Consumer 1: Real-time metrics (Redis/Druid)
- Consumer 2: Persistent storage (BigQuery)
- Consumer 3: Advanced processing (anomaly detection, alerts)
- Benefits: Decoupling, scalability, replay capability

**Option B: Direct Pipeline** (Simpler, acceptable latency)
- Synchronous validation
- Async background tasks for processing
- Return response immediately (fire-and-forget)
- Benefits: Lower latency response, simpler operations

#### Database Schemas

**Event Storage (BigQuery)**:
```sql
CREATE TABLE events.patron_events (
    event_id STRING,
    event_type STRING NOT NULL,
    timestamp TIMESTAMP NOT NULL,
    session_id STRING NOT NULL,
    user_id STRING NOT NULL,
    patron_id STRING,  -- NULL if unauthenticated
    device_type STRING,
    properties JSON NOT NULL,
    ...
)
PARTITION BY event_date
CLUSTER BY session_id, event_type;
```

**Real-Time Metrics (Redis)**:
```
Key: funnel:{event_type}:{segment_hash}
Value: count
Expiry: Rolling 1-hour windows for alert evaluation
```

**Aggregated Metrics (for dashboards)**:
```sql
CREATE TABLE analytics.funnel_metrics_hourly (
    metric_time TIMESTAMP,
    event_type STRING,
    device_type STRING,
    user_status STRING,
    accessibility_mode BOOLEAN,
    event_count INT64,
    unique_sessions INT64,
    avg_time_to_next_event_ms FLOAT64,
    ...
)
PARTITION BY metric_date
CLUSTER BY event_type, device_type;
```

#### Security & Privacy

**Authentication**:
- Client ID + HMAC-SHA256 signature validation
- Timestamp validation (prevent replay)
- Rate limiting per client and global

**PII Protection**:
- Automatic scanning: reject events containing email, phone, names
- Use hashed identifiers only (user_id, patron_id, session_id)
- Separate secure logging for sensitive investigations

**Data Encryption**:
- TLS 1.2+ in transit
- BigQuery automatic encryption at rest
- Option to use customer-managed encryption keys (CMK)

#### Scalability & Throughput

**Expected Volume**:
- 810,000 events/day total
- 25 events/second baseline
- 100-250 events/second peak (business hours)

**Scaling Strategy**:
- Single intake server: 1,000+ events/second capacity
- Load balancer for horizontal scaling
- Kafka partitioning by session_id (maintain ordering)
- Redis cluster for real-time metrics
- BigQuery (managed, unlimited scaling)

---

### 4. DASHBOARD WIREFRAMES (Conceptual)

While full wireframes require design tools, here's the conceptual structure:

#### Dashboard 1: Journey Health Overview
```
┌─────────────────────────────────────────────────────┐
│ Journey Health Dashboard                             │
├─────────────────────────────────────────────────────┤
│                                                      │
│ 📊 Real-Time Alerts:                                │
│   🔴 Hold Completion: 48% (↓8pp from baseline)      │
│   🟡 Mobile Registration: 62% (down 5pp)            │
│   ✅ Staff Check-In: 96% accuracy (healthy)         │
│                                                      │
│ ┌─────────────────────────────────────────────────┐ │
│ │ Search→Hold Funnel                              │ │
│ │ ───────────────────────────────────             │ │
│ │ Initiated: 5,420 (100%)                         │ │
│ │ Results: 4,876 (90%) ↓                          │ │
│ │ Title Viewed: 3,150 (58%) ↓↓                    │ │
│ │ Hold Initiated: 2,420 (45%) ↓                   │ │
│ │ Hold Completed: 2,105 (39%) ←━ BELOW TARGET    │ │
│ └─────────────────────────────────────────────────┘ │
│                                                      │
│ ┌─────────────────────────────────────────────────┐ │
│ │ Completion Rate Trend (24h)                     │ │
│ │     ┌─┐                                         │ │
│ │     │ │   ┌─┐  ┌─┐                             │ │
│ │  ┌─┐│ │  ┌─┘ │ ┌┘ └┐  ←━ Downward trend      │ │
│ │  │ │┘ └──┘   └─┘   └─┐                        │ │
│ │  └─┘               └─                         │ │
│ │ Time ━────────────────────────────→           │ │
│ │ Target: 60% ────────────────────────           │ │
│ └─────────────────────────────────────────────────┘ │
│                                                      │
└─────────────────────────────────────────────────────┘
```

#### Dashboard 2: Segmented Funnel Analysis
```
┌─────────────────────────────────────────────────────┐
│ Register→Onboard Funnel (by Segment)                │
├─────────────────────────────────────────────────────┤
│                                                      │
│ Filter: [Device ▼] [User Status ▼] [Accessibility ▼] │
│                                                      │
│ All Users              Mobile Users    Desktop Users │
│ ────────────           ─────────────    ─────────────│
│ Form Start: 2,145      Form Start: 890 Form Start:1,255│
│ ↓ 92%                  ↓ 85%            ↓ 94%        │
│ Personal: 1,975        Personal: 757   Personal:1,180│
│ ↓ 88%                  ↓ 76% ⚠️         ↓ 91%        │
│ Address: 1,738         Address: 576    Address:1,073 │
│ ↓ 91%                  ↓ 89%            ↓ 93%        │
│ Identity: 1,581        Identity: 512   Identity:  999│
│ ↓ 89%                  ↓ 82% ⚠️         ↓ 92%        │
│ Card Gen: 1,407        Card Gen: 419   Card Gen:  920│
│ ↓ 98%                  ↓ 98%            ↓ 98%        │
│ Complete: 1,379        Complete: 411   Complete:  902│
│                                                      │
│ Completion: 64.3%      Completion: 46.2% Compl: 71.9%│
│                        ⚠️ BELOW TARGET  │             │
└─────────────────────────────────────────────────────┘
```

#### Dashboard 3: Drop-Off Analysis
```
┌─────────────────────────────────────────────────────┐
│ Where Do Users Drop Off? (Last 24 hours)            │
├─────────────────────────────────────────────────────┤
│                                                      │
│ Journey: [Select Journey ▼]                          │
│                                                      │
│ Drop-off Point        Count    % of Total   Reason   │
│ ────────────────────  ─────    ──────────   ────────  │
│ Hold Initiated→       315      15.0%        ▼ See    │
│ Confirmation                                 Details  │
│                                                      │
│   Top reasons:                                      │
│   • Notification preference unclear (43%)           │
│   • Hold queue position not visible (28%)           │
│   • Payment required surprise (18%)                 │
│   • Other (11%)                                     │
│                                                      │
│ Title View→Hold Init  492      23.4%       ▼ See    │
│   Top reasons:                                      │
│   • Item on hold queue (55%)                        │
│   • Hold button not prominent (21%)                 │
│   • Mobile UX issue (16%)                           │
│   • Other (8%)                                      │
│                                                      │
│ Search Results→Title 1,226     58.2%       ⚠️ MAJOR  │
│   Top reasons:                                      │
│   • Low search result relevance (62%)               │
│   • Missing filters (21%)                           │
│   • Slow search results (12%)                       │
│   • Other (5%)                                      │
│                                                      │
└─────────────────────────────────────────────────────┘
```

#### Dashboard 4: Real-Time Funnels (Live)
```
┌─────────────────────────────────────────────────────┐
│ Live Funnels (Updating every 5 minutes)             │
├─────────────────────────────────────────────────────┤
│                                                      │
│ 🟢 Search→Hold                                      │
│    Initiated (this hour): 452                       │
│    Completed (this hour): 168 (37%)                 │
│    ↓ 2pp from last hour (was 39%)                   │
│                                                      │
│ 🟡 Register→Onboard                                │
│    Initiated (this hour): 89                        │
│    Completed (this hour): 54 (61%)                  │
│    ↑ 1pp from last hour (was 60%)                   │
│                                                      │
│ 🟢 Renewal                                          │
│    Initiated (this hour): 2,145                     │
│    Completed (this hour): 1,823 (85%)               │
│    ↓ 1pp from last hour (was 86%)                   │
│                                                      │
│ 🟢 Account Self-Service                            │
│    Login Attempted: 3,421 | Success: 3,287 (96%)   │
│    Tasks: 2,948 initiated | Completed: 2,645 (90%) │
│    ↑ 2pp from last hour                             │
│                                                      │
│ 🟢 Staff Check-In                                   │
│    Sessions: 12 | Items Scanned: 1,456             │
│    Success Rate: 96.4% (1,402 items)                │
│    Avg time per item: 9.2 seconds                   │
│                                                      │
└─────────────────────────────────────────────────────┘
```

#### Dashboard 5: Historical Trends
```
┌─────────────────────────────────────────────────────┐
│ Journey Health Trends (28-day view)                 │
├─────────────────────────────────────────────────────┐
│                                                      │
│ Metric: [Completion Rate ▼]                         │
│ Journey: [All ▼]  Device: [All ▼]  User: [All ▼]    │
│                                                      │
│ Search→Hold         Register          Renewal        │
│ 75% ┌─┐             70% ┌─┐           88% ┌─────┐   │
│     │ │ ┌─┐   ┌─┐       │ │ ┌─┐   ┌─     │     └─┐ │
│     └─┘ │ └───┘ └─┐      └─┘ │ └───┘     └─────┘│ │
│ 60% ─────────────── └─    55% ────────    82% ──────│
│     └─────────────────        └──────     └───────  │
│     └────────────────────────────────────────────┘  │
│                                                      │
│ Account Self-Service   Staff Check-In              │
│ 92% ┌─────────┐        96% ──────────────────┐     │
│     │         │             │ ║               │     │
│ 85% └─────────┘        92% ─────────────────┘     │
│     └──────────────────────┘ └─────────────────┘    │
│                                                      │
│ Insights:                                           │
│ • Search→Hold trending down (3pp loss in 7 days)   │
│ • Mobile registration drop starting 5 days ago     │
│ • Staff check-in stable and healthy                │
│                                                      │
└─────────────────────────────────────────────────────┘
```

#### Dashboard 6: Drill-Down to Individual Paths (Anonymized)
```
┌─────────────────────────────────────────────────────┐
│ Sample User Paths (Anonymized, Last 24 Hours)      │
├─────────────────────────────────────────────────────┤
│                                                      │
│ Journey: [Search→Hold ▼]  Show: [Completed ▼]       │
│                                                      │
│ Session: sess_xyz123 | Device: Mobile | Duration: 3m 45s │
│ Events:                                              │
│ 1. search.initiated @ 14:22:10                       │
│ 2. search.completed @ 14:22:17 (7s)                  │
│ 3. title.viewed (title: "Dune") @ 14:22:45 (28s)    │
│ 4. hold.initiated @ 14:24:50 (2m 5s)                │
│ 5. hold.completed @ 14:25:55 (1m 5s) ✅ SUCCESS    │
│ Total: 3m 45s                                        │
│                                                      │
│ ───────────────────────────────────────────────────│
│ Session: sess_abc456 | Device: Desktop | Duration: 8m 22s  │
│ Events:                                              │
│ 1. search.initiated @ 09:15:30                       │
│ 2. search.completed @ 09:15:38 (8s)                  │
│ 3. title.viewed (title: "Project X") @ 09:16:12 (34s)│
│ 4. hold.initiated @ 09:17:45 (1m 33s)               │
│ 5. hold.abandoned @ 09:23:52 (6m 7s) ❌ ABANDONED  │
│ Last event was: hold confirmation not sent          │
│ Likely reason: System error or notification fail    │
│ Total: 8m 22s                                        │
│                                                      │
│ [More samples] [Export CSV] [Filter by reason]      │
│                                                      │
└─────────────────────────────────────────────────────┘
```

---

## Implementation Roadmap

### Phase 1: Foundation (4-6 weeks)
1. **Week 1-2**: Event taxonomy finalization & validation with stakeholders
2. **Week 2-3**: Backend API development & deployment
3. **Week 3-4**: Event SDK deployment to patron-facing systems
4. **Week 4-5**: Data warehouse setup & initial data collection
5. **Week 5-6**: Basic dashboard implementation

**Deliverable**: Live event collection, first dashboard showing Search→Hold funnel

### Phase 2: Analytics & Insights (3-4 weeks)
1. **Week 1-2**: Analytics aggregation queries & real-time metrics
2. **Week 2-3**: Dashboard expansion (all 5 journeys, segmentation)
3. **Week 3-4**: Drill-down capability & sample path viewing

**Deliverable**: Complete dashboard suite with all metrics and segments

### Phase 3: Alerting & Operations (2-3 weeks)
1. **Week 1**: Alert rule definition & evaluation engine
2. **Week 2**: Alert routing & notification channels
3. **Week 3**: Operational runbooks & team training

**Deliverable**: Live alerts, on-call integration, runbooks

### Phase 4: Optimization & ROI Measurement (Ongoing)
1. Baseline establishment for all journeys
2. Fix impact measurement framework
3. Monthly reporting of improvements

---

## Success Metrics

### 24-Hour Drop-Off Detection ✅
**Target**: Identify significant drop-offs within 24 hours
**Implementation**: Hourly aggregation with baseline comparison, automatic alerts
**Success Criteria**: 90%+ of significant drops detected within 1 hour

### Continuous Journey Health Evidence ✅
**Target**: Teams have real-time visibility
**Implementation**: Live dashboard updating every 5 minutes
**Success Criteria**: All stakeholders viewing dashboard daily, decisions informed by metrics

### Measurable ROI on Fixes ✅
**Target**: Quantify impact of product improvements
**Implementation**: Pre/post measurement with confidence intervals
**Success Criteria**: 100% of P0-P2 fixes measured with documented impact

---

## Estimated Costs

### Infrastructure
- Event intake API servers: $500-800/month
- BigQuery storage: $200-500/month (810k events/day)
- Redis cluster: $300-600/month
- Kafka/message queue: $300-500/month
- **Subtotal**: $1,300-2,400/month

### Tools & Services
- Monitoring/logging (Datadog/New Relic): $400-600/month
- Dashboard/BI tool: Already have options
- **Subtotal**: $400-600/month

### Development
- Phase 1-3 implementation: 400-500 engineer hours
- Ongoing maintenance: 20-30 hours/month

**Total Monthly Operational Cost**: $1,700-3,000 (production scale)

---

## Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|-----------|
| Data volume exceeds projections | Increased costs, performance issues | Implement sampling at 10% after 30 days |
| PII accidentally captured in events | Privacy violation, regulatory risk | Automated scanning, PII detection in validation |
| Event order disruption affects analysis | Inaccurate funnels | Partition by session_id, maintain ordering |
| Alert fatigue from false positives | Teams ignore alerts | Gradual degradation alerts, sustained threshold breaches |
| Dashboard complexity too high | Teams don't use tools | Start simple, iterate based on feedback |

---

## Key Stakeholders & Responsibilities

| Role | Responsibility |
|------|-----------------|
| Product Manager | Define success criteria, prioritize insights |
| UX Designer | Interpret drop-off data, prototype improvements |
| Backend Engineer | Implement API, ensure data quality |
| Data Analyst | Query dashboards, create reporting |
| DevOps/SRE | Infrastructure, monitoring, scaling |
| QA | Test event instrumentation, data accuracy |

---

## Next Steps

1. **Review & Approval** of event taxonomy with product/UX teams
2. **Development kickoff** with engineering team
3. **SDK integration planning** with platform teams
4. **Data warehouse** setup and configuration
5. **Dashboard design** with analytics team

---

## Appendices

### A. Event Taxonomy Reference
See `/opt/lsc/backend/docs/event-taxonomy.md` for complete event definitions

### B. Analytics Requirements & Metrics
See `/opt/lsc/backend/docs/analytics-requirements.md` for detailed KPIs, thresholds, and alert rules

### C. Backend Implementation Guide
See `/opt/lsc/backend/docs/event-collection-architecture.md` for API design, database schemas, and deployment guidance

---

## Questions & Contact

For questions about this proposal:
- Event taxonomy: [Analytics Lead]
- Backend implementation: [Backend Lead]
- Dashboard design: [UX Lead]
- Project coordination: [Product Manager]

