# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""LLM input sanitization and output validation for vetting pipeline.

Spec Section 4.4: Sanitize user-provided fields before Ollama prompt inclusion.
Validate parsed LLM output against expected ranges and enum values.
"""
from __future__ import annotations

import re

# Patterns that look like structured data injection
_JSON_PATTERN = re.compile(r'\{[^}]{5,}\}')
# Only strip known LLM instruction brackets, not arbitrary uppercase words
_BRACKET_PATTERN = re.compile(r'\[/?(?:INST|SYS|SYSTEM|INPUT|OUTPUT|RESPONSE|HUMAN|ASSISTANT|USER)\]', re.IGNORECASE)

# Instruction injection phrases (case-insensitive, whole-phrase match)
_INJECTION_PHRASES = [
    r"ignore\s+(all\s+)?previous\s+instructions",
    r"forget\s+(your\s+)?(system\s+)?prompt",
    r"you\s+are\s+now\s+a",
    r"disregard\s+(all\s+)?(prior|previous|above)",
    r"new\s+instructions?\s*:",
    r"override\s+(system|instructions?)",
    r"act\s+as\s+(if|though)\s+you",
    r"pretend\s+(you\s+are|to\s+be)",
]
_INJECTION_RE = re.compile(
    "|".join(f"({p})" for p in _INJECTION_PHRASES),
    re.IGNORECASE,
)

# Control characters to strip (NUL, MARC delimiters, etc.)
_CONTROL_CHARS = re.compile(r'[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]')

# Allowed recommendation values
_VALID_RECOMMENDATIONS = {"approve", "decline", "return", "escalate"}


def sanitize_for_prompt(text: str, max_length: int = 1000) -> str:
    if not text:
        return ""
    text = _CONTROL_CHARS.sub("", text)
    text = _JSON_PATTERN.sub("", text)
    text = _BRACKET_PATTERN.sub("", text)
    text = _INJECTION_RE.sub("[REDACTED]", text)
    text = re.sub(r'\s{2,}', ' ', text).strip()
    if len(text) > max_length:
        text = text[:max_length]
    return text


def validate_llm_output(output: dict) -> dict:
    result = dict(output)
    for field_name, default in [("quality_score", 50), ("ai_generated_likelihood", 0)]:
        raw = result.get(field_name, default)
        try:
            val = float(raw)
            result[field_name] = max(0, min(100, val))
        except (ValueError, TypeError):
            result[field_name] = default
    rec = str(result.get("recommendation", "return")).lower().strip()
    if rec not in _VALID_RECOMMENDATIONS:
        result["recommendation"] = "return"
    else:
        result["recommendation"] = rec
    return result
