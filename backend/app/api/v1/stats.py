"""Stats API - Lightweight aggregate statistics for public widgets."""

from fastapi import APIRouter

router = APIRouter(prefix="/stats", tags=["stats"])


@router.get("/community-pulse")
async def get_community_pulse() -> dict:
    """Return aggregate live stats for the Community Pulse homepage widget.

    Currently returns static stub data. Will be wired to real database
    queries in a future iteration.
    """
    return {
        "checkouts_today": 47,
        "active_browsers": 12,
        "popular_item": {
            "id": 1,
            "title": "The Thursday Murder Club",
            "author": "Richard Osman",
            "holds": 8,
        },
        "reading_challenge": {"current": 2847, "goal": 5000},
        "next_event": {
            "id": 5,
            "title": "Story Time Saturday",
            "start_time": "2026-03-07T10:00:00",
            "location": "Children's Wing",
        },
    }
