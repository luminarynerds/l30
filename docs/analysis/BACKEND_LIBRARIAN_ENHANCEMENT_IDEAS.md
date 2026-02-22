# Backend Librarian Council: Agent Deployment Plan (Execute All 5 Enhancements)

This revision turns the prior idea list into an **execution plan** with explicit agents, work packages, handoff points, and measurable outcomes.

## Mission

Deploy a group of backend-focused "librarian agents" to implement all five enhancement tracks in parallel while minimizing production risk.

---

## Agent Roster

### 1) Agent Catalog Guard (Stub Endpoint Burn-down)
**Objective:** eliminate TODO/placeholder endpoints or clearly lifecycle-gate them.

**Work package**
- Inventory stubbed handlers in `backend/app/api/v1/**` (TODO markers, placeholder return values).
- For each endpoint, select one:
  1. implement domain behavior,
  2. guard behind feature flag,
  3. return `501 Not Implemented` with stable error code + message.
- Add CI policy to fail on newly introduced placeholder handlers.

**Deliverables**
- `docs/analysis/stub-endpoint-inventory.md` (owner + ETA + resolution choice).
- CI check script + workflow gate.
- First wave of endpoint fixes for highest-traffic routes.

**Definition of done**
- No untracked placeholder endpoints in inventory.
- CI blocks any new stub endpoint without allowlist entry.

---

### 2) Agent Stack Mapper (Declarative Router Manifest)
**Objective:** replace hand-maintained router registration sprawl with one manifest.

**Work package**
- Define manifest schema: module path, prefix, tags, feature flag, lifecycle state.
- Implement registry loader to include routers from manifest.
- Add import validation tests for every manifest entry.
- Preserve current routing behavior while reducing manual registration code.

**Deliverables**
- `backend/app/api/v1/router_manifest.py` (or equivalent).
- Refactored `registry.py` consuming manifest.
- Test: manifest import and route registration parity checks.

**Definition of done**
- New routers added via manifest only.
- Existing routes preserved with no regression in API discovery.

---

### 3) Agent Signal Desk (Observability Baseline)
**Objective:** establish consistent endpoint-level telemetry and SLO visibility.

**Work package**
- Standardize metrics emission:
  - latency p50/p95/p99,
  - error counts by exception class,
  - rate-limit hit counters.
- Ensure request-id continuity across:
  - response payloads,
  - structured logs,
  - tracing/spans.
- Build dashboard definitions for patron-critical and staff-critical API paths.

**Deliverables**
- Middleware/metrics integration patch.
- Dashboard configuration (Grafana/Sentry-compatible format).
- Runbook: "How to triage backend incident in < 15 minutes".

**Definition of done**
- Top 20 endpoints visible with latency and error cardinality.
- Alerting thresholds aligned with agreed SLO targets.

---

### 4) Agent Policy Shelf (Settings Modularization + Startup Validation)
**Objective:** make configuration safer, smaller, and easier to reason about.

**Work package**
- Split monolithic settings into domain objects:
  - Database,
  - Security,
  - Messaging,
  - Scheduler,
  - Observability,
  - Integrations.
- Add startup config health report (redacted secrets).
- Fail fast with grouped validation errors to reduce deploy loops.

**Deliverables**
- Modular config modules + migration notes.
- `config-health` startup log section.
- Tests for production-required field enforcement.

**Definition of done**
- Startup errors list all missing/invalid configuration in one pass.
- Operators can validate environment readiness pre-deploy.

---

### 5) Agent Continuity Clerk (API Lifecycle Governance)
**Objective:** make API evolution predictable and backward-compatible.

**Work package**
- Add lifecycle metadata per endpoint: `experimental`, `beta`, `stable`, `deprecated`.
- Surface lifecycle states in OpenAPI schema/extensions.
- Add CI checks for:
  - deprecation windows,
  - changelog requirements,
  - stable endpoint contract test coverage.

**Deliverables**
- Lifecycle metadata convention + implementation hooks.
- Contract tests for stable endpoints.
- Deprecation policy doc and CI enforcement.

**Definition of done**
- Stable endpoints protected by contract tests.
- Deprecations consistently announced and time-bounded.

---

## Coordination Model

## Weekly cadence
- **Monday:** scope + risk review
- **Wednesday:** mid-sprint integration checkpoint
- **Friday:** release-readiness review + rollback rehearsal

## Dependency order
1. Agent Catalog Guard (reduces user-facing reliability risk fastest)
2. Agent Stack Mapper (unblocks cleaner platform changes)
3. Agent Signal Desk (makes later changes safer to ship)
4. Agent Policy Shelf (cuts config incidents)
5. Agent Continuity Clerk (hardens long-term API evolution)

## Shared quality gates
- Unit/integration tests pass.
- No silent placeholder handlers in changed modules.
- Observability minimums available for changed endpoints.
- Changelog entry for any API behavior change.

---

## 30/60/90-Day Execution Targets

### Day 30
- Stub inventory complete + CI TODO guard enabled.
- Router manifest skeleton implemented for one module group.
- Initial latency/error dashboards for top 10 endpoints.

### Day 60
- Majority of router registration migrated to manifest.
- Startup config health report active in all non-local environments.
- Stable endpoint contract test suite v1 in CI.

### Day 90
- Stub endpoint backlog reduced by 80%+.
- Full lifecycle metadata visible in API docs.
- SLO reporting and incident runbook adopted by on-call rotation.

---

## Immediate "Send Agents Now" Checklist

1. Nominate one engineering owner per agent above.
2. Create five tracking tickets (one per agent) with linked deliverables.
3. Start Agent Catalog Guard and Agent Stack Mapper in parallel this sprint.
4. Add a single release KPI dashboard (latency, error rate, placeholder count, config validation failures).
5. Review status in 7 days with a go/no-go on sprint-2 expansion.

This is the operational deployment plan to execute all five backend enhancements, not just document them.
