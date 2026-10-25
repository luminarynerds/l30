# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Loan-rule changes the help agent proposes and an admin approves.

A proposal changes nothing. It is applied only by decide_proposal, which needs
the same role as editing the policy directly, and writes an AuditLog row that
the existing /admin/audit reversal flow can undo.
"""

from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.dependencies import is_admin
from app.models.audit_log import AuditAction, AuditLog
from app.models.circulation_policy import CirculationPolicy
from app.models.help_agent import HelpAgentProposal, letters_token
from app.models.user import User
from app.schemas.circulation_policy import CirculationPolicyUpdate
from app.services.help_agent.tools import ToolContext, ToolError

# Never money fields (overdue_fine_per_day, max_fine, fine_free).
WRITABLE_POLICY_FIELDS: frozenset[str] = frozenset(
    {"loan_period_days", "max_renewals", "grace_period_days", "hold_pickup_days"}
)


def _schema_range(field: str) -> tuple[int, int]:
    """Bounds from the admin form's schema, so the agent can never exceed an admin."""
    low = high = None
    for constraint in CirculationPolicyUpdate.model_fields[field].metadata:
        low = getattr(constraint, "ge", low)
        high = getattr(constraint, "le", high)
    assert low is not None and high is not None, field
    return low, high


_RANGES: dict[str, tuple[int, int]] = {f: _schema_range(f) for f in WRITABLE_POLICY_FIELDS}

_MAX_REASON_LENGTH = 1000


async def propose_change(
    ctx: ToolContext, policy_id: object, field: object, new_value: object, reason: object
) -> HelpAgentProposal:
    """Record a proposal. Flushes, never commits; the caller owns the transaction.
    Arguments come straight from model tool input, so each is type-checked here."""
    if not isinstance(field, str) or field not in WRITABLE_POLICY_FIELDS:
        raise ToolError("field_not_allowed")
    low, high = _RANGES[field]
    if (
        isinstance(new_value, bool)
        or not isinstance(new_value, int)
        or not low <= new_value <= high
    ):
        raise ToolError("value_out_of_range")
    policy = None
    if isinstance(policy_id, int) and not isinstance(policy_id, bool):
        policy = (
            await ctx.db.execute(select(CirculationPolicy).where(CirculationPolicy.id == policy_id))
        ).scalar_one_or_none()
    if policy is None:
        raise ToolError("unknown_policy")
    old_value = getattr(policy, field)
    if old_value is None:
        # A null field inherits a default; the audit undo could not restore that.
        raise ToolError("field_not_set")

    proposal = HelpAgentProposal(
        id="prop_" + letters_token(24),
        conversation_id=ctx.conversation_id,
        staff_user_id=ctx.staff.id,
        policy_id=policy.id,
        field=field,
        old_value=old_value,
        new_value=new_value,
        reason=reason[:_MAX_REASON_LENGTH] if isinstance(reason, str) else "",
        status="awaiting_staff",
    )
    ctx.db.add(proposal)
    await ctx.db.flush()
    return proposal


async def decide_proposal(
    db: AsyncSession, proposal_id: str, approver: User, approve: bool, ip: str | None
) -> HelpAgentProposal:
    """Apply or decline a proposal, and commit.

    Raises LookupError (unknown id), PermissionError (approver not admin),
    ValueError("already_decided") and ValueError("stale"). A stale proposal is
    marked failed (committed) before the error is raised.
    """
    proposal = (
        await db.execute(
            select(HelpAgentProposal)
            .where(HelpAgentProposal.id == proposal_id)
            .with_for_update()
            .execution_options(populate_existing=True)
        )
    ).scalar_one_or_none()
    if proposal is None:
        raise LookupError(proposal_id)
    if not is_admin(approver):
        raise PermissionError("admin_required")
    if proposal.status != "awaiting_staff":
        raise ValueError("already_decided")

    proposal.decided_by_id = approver.id
    proposal.decided_at = datetime.now(timezone.utc)

    if not approve:
        proposal.status = "declined"
        await db.commit()
        return proposal

    policy = (
        await db.execute(
            select(CirculationPolicy)
            .where(CirculationPolicy.id == proposal.policy_id)
            .with_for_update()
            .execution_options(populate_existing=True)
        )
    ).scalar_one_or_none()
    if policy is None or getattr(policy, proposal.field) != proposal.old_value:
        proposal.status = "failed"
        await db.commit()
        raise ValueError("stale")

    setattr(policy, proposal.field, proposal.new_value)
    audit = AuditLog(
        admin_id=approver.id,
        target_user_id=None,
        action=AuditAction.HELP_AGENT_POLICY_CHANGED,
        details={
            "policy_id": proposal.policy_id,
            "field": proposal.field,
            "old_value": proposal.old_value,
            "new_value": proposal.new_value,
            "proposal_id": proposal.id,
        },
        ip_address=ip,
    )
    db.add(audit)
    await db.flush()
    proposal.audit_log_id = audit.id
    proposal.status = "applied"
    await db.commit()
    return proposal
