"""Reading Programs API module.

Module structure:
- common.py        - Shared helpers, feature gate, inline schemas
- programs.py      - Program CRUD and summer launch
- registrations.py - Program registration
- log_entries.py   - Reading log entries and progress
- leaderboard.py   - Leaderboard endpoints
- gamification.py  - Streaks, badges, achievements
- convenience.py   - Simplified patron-facing endpoints
"""

from fastapi import APIRouter, Depends

from .common import require_reading_programs_enabled

from .programs import router as programs_router
from .registrations import router as registrations_router
from .log_entries import router as log_entries_router
from .leaderboard import router as leaderboard_router
from .gamification import router as gamification_router
from .convenience import router as convenience_router

router = APIRouter(
    prefix="/reading-programs",
    tags=["reading-programs"],
    dependencies=[Depends(require_reading_programs_enabled)],
)

router.include_router(programs_router)
router.include_router(registrations_router)
router.include_router(log_entries_router)
router.include_router(leaderboard_router)
router.include_router(gamification_router)
router.include_router(convenience_router)

__all__ = ["router"]
