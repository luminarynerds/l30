<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Journey Instrumentation System - Quick Start Guide

## 5-Minute Overview

### Problem
Teams don't have real-time visibility into where users abandon critical workflows. Issues are detected days or weeks after occurring.

### Solution
Instrument 5 key journeys with 75+ events. Track in real-time. Alert on regressions within 1 hour.

### Impact
- 24-hour drop-off detection
- Measurable ROI on product fixes
- Continuous journey health visibility

---

## The 5 Journeys

| Journey | Steps | Success | KPI Target |
|---------|-------|---------|-----------|
| **Search→Hold** | Search → View Title → Place Hold → Confirm | `hold.completed` | 60% |
| **Register→Onboard** | Form → Address → Verify → Card → Active | `registration.completed` (active) | 70% |
| **Renewal** | Initiate → Check Eligibility → Process → Confirm | `renewal.completed` | 85% |
| **Account Self-Service** | Login → Select Task → Complete Task | `task.completed` | 80% |
| **Staff Check-In** | Scan Item → Validate → Update Status → Confirm | 95% accuracy | 95% |

---

## Event Example: Search→Hold

```json
{
  "event_type": "patron.search.initiated",
  "timestamp": "2024-02-22T14:30:45.123Z",
  "session_id": "sess_abc123",
  "user_id": "usr_hash_xyz",
  "properties": {
    "device_type": "mobile",
    "user_status": "returning",
    "accessibility_mode": false,
    "search_method": "keyword",
    "search_query_length": 15
  }
}
```

**Key Points:**
- No PII (no email, phone, names)
- Hashed identifiers only
- Device + user type for segmentation
- Accessibility flag for inclusion analysis

---

## 4-Phase Implementation

### Phase 1: Foundation (4-6 weeks)
- Build event intake API
- Deploy event SDK to frontend
- Set up data warehouse
- **Deliverable**: Live Search→Hold funnel tracking

### Phase 2: Analytics (3-4 weeks)
- Build real-time metrics aggregation
- Create dashboards for all 5 journeys
- Implement segmentation (device, user type, accessibility)
- **Deliverable**: Complete dashboard with all metrics

### Phase 3: Alerting (2-3 weeks)
- Define alert rules
- Set up notification channels
- Implement 24-hour regression detection
- **Deliverable**: Live alerts, on-call integration

### Phase 4: Optimization (Ongoing)
- Measure product fix impact
- Iterate on alert rules
- Improve dashboard design

---

## Key Metrics to Track

### Real-Time (Every Hour)
- Completion rate (%)
- Abandonment rate (%)
- Error rate (%)
- Median time to completion (seconds)

### Segmented By
- Device: Mobile / Desktop / Tablet
- User: First-time / Returning
- Accessibility: Enabled / Disabled
- Browser: Chrome / Safari / Firefox / Edge
- Region: By country/region

### Example Alert
```
🚨 CRITICAL: Hold Completion Rate = 48%
   Baseline: 60%
   Threshold: < 50%
   Trend: ↓ 8 percentage points in 1 hour
   Affected: Mobile users (62% of drop)

   Investigation: https://dashboard.com/search-hold?alert=true
```

---

## Dashboard Wireframe (Conceptual)

```
┌─ JOURNEY HEALTH OVERVIEW ─────────────────────────────┐
│                                                        │
│ Real-Time Alerts (Last 24h)                           │
│ 🔴 Hold Completion: 48% (↓8pp)                        │
│ 🟡 Mobile Registration: 62% (↓5pp)                    │
│ ✅ Staff Check-In: 96% accuracy                        │
│                                                        │
│ ┌─ Search→Hold Funnel (All Users) ──────────────────┐ │
│ │ Initiated: 5,420       Hold Initiated: 2,420 (45%) │ │
│ │ Results: 4,876 (90%) → Hold Completed: 2,105 (39%) │ │
│ │ Title Viewed: 3,150 (58%) ↓↓ Problem here          │ │
│ └──────────────────────────────────────────────────┘ │
│                                                        │
│ Segmented: [Device ▼] [User ▼] [Accessibility ▼]    │
│                                                        │
│ Mobile: 68%  |  Desktop: 82%                          │
│ First-time: 62%  |  Returning: 71%                    │
│ Accessibility: 65%  |  Standard: 76%                  │
│                                                        │
└─────────────────────────────────────────────────────┘
```

---

## Implementation Checklist

### Week 1-2: Setup
- [ ] Create data warehouse (BigQuery/Snowflake)
- [ ] Set up Redis cluster for real-time metrics
- [ ] Configure Kafka/message queue (optional)
- [ ] Approve event taxonomy with stakeholders

