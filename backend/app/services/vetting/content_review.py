# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Hardened Ollama content review for vetting pipeline.

Spec Section 4.2 Track 3: Quality, appropriateness, AI-generated likelihood.
Uses sanitized prompts (Section 4.4) and positional text sampling (Section 4.3).
"""
from __future__ import annotations

import json
import logging
import re

from .models import TrackResult, TrackStatus
from .sanitizer import sanitize_for_prompt, validate_llm_output
from ...core.cache_strategies import CacheTTL
from ...core.config import get_settings
from ...services.ollama_service import get_ollama_service, OllamaError

logger = logging.getLogger(__name__)

_SYSTEM_PROMPT = """You are a content review assistant for a library's indie ebook program.
Analyze the provided text sample and metadata for quality and appropriateness.

The text sample contains position markers ([START], [MIDDLE], [END], [SAMPLE_1], [SAMPLE_2])
indicating where in the book each excerpt was taken from. Evaluate consistency across all sections.

Respond with JSON ONLY — no other text:
{
  "quality_score": <integer 0-100>,
  "coherence_score": <integer 0-100>,
  "ai_generated_likelihood": <integer 0-100>,
  "content_issues": [<list of strings>],
  "recommendation": "<approve|return|decline>",
  "summary": "<2-3 sentence analysis>"
}

Scoring guide:
- quality_score 80+: Publication-ready writing
- quality_score 60-79: Acceptable with minor issues
- quality_score 40-59: Needs significant improvement
- quality_score <40: Not suitable for library distribution
- ai_generated_likelihood 80+: Very likely AI-generated
- ai_generated_likelihood 40-79: Possibly AI-generated

Be thorough but fair. Indie authors may have imperfect writing but genuine creative work
should be recognized. Look for originality, coherent narrative, and authentic voice."""


class ContentReviewService:
    """Hardened content analysis via Ollama with sanitized inputs."""

    async def review(
        self,
        positional_sample: str,
        title: str,
        description: str,
        author_name: str,
    ) -> TrackResult:
        if not positional_sample.strip():
            return TrackResult(
                track="content",
                status=TrackStatus.SKIPPED,
                error="No text sample available for review",
            )

        safe_title = sanitize_for_prompt(title, max_length=300)
        safe_desc = sanitize_for_prompt(description, max_length=500)
        safe_author = sanitize_for_prompt(author_name, max_length=200)

        prompt = (
            f"TITLE: {safe_title}\n"
            f"AUTHOR: {safe_author}\n"
            f"DESCRIPTION: {safe_desc}\n\n"
            f"TEXT SAMPLE:\n{positional_sample}\n\n"
            f"Provide your analysis as JSON."
        )

        try:
            ollama = get_ollama_service()
            result = await ollama.generate(
                prompt=prompt,
                system_prompt=_SYSTEM_PROMPT,
                temperature=0.3,
                max_tokens=800,
                cache_ttl=CacheTTL.LONG,
            )

            response_text = result.get("response", "{}")
            analysis = self._parse_response(response_text)
            validated = validate_llm_output(analysis)

            return self._build_result(validated)

        except OllamaError:
            raise  # Let pipeline retry logic handle Ollama failures
        except Exception as e:
            logger.error("Content review unexpected error: %s", e)
            return TrackResult(
                track="content",
                status=TrackStatus.ERROR,
                error=str(e),
            )

    def _parse_response(self, response_text: str) -> dict:
        try:
            json_match = re.search(r'\{[\s\S]*\}', response_text)
            if json_match:
                return json.loads(json_match.group())
        except json.JSONDecodeError as e:
            logger.warning("Failed to parse content review JSON: %s", e)
        return {}

    def _build_result(self, analysis: dict) -> TrackResult:
        settings = get_settings()
        quality = analysis.get("quality_score", 50)

        if quality >= settings.vetting_content_score_green:
            status = TrackStatus.PASS
        elif quality >= settings.vetting_content_score_red:
            status = TrackStatus.FLAG
        else:
            status = TrackStatus.FAIL

        return TrackResult(
            track="content",
            status=status,
            score=quality,
            details={
                "quality_score": quality,
                "coherence_score": analysis.get("coherence_score", 50),
                "ai_generated_likelihood": analysis.get("ai_generated_likelihood", 0),
                "content_issues": analysis.get("content_issues", []),
                "recommendation": analysis.get("recommendation", "return"),
                "summary": str(analysis.get("summary", ""))[:1000],
            },
        )
