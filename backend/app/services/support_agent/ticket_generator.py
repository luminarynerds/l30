# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Ticket draft generation.

When the support agent decides to escalate, this module takes the
conversation, the library context, and any docs the agent cited, and
asks Claude to produce a structured ticket draft. The staff member
reviews and edits before the draft is committed to the tickets table.
"""

from __future__ import annotations

import json
import os
import secrets
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Optional

import httpx
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from ..anonymization_service import AnonymizationService


ANTHROPIC_API_KEY = os.environ.get("ANTHROPIC_API_KEY")
ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages"
TICKET_MODEL = os.environ.get("L30_TICKET_MODEL", "claude-sonnet-4-6")

PROMPT_PATH = Path(__file__).parent / "prompts" / "ticket_generation.md"


@dataclass
class ConversationMessage:
    role: str           # "staff" | "agent"
    content: str
    timestamp: str


@dataclass
class TicketContext:
    """Everything the ticket generator needs about the conversation."""
    library_id: str
    library_name: str
    l30_version: str
    escalation_reason: str
    transcript: list[ConversationMessage]
    library_config_snapshot: str            # the same snapshot used by the agent
    referenced_doc_paths: list[str]         # source paths from RAG retrieval
    reporter_name: Optional[str] = None
    reporter_email: Optional[str] = None
    reporter_role: Optional[str] = None


@dataclass
class TicketDraft:
    """The structured draft Claude produces. Editable by the staff member."""
    summary: str
    description: str
    category: str                           # configuration | bug | integration | data | workflow | other
    severity: str                           # low | medium | high
    destination: str                        # library_team | l30_support
    attempted_steps: str = ""
    referenced_docs: list[str] = field(default_factory=list)
    config_excerpts: dict = field(default_factory=dict)
    needs_review: list[str] = field(default_factory=list)


VALID_CATEGORIES = {"configuration", "bug", "integration", "data", "workflow", "other"}
VALID_SEVERITIES = {"low", "medium", "high"}
VALID_DESTINATIONS = {"library_team", "l30_support"}


def _load_prompt() -> str:
    """Read the ticket prompt template from disk."""
    if not PROMPT_PATH.exists():
        raise FileNotFoundError(f"Ticket prompt not found at {PROMPT_PATH}")
    return PROMPT_PATH.read_text(encoding="utf-8")


def _format_transcript(transcript: list[ConversationMessage]) -> str:
    """Format the conversation as a clean readable transcript for the model."""
    lines = []
    for msg in transcript:
        speaker = "Staff" if msg.role == "staff" else "Agent"
        lines.append(f"[{msg.timestamp}] {speaker}: {msg.content}")
    return "\n".join(lines)


def _build_user_message(ctx: TicketContext) -> str:
    """Assemble all the context into a single user message for Claude."""
    parts = []
    parts.append(f"Library: {ctx.library_name} (ID: {ctx.library_id})")
    parts.append(f"L30 version: {ctx.l30_version}")
    parts.append(f"Why the agent escalated: {ctx.escalation_reason}")
    parts.append("")
    parts.append("--- Library configuration snapshot ---")
    parts.append(ctx.library_config_snapshot)
    parts.append("")
    parts.append("--- Conversation transcript ---")
    parts.append(_format_transcript(ctx.transcript))
    parts.append("")
    if ctx.referenced_doc_paths:
        parts.append("--- Documents the agent retrieved during this conversation ---")
        for path in ctx.referenced_doc_paths:
            parts.append(f"- {path}")
    else:
        parts.append("--- No documents were retrieved or cited during this conversation ---")
    parts.append("")
    parts.append("Produce the ticket JSON now.")
    return "\n".join(parts)


def _validate_draft(data: dict) -> TicketDraft:
    """Validate Claude response and coerce into a TicketDraft."""
    required = ["summary", "description", "category", "severity", "destination"]
    missing = [f for f in required if not data.get(f)]
    if missing:
        raise ValueError(f"Ticket draft missing required fields: {missing}")

    category = data["category"].strip().lower()
    if category not in VALID_CATEGORIES:
        # Do not fail hard; coerce to "other" and flag for review.
        data.setdefault("needs_review", []).append("category")
        category = "other"

    severity = data["severity"].strip().lower()
    if severity not in VALID_SEVERITIES:
        data.setdefault("needs_review", []).append("severity")
        severity = "medium"

    destination = data["destination"].strip().lower()
    if destination not in VALID_DESTINATIONS:
        # Default to platform when uncertain, they can re-route.
        data.setdefault("needs_review", []).append("destination")
        destination = "l30_support"

    return TicketDraft(
        summary=data["summary"].strip(),
        description=data["description"].strip(),
        category=category,
        severity=severity,
        destination=destination,
        attempted_steps=(data.get("attempted_steps") or "").strip(),
        referenced_docs=list(data.get("referenced_docs") or []),
        config_excerpts=dict(data.get("config_excerpts") or {}),
        needs_review=list(data.get("needs_review") or []),
    )


async def generate_draft(ctx: TicketContext) -> TicketDraft:
    """
    Call Claude to generate a structured ticket draft from a conversation.

    Returns a TicketDraft. Caller (the chat UI) shows this to the staff member
    for review before committing to the tickets table.
    """
    if not ANTHROPIC_API_KEY:
        raise RuntimeError("ANTHROPIC_API_KEY env var is required")

    system_prompt = _load_prompt()
    user_message = _build_user_message(ctx)

    # Scrub patron PII from the prompt BEFORE sending to external API.
    # The Anthropic API call is the first point where data leaves the
    # library's instance, so anonymization must happen here, not just
    # at persistence time.
    anonymizer = AnonymizationService()
    msg_result = await anonymizer.anonymize(user_message)
    user_message = msg_result.cleaned_text

    async with httpx.AsyncClient(timeout=60.0) as client:
        response = await client.post(
            ANTHROPIC_API_URL,
        headers={
            "x-api-key": ANTHROPIC_API_KEY,
            "anthropic-version": "2023-06-01",
            "content-type": "application/json",
        },
            json={
                "model": TICKET_MODEL,
                "max_tokens": 1500,
                "temperature": 0.0,    # Deterministic; same conversation -> same draft.
                "system": system_prompt,
                "messages": [
                    {"role": "user", "content": user_message},
                ],
            },
        )
    response.raise_for_status()
    body = response.json()

    # Extract the text content. Claude returns content as a list of blocks.
    content_text = ""
    for block in body.get("content", []):
        if block.get("type") == "text":
            content_text += block.get("text", "")
    content_text = content_text.strip()

    # Strip code fences if Claude added them despite instructions.
    if content_text.startswith("```"):
        # Remove opening fence (with or without language tag) and closing fence.
        lines = content_text.split("\n")
        if lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].startswith("```"):
            lines = lines[:-1]
        content_text = "\n".join(lines)

    try:
        data = json.loads(content_text)
    except json.JSONDecodeError as e:
        raise RuntimeError(
            f"Ticket generator did not return valid JSON. Raw output:\n{content_text}"
        ) from e

    return _validate_draft(data)


# ---------------------------------------------------------------------------
# Persistence
# ---------------------------------------------------------------------------

def _generate_public_id() -> str:
    """Short human-readable ticket ID, e.g. "L30-A4F2"."""
    return f"L30-{secrets.token_hex(2).upper()}"


async def submit_ticket(
    db: AsyncSession,
    ctx: TicketContext,
    draft: TicketDraft,
) -> str:
    """
    Persist the (possibly edited) draft to the tickets table.
    Returns the public_id of the created ticket.
    """
    public_id = _generate_public_id()

    # Scrub patron PII from transcript messages and AI-generated fields
    anonymizer = AnonymizationService()
    transcript_json = []
    transcript_results = []
    for m in ctx.transcript:
        result = await anonymizer.anonymize(m.content)
        transcript_results.append(result)
        transcript_json.append({
            "role": m.role,
            "content": result.cleaned_text,
            "timestamp": m.timestamp,
        })

    summary_result = await anonymizer.anonymize(draft.summary)
    desc_result = await anonymizer.anonymize(draft.description)
    steps_result = await anonymizer.anonymize(draft.attempted_steps or "")
    # Track whether Ollama NER was available for name detection.
    # If regex-only, patron names may survive scrubbing.
    all_results = [summary_result, desc_result, steps_result] + transcript_results
    ner_available = any(r.ollama_enhanced for r in all_results)
    config_cleaned = {}
    for k, v in (draft.config_excerpts or {}).items():
        r = await anonymizer.anonymize(str(v))
        config_cleaned[k] = r.cleaned_text

    await db.execute(
        text("""
            INSERT INTO agent_support_tickets (
                public_id, library_id, library_name, l30_version, destination,
                category, severity, summary, description,
                attempted_steps, referenced_docs, config_excerpts,
                conversation_transcript,
                reporter_name, reporter_email, reporter_role,
                status
            )
            VALUES (
                :public_id, :library_id, :library_name, :l30_version, :destination,
                :category, :severity, :summary, :description,
                :attempted_steps, :referenced_docs, :config_excerpts,
                :transcript,
                :reporter_name, :reporter_email, :reporter_role,
                'open'
            )
        """),
        {
            "public_id": public_id,
            "library_id": ctx.library_id,
            "library_name": ctx.library_name,
            "l30_version": ctx.l30_version,
            "destination": draft.destination,
            "category": draft.category,
            "severity": draft.severity,
            "summary": summary_result.cleaned_text,
            "description": desc_result.cleaned_text,
            "attempted_steps": steps_result.cleaned_text or None,
            "referenced_docs": draft.referenced_docs,
            "config_excerpts": json.dumps({
                **config_cleaned,
                "_scrub_metadata": {
                    "ner_available": ner_available,
                    "scrub_method": "regex+ner" if ner_available else "regex_only",
                },
            }),
            "transcript": json.dumps(transcript_json),
            "reporter_name": ctx.reporter_name,
            "reporter_email": ctx.reporter_email,
            "reporter_role": ctx.reporter_role,
        },
    )
    return public_id
