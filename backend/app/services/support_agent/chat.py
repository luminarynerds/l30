# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Support agent chat service.

Manages conversation state, retrieves documentation via RAG, calls Claude
for responses, and detects escalation signals.
"""

from __future__ import annotations

import logging
import os
import uuid
from dataclasses import dataclass, field
from pathlib import Path
from typing import Optional

import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from .escalation import (
    EscalationSignal,
    HandoffResult,
    build_handoff,
    detect_agent_escalation,
    detect_low_confidence_escalation,
    detect_user_escalation_request,
    strip_escalation_marker,
)
from .retrieval import RetrievedChunk, format_for_prompt, is_low_confidence, retrieve
from .ticket_generator import ConversationMessage

logger = logging.getLogger(__name__)

ANTHROPIC_API_KEY = os.environ.get("ANTHROPIC_API_KEY")
ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages"
CHAT_MODEL = os.environ.get("L30_SUPPORT_MODEL", "claude-sonnet-4-6")
SYSTEM_PROMPT_PATH = Path(__file__).parent / "prompts" / "system.md"

# In-memory session store. Fine for single-instance; swap for Redis if needed.
_sessions: dict[str, ChatSession] = {}


@dataclass
class ChatSession:
    session_id: str
    messages: list[dict] = field(default_factory=list)  # Claude API format
    transcript: list[ConversationMessage] = field(default_factory=list)
    referenced_doc_paths: list[str] = field(default_factory=list)
    turns_without_resolution: int = 0
    last_retrieval_low_confidence: bool = False


@dataclass
class ChatResult:
    response: str
    session_id: str
    escalation_triggered: bool = False
    ticket_draft: Optional[dict] = None
    review_message: Optional[str] = None


def _load_system_prompt() -> str:
    if not SYSTEM_PROMPT_PATH.exists():
        return "You are the L30 support agent. Help library staff with system questions."
    return SYSTEM_PROMPT_PATH.read_text(encoding="utf-8")


def get_or_create_session(session_id: Optional[str]) -> ChatSession:
    if session_id and session_id in _sessions:
        return _sessions[session_id]
    new_id = session_id or str(uuid.uuid4())
    session = ChatSession(session_id=new_id)
    _sessions[new_id] = session
    return session


def _build_context_message(chunks: list[RetrievedChunk]) -> str:
    """Build the documentation context block injected before the user message."""
    if not chunks:
        return ""
    formatted = format_for_prompt(chunks)
    return (
        "<documentation_context>\n"
        f"{formatted}\n"
        "</documentation_context>\n\n"
        "Use the documentation above to answer the staff member's question. "
        "If the documentation does not contain the answer, say so."
    )


async def chat(
    db: AsyncSession,
    message: str,
    session_id: Optional[str] = None,
    library_id: str = "default",
    library_name: str = "Library",
    l30_version: str = "1.0",
    reporter_name: Optional[str] = None,
    reporter_email: Optional[str] = None,
    reporter_role: Optional[str] = None,
) -> ChatResult:
    """
    Process a staff message and return the agent response.

    Flow:
    1. Check for user-initiated escalation phrases
    2. Retrieve relevant docs via RAG
    3. Build messages with context and call Claude
    4. Detect escalation signals in the response
    5. Return response (with optional ticket draft)
    """
    if not ANTHROPIC_API_KEY:
        return ChatResult(
            response="Support agent is not configured. ANTHROPIC_API_KEY is missing.",
            session_id=session_id or "error",
        )

    session = get_or_create_session(session_id)
    now_str = _now_iso()

    # Record the user message in transcript
    session.transcript.append(
        ConversationMessage(role="staff", content=message, timestamp=now_str)
    )

    # 1. Check for user-initiated escalation
    user_esc = detect_user_escalation_request(message)
    if user_esc:
        return await _handle_escalation(
            session, user_esc, library_id, library_name, l30_version,
            reporter_name, reporter_email, reporter_role,
        )

    # 2. Retrieve documentation
    chunks = await retrieve(db, message, library_version=l30_version, top_k=6)
    low_confidence = is_low_confidence(chunks)
    session.last_retrieval_low_confidence = low_confidence

    # Track referenced docs
    for c in chunks:
        if c.source_path not in session.referenced_doc_paths:
            session.referenced_doc_paths.append(c.source_path)

    # 3. Build the user message with context
    context_block = _build_context_message(chunks)
    user_content = f"{context_block}{message}" if context_block else message

    session.messages.append({"role": "user", "content": user_content})

    # 4. Call Claude
    system_prompt = _load_system_prompt()
    agent_text = await _call_claude(system_prompt, session.messages)

    # 5. Detect escalation in agent response
    agent_esc = detect_agent_escalation(agent_text)
    if agent_esc:
        clean_response = strip_escalation_marker(agent_text)
        session.messages.append({"role": "assistant", "content": clean_response})
        session.transcript.append(
            ConversationMessage(role="agent", content=clean_response, timestamp=_now_iso())
        )
        return await _handle_escalation(
            session, agent_esc, library_id, library_name, l30_version,
            reporter_name, reporter_email, reporter_role,
            agent_preamble=clean_response,
        )

    # Check for low-confidence heuristic escalation
    if low_confidence:
        session.turns_without_resolution += 1
    else:
        session.turns_without_resolution = 0

    lc_esc = detect_low_confidence_escalation(
        low_confidence, session.turns_without_resolution
    )
    if lc_esc:
        session.messages.append({"role": "assistant", "content": agent_text})
        session.transcript.append(
            ConversationMessage(role="agent", content=agent_text, timestamp=_now_iso())
        )
        return await _handle_escalation(
            session, lc_esc, library_id, library_name, l30_version,
            reporter_name, reporter_email, reporter_role,
            agent_preamble=agent_text,
        )

    # Normal response
    session.messages.append({"role": "assistant", "content": agent_text})
    session.transcript.append(
        ConversationMessage(role="agent", content=agent_text, timestamp=_now_iso())
    )

    return ChatResult(
        response=agent_text,
        session_id=session.session_id,
    )


async def _call_claude(system_prompt: str, messages: list[dict]) -> str:
    """Call the Anthropic Messages API."""
    # Trim context from older messages to stay within token limits.
    # Keep full context only on the last 2 user messages.
    trimmed = _trim_messages(messages)

    async with httpx.AsyncClient(timeout=120.0) as client:
        resp = await client.post(
            ANTHROPIC_API_URL,
            headers={
                "x-api-key": ANTHROPIC_API_KEY,
                "anthropic-version": "2023-06-01",
                "content-type": "application/json",
            },
            json={
                "model": CHAT_MODEL,
                "max_tokens": 1024,
                "temperature": 0.3,
                "system": system_prompt,
                "messages": trimmed,
            },
        )
        resp.raise_for_status()
        body = resp.json()

    text_parts = []
    for block in body.get("content", []):
        if block.get("type") == "text":
            text_parts.append(block.get("text", ""))
    return "".join(text_parts).strip()


def _trim_messages(messages: list[dict], keep_recent: int = 4) -> list[dict]:
    """
    For older messages, strip the <documentation_context> block to save tokens.
    Keep full context on the most recent `keep_recent` messages.
    """
    if len(messages) <= keep_recent:
        return list(messages)

    trimmed = []
    cutoff = len(messages) - keep_recent
    for i, msg in enumerate(messages):
        if i < cutoff and msg["role"] == "user":
            content = msg["content"]
            # Strip documentation context from older messages
            if "<documentation_context>" in content:
                idx = content.find("</documentation_context>")
                if idx != -1:
                    # Keep everything after the closing tag
                    after = content[idx + len("</documentation_context>"):].strip()
                    trimmed.append({"role": "user", "content": after})
                    continue
        trimmed.append(msg)
    return trimmed




async def _get_library_config_snapshot(db: AsyncSession) -> str:
    """Build a text summary of library settings for escalation tickets."""
    from ...models.library_branding import LibraryBranding
    from ...models.multi_branch import SystemSettings

    parts = []

    result = await db.execute(select(LibraryBranding).limit(1))
    branding_row = result.scalar_one_or_none()
    if branding_row:
        parts.append(f"Library: {branding_row.library_name}")
        if branding_row.phone:
            parts.append(f"Phone: {branding_row.phone}")
        if branding_row.contact_email:
            parts.append(f"Email: {branding_row.contact_email}")
        if branding_row.address_line1:
            addr = branding_row.address_line1
            if branding_row.address_line2:
                addr += f", {branding_row.address_line2}"
            parts.append(f"Address: {addr}")

    result = await db.execute(select(SystemSettings).limit(1))
    settings_row = result.scalar_one_or_none()
    if settings_row:
        parts.append(f"Loan period: {settings_row.default_loan_period_days} days")
        parts.append(f"Renewal limit: {settings_row.default_renewal_limit}")
        parts.append(f"Hold limit: {settings_row.default_hold_limit}")
        parts.append(f"Overdue fine: ${settings_row.default_overdue_fine_per_day}/day (max ${settings_row.default_max_fine})")
        parts.append(f"Hold pickup window: {settings_row.hold_pickup_days} days")
        if settings_row.fine_free_juvenile:
            parts.append("Fine-free for juveniles: Yes")
        parts.append(f"Self-registration: {"Yes" if settings_row.allow_self_registration else "No"}")
        parts.append(f"Card expiry: {settings_row.card_expiry_years} years")

    return "\n".join(parts) if parts else "(No library settings configured)"

async def _handle_escalation(
    session: ChatSession,
    signal: EscalationSignal,
    library_id: str,
    library_name: str,
    l30_version: str,
    reporter_name: Optional[str],
    reporter_email: Optional[str],
    reporter_role: Optional[str],
    agent_preamble: Optional[str] = None,
) -> ChatResult:
    """Generate a ticket draft and return it for staff review."""
    try:
        handoff = await build_handoff(
            signal=signal,
            library_id=library_id,
            library_name=library_name,
            l30_version=l30_version,
            transcript=session.transcript,
            library_config_snapshot="",  # TODO: pull from library settings
            referenced_doc_paths=session.referenced_doc_paths,
            reporter_name=reporter_name,
            reporter_email=reporter_email,
            reporter_role=reporter_role,
        )

        response_text = agent_preamble or ""
        if response_text:
            response_text += "\n\n"
        response_text += handoff.review_message

        return ChatResult(
            response=response_text,
            session_id=session.session_id,
            escalation_triggered=True,
            ticket_draft={
                "summary": handoff.draft.summary,
                "description": handoff.draft.description,
                "category": handoff.draft.category,
                "severity": handoff.draft.severity,
                "destination": handoff.draft.destination,
            },
            review_message=handoff.review_message,
        )
    except Exception as e:
        logger.error("Escalation failed: %s", e, exc_info=True)
        fallback = (
            "I was not able to generate a ticket draft automatically. "
            "Please describe your issue to the support team directly."
        )
        if agent_preamble:
            fallback = f"{agent_preamble}\n\n{fallback}"
        return ChatResult(
            response=fallback,
            session_id=session.session_id,
        )


def _now_iso() -> str:
    from datetime import datetime, timezone
    return datetime.now(timezone.utc).isoformat()
