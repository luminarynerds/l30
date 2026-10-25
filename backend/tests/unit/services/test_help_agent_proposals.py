# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
import pytest
from sqlalchemy import select, update

from app.models.audit_log import AuditAction, AuditLog
from app.models.circulation_policy import CirculationPolicy
from app.models.help_agent import HelpAgentProposal
from app.models.multi_branch import LibrarySystem
from app.models.user import UserRole
from app.services.help_agent.proposals import (
    WRITABLE_POLICY_FIELDS,
    decide_proposal,
    propose_change,
)
from app.services.help_agent.tools import ToolContext, run_tool
from app.services.unified_reversal_service import UnifiedReversalService


@pytest.fixture
async def ctx(db, test_staff):
    return ToolContext(db=db, staff=test_staff, conversation_id="conv-p")


@pytest.fixture
async def policy(db):
    system = LibrarySystem(code="HELPPROP", name="Proposal Test System")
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


def _args(policy, field="loan_period_days", value=21):
    return {"policy_id": policy.id, "field": field, "new_value": value, "reason": "staff asked"}


def test_writable_fields_exclude_money():
    assert WRITABLE_POLICY_FIELDS == {
        "loan_period_days",
        "max_renewals",
        "grace_period_days",
        "hold_pickup_days",
    }


@pytest.mark.parametrize("field", ["max_fine", "overdue_fine_per_day", "fine_free", "active"])
async def test_money_and_other_fields_are_refused(ctx, policy, field):
    out, err = await run_tool("propose_loan_rule_change", _args(policy, field, 0), ctx)
    assert err and out["error"] == "field_not_allowed"


@pytest.mark.parametrize(
    "field,value",
    [
        ("loan_period_days", -1),
        ("loan_period_days", 366),
        ("max_renewals", -1),
        ("max_renewals", 21),
        ("hold_pickup_days", 31),
        ("hold_pickup_days", 366),
        ("grace_period_days", 31),
    ],
)
async def test_out_of_range_value_is_refused(ctx, policy, field, value):
    out, err = await run_tool("propose_loan_rule_change", _args(policy, field, value), ctx)
    assert err and out["error"] == "value_out_of_range"


@pytest.mark.parametrize(
    "field,value",
    [
        ("loan_period_days", 0),
        ("loan_period_days", 365),
        ("max_renewals", 0),
        ("max_renewals", 20),
        ("hold_pickup_days", 0),
        ("hold_pickup_days", 30),
        ("grace_period_days", 30),
    ],
)
async def test_values_the_admin_form_accepts_are_accepted(ctx, policy, field, value):
    out, err = await run_tool("propose_loan_rule_change", _args(policy, field, value), ctx)
    assert not err and out["status"] == "awaiting_staff"


@pytest.mark.parametrize("value", [True, "21", 21.5])
async def test_non_integer_value_is_refused(ctx, policy, value):
    out, err = await run_tool("propose_loan_rule_change", _args(policy, value=value), ctx)
    assert err and out["error"] == "value_out_of_range"


async def test_unknown_policy_is_an_error(ctx):
    out, err = await run_tool(
        "propose_loan_rule_change",
        {"policy_id": 999999, "field": "loan_period_days", "new_value": 21, "reason": "x"},
        ctx,
    )
    assert err and out == {"error": "unknown_policy"}


async def test_tool_creates_awaiting_proposal_and_changes_nothing(db, ctx, policy):
    out, err = await run_tool("propose_loan_rule_change", _args(policy), ctx)
    assert not err and out["status"] == "awaiting_staff"
    row = await db.get(HelpAgentProposal, out["proposal_id"])
    assert row.old_value == 14 and row.new_value == 21 and row.status == "awaiting_staff"
    assert row.staff_user_id == ctx.staff.id and row.conversation_id == "conv-p"
    await db.refresh(policy)
    assert policy.loan_period_days == 14


async def test_approve_applies_and_audits(db, ctx, policy, test_admin):
    p = await propose_change(ctx, policy.id, "loan_period_days", 21, "staff asked")
    p = await decide_proposal(db, p.id, test_admin, True, "10.0.0.1")
    await db.refresh(policy)
    assert policy.loan_period_days == 21
    assert p.status == "applied" and p.audit_log_id
    assert p.decided_by_id == test_admin.id and p.decided_at is not None
    log = (await db.execute(select(AuditLog).where(AuditLog.id == p.audit_log_id))).scalar_one()
    assert log.action == AuditAction.HELP_AGENT_POLICY_CHANGED
    assert log.admin_id == test_admin.id and log.ip_address == "10.0.0.1"
    assert log.details == {
        "policy_id": policy.id,
        "field": "loan_period_days",
        "old_value": 14,
        "new_value": 21,
        "proposal_id": p.id,
    }


