# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""API endpoints for the L30 staff support agent."""

import json
from app.core.logging import get_logger
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from .dependencies import get_current_user
from ...models.user import User, UserRole

logger = get_logger(__name__)
router = APIRouter(prefix="/support-agent", tags=["support-agent"])

_STAFF_ROLES = (UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN)


# ---- Request/Response models ----

class ChatRequest(BaseModel):
    message: str
    session_id: Optional[str] = None

class ChatResponse(BaseModel):
    response: str
    session_id: str
    escalation_triggered: bool = False
    ticket_draft: Optional[dict] = None
    review_message: Optional[str] = None

class TicketConfirmRequest(BaseModel):
    session_id: str
    draft: dict

class TicketResponse(BaseModel):
    public_id: str
    summary: str
    status: str

class TicketListResponse(BaseModel):
    items: list[dict]
    total: int


# ---- Chat endpoint ----

@router.post("/chat", response_model=ChatResponse)
async def chat(
    req: ChatRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Send a message to the support agent. Staff only."""
    if user.role not in _STAFF_ROLES:
        raise HTTPException(status_code=403, detail="Staff access required")

    from ...services.support_agent.chat import chat as do_chat

    result = await do_chat(
        db=db,
        message=req.message,
        session_id=req.session_id,
        reporter_name=getattr(user, "display_name", None) or user.email,
        reporter_email=user.email,
        reporter_role=user.role.value if hasattr(user.role, "value") else str(user.role),
    )

    return ChatResponse(
        response=result.response,
        session_id=result.session_id,
        escalation_triggered=result.escalation_triggered,
        ticket_draft=result.ticket_draft,
        review_message=result.review_message,
    )


# ---- Ticket endpoints ----

@router.post("/tickets/confirm", response_model=TicketResponse)
async def confirm_ticket(
    req: TicketConfirmRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Confirm and submit an escalation ticket draft. Staff only."""
    if user.role not in _STAFF_ROLES:
        raise HTTPException(status_code=403, detail="Staff access required")

    from ...services.support_agent.chat import get_or_create_session
    from ...services.support_agent.ticket_generator import (
        TicketContext, TicketDraft, submit_ticket,
    )

    session = get_or_create_session(req.session_id)
    draft = TicketDraft(
        summary=req.draft.get("summary", ""),
        description=req.draft.get("description", ""),
        category=req.draft.get("category", "other"),
        severity=req.draft.get("severity", "medium"),
        destination=req.draft.get("destination", "l30_support"),
    )
    ctx = TicketContext(
        library_id="default",
        library_name="Library",
        l30_version="1.0",
        escalation_reason="Staff confirmed escalation",
        transcript=session.transcript,
        library_config_snapshot="",
        referenced_doc_paths=session.referenced_doc_paths,
        reporter_name=getattr(user, "display_name", None) or user.email,
        reporter_email=user.email,
        reporter_role=user.role.value if hasattr(user.role, "value") else str(user.role),
    )

    try:
        public_id = await submit_ticket(db, ctx, draft)
        await db.commit()
    except Exception as e:
        logger.error("Ticket submission failed: %s", e, exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to submit ticket") from e

    return TicketResponse(
        public_id=public_id,
        summary=draft.summary,
        status="open",
    )


@router.get("/tickets", response_model=TicketListResponse)
async def list_tickets(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    status_filter: Optional[str] = None,
    limit: int = 20,
    offset: int = 0,
):
    """List support tickets. Staff only."""
    if user.role not in _STAFF_ROLES:
        raise HTTPException(status_code=403, detail="Staff access required")

    where = ""
    params: dict = {"limit": limit, "offset": offset}
    if status_filter:
        where = "WHERE status = :status"
        params["status"] = status_filter

    count_result = await db.execute(
        text(f"SELECT COUNT(*) FROM agent_support_tickets {where}"), params
    )
    total = count_result.scalar() or 0

    result = await db.execute(
        text(f"""
            SELECT public_id, summary, category, severity, destination,
                   status, reporter_name, created_at
            FROM agent_support_tickets
            {where}
            ORDER BY created_at DESC
            LIMIT :limit OFFSET :offset
        """),
        params,
    )
    rows = result.fetchall()

    items = [
        {
            "public_id": r[0],
            "summary": r[1],
            "category": r[2],
            "severity": r[3],
            "destination": r[4],
            "status": r[5],
            "reporter_name": r[6],
            "created_at": r[7].isoformat() if r[7] else None,
        }
        for r in rows
    ]

    return TicketListResponse(items=items, total=total)


@router.get("/tickets/{public_id}")
async def get_ticket(
    public_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get a specific ticket by public ID. Staff only."""
    if user.role not in _STAFF_ROLES:
        raise HTTPException(status_code=403, detail="Staff access required")

    result = await db.execute(
        text("""
            SELECT public_id, library_name, destination, category, severity,
                   summary, description, attempted_steps, referenced_docs,
                   config_excerpts, conversation_transcript,
                   reporter_name, reporter_email, reporter_role,
                   status, assigned_to, created_at, updated_at, resolved_at
            FROM agent_support_tickets
            WHERE public_id = :pid
        """),
        {"pid": public_id},
    )
    row = result.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Ticket not found")

    return {
        "public_id": row[0],
        "library_name": row[1],
        "destination": row[2],
        "category": row[3],
        "severity": row[4],
        "summary": row[5],
        "description": row[6],
        "attempted_steps": row[7],
        "referenced_docs": row[8],
        "config_excerpts": row[9],
        "conversation_transcript": row[10],
        "reporter_name": row[11],
        "reporter_email": row[12],
        "reporter_role": row[13],
        "status": row[14],
        "assigned_to": row[15],
        "created_at": row[16].isoformat() if row[16] else None,
        "updated_at": row[17].isoformat() if row[17] else None,
        "resolved_at": row[18].isoformat() if row[18] else None,
    }


# ---- Docs ingestion (admin only) ----

@router.post("/ingest")
async def trigger_ingestion(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Trigger documentation ingestion. Admin only."""
    if user.role not in (UserRole.ADMIN, UserRole.SUPER_ADMIN):
        raise HTTPException(status_code=403, detail="Admin access required")

    from ...services.support_agent.pipeline import ingest

    try:
        stats = await ingest(db)
        await db.commit()
        return {"status": "complete", **stats}
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e)) from e
    except Exception as e:
        logger.error("Ingestion failed: %s", e, exc_info=True)
        raise HTTPException(status_code=500, detail="Ingestion failed") from e
