# Staff Help Agent, Library Side: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give every L30 install a staff-only "Get help" chat that talks to Sam's support hub, runs diagnostics locally, proposes settings fixes staff approve, and never lets patron identity leave the server.

**Architecture:** L30 is the client. Each staff turn goes from L30's backend to the hub (`POST /v1/turns`). When the hub's model wants library data it answers with `tool_calls`; L30 runs those tools locally, scrubs the results, and posts `tool_results` back, looping until the hub returns a reply, a ticket, or a cap notice. The hub never connects into a library, so libraries behind firewalls work. Settings changes are proposals that L30 applies only after a staff "Yes", with an audit-log entry and one-click undo.

**Tech Stack:** FastAPI, SQLAlchemy async, Alembic, httpx, pytest; React + TypeScript, Vitest.

**Spec:** `docs/specs/2026-10-24-staff-help-agent-design.md`. The hub is a separate plan: `docs/specs/2026-10-24-staff-help-agent-plan-hub.md`. Both implement the protocol in this plan's "Hub protocol v1" section; it is the contract between them.

## Global Constraints

- Every new source file starts with the two SPDX lines used across the repo (`SPDX-FileCopyrightText: 2026 Luminary Nerds`, `SPDX-License-Identifier: AGPL-3.0-or-later`).
- The feature is OFF unless `HELP_AGENT_HUB_URL` and `HELP_AGENT_HUB_CREDENTIAL` are both set. Defaults are empty strings, so public `l30-library` installs ship off (spec decision 11).
- When the hub is configured, the agent is on by default (`help_agent_enabled` defaults true) but stays inactive until an admin acknowledges the one-time notice (`help_agent_notice_acknowledged_at` set). An admin can turn it off; when off, no request of any kind goes to the hub (spec decision 6).
- No patron name, card number, email, phone or address in any outbound payload. A staff message containing a patron's full name is blocked locally and never sent (spec decision 10). Fail closed: if the check itself errors, block.
- Patron-specific questions use opaque `patron_ref` tokens minted locally; only plain facts about that patron go out.
- The agent may change only these `CirculationPolicy` fields: `loan_period_days`, `max_renewals`, `grace_period_days`, `hold_pickup_days`. Never `overdue_fine_per_day`, `max_fine`, `fine_free` (money), never patron records, never deletes (spec decision 8 and my write-scope call).
- Approving a proposal requires the same permission as editing the policy directly: `require_admin` (`backend/app/api/v1/staff/circulation_policy.py:260`).
- Every applied change writes an `AuditLog` row with action `HELP_AGENT_POLICY_CHANGED` and is revertible through the existing `/admin/audit` reversal flow.
- Alembic migrations must use `IF NOT EXISTS` for `create_table` (pre-commit check enforces it).
- New UI passes the a11y gate (axe clean + the a11y-checker criteria).
- Deploy only via `scripts/deploy-backend.sh` / `scripts/deploy-frontend.sh`. This touches patron-data handling, schema and privacy promises: merge is held for Sam even after deploy verification.

## Hub protocol v1

All requests: `Authorization: Bearer <HELP_AGENT_HUB_CREDENTIAL>`, JSON, 20 s timeout.

`POST /v1/turns`
```json
{
  "conversation_id": "uuid or null (null starts one)",
  "staff": {"name": "str", "email": "str", "role": "str"},
  "l30_version": "str",
  "message": "str or absent",
  "tool_results": [{"tool_use_id": "str", "content": {}, "is_error": false}],
  "event": {"type": "proposal_decided", "proposal_id": "str", "approved": true, "applied": true, "error": null}
}
```
Exactly one of `message`, `tool_results`, `event` per request. `event.type` is `proposal_decided` or `resolved` (staff clicked "That fixed it").

Response:
```json
{
  "conversation_id": "uuid",
  "status": "reply | tool_calls | ticket_opened | cap_reached",
  "text": "str or null",
  "tool_calls": [{"id": "str", "name": "str", "input": {}}],
  "ticket": {"public_id": "str"} 
}
```

`POST /v1/tickets` (the "Talk to a human" button, bypasses the agent): `{"conversation_id": "uuid or null", "staff": {...}, "summary": "str", "description": "str"}` → `{"public_id": "str"}`. Works at the cap.

`GET /v1/status` → `{"tier": "free | paid", "monthly_cap": int | null, "used_this_month": int}`.

Library tools (run in L30; names and inputs fixed):

