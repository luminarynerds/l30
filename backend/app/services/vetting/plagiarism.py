# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Copyleaks plagiarism detection service.

Spec Section 4.2 Track 1: Full text checked against web + published works.
Returns match percentage and matched source URLs.
Degrades gracefully when API key not configured.
"""
from __future__ import annotations

import base64
import logging
import uuid

import httpx

from .models import TrackResult, TrackStatus
from ...core.config import get_settings

logger = logging.getLogger(__name__)

POLL_INTERVAL = 10  # seconds
POLL_TIMEOUT = 300  # 5 minutes max wait


class PlagiarismService:
    """Copyleaks API v3 client for plagiarism detection."""

    def __init__(
        self,
        api_key: str | None = None,
        email: str | None = None,
        base_url: str | None = None,
    ):
        settings = get_settings()
        self.api_key = api_key if api_key is not None else settings.copyleaks_api_key
        self.email = email if email is not None else settings.copyleaks_email
        self.base_url = base_url or settings.copyleaks_base_url
        self._token: str | None = None

    @property
    def is_configured(self) -> bool:
        return bool(self.api_key and self.email)

    async def check(self, full_text: str) -> TrackResult:
        if not self.is_configured:
            return TrackResult(
                track="plagiarism",
                status=TrackStatus.SKIPPED,
                error="Copyleaks API not configured",
            )

        if not full_text.strip():
            return TrackResult(
                track="plagiarism",
                status=TrackStatus.SKIPPED,
                error="Empty text — nothing to check",
            )

        try:
            results = await self._submit_and_poll(full_text)
            return self._parse_results(results)
        except Exception as e:
            logger.error("Plagiarism check failed: %s", e)
            return TrackResult(
                track="plagiarism",
                status=TrackStatus.ERROR,
                error=str(e),
            )

    async def _login(self) -> str:
        """Authenticate with Copyleaks API. Returns access token."""
        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.post(
                f"{self.base_url}/v3/account/login/api",
                json={"email": self.email, "key": self.api_key},
            )
            resp.raise_for_status()
            data = resp.json()
            return data["access_token"]

    async def _submit_and_poll(self, text: str) -> dict:
        """Submit text for scanning and poll until complete."""
        import asyncio

        if not self._token:
            self._token = await self._login()

        scan_id = str(uuid.uuid4())
        headers = {"Authorization": f"Bearer {self._token}"}

        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.put(
                f"https://api.copyleaks.com/v3/scans/submit/file/{scan_id}",
                headers=headers,
                json={
                    "base64": base64.b64encode(text.encode()).decode(),
                    "filename": "submission.txt",
                    "properties": {
                        "sandbox": False,
                        "filters": {"minCopiedWords": 10},
                    },
                },
            )
            resp.raise_for_status()

            elapsed = 0
            while elapsed < POLL_TIMEOUT:
                await asyncio.sleep(POLL_INTERVAL)
                elapsed += POLL_INTERVAL

                status_resp = await client.get(
                    f"https://api.copyleaks.com/v3/scans/{scan_id}/status",
                    headers=headers,
                )
                status_data = status_resp.json()

                if status_data.get("status") == "Completed":
                    result_resp = await client.post(
                        f"https://api.copyleaks.com/v3/scans/{scan_id}/export",
                        headers=headers,
                        json={"results": [{"verb": "GET"}]},
                    )
                    return result_resp.json()

                if status_data.get("status") == "Error":
                    raise RuntimeError(f"Copyleaks scan failed: {status_data}")

            raise TimeoutError(f"Copyleaks scan timed out after {POLL_TIMEOUT}s")

    def _parse_results(self, data: dict) -> TrackResult:
        settings = get_settings()
        stats = data.get("statistics", {})
        total_words = data.get("scannedDocument", {}).get("totalWords", 1)
        identical = stats.get("identicalWords", 0)
        similar = stats.get("similarWords", 0)
        match_pct = ((identical + similar) / max(total_words, 1)) * 100

        sources = []
        for result_list in [
            data.get("results", {}).get("internet", []),
            data.get("results", {}).get("database", []),
        ]:
            for match in result_list:
                sources.append({
                    "url": match.get("url", ""),
                    "matched_words": match.get("matchedWords", 0),
                })

        if match_pct >= settings.vetting_plagiarism_red:
            status = TrackStatus.FAIL
        elif match_pct >= settings.vetting_plagiarism_green:
            status = TrackStatus.FLAG
        else:
            status = TrackStatus.PASS

        return TrackResult(
            track="plagiarism",
            status=status,
            score=round(match_pct, 1),
            details={"matched_sources": sources, "provider": "copyleaks"},
        )
