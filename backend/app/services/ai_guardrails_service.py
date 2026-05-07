# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""AI Guardrails enforcement service.

Applies content guardrails before and after every AI generation:
- Blocked topics: scans user prompts for blocked keywords
- Required disclaimers: appends/prepends text to AI responses
- Content filters: enforces length limits, strips URLs/code
- Response prefixes: adds a prefix to the system prompt
- Usage limits: checks per-role daily/hourly limits
- Model allowlist: validates the model is permitted
"""

import logging
import re
from datetime import datetime, timedelta, timezone
from typing import List, Optional, Tuple

from sqlalchemy import func, select, and_
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.ai_guardrails import AIGuardrail, AIModelAllowlist, AIUsageLimit, AIUsageLog

logger = logging.getLogger(__name__)


class GuardrailResult:
    """Result of guardrail evaluation."""

    def __init__(self):
        self.blocked = False
        self.block_reason: Optional[str] = None
        self.triggered_ids: List[int] = []
        self.system_prompt_additions: List[str] = []
        self.response_disclaimers: List[Tuple[str, str]] = []  # (text, position)
        self.max_response_length: Optional[int] = None
        self.block_urls = False
        self.block_code = False


async def check_prompt_guardrails(
    db: AsyncSession,
    prompt: str,
    tool_id: Optional[str] = None,
) -> GuardrailResult:
    """Check a user prompt against all enabled guardrails.

    Returns a GuardrailResult indicating whether to block, modify, or allow.
    """
    result = GuardrailResult()

    # Load all enabled guardrails, ordered by priority
    query = select(AIGuardrail).where(AIGuardrail.enabled == True).order_by(AIGuardrail.priority)
    guardrails = (await db.execute(query)).scalars().all()

    prompt_lower = prompt.lower()

    for guardrail in guardrails:
        # Check if this guardrail applies to this tool
        applies_to = guardrail.applies_to_tools or []
        if applies_to and tool_id and tool_id not in applies_to:
            continue

        config = guardrail.rule_config or {}

        if guardrail.rule_type == "blocked_topic":
            keywords = config.get("keywords", [])
            for keyword in keywords:
                if keyword.lower() in prompt_lower:
                    result.blocked = True
                    result.block_reason = config.get("message", "That topic is not available.")
                    result.triggered_ids.append(guardrail.id)
                    return result

        elif guardrail.rule_type == "response_prefix":
            prefix = config.get("text", "")
            if prefix:
                result.system_prompt_additions.append(prefix)
                result.triggered_ids.append(guardrail.id)

        elif guardrail.rule_type == "required_disclaimer":
            text = config.get("text", "")
            position = config.get("position", "append")
            if text:
                result.response_disclaimers.append((text, position))
                result.triggered_ids.append(guardrail.id)

        elif guardrail.rule_type == "content_filter":
            max_len = config.get("max_length")
            if max_len:
                result.max_response_length = max_len
            if config.get("block_urls"):
                result.block_urls = True
            if config.get("block_code"):
                result.block_code = True
            result.triggered_ids.append(guardrail.id)

    return result


def apply_youth_guardrails(
    guardrail_result: GuardrailResult,
    user,
) -> GuardrailResult:
    """Apply age-appropriate guardrails for youth patrons.

    For teens (13-17) and children: adds a system prompt note requesting
    age-appropriate responses and disables recommendation features that
    could leak reading patterns to other users.
    """
    if user is None:
        return guardrail_result

    is_teen = getattr(user, "is_teen", False)
    is_minor = getattr(user, "is_minor", False)

    if not is_teen and not is_minor:
        return guardrail_result

    guardrail_result.system_prompt_additions.append(
        "The current user is a minor. Keep all responses age-appropriate. "
        "Do not generate reading recommendations that reference or reveal "
        "this user's borrowing history, reading patterns, or hold list."
    )

    return guardrail_result


def apply_response_guardrails(
    response_text: str,
    guardrail_result: GuardrailResult,
) -> str:
    """Apply post-generation guardrails to the AI response."""
    text = response_text

    # Trim length
    if guardrail_result.max_response_length and len(text) > guardrail_result.max_response_length:
        text = text[:guardrail_result.max_response_length] + "..."

    # Strip URLs
    if guardrail_result.block_urls:
        text = re.sub(r'https?://\S+', '[link removed]', text)

    # Strip code blocks
    if guardrail_result.block_code:
        text = re.sub(r'```[\s\S]*?```', '[code removed]', text)
        text = re.sub(r'`[^`]+`', '[code removed]', text)

    # Add disclaimers
    for disclaimer_text, position in guardrail_result.response_disclaimers:
        if position == "prepend":
            text = f"{disclaimer_text}\n\n{text}"
        else:
            text = f"{text}\n\n{disclaimer_text}"

    return text


def build_guarded_system_prompt(
    original_prompt: str,
    guardrail_result: GuardrailResult,
) -> str:
    """Build the final system prompt with guardrail additions."""
    additions = guardrail_result.system_prompt_additions
    if not additions:
        return original_prompt

    prefix = " ".join(additions)
    return f"{prefix}\n\n{original_prompt}"


async def check_usage_limits(
    db: AsyncSession,
    user_id: int,
    user_role: str,
) -> Tuple[bool, Optional[str]]:
    """Check if a user has exceeded their AI usage limits.

    Returns (allowed, reason). If allowed=False, reason explains why.
    """
    # Get the limit for this role
    result = await db.execute(
        select(AIUsageLimit).where(
            and_(AIUsageLimit.role == user_role, AIUsageLimit.enabled == True)
        )
    )
    limit = result.scalar_one_or_none()

    if not limit:
        return True, None  # No limit configured = unlimited

    now = datetime.now(timezone.utc)

    # Check hourly limit
    hour_ago = now - timedelta(hours=1)
    hourly_count_result = await db.execute(
        select(func.count(AIUsageLog.id)).where(
            and_(
                AIUsageLog.user_id == user_id,
                AIUsageLog.created_at >= hour_ago,
                AIUsageLog.was_blocked == False,
            )
        )
    )
    hourly_count = hourly_count_result.scalar() or 0

    if hourly_count >= limit.hourly_limit:
        return False, f"Hourly AI usage limit reached ({limit.hourly_limit} requests/hour). Please try again later."

    # Check daily limit
    day_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    daily_count_result = await db.execute(
        select(func.count(AIUsageLog.id)).where(
            and_(
                AIUsageLog.user_id == user_id,
                AIUsageLog.created_at >= day_start,
                AIUsageLog.was_blocked == False,
            )
        )
    )
    daily_count = daily_count_result.scalar() or 0

    if daily_count >= limit.daily_limit:
        return False, f"Daily AI usage limit reached ({limit.daily_limit} requests/day). Please try again tomorrow."

    return True, None


async def check_model_allowed(
    db: AsyncSession,
    model_name: str,
) -> Tuple[bool, Optional[str]]:
    """Check if a model is on the allowlist.

    If no allowlist entries exist, all models are allowed (open mode).
    """
    # Check if any entries exist at all
    count_result = await db.execute(
        select(func.count(AIModelAllowlist.id)).where(AIModelAllowlist.enabled == True)
    )
    total = count_result.scalar() or 0

    if total == 0:
        return True, None  # No allowlist = all allowed

    # Check if this specific model is allowed
    result = await db.execute(
        select(AIModelAllowlist).where(
            and_(
                AIModelAllowlist.model_name == model_name,
                AIModelAllowlist.enabled == True,
            )
        )
    )
    allowed_model = result.scalar_one_or_none()

    if not allowed_model:
        return False, f"Model '{model_name}' is not on the approved model list."

    return True, None


async def log_ai_usage(
    db: AsyncSession,
    user_id: Optional[int],
    tool_id: Optional[str],
    model_used: Optional[str],
    prompt: str,
    response: Optional[str],
    generation_time_ms: Optional[int],
    prompt_tokens: int = 0,
    completion_tokens: int = 0,
    guardrail_result: Optional[GuardrailResult] = None,
    success: bool = True,
    error_message: Optional[str] = None,
    system_prompt: Optional[str] = None,
) -> AIUsageLog:
    """Log an AI usage event for audit purposes."""
    log = AIUsageLog(
        user_id=user_id,
        tool_id=tool_id,
        model_used=model_used,
        prompt_preview=prompt[:500] if prompt else None,
        system_prompt_used=system_prompt,
        response_preview=response[:500] if response else None,
        generation_time_ms=generation_time_ms,
        prompt_tokens=prompt_tokens,
        completion_tokens=completion_tokens,
        guardrails_triggered=guardrail_result.triggered_ids if guardrail_result else [],
        was_blocked=guardrail_result.blocked if guardrail_result else False,
        block_reason=guardrail_result.block_reason if guardrail_result else None,
        success=success,
        error_message=error_message,
    )
    db.add(log)
    await db.flush()
    return log
