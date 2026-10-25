# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
import asyncio
import json
import time
import uuid

import httpx
import pytest
from sqlalchemy import func, select

from app.core.config import get_settings
from app.models.circulation_policy import CirculationPolicy
from app.models.help_agent import HelpAgentProposal
from app.models.multi_branch import LibrarySystem
from app.models.user import User, UserRole
from app.services.help_agent.hub_client import HubClient, HubUnavailable
from app.services.help_agent.orchestrator import MAX_CALLS_PER_ROUND, MAX_TOOL_ROUNDS, run_turn


@pytest.fixture
def settings(monkeypatch):
    s = get_settings()
    monkeypatch.setattr(s, "help_agent_hub_url", "https://hub.example.test")
    monkeypatch.setattr(s, "help_agent_hub_credential", "test-credential")
    return s


@pytest.fixture
def staff(test_staff):
    return test_staff


@pytest.fixture
async def patron_named(db):
    user = User(
        email=f"patron-{uuid.uuid4().hex}@example.org",
        first_name="Jane",
        last_name="Smith",
        role=UserRole.PATRON,
        is_active=True,
    )
    db.add(user)
    await db.commit()
    return user


@pytest.fixture
async def policy(db):
    system = LibrarySystem(code=f"ORCH{uuid.uuid4().hex[:6]}", name="Orch System")
    db.add(system)
    await db.flush()
    row = CirculationPolicy(
        library_system_id=system.id,
        role=UserRole.PATRON,
        item_type=None,
        loan_period_days=14,
        max_renewals=2,
        grace_period_days=1,
        hold_pickup_days=7,
        overdue_fine_per_day=0,
        max_fine=5,
    )
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return row


class FakeHub:
    """Scripted hub. `script` is a list of responses (dict, or httpx.Response);
    the last one repeats. Requests are recorded as parsed JSON bodies."""

    def __init__(self, settings, script):
        self.script = script
        self.requests: list[dict] = []
        self.headers: list[httpx.Headers] = []
        self.client = HubClient(settings, transport=httpx.MockTransport(self._handle))

    def _handle(self, request: httpx.Request) -> httpx.Response:
        self.requests.append(json.loads(request.content))
        self.headers.append(request.headers)
        item = self.script[min(len(self.requests) - 1, len(self.script) - 1)]
        return item if isinstance(item, httpx.Response) else httpx.Response(200, json=item)


def _tools(*calls):
    return {
        "conversation_id": "conv-hub-1",
        "status": "tool_calls",
        "text": None,
        "tool_calls": [{"id": i, "name": n, "input": inp} for i, n, inp in calls],
    }


REPLY = {"conversation_id": "conv-hub-1", "status": "reply", "text": "All sorted."}


async def test_blocked_message_never_reaches_hub(db, staff, patron_named, settings):
    hub = FakeHub(settings, [{}])
    out = await run_turn(db, staff, None, message="Jane Smith can't log in", hub=hub.client)
    assert out.status == "blocked" and out.blocked_reason == "patron_name"
    assert hub.requests == []


async def test_tool_calls_run_locally_and_results_go_back(db, staff, settings):
    hub = FakeHub(settings, [_tools(("tu_1", "list_loan_rules", {})), REPLY])
    out = await run_turn(db, staff, None, message="notices aren't sending", hub=hub.client)
    assert out.status == "reply" and out.text == "All sorted."
    assert out.conversation_id == "conv-hub-1"
    first, second = hub.requests
    assert first["conversation_id"] is None and first["message"] == "notices aren't sending"
    assert "tool_results" not in first and "event" not in first
    assert second["tool_results"][0]["tool_use_id"] == "tu_1"
    assert second["tool_results"][0]["is_error"] is False
    assert "message" not in second
    # follow-up reuses the hub's conversation id
    assert second["conversation_id"] == "conv-hub-1"


async def test_request_carries_bearer_staff_and_version(db, staff, settings):
    hub = FakeHub(settings, [REPLY])
    await run_turn(db, staff, None, message="hi", hub=hub.client)
    assert hub.headers[0]["authorization"] == "Bearer test-credential"
    body = hub.requests[0]
    assert body["staff"] == {"name": staff.full_name, "email": staff.email, "role": "staff"}
    assert body["l30_version"] == settings.l30_version


async def test_unknown_tool_goes_back_as_error(db, staff, settings):
    hub = FakeHub(settings, [_tools(("tu_9", "nope", {})), REPLY])
    await run_turn(db, staff, None, message="x", hub=hub.client)
    res = hub.requests[1]["tool_results"][0]
    assert res["is_error"] is True and res["content"] == {"error": "unknown_tool"}


async def test_tool_results_are_scrubbed_before_sending(db, staff, settings, monkeypatch):
    from app.services.help_agent import orchestrator

    async def fake_run_tool(name, input, ctx):
        return {"note": "call 801-555-0100 or jane@example.com"}, False

    monkeypatch.setattr(orchestrator, "run_tool", fake_run_tool)
    hub = FakeHub(settings, [_tools(("tu_1", "list_loan_rules", {})), REPLY])
    await run_turn(db, staff, None, message="x", hub=hub.client)
    sent = json.dumps(hub.requests[1]["tool_results"])
    assert "jane@example.com" not in sent and "801-555-0100" not in sent