async def test_decline_changes_nothing(db, ctx, policy, test_admin):
    p = await propose_change(ctx, policy.id, "loan_period_days", 21, "x")
    p = await decide_proposal(db, p.id, test_admin, False, None)
    await db.refresh(policy)
    assert policy.loan_period_days == 14
    assert p.status == "declined" and p.audit_log_id is None


async def test_non_admin_cannot_approve(db, ctx, policy, test_staff):
    p = await propose_change(ctx, policy.id, "loan_period_days", 21, "x")
    with pytest.raises(PermissionError):
        await decide_proposal(db, p.id, test_staff, True, None)
    await db.refresh(policy)
    await db.refresh(p)
    assert policy.loan_period_days == 14 and p.status == "awaiting_staff"


async def test_non_admin_cannot_decline(db, ctx, policy, test_staff):
    p = await propose_change(ctx, policy.id, "loan_period_days", 21, "x")
    with pytest.raises(PermissionError):
        await decide_proposal(db, p.id, test_staff, False, None)


async def test_second_decision_rejected(db, ctx, policy, test_admin):
    p = await propose_change(ctx, policy.id, "loan_period_days", 21, "x")
    await decide_proposal(db, p.id, test_admin, True, None)
    with pytest.raises(ValueError, match="already_decided"):
        await decide_proposal(db, p.id, test_admin, True, None)
    with pytest.raises(ValueError, match="already_decided"):
        await decide_proposal(db, p.id, test_admin, False, None)


async def test_unknown_proposal_is_not_found(db, test_admin):
    with pytest.raises(LookupError):
        await decide_proposal(db, "nope", test_admin, True, None)


async def test_stale_when_policy_changed_since_proposal(db, ctx, policy, test_admin):
    p = await propose_change(ctx, policy.id, "loan_period_days", 21, "x")
    policy.loan_period_days = 7
    await db.commit()
    with pytest.raises(ValueError, match="stale"):
        await decide_proposal(db, p.id, test_admin, True, None)
    await db.refresh(policy)
    await db.refresh(p)
    assert policy.loan_period_days == 7
    assert p.status == "failed" and p.audit_log_id is None


async def test_audit_entry_reverts(db, ctx, policy, test_admin):
    p = await propose_change(ctx, policy.id, "loan_period_days", 21, "x")
    p = await decide_proposal(db, p.id, test_admin, True, None)
    service = UnifiedReversalService(db)
    assert (await service.check_can_revert(p.audit_log_id)).can_revert
    result = await service.revert(p.audit_log_id, test_admin.id)
    assert result.success
    await db.refresh(policy)
    assert policy.loan_period_days == 14


async def test_revert_refused_when_field_changed_since(db, ctx, policy, test_admin):
    p = await propose_change(ctx, policy.id, "loan_period_days", 21, "x")
    p = await decide_proposal(db, p.id, test_admin, True, None)
    policy.loan_period_days = 30
    await db.commit()
    service = UnifiedReversalService(db)
    check = await service.check_can_revert(p.audit_log_id)
    assert not check.can_revert
    result = await service.revert(p.audit_log_id, test_admin.id)
    assert not result.success
    await db.refresh(policy)
    assert policy.loan_period_days == 30


async def test_decide_sees_decision_made_in_another_session(db, ctx, policy, test_admin):
    from tests.conftest import get_session_factory

    p = await propose_change(ctx, policy.id, "loan_period_days", 21, "x")
    await db.commit()
    # Both objects are now in this session's identity map (expire_on_commit=False).
    assert p.status == "awaiting_staff" and policy.loan_period_days == 14
    async with get_session_factory()() as other:
        await decide_proposal(other, p.id, test_admin, True, None)
    with pytest.raises(ValueError, match="already_decided"):
        await decide_proposal(db, p.id, test_admin, True, None)
    await db.refresh(p)
    assert p.status == "applied"


async def test_decide_sees_policy_edit_made_in_another_session(db, ctx, policy, test_admin):
    from tests.conftest import get_session_factory

    p = await propose_change(ctx, policy.id, "loan_period_days", 21, "x")
    await db.commit()
    assert policy.loan_period_days == 14
    async with get_session_factory()() as other:
        await other.execute(
            update(CirculationPolicy)
            .where(CirculationPolicy.id == policy.id)
            .values(loan_period_days=7)
        )
        await other.commit()
    with pytest.raises(ValueError, match="stale"):
        await decide_proposal(db, p.id, test_admin, True, None)
    await db.refresh(policy)
    assert policy.loan_period_days == 7


async def test_minted_ids_and_refs_survive_the_outbound_scrub(db):
    import re

    from app.models.help_agent import _new_patron_ref, letters_token
    from app.services.help_agent.privacy import scrub_value

    ids = ["prop_" + letters_token(24) for _ in range(500)] + [
        _new_patron_ref() for _ in range(500)
    ]
    assert not any(re.search(r"\d", i) for i in ids)
    assert await scrub_value(ids, db) == ids
