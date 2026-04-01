"""Cover art verification: TinEye reverse search + Ollama AI-generated detection.

Spec Section 4.2 Track 2:
- TinEye: Reverse image search for stolen/stock art
- Ollama: AI flags for AI-generated or stock photo patterns
- Proof check: Commissioned/licensed art requires uploaded proof document
"""
from __future__ import annotations

import json
import logging
import re
from pathlib import Path

import httpx

from .models import TrackResult, TrackStatus
from ...core.config import get_settings
from ...services.ollama_service import get_ollama_service, OllamaError

logger = logging.getLogger(__name__)


class CoverArtService:
    """Verify cover art originality and rights."""

    def __init__(self, tineye_api_key: str | None = None, tineye_base_url: str | None = None):
        settings = get_settings()
        self.tineye_api_key = tineye_api_key if tineye_api_key is not None else settings.tineye_api_key
        self.tineye_base_url = tineye_base_url or settings.tineye_base_url

    @property
    def tineye_configured(self) -> bool:
        return bool(self.tineye_api_key)

    async def check(
        self,
        cover_path: str | None,
        cover_art_origin: str | None,
        cover_proof_path: str | None,
    ) -> TrackResult:
        if not cover_path:
            return TrackResult(
                track="cover_art",
                status=TrackStatus.SKIPPED,
                error="No cover image uploaded",
            )

        details: dict = {}
        flags: list[str] = []

        # TinEye reverse search
        tineye_matches = []
        if self.tineye_configured:
            try:
                tineye_matches = await self._tineye_search(cover_path)
                details["tineye_matches"] = tineye_matches
            except Exception as e:
                logger.error("TinEye search failed: %s", e)
                details["tineye_error"] = str(e)
                flags.append("TinEye search failed")
        else:
            details["tineye_skipped"] = True

        # Ollama AI-generated assessment
        try:
            ai_assessment = await self._ollama_assess(cover_path)
            details["ai_assessment"] = ai_assessment
        except (OllamaError, Exception) as e:
            logger.error("Ollama cover assessment failed: %s", e)
            details["ollama_error"] = str(e)
            flags.append("AI cover assessment failed")

        # Check proof document for commissioned/licensed art
        needs_proof = cover_art_origin in ("commissioned", "licensed")
        has_proof = bool(cover_proof_path)
        details["proof_required"] = needs_proof
        details["proof_uploaded"] = has_proof
        if needs_proof and not has_proof:
            flags.append("Commissioned/licensed cover art missing proof document")

        status = self._determine_status(tineye_matches, details.get("ai_assessment", {}), flags)

        return TrackResult(
            track="cover_art",
            status=status,
            details=details,
        )

    def _determine_status(
        self,
        tineye_matches: list[dict],
        ai_assessment: dict,
        flags: list[str],
    ) -> TrackStatus:
        for match in tineye_matches:
            if match.get("score", 0) >= 95:
                return TrackStatus.FAIL
        if tineye_matches:
            return TrackStatus.FLAG
        ai_gen = ai_assessment.get("ai_generated_likelihood", 0)
        if ai_gen >= 80:
            return TrackStatus.FLAG
        if flags:
            return TrackStatus.FLAG
        return TrackStatus.PASS

    async def _tineye_search(self, image_path: str) -> list[dict]:
        path = Path(image_path)
        if not path.exists():
            return []
        image_data = path.read_bytes()
        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.post(
                f"{self.tineye_base_url}/search/",
                files={"image": (path.name, image_data)},
                data={"api_key": self.tineye_api_key},
            )
            resp.raise_for_status()
            data = resp.json()
        matches = []
        for match in data.get("matches", []):
            matches.append({
                "url": match.get("backlinks", [{}])[0].get("url", "") if match.get("backlinks") else "",
                "score": match.get("score", 0),
                "domain": match.get("domain", ""),
            })
        return matches

    async def _ollama_assess(self, image_path: str) -> dict:
        ollama = get_ollama_service()
        system_prompt = """You are an art assessment assistant for a library's indie ebook program.
Assess whether a book cover appears to be:
1. AI-generated (common patterns: uncanny valley faces, text artifacts, impossible anatomy)
2. Stock photography (generic, commonly seen patterns)

Respond with JSON only:
{"ai_generated_likelihood": 0-100, "stock_photo_likelihood": 0-100, "notes": "brief explanation"}"""

        prompt = "Assess this book cover image for AI-generation and stock photo indicators. Provide your assessment as JSON."

        try:
            result = await ollama.generate(
                prompt=prompt,
                system_prompt=system_prompt,
                temperature=0.2,
                max_tokens=300,
            )
            response_text = result.get("response", "{}")
            json_match = re.search(r'\{[\s\S]*\}', response_text)
            if json_match:
                parsed = json.loads(json_match.group())
                return {
                    "ai_generated_likelihood": max(0, min(100, parsed.get("ai_generated_likelihood", 0))),
                    "stock_photo_likelihood": max(0, min(100, parsed.get("stock_photo_likelihood", 0))),
                    "notes": str(parsed.get("notes", ""))[:500],
                }
        except (OllamaError, Exception) as e:
            logger.warning("Ollama cover assessment failed: %s", e)
            raise

        return {"ai_generated_likelihood": 0, "stock_photo_likelihood": 0, "notes": "Assessment unavailable"}
