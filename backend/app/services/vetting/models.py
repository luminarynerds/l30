# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Data models for vetting pipeline track results."""
from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum


class TrackStatus(str, Enum):
    PASS = "pass"
    FLAG = "flag"
    FAIL = "fail"
    ERROR = "error"
    SKIPPED = "skipped"


@dataclass
class TrackResult:
    track: str
    status: TrackStatus
    score: float | None = None
    details: dict = field(default_factory=dict)
    error: str | None = None


@dataclass
class PipelineResult:
    traffic_light: str  # "green", "yellow", "red"
    tracks: list[TrackResult] = field(default_factory=list)
    dedup_flagged: bool = False
    dedup_similar_id: int | None = None
    content_text_hash: str | None = None  # SimHash computed during pipeline run

    @property
    def ai_unavailable(self) -> bool:
        ollama_tracks = {"content", "cover_art"}
        return any(
            t.track in ollama_tracks and t.status == TrackStatus.ERROR
            for t in self.tracks
        )

    def to_storage_dict(self) -> dict:
        result = {"traffic_light": self.traffic_light}
        if self.ai_unavailable:
            result["ai_unavailable"] = True
        if self.dedup_flagged:
            result["dedup"] = {
                "flagged": True,
                "similar_ebook_id": self.dedup_similar_id,
            }
        for t in self.tracks:
            result[t.track] = {
                "status": str(t.status),
                "score": t.score,
                "details": t.details,
            }
            if t.error:
                result[t.track]["error"] = t.error
        return result