| name | input | output |
|---|---|---|
| `get_notice_health` | `{}` | `{"email_provider_configured": bool, "failed_last_7_days": [{"template_name": str, "error_type": str, "count": int, "last_error": str}]}` |
| `list_loan_rules` | `{}` | `[{"policy_id": int, "role": str, "item_type": str, "loan_period_days": int, "max_renewals": int, "grace_period_days": int, "hold_pickup_days": int, "overdue_fine_per_day": str, "max_fine": str, "active": bool}]` |
| `check_hold_eligibility` | `{"patron_ref": str}` | `{"can_place_hold": bool, "reasons": [str], "hold_count": int, "hold_limit": int, "card_days_remaining": int}` |
| `propose_loan_rule_change` | `{"policy_id": int, "field": str, "new_value": int, "reason": str}` | `{"proposal_id": str, "status": "awaiting_staff"}` |

Hub-side tools (`search_docs`, `open_ticket`, `set_topic`) are the hub plan's; L30 never sees them. Unknown tool names get `is_error: true` with `{"error": "unknown_tool"}`.

## Review Focus

1. **Hub down or slow:** staff see "The help service isn't reachable right now" and the "Talk to a human" path shows Sam's support email instead of failing silently. Test in Task 5.
2. **Patron name typed in other shapes** ("smith, jane", "JANE SMITH", "Jane Q Smith"): blocked the same as "Jane Smith". Test in Task 2.
3. **A proposal decided twice, or the policy edited between proposal and approval:** the second decision is rejected; a stale old value refuses to apply. Test in Task 4.
4. **Non-admin staff clicks Yes:** 403, nothing applied. Test in Task 4 (API in Task 6).
5. **Admin turns the agent off mid-conversation:** the next turn returns 404 and nothing is sent. Test in Task 6.

---

### Task 1: Settings, feature state, and tables

**Files:**
- Modify: `backend/app/core/config.py` (next to `librarian_agent_*` at line 414)
- Modify: `backend/app/models/organization_features.py`
- Create: `backend/app/models/help_agent.py`
- Modify: `backend/app/models/__init__.py`
- Create: `backend/alembic/versions/20261024_help_agent_001.py`
- Create: `backend/app/services/help_agent/__init__.py`, `backend/app/services/help_agent/state.py`
- Test: `backend/tests/unit/services/test_help_agent_state.py`

**Interfaces:**
- Produces:
  - Settings `help_agent_hub_url: str` (alias `HELP_AGENT_HUB_URL`, default `""`), `help_agent_hub_credential: str` (alias `HELP_AGENT_HUB_CREDENTIAL`, default `""`), `help_agent_support_email: str` (alias `HELP_AGENT_SUPPORT_EMAIL`, default `""`).
  - `OrganizationFeatures.help_agent_enabled: Boolean, default True`, `OrganizationFeatures.help_agent_notice_acknowledged_at: DateTime(timezone=True), nullable`.
  - Models `HelpAgentPatronRef(ref: str PK (secrets.token_urlsafe(12)), conversation_id: str, staff_user_id: int FK users, patron_user_id: int FK users, created_at)` and `HelpAgentProposal(id: str PK, conversation_id: str, staff_user_id: int, policy_id: int FK circulation_policies, field: str, old_value: int, new_value: int, reason: str, status: str ('awaiting_staff'|'applied'|'declined'|'failed'), decided_by_id: int|None, decided_at, audit_log_id: int|None, created_at)`.
  - `class HelpAgentState(StrEnum): OFF_NO_HUB, OFF_BY_ADMIN, NEEDS_NOTICE, ON` and `async def get_help_agent_state(db: AsyncSession) -> HelpAgentState` in `state.py`.

- [ ] **Step 1: Write the failing tests**

```python
async def test_state_off_when_hub_not_configured(db, monkeypatch):
    monkeypatch.setattr(get_settings(), "help_agent_hub_url", "")
    assert await get_help_agent_state(db) == HelpAgentState.OFF_NO_HUB

async def test_state_needs_notice_by_default_when_hub_configured(db, hub_configured):
    assert await get_help_agent_state(db) == HelpAgentState.NEEDS_NOTICE

async def test_state_on_after_notice_acknowledged(db, hub_configured, org_features):
    org_features.help_agent_notice_acknowledged_at = datetime.now(timezone.utc)
    await db.commit()
    assert await get_help_agent_state(db) == HelpAgentState.ON

async def test_state_off_by_admin_wins_over_acknowledged(db, hub_configured, org_features):
    org_features.help_agent_notice_acknowledged_at = datetime.now(timezone.utc)
    org_features.help_agent_enabled = False
    await db.commit()
    assert await get_help_agent_state(db) == HelpAgentState.OFF_BY_ADMIN
```
`hub_configured` sets both hub settings non-empty; `org_features` loads or creates the singleton row the way `OrganizationFeaturesService` does.

