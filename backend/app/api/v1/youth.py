# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Public youth page API endpoints."""
import logging
from datetime import date
from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db

router = APIRouter(prefix="/youth", tags=["youth"])
logger = logging.getLogger(__name__)


class ActiveReadingProgram(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    program_type: str
    age_group: Optional[str] = None
    start_date: date
    end_date: date
    enrollment_count: int
    reading_goal_type: Optional[str] = None
    reading_goal_value: Optional[int] = None


@router.get("/active-reading-programs", response_model=List[ActiveReadingProgram])
async def get_active_reading_programs(db: AsyncSession = Depends(get_db)):
    """Return currently active reading programs for the youth page banner."""
    try:
        result = await db.execute(
            text("""
                SELECT
                    rp.id, rp.name, rp.description,
                    rp.program_type, rp.age_group,
                    rp.start_date, rp.end_date,
                    rp.reading_goal_type, rp.reading_goal_value,
                    (SELECT COUNT(*) FROM reading_registrations rr
                     WHERE rr.program_id = rp.id) AS enrollment_count
                FROM reading_programs rp
                WHERE rp.is_active = true
                  AND rp.start_date <= :today
                  AND rp.end_date >= :today
                ORDER BY rp.end_date ASC
            """),
            {"today": date.today()},
        )
        rows = result.fetchall()
        return [
            ActiveReadingProgram(
                id=row[0], name=row[1], description=row[2],
                program_type=row[3], age_group=row[4],
                start_date=row[5], end_date=row[6],
                reading_goal_type=row[7], reading_goal_value=row[8],
                enrollment_count=row[9] or 0,
            )
            for row in rows
        ]
    except Exception:
        logger.exception("Failed to load active reading programs")
        return []


class UpcomingYouthEvent(BaseModel):
    id: int
    title: str
    program_date: date
    start_time: str
    end_time: Optional[str] = None
    location_name: Optional[str] = None
    audience: str
    registration_count: int
    capacity: Optional[int] = None


@router.get("/upcoming-events", response_model=List[UpcomingYouthEvent])
async def get_upcoming_youth_events(
    limit: int = Query(default=4, ge=1, le=10),
    db: AsyncSession = Depends(get_db),
):
    """Return upcoming youth-relevant events for the youth page."""
    try:
        result = await db.execute(
            text("""
                SELECT p.id, p.title, p.program_date, p.start_time, p.end_time,
                       p.location_name, p.audience, p.max_capacity,
                       (SELECT COUNT(*) FROM program_registrations pr
                        WHERE pr.program_id = p.id
                          AND pr.status IN ('registered', 'waitlisted'))
                FROM programs p
                WHERE p.audience IN ('children', 'teen', 'family', 'all_ages')
                  AND p.status IN ('planned', 'scheduled')
                  AND p.program_date >= :today
                ORDER BY p.program_date ASC, p.start_time ASC
                LIMIT :lim
            """),
            {"today": date.today(), "lim": limit},
        )
        rows = result.fetchall()
        return [
            UpcomingYouthEvent(
                id=row[0], title=row[1], program_date=row[2],
                start_time=row[3], end_time=row[4],
                location_name=row[5], audience=row[6],
                registration_count=row[8] or 0,
                capacity=row[7],
            )
            for row in rows
        ]
    except Exception:
        logger.exception("Failed to load upcoming youth events")
        return []