async def test_proposal_surfaces_to_ui(db, staff, policy, settings):
    hub = FakeHub(
        settings,
        [
            _tools(
                (
                    "tu_1",
                    "propose_loan_rule_change",
                    {
                        "policy_id": policy.id,
                        "field": "loan_period_days",
                        "new_value": 21,
                        "reason": "Staff asked for three weeks",
                    },
                )
            ),
            REPLY,
        ],
    )
    out = await run_turn(db, staff, None, message="make loans 21 days", hub=hub.client)
    assert out.status == "reply"
    (p,) = out.proposals
    assert p["field"] == "loan_period_days" and p["old_value"] == 14 and p["new_value"] == 21
    assert p["policy_id"] == policy.id and p["reason"] == "Staff asked for three weeks"
    assert set(p) == {"proposal_id", "policy_id", "field", "old_value", "new_value", "reason"}


async def test_hub_timeout_gives_plain_status(db, staff, settings):
    def boom(request):
        raise httpx.ConnectTimeout("t")

    hub = HubClient(settings, transport=httpx.MockTransport(boom))
    out = await run_turn(db, staff, None, message="help", hub=hub)
    assert out.status == "hub_unavailable"


async def test_tool_loop_stops_after_max_rounds(db, staff, settings):
    hub = FakeHub(settings, [_tools(("tu_1", "list_loan_rules", {}))])
    out = await run_turn(db, staff, None, message="x", hub=hub.client)
    assert out.status == "hub_unavailable"
    assert len(hub.requests) == MAX_TOOL_ROUNDS + 1


async def test_cap_reached_passes_through(db, staff, settings):
    hub = FakeHub(
        settings, [{"conversation_id": "c1", "status": "cap_reached", "text": "Monthly cap hit."}]
    )
    out = await run_turn(db, staff, None, message="x", hub=hub.client)
    assert out.status == "cap_reached" and out.text == "Monthly cap hit."


async def test_ticket_opened_returns_public_id(db, staff, settings):
    hub = FakeHub(
        settings,
        [{"conversation_id": "c1", "status": "ticket_opened", "ticket": {"public_id": "T-42"}}],
    )
    out = await run_turn(db, staff, None, message="x", hub=hub.client)
    assert out.status == "ticket_opened" and out.ticket_public_id == "T-42"


@pytest.mark.parametrize("code", [401, 403, 409, 500, 503])
async def test_non_2xx_is_hub_unavailable(db, staff, settings, code):
    hub = FakeHub(settings, [httpx.Response(code, json={"detail": "no"})])
    out = await run_turn(db, staff, None, message="x", hub=hub.client)
    assert out.status == "hub_unavailable"


@pytest.mark.parametrize(
    "bad",
    [
        httpx.Response(200, content=b"<html>not json"),
        httpx.Response(200, json={"status": "reply"}),
        httpx.Response(200, json={"conversation_id": "c1"}),
    ],
)
async def test_malformed_response_is_hub_unavailable(db, staff, settings, bad):
    hub = FakeHub(settings, [bad])
    out = await run_turn(db, staff, None, message="x", hub=hub.client)
    assert out.status == "hub_unavailable"


async def test_event_is_sent_instead_of_message_and_strings_scrubbed(db, staff, settings):
    hub = FakeHub(settings, [REPLY])
    event = {
        "type": "proposal_decided",
        "proposal_id": "p1",
        "approved": True,
        "applied": False,
        "error": "failed for jane@example.com",
    }
    out = await run_turn(db, staff, "conv-hub-1", event=event, hub=hub.client)
    assert out.status == "reply"
    body = hub.requests[0]
    assert "message" not in body and "tool_results" not in body
    assert body["conversation_id"] == "conv-hub-1"
    assert body["event"]["proposal_id"] == "p1" and body["event"]["approved"] is True
    assert "jane@example.com" not in json.dumps(body["event"])


async def test_proposal_persists_when_hub_dies_mid_loop(db, staff, policy, settings):
    propose = _tools(
        (
            "tu_1",
            "propose_loan_rule_change",
            {
                "policy_id": policy.id,
                "field": "max_renewals",
                "new_value": 3,
                "reason": "Staff asked",
            },
        )
    )
    hub = FakeHub(settings, [propose, httpx.Response(503)])
    out = await run_turn(db, staff, None, message="x", hub=hub.client)
    assert out.status == "hub_unavailable"
    await db.rollback()  # anything uncommitted would vanish here
    count = (
        await db.execute(
            select(func.count())
            .select_from(HelpAgentProposal)
            .where(HelpAgentProposal.conversation_id == "conv-hub-1")
        )
    ).scalar_one()
    assert count == 1


async def test_client_raises_hub_unavailable_directly(settings):
    client = HubClient(settings, transport=httpx.MockTransport(lambda r: httpx.Response(502)))
    with pytest.raises(HubUnavailable):
        await client.status()