- [ ] **Step 2: Run to verify they fail**

Run: `cd backend && pytest tests/unit/services/test_help_agent_state.py -v`
Expected: FAIL, `ImportError` on `app.services.help_agent.state`.

- [ ] **Step 3: Implement settings, model columns, models, migration, and `get_help_agent_state`**

Migration revision `help_agent_001`, `down_revision` = current head (`cd backend && alembic heads`). Add both feature columns with `server_default` (`true` / NULL) and create both tables with `IF NOT EXISTS`. State order: no hub → `OFF_NO_HUB`; `help_agent_enabled` false → `OFF_BY_ADMIN`; no acknowledgement → `NEEDS_NOTICE`; else `ON`.

- [ ] **Step 4: Run tests, then the migration idempotency check**

Run: `cd backend && pytest tests/unit/services/test_help_agent_state.py -v && python scripts/check_alembic_idempotent.py`
Expected: 4 passed; idempotency script exits 0.

- [ ] **Step 5: Commit**

```bash
git add backend/app/core/config.py backend/app/models backend/alembic/versions/20261024_help_agent_001.py backend/app/services/help_agent backend/tests/unit/services/test_help_agent_state.py
git commit -m "feat(help-agent): settings, feature state and local tables"
```

### Task 2: Outbound privacy filter

**Files:**
- Create: `backend/app/services/help_agent/privacy.py`
- Test: `backend/tests/unit/services/test_help_agent_privacy.py`

**Interfaces:**
- Consumes: `name_blind_hash` (`backend/app/models/user.py:707`), `User.first_name_hash` / `User.last_name_hash`, `AnonymizationService.anonymize` (`backend/app/services/anonymization_service.py:118`).
- Produces:
  - `@dataclass class ScrubResult: text: str; blocked: bool; reason: str | None`
  - `async def contains_patron_name(text: str, db: AsyncSession) -> bool`
  - `async def scrub_outbound(text: str, db: AsyncSession) -> ScrubResult`
  - `async def scrub_value(value: Any, db: AsyncSession) -> Any` (walks dicts/lists, scrubs every string; used on tool results)

- [ ] **Step 1: Write the failing tests**

```python
async def test_full_name_is_blocked(db, patron_named):  # fixture creates patron Jane Smith via the normal create path so hashes are set
    r = await scrub_outbound("Jane Smith can't place a hold", db)
    assert r.blocked and r.reason == "patron_name"

@pytest.mark.parametrize("text", ["smith, jane is stuck", "JANE SMITH", "Jane Q Smith keeps getting blocked"])
async def test_name_variants_are_blocked(db, patron_named, text):
    assert (await scrub_outbound(text, db)).blocked

async def test_single_common_word_matching_a_surname_is_not_blocked(db, patron_named):
    assert not (await scrub_outbound("the smith collection has no loan rule", db)).blocked

async def test_email_and_phone_are_redacted_not_blocked(db):
    r = await scrub_outbound("notice to jane@example.org and 555-123-4567 bounced", db)
    assert not r.blocked
    assert "jane@example.org" not in r.text and "555-123-4567" not in r.text

async def test_check_error_fails_closed(db, monkeypatch):
    monkeypatch.setattr(privacy, "contains_patron_name", AsyncMock(side_effect=RuntimeError))
    assert (await scrub_outbound("hello", db)).blocked

async def test_scrub_value_walks_nested(db):
    out = await scrub_value({"errors": [{"msg": "to jane@example.org"}]}, db)
    assert "jane@example.org" not in out["errors"][0]["msg"]
```

- [ ] **Step 2: Run to verify they fail**

Run: `cd backend && pytest tests/unit/services/test_help_agent_privacy.py -v`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement**

