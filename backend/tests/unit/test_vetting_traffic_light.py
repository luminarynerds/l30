# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Tests for traffic light aggregation."""
import pytest
from app.services.vetting.models import TrackResult, TrackStatus
from app.services.vetting.traffic_light import compute_traffic_light


def _result(track: str, status: TrackStatus, score: float | None = None) -> TrackResult:
    return TrackResult(track=track, status=status, score=score)


def test_all_pass_is_green():
    tracks = [
        _result("plagiarism", TrackStatus.PASS, 5),
        _result("cover_art", TrackStatus.PASS),
        _result("content", TrackStatus.PASS, 82),
        _result("accessibility", TrackStatus.PASS, 90),
    ]
    assert compute_traffic_light(tracks) == "green"


def test_one_flag_is_yellow():
    tracks = [
        _result("plagiarism", TrackStatus.PASS, 5),
        _result("cover_art", TrackStatus.FLAG),
        _result("content", TrackStatus.PASS, 82),
        _result("accessibility", TrackStatus.PASS, 90),
    ]
    assert compute_traffic_light(tracks) == "yellow"


def test_one_fail_is_red():
    tracks = [
        _result("plagiarism", TrackStatus.FAIL, 75),
        _result("cover_art", TrackStatus.PASS),
        _result("content", TrackStatus.PASS, 82),
        _result("accessibility", TrackStatus.PASS, 90),
    ]
    assert compute_traffic_light(tracks) == "red"


def test_error_tracks_are_yellow_not_red():
    tracks = [
        _result("plagiarism", TrackStatus.ERROR),
        _result("cover_art", TrackStatus.PASS),
        _result("content", TrackStatus.PASS, 82),
        _result("accessibility", TrackStatus.PASS, 90),
    ]
    assert compute_traffic_light(tracks) == "yellow"


def test_skipped_tracks_are_yellow():
    tracks = [
        _result("plagiarism", TrackStatus.SKIPPED),
        _result("cover_art", TrackStatus.SKIPPED),
        _result("content", TrackStatus.PASS, 82),
        _result("accessibility", TrackStatus.PASS, 90),
    ]
    assert compute_traffic_light(tracks) == "yellow"


def test_all_skipped_is_yellow():
    tracks = [
        _result("plagiarism", TrackStatus.SKIPPED),
        _result("cover_art", TrackStatus.SKIPPED),
        _result("content", TrackStatus.SKIPPED),
        _result("accessibility", TrackStatus.SKIPPED),
    ]
    assert compute_traffic_light(tracks) == "yellow"


def test_fail_overrides_flag():
    tracks = [
        _result("plagiarism", TrackStatus.FLAG, 25),
        _result("cover_art", TrackStatus.FLAG),
        _result("content", TrackStatus.FAIL, 20),
        _result("accessibility", TrackStatus.FLAG, 50),
    ]
    assert compute_traffic_light(tracks) == "red"


def test_empty_tracks_is_yellow():
    assert compute_traffic_light([]) == "yellow"


def test_dedup_flagged_is_yellow():
    tracks = [
        _result("plagiarism", TrackStatus.PASS, 5),
        _result("content", TrackStatus.PASS, 82),
    ]
    assert compute_traffic_light(tracks, dedup_flagged=True) == "yellow"
