# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Read-only library tools the hub's model can ask L30 to run.

Results go back to the hub, so they carry plain facts only. A patron is
addressed by an opaque ref minted locally for one staff user in one
conversation; nothing here returns a patron's name, email, card number or
a notification's recipient.
"""

import logging
from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Any

from sqlalchemy import Result, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.authorization import (
    check_card_expiration,
    check_fine_block,
    get_hold_limit,
)
from app.core.config import get_settings
from app.models.circulation import Hold, HoldStatus
from app.models.circulation_policy import CirculationPolicy
from app.models.help_agent import HelpAgentPatronRef
from app.models.notification_failure import FailedNotificationRecord
from app.models.user import User
from app.services.help_agent.privacy import scrub_value
from app.services.organization_features_service import OrganizationFeaturesService
from app.services.suspension_service import check_patron_suspension_status

logger = logging.getLogger(__name__)


@dataclass
class ToolContext:
    db: AsyncSession
    staff: User
    conversation_id: str


class ToolError(Exception):
    """An expected failure the model should see, as `{"error": code}`."""

    def __init__(self, code: str):
        super().__init__(code)
        self.code = code


async def mint_patron_ref(ctx: ToolContext, patron_user_id: int) -> str:
    """Create an opaque ref for a patron. Flushes; the caller owns the commit."""
    row = HelpAgentPatronRef(
        conversation_id=ctx.conversation_id,
        staff_user_id=ctx.staff.id,
        patron_user_id=patron_user_id,
    )
    ctx.db.add(row)
    await ctx.db.flush()
    return row.ref


async def _resolve_patron(input: dict, ctx: ToolContext) -> User:
    ref = input.get("patron_ref")
    if not isinstance(ref, str) or not ref:
        raise ToolError("unknown_patron_ref")
    result = await ctx.db.execute(
        select(User)
        .join(HelpAgentPatronRef, HelpAgentPatronRef.patron_user_id == User.id)
        .where(
            HelpAgentPatronRef.ref == ref,
            HelpAgentPatronRef.conversation_id == ctx.conversation_id,
            HelpAgentPatronRef.staff_user_id == ctx.staff.id,
        )
    )
    patron = result.scalar_one_or_none()
    if patron is None:
        raise ToolError("unknown_patron_ref")
    return patron


async def get_notice_health(input: dict, ctx: ToolContext) -> dict:
    cutoff = datetime.now(timezone.utc) - timedelta(days=7)
    # Any: the legacy Column-style model types these comparisons as plain bool.
    error_type: Any = func.coalesce(FailedNotificationRecord.error_type, "unknown")
    recent: Any = FailedNotificationRecord.created_at >= cutoff

    # Only these columns are ever selected: never recipient_hint or recipient_hash.
    groups = await ctx.db.execute(
        select(FailedNotificationRecord.template_name, error_type, func.count())
        .where(recent)
        .group_by(FailedNotificationRecord.template_name, error_type)
        .order_by(func.count().desc(), FailedNotificationRecord.template_name)
    )
    failures: list[dict[str, Any]] = []
    for template_name, etype, count in groups.all():
        newest: Result[Any] = await ctx.db.execute(
            select(FailedNotificationRecord.error_message)
            .where(
                recent,
                FailedNotificationRecord.template_name == template_name,
                error_type == etype,
            )
            .order_by(FailedNotificationRecord.created_at.desc())
            .limit(1)
        )
        failures.append(
            {
                "template_name": template_name,
                "error_type": etype,
                "count": count,
                "last_error": await scrub_value(
                    newest.scalar_one_or_none() or "", ctx.db, use_ner=False
                ),
            }
        )
    return {
        "email_provider_configured": bool(get_settings().resend_api_key),
        "failed_last_7_days": failures,
    }


def _money(value: Any) -> str:
    return f"{Decimal(value if value is not None else 0):.2f}"


def _enum_text(value: Any) -> str:
    return "any" if value is None else str(getattr(value, "value", value))


async def list_loan_rules(input: dict, ctx: ToolContext) -> list[dict]:
    result = await ctx.db.execute(select(CirculationPolicy).order_by(CirculationPolicy.id))
    return [
        {
            "policy_id": p.id,
            "role": _enum_text(p.role),
            "item_type": _enum_text(p.item_type),
            "loan_period_days": p.loan_period_days,
            "max_renewals": p.max_renewals,
            "grace_period_days": p.grace_period_days,
            "hold_pickup_days": p.hold_pickup_days,
            "overdue_fine_per_day": _money(p.overdue_fine_per_day),
            "max_fine": _money(p.max_fine),
            "active": bool(p.active),
        }
        for p in result.scalars().all()
    ]


async def check_hold_eligibility(input: dict, ctx: ToolContext) -> dict:
    """The four checks place_hold runs, in its order, none of them raising.

    card_days_remaining is negative once the card has expired and None (JSON
    null) when the card has no expiry date.
    """
    from app.services.fine_service import FINE_FREE_MODE

    patron = await _resolve_patron(input, ctx)
    db = ctx.db

    # The place_hold checks can write: check_patron_suspension_status auto-lifts
    # a lapsed suspension, and in fine-free mode check_fine_block auto-suspends a
    # patron with overdue items (plus audit rows). Run them in a savepoint that
    # is always rolled back so this tool never changes a patron record. Only
    # plain values computed inside it are used afterwards, because the rollback
    # may expire the ORM objects the checks touched.
    savepoint = await db.begin_nested()
    try:
        reasons: list[str] = []

        can_circulate, _, _ = await check_patron_suspension_status(patron, db)
        if not can_circulate:
            reasons.append("blocked_or_suspended")

        hold_limit = await get_hold_limit(patron, db)
        hold_count = (
            await db.execute(
                select(func.count(Hold.id)).where(
                    Hold.user_id == patron.id,
                    Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
                )
            )
        ).scalar_one()
        if hold_count >= hold_limit:
            reasons.append("hold_limit_reached")

        card_valid, days_remaining = await check_card_expiration(patron, db)
        if not card_valid:
            reasons.append("card_expired")

        can_proceed, balance_or_count = await check_fine_block(patron, db)
        if not can_proceed:
            # place_hold's own split: in fine-free mode a positive value is an overdue count.
            if FINE_FREE_MODE and balance_or_count > 0:
                reasons.append("overdue_items")
            else:
                reasons.append("fines_over_limit")
    finally:
        if savepoint.is_active:
            await savepoint.rollback()

    return {
        "can_place_hold": not reasons,
        "reasons": reasons,
        "hold_count": hold_count,
        "hold_limit": hold_limit,
        "card_days_remaining": days_remaining,
    }


async def propose_loan_rule_change(input: dict, ctx: ToolContext) -> dict:
    # Imported here: proposals imports ToolContext and ToolError from this module.
    from app.services.help_agent.proposals import propose_change

    proposal = await propose_change(
        ctx,
        input.get("policy_id"),
        input.get("field"),
        input.get("new_value"),
        input.get("reason"),
    )
    return {"proposal_id": proposal.id, "status": proposal.status}


ToolHandler = Callable[[dict, ToolContext], Awaitable[Any]]

TOOL_HANDLERS: dict[str, ToolHandler] = {
    "get_notice_health": get_notice_health,
    "list_loan_rules": list_loan_rules,
    "check_hold_eligibility": check_hold_eligibility,
    "propose_loan_rule_change": propose_loan_rule_change,
}


async def run_tool(name: str, input: dict, ctx: ToolContext) -> tuple[Any, bool]:
    handler = TOOL_HANDLERS.get(name)
    if handler is None:
        return {"error": "unknown_tool"}, True
    try:
        # get_or_create_features commits when it has to create the row, and a
        # commit inside a savepoint closes it. Make sure the row exists first.
        await OrganizationFeaturesService.get_or_create_features(ctx.db)
        # Own savepoint per call: released on success so a handler's writes
        # persist with the caller's transaction, rolled back on any exception so
        # a DB error cannot leave the shared session in a failed transaction.
        async with ctx.db.begin_nested():
            return await handler(input, ctx), False
    except ToolError as exc:
        return {"error": exc.code}, True
    except Exception:
        logger.exception("help agent tool %s failed", name)
        return {"error": "tool_failed"}, True