`contains_patron_name`: tokenize to lowercase alphabetic words (split on non-letters), hash every token with `name_blind_hash` (check `hash_pii` normalization so the hash matches what is stored), query users whose `first_name_hash` and `last_name_hash` are both in the token-hash set, and return True only if for some user both hashes match tokens that sit within two positions of each other (covers "first last", "last, first", middle initial). A single surname match alone is not a hit. `scrub_outbound`: run `contains_patron_name` inside try/except (any exception → blocked, reason `check_failed`); if blocked return without calling the model; else run `AnonymizationService().anonymize` and return its text.

- [ ] **Step 4: Run tests**

Run: `cd backend && pytest tests/unit/services/test_help_agent_privacy.py -v`
Expected: 8 passed.

- [ ] **Step 5: Commit**

```bash
git add backend/app/services/help_agent/privacy.py backend/tests/unit/services/test_help_agent_privacy.py
git commit -m "feat(help-agent): block patron names and redact contact details outbound"
```

### Task 3: Read-only library tools and patron refs

**Files:**
- Create: `backend/app/services/help_agent/tools.py`
- Test: `backend/tests/unit/services/test_help_agent_tools.py`

**Interfaces:**
- Consumes: `FailedNotificationRecord` (`backend/app/models/notification_failure.py:35`), `settings.resend_api_key`, `CirculationPolicy`, `check_patron_suspension_status` (`services/suspension_service.py:41`), `get_hold_limit`, `check_card_expiration`, `check_fine_block` (`core/authorization.py`), `HelpAgentPatronRef`.
- Produces:
  - `@dataclass class ToolContext: db: AsyncSession; staff: User; conversation_id: str`
  - `async def mint_patron_ref(ctx: ToolContext, patron_user_id: int) -> str`
  - `TOOL_HANDLERS: dict[str, Callable[[dict, ToolContext], Awaitable[Any]]]` with keys `get_notice_health`, `list_loan_rules`, `check_hold_eligibility` (Task 4 adds `propose_loan_rule_change`)
  - `async def run_tool(name: str, input: dict, ctx: ToolContext) -> tuple[Any, bool]` returns `(content, is_error)`; unknown name → `({"error": "unknown_tool"}, True)`; handler exception → `({"error": "tool_failed"}, True)` and the exception is logged.

- [ ] **Step 1: Write the failing tests**

```python
async def test_notice_health_reports_config_flag_not_key(ctx, monkeypatch):
    monkeypatch.setattr(get_settings(), "resend_api_key", "re_secret")
    out, err = await run_tool("get_notice_health", {}, ctx)
    assert not err and out["email_provider_configured"] is True
    assert "re_secret" not in json.dumps(out)

async def test_notice_health_groups_failures_and_drops_recipient_hint(ctx, failed_notices):  # 3 hold_ready timeouts, recipient_hint "***@gmail.com"
    out, _ = await run_tool("get_notice_health", {}, ctx)
    row = out["failed_last_7_days"][0]
    assert (row["template_name"], row["error_type"], row["count"]) == ("hold_ready", "timeout", 3)
    assert "gmail" not in json.dumps(out)

async def test_hold_eligibility_returns_facts_without_identity(ctx, expired_patron):
    ref = await mint_patron_ref(ctx, expired_patron.id)
    out, _ = await run_tool("check_hold_eligibility", {"patron_ref": ref}, ctx)
    assert out["can_place_hold"] is False and "card_expired" in out["reasons"]
    assert expired_patron.first_name not in json.dumps(out)

async def test_patron_ref_from_another_conversation_is_rejected(ctx, other_ctx, expired_patron):
    ref = await mint_patron_ref(other_ctx, expired_patron.id)
    out, err = await run_tool("check_hold_eligibility", {"patron_ref": ref}, ctx)
    assert err and out["error"] == "unknown_patron_ref"

async def test_unknown_tool(ctx):
    assert await run_tool("drop_tables", {}, ctx) == ({"error": "unknown_tool"}, True)
```

- [ ] **Step 2: Run to verify they fail**

Run: `cd backend && pytest tests/unit/services/test_help_agent_tools.py -v`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement the three handlers, `mint_patron_ref`, and `run_tool`**

Notice health: `bool(settings.resend_api_key)`, failures from the last 7 days grouped by `(template_name, error_type)`, `last_error` = newest `error_message` passed through `scrub_value`; never select `recipient_hint` or `recipient_hash`. Hold eligibility: call the same four checks `place_hold` runs (`services/unified_circulation_service.py:247`) and map each failure to a reason code from `{"blocked_or_suspended", "hold_limit_reached", "card_expired", "fines_over_limit", "overdue_items"}`; never raise on a failed check. Refs resolve only for the same `conversation_id` and `staff_user_id`.

