# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""One staff turn: scrub, post to the hub, run the tools it asks for locally.

The loop ends when the hub replies, opens a ticket, or reports the cap. The
session is committed once at the end whatever the outcome, so minted patron
refs and any proposals created along the way persist.
"""

import asyncio
import logging
import time
from collections.abc import Callable
from dataclasses import dataclass, field

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.models.help_agent import HelpAgentProposal
from app.models.user import User
from app.services.help_agent.hub_client import HUB_TIMEOUT_SECONDS, HubClient, HubUnavailable
from app.services.help_agent.privacy import scrub_outbound, scrub_value
from app.services.help_agent.tools import ToolContext, run_tool

logger = logging.getLogger(__name__)

MAX_TOOL_ROUNDS = 8
MAX_CALLS_PER_ROUND = 8
# nginx closes /api/ requests at 60 s; stay under it so the staff member gets an
# answer instead of a gateway error.
TURN_DEADLINE_SECONDS = 45.0
_PASS_THROUGH = {"reply", "ticket_opened", "cap_reached"}


@dataclass
class TurnOutcome:
    conversation_id: str | None
    status: str
    text: str | None = None
    proposals: list[dict] = field(default_factory=list)
    ticket_public_id: str | None = None
    blocked_reason: str | None = None


def _enum_text(value) -> str:
    return str(getattr(value, "value", value))


def _staff_payload(staff: User) -> dict:
    return {
        "name": staff.full_name,
        "email": staff.email,
        "role": _enum_text(staff.role),
    }


async def _load_proposals(db: AsyncSession, ids: list[str]) -> list[dict]:
    if not ids:
        return []
    rows = (
        (await db.execute(select(HelpAgentProposal).where(HelpAgentProposal.id.in_(ids))))
        .scalars()
        .all()
    )
    by_id = {r.id: r for r in rows}
    return [
        {
            "proposal_id": r.id,
            "policy_id": r.policy_id,
            "field": r.field,
            "old_value": r.old_value,
            "new_value": r.new_value,
            "reason": r.reason,
        }
        for r in (by_id[i] for i in ids if i in by_id)
    ]


async def run_turn(
    db: AsyncSession,
    staff: User,
    conversation_id: str | None,
    *,
    message: str | None = None,
    event: dict | None = None,
    hub: HubClient | None = None,
    clock: Callable[[], float] = time.monotonic,
) -> TurnOutcome:
    deadline = clock() + TURN_DEADLINE_SECONDS
    settings = get_settings()
    hub = hub or HubClient(settings)

    if message is not None:
        scrubbed = await scrub_outbound(message, db)
        if scrubbed.blocked:
            return TurnOutcome(
                conversation_id=conversation_id,
                status="blocked",
                blocked_reason=scrubbed.reason,
            )
        payload: dict = {"message": scrubbed.text}
    elif event is not None:
        payload = {"event": await scrub_value(event, db, use_ner=False)}
    else:
        raise ValueError("run_turn needs a message or an event")

    base = {
        "staff": _staff_payload(staff),
        "l30_version": settings.l30_version or "unknown",
    }
    proposal_ids: list[str] = []
    outcome: TurnOutcome | None = None

    try:
        for round_no in range(MAX_TOOL_ROUNDS + 1):
            remaining = deadline - clock()
            if remaining <= 0:
                logger.warning("help turn passed its %ss deadline", TURN_DEADLINE_SECONDS)
                break
            try:
                # httpx applies its timeout per phase; this caps the whole request.
                async with asyncio.timeout(remaining):
                    response = await hub.post_turn(
                        {"conversation_id": conversation_id, **base, **payload},
                        timeout=min(HUB_TIMEOUT_SECONDS, remaining),
                    )
            except TimeoutError:
                logger.warning("help turn passed its %ss deadline", TURN_DEADLINE_SECONDS)
                break
            conversation_id = response["conversation_id"]
            status = response["status"]
            if status == "tool_calls":
                if round_no >= MAX_TOOL_ROUNDS:
                    break
                ctx = ToolContext(db=db, staff=staff, conversation_id=conversation_id)
                results = []
                for index, call in enumerate(response["tool_calls"]):
                    if index >= MAX_CALLS_PER_ROUND:
                        results.append(
                            {
                                "tool_use_id": call["id"],
                                "content": {"error": "too_many_calls"},
                                "is_error": True,
                            }
                        )
                        continue
                    content, is_error = await run_tool(call["name"], call["input"], ctx)
                    if (
                        call["name"] == "propose_loan_rule_change"
                        and not is_error
                        and isinstance(content, dict)
                        and content.get("proposal_id")
                    ):
                        proposal_ids.append(content["proposal_id"])
                    results.append(
                        {
                            "tool_use_id": call["id"],
                            "content": await scrub_value(content, db, use_ner=False),
                            "is_error": is_error,
                        }
                    )
                payload = {"tool_results": results}
                continue
            if status in _PASS_THROUGH:
                ticket = response.get("ticket") or {}
                outcome = TurnOutcome(
                    conversation_id=conversation_id,
                    status=status,
                    text=response.get("text"),
                    ticket_public_id=ticket.get("public_id"),
                )
            else:
                logger.warning("help hub returned unknown status %r", status)
            break
    except HubUnavailable:
        outcome = None

    if outcome is None:
        outcome = TurnOutcome(conversation_id=conversation_id, status="hub_unavailable")
    # Commit whatever the outcome: refs and proposals created in the loop are real.
    await db.commit()
    outcome.proposals = await _load_proposals(db, proposal_ids)
    return outcome
