# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""API tests for the staff "Get help" routes (/api/v1/help-agent)."""

import json
from datetime import datetime, timezone

import httpx
import pytest

from app.api.v1.auth import get_current_user
from app.api.v1.help_agent import get_hub_client
from app.core.config import get_settings
from app.core.security import hash_password
from app.main import app
from app.models.circulation_policy import CirculationPolicy
from app.models.help_agent import HelpAgentPatronRef
from app.models.multi_branch import LibrarySystem
from app.models.user import User, UserRole
from app.services.help_agent.hub_client import HubClient
from app.services.help_agent.proposals import propose_change
from app.services.help_agent.tools import ToolContext
from app.services.organization_features_service import OrganizationFeaturesService
from sqlalchemy import select

BASE = "/api/v1/help-agent"
SUPPORT_EMAIL = "help@l30.example.test"


@pytest.fixture
def hub_configured(monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "help_agent_hub_url", "https://hub.example.test")
    monkeypatch.setattr(settings, "help_agent_hub_credential", "test-credential")
    monkeypatch.setattr(settings, "help_agent_support_email", SUPPORT_EMAIL)


@pytest.fixture
async def org_features(db):
    features = await OrganizationFeaturesService.get_or_create_features(db)
    features.help_agent_enabled = True
    features.help_agent_notice_acknowledged_at = None
    await db.commit()
    return features


@pytest.fixture
async def help_agent_on(db, hub_configured, org_features):
    org_features.help_agent_notice_acknowledged_at = datetime.now(timezone.utc)
    await db.commit()
    return org_features


class FakeHub:
    """Records every request the router sends to the hub."""

    def __init__(self):
        self.requests: list[httpx.Request] = []
        self.responses: dict[str, httpx.Response | None] = {}
        self.down = False

    def handler(self, request: httpx.Request) -> httpx.Response:
        self.requests.append(request)
        if self.down:
            raise httpx.ConnectError("hub down")
        path = request.url.path
        if path in self.responses:
            return self.responses[path]
        if path == "/v1/turns":
            return httpx.Response(
                200, json={"conversation_id": "conv-1", "status": "reply", "text": "ok"}
            )
        if path == "/v1/tickets":
            return httpx.Response(200, json={"public_id": "TCK-1"})
        if path == "/v1/status":
            return httpx.Response(
                200, json={"tier": "free", "monthly_cap": 50, "used_this_month": 3}
            )
        return httpx.Response(404)

    def bodies(self, path: str) -> list[dict]:
        return [json.loads(r.content) for r in self.requests if r.url.path == path]


@pytest.fixture
def fake_hub(hub_configured):
    hub = FakeHub()
    app.dependency_overrides[get_hub_client] = lambda: HubClient(
        get_settings(), transport=httpx.MockTransport(hub.handler)
    )
    yield hub
    app.dependency_overrides.pop(get_hub_client, None)


@pytest.fixture
def hub_down(fake_hub):
    fake_hub.down = True
    return fake_hub


@pytest.fixture
def as_user(client):
    def _as(user):
        app.dependency_overrides[get_current_user] = lambda: user
        return client

    yield _as
    app.dependency_overrides.pop(get_current_user, None)


@pytest.fixture
async def policy(db):
    system = LibrarySystem(code="HELPAPI", name="Help API Test System")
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


@pytest.fixture
async def pending_proposal(db, test_staff, policy):
    ctx = ToolContext(db=db, staff=test_staff, conversation_id="conv-1")
    proposal = await propose_change(ctx, policy.id, "loan_period_days", 21, "staff asked")
    await db.commit()
    return proposal