- [ ] **Step 4: Run tests**

Run: `cd backend && pytest tests/unit/services/test_help_agent_tools.py -v`
Expected: 5 passed.

- [ ] **Step 5: Commit**

```bash
git add backend/app/services/help_agent/tools.py backend/tests/unit/services/test_help_agent_tools.py
git commit -m "feat(help-agent): local diagnostic tools with opaque patron refs"
```

### Task 4: Proposals, apply, audit, undo

**Files:**
- Create: `backend/app/services/help_agent/proposals.py`
- Modify: `backend/app/services/help_agent/tools.py` (register `propose_loan_rule_change`)
- Modify: `backend/app/models/audit_log.py` (`AuditAction`, line 16)
- Modify: `backend/app/services/reversal/audit_strategy.py` (`REVERSIBLE_ACTIONS`, `check_can_revert` at line 36, `revert` at line 102)
- Test: `backend/tests/unit/services/test_help_agent_proposals.py`

**Interfaces:**
- Consumes: `ToolContext`, `HelpAgentProposal`, `AuditLog`.
- Produces:
  - `WRITABLE_POLICY_FIELDS: frozenset[str] = frozenset({"loan_period_days", "max_renewals", "grace_period_days", "hold_pickup_days"})`
  - `async def propose_change(ctx: ToolContext, policy_id: int, field: str, new_value: int, reason: str) -> HelpAgentProposal`
  - `async def decide_proposal(db: AsyncSession, proposal_id: str, approver: User, approve: bool, ip: str | None) -> HelpAgentProposal` raises `PermissionError` if approver isn't admin, `ValueError("already_decided")`, `ValueError("stale")`
  - `AuditAction.HELP_AGENT_POLICY_CHANGED = "help_agent_policy_changed"`; audit `details = {"policy_id", "field", "old_value", "new_value", "proposal_id"}`

- [ ] **Step 1: Write the failing tests**

```python
async def test_money_field_is_refused(ctx, policy):
    out, err = await run_tool("propose_loan_rule_change", {"policy_id": policy.id, "field": "max_fine", "new_value": 0, "reason": "x"}, ctx)
    assert err and out["error"] == "field_not_allowed"

@pytest.mark.parametrize("field,value", [("loan_period_days", 0), ("loan_period_days", 366), ("max_renewals", -1), ("max_renewals", 21)])
async def test_out_of_range_value_is_refused(ctx, policy, field, value):
    out, err = await run_tool("propose_loan_rule_change", {"policy_id": policy.id, "field": field, "new_value": value, "reason": "x"}, ctx)
    assert err and out["error"] == "value_out_of_range"

async def test_approve_applies_and_audits(db, ctx, policy, admin):
    p = await propose_change(ctx, policy.id, "loan_period_days", 21, "staff asked")
    p = await decide_proposal(db, p.id, admin, True, None)
    await db.refresh(policy)
    assert policy.loan_period_days == 21 and p.status == "applied" and p.audit_log_id

async def test_non_admin_cannot_approve(db, ctx, policy, staff):
    p = await propose_change(ctx, policy.id, "loan_period_days", 21, "x")
    with pytest.raises(PermissionError):
        await decide_proposal(db, p.id, staff, True, None)

async def test_second_decision_rejected(db, ctx, policy, admin): ...  # ValueError("already_decided")

async def test_stale_when_policy_changed_since_proposal(db, ctx, policy, admin):
    p = await propose_change(ctx, policy.id, "loan_period_days", 21, "x")
    policy.loan_period_days = 7; await db.commit()
    with pytest.raises(ValueError, match="stale"):
        await decide_proposal(db, p.id, admin, True, None)

async def test_audit_entry_reverts(db, ctx, policy, admin):
    old = policy.loan_period_days
    p = await decide_proposal(db, (await propose_change(ctx, policy.id, "loan_period_days", 21, "x")).id, admin, True, None)
    assert (await UnifiedReversalService(db).check_can_revert(p.audit_log_id)).can_revert
    await UnifiedReversalService(db).revert(p.audit_log_id, admin, "undo")  # match revert()'s real signature
    await db.refresh(policy)
    assert policy.loan_period_days == old
```

- [ ] **Step 2: Run to verify they fail**