### Week 3-4: API & SDK
- [ ] Implement event intake API (use template)
- [ ] Set up authentication & rate limiting
- [ ] Build frontend event SDK (use template)
- [ ] Deploy SDK to staging environment

### Week 5-6: Storage & Dashboard
- [ ] Set up BigQuery tables
- [ ] Implement real-time metrics aggregation
- [ ] Create first dashboard (Search→Hold)
- [ ] Deploy to production

### Week 7-8: Expansion & Alerts
- [ ] Expand to all 5 journeys
- [ ] Implement alert rules
- [ ] Set up Slack/PagerDuty integration
- [ ] Train teams on dashboards

---

## Success Criteria

### Week 2
- Event intake API accepting requests
- Data flowing through pipeline

### Week 4
- Live dashboard showing Search→Hold funnel
- Metrics updating in real-time (5-minute refresh)

### Week 6
- All 5 journeys instrumented
- Segmentation by device, user type, accessibility
- Drop-off analysis operational

### Week 8
- Alerts detecting regressions within 1 hour
- Investigation URLs linking to dashboards
- Teams using data for decision-making

---

## Critical Design Decisions

### No PII Allowed
Events cannot contain email, phone, names, addresses, SSN, etc.
**Why:** Privacy, security, regulatory compliance
**Solution:** Use hashed identifiers (session_id, user_id, patron_id)

### 90-Day Event Retention
Raw events archived after 90 days; 24-month aggregated metrics retained.
**Why:** Cost control ($200-500/month storage)
**Solution:** Implement sampling (10% after 30 days)

### Session_ID Partitioning
Events partitioned by session_id to maintain order within journey.
**Why:** Accurate funnel analysis requires proper event sequencing
**Solution:** Kafka/message queue partition by session_id

### Real-Time + Batch
Real-time metrics for alerts; batch aggregation for dashboards.
**Why:** Low-latency alerts + cost-efficient reporting
**Solution:** Dual pipeline (Redis + BigQuery)

---

## Expected ROI

### Tangible
- Identify fixes that improve completion rates
- Measure: 5% increase = 40,500 additional holds/year
- Value: ~$200k-500k in increased digital engagement

### Intangible
- Faster issue detection (hours vs. weeks)
- Data-driven product decisions
- Improved user satisfaction
- Competitive advantage

### Cost
- Development: ~400-500 engineer-hours
- Operations: ~$2,000/month infrastructure
- Payback period: 1-2 months

---

## Common Pitfalls to Avoid

1. **Capturing PII** - Will cause security/compliance issues
2. **Too many events** - Leads to data bloat and analysis paralysis
3. **Inconsistent timestamps** - Breaks funnel ordering
4. **Missing segmentation** - Can't identify device/user type issues
5. **Alert fatigue** - Too many false positives → ignored alerts
6. **No baseline** - Can't measure improvement impact

---

## Troubleshooting

**Q: Events not flowing through?**
- Check API health: `GET /api/v1/health`
- Check authentication (signature validation)
- Monitor Kafka consumer lag

**Q: Metrics not updating in real-time?**
- Check Redis connection
- Monitor consumer error logs
- Verify metrics aggregation job running

**Q: Dashboard shows incorrect data?**
- Check data warehouse query syntax
- Verify event filtering (event_date, event_type)
- Confirm segmentation key building

**Q: Too many false alerts?**
- Increase evaluation window (60 min → 120 min)
- Increase threshold (50% → 45%)
- Require sustained threshold breach (2 checks instead of 1)

---

## Files to Review

| Purpose | Document | Time |
|---------|----------|------|
| **Business Case** | journey-instrumentation-summary.md | 30 min |
| **Event Design** | event-taxonomy.md | 45 min |
| **Metrics & Alerts** | analytics-requirements.md | 50 min |
| **Backend Architecture** | event-collection-architecture.md | 60 min |
| **Code Templates** | implementation-examples.md | 45 min |

**Total time to understand:** ~4 hours

---

## Contact & Questions

**Questions about events?** → event-taxonomy.md

**Questions about metrics?** → analytics-requirements.md

**Questions about implementation?** → event-collection-architecture.md + implementation-examples.md

**Questions about business case?** → journey-instrumentation-summary.md

---

## Next Steps (Today)

1. **Read** this document (5 min)
2. **Skim** journey-instrumentation-summary.md (15 min)
3. **Schedule** stakeholder meeting to discuss
4. **Assign** team leads for each component
5. **Set** target start date

**Go live estimate: 8 weeks**