@pytest.fixture
async def named_patron(db):
    user = User(
        email="jane.smith@example.test",
        password_hash=hash_password("PatronPwd123!"),
        first_name="Jane",
        last_name="Smith",
        role=UserRole.PATRON,
        is_active=True,
        email_verified=True,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


# ---------------------------------------------------------------- state


async def test_state_no_hub(as_user, test_staff, monkeypatch):
    monkeypatch.setattr(get_settings(), "help_agent_hub_url", "")
    monkeypatch.setattr(get_settings(), "help_agent_support_email", SUPPORT_EMAIL)
    r = await as_user(test_staff).get(f"{BASE}/state")
    assert r.status_code == 200
    assert r.json() == {"state": "off_no_hub", "is_admin": False, "support_email": SUPPORT_EMAIL}


async def test_state_needs_notice_and_admin_flag(as_user, test_admin, org_features, hub_configured):
    r = await as_user(test_admin).get(f"{BASE}/state")
    assert r.json()["state"] == "needs_notice" and r.json()["is_admin"] is True


async def test_state_off_by_admin(as_user, test_staff, db, help_agent_on):
    help_agent_on.help_agent_enabled = False
    await db.commit()
    r = await as_user(test_staff).get(f"{BASE}/state")
    assert r.json()["state"] == "off_by_admin"


async def test_state_on(as_user, test_staff, help_agent_on):
    r = await as_user(test_staff).get(f"{BASE}/state")
    assert r.json()["state"] == "on"


# ------------------------------------------------------------- acknowledge


async def test_acknowledge_activates_and_is_idempotent(
    as_user, test_admin, db, org_features, hub_configured
):
    c = as_user(test_admin)
    assert (await c.post(f"{BASE}/acknowledge")).json() == {"state": "on"}
    await db.refresh(org_features)
    first = org_features.help_agent_notice_acknowledged_at
    assert first is not None
    assert (await c.post(f"{BASE}/acknowledge")).status_code == 200
    await db.refresh(org_features)
    assert org_features.help_agent_notice_acknowledged_at == first


async def test_acknowledge_requires_admin(as_user, test_staff, org_features, hub_configured):
    assert (await as_user(test_staff).post(f"{BASE}/acknowledge")).status_code == 403


async def test_acknowledge_404_without_hub(as_user, test_admin, org_features, monkeypatch):
    monkeypatch.setattr(get_settings(), "help_agent_hub_url", "")
    assert (await as_user(test_admin).post(f"{BASE}/acknowledge")).status_code == 404


# ------------------------------------------------------------------ gate

TURN = {"conversation_id": None, "message": "hi"}


async def test_turn_404_when_admin_turned_it_off(as_user, test_staff, db, help_agent_on, fake_hub):
    help_agent_on.help_agent_enabled = False
    await db.commit()
    r = await as_user(test_staff).post(f"{BASE}/turn", json=TURN)
    assert r.status_code == 404
    assert fake_hub.requests == []


async def test_turn_404_before_notice_acknowledged(as_user, test_staff, org_features, fake_hub):
    r = await as_user(test_staff).post(f"{BASE}/turn", json=TURN)
    assert r.status_code == 404
    assert fake_hub.requests == []


async def test_turn_404_without_hub(as_user, test_staff, org_features, monkeypatch):
    monkeypatch.setattr(get_settings(), "help_agent_hub_url", "")
    assert (await as_user(test_staff).post(f"{BASE}/turn", json=TURN)).status_code == 404


async def test_off_agent_never_reaches_the_hub_on_any_route(
    as_user, test_admin, org_features, fake_hub, pending_proposal
):
    c = as_user(test_admin)
    calls = [
        ("post", f"{BASE}/turn", TURN),
        ("post", f"{BASE}/resolved", {"conversation_id": "c"}),
        ("post", f"{BASE}/patron-ref", {"conversation_id": "c", "patron_user_id": 1}),
        ("post", f"{BASE}/proposals/{pending_proposal.id}/decide", {"approve": True}),
        ("post", f"{BASE}/human", {"conversation_id": None, "summary": "s", "description": "d"}),
        ("get", f"{BASE}/usage", None),
        ("get", f"{BASE}/proposals", None),
    ]
    for method, url, body in calls:
        r = await (c.get(url) if method == "get" else c.post(url, json=body))
        assert r.status_code == 404, url
    assert fake_hub.requests == []


# ------------------------------------------------------------------ turn


async def test_turn_returns_outcome(as_user, test_staff, help_agent_on, fake_hub):
    r = await as_user(test_staff).post(f"{BASE}/turn", json=TURN)
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "reply" and body["text"] == "ok"
    assert body["conversation_id"] == "conv-1" and body["proposals"] == []


async def test_turn_blocks_patron_name_locally(
    as_user, test_staff, help_agent_on, fake_hub, named_patron
):
    r = await as_user(test_staff).post(
        f"{BASE}/turn", json={"conversation_id": None, "message": "Jane Smith can't borrow"}
    )
    assert r.json()["status"] == "blocked" and r.json()["blocked_reason"] == "patron_name"
    assert fake_hub.requests == []


async def test_turn_hub_down(as_user, test_staff, help_agent_on, hub_down):
    r = await as_user(test_staff).post(f"{BASE}/turn", json=TURN)
    assert r.status_code == 200 and r.json()["status"] == "hub_unavailable"


async def test_resolved_forwards_event(as_user, test_staff, help_agent_on, fake_hub):
    r = await as_user(test_staff).post(f"{BASE}/resolved", json={"conversation_id": "conv-1"})
    assert r.status_code == 200
    sent = fake_hub.bodies("/v1/turns")[0]
    assert sent["event"] == {"type": "resolved"} and sent["conversation_id"] == "conv-1"


async def test_resolved_requires_conversation_id(as_user, test_staff, help_agent_on, fake_hub):
    r = await as_user(test_staff).post(f"{BASE}/resolved", json={"conversation_id": ""})
    assert r.status_code == 422


# ------------------------------------------------------------ patron-ref


async def test_patron_ref_mints_and_commits(as_user, test_staff, db, help_agent_on, named_patron):
    r = await as_user(test_staff).post(
        f"{BASE}/patron-ref",
        json={"conversation_id": "conv-1", "patron_user_id": named_patron.id},
    )
    assert r.status_code == 200
    body = r.json()
    assert list(body) == ["patron_ref"] and isinstance(body["patron_ref"], str)
    assert "Jane" not in r.text and "Smith" not in r.text
    await db.rollback()
    rows = (await db.execute(select(HelpAgentPatronRef))).scalars().all()
    assert len(rows) == 1 and rows[0].patron_user_id == named_patron.id


@pytest.mark.parametrize("conversation_id", [None, ""])
async def test_patron_ref_requires_conversation_id(
    as_user, test_staff, help_agent_on, named_patron, conversation_id
):
    body = {"conversation_id": conversation_id, "patron_user_id": named_patron.id}
    r = await as_user(test_staff).post(f"{BASE}/patron-ref", json=body)
    assert r.status_code == 422


async def test_patron_ref_unknown_patron_404(as_user, test_staff, help_agent_on):
    r = await as_user(test_staff).post(
        f"{BASE}/patron-ref", json={"conversation_id": "conv-1", "patron_user_id": 987654}
    )
    assert r.status_code == 404


# --------------------------------------------------------------- decide


def _decide_url(proposal):
    return f"{BASE}/proposals/{proposal.id}/decide"


async def test_non_admin_cannot_decide(as_user, test_staff, help_agent_on, pending_proposal):
    r = await as_user(test_staff).post(_decide_url(pending_proposal), json={"approve": True})
    assert r.status_code == 403


async def test_decide_applies_and_forwards_event(
    as_user, test_admin, db, help_agent_on, pending_proposal, policy, fake_hub
):
    r = await as_user(test_admin).post(_decide_url(pending_proposal), json={"approve": True})
    assert r.status_code == 200, r.text
    assert r.json()["status"] == "reply"
    await db.refresh(policy)
    assert policy.loan_period_days == 21
    event = fake_hub.bodies("/v1/turns")[0]["event"]
    assert event == {
        "type": "proposal_decided",
        "proposal_id": pending_proposal.id,
        "approved": True,
        "applied": True,
        "error": None,
    }
    assert fake_hub.bodies("/v1/turns")[0]["conversation_id"] == "conv-1"


async def test_decline_forwards_applied_false(
    as_user, test_admin, db, help_agent_on, pending_proposal, policy, fake_hub
):
    r = await as_user(test_admin).post(_decide_url(pending_proposal), json={"approve": False})
    assert r.status_code == 200
    await db.refresh(policy)
    assert policy.loan_period_days == 14
    event = fake_hub.bodies("/v1/turns")[0]["event"]
    assert event["approved"] is False and event["applied"] is False


async def test_decide_twice_is_409(as_user, test_admin, help_agent_on, pending_proposal, fake_hub):
    c = as_user(test_admin)
    assert (await c.post(_decide_url(pending_proposal), json={"approve": True})).status_code == 200
    r = await c.post(_decide_url(pending_proposal), json={"approve": True})
    assert r.status_code == 409 and r.json() == {"reason": "already_decided"}
    assert len(fake_hub.bodies("/v1/turns")) == 1


async def test_decide_stale_is_409(
    as_user, test_admin, db, help_agent_on, pending_proposal, policy, fake_hub
):
    policy.loan_period_days = 30
    await db.commit()
    r = await as_user(test_admin).post(_decide_url(pending_proposal), json={"approve": True})
    assert r.status_code == 409 and r.json() == {"reason": "stale"}
    assert fake_hub.requests == []


async def test_decide_unknown_proposal_404(as_user, test_admin, help_agent_on, fake_hub):
    r = await as_user(test_admin).post(
        f"{BASE}/proposals/no-such-id/decide", json={"approve": True}
    )
    assert r.status_code == 404


# ------------------------------------------------------- pending list


async def test_admin_lists_awaiting_proposals(
    as_user, test_admin, test_staff, help_agent_on, pending_proposal, fake_hub
):
    r = await as_user(test_admin).get(f"{BASE}/proposals?status=awaiting_staff")
    assert r.status_code == 200, r.text
    rows = r.json()
    assert len(rows) == 1
    row = rows[0]
    assert set(row) == {
        "proposal_id",
        "policy_id",
        "field",
        "old_value",
        "new_value",
        "reason",
        "created_at",
        "conversation_id",
    }
    assert row["proposal_id"] == pending_proposal.id
    assert (row["field"], row["old_value"], row["new_value"]) == ("loan_period_days", 14, 21)
    assert row["conversation_id"] == "conv-1"
    assert test_staff.full_name not in r.text and test_staff.email not in r.text
    assert fake_hub.requests == []


async def test_proposal_list_excludes_decided_and_is_newest_first(
    as_user, test_admin, test_staff, db, help_agent_on, pending_proposal, policy, fake_hub
):
    ctx = ToolContext(db=db, staff=test_staff, conversation_id="conv-2")
    newer = await propose_change(ctx, policy.id, "max_renewals", 3, "newer")
    newer.created_at = datetime.now(timezone.utc)
    pending_proposal.created_at = datetime(2020, 1, 1, tzinfo=timezone.utc)
    await db.commit()
    c = as_user(test_admin)
    ids = [x["proposal_id"] for x in (await c.get(f"{BASE}/proposals")).json()]
    assert ids == [newer.id, pending_proposal.id]
    assert (await c.post(_decide_url(newer), json={"approve": False})).status_code == 200
    ids = [x["proposal_id"] for x in (await c.get(f"{BASE}/proposals")).json()]
    assert ids == [pending_proposal.id]


async def test_proposal_list_is_admin_only(as_user, test_staff, help_agent_on, pending_proposal):
    r = await as_user(test_staff).get(f"{BASE}/proposals")
    assert r.status_code == 403


async def test_proposal_list_404_when_off(as_user, test_admin, org_features, fake_hub):
    assert (await as_user(test_admin).get(f"{BASE}/proposals")).status_code == 404


async def test_proposal_list_rejects_other_status(as_user, test_admin, help_agent_on):
    assert (await as_user(test_admin).get(f"{BASE}/proposals?status=applied")).status_code == 422


async def test_conversation_id_over_column_width_is_422(
    as_user, test_staff, help_agent_on, fake_hub
):
    c = as_user(test_staff)
    long_id = "x" * 65
    assert (
        await c.post(f"{BASE}/turn", json={**TURN, "conversation_id": long_id})
    ).status_code == 422
    assert (await c.post(f"{BASE}/resolved", json={"conversation_id": long_id})).status_code == 422
    assert (
        await c.post(f"{BASE}/human", json={**HUMAN, "conversation_id": long_id})
    ).status_code == 422
    assert fake_hub.requests == []


# ---------------------------------------------------------------- human


HUMAN = {"conversation_id": None, "summary": "s", "description": "d"}


async def test_human_opens_ticket(as_user, test_staff, help_agent_on, fake_hub):
    r = await as_user(test_staff).post(f"{BASE}/human", json=HUMAN)
    assert r.status_code == 200 and r.json() == {"public_id": "TCK-1"}
    sent = fake_hub.bodies("/v1/tickets")[0]
    assert sent["summary"] == "s" and sent["staff"]["email"] == test_staff.email


async def test_human_returns_support_email_when_hub_down(
    as_user, test_staff, help_agent_on, hub_down
):
    r = await as_user(test_staff).post(f"{BASE}/human", json=HUMAN)
    assert r.status_code == 503 and r.json() == {"support_email": SUPPORT_EMAIL}


@pytest.mark.parametrize("hub_body", [{}, {"public_id": 7}, {"public_id": ""}])
async def test_human_bad_hub_response_is_hub_down(
    as_user, test_staff, help_agent_on, fake_hub, hub_body
):
    fake_hub.responses["/v1/tickets"] = httpx.Response(200, json=hub_body)
    r = await as_user(test_staff).post(f"{BASE}/human", json=HUMAN)
    assert r.status_code == 503 and r.json() == {"support_email": SUPPORT_EMAIL}


@pytest.mark.parametrize("field", ["summary", "description"])
async def test_human_blocks_patron_name_and_sends_nothing(
    as_user, test_staff, help_agent_on, fake_hub, named_patron, field
):
    body = {**HUMAN, field: "Jane Smith cannot borrow"}
    r = await as_user(test_staff).post(f"{BASE}/human", json=body)
    assert r.status_code == 422 and r.json() == {"reason": "patron_name"}
    assert fake_hub.requests == []


async def test_human_sends_scrubbed_text(as_user, test_staff, help_agent_on, fake_hub):
    body = {**HUMAN, "description": "call me at 555-123-4567 about it"}
    r = await as_user(test_staff).post(f"{BASE}/human", json=body)
    assert r.status_code == 200
    assert "555-123-4567" not in fake_hub.bodies("/v1/tickets")[0]["description"]


# ---------------------------------------------------------------- usage


async def test_usage_passthrough(as_user, test_staff, help_agent_on, fake_hub):
    r = await as_user(test_staff).get(f"{BASE}/usage")
    assert r.status_code == 200
    assert r.json() == {"tier": "free", "monthly_cap": 50, "used_this_month": 3}


async def test_usage_503_when_hub_down(as_user, test_staff, help_agent_on, hub_down):
    r = await as_user(test_staff).get(f"{BASE}/usage")
    assert r.status_code == 503 and r.json() == {"support_email": SUPPORT_EMAIL}


# --------------------------------------------------------------- patrons


async def test_patrons_cannot_reach_any_route(
    as_user, test_patron, help_agent_on, fake_hub, pending_proposal
):
    c = as_user(test_patron)
    calls = [
        ("get", f"{BASE}/state", None),
        ("post", f"{BASE}/acknowledge", None),
        ("post", f"{BASE}/turn", TURN),
        ("post", f"{BASE}/resolved", {"conversation_id": "c"}),
        ("post", f"{BASE}/patron-ref", {"conversation_id": "c", "patron_user_id": 1}),
        ("post", f"{BASE}/proposals/{pending_proposal.id}/decide", {"approve": True}),
        ("post", f"{BASE}/human", HUMAN),
        ("get", f"{BASE}/usage", None),
    ]
    for method, url, body in calls:
        r = await (c.get(url) if method == "get" else c.post(url, json=body))
        assert r.status_code == 403, url
    assert fake_hub.requests == []


# ------------------------------------------------------------ size limits


async def test_turn_over_limit_message_is_422_and_sends_nothing(
    as_user, test_staff, help_agent_on, fake_hub
):
    body = {"conversation_id": None, "message": "x" * 8001}
    r = await as_user(test_staff).post(f"{BASE}/turn", json=body)
    assert r.status_code == 422
    assert fake_hub.requests == []


async def test_turn_empty_message_is_422(as_user, test_staff, help_agent_on, fake_hub):
    r = await as_user(test_staff).post(
        f"{BASE}/turn", json={"conversation_id": None, "message": ""}
    )
    assert r.status_code == 422 and fake_hub.requests == []


@pytest.mark.parametrize("field,size", [("summary", 256), ("description", 8001)])
async def test_human_over_limit_is_422_and_sends_nothing(
    as_user, test_staff, help_agent_on, fake_hub, field, size
):
    r = await as_user(test_staff).post(f"{BASE}/human", json={**HUMAN, field: "x" * size})
    assert r.status_code == 422
    assert fake_hub.requests == []


async def test_human_at_limit_is_accepted(as_user, test_staff, help_agent_on, fake_hub):
    body = {**HUMAN, "summary": "s" * 255, "description": "d" * 8000}
    r = await as_user(test_staff).post(f"{BASE}/human", json=body)
    assert r.status_code == 200


# ------------------------------------------------- patron-ref role check


async def test_patron_ref_for_staff_without_card_is_404_same_as_unknown(
    as_user, test_staff, test_admin, db, help_agent_on
):
    assert test_staff.library_card is None and test_admin.library_card is None
    c = as_user(test_staff)
    unknown = await c.post(
        f"{BASE}/patron-ref", json={"conversation_id": "conv-1", "patron_user_id": 987654}
    )
    for target in (test_staff, test_admin):
        r = await c.post(
            f"{BASE}/patron-ref", json={"conversation_id": "conv-1", "patron_user_id": target.id}
        )
        assert r.status_code == 404
        assert r.json()["error"]["message"] == unknown.json()["error"]["message"]
    await db.rollback()
    assert (await db.execute(select(HelpAgentPatronRef))).scalars().all() == []


async def test_patron_ref_for_cardholding_non_patron_gets_a_ref(
    as_user, test_staff, test_admin, db, help_agent_on
):
    test_admin.library_card = "29000000000123"
    await db.commit()
    r = await as_user(test_staff).post(
        f"{BASE}/patron-ref",
        json={"conversation_id": "conv-1", "patron_user_id": test_admin.id},
    )
    assert r.status_code == 200 and list(r.json()) == ["patron_ref"]
