# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Escalation handling.

Detects when the agent has decided to escalate, generates a draft ticket,
returns it for staff review, and persists on confirmation.

The agent itself does not write to the tickets table directly. It signals
escalation intent in its response, the application code catches that signal,
generates the draft, and shows it to the staff member for review.

Two ways to detect escalation:

1. Explicit signal: the agent response contains a marker like
   <<ESCALATE: reason>>. The application strips this from the displayed
   message and passes the reason to the ticket generator.

2. Inferred from behavior: if confidence is low (RAG retrieval is weak)
   or the staff member explicitly says "send this to support", the
   application escalates without waiting for the agent.

This module covers both paths.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Optional

from .ticket_generator import (
    ConversationMessage,
    TicketContext,
    TicketDraft,
    generate_draft,
    submit_ticket,
)


# Markers the agent can include in its response to signal escalation.
# Keep these specific so they are unlikely to appear in normal prose.
ESCALATE_PATTERN = re.compile(r"<<ESCALATE:\s*(.*?)>>", re.DOTALL)

# Phrases from the staff member that should trigger immediate escalation.
USER_ESCALATION_PHRASES = [
    "send this to support",
    "send to support",
    "escalate this",
    "i need a human",
    "talk to a person",
    "talk to support",
    "open a ticket",
    "file a ticket",
]


@dataclass
class EscalationSignal:
    """Why we decided to escalate."""
    reason: str
    triggered_by: str   # "agent" | "user" | "low_confidence" | "manual"


def detect_agent_escalation(agent_response: str) -> Optional[EscalationSignal]:
    """
    Look for the explicit escalation marker in the agent response.
    Returns a signal if found, None otherwise.
    """
    match = ESCALATE_PATTERN.search(agent_response)
    if not match:
        return None
    return EscalationSignal(
        reason=match.group(1).strip() or "Agent decided to escalate.",
        triggered_by="agent",
    )


def strip_escalation_marker(agent_response: str) -> str:
    """Remove the escalation marker from the response shown to the user."""
    return ESCALATE_PATTERN.sub("", agent_response).strip()


def detect_user_escalation_request(user_message: str) -> Optional[EscalationSignal]:
    """
    Did the staff member ask to escalate? Pre-empts the agent response.
    """
    lowered = user_message.lower()
    for phrase in USER_ESCALATION_PHRASES:
        if phrase in lowered:
            return EscalationSignal(
                reason=f"Staff member requested escalation: '{user_message.strip()}'",
                triggered_by="user",
            )
    return None


def detect_low_confidence_escalation(
    retrieval_was_low_confidence: bool,
    turns_without_resolution: int,
) -> Optional[EscalationSignal]:
    """
    Heuristic escalation: if RAG retrieval came back weak and the
    conversation has gone several turns without progress, escalate.
    """
    if retrieval_was_low_confidence and turns_without_resolution >= 2:
        return EscalationSignal(
            reason=(
                "Documentation retrieval was weak across multiple turns "
                "and the agent could not produce a confident answer."
            ),
            triggered_by="low_confidence",
        )
    return None


# ---------------------------------------------------------------------------
# End-to-end handoff flow
# ---------------------------------------------------------------------------

@dataclass
class HandoffResult:
    """What the application returns to the chat UI."""
    draft: TicketDraft
    signal: EscalationSignal
    review_message: str         # what the agent says to the user about the handoff


async def build_handoff(
    signal: EscalationSignal,
    library_id: str,
    library_name: str,
    l30_version: str,
    transcript: list[ConversationMessage],
    library_config_snapshot: str,
    referenced_doc_paths: list[str],
    reporter_name: Optional[str] = None,
    reporter_email: Optional[str] = None,
    reporter_role: Optional[str] = None,
) -> HandoffResult:
    """
    Run the full escalation flow: build context, generate the draft,
    construct the review message that goes back to the staff member.

    The chat UI takes the draft and shows it as an editable form.
    Staff confirms/edits, then calls confirm_handoff() to persist.

    Async because generate_draft() anonymizes PII before the external
    API call, which requires the async AnonymizationService.
    """
    ctx = TicketContext(
        library_id=library_id,
        library_name=library_name,
        l30_version=l30_version,
        escalation_reason=signal.reason,
        transcript=transcript,
        library_config_snapshot=library_config_snapshot,
        referenced_doc_paths=referenced_doc_paths,
        reporter_name=reporter_name,
        reporter_email=reporter_email,
        reporter_role=reporter_role,
    )

    draft = await generate_draft(ctx)

    review_message = _build_review_message(draft, signal)

    return HandoffResult(draft=draft, signal=signal, review_message=review_message)


def _build_review_message(draft: TicketDraft, signal: EscalationSignal) -> str:
    """
    The natural-language message the agent shows to the staff member when
    presenting the draft for review.
    """
    destination_label = {
        "library_team": "your library team",
        "l30_support": "L30 support",
    }.get(draft.destination, "the right team")

    lead = (
        "I am sending this to "
        f"{destination_label} so you do not have to repeat yourself. "
        "Here is what I am sending. Edit anything that is wrong, then confirm."
    )

    if draft.needs_review:
        review_note = (
            "\n\nA few fields you may want to double-check before submitting: "
            + ", ".join(draft.needs_review)
            + "."
        )
    else:
        review_note = ""

    return lead + review_note


async def confirm_handoff(
    db,
    ctx: TicketContext,
    edited_draft: TicketDraft,
) -> str:
    """
    Persist the staff member confirmed (and possibly edited) draft.
    Returns the public_id of the new ticket.
    """
    return await submit_ticket(db, ctx, edited_draft)
