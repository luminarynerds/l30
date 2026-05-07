# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Tests for vetting pipeline data models."""
import pytest
from app.services.vetting.models import TrackResult, TrackStatus, PipelineResult


def test_track_result_pass():
    r = TrackResult(track="plagiarism", status=TrackStatus.PASS, score=5.0)
    assert r.track == "plagiarism"
    assert r.status == TrackStatus.PASS
    assert r.score == 5.0
    assert r.details == {}
    assert r.error is None


def test_track_result_fail_with_details():
    r = TrackResult(
        track="cover_art",
        status=TrackStatus.FAIL,
        score=None,
        details={"matches": [{"url": "http://example.com/img.jpg"}]},
    )
    assert r.status == TrackStatus.FAIL
    assert len(r.details["matches"]) == 1


def test_track_result_error():
    r = TrackResult(track="content", status=TrackStatus.ERROR, error="Ollama timeout")
    assert r.status == TrackStatus.ERROR
    assert r.error == "Ollama timeout"


def test_track_result_skipped():
    r = TrackResult(track="plagiarism", status=TrackStatus.SKIPPED, error="API key not configured")
    assert r.status == TrackStatus.SKIPPED


def test_pipeline_result():
    tracks = [
        TrackResult(track="plagiarism", status=TrackStatus.PASS, score=5.0),
        TrackResult(track="content", status=TrackStatus.PASS, score=82.0),
    ]
    pr = PipelineResult(traffic_light="green", tracks=tracks, dedup_flagged=False)
    assert pr.traffic_light == "green"
    assert len(pr.tracks) == 2
    assert pr.dedup_flagged is False


def test_pipeline_result_to_dict():
    tracks = [
        TrackResult(track="plagiarism", status=TrackStatus.PASS, score=5.0, details={"sources": []}),
        TrackResult(track="content", status=TrackStatus.FLAG, score=55.0, details={"notes": "borderline"}),
    ]
    pr = PipelineResult(traffic_light="yellow", tracks=tracks, dedup_flagged=False)
    d = pr.to_storage_dict()
    assert d["traffic_light"] == "yellow"
    assert d["plagiarism"]["status"] == "pass"
    assert d["plagiarism"]["score"] == 5.0
    assert d["content"]["status"] == "flag"
    assert d["content"]["details"]["notes"] == "borderline"


def test_ai_unavailable_when_content_errors():
    tracks = [
        TrackResult(track="plagiarism", status=TrackStatus.PASS, score=5.0),
        TrackResult(track="content", status=TrackStatus.ERROR, error="Ollama timeout"),
    ]
    pr = PipelineResult(traffic_light="yellow", tracks=tracks)
    assert pr.ai_unavailable is True
    d = pr.to_storage_dict()
    assert d["ai_unavailable"] is True


def test_ai_available_when_content_passes():
    tracks = [
        TrackResult(track="content", status=TrackStatus.PASS, score=80.0),
    ]
    pr = PipelineResult(traffic_light="green", tracks=tracks)
    assert pr.ai_unavailable is False
    assert "ai_unavailable" not in pr.to_storage_dict()


def test_pipeline_result_stores_content_hash():
    pr = PipelineResult(
        traffic_light="green", tracks=[], content_text_hash="abc123def456"
    )
    assert pr.content_text_hash == "abc123def456"
