# LSC Code Cleanup Sprint Plan (1–2 Weeks)

## Sprint goal
Ship a focused, timeboxed cleanup sprint that reduces technical debt, improves code quality, and leaves a clear written record of what changed.

**Theme:** Dedicated time for paying debt.

## Guardrails (non-negotiable)
- **No new features during cleanup window.**
- Limit work to refactoring, simplification, deletion, testing, documentation, and reliability.
- Feature ideas discovered during cleanup go to a **Post-Sprint Feature Parking Lot** issue list.

## Timebox and cadence
- **Preferred duration:** 10 working days (2 weeks).
- **Fallback duration:** 5 working days (1 week) if staffing is tight.
- **Daily sync:** 15-minute cleanup standup.
- **Mid-sprint checkpoint:** Day 3 (for 1-week) or Day 5 (for 2-week).
- **Final review + retro:** Last day.

## Sprint scope and backlog prioritization
Use three tiers to prioritize cleanup tasks.

### P0 (must finish in sprint)
1. Remove dead/unused code paths with clear safety checks.
2. Stabilize flaky or high-value tests.
3. Resolve high-noise lint/type issues that block safe refactoring.
4. Document architecture hotspots touched during cleanup.

### P1 (should finish if P0 healthy)
1. Simplify overly complex modules (large files, deep nesting, repeated logic).
2. Improve naming and module boundaries in top churn areas.
3. Replace ad hoc helpers with shared utilities where duplication is obvious.
4. Add focused tests around recently cleaned high-risk paths.

### P2 (nice to have)
1. Cosmetic cleanup and minor formatting harmonization.
2. Optional small perf cleanups that do not expand scope.
3. Extended docs for areas not touched by active cleanup.

## Area ownership (DRI model)
Assign a **Directly Responsible Individual (DRI)** for each area before Day 1.

| Area | Scope | DRI | Backup | Notes |
|---|---|---|---|---|
| Frontend app | `src/app`, UI state flow, component cleanup | Frontend lead | Full-stack dev | Focus on dead UI branches + test reliability |
| API/backend | `backend/app`, endpoints/services | Backend lead | Full-stack dev | Prioritize dead endpoint removal and response consistency |
| Data + schema | migrations, schema consistency, query helpers | Data owner | Backend lead | Keep migration risk low; avoid feature schema expansion |
| Testing infra | flaky tests, fixtures, CI stability | QA/dev productivity owner | Backend lead | Track flaky test count daily |
| Docs + standards | cleanup logs, architecture notes, conventions | Tech writer / rotating engineer | Engineering manager | Ensure every cleanup change is documented |

> If headcount is small, one engineer may own multiple areas, but each area must still have one explicit DRI.

## Daily progress tracking
Track progress in a single sprint board + one daily written update.

### Daily standup template (async or live)
- Yesterday: cleaned `X`, removed `Y`, added tests `Z`.
- Today: planned cleanup tasks.
- Risks/blockers: dependency, unclear ownership, fragile tests.
- Metric snapshot: lines deleted, tests added/fixed, lint/type trend.

### Required board columns
- Backlog
- Ready
- In Progress
- In Review
- Done
- Deferred (post-sprint)

### Daily metric snapshot (minimum)
- Tasks completed (count)
- Files touched (count)
- Lines deleted vs added
- Flaky tests remaining
- Type/lint warnings remaining

## Test coverage requirements
Every cleanup PR must preserve or improve confidence.

1. **No net loss in critical-path coverage.**
2. New/changed logic in high-risk modules requires targeted unit/integration tests.
3. Flaky tests fixed during sprint must include a stability note (cause + fix).
4. PRs must pass required CI checks before merge.
5. For refactors that only delete dead code, include evidence of non-usage (search/log/audit note).

## Code review requirements
1. Minimum **1 approving review** from area owner or backup.
2. Cross-area changes require **2 approvals** (one per major area affected).
3. Reviewer checklist must include:
   - Safety of deletions verified
   - Tests adequate for touched risk areas
   - Naming and boundaries improved or unchanged
   - Documentation updated
4. No “drive-by” approvals; reviewer comments must reference at least one risk check.

## Celebrate deletions (explicit practice)
- Add a weekly “Deletion Wins” section in sprint updates.
- Highlight:
  - Biggest safe deletion
  - Most duplication removed
  - Most stabilized flaky test
- Share before/after complexity snapshots to reinforce debt payoff value.

## Improvement metrics (sprint scorecard)
Capture baseline on Day 0 and compare on final day.

### Core metrics
- Dead files/functions removed
- Net lines deleted
- Flaky test count reduction
- Lint/type warning reduction
- Mean PR cycle time during sprint
- CI pass rate

### Optional quality metrics
- Average module size in top 10 churn files
- Duplicate utility count
- Test runtime for key suites

## Documentation requirements (definition of done)
Every completed cleanup item must be logged.

### Required artifacts
1. **Cleanup log** (`docs/plans/cleanup-log-YYYY-MM.md` or sprint-specific log)
   - What was cleaned
   - Why it was safe
   - Validation run
2. **Decision notes** for non-obvious refactors
3. **End-of-sprint report**
   - Goals vs actual
   - Metric deltas
   - Deferred debt backlog
   - Follow-up recommendations

## Suggested 2-week execution schedule
### Week 1
- **Day 1:** Baseline metrics, finalize backlog, assign DRIs
- **Day 2–3:** P0 cleanup wave 1 (dead code + flaky tests)
- **Day 4–5:** P0 cleanup wave 2 (high-risk modules + docs)

### Week 2
- **Day 6:** Midpoint re-prioritization
- **Day 7–8:** P1 cleanup wave
- **Day 9:** Buffer for regressions, docs completion
- **Day 10:** Final metric capture, demo, retro, publish report

## Suggested 1-week compressed schedule
- **Day 1:** Baseline, ownership, strict P0 lock
- **Day 2–4:** Execute only P0
- **Day 5:** Validation, documentation, report

## Exit criteria
Sprint is complete when all are true:
1. Timebox ended (1–2 weeks).
2. P0 backlog done or explicitly deferred with rationale.
3. Required tests and CI gates passed.
4. Cleanup documentation published.
5. Improvement scorecard recorded and shared.
6. Post-sprint debt queue prepared for next iteration.
