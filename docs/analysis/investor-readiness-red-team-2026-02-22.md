# Investor Readiness Red-Team Review (Pre-Demo)

Date: 2026-02-22
Audience: Experienced investors and skeptical early adopters

## What they will spot immediately

1. **Versioning and positioning mismatch ("production-style" vs early versioning).**
   - Public status still advertises `0.1.0`, which signals early product maturity.
   - This creates framing risk for a demo pitched as operationally ready.

2. **UX complexity exceeds confidence threshold for first-time users.**
   - Internal analysis describes the platform as feature-rich but orientation-poor.
   - Route volume is very high across Admin, Staff, and Public surfaces, reinforcing cognitive overload concerns.

3. **Critical workflow and capability gaps are already acknowledged internally.**
   - P0 gaps include household/family account support, patron-side delivery self-service, and clearer confirmation UX in high-risk actions.

## Where this still reads as MVP rather than production

1. **Fallback-to-mock behavior in production client paths.**
   - Multiple frontend API helpers silently return generated mock data on fetch failures.
   - To a skeptical reviewer, this reads as "demo resilience" rather than operational reliability.

2. **Known hardcoded business data in user workflows.**
   - Existing audit documents 14 hardcoded frontend data instances (10 marked critical).
   - Investors interpret hardcoded operational options as configuration debt and scaling friction.

3. **Open production checklist items indicate incomplete launch hardening.**
   - Deployment checklist still shows unresolved critical controls (placeholder replacement, secret hygiene, final release mechanics).

## Signals of low maturity

1. **High backlog of documented UX/a11y and flow integrity issues.**
   - Internal gap analysis explicitly calls out fragmentation and missing high-impact workflows.

2. **Operational process maturity is documented but not evidenced as complete.**
   - Presence of strong runbooks/checklists helps, but unchecked critical steps communicate "not yet operationalized."

3. **Error handling strategy favors continuity over truthfulness.**
   - Silent fallback patterns can mask backend failures, weakening trust in analytics, reporting, and operational dashboards.

## What creates doubt about reliability or longevity

1. **Data trust risk:** users may be viewing synthetic fallback data without clear disclosure.
2. **Governance risk:** critical config/security tasks appear as pending checklist items instead of completed controls.
3. **Adoption risk:** complexity + missing household and self-service flows threatens retention among mainstream patrons.
4. **Scale risk:** hardcoded reference/config values imply recurring engineering effort for routine business changes.

## How to get the project ready (action plan)

### 0-24 hours (before demo)

1. **Narrative reset for credibility**
   - Present this as a **pilot nearing GA** rather than a production launch.
   - Open with known gaps and the hardening roadmap to preempt "gotcha" reactions.

2. **Remove ambiguous data trust signals**
   - Disable silent mock fallback behavior on investor-facing routes.
   - If fallback must remain temporarily, show explicit in-UI "demo data" badges and backend status indicators.

3. **Close launch-blocking checklist items**
   - Replace all placeholder secrets/values and verify no `CHANGE_ME`/`TODO` entries in production env files.
   - Verify branch cleanliness, release tag plan, and minimum go-live controls.

4. **Focus the demo to strongest journeys**
   - Demo only 3-5 workflows with strongest end-to-end integrity.
   - Avoid weak/friction-heavy paths unless framed as already-prioritized P0 remediation.

### 1-2 weeks (investor follow-up window)

1. **Reliability hardening sprint**
   - Convert fallback-to-mock error handling into explicit typed failures + user-visible error states.
   - Add endpoint-level telemetry for error rate, latency, and fallback occurrence (target: fallback occurrence = 0 in prod).

2. **Configuration externalization sprint**
   - Remove all critical hardcoded dropdown/template/reference values and serve them from backend config APIs.
   - Add CI guardrails that fail on new hardcoded business options in scoped directories.

3. **P0 workflow closure sprint**
   - Implement household/family account model baseline.
   - Implement patron-side home delivery request and status flow.
   - Add explicit confirmation states for renewals, holds, and multi-step staff flows.

### 30-45 days (production readiness gate)

1. **Quality and compliance gates**
   - Define and enforce SLOs (availability, p95 latency, error budget).
   - Publish rollback drill evidence and incident response cadence.

2. **Trust/reporting maturity gates**
   - Add product truth dashboard: uptime, failed requests, data freshness, and deployment frequency.
   - Freeze GA criteria: no mock fallback in prod, all critical checklist controls complete, P0 journey success rate target met.

3. **Adoption proof gates**
   - Run structured usability validation for first-time patrons and staff.
   - Report measurable gains (task success, time-on-task, abandonment reduction).

## Demo-day talk track (recommended)

- "We are not claiming GA today. We are showing a high-functionality pilot with transparent hardening milestones."
- "Here are the known risks, what has already been fixed, and what will be finished on a dated roadmap."
- "Our readiness bar is objective: reliability metrics, configuration maturity, and verified user workflow outcomes."