Run: `cd backend && pytest tests/unit/services/test_help_agent_proposals.py -v`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement proposals, the tool handler, the audit action, and its revert branch**

Ranges: day fields 1..365, `max_renewals` 0..20. `old_value` is captured at proposal time; apply refuses if the current value differs (`stale`). Admin check reuses whatever `require_admin` checks (`api/v1/dependencies.py:66`) as a plain function. Revert sets the field back to `old_value` only if it still equals `new_value`, else reports not revertible.

- [ ] **Step 4: Run tests plus the existing reversal tests**

Run: `cd backend && pytest tests/unit/services/test_help_agent_proposals.py tests -k "revers" -v`
Expected: new tests pass; existing reversal tests unchanged.

- [ ] **Step 5: Commit**

```bash
git add backend/app/services/help_agent backend/app/models/audit_log.py backend/app/services/reversal/audit_strategy.py backend/tests/unit/services/test_help_agent_proposals.py
git commit -m "feat(help-agent): staff-approved loan rule changes with audit and undo"
```

### Task 5: Hub client and turn loop

**Files:**
- Create: `backend/app/services/help_agent/hub_client.py`, `backend/app/services/help_agent/orchestrator.py`
- Test: `backend/tests/unit/services/test_help_agent_orchestrator.py`

**Interfaces:**
- Consumes: `run_tool`, `scrub_outbound`, `scrub_value`, settings.
- Produces:
  - `class HubUnavailable(Exception)`; `class HubClient: def __init__(self, settings, transport: httpx.AsyncBaseTransport | None = None)`; `async def post_turn(self, body: dict) -> dict`; `async def open_ticket(self, body: dict) -> dict`; `async def status(self) -> dict`. Timeouts, connection errors and 5xx raise `HubUnavailable`.
  - `@dataclass class TurnOutcome: conversation_id: str | None; status: str; text: str | None; proposals: list[dict]; ticket_public_id: str | None; blocked_reason: str | None`
  - `async def run_turn(db, staff: User, conversation_id: str | None, *, message: str | None = None, event: dict | None = None, hub: HubClient | None = None) -> TurnOutcome`
  - `MAX_TOOL_ROUNDS = 8`

- [ ] **Step 1: Write the failing tests** (hub faked with `httpx.MockTransport`)

```python
async def test_blocked_message_never_reaches_hub(db, staff, patron_named):
    calls = []
    hub = HubClient(settings, transport=httpx.MockTransport(lambda r: calls.append(r) or httpx.Response(200, json={})))
    out = await run_turn(db, staff, None, message="Jane Smith can't log in", hub=hub)
    assert out.status == "blocked" and out.blocked_reason == "patron_name" and calls == []

async def test_tool_calls_run_locally_and_results_go_back(db, staff, fake_hub_tool_then_reply):
    out = await run_turn(db, staff, None, message="notices aren't sending", hub=fake_hub_tool_then_reply.client)
    assert out.status == "reply"
    sent = fake_hub_tool_then_reply.requests[1]
    assert sent["tool_results"][0]["tool_use_id"] == "tu_1"

async def test_proposal_surfaces_to_ui(db, staff, policy, fake_hub_proposes): ...  # out.proposals[0]["field"] == "loan_period_days"

async def test_hub_timeout_gives_plain_status(db, staff):
    hub = HubClient(settings, transport=httpx.MockTransport(lambda r: (_ for _ in ()).throw(httpx.ConnectTimeout("t"))))
    out = await run_turn(db, staff, None, message="help", hub=hub)
    assert out.status == "hub_unavailable"

async def test_tool_loop_stops_after_max_rounds(db, staff, fake_hub_always_tools):
    out = await run_turn(db, staff, None, message="x", hub=fake_hub_always_tools.client)
    assert out.status == "hub_unavailable" and len(fake_hub_always_tools.requests) == MAX_TOOL_ROUNDS + 1
```

- [ ] **Step 2: Run to verify they fail**

Run: `cd backend && pytest tests/unit/services/test_help_agent_orchestrator.py -v`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement**

`run_turn` scrubs `message` first (blocked → return without any HTTP call), sends it, then while `status == "tool_calls"` runs each call with `run_tool`, passes each result through `scrub_value`, and posts all results in one request. `staff` fields come from the `User` (decrypted name, email, role); they go to the hub, which strips them before the model. Proposals created during the loop are returned in `proposals` as `{"proposal_id", "policy_id", "field", "old_value", "new_value", "reason"}`.

