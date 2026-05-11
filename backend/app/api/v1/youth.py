# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Public youth page API endpoints."""
import logging
from datetime import date
from typing import List, Optional

from fastapi import APIRouter, Depends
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
