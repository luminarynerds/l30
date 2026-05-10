# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Kids & Teen Services dashboard endpoint."""
import logging
from datetime import date
from typing import List, Optional

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.user import User
from ..dependencies import require_staff

router = APIRouter(prefix="/staff/kids", tags=["staff-kids-dashboard"])
logger = logging.getLogger(__name__)

KIDS_AUDIENCES = ("children", "teen", "family", "all_ages")
ACTIVE_STATUSES = ("planned", "scheduled")


class KidsProgramSummary(BaseModel):
    id: int
    title: str
    program_date: date
    start_time: str
    end_time: Optional[str] = None
    location_name: Optional[str] = None
    audience: str
    registration_count: int
    capacity: Optional[int] = None
    notes: Optional[str] = None


class KidsReadingStats(BaseModel):
    active_program_count: int
    total_enrollments: int


class KidsDashboardResponse(BaseModel):
    next_program: Optional[KidsProgramSummary] = None
    reading_stats: KidsReadingStats
    upcoming_programs: List[KidsProgramSummary]
    school_visits: List[dict]


@router.get("/dashboard", response_model=KidsDashboardResponse)
async def get_kids_dashboard(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_staff),
) -> KidsDashboardResponse:
    """Aggregate dashboard data for kids & teen services."""

    upcoming_programs: List[KidsProgramSummary] = []
    next_program: Optional[KidsProgramSummary] = None
    try:
        result = await db.execute(
            text("""
                SELECT
                    p.id,
                    p.title,
                    p.program_date,
                    p.start_time,
                    p.end_time,
                    p.location_name,
                    p.audience,
                    p.max_capacity,
                    p.notes,
                    (SELECT COUNT(*) FROM program_registrations pr
                     WHERE pr.program_id = p.id
                     AND pr.status IN ('registered', 'waitlisted'))
                        AS registration_count
                FROM programs p
                WHERE p.audience IN :audiences
                  AND p.status IN :statuses
                  AND p.program_date >= :today
                ORDER BY p.program_date ASC, p.start_time ASC
                LIMIT 6
            """),
            {
                "audiences": KIDS_AUDIENCES,
                "statuses": ACTIVE_STATUSES,
                "today": date.today(),
            },
        )
        rows = result.fetchall()
        for row in rows:
            summary = KidsProgramSummary(
                id=row[0],
                title=row[1],
                program_date=row[2],
                start_time=str(row[3]) if row[3] else "",
                end_time=str(row[4]) if row[4] else None,
                location_name=row[5],
                audience=row[6],
                registration_count=row[9] or 0,
                capacity=row[7],
                notes=row[8],
            )
            upcoming_programs.append(summary)

        if upcoming_programs:
            next_program = upcoming_programs[0]
            upcoming_programs = upcoming_programs[1:6]
    except SQLAlchemyError:
        logger.exception("Failed to load kids upcoming programs")

    active_program_count = 0
    total_enrollments = 0
    try:
        rp_result = await db.execute(
            text("""
                SELECT
                    (SELECT COUNT(*) FROM reading_programs
                     WHERE is_active = true
                       AND start_date <= :today
                       AND end_date >= :today) AS active_count,
                    (SELECT COUNT(*) FROM reading_registrations rr
                     JOIN reading_programs rp ON rr.program_id = rp.id
                     WHERE rp.is_active = true
                       AND rp.start_date <= :today
                       AND rp.end_date >= :today) AS total_enrollments
            """),
            {"today": date.today()},
        )
        rp_row = rp_result.fetchone()
        if rp_row:
            active_program_count = rp_row[0] or 0
            total_enrollments = rp_row[1] or 0
    except SQLAlchemyError:
        logger.warning("Reading program tables not available, defaulting to zero")

    return KidsDashboardResponse(
        next_program=next_program,
        reading_stats=KidsReadingStats(
            active_program_count=active_program_count,
            total_enrollments=total_enrollments,
        ),
        upcoming_programs=upcoming_programs,
        school_visits=[],
    )