- [ ] **Step 4: Run tests**

Run: `cd backend && pytest tests/unit/services/test_help_agent_orchestrator.py -v`
Expected: 5 passed.

- [ ] **Step 5: Commit**

```bash
git add backend/app/services/help_agent/hub_client.py backend/app/services/help_agent/orchestrator.py backend/tests/unit/services/test_help_agent_orchestrator.py
git commit -m "feat(help-agent): hub client and local tool loop"
```

### Task 6: API router

**Files:**
- Create: `backend/app/api/v1/help_agent.py`
- Modify: `backend/app/api/v1/registry.py` (beside `support` at line 1053)
- Test: `backend/tests/api/test_help_agent_api.py`

**Interfaces:**
- Consumes: Tasks 1-5.
- Produces (prefix `/api/v1/help-agent`, all `require_staff` unless noted):
  - `GET /state` → `{"state": HelpAgentState, "is_admin": bool, "support_email": str}` (works in every state)
  - `POST /acknowledge` (`require_admin`) → sets `help_agent_notice_acknowledged_at`
  - `POST /turn` `{"conversation_id": str|null, "message": str}` → `TurnOutcome` as JSON; 404 unless state is `ON`
  - `POST /resolved` `{"conversation_id": str}` → sends `event: resolved`
  - `POST /patron-ref` `{"conversation_id": str, "patron_user_id": int}` → `{"patron_ref": str}`
  - `POST /proposals/{proposal_id}/decide` (`require_admin`) `{"approve": bool}` → applies via `decide_proposal`, then forwards `event: proposal_decided` through `run_turn` and returns that `TurnOutcome`; 409 on `already_decided` or `stale`
  - `POST /human` `{"conversation_id": str|null, "summary": str, "description": str}` → `{"public_id": str}`, or 503 `{"support_email": ...}` when the hub is down. `summary` and `description` go through `scrub_outbound`.
  - `GET /usage` → hub `/v1/status` passthrough

- [ ] **Step 1: Write the failing tests**

```python
async def test_turn_404_when_admin_turned_it_off(client, staff_headers, help_agent_on, org_features):
    org_features.help_agent_enabled = False
    r = await client.post("/api/v1/help-agent/turn", json={"conversation_id": None, "message": "hi"}, headers=staff_headers)
    assert r.status_code == 404

async def test_turn_404_before_notice_acknowledged(client, staff_headers, hub_configured): ...

async def test_non_admin_cannot_decide(client, staff_headers, pending_proposal):
    r = await client.post(f"/api/v1/help-agent/proposals/{pending_proposal.id}/decide", json={"approve": True}, headers=staff_headers)
    assert r.status_code == 403

async def test_decide_twice_is_409(client, admin_headers, pending_proposal, fake_hub): ...

async def test_human_returns_support_email_when_hub_down(client, staff_headers, help_agent_on, hub_down):
    r = await client.post("/api/v1/help-agent/human", json={"conversation_id": None, "summary": "s", "description": "d"}, headers=staff_headers)
    assert r.status_code == 503 and r.json()["support_email"]

async def test_patrons_cannot_reach_any_route(client, patron_headers): ...  # every route 403
```

- [ ] **Step 2: Run to verify they fail**

Run: `cd backend && pytest tests/api/test_help_agent_api.py -v`
Expected: FAIL, 404 on every route (router not registered).

- [ ] **Step 3: Implement the router and register it** with no `_ai_deps`: this feature has its own state gate and must not depend on the patron AI-tools flag.

- [ ] **Step 4: Run tests**

