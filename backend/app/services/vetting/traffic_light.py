# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Traffic light aggregation for vetting pipeline.

Spec Section 4.6:
- Green: All tracks pass
- Yellow: One or more tracks flagged, errored, or skipped
- Red: Hard fail on any track

Error/skipped tracks don't turn the light red — they are yellow
so staff is aware that some checks didn't run.
"""
from __future__ import annotations

from .models import TrackResult, TrackStatus


def compute_traffic_light(
    tracks: list[TrackResult],
    dedup_flagged: bool = False,
) -> str:
    if not tracks:
        return "yellow"
    if dedup_flagged:
        return "yellow"
    has_fail = False
    has_flag = False
    has_error_or_skip = False
    for t in tracks:
        if t.status == TrackStatus.FAIL:
            has_fail = True
        elif t.status == TrackStatus.FLAG:
            has_flag = True
        elif t.status in (TrackStatus.ERROR, TrackStatus.SKIPPED):
            has_error_or_skip = True
    if has_fail:
        return "red"
    if has_flag or has_error_or_skip:
        return "yellow"
    return "green"