def _propose_call(policy, call_id="tu_1"):
    return (
        call_id,
        "propose_loan_rule_change",
        {"policy_id": policy.id, "field": "max_renewals", "new_value": 3, "reason": "Staff asked"},
    )


_GOOD_ID = {"id": "tu_2", "name": "list_loan_rules", "input": {}}


@pytest.mark.parametrize(
    "bad",
    [
        {"tool_calls": "list_loan_rules"},
        {"tool_calls": ["list_loan_rules"]},
        {"tool_calls": [{"id": 1, "name": "x", "input": {}}]},
        {"tool_calls": [{"id": "a", "name": None, "input": {}}]},
        {"tool_calls": [{"id": "a", "name": "x", "input": "nope"}]},
        {"tool_calls": [_GOOD_ID, 5]},
        {"status": ["reply"]},
        {"status": {"a": 1}},
        {"conversation_id": 7},
        {"conversation_id": ["c"]},
        {"text": {"a": 1}},
        {"status": "reply", "ticket": "T-1"},
        {"status": "ticket_opened", "ticket": ["T-1"]},
    ],
)
async def test_wrong_shape_2xx_is_hub_unavailable_and_keeps_earlier_proposals(
    db, staff, policy, settings, bad
):
    propose = _tools(_propose_call(policy))
    second = {**_tools(("tu_9", "list_loan_rules", {})), **bad}
    hub = FakeHub(settings, [propose, second])
    out = await run_turn(db, staff, None, message="x", hub=hub.client)
    assert out.status == "hub_unavailable"
    await db.rollback()
    count = (
        await db.execute(
            select(func.count())
            .select_from(HelpAgentProposal)
            .where(HelpAgentProposal.conversation_id == "conv-hub-1")
        )
    ).scalar_one()
    assert count == 1


async def test_calls_past_the_per_round_cap_are_not_run(db, staff, policy, settings):
    n = MAX_CALLS_PER_ROUND + 3
    calls = [_propose_call(policy, f"tu_{i}") for i in range(n)]
    hub = FakeHub(settings, [_tools(*calls), REPLY])
    out = await run_turn(db, staff, None, message="x", hub=hub.client)
    assert out.status == "reply"
    results = hub.requests[1]["tool_results"]
    assert [r["tool_use_id"] for r in results] == [f"tu_{i}" for i in range(n)]
    assert all(not r["is_error"] for r in results[:MAX_CALLS_PER_ROUND])
    for r in results[MAX_CALLS_PER_ROUND:]:
        assert r["is_error"] is True and r["content"] == {"error": "too_many_calls"}
    assert len(out.proposals) == MAX_CALLS_PER_ROUND


async def test_tool_results_never_use_ner_but_staff_message_does(db, staff, settings, monkeypatch):
    from app.services.help_agent import privacy

    calls: list[str] = []

    async def fake_anonymize(self, text):
        calls.append(text)
        return type("R", (), {"cleaned_text": text})()

    monkeypatch.setattr(privacy.AnonymizationService, "anonymize", fake_anonymize)
    hub = FakeHub(settings, [_tools(("tu_1", "list_loan_rules", {})), REPLY])
    await run_turn(db, staff, None, message="how do loan rules work", hub=hub.client)
    assert calls == ["how do loan rules work"]


async def test_turn_deadline_shrinks_timeout_then_stops(db, staff, settings):
    from app.services.help_agent import orchestrator

    timeouts: list[float] = []

    def handle(request):
        timeouts.append(request.extensions["timeout"]["read"])
        return httpx.Response(200, json=_tools(("tu_1", "list_loan_rules", {})))

    hub = HubClient(settings, transport=httpx.MockTransport(handle))
    now = [1000.0]

    def clock():
        value = now[0]
        now[0] += 15.0  # every clock read costs 15 simulated seconds
        return value

    out = await run_turn(db, staff, None, message="x", hub=hub, clock=clock)
    assert out.status == "hub_unavailable"
    assert 1 <= len(timeouts) < MAX_TOOL_ROUNDS + 1
    assert all(t <= orchestrator.TURN_DEADLINE_SECONDS for t in timeouts)
    assert min(timeouts) < 20.0  # a late request got a shrunken timeout
    assert orchestrator.TURN_DEADLINE_SECONDS == 45


async def test_turn_deadline_caps_a_slow_hub_request(db, staff, settings, monkeypatch):
    from app.services.help_agent import orchestrator

    monkeypatch.setattr(orchestrator, "TURN_DEADLINE_SECONDS", 0.2)

    async def handle(request):
        await asyncio.sleep(5)
        return httpx.Response(200, json=REPLY)

    hub = HubClient(settings, transport=httpx.MockTransport(handle))
    started = time.monotonic()
    out = await run_turn(db, staff, None, message="x", hub=hub)
    assert out.status == "hub_unavailable"
    assert time.monotonic() - started < 2


async def test_cap_reached_on_a_new_conversation_has_no_id(db, staff, settings):
    hub = FakeHub(settings, [{"conversation_id": None, "status": "cap_reached", "text": "Monthly cap hit."}])
    out = await run_turn(db, staff, None, message="x", hub=hub.client)
    assert out.status == "cap_reached" and out.conversation_id is None