Run: `cd backend && pytest tests/api/test_help_agent_api.py -v`
Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add backend/app/api/v1/help_agent.py backend/app/api/v1/registry.py backend/tests/api/test_help_agent_api.py
git commit -m "feat(help-agent): staff API routes"
```

### Task 7: Staff "Get help" page, notice, and admin switch

**Files:**
- Create: `frontend/src/api/help-agent-api.ts`, `frontend/src/pages/staff/StaffHelpAgentPage.tsx`
- Modify: `frontend/src/routes/StaffRoutes.tsx` (route `help`, next to `support/triage` at line 371, no `RequireFeature` wrapper), `frontend/src/components/navigation/hubRegistry.ts` (entry next to "AI Settings" at line 240), `frontend/src/components/admin/library-config/featureGroups.ts` (toggle `help_agent_enabled`), `frontend/src/i18n/translations/en.json`, `es.json`
- Test: `frontend/src/pages/staff/__tests__/StaffHelpAgentPage.test.tsx`

**Interfaces:**
- Consumes: Task 6 routes. Use `fetchApi` from `@/lib/api-client` as `api/library-agents-api.ts` does.
- Produces: route `/staff/help`, nav label "Get help".

UI behavior (copy in plain words; i18n keys for all strings):
- `NEEDS_NOTICE` + admin: notice card. Text: "Get help sends your staff's help chats to Luminary Nerds support so an assistant can answer them. It never sends patron records. Patron names are blocked before anything leaves this server." Buttons "Turn on" (acknowledge) and "Not now".
- `NEEDS_NOTICE` + non-admin, `OFF_BY_ADMIN`: "An admin needs to turn on Get help." plus the support email.
- `OFF_NO_HUB`: page not linked in nav; direct visit shows "Get help isn't set up on this library's server."
- `ON`: chat transcript (`role="log"`, `aria-live="polite"`), message box, "Talk to a human" button always visible, "That fixed it" after any reply, "Ask about a patron" opens the existing patron picker and calls `/patron-ref` (the picked name shows only in this browser). Proposal card shows field, old → new value, reason, and "Yes, change it" / "No" (Yes hidden for non-admins with "An admin can approve this"). Applied changes show "Undo" linking to the audit reversal page. `blocked` status shows: "That message names a patron, so it wasn't sent. Describe the problem without the name, or use Ask about a patron." `hub_unavailable` shows: "The help service isn't reachable right now." plus support email. `cap_reached` shows: "This month's help chats are used up. Talk to a human still works."

- [ ] **Step 1: Write the failing tests** (mock `fetchApi`)

```tsx
it('shows the notice with Turn on for admins when state is NEEDS_NOTICE', ...)
it('tells non-admins an admin must turn it on', ...)
it('shows the blocked-name message and keeps the typed text in the box', ...)
it('hides Yes on proposals for non-admins', ...)
it('keeps Talk to a human visible when the cap is reached', ...)
it('announces new replies in a polite live region', ...)  // getByRole('log')
```

- [ ] **Step 2: Run to verify they fail**

Run: `cd frontend && npx vitest run src/pages/staff/__tests__/StaffHelpAgentPage.test.tsx`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement the API client, page, route, nav entry, toggle, and translations**

- [ ] **Step 4: Run tests, typecheck, a11y**

Run: `cd frontend && npx vitest run src/pages/staff/__tests__/StaffHelpAgentPage.test.tsx && npm run typecheck`
Expected: 6 passed, no type errors. Then run the a11y-checker skill against `/staff/help` in each state (axe clean, keyboard-only pass through notice, chat, proposal Yes/No, Talk to a human).

- [ ] **Step 5: Commit**

```bash
git add frontend/src
git commit -m "feat(help-agent): staff Get help page, notice and admin switch"
```

### Task 8: Reword the privacy promises

**Files:**
- Modify: `docs/l30-architecture-brief.md:50`, `:56`, `:58`
- Modify: `SELF_HOSTING.md` (env var section: document `HELP_AGENT_HUB_URL`, `HELP_AGENT_HUB_CREDENTIAL`, `HELP_AGENT_SUPPORT_EMAIL`, and that leaving them empty keeps the feature off)

New text, in substance (spec decision 3):
- Line 50: patron data stays on the library's instance; the one exception is the optional staff help service, which receives staff help chats and tickets, never patron records.
- Line 56: patron-facing AI runs locally on Ollama and no patron query goes to a third-party AI provider; staff tech-support chats go to Anthropic through Luminary Nerds' support service, with patron names blocked and contact details removed on the library's server first.
- Line 58: replace the removed support agent's description with the new flow (local tools, patron refs, staff-approved settings changes, audit + undo, admin off switch).

- [ ] **Step 1: Edit the three passages and SELF_HOSTING.md**
- [ ] **Step 2: Verify nothing still claims the old promise**

Run: `rg -n "No patron query is sent|no central L30 cloud|ticket_generator" docs SELF_HOSTING.md README.md`
Expected: no stale hits (the first phrase may remain only in its new, patron-only sentence).

- [ ] **Step 3: Commit**

```bash
git add docs/l30-architecture-brief.md SELF_HOSTING.md
git commit -m "docs: reword privacy promises for the staff help service"
```
