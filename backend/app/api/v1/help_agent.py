# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Staff-only "Get help" chat routes.

Every route except GET /state and POST /acknowledge returns 404 unless the
agent is fully on, so an off agent never reaches the hub.
"""

import dataclasses
import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db
from app.models.help_agent import HelpAgentProposal
from app.models.user import User
from app.services.help_agent.hub_client import HubClient, HubUnavailable
from app.services.help_agent.orchestrator import _staff_payload, run_turn
from app.services.help_agent.privacy import scrub_outbound
from app.services.help_agent.proposals import decide_proposal
from app.services.help_agent.state import HelpAgentState, get_help_agent_state
from app.services.patron_filters import cardholder_filter
from app.services.help_agent.tools import ToolContext, mint_patron_ref
from app.services.organization_features_service import OrganizationFeaturesService

from .dependencies import is_admin, require_admin, require_staff

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/help-agent", tags=["help-agent"])


def get_hub_client() -> HubClient:
    return HubClient(get_settings())


async def require_help_agent_on(
    staff: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
) -> User:
    if await get_help_agent_state(db) != HelpAgentState.ON:
        raise HTTPException(status_code=404, detail="Not found")
    return staff


def _hub_down() -> JSONResponse:
    return JSONResponse(
        status_code=503,
        content={"support_email": get_settings().help_agent_support_email},
    )


class TurnRequest(BaseModel):
    conversation_id: str | None = Field(default=None, max_length=64)
    message: str = Field(min_length=1, max_length=8000)


class ResolvedRequest(BaseModel):
    conversation_id: str = Field(min_length=1, max_length=64)


class PatronRefRequest(BaseModel):
    conversation_id: str = Field(min_length=1, max_length=64)
    patron_user_id: int


class DecideRequest(BaseModel):
    approve: bool


class HumanRequest(BaseModel):
    conversation_id: str | None = Field(default=None, max_length=64)
    summary: str = Field(min_length=1, max_length=255)
    description: str = Field(min_length=1, max_length=8000)


@router.get("/state")
async def get_state(
    staff: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    return {
        "state": await get_help_agent_state(db),
        "is_admin": is_admin(staff),
        "support_email": get_settings().help_agent_support_email,
    }


@router.post("/acknowledge")
async def acknowledge_notice(
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    if await get_help_agent_state(db) == HelpAgentState.OFF_NO_HUB:
        raise HTTPException(status_code=404, detail="Not found")
    features = await OrganizationFeaturesService.get_or_create_features(db)
    if features.help_agent_notice_acknowledged_at is None:
        features.help_agent_notice_acknowledged_at = datetime.now(timezone.utc)
        await db.commit()
    return {"state": await get_help_agent_state(db)}


@router.post("/turn")
async def post_turn(
    body: TurnRequest,
    staff: User = Depends(require_help_agent_on),
    db: AsyncSession = Depends(get_db),
    hub: HubClient = Depends(get_hub_client),
):
    outcome = await run_turn(db, staff, body.conversation_id, message=body.message, hub=hub)
    return dataclasses.asdict(outcome)


@router.post("/resolved")
async def post_resolved(
    body: ResolvedRequest,
    staff: User = Depends(require_help_agent_on),
    db: AsyncSession = Depends(get_db),
    hub: HubClient = Depends(get_hub_client),
):
    outcome = await run_turn(db, staff, body.conversation_id, event={"type": "resolved"}, hub=hub)
    return dataclasses.asdict(outcome)


@router.post("/patron-ref")
async def create_patron_ref(
    body: PatronRefRequest,
    staff: User = Depends(require_help_agent_on),
    db: AsyncSession = Depends(get_db),
):
    exists = (
        await db.execute(select(User.id).where(User.id == body.patron_user_id, cardholder_filter()))
    ).scalar_one_or_none()
    if exists is None:
        raise HTTPException(status_code=404, detail="Patron not found")
    ctx = ToolContext(db=db, staff=staff, conversation_id=body.conversation_id)
    ref = await mint_patron_ref(ctx, body.patron_user_id)
    await db.commit()
    return {"patron_ref": ref}


_MAX_PENDING_PROPOSALS = 50


@router.get("/proposals")
async def list_proposals(
    status: str = "awaiting_staff",
    admin: User = Depends(require_admin),
    _on: User = Depends(require_help_agent_on),
    db: AsyncSession = Depends(get_db),
):
    """Proposals waiting on an admin. Proposals made in a non-admin's chat live
    only in that browser, so this is the admin's way to see and decide them.
    No staff names or ids are returned."""
    if status != "awaiting_staff":
        raise HTTPException(status_code=422, detail="Only status=awaiting_staff is supported")
    rows = (
        (
            await db.execute(
                select(HelpAgentProposal)
                .where(HelpAgentProposal.status == "awaiting_staff")
                .order_by(HelpAgentProposal.created_at.desc(), HelpAgentProposal.id)
                .limit(_MAX_PENDING_PROPOSALS)
            )
        )
        .scalars()
        .all()
    )
    return [
        {
            "proposal_id": r.id,
            "policy_id": r.policy_id,
            "field": r.field,
            "old_value": r.old_value,
            "new_value": r.new_value,
            "reason": r.reason,
            "created_at": r.created_at,
            "conversation_id": r.conversation_id,
        }
        for r in rows
    ]


@router.post("/proposals/{proposal_id}/decide")
async def decide(
    proposal_id: str,
    body: DecideRequest,
    request: Request,
    admin: User = Depends(require_admin),
    _on: User = Depends(require_help_agent_on),
    db: AsyncSession = Depends(get_db),
    hub: HubClient = Depends(get_hub_client),
):
    ip = request.client.host if request.client else None
    try:
        proposal = await decide_proposal(db, proposal_id, admin, body.approve, ip)
    except LookupError:
        raise HTTPException(status_code=404, detail="Proposal not found") from None
    except PermissionError:
        raise HTTPException(status_code=403, detail="Admin access required") from None
    except ValueError as exc:
        reason = str(exc)
        if reason in ("already_decided", "stale"):
            return JSONResponse(status_code=409, content={"reason": reason})
        raise
    event = {
        "type": "proposal_decided",
        "proposal_id": proposal.id,
        "approved": body.approve,
        "applied": proposal.status == "applied",
        "error": None,
    }
    outcome = await run_turn(db, admin, proposal.conversation_id, event=event, hub=hub)
    return dataclasses.asdict(outcome)


@router.post("/human")
async def talk_to_human(
    body: HumanRequest,
    staff: User = Depends(require_help_agent_on),
    db: AsyncSession = Depends(get_db),
    hub: HubClient = Depends(get_hub_client),
):
    summary = await scrub_outbound(body.summary, db)
    description = await scrub_outbound(body.description, db)
    for scrubbed in (summary, description):
        if scrubbed.blocked:
            return JSONResponse(status_code=422, content={"reason": scrubbed.reason})
    try:
        ticket = await hub.open_ticket(
            {
                "conversation_id": body.conversation_id,
                "staff": _staff_payload(staff),
                "summary": summary.text,
                "description": description.text,
            }
        )
    except HubUnavailable:
        return _hub_down()
    public_id = ticket.get("public_id")
    if not isinstance(public_id, str) or not public_id:
        logger.warning("help hub ticket response had no public_id")
        return _hub_down()
    return {"public_id": public_id}


@router.get("/usage")
async def get_usage(
    staff: User = Depends(require_help_agent_on),
    hub: HubClient = Depends(get_hub_client),
):
    try:
        return await hub.status()
    except HubUnavailable:
        return _hub_down()
