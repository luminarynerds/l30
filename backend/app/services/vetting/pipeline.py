# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Vetting pipeline orchestrator.

Runs the full automated review pipeline for an indie ebook submission:
1. Extract full text + compute SimHash
2. Dedup gate (compare SimHash)
3. Parallel fan-out: plagiarism, cover art, content review, accessibility
4. AI failure rate monitoring (spec 4.5, 8.6)
5. Traffic light aggregation
6. Return PipelineResult for storage

Spec Sections 4.1-4.6, 8.6.
"""
from __future__ import annotations

import asyncio
import logging

from .models import PipelineResult, TrackResult, TrackStatus
from .text_sampler import extract_full_text, extract_positional_sample
from .dedup import compute_simhash, find_near_duplicate
from .plagiarism import PlagiarismService
from .cover_art import CoverArtService
from .content_review import ContentReviewService
from .accessibility import AccessibilityService
from .traffic_light import compute_traffic_light
from ...core.config import get_settings
from ...services.ollama_service import OllamaError

logger = logging.getLogger(__name__)

# Retry config for Ollama-dependent tracks (spec 4.5)
OLLAMA_MAX_RETRIES = 3
OLLAMA_RETRY_DELAYS = (60, 300, 900)  # 1 min, 5 min, 15 min

# AI failure rate monitoring keys (spec 8.6)
REDIS_AI_ATTEMPTS_KEY = "vetting:ai_attempts_24h"
REDIS_AI_FAILURES_KEY = "vetting:ai_failures_24h"
REDIS_AI_TTL = 86400  # 24 hours
AI_FAILURE_RATE_THRESHOLD = 0.20
AI_FAILURE_MIN_ATTEMPTS = 5


class VettingPipeline:
    """Orchestrate the full automated review pipeline."""

    def __init__(self):
        self.plagiarism_service = PlagiarismService()
        self.cover_art_service = CoverArtService()
        self.content_review_service = ContentReviewService()
        self.accessibility_service = AccessibilityService()

    async def run(
        self,
        ebook_id: int,
        file_path: str,
        file_format: str,
        cover_path: str | None,
        cover_art_origin: str | None,
        cover_proof_path: str | None,
        title: str,
        description: str,
        author_name: str,
        db=None,
        redis=None,
    ) -> PipelineResult:
        # Check AI failure rate before starting (spec 8.6)
        ai_paused = await self._check_ai_failure_rate(redis)

        # Step 1: Extract full text + compute SimHash
        full_text = await extract_full_text(file_path, file_format)
        positional_sample = extract_positional_sample(full_text)
        content_hash = compute_simhash(full_text) if full_text else None

        # Step 2: Dedup gate
        dedup_flagged, similar_id, similarity = await self._run_dedup(
            content_hash, ebook_id, db
        )

        # Step 3: Parallel fan-out of all tracks
        tracks = await self._run_tracks(
            full_text=full_text,
            positional_sample=positional_sample,
            cover_path=cover_path,
            cover_art_origin=cover_art_origin,
            cover_proof_path=cover_proof_path,
            title=title,
            description=description,
            author_name=author_name,
            file_path=file_path,
            file_format=file_format,
            ai_paused=ai_paused,
        )

        # Step 4: Update AI failure rate counters
        await self._update_ai_failure_counters(tracks, redis)

        # Step 5: Traffic light aggregation
        light = compute_traffic_light(tracks, dedup_flagged=dedup_flagged)

        return PipelineResult(
            traffic_light=light,
            tracks=tracks,
            dedup_flagged=dedup_flagged,
            dedup_similar_id=similar_id,
            content_text_hash=content_hash,
        )

    async def _check_ai_failure_rate(self, redis) -> bool:
        if not redis:
            return False
        try:
            attempts = int(await redis.get(REDIS_AI_ATTEMPTS_KEY) or 0)
            failures = int(await redis.get(REDIS_AI_FAILURES_KEY) or 0)
            if attempts >= AI_FAILURE_MIN_ATTEMPTS:
                rate = failures / attempts
                if rate > AI_FAILURE_RATE_THRESHOLD:
                    logger.warning(
                        "AI failure rate %.0f%% exceeds threshold — pausing AI tracks",
                        rate * 100,
                    )
                    return True
        except Exception as e:
            logger.warning("Failed to check AI failure rate: %s", e)
        return False

    async def _update_ai_failure_counters(self, tracks: list[TrackResult], redis) -> None:
        if not redis:
            return
        ollama_tracks = [t for t in tracks if t.track in ("content", "cover_art")]
        if not ollama_tracks:
            return
        try:
            pipe = redis.pipeline()
            for t in ollama_tracks:
                pipe.incr(REDIS_AI_ATTEMPTS_KEY)
                pipe.expire(REDIS_AI_ATTEMPTS_KEY, REDIS_AI_TTL)
                if t.status == TrackStatus.ERROR:
                    pipe.incr(REDIS_AI_FAILURES_KEY)
                    pipe.expire(REDIS_AI_FAILURES_KEY, REDIS_AI_TTL)
            await pipe.execute()
        except Exception as e:
            logger.warning("Failed to update AI failure counters: %s", e)

    async def _run_dedup(
        self,
        content_hash: str | None,
        ebook_id: int,
        db=None,
    ) -> tuple[bool, int | None, float]:
        if not content_hash or not db:
            return False, None, 0.0
        try:
            settings = get_settings()
            flagged, similar_id, sim = await find_near_duplicate(
                content_hash, db,
                threshold=settings.vetting_dedup_threshold,
                exclude_ebook_id=ebook_id,
            )
            return flagged, similar_id, sim
        except Exception as e:
            logger.error("Dedup check failed for ebook %d: %s", ebook_id, e)
            return False, None, 0.0

    async def _run_tracks(
        self,
        full_text: str,
        positional_sample: str,
        cover_path: str | None,
        cover_art_origin: str | None,
        cover_proof_path: str | None,
        title: str,
        description: str,
        author_name: str,
        file_path: str,
        file_format: str,
        ai_paused: bool = False,
    ) -> list[TrackResult]:
        if ai_paused:
            paused_msg = "AI reviews paused due to high failure rate"
            tasks = [
                self._run_plagiarism(full_text),
                self._skipped_track("cover_art", paused_msg),
                self._skipped_track("content", paused_msg),
                self._run_accessibility(file_path, file_format),
            ]
        else:
            tasks = [
                self._run_plagiarism(full_text),
                self._run_cover_art(cover_path, cover_art_origin, cover_proof_path),
                self._run_content_review(positional_sample, title, description, author_name),
                self._run_accessibility(file_path, file_format),
            ]

        results = await asyncio.gather(*tasks, return_exceptions=True)

        track_results = []
        track_names = ["plagiarism", "cover_art", "content", "accessibility"]
        for i, result in enumerate(results):
            if isinstance(result, Exception):
                logger.error("Track %s raised exception: %s", track_names[i], result)
                track_results.append(TrackResult(
                    track=track_names[i],
                    status=TrackStatus.ERROR,
                    error=str(result),
                ))
            else:
                track_results.append(result)

        return track_results

    async def _run_plagiarism(self, full_text: str) -> TrackResult:
        return await self.plagiarism_service.check(full_text)

    async def _run_cover_art(
        self,
        cover_path: str | None,
        cover_art_origin: str | None,
        cover_proof_path: str | None,
    ) -> TrackResult:
        return await self.cover_art_service.check(cover_path, cover_art_origin, cover_proof_path)

    async def _run_content_review(
        self,
        positional_sample: str,
        title: str,
        description: str,
        author_name: str,
    ) -> TrackResult:
        """Run content review with Ollama retry logic (spec 4.5)."""
        last_error = None
        for attempt in range(OLLAMA_MAX_RETRIES + 1):
            try:
                return await self.content_review_service.review(
                    positional_sample, title, description, author_name
                )
            except OllamaError as e:
                last_error = e
                if attempt < OLLAMA_MAX_RETRIES:
                    delay = OLLAMA_RETRY_DELAYS[attempt]
                    logger.warning(
                        "Content review attempt %d failed, retrying in %ds: %s",
                        attempt + 1, delay, e,
                    )
                    await asyncio.sleep(delay)

        return TrackResult(
            track="content",
            status=TrackStatus.ERROR,
            error=f"Ollama unavailable after {OLLAMA_MAX_RETRIES + 1} attempts: {last_error}",
        )

    async def _run_accessibility(self, file_path: str, file_format: str) -> TrackResult:
        return await self.accessibility_service.check(file_path, file_format)

    @staticmethod
    async def _skipped_track(track: str, reason: str) -> TrackResult:
        return TrackResult(track=track, status=TrackStatus.SKIPPED, error=reason)
